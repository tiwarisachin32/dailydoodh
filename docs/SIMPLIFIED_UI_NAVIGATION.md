# DailyDoodh Simplified UI & Navigation (Phase 8.14.2D)

## 1. Goals & Design Principles

- Reduce initial cognitive load for non-technical milk shop owners and delivery/counter staff.
- Surface daily actions in one tap while keeping all existing accounting, configuration, and audit features accessible via progressive disclosure.
- Enforce strict role, module entitlement, rollout-gate, permission, and subscription read-only boundaries without removing any authorized routes or historical data access.
- Maintain uniform EN / HI / TE translations, responsive 360px/mobile-first touch targets (`>= 44px`), and PWA offline/install compatibility.

---

## 2. Shop Owner Navigation: Before vs. After

### Before (Pre-8.14.2D)
- **Desktop Sidebar** exposed up to 16 flat navigation items (`Overview`, `Customers`, `Employees`, `Delivery Routes`, `Products & Rates`, `Subscriptions`, `Daily Forecast`, `Deliveries`, `Store Pickups`, `Walk-in POS`, `Operations Calendar`, `Shop Holidays`, `Monthly Bills`, `Payments`, `Expenses`, `Reports`, `Subscription`, `Shop Settings`, `More`).
- **Mobile Bottom Bar** showed `Overview`, `Customers`, `Employees`, `Deliveries`, `More` — mismatched with desktop and missing direct Billing access on mobile.

### After (Phase 8.14.2D — Unified 5-Item Navigation)
Desktop Sidebar and Mobile Bottom Navigation render the **exact same 4–5 primary destinations**:

1. **Home** (`/shop`) — Core daily KPIs, quick actions, and pending work.
2. **Customers** (`/shop/customers`) — Active customer register, balances, search, and quick add.
3. **Dynamic Operations Slot**:
   - **2 or 3 operational modules active**: **Operations** (`/shop/operations`) — Dedicated hub linking only active operational modules plus daily forecast, routes, operations calendar, and holidays.
   - **Single operational module active**: Replaced directly by the module name:
     - `DELIVERY` only → **Delivery** (`/shop/deliveries`)
     - `PICKUP` only → **Pickup** (`/shop/pickups`)
     - `POS` only → **POS** (`/shop/pos`)
   - **0 operational modules / Subscription `EXPIRED` or `SUSPENDED` (`isReadOnly: true`)**: Slot hidden from primary navigation (historical access preserved inside **More** and direct routes).
4. **Billing** (`/shop/billing`) — Monthly bills, bulk generation, invoice ledger, PDF & WhatsApp sharing.
5. **More** (`/shop/more`) — Cleanly grouped secondary directory (`Team, Catalog & Customers`, `Money, Bills & Reports`, `Daily Operations & Schedules`, `Plan, Settings & Setup`) + PWA install prompt.

### Module Visibility & Route Protection Rules
A module (`DELIVERY`, `PICKUP`, `POS`) appears as an active operational primary destination **only** when:
- Platform entitlement is granted (`module.entitled === true`)
- Global rollout flag is enabled (`module.globalFlagEnabled !== false`)
- Shop subscription is writable (`module.subscriptionWritable !== false` and `!subscriptionState.isReadOnly`)

Historical records (`/shop/deliveries`, `/shop/pickups`, `/shop/pos`, `/shop/routes`, `/shop/subscriptions`, `/shop/requirements`, `/shop/reports`, `/shop/payments`, `/shop/expenses`, `/shop/billing`) remain accessible when the shop holds active entitlement OR historical (`expiredModules` / `revokedModules`) entitlement, preventing data lockouts while gating new write activity.

---

## 3. Simplified Shop Owner Dashboard (`/shop`)

- **Header + Quick Actions**: Shop identity/plan status + high-priority daily actions (`Add Customer`, module-aware `Daily Operations` / `Daily Deliveries` / `Store Pickups` / `Walk-in POS`, `Receive Payment` deep-linking `/shop/payments?add=1`, `Monthly Billing`).
- **Four Core KPI Cards**:
  1. **Total Customers** (`activeCustomers`, paused/inactive/total summary)
  2. **Today's Progress** (module-aware stops/pickups/POS counter status)
  3. **Today's Collection** (`todayCollectedAmountPaise` + payment count today + month total, computed inside `getFinanceDashboard` without extra MongoDB queries or indexes)
  4. **Outstanding Payments** (`totalCustomerOutstandingDuesPaise` + customers due + overdue)
- **Pending Daily Work**: Actionable list highlighting only real non-zero items (pending stops, pending pickups, unassigned customers, missing product rates, uncovered leave stops, unbilled delivered items, unmigrated opening balances) or an all-caught-up confirmation state.
- **Progressive Disclosure (`Show more shop details`)**: Collapses monthly finance breakdowns, product-wise daily quantity tables, and plan customer/staff capacity bars behind an explicit toggle.

---

## 4. Progressive Disclosure on Finance & Employee Screens

- **Monthly Bills (`/shop/billing`)**:
  - Primary view highlights Month selector, **Bulk Generate Bills**, summary totals, and the Invoices Ledger.
  - Secondary actions (**Export CSV**, **Close/Reopen Period**), **Customer Billing Readiness Table**, and the **Bulk PDF/ZIP Selection Bar** (auto-expands when invoices are selected) live behind explicit expandable toggles.
- **Financial Reports (`/shop/reports`)**:
  - Top tab bar prioritizes 5 everyday reports (`Outstanding Dues`, `Collections`, `Billing Summary`, `Shop Expenses`, `Unbilled Deliveries`).
  - Accounting & audit tabs (`Advance Credits`, `Cash Movement`, `Fulfilment & Operations`, `Opening Balances`, `Reconciliation`) expand on toggle or automatically when accessed via deep link (e.g., `/shop/reports?tab=opening-balances`).
- **Employee Dashboard (`/employee`) & Profile (`/employee/profile`)**:
  - Employee navigation and dashboard expose only authorized & entitled tracks (`HOME_DELIVERY`, `STORE_PICKUP`, `POS`) plus Profile, keeping primary work CTAs at `>= 48px` touch height.
  - Date-selectable expected milk requirement forecast on Employee Home and the 23-item permission matrix on Employee Profile collapse cleanly by default.
