# DailyDoodh — Phase 8.14.1: POS Architecture & Employee Permissions

Phase 8.14.1 establishes the architectural, permission, feature-gating, and navigation foundation for **Walk-in Sales & Point of Sale (POS)** management inside DailyDoodh without modifying historical subscription, delivery, pickup, or ledger behavior.

- **Runtime MongoDB collections added in Phase 8.14.1**: `0`
- **Runtime MongoDB indexes added in Phase 8.14.1**: `0`
- **Destructive migrations / schema drops / backfills**: `0`
- **Platform feature gate**: `ENABLE_POS_SALES=false` (`.env.example` & `server/src/config/env.ts`)
- **Shop opt-in setting**: `shop.posSettings.enabled=false` (disabled by default for every shop)
- **Role strategy**: Reuses existing `DELIVERY_EMPLOYEE` user accounts and `EmployeeProfile` permissions (zero new `UserRole` enum values)

---

## 1. Audit of Existing Models & Finance Boundaries

| Existing Model / Service | Current Responsibilities | Reuse vs Isolation Decision for POS |
| --- | --- | --- |
| `Product` (`server/src/models/Product.ts`) | Shop-scoped catalog items (`productCode`, `name`, `category`, `baseUnit` [`ML`, `GRAM`, `PIECE`, `PACKET`], `displayUnit`, `pricingQuantityBase` [`1000` or `1`], `minimumQuantityBase`, `quantityStepBase`, `status`, `version`). | **Reused directly.** Walk-in POS items share the shop product catalog and base/display units so shops maintain one single product master. |
| `ProductPrice` (`server/src/models/ProductPrice.ts`) | Effective-dated `STANDARD_RATE` pricing (`pricePaise`, `pricingQuantityBase`, `effectiveFromDate`, `effectiveToDateExclusive`, `status`), resolved via `resolveEffectiveProductPrice`. | **Reused directly (read-only).** POS resolves the effective today (`Asia/Kolkata`) `STANDARD_RATE` via `resolveEffectiveProductPrice` and snapshots `pricePaise` and `pricingQuantityBase` onto each POS line. `CUSTOMER_FIXED_RATE` is strictly subscription-only unless explicitly opted into in a later phase and is never exposed to unauthorized POS staff. |
| `Customer` (`server/src/models/Customer.ts`) | Registered recurring customers (`customerCode`, `fullName`, `mobile`, address, route, `openingBalancePaise`). | **Optional linkage only.** Walk-in sales support anonymous customers (`customerId: null`) by default, with an optional read-only association (`customerId`) for existing registered customers when enabled by `shop.posSettings.allowRegisteredCustomerAssociation`. |
| `EmployeeProfile` (`server/src/models/EmployeeProfile.ts`) | Staff operational permissions (`permissions`), route assignments (`assignedRouteIds`), and status. Reuses `DELIVERY_EMPLOYEE` accounts. | **Extended additively.** Adds `canHandlePosSales` plus 6 granular POS capability flags (all defaulting to `false`). Non-delivery employees (including `POS_ONLY` and `STORE_PICKUP_AND_POS`) require zero delivery routes. |
| `DeliveryItem` / `DeliveryStop` | Scheduled daily occurrences for `HOME_DELIVERY` and `STORE_PICKUP` (`status`, `pickupStatus`, `billingLockStatus`). | **Strictly isolated.** Counter walk-in POS sales are ad-hoc immediate point-of-sale transactions, NOT scheduled route/pickup occurrences, so they never enter `DeliveryItem` or `DeliveryStop`. |
| `Invoice` / `InvoiceLine` / `CustomerLedgerEntry` | Monthly subscription cycle invoices and immutable double-entry customer receivables ledger. | **Strictly isolated.** Anonymous walk-in POS sales NEVER create `Invoice` or `CustomerLedgerEntry` records. Optional registered-customer POS association stores a receipt reference only and NEVER feeds subscription invoices or receivable balances. |
| `CustomerPayment` (`server/src/models/CustomerPayment.ts`) | Registered customer payments against subscription dues/advances (`customerId` required, allocated to `Invoice` / `OPENING_DUE`). | **Strictly isolated.** `CustomerPayment` assumes `customerId` + ledger allocation. POS sales capture settlement legs directly on `PosSale` so walk-in cash/UPI receipts never pollute `CustomerPayment` allocations or inflate subscription collections. |
| `Expense` (`server/src/models/Expense.ts`) | Shop operating outflow ledger (`expenseNumber`, `expenseCategoryId`, `amountPaise`). | **Strictly isolated.** POS staff have zero read/write access to shop expenses. |
| `ShopCounter` (`server/src/models/ShopCounter.ts`) | Atomic per-shop sequence & capacity counters (`invoiceSeq`, `paymentSeq`, etc.) updated inside transactions. | **Planned additive extension (Phase 8.14.2).** Future phases add `posSaleSeq`, `posReceiptSeq`, and `posRefundSeq` (optional fields) without altering existing `countedCustomers` or `activeEmployees` behavior. |
| `financeReportService` (`server/src/services/financeReportService.ts`) | Authoritative shop financial dashboard, billing, dues, collections, cash movement, and unbilled delivery reports. | **Strictly separated reporting buckets.** Future POS metrics (Phase 8.14.4+) will appear in dedicated POS gross/net/refund/method fields and will never double-count POS receipts inside `CustomerPayment` collections or `Invoice` billed totals. |

---

## 2. Separate POS Sale Lifecycle & Financial Rules

### 2.1 Sale States & Transitions

```text
  [Create Checkout]
        │
        ├──► COMPLETED (Paid in full immediately via Cash / UPI / Split)
        │         ├──► PARTIALLY_REFUNDED  (one or more refund transactions < totalAmountPaise)
        │         ├──► REFUNDED            (cumulative refundedAmountPaise === totalAmountPaise)
        │         └──► VOIDED / CANCELLED  (same-day / pre-settlement-lock void with full reversal audit)
        │
        └──► PENDING_SETTLEMENT (Reserved for Phase 8.14.3+ only if shop allows split/open counter hold)
```

- **No silent edits**: Once a `PosSale` reaches `COMPLETED`, items, quantities, and unit prices are **immutable**. Corrections require an explicit `VOIDED` action (when permitted and pre-lock) or an additive `PosRefund` record.
- **Anonymous walk-in default**: `customerMode: 'WALK_IN'` sets `customerId = null`, optional `walkInLabel` / `walkInMobile` (never written into `Customer`). Registered customer mode (`customerMode: 'REGISTERED'`) links `customerId` plus a frozen `customerSnapshot` (`customerCode`, `fullName`, `mobile`) solely for receipt personalization and optional history lookup.

### 2.2 Multi-Product Lines, Units & Integer Paise Pricing Math

1. Each `PosSale` embeds `items[]` (hard-capped at e.g. 50 lines per sale) so multi-product checkout commits atomically in a single document write.
2. **Base unit fidelity**: Every line reads `Product.baseUnit` (`ML`, `GRAM`, `PIECE`, `PACKET`), `Product.displayUnit`, and `Product.pricingQuantityBase` (`1000` for `ML`/`GRAM`, `1` for `PIECE`/`PACKET`), validating `quantityBase` via `validateQuantityBaseForProduct` (integer > 0, minimum & step compliant).
3. **Effective-dated pricing**: Price resolution uses `resolveEffectiveProductPrice(activeStandardRates, saleBusinessDate)` (`Asia/Kolkata`). Sales fail closed with `409 PRODUCT_RATE_MISSING` if a product lacks an active `STANDARD_RATE` on `saleDate`.
4. **Immutable snapshots**: Each line freezes:
   - `productId`, `productCodeSnapshot`, `productNameSnapshot`, `categorySnapshot`
   - `baseUnitSnapshot`, `displayUnitSnapshot`, `pricingQuantityBaseSnapshot`
   - `priceRecordIdSnapshot`, `unitPricePaiseSnapshot`
   - `quantityBase`, `grossLineAmountPaise = calculateLineAmountPaise(quantityBase, unitPricePaiseSnapshot, pricingQuantityBaseSnapshot)`
   - `lineDiscountPaise`, `netLineAmountPaise = grossLineAmountPaise - lineDiscountPaise`
5. **Bill-level totals (all safe non-negative integers in paise)**:
   - `subtotalPaise = sum(netLineAmountPaise)`
   - `billDiscountPaise` (validated against `shop.posSettings.allowDiscounts` and `shop.posSettings.maxDiscountPercent`, rounded deterministically)
   - `totalAmountPaise = subtotalPaise - billDiscountPaise` (must be `>= 0`; zero-rupee 100% free giveaways are rejected unless explicitly permitted)
   - `paidAmountPaise = sum(paymentLegs.amountPaise)`
   - `refundedAmountPaise` (maintained atomically across refunds; `0 <= refundedAmountPaise <= paidAmountPaise`)

### 2.3 Future Payments, Cancellations, Refunds & Receipts

- **Payment Legs (`paymentLegs[]`)**: Supports `CASH`, `UPI`, `CARD`, `BANK_TRANSFER`, or `SPLIT` (multiple legs on one sale, e.g., ₹100 `CASH` + ₹140 `UPI`), each with `method`, `amountPaise > 0`, optional `referenceNumber` (e.g., UPI UTR), and `collectedAt`.
- **Walk-in credit guard**: `shop.posSettings.allowWalkInCredit` defaults to `false`, requiring `paidAmountPaise === totalAmountPaise` at checkout so walk-in sales cannot create uncollected off-ledger debt.
- **Receipts**: Uses `Shop.posSettings.defaultReceiptPrefix` (default `'POS'`, e.g., `POS-202612-000001`), rendered on-demand via PDF/thermal-width formatter (`receiptPdfService` / WhatsApp text share) without persisting heavy binary PDFs in MongoDB.
- **Cancellations & Refunds**:
  - **Void/Cancel**: Permitted only for `COMPLETED` sales before end-of-day/settlement close when `canCancelPosSale` is granted and zero refunds exist. Marks `status: 'CANCELLED'`, records `cancelledAt`, `cancelledBy`, `cancellationReason`, and writes a financial audit event.
  - **Refunds**: Recorded as immutable `PosRefund` records (`refundNumber`, `posSaleId`, `refundMethod`, `amountPaise`, `refundedItems[]`, `reason`, `refundedByUserId`), verifying `sale.refundedAmountPaise + amountPaise <= sale.paidAmountPaise` inside a transaction.

---

## 3. Planned MongoDB Schemas, Indexes & Atlas M0 Storage Budget

> **Note**: None of these collections or indexes are registered in Phase 8.14.1. They will be introduced progressively in Phases 8.14.2–8.14.3 when checkout and refund operations are implemented.

### 3.1 Planned `PosSale` Collection (`possales`)

- **Core Fields**: `_id`, `shopId`, `saleNumber` (`POS-YYYYMM-000001`), `receiptNumber`, `saleDate` (`YYYY-MM-DD` IST), `saleTimestamp`, `status` (`COMPLETED` | `PARTIALLY_REFUNDED` | `REFUNDED` | `CANCELLED`), `customerMode` (`WALK_IN` | `REGISTERED`), `customerId` (`ObjectId | null`), `customerSnapshot` (compact `{ code, name, mobile } | null`), `walkInLabel`, `items[]` (compact line snapshots), `subtotalPaise`, `discountPaise`, `totalAmountPaise`, `paidAmountPaise`, `refundedAmountPaise`, `paymentLegs[]`, `notes`, `operationId`, `recordedByUserId`, `recordedByEmployeeId`, `cancelledAt`, `cancelledBy`, `cancellationReason`, `version`, `createdAt`, `updatedAt`.
- **Minimal Index Set (maximum 4 indexes beyond `_id` to protect Atlas M0 512 MB RAM/disk)**:
  1. `{ shopId: 1, saleNumber: 1 }` (`unique: true`) — unique numbering & receipt lookup
  2. `{ shopId: 1, saleDate: -1, status: 1, _id: -1 }` — daily POS register, date-range reports, and cursor pagination
  3. `{ shopId: 1, recordedByEmployeeId: 1, saleDate: -1 }` — staff shift history & cancellation checks
  4. `{ shopId: 1, customerId: 1, saleDate: -1 }` (`partialFilterExpression: { customerId: { $type: 'objectId' } }`) — optional registered-customer walk-in lookup without indexing anonymous sales

### 3.2 Planned `PosRefund` Collection (`posrefunds`)

- **Core Fields**: `_id`, `shopId`, `posSaleId`, `refundNumber`, `refundDate` (`YYYY-MM-DD` IST), `refundMethod`, `amountPaise`, `reason`, `itemAdjustments[]`, `operationId`, `refundedByUserId`, `refundedByEmployeeId`, `createdAt`.
- **Minimal Index Set**:
  1. `{ shopId: 1, refundNumber: 1 }` (`unique: true`)
  2. `{ shopId: 1, posSaleId: 1, createdAt: -1 }`

### 3.3 Storage & Transaction Discipline (Atlas M0 512 MB)

- **Document footprint**: Compact field names and zero binary blobs yield ~700–1,000 bytes per 3-item `PosSale` (~1 KB compressed in WiredTiger ~350–450 bytes + ~180 bytes of indexes). `100,000` walk-in sales consume roughly ~55–65 MB total data + index storage (~11–13% of Atlas M0 512 MB).
- **Transactions & Idempotency**: Every checkout, void, and refund executes inside `runFinancialTransaction` (`server/src/services/financialCoreService.ts`) with:
  - `checkFinancialIdempotentReplay` / `saveFinancialIdempotentResponse` (`FinancialOperationRequest`, auto-expiring via 30-day TTL index) to guarantee network retries never duplicate walk-in sales or refunds.
  - Optimistic CAS version check (`version`) on `PosSale` during cancellation/refund to eliminate concurrent double-refund races.
  - Sequential DB queries inside MongoDB `ClientSession` transactions (no `Promise.all` sharing a `ClientSession`).

---

## 4. Employee POS Permissions & Data Visibility Boundaries

### 4.1 Operational Responsibility Combinations

Existing `DELIVERY_EMPLOYEE` accounts support any non-empty subset of the 3 operational tracks:

| Track Combination | `canHandleHomeDelivery` | `canHandleStorePickup` | `canHandlePosSales` | Delivery Route Required? |
| --- | --- | --- | --- | --- |
| `HOME_DELIVERY_ONLY` (legacy default) | `true` | `false` | `false` | Optional / route-scoped |
| `STORE_PICKUP_ONLY` | `false` | `true` | `false` | No (`[]`) |
| `POS_ONLY` | `false` | `false` | `true` | No (`[]`) |
| `HOME_DELIVERY_AND_STORE_PICKUP` | `true` | `true` | `false` | Optional / route-scoped |
| `HOME_DELIVERY_AND_POS` | `true` | `false` | `true` | Optional / route-scoped |
| `STORE_PICKUP_AND_POS` | `false` | `true` | `true` | No (`[]`) |
| `ALL_OPERATIONS` | `true` | `true` | `true` | Optional / route-scoped |

Enabling all 3 disabled is rejected cleanly with `400 INVALID_OPERATIONAL_RESPONSIBILITY`.

### 4.2 Granular POS Permission Flags

All POS flags default to `false` for existing employees and newly normalized records:

| Flag | Least-Privilege Role | Purpose |
| --- | --- | --- |
| `canHandlePosSales` | Track master toggle | Grants entry to `/employee/pos` & `/api/employee/pos/foundation`. Clearing this automatically clears all 6 granular POS flags to `false`. |
| `canViewPosCatalog` | Counter cashier | Allows reading active products and today's effective `STANDARD_RATE` POS selling prices via `/api/employee/pos/catalog`. |
| `canCreatePosSale` | Counter cashier | Planned (Phase 8.14.2): create walk-in sales and accept checkout payments. |
| `canApplyPosDiscount` | Senior cashier | Planned (Phase 8.14.2): apply discounts up to `shop.posSettings.maxDiscountPercent`. |
| `canCancelPosSale` | Shift supervisor | Planned (Phase 8.14.3): void/cancel completed POS sales before close. |
| `canRefundPosSale` | Shift supervisor | Planned (Phase 8.14.3): issue POS refunds. |
| `canAccessPosReceipts` | Counter cashier | Planned (Phase 8.14.2/3): view/print/share individual POS receipts only (never historical reports or shop revenue totals). |

### 4.3 Strict Data Visibility Guarantees

POS employees **must never** access:
- Registered customer ledger balances, overdue dues, advances, or fixed-rate overrides (`canViewAssignedCustomerBalance` / `CUSTOMER_FIXED_RATE`) unless explicitly granted home-delivery financial permission on assigned delivery customers.
- Subscription monthly `Invoice` documents, billing summaries, or period lock status.
- Shop expenses (`Expense`), overall shop revenue, cashflow totals, or analytics reports.
- Other shops' data (`req.tenantShopId` is always enforced server-side).

When `canHandleHomeDelivery === false` (e.g., `POS_ONLY`), `/api/employee/deliveries*`, `/api/employee/customers*`, and `/api/employee/pickups*` (unless `canHandleStorePickup`) return `403`. Furthermore, `/api/employee/products` remains strictly price-free; active standard selling prices are exposed ONLY on `/api/employee/pos/catalog` when BOTH `ENABLE_POS_SALES=true` and `shop.posSettings.enabled=true` and the staff member holds `canHandlePosSales && canViewPosCatalog`.

---

## 5. Phased Implementation Roadmap (8.14.1 – 8.14.5)

1. **Phase 8.14.1 (Current)**: Architecture specification, `ENABLE_POS_SALES=false` gate, `Shop.posSettings`, 7-mode employee operational permissions (`canHandlePosSales` + granular POS flags), `requirePosSalesAccess` guards, read-only foundation/catalog endpoints, staff permission UI, shop POS settings panel, conditional navigation & default routing, i18n parity (`en-IN`, `hi-IN`, `te-IN`), and security/permission test suite.
2. **Phase 8.14.2**: Core walk-in checkout (`PosSale` schema & `ShopCounter.posSaleSeq`/`posReceiptSeq`), multi-item cart, `STANDARD_RATE` snapshot calculation, Cash/UPI/Split payment recording, atomic transaction + idempotency, and counter receipt print/PDF/WhatsApp view.
3. **Phase 8.14.3**: Optional registered-customer walk-in lookup (no ledger contamination), controlled discounts (within `maxDiscountPercent`), cancellations/voids, and `PosRefund` workflow with manager/owner/authorized staff permissions.
4. **Phase 8.14.4**: Dedicated POS daily shift register, product-wise walk-in summary, and cleanly isolated POS revenue/collection metrics on Shop Owner reports & dashboard (preserving zero overlap with subscription collections).
5. **Phase 8.14.5**: End-to-end financial reconciliation, Atlas storage audit, production safety verification, and controlled pilot enablement checklist (`ENABLE_POS_SALES=true` + single pilot shop opt-in).
