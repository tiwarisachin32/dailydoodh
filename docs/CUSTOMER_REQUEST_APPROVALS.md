# Customer Request Approvals and Cutoff Policies (Phase 8.15.4)

## Overview
Phase 8.15.4 connects customer milk change requests (submitted in Phase 8.15.3) to existing DailyDoodh delivery, pickup, vacation, and subscription operations through shop-configurable approval policies and `Asia/Kolkata` (IST) shift cutoff rules.

All four deployment rollout flags remain disabled (`false`) by default in `.env.example`:
- `ENABLE_ADMIN_BOOTSTRAP=false`
- `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`
- `ENABLE_POS_SALES=false`
- `ENABLE_CUSTOMER_PORTAL=false`

## Storage & Architecture
- **Zero new MongoDB collections**:
  - Shop policies are stored in the optional `Shop.customerRequestPolicy` embedded subdocument (`default: undefined`).
  - Decision, cutoff, retry, and linkage metadata live directly on `CustomerMilkRequest`.
- **Safe opt-in for existing shops**:
  - When `Shop.customerRequestPolicy` is absent or `policyEnabled !== true`, all requests strictly require manual Shop Owner approval.
  - Existing shops never gain automatic processing unexpectedly.
- **No new primary nav items or lazy routes**:
  - Shop request management lives in **Customers → Customer Requests** (`/shop/customers?tab=requests`) with an inline policy modal (`CustomerRequestPolicyModal`).
  - The Shop Owner dashboard surfaces pending request counts inside the pending-work section when `ENABLE_CUSTOMER_PORTAL=true`.

## Default Approval Policy (Recommended)
| Rule Key | Default Mode |
| --- | --- |
| `SKIP_DELIVERY` | `AUTO_BEFORE_CUTOFF` |
| `TEMP_QTY_DECREASE` | `AUTO_BEFORE_CUTOFF` |
| `VACATION` | `AUTO_BEFORE_CUTOFF` |
| `TEMP_QTY_INCREASE` | `MANUAL` |
| `EXTRA_MILK` | `MANUAL` |
| `VACATION_RESUME` | `MANUAL` |
| `SUBSCRIPTION_CHANGE` | `MANUAL` |
| `FULFILMENT_CHANGE` | `MANUAL` |

## Cutoff Rules (`Asia/Kolkata`)
- **Morning shift default**: previous day at `20:00` IST (`daysBefore: 1, timeHhMm: '20:00'`).
- **Evening shift default**: same day at `12:00` IST (`daysBefore: 0, timeHhMm: '12:00'`).
- **Both shifts (`ALL_SHIFTS`)**: evaluated against both Morning and Evening cutoffs; the earliest deadline governs.
- **Multi-day ranges (e.g., vacations)**: every affected date is checked server-side.
- **Pickup & hybrid schedules**: controlled by `applyToPickupSchedules` (default `true`).
- **Late requests**: never auto-approved. Manual owner approval after cutoff is allowed only when `allowOwnerLateApproval` is enabled, and marks `ownerOverrideLate: true`.

## Atomic Approval, Reuse & Rollback
1. Revalidates shop active state, subscription entitlement, customer active status, IST cutoff, and occurrence locks (`billingLockStatus === 'LOCKED'` or finalized delivery/pickup status).
2. Claims the request atomically using `findOneAndUpdate({ _id, shopId, status: 'PENDING', version }, ...)` to prevent concurrent/duplicate approvals.
3. Calls existing operational services with deterministic idempotency key `creq-apply-<requestId>`:
   - `SKIP_DELIVERY` / `QUANTITY_OVERRIDE` / `EXTRA_MILK` / `VACATION` → `createCustomerDeliveryException`
   - `VACATION_RESUME` → `cancelCustomerDeliveryException`, `updateCustomerDeliveryException`, or `endCustomerDeliveryExceptionEarly`
   - `SUBSCRIPTION_CHANGE` → `transitionCustomerSubscriptionStatus` and/or `updateCustomerSubscription`
4. Marks request `APPLIED` with `appliedEntityType` and `appliedEntityId`.
5. On operational failure, **rolls back** `APPROVED → PENDING`, stores a sanitized `applicationError`, writes `CUSTOMER_MILK_REQUEST_APPLICATION_FAILED` to the audit log, and rethrows so no false success is ever reported.
6. Never directly creates invoices, ledger entries, or payments. Monthly billing continues to reflect only actual fulfilled quantities.

## Shop Owner API Endpoints
All routes are mounted under `/api/shop` (`SHOP_OWNER` role, tenant-isolated, gated by `ENABLE_CUSTOMER_PORTAL`):
- `GET /api/shop/customer-requests` — list requests with status/type/shift/customer filters, counts, effective policy, pagination.
- `GET /api/shop/customer-requests/policy` — fetch shop policy and recommended defaults.
- `PUT /api/shop/customer-requests/policy` — update shop policy (`requireWritableSubscription`, audit logged).
- `POST /api/shop/customer-requests/:id/approve` — approve & apply (`requireWritableSubscription`).
- `POST /api/shop/customer-requests/:id/reject` — reject with required reason (`requireWritableSubscription`).
