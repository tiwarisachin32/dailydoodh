# DailyDoodh — Customer Portal Final Acceptance (Phase 8.15.6)

## Executive Summary & Release Readiness Recommendation

**Recommendation: CONDITIONAL GO (Pilot-Ready behind Rollout Flag).**

All automated unit, security, navigation, i18n, PWA, TypeScript 5.9.3, and production build checks for the Customer Portal (Phases 8.15.1–8.15.6) pass with zero failures (**53 passed | 1 skipped test files; 384 passed | 12 skipped tests**). All four rollout flags remain disabled (`false`) by default in `.env.example` and production.

Live end-to-end MongoDB integration tests (12 skipped tests in `server/tests/liveIntegration.test.ts`) and real-device mobile/browser checks are **blocked in this container** because no isolated test MongoDB URI (`MONGODB_TEST_URI` / `TEST_MONGODB_URI` / `MONGO_TEST_URI`) is provisioned. Complete those checks in an isolated staging environment **before** flipping `ENABLE_CUSTOMER_PORTAL=true` for any pilot shop.

---

## 1. Feature-Wise Acceptance Results

| Area | Scope | Status | Evidence / Notes |
| --- | --- | --- | --- |
| Customer Auth (8.15.1) | Separate customer role, shop-code + mobile login, forced first-login password change, reset/suspend/reactivate, session revocation, rate limiting | **PASSED (Automated)** / Live DB **BLOCKED** | Covered by `customerPortalAuthService`, `phase8151*` tests, generic errors, no hash/temp-password leakage |
| Dashboard, My Milk & Calendar (8.15.2) | Read-only today/next occurrence, active subscriptions, monthly calendar separating actual vs projected, unit-safe totals, provisional charges notice | **PASSED (Automated)** | `phase8152CustomerDashboardCalendar.test.ts` (9/9 passed); zero DB writes |
| Milk Order Requests (8.15.3) | Skip, quantity override, extra milk, vacation, early resume, subscription change; idempotency, conflict checks, customer cancel of pending requests | **PASSED (Automated)** | `phase8153CustomerOrderManagement.test.ts` (12/12 passed); strict Zod rejects spoofed price/customer/shop |
| Approvals & Cutoff Policies (8.15.4) | Shop owner approvals/rejections with reasons, configurable auto/manual rules, `Asia/Kolkata` shift cutoffs (8 PM prev day / 12 PM same day), existing shops remain manual | **PASSED (Automated)** | `phase8154CustomerRequestApprovals.test.ts` (12/12 passed) |
| Bills, Payments & UPI (8.15.5) | Strictly read-only `/api/customer/bills/*` (10 `GET` routes), dues/advance/invoice/provisional separation, `DRAFT` exclusion, `VOIDED` preservation, authenticated PDFs, fixed UPI QR without `am=` | **PASSED (Automated)** | `phase8155CustomerBillsPayments.test.ts` (9/9 passed); zero financial mutation routes |
| Final Acceptance & Hardening (8.15.6) | Cross-role nav audit, 360px mobile bottom-nav overflow fix, Bills quick-access link on Home, PDF blob cleanup & `Escape` modal dismissal, full 8-module EN/HI/TE parity | **PASSED (Automated)** | `phase8156CustomerPortalAcceptance.test.ts` (7/7 passed) |

---

## 2. Passed, Failed, and Blocked Checks

### Passed Checks
- **Production build** (`compile_applet` / `vite build`): **Succeeded**.
- **Full frontend + backend typechecking** (`lint_applet`, TypeScript **5.9.3**): **0 errors** across `tsconfig.frontend.json` and `tsconfig.backend.json`.
- **Phase 8.15.* test-file strict typecheck**: `server/tests/phase815*.test.ts` checked cleanly (**0 errors**).
- **Full Vitest suite** (`npx vitest run --maxWorkers=2 --reporter=dot`): **53 passed | 1 skipped (54 files); 384 passed | 12 skipped (396 tests); 0 failures**.
- **Full EN/HI/TE translation parity**: All 8 locale modules (`en-IN`, `hi-IN`, `te-IN`) verified in complete key parity (**0 missing/extra keys**).
- **Secret scan**: **Clean** across `server/src`, `src`, and `docs`.
- **Rollout flag verification**: `.env.example` keeps `MONGODB_DB_NAME=dailydoodh` and all four rollout flags `false`:
  - `ENABLE_ADMIN_BOOTSTRAP=false`
  - `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`
  - `ENABLE_POS_SALES=false`
  - `ENABLE_CUSTOMER_PORTAL=false`
- **Role-wise navigation audit**:
  - Platform Admin: 5 primary items.
  - Shop Owner: maximum 5 primary items across single- and multi-module configurations.
  - Delivery Employee: only entitled active work items + Profile (read-only expired shop reduces to Profile only).
  - Customer: 5 primary items (`Home`, `My Milk`, `Calendar`, `Bills`, `Profile`).
- **PWA & security invariants**: `/api/*` and `*.pdf` strictly `NetworkOnly` and excluded from `navigateFallback`; `skipWaiting: false`; zero `localStorage`/`sessionStorage` token storage and zero unsafe DOM sinks (`dangerouslySetInnerHTML`, `innerHTML`, `window.alert`, `window.open`) inside customer portal modules; `AppRouter.tsx` preserves exact **41 `lazyNamed`** imports.
- **Confirmed defects fixed during Phase 8.15.6**:
  1. Added `min-w-0`, `px-0.5`, `text-[11px] sm:text-xs`, and `truncate` to the 5-item mobile bottom navigation in `src/layouts/CustomerShell.tsx` to prevent horizontal overflow on 360px screens in Hindi/Telugu.
  2. Added a `Bills` quick-access card linking to `/customer/bills` in `src/features/customer/CustomerHomePage.tsx`.
  3. Added unmount `URL.revokeObjectURL` cleanup and `Escape` key dismissal for invoice detail and PDF preview modals in `src/features/customer/CustomerBillsPage.tsx`.

### Failed Checks
- **None** in production code, builds, typechecking, unit tests, i18n parity, or secret scans.

### Known Non-Blocking Findings & Blocked Checks
- **Blocked (Environment Isolation)**: 12 live MongoDB integration tests in `server/tests/liveIntegration.test.ts` remain safely skipped because no isolated test MongoDB URI is present in this environment. No fallback to production was attempted.
- **Blocked (Interactive Hardware/Browser QA)**: Visual viewport inspection at 360px, 390px, 768px, and 1366px, real-device PWA install prompt, Android WebView PDF preview behavior, and live UPI app intent handoff must be completed during staging QA.
- **Non-blocking test-only TS diagnostics**: Running strict `tsc --noEmit` directly against legacy test files reports 9 pre-existing mock-type errors strictly inside `server/tests/phase8142eCustomerOnboarding.test.ts` (8) and `server/tests/phase8142fDailyOperationsBilling.test.ts` (1/2 lines). Both files pass at runtime under Vitest and are intentionally left untouched to avoid unrelated refactors.
- **Pre-existing build-time dependency advisories (`bun audit`)**: 4 moderate transitive build-time advisories remain under `vite-plugin-pwa > workbox-build > glob@11.1.0` and `minimatch@10.2.6, 5.1.9` (not executed in production runtime). No unsafe major dependency upgrades were applied.

---

## 3. Database and Financial Safety Verification

- Zero destructive migrations, schema resets, or production test writes executed.
- Zero real customer portal accounts activated during testing.
- All `/api/customer/bills/*` routes are strictly `GET`-only and derive `customerId`/`shopId` exclusively from the authenticated session (`req.auth!.user._id`, `req.tenantShopId!`).
- Authoritative balances reuse `computeAuthoritativeCustomerAccount`; PDFs reuse `generateInvoicePdfBuffer`, `generatePaymentReceiptPdfBuffer`, `generateRefundReceiptPdfBuffer`, and `generateCustomerAccountStatementPdfBuffer`.
- `DRAFT` invoices are excluded from all customer invoice list, detail, and PDF endpoints; `VOIDED` invoices remain visible with zero payable balance and no internal `voidedBy` / `notes` leakage.
- Fixed shop UPI QR links strictly omit `am=`, never create payments/allocations/ledger entries, and are suppressed when the shop is inactive, expired/read-only, or UPI QR is disabled/invalid.
- Live read-only financial reconciliation script (`npm run verify:db` / shop reconciliation endpoint) must be executed against staging/production with read-only credentials prior to pilot enablement.

---

## 4. Role-Wise Manual Testing Checklist (Staging — Isolated Test DB)

- **Shop Owner**:
  - [ ] Create test customer, subscription, and employee route assignment.
  - [ ] Enable customer app access and copy one-time temporary password (confirm never shown again after refresh).
  - [ ] Configure approval policies & shift cutoffs (confirm default for existing shops remains manual until explicitly enabled).
  - [ ] Approve one pending request and reject another with a reason; verify audit trail.
  - [ ] Generate monthly invoice (confirm no duplicate invoice on retry) and record payment (confirm receipt PDF and ledger balance).
  - [ ] Configure fixed shop UPI ID + enable UPI QR, then test disabling it.
- **Delivery Employee**:
  - [ ] Confirm only assigned/entitled operations appear in navigation.
  - [ ] Confirm approved skip/quantity override/extra milk changes appear on today's sheet.
  - [ ] Record actual fulfilment (delivered/partial/collected) and confirm no duplicate fulfilment entries.
- **Customer**:
  - [ ] Sign in with shop code + mobile + temporary password and complete forced password change.
  - [ ] Verify old temporary password and revoked sessions are rejected after password change/reset/suspension.
  - [ ] Review Home, My Milk, and Calendar (confirm actual vs projected separation and provisional charges label).
  - [ ] Submit milk modification requests (before and after shift cutoff) and cancel a pending request.
  - [ ] Open Bills: confirm Total Outstanding Due, Available Advance Balance, Latest Invoice, and Current Month provisional charges are clearly distinguished.
  - [ ] Open invoice detail, view/download/share invoice PDF, payment receipt PDF, refund receipt PDF, and statement PDF.
  - [ ] Verify `DRAFT` invoices are inaccessible and another customer's IDs return `404`.
  - [ ] Verify fixed UPI QR opens a compatible UPI app without prefilled amount (`am=`), and never auto-marks invoices paid.
  - [ ] Switch language across English, Hindi, and Telugu at 360px width.
- **Platform Admin**:
  - [ ] Confirm existing 5-item navigation and shop subscription entitlement toggles remain intact.
  - [ ] Confirm expired shop preserves customer historical read-only access while blocking new requests and suppressing UPI assistance.

---

## 5. Client Demonstration Checklist

1. Show Shop Owner enabling Customer Portal for a test customer and sharing the one-time password.
2. Log in as the test customer on a 390px mobile viewport; complete first-login password change.
3. Walk through Home, My Milk, and Milk Calendar (highlight actual vs upcoming projected dates).
4. Submit a next-day skip or extra milk request before cutoff; show it processed automatically or in the owner's Customer Requests queue.
5. Show the Delivery Employee's updated sheet and record actual delivery.
6. Generate the monthly invoice, open Bills as the customer, show invoice details + PDF download + fixed UPI QR disclaimer.
7. Record payment as Shop Owner and refresh Customer Bills to show updated outstanding balance and payment receipt PDF.
8. Demonstrate language switching (English / Hindi / Telugu) and PWA installability.

---

## 6. Rollout and Rollback Procedure

### Controlled Rollout
1. Run `liveIntegration.test.ts` and read-only financial reconciliation against an **isolated staging database**.
2. Complete the role-wise manual checklist above on desktop and Android Chrome (360px–390px).
3. Keep `ENABLE_ADMIN_BOOTSTRAP=false`, `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`, and `ENABLE_POS_SALES=false` unless separately approved.
4. Enable `ENABLE_CUSTOMER_PORTAL=true` in production environment config and restart the server.
5. Activate customer portal access for **1 pilot shop and 2–3 opted-in test/pilot customers first**.
6. Monitor auth errors, PDF generation latency, customer request conflicts, and support feedback for 7 days before wider enablement.

### Instant Rollback
1. Set `ENABLE_CUSTOMER_PORTAL=false` and restart the server — all `/api/customer/*` and portal management endpoints immediately return `403` without affecting existing shop, employee, subscription, delivery, invoice, or payment records.
2. To revoke an individual customer's access immediately without global rollback, use **Suspend Access** on the customer detail screen (revokes active sessions immediately).
3. Zero database rollback or migration reversal is required.

---

## 7. Android Compatibility Findings

- **Viewport & Safe Areas**: `index.html` includes `viewport-fit=cover`, `theme-color`, and `mobile-web-app-capable`; `CustomerShell.tsx` uses `pb-safe` and truncated 5-tab mobile bottom nav safe down to 360px.
- **PWA Manifest**: Valid `display: standalone`, `start_url: "/"`, `scope: "/"`, `any` and `maskable` 192px/512px icons.
- **Network & Auth Caching**: `/api/*` and `*.pdf` are strictly `NetworkOnly` with no stale cache leakage across sessions.
- **PDF Viewing Caveat (Android WebView / Chrome)**: Inline `<iframe>` PDF previews may display blank inside older Android WebViews; the modal already provides a direct **Download PDF** button and Web Share API fallback where supported. When wrapping for Android later, handle `application/pdf` blobs via native DownloadManager / FileProvider intent.
- **UPI Deep Link Caveat**: `upi://pay?pa=...&pn=...&cu=INR` works in Android browsers with installed UPI apps (GPay, PhonePe, Paytm, BHIM). In a future native Android WebView wrapper, explicitly intercept `upi://` schemes in `shouldOverrideUrlLoading` and dispatch via `Intent.ACTION_VIEW`.

---

*Stopped after Phase 8.15.6. No Android implementation or production deployment was started.*
