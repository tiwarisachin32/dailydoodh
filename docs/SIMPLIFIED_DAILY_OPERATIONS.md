# Phase 8.14.2F — Simplified Daily Operations, Billing & Setup

Phase 8.14.2F streamlines everyday shop owner and employee workflows so routine tasks take fewer taps while preserving all existing accounting safeguards, idempotency guarantees, invoice source locks, employee permissions, and multi-tenant isolation.

---

## Mandatory Safety & Rollout Invariants Preserved

- **No destructive changes**: Existing APIs, routes, financial formulas (integer-paise arithmetic), invoice source locking, and customer balances remain unchanged.
- **Rollout gates intact**: `ENABLE_ADMIN_BOOTSTRAP=false`, `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`, and `ENABLE_POS_SALES=false` remain disabled.
- **Tenant & permission enforcement**: All queries remain scoped to `shopId`; delivery employees never receive financial pricing snapshots when marking deliveries or store pickups without billing permissions.

---

## 1. Simplified Daily Operations

### Shop Owner Delivery Sheet (`DeliveriesPage.tsx`)
- **Defaults to today's pending work**: Loads today's IST business date with `statusFilter` set to `'PENDING'`.
- **Daily progress summary**: Displays handled vs. total stops with a percentage progress bar (`tabPending` + `tabCompleted` counts).
- **Quick segmented tabs**: **Pending (N) / Completed (N) / All (N)** tabs for single-tap switching, while granular status, employee, route, and shift filters are collapsed under a **More filters** toggle by default.
- **Product load summary**: Collapsed behind a toggle showing product count until needed.
- **Touch-friendly actions**: Enlarged (`min-h-[44px]`) buttons for `Mark Stop Delivered`, `Extra Item`, `Deliver`, `Adjust Qty`, `Not Delivered`, `Cancel`, `Correct`, `Reassign`, and `History`.

### Employee Daily Sheet (`EmployeeDeliveriesPage.tsx`)
- Retains today's default pending view with live counts shown directly inside **Pending (N) / Completed (N) / All Stops (N)** segmented buttons.
- Collapsible **Load & Delivered Summary** keeps route stops prominent at the top on mobile viewports.
- Full-width/minimum `48px` primary **Mark Delivered** button per stop with `Adjust Qty`, `Not Delivered`, `Skip / Cancel`, and `Extra Item` actions preserved.

### Store Pickup Queue (`DailyPickupQueueView.tsx`)
- Applies equivalent simplicity for Pickup queues without changing rollout gates: defaults to `'PENDING'`, displays a daily pickup progress bar, replaces underline tabs with **Pending (N) / Completed (N) / All (N)** quick filters, and collapses granular statuses (`COLLECTED`, `PARTIALLY_COLLECTED`, `NOT_COLLECTED`, `CANCELLED`) under **Specific statuses**.

### Backend Query Support (`deliveryQueryService.ts`, `pickupService.ts`, `schemas.ts`)
- `shopDeliveriesQuerySchema.status` and `pickupStatusFilterEnum` now accept `'COMPLETED'`:
  - `listShopDeliveries`: `'PENDING'` returns `[PENDING, PARTIALLY_COMPLETED]`; `'COMPLETED'` returns `[DELIVERED, NOT_DELIVERED, CANCELLED, COMPLETED_WITH_EXCEPTIONS]`; exact status values continue to work identically.
  - `listDailyPickups`: `'COMPLETED'` matches all non-`PENDING` pickup items while still returning the complete summary header counts for the day.

---

## 2. Guided Monthly Billing (`MonthlyInvoicesPage.tsx`, `BulkInvoiceGenerationModal.tsx`)

- **3-Step Guided Workflow Card**:
  1. **Select Billing Month**: Month selector + completion/period status.
  2. **Preview Eligible Customers & Amounts**: Displays ready customer count and unbilled delivered total with a direct **Review Eligible Customers** action.
  3. **Confirm Bill Generation**: Primary bulk billing CTA respecting period-closed, month-in-progress, and read-only safeguards.
- **Unified Billing Blockers Banner**: Consolidates pending delivery items, missing product rates, and missing expected occurrences into one clear alert with direct triage buttons (**View Pending Items**, **View Missing Rates**) that jump straight to the customer readiness list filtered by blocker type.
- **Bulk Billing Modal**: Summarizes eligible vs. safely-skipped blocked customers upfront, tucks due date/route/employee filters and pre-cutover toggles inside an accordion, and links each generated invoice directly to `/shop/invoices/:id`.

---

## 3. Payment Collection & Receipt Confirmation (`PaymentFormModal.tsx`, `PaymentsPage.tsx`, `PaymentDetailPage.tsx`)

- **Receive Payment Modal**:
  - **1-Tap Full Due Fill**: Populates the exact outstanding obligation balance with one tap.
  - **Quick Mode Buttons**: Prominent **Cash** and **UPI** buttons plus an **Other (Bank / Cheque)** selector.
  - **Progressive Disclosure**: Date, non-cheque reference, manual allocation strategy, and notes are collapsed by default (auto-expanded when pre-targeted at a specific invoice).
  - **Built-In Receipt Confirmation Step**: Immediately upon saving, displays **Payment Recorded — Receipt Ready** with inline **Preview PDF**, **Download PDF**, **Share via WhatsApp**, **Print**, **Open Receipt**, **Record Another**, and **Done**.
- **Payments List (`PaymentsPage.tsx`)**: Collapsible filter & CSV export drawer plus responsive mobile receipt cards (`md:hidden`).
- **Payment Detail (`PaymentDetailPage.tsx`)**: Focuses primary actions on viewing/sharing receipts, moving **Unallocate Allocations** and **Reverse Payment** into a collapsible **Advanced Accounting Controls** drawer.

---

## 4. Simplified Employee & Product Setup (`EmployeesListPage.tsx`, `ProductFormModal.tsx`)

- **Add Employee Modal**: Focuses upfront on `Full Name`, `Login Mobile`, `Preferred Shift`, active operational track(s) (collapsing multi-track checkboxes when only one track is active), delivery routes, and login password mode. Optional contact details, joining date, and detailed granular permissions sit in a collapsible accordion while keeping least-privilege defaults intact.
- **Create Product Modal**: Places `Product Name`, `Category`, `Base Measurement Unit`, and optional **Initial Standard Rate + Effective From** upfront. Display unit overrides, min/step quantity rules, sales channels, descriptions, and notes collapse neatly when creating a new product (and stay expanded when editing an existing product).
