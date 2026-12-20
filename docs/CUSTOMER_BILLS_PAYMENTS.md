# DailyDoodh — Customer Bills and Payments (Phase 8.15.5)

## Overview

Phase 8.15.5 enables **Bills** as the fifth primary navigation item in the Customer Portal (`Home`, `My Milk`, `Calendar`, `Bills`, `Profile`). All endpoints are **strictly read-only** and reuse the existing authoritative billing, ledger, PDF, and fixed UPI QR services.

## Feature Flags & Safety

- All four rollout flags remain disabled (`false`) by default in `.env.example` and production:
  - `ENABLE_ADMIN_BOOTSTRAP=false`
  - `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`
  - `ENABLE_POS_SALES=false`
  - `ENABLE_CUSTOMER_PORTAL=false`
- Zero database schema changes, migrations, resets, or production writes were introduced.
- Customers cannot initiate payment gateways, mark invoices paid, or create payments/allocations/ledger entries.

## Strictly Read-Only API Endpoints

All routes are mounted under `/api/customer` on `customerRouter` behind `assertCustomerPortalFeatureEnabled`, `requireDatabase`, `authenticate`, `requirePasswordChanged`, `requireRoles(USER_ROLES.CUSTOMER)`, `requireTenantScope`, and `attachSubscriptionState`.

Identity (`customerId = req.auth!.user._id`, `shopId = req.tenantShopId!`) is always derived exclusively from the authenticated session.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/customer/bills/summary` | Account totals (outstanding dues, available advance, latest issued invoice, counts, eligible UPI assistance) |
| `GET` | `/api/customer/bills/invoices` | Paginated issued invoices (`POSTED` and `VOIDED`; `DRAFT` strictly excluded) |
| `GET` | `/api/customer/bills/invoices/:id` | Invoice details, product-wise lines, previous dues snapshot, and active allocations |
| `GET` | `/api/customer/bills/invoices/:id/pdf` | Authenticated invoice PDF (`inline` or `download=1`) |
| `GET` | `/api/customer/bills/payments` | Paginated customer payment history (`POSTED` and `REVERSED`) |
| `GET` | `/api/customer/bills/payments/:id/pdf` | Authenticated payment receipt PDF |
| `GET` | `/api/customer/bills/refunds` | Paginated customer refund history |
| `GET` | `/api/customer/bills/refunds/:id/pdf` | Authenticated refund receipt PDF |
| `GET` | `/api/customer/bills/statement` | Customer-safe account statement summary and ledger rows for a bounded date range |
| `GET` | `/api/customer/bills/statement/pdf` | Authenticated customer account statement PDF |

## Key Safeguards

- **Cross-customer & cross-shop isolation**: Every lookup scopes by `{ shopId, customerId }` and returns `404` for unauthorized, missing, or `DRAFT` documents.
- **No internal data leakage**: Internal `notes`, employee/admin IDs (`createdBy`, `postedBy`, `voidedBy`, `recordedByUserId`, `collectedByEmployeeId`, `reversedBy`), `operationId`, internal snapshots, and migration metadata are stripped from all JSON responses.
- **Distinct financial labels**: The Bills screen clearly separates **Total Outstanding Due**, **Available Advance Balance**, **Latest Issued Invoice** (`invoiceTotalPaise` vs `remainingPayablePaise`), and **Current Month Milk Charges** (provisional delivered charges from Home, not final invoices).
- **Fixed UPI Payment Assistance**: Reuses `resolveShopUpiSettings` and `generateFixedUpiQrDataUrl`. Displayed only when the shop is `ACTIVE`, not expired/read-only, `enableUpiQr === true`, and the UPI configuration is valid. Generated `upi://pay?...` URIs strictly omit any `am=` parameter and include a clear confirmation disclaimer.
- **Expired shop historical access**: Read-only access to past invoices, payments, refunds, statements, and PDFs remains available when a shop subscription expires; UPI payment assistance is suppressed during read-only state.
- **PDF security headers**: All PDF endpoints set `Content-Type: application/pdf`, sanitized `Content-Disposition`, `Cache-Control: private, no-store`, and `X-Content-Type-Options: nosniff`.
