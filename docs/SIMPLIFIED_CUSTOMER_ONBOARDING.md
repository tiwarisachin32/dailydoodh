# DailyDoodh — Simplified Single-Step Customer Onboarding (Phase 8.14.2E)

## 1. Overview

Phase 8.14.2E replaces the multi-step customer setup flow with a single-step, mobile-friendly onboarding experience while preserving 100% of existing editing, migration, and advanced subscription capabilities.

Shop owners can now add a customer **and** start their initial milk subscription(s), delivery employee assignment, and route assignment in a single atomic operation.

---

## 2. Backend Architecture

### Endpoint
- **`POST /api/shop/customers/onboard`**
  - Protected by shop authentication, tenant scoping, writable subscription check (`requireWritableSubscription`), and strict Zod body validation (`onboardCustomerSchema`).
  - Registered in `server/src/routes/shopRoutes.ts` and handled by `handleOnboardCustomer` in `server/src/controllers/customerController.ts`.
  - Returns **`201 Created`** for fresh onboarding and **`200 OK`** for idempotent retries.

### Atomic & Idempotent Execution (`server/src/services/customerOnboardingService.ts`)
1. **Idempotency Guard**:
   - Reuses `DeliveryOperationRequestModel` with `operationType: 'CUSTOMER_ONBOARD'`.
   - Computes a canonical SHA-256 request hash per `(shopId, idempotencyKey)`.
   - Exact retry returns the stored normalized response without creating duplicate customers or double-counting plan capacity.
   - Same `idempotencyKey` with a modified payload fails with **`409 IDEMPOTENCY_KEY_CONFLICT`**.
2. **Upfront Validation (Before Any Write or Counter Mutation)**:
   - Checks active writable shop status, Indian mobile / WhatsApp formatting, duplicate customer mobile/WhatsApp/address checks (honoring `allowSharedMobile`), and opening balance rules.
   - Validates module entitlements (`DELIVERY`, `PICKUP`, `HYBRID`), `ENABLE_STORE_PICKUP_SUBSCRIPTIONS` rollout gate, product active + `availableForSubscriptions` flags, quantity min/step constraints, date ranges, and intra-batch overlaps (e.g., conflicting shifts/products in the same request).
3. **Shift Expansion (`MORNING` | `EVENING` | `BOTH`)**:
   - Each requested item with `shift: 'BOTH'` atomically expands into two distinct `CustomerSubscription` records (`deliveryShift: 'MORNING'` and `'EVENING'`), matching the existing subscription schema (`MORNING` / `EVENING`).
   - Customer `preferredShift` is derived automatically from all created shifts (`MORNING`, `EVENING`, or `BOTH`).
4. **Server-Authoritative Integer-Paise Pricing**:
   - Zod schemas use `.strict()` so client-submitted `pricePaise`, `totalPaise`, `amountPaise`, or charge overrides are rejected (`400`).
   - All `STANDARD_RATE` charges resolve on the server from `ProductPriceModel` effective on the subscription `startDate` using exact integer-paise half-up arithmetic.
5. **Transaction & Standalone Rollback**:
   - Executes customer creation (`createCustomerWithinSession`), initial subscription creations (`createCustomerSubscriptionWithinSession`), and idempotency record persistence inside `runCapacityTransaction`.
   - On standalone MongoDB instances without replica-set sessions (`!session`), performs deterministic compensating rollback (deleting newly created subscriptions, revisions, customer history docs, opening balance history, customer doc, and decrementing `ShopCounterModel.countedCustomers`) if any step fails.
6. **MongoDB Storage Efficiency**:
   - Reuses existing models (`CustomerModel`, `CustomerSubscriptionModel`, `CustomerSubscriptionRevisionModel`, `ShopCounterModel`, `DeliveryOperationRequestModel`, `AuditLogModel`) with zero new collections or redundant indexes.

---

## 3. Unified UI & Progressive Disclosure

### Single-Step Form (`src/features/shop/UnifiedCustomerOnboardingForm.tsx`)
- Wired through `CustomerFormModal` (`!customer` create mode) across `/shop/customers`, `/shop/customers?add=1`, and `ShopOnboardingWizardPage`.
- Edit mode (`CustomerFormModal` with existing `customer`) remains untouched.

### Primary Visible Fields
1. **Customer Essentials**: Full Name, Mobile Number, Delivery Address (with automatic non-blocking duplicate & inactive-match detection).
2. **Optional Daily Milk Subscription** (defaults to `DAILY` frequency; can be toggled off for Customer-Only creation):
   - Active Milk Product selector (with current shop rate).
   - Quantity per shift (calibrated to product `displayUnit`, min, and step).
   - Shift selector: **Morning**, **Evening**, or **Both Shifts**.
   - Start Date (defaults to today in IST).
   - Fulfilment Method (shown dynamically only when multiple fulfilment modes are active for the shop).
   - Live breakdown displaying **per-shift quantity vs. total daily quantity** and **estimated daily charge**.
3. **Delivery Assignment** (shown when Home Delivery applies):
   - Optional active Employee & Route dropdowns, with inline non-blocking links if no active products or employees exist yet.

### Collapsed Progressive Disclosure Accordions
- **Alternate-Day, Custom Schedule, Hybrid & Custom Pricing** (`ALTERNATE_DAYS`, `SELECTED_WEEKDAYS`, `WEEKDAYS`, `WEEKENDS`, `EVERY_N_DAYS`, `endDateExclusive`, `CUSTOMER_FIXED_RATE`, `HYBRID` shift/weekday rules, subscription notes).
- **Multiple Products / Subscriptions**: Add additional product/shift lines in the same atomic save.
- **Opening Balance Migration**: `DUE` / `ADVANCE`, amount in INR, as-of date, reference notes.
- **Additional Customer Details**: Alternate mobile, separate WhatsApp, email, flat/building/locality/landmark, city/state/PIN, stop sequence, delivery instructions, customer-since date, internal notes.

### Post-Creation Flow
- Displays saved Customer Code, status badge, created subscription breakdown, and two immediate actions: **Add Another Customer** (resets form with a fresh `idempotencyKey`) and **View Customer** (`/shop/customers/:id`).

---

## 4. Module Combinations & Rollout Gate Safety

| Active Modules (`ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`) | Onboarding Behavior |
|---|---|
| `DELIVERY` only | Home Delivery subscription + delivery assignment enabled |
| `PICKUP` only | Customer-only onboarding with clear gated notice |
| `POS` only | Customer-only onboarding with Counter POS guidance |
| `DELIVERY + PICKUP` | Home Delivery enabled; Pickup gated notice |
| `DELIVERY + POS` | Home Delivery subscription + delivery assignment enabled |
| `PICKUP + POS` | Customer-only onboarding with POS & Pickup gated notice |
| `DELIVERY + PICKUP + POS` | Home Delivery enabled; Pickup gated notice |

When `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=true` is enabled in the future and the shop holds `PICKUP`, `STORE_PICKUP` (and `HYBRID` when paired with `DELIVERY`) become selectable without code changes.

---

## 5. Customer Portal Readiness & Backward Compatibility

- Preserves normalized `mobile`, `whatsappNumber`, `customerCode`, and tenant isolation fields cleanly for future customer portal readiness without creating customer login accounts, passwords, OTPs, or invitations.
- Preserves `POST /api/shop/customers` and `POST /api/shop/customers/:id/subscriptions` identically for CSV imports, Customer Detail flows, and backward compatibility.
