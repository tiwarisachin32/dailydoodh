# DailyDoodh — Business Event Notification Integration (Phase 9.7.3)

- **Status**: Implemented behind `ENABLE_IN_APP_NOTIFICATIONS=false` (no rollout flag enabled, no historical backfill, no push/FCM, no scheduled reminders, no SMS/email verification, no delivery location features).
- **Architecture**: MongoDB-first durable outbox (`NotificationEventOutbox`) paired with batched recipient resolution and `createNotificationsBatch` (zero external queues, Redis, or paid infrastructure).

## 1. Implemented Business Events

### Customer (`CUSTOMER`)
| Event Type | Trigger Workflow | Logical Unit / Scope | Category | Priority | Deep Link |
|---|---|---|---|---|---|
| `CUST_DELIVERY_COMPLETED` | `completeDeliveryStop`, `completeDeliveryItem`, `bulkCompleteDeliveries` | 1 per delivery stop & shift when terminal (`DELIVERED` / `COMPLETED_WITH_EXCEPTIONS`) | `DELIVERY` | `NORMAL` | `/customer/calendar` |
| `CUST_DELIVERY_NOT_DELIVERED` | `completeDeliveryItem`, `markDeliveryItemNotDelivered`, `cancelDeliveryItem` | 1 per delivery stop & shift when terminal (`NOT_DELIVERED` / `CANCELLED`) | `DELIVERY` | `HIGH` | `/customer/calendar` |
| `CUST_PICKUP_COLLECTED` | `confirmPickupItem` | 1 per pickup stop & shift when terminal (`COLLECTED` / `PARTIALLY_COLLECTED`) | `DELIVERY` | `NORMAL` | `/customer/calendar` |
| `CUST_PICKUP_NOT_COLLECTED` | `markPickupItemNotCollected`, `cancelPickupItem` | 1 per pickup stop & shift when terminal (`NOT_COLLECTED` / `CANCELLED`) | `DELIVERY` | `HIGH` | `/customer/calendar` |
| `CUST_REQUEST_APPROVED` | `approveAndApplyCustomerMilkRequest` (manual or auto-policy) | 1 per approved request | `REQUEST` | `HIGH` | `/customer/my-milk` |
| `CUST_REQUEST_REJECTED` | `rejectCustomerMilkRequest` | 1 per rejected request | `REQUEST` | `HIGH` | `/customer/my-milk` |
| `CUST_INVOICE_ISSUED` | `generateCustomerInvoice`, bulk monthly billing (`executeBulkJobItems`) | 1 per posted invoice | `BILLING` | `HIGH` | `/customer/bills` |
| `CUST_INVOICE_REISSUED` | `reissueInvoice` -> `generateCustomerInvoice` | 1 per reissued invoice | `BILLING` | `HIGH` | `/customer/bills` |
| `CUST_INVOICE_VOIDED` | `voidInvoice` | 1 per voided invoice | `BILLING` | `HIGH` | `/customer/bills` |
| `CUST_PAYMENT_RECORDED` | `recordCustomerPayment` | 1 per payment | `PAYMENT` | `HIGH` | `/customer/bills` |
| `CUST_PAYMENT_REVERSED` | `reverseCustomerPayment` | 1 per reversed payment | `PAYMENT` | `HIGH` | `/customer/bills` |
| `CUST_REFUND_RECORDED` | `createCustomerRefund` | 1 per completed refund | `PAYMENT` | `NORMAL` | `/customer/bills` |
| `CUST_SHOP_HOLIDAY_NOTICE` | `createShopHoliday`, `updateShopHoliday`, `cancelShopHoliday` | Active portal-eligible subscribed customers | `SCHEDULE` | `NORMAL` | `/customer/calendar` |
| `CUST_PRODUCT_PRICE_CHANGED` | `createProductPrice` | Active `STANDARD_RATE` subscribers of that product only (excludes `CUSTOMER_FIXED_RATE` and unsubscribed) | `BILLING` | `NORMAL` | `/customer/my-milk` |

### Shop Owner (`SHOP_OWNER`)
| Event Type | Trigger Workflow | Category | Priority | Deep Link |
|---|---|---|---|---|
| `OWNER_CUSTOMER_REQUEST_SUBMITTED` | `submitCustomerMilkRequest` (manual review or auto-apply rollback to `PENDING`) | `REQUEST` | `HIGH` | `/shop/customers/:customerId` |
| `OWNER_SAAS_PAYMENT_VERIFIED` | `verifySaasSubscriptionPayment` (`VERIFIED`) | `SUBSCRIPTION` | `HIGH` | `/shop/subscription` |
| `OWNER_SAAS_PAYMENT_REJECTED` | `verifySaasSubscriptionPayment` (`REJECTED`) | `SUBSCRIPTION` | `HIGH` | `/shop/subscription` |

### Delivery Employee (`DELIVERY_EMPLOYEE`)
| Event Type | Trigger Workflow | Category | Priority | Deep Link |
|---|---|---|---|---|
| `EMP_CUSTOMER_ASSIGNED` | `assignCustomer`, `bulkAssignCustomers`, `reassignDeliveryStops` (new assignee) | `DELIVERY` | `HIGH` | `/employee/deliveries` |
| `EMP_CUSTOMER_UNASSIGNED` | `assignCustomer`, `bulkAssignCustomers`, `reassignDeliveryStops` (previous assignee) | `DELIVERY` | `NORMAL` | `/employee/deliveries` |
| `EMP_CUSTOMER_CHANGE_APPLIED` | `approveAndApplyCustomerMilkRequest` (skip, vacation, resume, qty override, extra milk, subscription change) -> assigned + active temporary coverage employees | `DELIVERY` | `HIGH` | `/employee/deliveries` |
| `EMP_SHOP_HOLIDAY_SCHEDULED` | `createShopHoliday`, `updateShopHoliday`, `cancelShopHoliday` -> active delivery employees | `SCHEDULE` | `NORMAL` | `/employee/deliveries` |
| `EMP_LEAVE_RECORDED` | `createEmployeeLeaveWithCoverage`, `updateEmployeeLeave`, `cancelEmployeeLeave` (Shop Owner–managed) | `SCHEDULE` | `NORMAL` | `/employee/profile` |
| `EMP_TEMP_ASSIGNMENT_CREATED` | `createEmployeeLeaveWithCoverage`, `assignLeaveCoverage`, `updateTemporaryAssignment` | `DELIVERY` | `HIGH` | `/employee/deliveries` |
| `EMP_TEMP_ASSIGNMENT_CANCELLED` | `cancelTemporaryAssignment`, replacement swapped in `updateTemporaryAssignment` | `DELIVERY` | `NORMAL` | `/employee/deliveries` |

### Platform Admin (`SUPER_ADMIN`) — Web In-App Only
| Event Type | Trigger Workflow | Category | Priority | Deep Link |
|---|---|---|---|---|
| `ADMIN_SHOP_REGISTERED` | `adminController.createShop` | `SYSTEM` | `NORMAL` | `/admin/shops/:shopId` |
| `ADMIN_SAAS_PAYMENT_SUBMITTED` | `submitShopSubscriptionPayment` | `SUBSCRIPTION` | `HIGH` | `/admin/subscription-payments` |

### Explicitly Unsupported Workflow (Not Implemented)
- **Employee leave request submission / leave approval or rejection**: DailyDoodh does not currently have an employee-initiated leave request workflow. Employee leave is strictly Shop Owner–managed (`createEmployeeLeaveWithCoverage`, `updateEmployeeLeave`, `cancelEmployeeLeave`, `assignLeaveCoverage`, `updateTemporaryAssignment`, `cancelTemporaryAssignment`). No leave-request workflow was fabricated in Phase 9.7.3.

## 2. Durable Outbox Architecture & Delivery Guarantees

- **Collection**: `NotificationEventOutbox` (`server/src/models/NotificationEventOutbox.ts`)
  - Unique `eventId` index prevents duplicate processing across retries and bulk operations.
  - Compound `{ status, nextAttemptAt, leaseExpiresAt }` index supports fast claiming of due `PENDING` and stale-lease `PROCESSING` events.
  - Automatic TTL cleanup via `expiresAt`:
    - `COMPLETED`: 7 days.
    - `FAILED` / `PENDING`: 14 days.
- **Rollout flag short-circuit**: When `ENABLE_IN_APP_NOTIFICATIONS=false`, `enqueueBusinessNotificationEvent`, `enqueueBusinessNotificationEventsBatch`, `dispatchBusinessNotificationEventNow`, `emitCommittedBusinessEvent`, `emitCommittedBusinessEventsBatch`, and `recoverPendingNotificationEvents` perform zero database writes and return immediately.
- **Post-commit isolation**: Every business hook runs strictly after the financial/operational transaction commits. Dispatch failures are caught, recorded as safe short `lastErrorCode` values, and **never** roll back or fail committed business operations.
- **Retries & recovery**:
  - Atomic `findOneAndUpdate` lease claiming (60-second lease).
  - Bounded exponential backoff (`10s`, `30s`, `2m`, `10m`) up to `maxAttempts = 5`, then marked `FAILED`.
  - Gentle non-blocking startup recovery (`recoverPendingNotificationEvents({ limit: 25 })`) runs in `server.ts` only when `ENABLE_IN_APP_NOTIFICATIONS=true`.
- **Known limitations (MongoDB-first, no external queue)**:
  - Delivery is best-effort immediate post-commit with at-least-once outbox execution and idempotent `dedupeKey` deduplication.
  - If the Node process restarts mid-dispatch, pending or stale-lease events recover on the next server startup (or maintenance trigger) rather than via a continuous background polling daemon.

## 3. Recipient Safety, Batching & Storage Impact

- **Zero N+1 queries**: `createNotificationsBatch` fetches all recipient preferences in a single `$or`/`$in` query and inserts via `insertMany(..., { ordered: false })`, ignoring duplicate `11000` errors. Bulk monthly billing and bulk stop completion collect events and write them via `enqueueBusinessNotificationEventsBatch`.
- **Strict authorization & tenant isolation**:
  - Customers require `portalAccessStatus: 'ACTIVE'` and shop module eligibility (`hasActiveHomeDelivery`, `hasActivePickup`, or `hasHistoricalSubscriptionModule` for historical billing/payment/refund/request updates).
  - Product price changes query active `CustomerSubscriptionRevision` documents with `pricingMode: 'STANDARD_RATE'` and `CustomerSubscription.status: 'ACTIVE'` only — `CUSTOMER_FIXED_RATE` and unsubscribed customers never receive them.
  - Staff/admin recipients require `User.status: 'ACTIVE'` and matching `shopId` (`null` for `SUPER_ADMIN`).
  - Expired shop subscriptions still permit `OWNER_SAAS_PAYMENT_*` and historical customer billing/payment/refund notifications.
- **Privacy**: Compact template parameters only (no OTPs, tokens, exact GPS coordinates, full addresses, mobile numbers, emails, or bank/UPI credentials).
- **Storage impact**:
  - Notification records expire after 60 days by default (Phase 9.7.2 TTL).
  - Completed outbox records expire after 7 days; failed outbox records expire after 14 days.
  - Logical stop/shift deduplication prevents item-level notification multiplication for multi-product deliveries and pickups.

## 4. Rollout Safeguards

- `ENABLE_IN_APP_NOTIFICATIONS` remains `false` by default in `.env.example`, `server/src/config/env.ts`, and `render.yaml`.
- `ENABLE_PUSH_NOTIFICATIONS` and `ENABLE_SCHEDULED_REMINDERS` remain `false`.
- No existing data, financial logic, Web/PWA behavior, or Android authentication configuration was changed.
