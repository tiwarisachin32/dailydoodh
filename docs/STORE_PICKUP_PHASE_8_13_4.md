# DailyDoodh — Phase 8.13.4: Unified Pickup & Delivery Billing

Phase 8.13.4 completes unified financial integration across `HOME_DELIVERY`, `STORE_PICKUP`, and `HYBRID` subscriptions using DailyDoodh's existing invoice, ledger, payment allocation, advance credit, void/reissue, bulk billing, reconciliation, and PDF export architecture.

- **New MongoDB collections**: `0`
- **New MongoDB indexes**: `0`
- **Destructive migrations / historical backfills**: `0`
- **Separate pickup pricing / pickup ledger**: None (reuses product price snapshots and the single customer ledger)

---

## 1. Additive Schema Changes (Optional Fields Only)

All additions are backward-compatible and omitted on pure `HOME_DELIVERY` records to minimize MongoDB Atlas storage overhead and keep legacy documents untouched:

| Model | Field | Type / Default | Persistence Rule |
| --- | --- | --- | --- |
| `Invoice` | `homeDeliveryItemCount` | `Number` (`undefined`) | Written only when `fulfilmentSummary.hasStorePickup` is `true` |
| `Invoice` | `storePickupItemCount` | `Number` (`undefined`) | Written only when `fulfilmentSummary.hasStorePickup` is `true` |
| `Invoice` | `homeDeliverySubtotalPaise` | `Number` (`undefined`) | Written only when `fulfilmentSummary.hasStorePickup` is `true` |
| `Invoice` | `storePickupSubtotalPaise` | `Number` (`undefined`) | Written only when `fulfilmentSummary.hasStorePickup` is `true` |
| `InvoiceLine` | `fulfilmentMode` | `'HOME_DELIVERY' \| 'STORE_PICKUP'` (`undefined`) | Written only on delivery lines of invoices that include at least one `STORE_PICKUP` item |
| `InvoiceDeliverySource` | `fulfilmentMode` | `'HOME_DELIVERY' \| 'STORE_PICKUP'` (`'HOME_DELIVERY'`) | Stored on new source linkage rows; legacy rows without the field resolve to `HOME_DELIVERY` |
| `InvoiceDeliverySource` | `pickupStatusSnapshot` | `PickupItemStatus` (`undefined`) | Written only for `STORE_PICKUP` source rows |
| `InvoiceDeliverySource` | `extraQuantityBase` | `Number` (`undefined`, integer `>= 0`) | Written only for `STORE_PICKUP` source rows with positive inline extra quantity |

---

## 2. Billing Eligibility & Double-Count Safeguards

Centralized in `server/src/utils/fulfilmentBilling.ts` (`classifyDeliveryItemForBilling`, `hasUnresolvedBillingRate`, `buildInvoiceFulfilmentSummary`, `buildLineLevelFulfilmentSummary`):

- **Eligible items**:
  - `HOME_DELIVERY` (including legacy records without `fulfilmentMode`): `status === 'DELIVERED'` with resolved rate.
  - `STORE_PICKUP`: `status === 'DELIVERED'` paired with `pickupStatus` of `COLLECTED` or `PARTIALLY_COLLECTED` (or `null` where derived via `resolvePickupItemStatus`) with resolved rate.
- **Excluded items**: `CANCELLED`, `NOT_DELIVERED`, and `NOT_COLLECTED` occurrences (plus holiday, vacation, and skip suppressions during completeness checks).
- **Actual quantities & inline extra guarantee**: `pickupService.confirmPickupItem` persists `deliveredQuantityBase = actualQty + extraQty`, records `extraQuantityBase = extraQty` for audit display, and stores `actualAmountPaise = calculateLineAmountPaise(deliveredQuantityBase, pricePaiseSnapshot, pricingQuantityBaseSnapshot)`. Billing reads `deliveredQuantityBase` exclusively and rejects any `STORE_PICKUP` row where `actualAmountPaise` deviates from that exact formula (`PICKUP_AMOUNT_SNAPSHOT_MISMATCH`) or where `extraQuantityBase > deliveredQuantityBase` (`EXTRA_EXCEEDS_COLLECTED_QUANTITY`).
- **Explicit conflict blocking**: Invalid item `fulfilmentMode` (such as `'HYBRID'`), unrecognized `pickupStatus`, or mismatched `pickupStatus` vs `status` return `CONFLICT` and block preview/posting (`409 CONFLICTING_DELIVERY_RECORDS`) and period close (`409 CONFLICTING_DELIVERIES_BLOCK_CLOSE`).

---

## 3. Financial Entrypoint Audit Matrix

| Area | File | Behavior |
| --- | --- | --- |
| Monthly completeness | `server/src/services/billingService.ts` (`getMonthlyBillingCompleteness`) | Uses canonical `resolveConcreteFulfilmentForOccurrence`, tags missing rows with `expectedFulfilmentMode`, inspects unmatched ad-hoc `EXTRA_ORDER` pickups/deliveries, and reports home delivery, pickup, and conflict counts. |
| Billing summary | `server/src/services/billingService.ts` (`getBillingSummary`) | Tracks `BLOCKED_CONFLICTING_RECORDS` and per-customer pickup pending/unlocked/locked totals. |
| Preview & generation | `server/src/services/billingService.ts` (`previewCustomerMonthlyInvoice`, `generateCustomerInvoice`) | Removed temporary `409 STORE_PICKUP_BILLING_NOT_READY` rejection; groups lines by concrete `fulfilmentMode`; posts one invoice, one ledger debit (`INVOICE_ISSUE`), and one payable balance; atomic `DeliveryItemModel.updateMany` lock filters `pickupStatus: { $in: ['COLLECTED', 'PARTIALLY_COLLECTED', null] }` when pickup items are present. |
| Bulk billing | `server/src/services/billingService.ts` (`startBulkMonthlyBillingJob`, `retryBulkMonthlyBillingJob`) | Delegates per-customer issuance directly to unified `generateCustomerInvoice`. |
| Void & reissue | `server/src/services/billingService.ts` (`voidInvoice`, `reissueInvoice`) | Unlocks linked pickup & delivery items atomically, marks `InvoiceDeliverySource` rows `VOIDED`, posts `INVOICE_REVERSAL`, and reissues cleanly. |
| Locked pickup mutations | `server/src/services/pickupService.ts` | `confirmPickupItem`, `markPickupItemNotCollected`, `cancelPickupItem`, and `undoPickupItem` enforce `assertPickupItemUnlocked`, `assertBillingPeriodOpenForMonth`, and atomic `billingLockStatus: 'UNLOCKED'`. |
| Reconciliation | `server/src/services/financialReconciliationService.ts` | Flags `SOURCE_DELIVERY_ITEM_MISMATCH` if a locked `STORE_PICKUP` `DeliveryItem` no longer holds `COLLECTED`, `PARTIALLY_COLLECTED`, or `null`. |
| PDF & bulk export | `server/src/services/invoicePdfService.ts` | Zero extra DB queries (derives breakdown from persisted `InvoiceLine` rows). Pure `HOME_DELIVERY` and legacy invoices render identically to before; invoices containing pickups show `BILLING & FULFILMENT SUMMARY`, Home Delivery vs Store Pickup quantities, mode subtitles, and subtotals feeding into the single total & payable balance across individual PDF, combined bulk PDF, and bulk ZIP exports. |
| WhatsApp share | `server/src/services/whatsappShareService.ts` | Reuses `invoice.invoiceTotalPaise` and authoritative account balance (no breaking changes). |
| Invoice UI & i18n | `src/features/shop/finance/InvoicePreviewModal.tsx`, `InvoiceDetailPage.tsx`, `src/i18n/locales/{en-IN,hi-IN,te-IN}/financeSections/invoices.ts` | Conditionally renders fulfilment summary, grouped mode sub-labels, mixed subtotal rows, Source Deliveries `Mode` column, inline extra note, and `/shop/pickups` blocker link in English, Hindi, and Telugu. Pure `HOME_DELIVERY` UI is unchanged. |

---

## 4. Activation Gate Status (End of Phase 8.13.4)

| Flag / Setting | Current State | Purpose |
| --- | --- | --- |
| `ENABLE_ADMIN_BOOTSTRAP` | `false` | Keeps privileged bootstrap disabled in production. |
| `STORE_PICKUP_BILLING_INTEGRATION_READY` (`server/src/constants/domain.ts`) | `true` | Marks backend/PDF/reconciliation unified billing complete. |
| `ENABLE_STORE_PICKUP_SUBSCRIPTIONS` (`.env.example` & `server/src/config/env.ts` default) | `false` | Global rollout hold until Phase 8.13.5 acceptance. |
| `shop.storePickupSettings.enabled` (`server/src/models/Shop.ts` default) | `false` | Per-shop explicit opt-in; existing shops are never auto-enabled. |

`createCustomerSubscription`, `updateCustomerSubscription`, and `transitionCustomerSubscriptionStatus` (resuming `PAUSED`/`STOPPED` → `ACTIVE`) all enforce `isStorePickupSubscriptionActivationAllowed(env.enableStorePickupSubscriptions, shop.storePickupSettings.enabled)` and fail closed with `409 STORE_PICKUP_ACTIVATION_GATED`.

---

## 5. Phase 8.13.5 — Final Activation & Rollback Procedure

Do **not** execute automatically during Phase 8.13.4. Follow these manual steps for controlled pilot enablement:

1. **Pre-flight verification**:
   - Confirm the latest commit passes automated tests, TypeScript check, production build, and `GET /api/health` + `GET /api/ready` targeting `dailydoodh`.
   - Confirm `ENABLE_ADMIN_BOOTSTRAP=false` in the existing Render service environment.
   - Confirm no database migrations, index changes, or automated shop updates are scheduled.
2. **Global flag enablement**:
   - In the existing Render service environment variables, change `ENABLE_STORE_PICKUP_SUBSCRIPTIONS` from `false` to `true` and trigger a manual deploy.
   - Verify no existing shop exposes `STORE_PICKUP` or `HYBRID` subscriptions by default (every existing shop still has `storePickupSettings.enabled === false`).
3. **Single pilot shop opt-in**:
   - Enable `storePickupSettings.enabled = true` for one designated pilot shop and grant `canManageStorePickup` only to authorized pickup employees.
4. **Pilot smoke test** (one non-disruptive real cycle):
   - Generate daily pickup queue, confirm a full collection, a partial collection, and a collection with inline extra quantity.
   - Open Invoice Preview and confirm quantities, absence of extra double-counting, separate `HOME_DELIVERY` / `STORE_PICKUP` lines, and single net payable balance.
   - Post invoice, verify pickup items are locked (`409 PICKUP_ITEM_LOCKED` on edit), download individual PDF (and combined bulk PDF/ZIP), record a payment, and run the Financial Reconciliation report confirming zero anomalies.
5. **Safe rollback**:
   - To halt new or resumed `STORE_PICKUP` / `HYBRID` subscriptions immediately without touching historical data or invoices, set `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false` in Render (or toggle `storePickupSettings.enabled = false` for the individual shop). Existing posted invoices, ledgers, and already-generated pickup items remain intact and billable.
