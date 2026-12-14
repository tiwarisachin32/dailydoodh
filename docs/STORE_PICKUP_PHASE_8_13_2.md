# DailyDoodh — Phase 8.13.2: Daily Store Pickup Management

## 1. Summary

Phase 8.13.2 adds daily store pickup operations for **Shop Owners** (`/shop/pickups`) and authorized **Delivery Employees** (`/employee/pickups`) without introducing new database collections or destructive schema changes. It reuses the existing `DeliveryStop`, `DeliveryItem`, `DeliveryEvent`, `AuditLog`, and `DeliveryOperationRequest` models, recurrence math, holiday/vacation suppression logic, quantity override resolution, pricing snapshot utilities, optimistic concurrency (`version`), and idempotency service.

## 2. Additive Schema & Index Additions

| Collection | Additive Fields | Default | New Non-Unique Index | Dropped / Modified Indexes |
| --- | --- | --- | --- | --- |
| `customersubscriptions` | `fulfilmentMode` (`HOME_DELIVERY` \| `STORE_PICKUP`) | `'HOME_DELIVERY'` | None | None |
| `customersubscriptionrevisions` | `fulfilmentMode` (`HOME_DELIVERY` \| `STORE_PICKUP`) | `'HOME_DELIVERY'` | None | None |
| `deliverystops` | `fulfilmentMode`, `pickupStatus` (`PENDING` \| `COLLECTED` \| `PARTIALLY_COLLECTED` \| `NOT_COLLECTED` \| `CANCELLED` \| `null`) | `'HOME_DELIVERY'`, `null` | `{ shopId: 1, fulfilmentMode: 1, deliveryDate: 1, deliveryShift: 1 }` | None (`{ shopId, customerId, deliveryDate, deliveryShift }` unique index preserved) |
| `deliveryitems` | `fulfilmentMode`, `pickupStatus`, `previousPickupStatus`, `extraQuantityBase`, `collectedAt`, `collectedBy` | `'HOME_DELIVERY'`, `null`, `null`, `0`, `null`, `null` | `{ shopId: 1, fulfilmentMode: 1, deliveryDate: 1, deliveryShift: 1 }` | None (`{ shopId, occurrenceKey }` unique index preserved) |
| `shops` | `storePickupSettings` (optional subdocument: `enabled`, `morningPickupEnabled`, `eveningPickupEnabled`, `morningPickupWindow`, `eveningPickupWindow`, `pickupInstructions`) | `undefined` | None | None |

All legacy subscriptions, revisions, stops, and items without `fulfilmentMode` deterministically resolve to `HOME_DELIVERY`. Home delivery generation skips `STORE_PICKUP` subscriptions, and home delivery list/summary queries exclude `STORE_PICKUP` documents via `{ fulfilmentMode: { $ne: 'STORE_PICKUP' } }`.

## 3. Production Activation & Financial Safety Gates

1. **Subscription activation gate**: `ENABLE_STORE_PICKUP_SUBSCRIPTIONS` defaults to `false` (documented in `.env.example`), and `STORE_PICKUP_BILLING_INTEGRATION_READY` in `server/src/constants/domain.ts` is hardcoded to `false`. Both `createCustomerSubscription` and `updateCustomerSubscription` throw `409 STORE_PICKUP_ACTIVATION_GATED` whenever `fulfilmentMode: 'STORE_PICKUP'` is requested.
2. **Invoice generation guard**: In `server/src/services/billingService.ts` (`generateCustomerInvoice`), if any `DeliveryItem` for the target customer and billing month has `fulfilmentMode === 'STORE_PICKUP'`, invoice generation halts explicitly with `409 STORE_PICKUP_BILLING_NOT_READY`. Store pickup quantities are neither silently excluded from billing nor billed prior to Phase 8.13.4 verification. All `HOME_DELIVERY` invoicing flows remain untouched.
3. **Uncollected quantities**: `NOT_COLLECTED` and `CANCELLED` pickup items always store `deliveredQuantityBase: 0`, `extraQuantityBase: 0`, and `actualAmountPaise: 0`. `PARTIALLY_COLLECTED` items compute `actualAmountPaise` strictly for the actual collected quantity (`actualQuantityBase + extraQuantityBase`) using the locked server-side pricing snapshot.
4. **Employee pricing isolation**: All `/api/employee/pickups/*` routes pass `includePricing: false`, stripping all price, rate, and amount fields from queue items, mutation responses, and event history. Strict Zod schemas reject client-supplied price or amount fields.

## 4. Planned Phase 8.13.4 Billing Integration & Locking Strategy

When Phase 8.13.4 enables billing for store pickups:

- **Source linkage**: Reuse `InvoiceDeliverySourceModel` by linking eligible `STORE_PICKUP` `DeliveryItem` records (`status: 'DELIVERED'`, corresponding to `pickupStatus` in `['COLLECTED', 'PARTIALLY_COLLECTED']`, with `deliveredQuantityBase > 0`) identically to home delivery items, storing `fulfilmentMode` snapshot metadata on the generated invoice line/summary so customers and owners can distinguish home delivery vs. store counter pickup.
- **Pre-invoice validation**: Keep the existing pending-item blocker (`PENDING_DELIVERIES_EXIST`) so unconfirmed `PENDING` store pickups must be resolved (`COLLECTED`, `PARTIALLY_COLLECTED`, `NOT_COLLECTED`, or `CANCELLED`) before finalizing the customer's monthly bill.
- **Locking**: On invoice issuance, set `billingLockStatus = 'LOCKED'` and `lockedInvoiceId` on included pickup `DeliveryItem` records atomically within the invoice transaction. Phase 8.13.2 mutations (`confirmPickupItem`, `markPickupItemNotCollected`, `cancelPickupItem`, `undoPickupItem`) already reject locked items with `409 PICKUP_ITEM_LOCKED` and respect closed billing months via `assertBillingPeriodOpenForMonth`.
- **Release flag**: Flip `STORE_PICKUP_BILLING_INTEGRATION_READY = true` only after Phase 8.13.4 invoice aggregation, PDF summary breakdown, void/reissue unlock symmetry, and ledger reconciliation tests pass.

## 5. Known Limitations & Remaining Risks

- **No hybrid scheduling**: Because the existing unique index `{ shopId, customerId, deliveryDate, deliveryShift }` on `DeliveryStop` is preserved untouched, a customer cannot have both a `HOME_DELIVERY` stop and a `STORE_PICKUP` stop on the same business date and shift. Pickup generation safely skips such cases (`skippedHybridConflict`) without altering the home delivery stop.
- **No shop pickup settings UI or subscription enrolment UI yet**: Intentionally deferred alongside Phase 8.13.3/8.13.4 while subscription activation remains gated.
- **No walk-in POS or customer self-service**: Extra items can only be added onto an existing scheduled pickup stop.
- **Isolated MongoDB live tests remain deferred**: The 11 replica-set integration tests remain safely skipped because no isolated Atlas `dailydoodh_test` database is provisioned in this environment; Phase 8.13.2 automated tests verify logic, gating, concurrency guards, and permission enforcement via mocked Mongoose calls.
