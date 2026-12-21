# DailyDoodh — Future Marketplace Architecture Roadmap (Phase 10)

> **Documentation only.** None of the features, schemas, APIs, or migrations described in this document are implemented yet. All current single-shop tenant isolation, financial ledgers, subscriptions, and rollout flags remain completely unchanged.

## 1. Strategic Goal

Today, DailyDoodh operates as a **multi-tenant SaaS** where each dairy shop independently manages its customers, staff, routes, products, pricing, deliveries, invoices, and ledgers. Customer portal accounts are created and enabled per shop (`shopId`).

**Phase 10 (Marketplace)** will optionally allow customers to register once, discover nearby participating dairy shops, browse public product catalogues, and hold **independent subscriptions with one or more shops**—without ever merging or blurring shop-specific financial records.

## 2. Core Architectural Principles

1. **Strict Tenant & Financial Isolation**: Each shop remains an independent accounting entity. Invoices, payments, refunds, advances, allocations, prices, and ledger entries **always** belong strictly to one `(shopId, customerId)` pair. Cross-shop ledger pooling is forbidden.
2. **Opt-In Shop Participation**: Shops explicitly opt into marketplace visibility and control which areas they serve and which products appear publicly.
3. **Zero Breaking Changes**: Existing shop-managed customers, credentials, deliveries, and billing continue working identically even if a customer never uses marketplace discovery.
4. **Verified Account Linking**: Existing shop-created customer records are never auto-claimed purely by matching phone number; linking requires explicit verification.
5. **Backward-Compatible Rollout**: Marketplace capabilities will ship behind dedicated default-`false` rollout flags.

## 3. Planned Phase 10 Capabilities

### 3.1 Global Customer Identity
- Separate **global customer account** entity (e.g., `GlobalCustomerIdentity`) keyed by verified mobile number, separate from shop-scoped `Customer` documents.
- Supports one global login managing links (`CustomerShopLink`) to zero, one, or many shop-scoped `Customer` records.
- Shop staff only ever see their own shop's `Customer` record and relationship—never a customer's links or activity at competing shops.

### 3.2 Public Mobile Registration
- Self-service signup using mobile number + OTP verification (SMS/WhatsApp provider TBD).
- Rate-limited, abuse-protected registration and recovery flows.
- Captures minimal profile details (name, preferred language EN/HI/TE, optional delivery location).

### 3.3 Verified Linking of Existing Shop-Specific Accounts
- When a globally registered customer already has an existing record at Shop A:
  - Initiate a **verified link request** using one of:
    - OTP sent to the mobile number stored on Shop A's customer record, **or**
    - Shop Owner approval code / QR invite generated inside Shop A's Customers panel.
  - Only after verification does `CustomerShopLink` transition to `ACTIVE`, granting the global customer access to Shop A's portal views (`My Milk`, `Calendar`, `Bills`, requests).
- Unlinking revokes portal access cleanly without deleting Shop A's historical financial or delivery records.

### 3.4 Nearby Shop Discovery
- Public read-only discovery endpoint returning **only** opted-in, active shops with public profiles:
  - Shop display name, locality/city, operating hours, ratings/verification badge (if introduced later), and supported fulfilment modes (home delivery, store pickup).
  - Never exposes internal shop metrics, customer counts, revenue, or private staff details.
- Geo-spatial or pincode/locality-based search with explicit distance/area bounds and caching to minimize database reads.

### 3.5 Delivery Serviceability
- Shop-defined serviceability rules: pincodes, locality lists, route zones, or optional geo-radius polygons.
- Server-side check evaluates whether a customer's delivery address is serviceable for morning/evening delivery and/or store pickup before allowing a subscription request.
- Supports waitlist / "notify me" feedback for unserviceable areas without creating shop customer records prematurely.

### 3.6 Public Product Catalogue
- Per-shop opt-in visibility flag on milk/dairy products (`isPubliclyListed`).
- Exposes read-only customer-facing fields: product name, unit (`L`, `500ml`, `kg`, `pack`), default retail rate, available shifts, fulfilment options, and short description.
- Keeps wholesale costs, supplier pricing, margins, and internal inventory controls private.

### 3.7 Customer Subscription Requests
- Customers submit a **marketplace subscription request** to a chosen shop for one or more products, shifts, recurrence pattern, start date, fulfilment mode, and delivery address.
- Request enters Shop Owner's **pending queue** (reusing the Phase 8.15.4 approval pattern).
- Shop Owner verifies serviceability, assigns route/delivery employee, confirms pricing/terms, and accepts or rejects with a reason.
- **No billing, delivery schedule, or ledger balance begins** until the shop explicitly accepts the request and creates/links the shop-scoped `Customer` + subscription records.

### 3.8 Multi-Shop Subscriptions
- A single global customer can hold simultaneous active subscriptions with multiple independent shops (e.g., Cow Milk from Shop A, Buffalo Milk/Curd from Shop B).
- **Dashboard & Navigation**:
  - Clear shop switcher / per-shop cards inside Home, My Milk, Calendar, and Bills.
  - Quantities and charges remain grouped strictly by **shop** and **product unit** (never combining incompatible units or summing dues across different shops into one misleading payment).
- **Payments & Billing**:
  - Invoices, PDFs, receipts, WhatsApp sharing, and fixed shop-specific UPI QR links remain strictly per shop (`pa`, `pn`, `cu=INR`).
  - Paying Shop A never affects Shop B's balance or ledger.

## 4. Suggested Phased Rollout (Post–Phase 9)

1. **10.1 — Identity & Linking Foundation**: `GlobalCustomerIdentity`, `CustomerShopLink`, OTP adapter abstraction, verified linking to existing shop accounts, rollout flags (`ENABLE_MARKETPLACE_AUTH=false`).
2. **10.2 — Shop Discovery & Public Catalogue**: Opt-in shop profile settings, serviceability rules, public product listing flags, read-only discovery APIs.
3. **10.3 — Subscription Request Workflow**: Customer discovery UI, cart/request submission, Shop Owner approval & route assignment integration.
4. **10.4 — Multi-Shop Customer Portal UX**: Shop switcher, grouped calendars and bills, strict tenant/unit separation acceptance tests.
5. **10.5 — Security, Privacy & Production Readiness**: Cross-tenant isolation audit, rate-limiting/OTP abuse review, data-retention/consent review, Android/Web QA.

## 5. Non-Negotiable Constraints

- Zero destructive migrations to existing `User`, `Customer`, `Subscription`, `Invoice`, `Payment`, `Refund`, or `LedgerEntry` collections.
- Preserve existing `SUPER_ADMIN`, `SHOP_OWNER`, `DELIVERY_EMPLOYEE`, and shop-scoped `CUSTOMER` auth flows.
- Never allow a shop to read another shop's customers, pricing, orders, or financial history.
- Keep all Phase 10 capabilities disabled by default until individually audited and approved.
