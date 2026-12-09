# DailyDoodh — Phase 8.8: Shop Onboarding & Future Fulfillment Roadmap

## 1. Phase 8.8 Scope Implemented

### Super Admin Shop Onboarding
- **Plan Selection & Trial Calculation**: Super Admin can select any active SaaS plan (`BASIC`, `PROFESSIONAL`, `BUSINESS`, or custom active plans) when onboarding a new milk shop (`POST /api/admin/shops`). When omitted, `BASIC` remains the backwards-compatible default.
- **Duplicate & Transaction Safety**: Checks both existing `User` identities (`mobile` / `email`) and existing `Shop` contacts (`mobile` / `email`), validates optional UPI IDs, and provisions `Shop`, `ShopOwner`, `ShopSubscription` (2-calendar-month free trial), `ShopSubscriptionHistory`, default expense categories, and `AuditLog` inside a single capacity transaction.
- **Admin-Only Registration**: Shop creation remains restricted to authenticated `SUPER_ADMIN` accounts; no unrestricted public self-registration exists.

### Resumable Shop Owner Guided Setup (`/shop/setup`)
- **Live Progress Derivation (`GET /api/shop/onboarding`)**: Progress across all 7 setup steps is computed dynamically from real MongoDB domain records (`Shop`, `ShopSubscription`, `Product`, `ProductPrice`, `EmployeeProfile`, `DeliveryRoute`, `Customer`, `CustomerSubscription`, `ShopHoliday`, `DeliveryStop`) plus non-breaking additive preferences on `Shop.onboarding`:
  1. Confirm shop profile, contact details, and morning/evening delivery shifts.
  2. Review subscription plan, customer/employee limits, and 2-month free trial expiry.
  3. Configure milk/dairy products, units, and effective selling rates (reusing `ProductFormModal`).
  4. Add delivery employees, routes, and optional shop holidays.
  5. Add customers manually (with optional opening due/advance balances) or via CSV import.
  6. Configure customer milk subscriptions (daily, alternate-day, weekday schedules).
  7. Configure optional invoice logo branding, fixed shop UPI QR, WhatsApp templates, and launch operations.
- **Save, Skip, Dismiss & Resume**: Optional steps can be skipped (`PATCH /api/shop/onboarding`), checklists can be dismissed and restored on the Shop Dashboard, and existing operational shops are never forced through onboarding or have their trial dates altered.

---

## 2. Future Feature Compatibility Architecture (Documentation Only)

The following capabilities are **not implemented in Phase 8.8** (no POS, counter pickup workflow, or customer self-login routes have been added), and this section documents how the current domain model accommodates them cleanly in a future phase:

### A. Store Pickup (Counter Collection)
- **Fulfillment Mode Field**:
  - `CustomerSubscription`, `CustomerSubscriptionRevision`, and `DeliveryItem` currently model `deliveryShift` (`MORNING | EVENING`) and route/rider assignment (`assignedEmployeeId`, `routeId`).
  - Future support can add an optional additive `fulfillmentMode: 'HOME_DELIVERY' | 'STORE_PICKUP'` (defaulting to `'HOME_DELIVERY'` for all historical and existing records so zero existing queries or invoices break).
- **Daily Sheet & Route Separation**:
  - `DeliveryStop` generation can skip rider dispatch grouping when `fulfillmentMode === 'STORE_PICKUP'`, grouping pickup lines into a dedicated counter pickup queue filtered by shop & shift (`MORNING` / `EVENING`).
  - Rider mobile views (`DELIVERY_EMPLOYEE`) continue querying only `HOME_DELIVERY` stops assigned to that rider.
- **Billing & Ledger Compatibility**:
  - `DeliveryItem` rate resolution (`snapshotPricePaise`), `billingLockStatus`, `InvoiceLine`, and `CustomerLedgerEntry` already operate on delivered items regardless of whether fulfillment happened at the customer's door or shop counter. Store pickup items will flow into the exact same calendar-month invoice and ledger engine without schema changes to invoices or payments.

### B. Hybrid Subscriptions (Mixed Home Delivery + Store Pickup)
- **Per-Subscription Fulfillment & Shift Granularity**:
  - Because `Customer` supports multiple `CustomerSubscription` lines (keyed by customer + product + shift), a single household can hold e.g.:
    - Morning `HOME_DELIVERY` for Buffalo Milk (`1 L` daily), and
    - Evening `STORE_PICKUP` for Curd / Paneer (or weekday delivery + weekend pickup).
  - Alternatively, future revisions on `CustomerSubscriptionRevision` can allow `pickupWeekdays?: WeekdayName[]` while preserving historical `CustomerSubscriptionRevision` snapshots so past billing months remain immutable.
- **Unified Monthly Invoice & Opening Balance Handling**:
  - Both delivery and pickup fulfillment items for a customer aggregate onto one calendar-month `Invoice` and single `CustomerAccountBalance`, with zero duplication of customer records, UPI QR payment links, or WhatsApp receipts.

### C. Additive Shop Onboarding Field Reference
- Added optional `Shop.onboarding` subdocument (`currentStep`, `profileConfirmedAt`, `subscriptionReviewedAt`, `skippedSteps`, `dismissedAt`, `completedAt`, `lastSavedAt`).
- No existing collections, indexes, TTL rules, financial records, or trial schedules were modified or dropped.
