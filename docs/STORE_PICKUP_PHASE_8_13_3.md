# DailyDoodh — Phase 8.13.3: Hybrid Schedules & Temporary Fulfilment Changes

**Status:** Implemented (Activation safely gated)  
**Feature Flags Retained:**
- `ENABLE_ADMIN_BOOTSTRAP=false`
- `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`
- `STORE_PICKUP_BILLING_INTEGRATION_READY=false`

## 1. Additive Schema Changes & Storage Impact

Zero new collections and zero new indexes were added. Existing documents remain completely untouched and require no backfill.

| Collection | Additive Field | Default / Storage on Legacy Docs |
| --- | --- | --- |
| `CustomerSubscription` | `fulfilmentMode` enum widened with `'HYBRID'` | Existing docs continue resolving to `'HOME_DELIVERY'` (0 extra bytes) |
| `CustomerSubscription` | `hybridFulfilmentSchedule` (optional mixed object) | `undefined` — omitted when mode is `HOME_DELIVERY` or `STORE_PICKUP` (0 extra bytes) |
| `CustomerSubscriptionRevision` | `fulfilmentMode` enum widened with `'HYBRID'` | Existing revisions untouched; historical records immutable |
| `CustomerSubscriptionRevision` | `hybridFulfilmentSchedule` (optional mixed object) | `undefined` — omitted on non-hybrid revisions (0 extra bytes) |
| `CustomerDeliveryException` | `exceptionType` enum widened with `'FULFILMENT_OVERRIDE'` | Reuses existing indexes on `{ shopId, customerId, startDate }` and `{ shopId, status, startDate, endDateInclusive }` |
| `CustomerDeliveryException` | `overrideFulfilmentMode` (`'HOME_DELIVERY' \| 'STORE_PICKUP' \| null`) | `null` on existing exceptions |
| `DeliveryStop` | `hasMixedFulfilment` (`boolean`) | `false` — 1 BSON byte only on newly written or upgraded mixed stops |
| `DeliveryItem` | **Unchanged** (`'HOME_DELIVERY' \| 'STORE_PICKUP'` only) | Mongoose enum strictly rejects `'HYBRID'` so every concrete occurrence has exactly one channel |

## 2. Deterministic Fulfilment Precedence

Evaluated by the single shared resolver `server/src/utils/fulfilmentResolver.ts` (`resolveConcreteFulfilmentForOccurrence`), reused by `deliveryGenerationService.ts`, `pickupService.ts`, and `POST /api/shop/customers/:id/fulfilment-preview`:

1. **Suppression (evaluated first, always wins):** `SHOP_HOLIDAY` → customer `VACATION` → `SKIP_DELIVERY`. Suppressed occurrences are never emitted regardless of hybrid rules or temporary fulfilment overrides.
2. **Temporary fulfilment override (`CustomerDeliveryException` with `exceptionType: 'FULFILMENT_OVERRIDE'`, `status: 'SCHEDULED'`):**
   - Scope specificity tie-breaker: `SPECIFIC_SUBSCRIPTION` (1) → `SPECIFIC_PRODUCT` (2) → `ALL_CUSTOMER_SUBSCRIPTIONS` (3).
   - Secondary tie-breakers: latest `startDate`, then newest `_id`.
   - Automatically ceases after `endDateInclusive`, resuming the underlying subscription revision without extra writes.
3. **Effective-dated subscription revision covering `dateStr`:**
   - `HOME_DELIVERY` → `HOME_DELIVERY`
   - `STORE_PICKUP` → `STORE_PICKUP`
   - `HYBRID` → evaluates `hybridFulfilmentSchedule` in strict order:
     1. `weekdayShiftModes[weekday][shift]`
     2. `weekdayModes[weekday]`
     3. `shiftDefaults[shift]`
     4. `defaultMode` (fallback `HOME_DELIVERY`)
4. **Parent subscription `fulfilmentMode` / `hybridFulfilmentSchedule`** (fallback when revision omits it).
5. **Legacy default:** `HOME_DELIVERY`.

Quantity overrides (`QUANTITY_OVERRIDE`) resolve independently and are preserved regardless of the resolved concrete fulfilment channel. Existing recurrence types (`DAILY`, `ALTERNATE_DAYS`, `WEEKDAYS`, `WEEKENDS`, `SELECTED_WEEKDAYS`, `EVERY_N_DAYS`) are preserved unchanged.

## 3. `DeliveryStop` Unique Index Audit & Mixed-Mode Resolution

- **Existing unique index preserved untouched:** `{ shopId: 1, customerId: 1, deliveryDate: 1, deliveryShift: 1 }` (`unique: true`). No index drop or rebuild was performed.
- **Previous limitation (`skippedHybridConflict`):** In Phase 8.13.2, if a customer had one `HOME_DELIVERY` item and one `STORE_PICKUP` item on the same date and shift, pickup generation incremented `skippedHybridConflict` and skipped the pickup item.
- **Phase 8.13.3 resolution:** When either generator (`deliveryGenerationService.ts` or `pickupService.ts`, including under `E11000` race recovery) encounters an existing `DeliveryStop` belonging to the opposite channel for `(shopId, customerId, deliveryDate, deliveryShift)`, it sets `hasMixedFulfilment: true` on that stop while preserving both channel states independently:
  - Home delivery stop queries match `$or: [{ fulfilmentMode: { $ne: 'STORE_PICKUP' } }, { hasMixedFulfilment: true }]` (wrapped in `$and` where text search adds `$or`) and filter child `DeliveryItem` documents to `fulfilmentMode: { $ne: 'STORE_PICKUP' }`.
  - `recomputeAndSaveStopStatus` in `deliveryActionService.ts` considers only non-`STORE_PICKUP` items when deriving `stop.status`.
  - Pickup stop queries match `$or: [{ fulfilmentMode: 'STORE_PICKUP' }, { hasMixedFulfilment: true }]` and child `DeliveryItem` queries strictly filter `fulfilmentMode: 'STORE_PICKUP'`.
  - `recalculatePickupStopStatus` in `pickupService.ts` always updates `stop.pickupStatus` and only updates legacy `stop.status` / `completedAt` / `completedBy` when `!hasMixedFulfilment`.
  - Backward-compatible `skippedHybridConflict` stays `0` in `generateDailyPickups` responses alongside the additive `attachedToMixedStops` counter.
- **Canonical occurrence keys preserved:** `REC:<subscriptionId>:<YYYY-MM-DD>:<SHIFT>` prevents duplicate generation across channels.
- **Optional future two-step online migration** (not required today): if separate per-channel stop-level metadata (such as distinct instructions or cancellation timestamps) is ever needed, create the new unique index `{ shopId: 1, customerId: 1, deliveryDate: 1, deliveryShift: 1, fulfilmentMode: 1 }` online with `background` build first, migrate mixed stops in batches into two stop docs, switch code reads/writes, and only then drop the 4-field unique index during a maintenance window.

## 4. Home Delivery Readiness & Pending Occurrence Switching

- Switching to `HOME_DELIVERY` (either via a `FULFILMENT_OVERRIDE` date range up to 90 days or via `POST /api/shop/delivery-items/:id/switch-fulfilment`) validates:
  1. Non-empty `customer.addressLine1` (`400 DELIVERY_ADDRESS_REQUIRED`).
  2. Assigned `customer.routeId` (`400 DELIVERY_ROUTE_REQUIRED`).
  3. Assigned `customer.assignedEmployeeId` (`400 DELIVERY_EMPLOYEE_REQUIRED`).
  4. Active employee with `permissions.canHandleHomeDelivery !== false` (or active temporary leave coverage) on every covered date and shift (`409 DELIVERY_EMPLOYEE_UNAVAILABLE`).
- `POST /api/shop/delivery-items/:id/switch-fulfilment` (Shop Owner only, write-subscription guarded) runs inside `runCapacityTransaction` with idempotency replay protection (`SWITCH_FULFILMENT`), optimistic concurrency (`version`), billing-period-open guard, lock guard (`409 OCCURRENCE_LOCKED`), pending-only guard (`409 OCCURRENCE_NOT_PENDING`), stop recalculation (`hasMixedFulfilment`, `fulfilmentMode`, `status`, `pickupStatus`), `DeliveryEvent`, and `AuditLog` (`FULFILMENT_SWITCHED`).
- All new endpoints are mounted exclusively on `shopRouter`; `employeeRouter` exposes no subscription fulfilment or mode-switching endpoints.

## 5. Known Limitations & Unresolved Blockers

1. **Billing integration gate (Phase 8.13.4):** Creating or updating a subscription to `STORE_PICKUP` or `HYBRID` intentionally returns `409 STORE_PICKUP_ACTIVATION_GATED` until `STORE_PICKUP_BILLING_INTEGRATION_READY` and `ENABLE_STORE_PICKUP_SUBSCRIPTIONS` are enabled after Phase 8.13.4 billing integration.
2. **Existing generated items on override creation:** Creating a `FULFILMENT_OVERRIDE` covering today does not auto-cancel already-generated pending items (avoiding silent mutation); Shop Owners switch already-generated pending items explicitly via the atomic switch endpoint / “Move to delivery” action.
3. **Isolated live MongoDB integration tests (11 tests):** Still safely deferred because a separate MongoDB Atlas test database (`dailydoodh_test`) is unavailable on the shared cluster; no writes are executed against the `dailydoodh` production database.
