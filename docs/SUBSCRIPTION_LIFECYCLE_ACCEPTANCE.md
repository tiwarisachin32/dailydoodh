# DailyDoodh — Phase 8.14.2C: Essential Subscription Lifecycle Acceptance

Phase 8.14.2C completes essential SaaS subscription lifecycle acceptance across onboarding, 2-calendar-month free trials, manual UPI renewals/conversions, renewal-boundary module transitions, complimentary grants, 7-day grace periods, expired read-only protection, and reactivation — with minimal UX friction for dairy shop owners.

- **Runtime MongoDB collections added**: `0`
- **Runtime MongoDB indexes added**: `0`
- **Destructive migrations / index drops / resets**: `0`
- **Rollout flags kept disabled (`false`)**:
  - `ENABLE_ADMIN_BOOTSTRAP=false`
  - `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`
  - `ENABLE_POS_SALES=false`

---

## 1. Completed Essential Subscription Lifecycle

All nine core subscription lifecycle states operate through `subscriptionService.ts`, `shopOnboardingService.ts`, `moduleEntitlementService.ts`, `subscriptionPricingService.ts`, and `saasSubscriptionService.ts`:

1. **New Shop Creation with Selected Modules**: `onboardNewShop` provisions the shop, owner account, selected/plan-included `moduleEntitlements`, initial `pricingSnapshot`, and immutable `TRIAL_STARTED` history + audit records.
2. **Two-Calendar-Month Free Trial**: Starts on `activatedAt` in the shop's timezone (`Asia/Kolkata` by default), with full operational write access for entitled modules and a 7-day grace window anchored to `trialEndsAt`.
3. **Trial-to-Paid Conversion**: Shop Owner submits a UPI UTR reference (`PENDING_VERIFICATION`). Pending or `REJECTED` submissions never unlock paid modules or modify plan/limits. Upon Super Admin `APPROVE`, paid modules activate immediately (`effectiveFrom = now`) and `status` transitions to `ACTIVE`.
4. **Subscription Renewal & Legacy Price Protection**: Unexpired `ACTIVE` renewals extend seamlessly from `currentPeriodEnd`. Same-plan renewals with the same paid non-complimentary modules automatically preserve the contracted `monthlyPriceSnapshotPaise` (`isLegacyRatePreserved: true`).
5. **Module Upgrades & Downgrades at Next Renewal Boundary**:
   - When an unexpired `ACTIVE` shop pays for a module **addition** (e.g., adding `POS` or `PICKUP`), existing paid modules stay continuously active and newly added paid modules are scheduled with `effectiveFrom = currentPeriodEnd` (`UPCOMING` until the renewal boundary, then `ACTIVE` automatically).
   - When an unexpired `ACTIVE` shop pays for a module **downgrade** (dropping a paid module for the next period), the dropped module retains active access until `currentPeriodEnd` (`expiresAt = currentPeriodEnd`) with zero premature cutoff, and transitions automatically to `EXPIRED` at the boundary while preserving historical read access.
   - Trial, grace-period, and expired conversions/reactivations take effect immediately upon Super Admin `APPROVE`.
6. **Complimentary Module Grants & Expiry**: Platform Admin complimentary grants require an audit reason, price at `₹0` in server quotations, survive renewals/tier changes, and automatically revert to `EXPIRED` once `expiresAt` passes without affecting paid modules.
7. **Seven-Day Grace Period**: After `trialEndsAt` or `currentPeriodEnd` elapses, `deriveEffectiveSubscriptionState` transitions the shop into `GRACE_PERIOD` (`isReadOnly: false`, `renewalRequired: true`) for 7 days so daily deliveries and billing continue uninterrupted while prompting renewal.
8. **Expired Subscription Read-Only Access**: Past `gracePeriodEndsAt`, `effectiveStatus` becomes `EXPIRED` (`isReadOnly: true`). Business write routes enforce `requireWritableSubscription` (`403 SUBSCRIPTION_READ_ONLY`), while historical reads (customers, deliveries, pickups, invoices/PDFs, payments, customer ledgers, reports) and self-serve UPI renewal routes remain accessible.
9. **Subscription Reactivation**: Submitting manual UPI payment during `EXPIRED` (permitted unless `SUSPENDED` or `INACTIVE`) and approving it via Super Admin immediately restores `ACTIVE` status (`appliedPeriodStart = now`, `isReadOnly: false`), unlocking operational writes with all historical data preserved.

---

## 2. Payment Verification Atomicity, Idempotency & Access Protections

- **Pending / Rejected Submissions**: Only Super Admin `APPROVE` mutates `ShopSubscription`. `PENDING_VERIFICATION` and `REJECTED` records leave plan, period dates, module entitlements, and `pricingSnapshot` untouched.
- **Atomic Verification & Concurrency Safety**: `verifySaasSubscriptionPayment` claims the submission atomically via `findOneAndUpdate({ _id, status: 'PENDING_VERIFICATION' })` inside `runCapacityTransaction`, returning `409 PAYMENT_ALREADY_PROCESSED` to concurrent duplicate approvals.
- **Idempotency & Duplicate Prevention**:
  - `idempotencyKey` replays existing payment records (`200 idempotentReplay: true`) including under concurrent `E11000` insert races.
  - `utrNormalized` enforces global uniqueness (`409 DUPLICATE_UTR_REFERENCE`).
  - Signed HMAC-SHA256 `quotationToken` (15-minute expiry), `expectedPricingVersion`, and `expectedTotalPaise` reject stale or tampered submissions (`409 STALE_SUBSCRIPTION_QUOTATION`), while `.strict()` Zod schemas reject client-supplied `amountPaise`.
- **Unresolved Obligations & Rollout Gates**:
  - Admin module restriction runs `detectUnresolvedModuleObligations` and blocks (`409 UNRESOLVED_MODULE_OBLIGATIONS`) when active/paused subscriptions, pending items, or scheduled future overrides depend on the module being restricted unless explicitly confirmed.
  - `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false` and `ENABLE_POS_SALES=false` continue overriding shop operational toggles (`blockingLayer: 'GLOBAL_ROLLOUT_DISABLED'`).

---

## 3. Simplified Shop Owner Experience (`ShopSubscriptionPage.tsx`)

- Primary summary card shows only essential operational details: Current Plan + status badge, Included Modules (with concise scheduled start/end dates when a renewal-boundary change is queued), Monthly Amount, Renewal Date, Payment Status, and a single `Upgrade / Renew` action.
- Detailed per-module breakdowns, capacity bars, configurator controls, and payment/lifecycle history stay cleanly organized inside collapsible sections, with plain-language English, Hindi, and Telugu copy.

---

## 4. Deferred Commercial Enhancements (Out of Scope for Phase 8.14.2C)

The following capabilities remain intentionally deferred and are NOT implemented in Phase 8.14.2C:

1. **Mid-Cycle Proration Credits & Daily Rate Adjustments**: Ordinary upgrades/downgrades on unexpired active subscriptions apply cleanly at the next renewal boundary (`prorationSupportedInCurrentPhase: false`, `creditPaise: 0`).
2. **Automated Refunds**: No automated refund workflows or reversals are triggered on plan or module downgrades.
3. **Automatic Recurring Renewals / Auto-Debit**: Subscriptions renew exclusively via explicit shop submission and Super Admin verification.
4. **Payment Gateway Integration (Razorpay / Cashfree / Auto-UPI Webhooks)**: Manual Platform UPI QR + UTR verification remains the active collection mechanism.
5. **POS Checkout & Payment Execution (Phase 8.14.3)**: Walk-in sale settlement, receipts, and daily POS counters remain deferred (`ENABLE_POS_SALES=false`).
6. **Customer Self-Service Portal & Mobile App (Android)**: End-customer self-service portal and Android delivery/customer apps remain deferred.
