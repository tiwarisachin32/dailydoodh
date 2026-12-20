# Customer Dashboard, My Milk & Milk Calendar (Phase 8.15.2)

## Overview

Phase 8.15.2 introduces a simple, read-only customer experience inside the DailyDoodh Customer Portal so authenticated customers can inspect their daily milk, active subscriptions, and monthly milk calendar without modifying orders or accessing staff operations.

All four global rollout flags remain disabled by default:

- `ENABLE_ADMIN_BOOTSTRAP=false`
- `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`
- `ENABLE_POS_SALES=false`
- `ENABLE_CUSTOMER_PORTAL=false`

## Routes & API Endpoints

All customer API endpoints sit under `/api/customer` behind the rollout gate (`ENABLE_CUSTOMER_PORTAL`), database readiness check, session authentication, mandatory password-change enforcement, `CUSTOMER` role verification, tenant scope enforcement, and subscription state resolution.

| Method | Path | Purpose |
| ------ | ---- | ------- |
| `GET` | `/api/customer/profile` | Customer profile & milk shop contact details (Phase 8.15.1) |
| `GET` | `/api/customer/dashboard` | Today's milk, next scheduled occurrence, current month unit-safe summary, provisional milk charges, active subscriptions, and shop contact details |
| `GET` | `/api/customer/subscriptions` | Read-only subscription details (active, paused, stopped) with effective rates, shifts, frequency, fulfilment mode, and effective dates |
| `GET` | `/api/customer/calendar?month=YYYY-MM` | Bounded monthly calendar separating actual recorded fulfilment from projected upcoming schedules |

### Query & Window Constraints

- `customerPortalCalendarQuerySchema` uses `.strict()`, accepting only `month` in `YYYY-MM` format and rejecting unknown parameters such as spoofed `customerId` or `shopId`.
- `validateCalendarMonthParam` bounds calendar navigation to `24` months in the past and `6` months ahead relative to the current IST (`Asia/Kolkata`) month.

## Data Reuse & Read-Only Guarantee

- Zero new MongoDB collections, schema migrations, or indexes were added.
- Zero delivery/pickup records are generated or written when viewing the dashboard or calendar.
- Reuses existing IST recurrence, pricing, holiday, vacation, skip, quantity override, planned extra, and hybrid fulfilment services (`subscriptionScheduleService.ts`, `scheduleMath.ts`, `fulfilmentResolver.ts`).
- Historical read-only access is preserved when a shop's SaaS subscription is `EXPIRED` (`isReadOnly: true`, `permissions.readOnlyHistoricalAccess: true`).

## Actual vs. Projected Separation

Each calendar line explicitly carries `recordKind: 'ACTUAL' | 'PROJECTED'`:

- **Actual (`ACTUAL`)**: Derived from persisted `DeliveryItem` records with strict field projections (`DELIVERED`, `COLLECTED`, `PARTIALLY_FULFILLED`, `PENDING`, `SKIPPED`, `CANCELLED`, `VACATION`, `HOLIDAY`).
- **Projected (`PROJECTED`)**: Computed on the fly via `getCustomerMonthlyCalendar` for occurrences without actual records (`SCHEDULED`, `PLANNED_EXTRA`, `VACATION`, `HOLIDAY`, `SKIPPED`).
- On the UI, actual recorded entries render with solid borders while projected schedules render with dashed borders.

## Unit Safety & Charges Disclaimer

- Fulfilled quantities are grouped per product and per base unit (`ML`, `GRAM`, `PIECE`, `PACKET`). Incompatible units are never combined into a single total.
- Current month milk charges reflect recorded fulfilled items with resolved rates and are explicitly labelled as **provisional** and separate from final monthly invoices or outstanding dues.
- Missing rates set `hasMissingRates: true` and are never silently treated as ₹0.

## Security & Privacy Safeguards

- `customerId` and `shopId` are derived exclusively from `req.auth.user._id` and `req.tenantShopId` — never from request parameters, query strings, or bodies.
- Strict MongoDB projections omit `notes`, `completionReason`, `deliveredBy`, `collectedBy`, `createdBy`, `updatedBy`, `operationId`, `lockedBy`, `lockedInvoiceId`, `billingLockStatus`, and `portalPasswordHash`.
- No employee personal information, internal notes, route internals, shop expenses, other customers, or admin data are exposed.

## Navigation & Deferred Scope

- Enabled `CustomerShell` navigation items (4 total): **Home** (`/customer`), **My Milk** (`/customer/my-milk`), **Calendar** (`/customer/calendar`), **Profile** (`/customer/profile`).
- **Bills** (`/customer/bills`) remains unrendered and reserved for Phase 8.15.5.
- Order modifications, pause/skip requests, approvals, payment actions, POS checkout, and Android apps are intentionally out of scope for Phase 8.15.2.
