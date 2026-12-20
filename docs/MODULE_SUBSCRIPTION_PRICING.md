# DailyDoodh — Phase 8.14.2B: Module-Based Subscription Pricing

Phase 8.14.2B adds configurable **module-based SaaS subscription pricing** on top of the Phase 8.14.2A entitlement foundation (`DELIVERY`, `PICKUP`, `POS`) while preserving existing shop rates, trial terms, grace periods, and zero-disruption manual UPI billing.

- **Runtime MongoDB collections added in Phase 8.14.2B**: `0`
- **Runtime MongoDB indexes added in Phase 8.14.2B**: `0`
- **Destructive migrations / historical backfills / index drops**: `0`
- **Feature rollout gates retained disabled by default**:
  - `ENABLE_ADMIN_BOOTSTRAP=false`
  - `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`
  - `ENABLE_POS_SALES=false`

---

## 1. Additive Schema Extensions & MongoDB Storage Estimate

All changes use optional subfields on four existing collections (`plans`, `shopsubscriptions`, `saassubscriptionpayments`, `shopsubscriptionhistories`):

| Existing Model | Additive Optional Fields | Storage Impact per Document | Legacy Compatibility Behavior |
| --- | --- | --- | --- |
| `Plan` (`server/src/models/Plan.ts`) | `modulePricing` (`DELIVERY`, `PICKUP`, `POS`), `bundleDiscounts[]`, `pricingEffectiveFrom`, `pricingVersion`, `pricingRevisions[]` (capped at recent 30 revisions) | ~250–900 bytes per plan (4 plans platform-wide ≈ < 4 KB total) | Existing plans without `modulePricing` preserve `monthlyPricePaise` for `DELIVERY`; `PICKUP`/`POS` stay `null` (unconfigured for self-serve unless included or explicitly priced). |
| `ShopSubscription` (`server/src/models/ShopSubscription.ts`) | `pricingSnapshot` (`pricingVersion`, `selectedModules`, `complimentaryModules`, `moduleCharges[]`, `grossMonthlyPaise`, `discountType`, `discountValue`, `discountPaise`, `discountLabel`, `netMonthlyPaise`, `isLegacyRatePreserved`, `contractedAt`) | ~320–450 bytes per contracted shop | Existing subscriptions missing `pricingSnapshot` continue honoring `monthlyPriceSnapshotPaise` on same-plan / same-paid-module renewals. |
| `SaaSSubscriptionPayment` (`server/src/models/SaaSSubscriptionPayment.ts`) | `selectedModules[]`, `pricingQuoteSnapshot` (`quotationSignature`, `pricingVersion`, `quotedAt`, `quoteExpiresAt`, `effectiveDate`, `nextRenewalDate`, `isLegacyRatePreserved`, `complimentaryModules`, `moduleCharges[]`, `grossMonthlyPaise`, discount & payable fields) | ~380–520 bytes per payment submission | Existing payment records without `selectedModules`/`pricingQuoteSnapshot` remain valid and display cleanly in verification queues. |
| `ShopSubscriptionHistory` (`server/src/models/ShopSubscriptionHistory.ts`) | `pricingSnapshotSummary` (`pricingVersion`, `grossMonthlyPaise`, `discountPaise`, `discountType`, `discountValue`, `netMonthlyPaise`, `totalPayablePaise`, `isLegacyRatePreserved`, `complimentaryModules`) | ~180–240 bytes per pricing-related history event | Existing audit history remains immutable and readable. |

**Total Estimated Atlas Impact**: < 5 KB on `plans` + ~0.9 KB per billing transaction lifecycle (no new collections, no new indexes, well within Atlas Free Tier M0 512 MB).

---

## 2. Configurable Pricing Rules & Integer-Paise Engine

Centralized in `server/src/services/subscriptionPricingService.ts`:

1. **Capacity Tiers Retained**: Existing Basic, Professional, and Business plans retain `maxCustomers` and `maxEmployees` limits plus trial (`2` calendar months) and grace (`7` days) behavior.
2. **All 7 Non-Empty Combinations Supported**:
   - `{ DELIVERY }`, `{ PICKUP }`, `{ POS }`
   - `{ DELIVERY, PICKUP }`, `{ DELIVERY, POS }`, `{ PICKUP, POS }`
   - `{ DELIVERY, PICKUP, POS }`
   - Empty module sets are rejected (`400 AT_LEAST_ONE_MODULE_REQUIRED`).
3. **Per-Module Pricing & Unconfigured Protection**:
   - `modulePricing.DELIVERY`, `modulePricing.PICKUP`, `modulePricing.POS` accept integer paise (`>= 0`) or `null`.
   - When `modulePricing.DELIVERY === null`, `DELIVERY` falls back to `plan.monthlyPricePaise` (`PLAN_BASE_FALLBACK`).
   - When `PICKUP` or `POS` is `null` and not in `plan.includedModules` and not complimentary, `isSelfServePurchasable` is `false` and self-serve payment submission is blocked (`400 MODULE_PRICING_NOT_CONFIGURED`).
4. **Bundle Discounts (Integer Paise Only)**:
   - Supports `FIXED_PAISE` and `PERCENT` (`0–100`) rules keyed by canonical combination (`DELIVERY+PICKUP`, etc.) with optional label and `isActive` toggle.
   - Percentage discount calculation uses integer rounding: `Math.round((grossMonthlyPaise * discountValue) / 100)`, capped at `grossMonthlyPaise` (`netMonthlyPaise >= 0`).
   - If multiple active rules match the same canonical combination, the engine deterministically selects the highest discount savings.
5. **Complimentary Modules**:
   - Active complimentary entitlements are charged `₹0` (`chargedPaise: 0`) in quotations and payment snapshots, and preserved across renewals and tier changes until expiry or Super Admin revocation.
6. **Effective-Dated Pricing Revisions**:
   - `resolvePlanPricingSchedule(plan, asOfDate)` selects the latest `pricingRevisions[]` entry where `effectiveFrom <= asOfDate`.
   - When Super Admin updates a plan with a future `pricingEffectiveFrom > now`, active root prices remain untouched until that date, while the future schedule is exposed as `upcomingRevision` in admin views and shop quotations.
7. **Legacy / Existing Shop Protection**:
   - Updating a plan's prices never mutates existing `ShopSubscription` documents.
   - Renewing the exact same `planId` and the exact same paid non-complimentary module set preserves `existingSubscription.monthlyPriceSnapshotPaise` (`isLegacyRatePreserved: true` when different from prospective list price).
   - Switching plans (`planId`) or changing the paid module set adopts the prospective active schedule.

---

## 3. Server-Authoritative Quotation & Approval Lifecycle

- **Admin Quotation Endpoint**: `POST /api/admin/subscriptions/quote` (`SUPER_ADMIN` only) — previews quotes across all 7 combinations, complimentary overrides, specific shops, and effective `asOfDate`.
- **Shop Quotation Endpoint**: `POST /api/shop/subscription/quote` (`SHOP_OWNER`, tenant-scoped) — enforces `plan.availableModules`, computes server-side breakdown, and issues a signed HMAC-SHA256 `quotationToken` valid for 15 minutes (`QUOTE_VALIDITY_MS`).
- **Stale & Tampered Quote Protection (`409 STALE_SUBSCRIPTION_QUOTATION`)**:
  - `POST /api/shop/subscription/payments` recomputes `freshQuote` inside the transaction and validates `quotationToken` (HMAC + expiration + matching `shopId`, `planId`, `selectedModules`, `complimentaryModules`, `pricingVersion`, `billingMonths`, `netMonthlyPaise`, `totalPayablePaise`), plus optional `expectedPricingVersion` and `expectedTotalPaise`.
  - All quote and payment Zod schemas use `.strict()` so client-submitted price/amount overrides are rejected (`400`).
- **No Early Unlock on Submission**:
  - Submitting a UTR records `PENDING_VERIFICATION` with `selectedModules` and `pricingQuoteSnapshot` without changing `ShopSubscription.moduleEntitlements` or `monthlyPriceSnapshotPaise`.
  - Only Super Admin `APPROVE` on `POST /api/admin/subscription-payments/:id/verify` applies `selectedModules`, preserves active complimentary entitlements, updates `pricingSnapshot`, and extends period dates. `REJECT` leaves existing entitlements untouched.

---

## 4. Simplified Shop Owner UI & Financial Isolation

- **Shop Owner Subscription Page (`src/features/shop/ShopSubscriptionPage.tsx`)**:
  - Primary summary card displays 5 high-signal metrics (Current Plan + status badge, Included Modules, Monthly Subscription Amount, Renewal Date, Payment Status) and a single primary `Upgrade / Renew` action button.
  - Detailed pricing breakdowns, plan/module configurator, and payment/subscription history are tucked cleanly inside collapsible accordions.
  - Automatically displays a one-click refresh banner on `409 STALE_SUBSCRIPTION_QUOTATION`.
- **Financial & Tenant Isolation**:
  - SaaS subscription pricing, quotations, and UPI verification remain completely separate from customer milk invoices, customer ledgers, customer payments, and shop operational revenue.

---

## 5. Deferred to Phase 8.14.2C

- **Mid-Cycle Upgrade Proration**: Mid-cycle module/tier additions currently quote prospective full billing-cycle pricing with explicit `midCycleUpgrade` metadata (`prorationSupportedInCurrentPhase: false`, `prorationDeferredToPhase8142C: true`, `creditPaise: 0`). Unused-day proration credits are deferred to Phase 8.14.2C.
