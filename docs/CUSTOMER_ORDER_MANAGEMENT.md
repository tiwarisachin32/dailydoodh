# DailyDoodh — Customer Milk Order Management (Phase 8.15.3)

## Overview

Phase 8.15.3 introduces customer self-service milk change requests inside the existing Customer Portal without mutating active schedules, deliveries, invoices, or customer ledgers. All customer-submitted changes are saved strictly as **`PENDING`** requests awaiting future shop review and approval (Phase 8.15.4).

## Rollout Gate & Safety

- Controlled by `ENABLE_CUSTOMER_PORTAL` (remains `false` by default in `.env.example` and production).
- Preserves existing disabled flags: `ENABLE_ADMIN_BOOTSTRAP=false`, `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`, `ENABLE_POS_SALES=false`.
- `MONGODB_DB_NAME` remains `dailydoodh`.
- No automatic approvals, shop approval screens, configurable cutoff policies, Bills screens, online payments, POS checkout, or Android changes are included in this phase.

## Data Model Isolation

- Model: `server/src/models/CustomerMilkRequest.ts`
- Strictly separated from `CustomerDeliveryException`, `DeliveryItem`, `CustomerSubscription`, invoices, and ledger records so pending submissions cannot alter operational or financial totals.
- Request types: `SKIP_DELIVERY`, `QUANTITY_OVERRIDE`, `EXTRA_MILK`, `VACATION`, `VACATION_RESUME`, `SUBSCRIPTION_CHANGE`.
- Request statuses: `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`, `APPLIED`.
- Indexes:
  - Unique `{ shopId, requestCode }`
  - `{ shopId, customerId, status, startDate }`
  - `{ shopId, customerId, createdAt: -1 }`
  - Unique partial `{ shopId, customerId, idempotencyKey }` (`idempotencyKey: { $type: 'string' }`)

## API Endpoints

All endpoints are mounted under `/api/customer` (`server/src/routes/customerRoutes.ts`) and protected by portal rollout gate, database readiness, authentication, mandatory password change completion, `CUSTOMER` role enforcement, tenant scoping, and shop subscription state attachment:

| Method & Path | Purpose |
| --- | --- |
| `GET /api/customer/requests/options` | Returns customer subscriptions (with unit min/step & rates), subscription-enabled extra products, scheduled vacations, IST date bounds, and `canSubmitRequests`. |
| `GET /api/customer/requests` | Lists the authenticated customer's requests with status filter (`ALL`, `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`, `APPLIED`) and counts. Allowed in read-only expired-shop mode for historical viewing. |
| `POST /api/customer/requests/preview` | Zero-write server-authoritative validation & price impact preview before confirmation. |
| `POST /api/customer/requests` | Submits a `PENDING` request with idempotency (`idempotencyKey`), duplicate/conflict checks, and audit logging (`CUSTOMER_MILK_REQUEST_SUBMITTED`). |
| `POST /api/customer/requests/:id/cancel` | Cancels an owner's `PENDING` request with audit logging (`CUSTOMER_MILK_REQUEST_CANCELLED`). |

## Security & Validation Rules

- `customerId` and `shopId` are derived exclusively from `req.auth!.user._id` and `req.tenantShopId!`.
- Strict Zod schemas (`.strict()`) reject any client-supplied price/amount fields, `status`, `customerId`, or `shopId`.
- Server recalculates `estimatedUnitPricePaise`, `estimatedPricingQuantityBase`, `estimatedAmountPaise`, and `estimatedDeltaAmountPaise` using authoritative subscription fixed rates or active `ProductPrice` records.
- Rejects historical dates (`< todayIst`), dates beyond 180 days, completed/collected/cancelled occurrences, invoice-locked occurrences, shop holidays, overlapping scheduled vacations, invalid quantity min/step constraints, and duplicate/conflicting `PENDING` requests.
- Expired or inactive shops retain read-only historical access but receive `403 SHOP_READ_ONLY` for preview, submit, and cancel actions. Inactive/paused customers receive `403 CUSTOMER_INACTIVE`.

## Customer Portal Experience

- No new primary navigation items were added (`CustomerShell` remains at 4 items: `Home`, `My Milk`, `Calendar`, `Profile`; `Bills` remains hidden).
- **Customer Home**: Contextual **Manage My Milk** action row (`Skip Milk`, `Change Qty`, `Extra Milk`, `Vacation`) plus pending request count badge.
- **My Milk**: Per-subscription `Skip` and `Request Change` actions, `Vacation` / `Resume Early` controls, and the **My Requests** section (`#my-requests`) with status filtering and inline cancellation confirmation for pending requests.
- **Milk Calendar**: Selected-date contextual request buttons (today and future dates only) and a distinct pending-request notice when a date has unapplied pending requests.
- **3-Step Request Modal**: Select action & date(s) → choose details & quantity → review server-calculated price impact & confirm (generates a fresh `idempotencyKey` per review session).
- Full English (`en-IN`), Hindi (`hi-IN`), and Telugu (`te-IN`) translations.

## Verification

- Test suite: `server/tests/phase8153CustomerOrderManagement.test.ts`
- Run full checks: `npm run typecheck`, `npm run build`, `npx vitest run --maxWorkers=2 --reporter=dot`, EN/HI/TE locale parity, secret scan, and `bun audit`.

## Deferred to Future Phases

- Shop approval/rejection workflow and automatic application of approved requests (Phase 8.15.4).
- Configurable shop cutoff policies (Phase 8.15.4).
- Customer Bills & payment history screen (Phase 8.15.5).
