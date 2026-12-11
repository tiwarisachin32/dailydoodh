# DailyDoodh — Production Release Readiness Checklist (Phase 8.12.1)

- **Application**: DailyDoodh (Web Application & Installable PWA)
- **Release Version**: `1.0.0` (`package.json`)
- **Commit Identifier**: Workspace Snapshot (no `.git` directory present in build container; record exact `git rev-parse HEAD` SHA from your release branch before manual Render deploy)
- **Audit Date (IST)**: 2026-12-10
- **Target Hosted URL**: `https://dailydoodh-staging.onrender.com`
- **Target Production Database**: `dailydoodh` (MongoDB Atlas Replica Set)
- **Scope Freeze**: MVP core features complete through Phase 8.11 (Multilingual Support). Store Pickup, POS, Customer Login, and Android/Capacitor remain out of scope.

---

## 1. Mandatory Release Safety Guardrails

- Preserve all existing MongoDB collections, documents, credentials, negotiated pricing, trial dates, and historical financial/delivery records.
- **No** database resets, destructive migrations, `syncIndexes()`, collection drops, or index drops.
- Keep `ENABLE_ADMIN_BOOTSTRAP=false` in production and staging.
- **Never** execute test suites or test mutations against production (`dailydoodh`).
- **No** automatic deployment (`autoDeployTrigger: off` in `render.yaml`); manual deploy only after pre-release backup and verification.

---

## 2. Final Verification Results (Executed in Workspace)

### 2.1 Passed Checks

| Check | Command / Scope | Result | Details |
|---|---|---|---|
| **Automated Test Suite** | `npm test` (Vitest) | **PASSED** | **195 passed** across 34 test files, **0 failed**, 11 skipped (`liveIntegration.test.ts`). |
| **TypeScript Type Check** | `npm run lint` (`tsc --noEmit`) | **PASSED** | Zero TypeScript errors across client, server, and test files. |
| **Production Build & PWA** | `npm run build` (`vite build`) | **PASSED** | Vite + Tailwind CSS + `vite-plugin-pwa` v2.0.0 (`generateSW`); 100 precache entries (4189.41 KiB), `dist/sw.js` generated. |
| **Build Artifact Hygiene** | `dist/` directory inspection | **PASSED** | Zero `assets/aistudio/`, `src/assets/aistudio/`, `.env*`, or `*.log` files present in `dist/`. |
| **Multilingual Parity & Keys** | `en-IN`, `hi-IN`, `te-IN` across 8 namespaces | **PASSED** | **3,984 flattened keys** checked: 0 missing keys, 0 extra keys, 0 `{{var}}` interpolation mismatches, 0 cross-script contamination, **4,020 static `t()` lookups** resolved cleanly. (`submitUtrIntroPrefix` is intentionally `""` in `hi-IN`/`te-IN` for natural subject-object-verb phrasing where the formatted INR amount leads the sentence; `i18next` defaults `returnEmptyString: true`.) |
| **Secret & Unsafe Pattern Scan** | `src/`, `server/`, `server.ts`, `vite.config.ts` | **PASSED** | Zero hardcoded credentials, private keys, `dangerouslySetInnerHTML`, `.innerHTML`, `eval()`, or shell execution found in runtime code (only redacted synthetic test fixtures inside `server/tests/`). |

### 2.2 Failed Checks

- **None** (0 failures).

### 2.3 Known Non-Blocking Advisories

| Advisory Source | Severity | Package Path | Assessment |
|---|---|---|---|
| `bun audit` | 4 Moderate | `vite-plugin-pwa > workbox-build > glob@11.1.0` & `minimatch@10.2.6, 5.1.9` | **Build-time `devDependencies` only.** Excluded from Docker production install (`bun install --frozen-lockfile --production`), excluded from `dist/` client bundle, and unused by `server.ts` at runtime. Non-blocking; upgrade `vite-plugin-pwa` when upstream updates `workbox-build`. |

### 2.4 Unexecuted Checks (Must Be Run Before Final Live Sign-Off)

| Check | Reason Unexecuted in Workspace | Required Action |
|---|---|---|
| **11 Live MongoDB Integration Tests** (`server/tests/liveIntegration.test.ts`) | `MONGODB_TEST_URI` and `MONGODB_TEST_DB_NAME=dailydoodh_test` are unset in the workspace environment. | Execute against an isolated `dailydoodh_test` database using Section 5.2 before promoting release. |
| **Pre-Deploy Logical Backup & Isolated Restore Verification** | Production Atlas credentials are intentionally absent from workspace. | Execute Section 5.2 against Atlas before triggering Render deploy. |
| **Live Hosted Smoke & Pilot Acceptance** (`https://dailydoodh-staging.onrender.com`) | Automatic deployment is disabled and production credentials are held outside workspace. | Execute Section 6 after manual Render deploy. |

---

## 3. Configuration & Security Audit Findings

1. **Render Service Identity & Manual Deployment (`render.yaml`)**
   - Single web service named `dailydoodh` in `singapore` region on `free` plan with `autoDeployTrigger: off` (no duplicate services).
   - Build: `bun install --frozen-lockfile && npm run build`; Start: `npm start` (`node server.ts`); Health Check: `/api/ready`.
2. **Startup & Environment Validation (`server/src/config/env.ts`)**
   - Fails fast in `NODE_ENV=production` if `JWT_SECRET` is missing, `< 32` chars, or a known placeholder, or if `MONGODB_URI` is unset.
   - Rejects unsafe `TRUST_PROXY=true` or `*` (`TRUST_PROXY=1` configured in `render.yaml`).
3. **MongoDB Readiness & Non-Destructive Startup (`server/src/config/database.ts`, `bootstrapService.ts`)**
   - `verifyAndEnsureMissingIndexes()` inspects existing indexes and creates only missing schema indexes without calling `syncIndexes()` or dropping collections/indexes.
   - `server.ts` enforces `env.mongodbDbName` (`dailydoodh`) and `/api/ready` returns HTTP `503` if DB connectivity, DB name validation, or index verification fails.
   - Connection errors strip `mongodb(+srv)://...` URIs before storing/logging.
4. **HTTPS, CORS, CSRF & Session Security (`app.ts`, `csrf.ts`, `auth.ts`, `authController.ts`)**
   - Strict origin allowlist (`CORS_ORIGINS` + trusted `resolveRequestOrigin(req)`), blocking cross-site origins (`403 CSRF_ORIGIN_MISMATCH`).
   - Cookie-authenticated mutations require `X-Requested-With` (`403 CSRF_HEADER_REQUIRED`).
   - Auth cookies issue `HttpOnly; Secure; SameSite=None; Partitioned` on HTTPS (`isTrustedHttpsRequest`), with `JWT_EXPIRES_IN=1d` and server-side `tokenVersion` revocation on logout and password change.
   - Auth rate limiters protect `/api/auth/login` and `/api/auth/change-password` (20 req / 15 min), general `/api` (200 req / min), CSV imports (25 / 15 min), and bulk PDF downloads (20 / 10 min).
   - Logo uploads (`documentBrandingService.ts`) enforce 1 MB max, reject SVGs, validate PNG/JPEG/WebP magic bytes, enforce pixel bounds (`16..4096px`, max 16 MP), strip EXIF metadata, and re-encode via `sharp`.
5. **Production Assets & SW Hygiene (`vite.config.ts`, `server.ts`)**
   - `closeBundle` strips `dist/assets/aistudio`, `dist/src/assets/aistudio`, `.env*`, `*.log`, and `.DS_Store`.
   - `server.ts` returns HTTP `404` for `/assets/aistudio*` in production and serves `index.html`, `manifest.webmanifest`, `sw.js`, and `registerSW.js` with `Cache-Control: no-store, no-cache, must-revalidate`.

---

## 4. Technical Readiness Checks

1. **Process-Wide Bulk PDF/ZIP Concurrency Protection (`invoicePdfService.ts`, `billingController.ts`)**
   - `acquireShopBulkExportSlot` enforces both per-shop (`BULK_DOWNLOAD_CONCURRENCY_PER_SHOP=1`) and process-wide (`BULK_DOWNLOAD_CONCURRENCY_GLOBAL=2`) active export caps, returning HTTP `429` under contention.
   - Batch size capped at `BULK_INVOICE_MAX_BATCH=25` (max `50`), tenant ownership verified prior to slot acquisition, 90s abort timeout + client disconnect `close` listener wired, and slot release guaranteed in `finally`.
2. **Translation Coverage, Interpolation & Locale Fallback (`src/i18n/index.ts`)**
   - `en-IN` bundled synchronously as `fallbackLng` and `fallbackNS: 'common'`; `hi-IN` and `te-IN` lazy-loaded on demand.
   - All 3,984 keys verified for structural parity, `{{variable}}` parity, and script purity; 4,020 static `t()` call sites resolved cleanly.
3. **API Cache Isolation & Service Worker Update Safety (`vite.config.ts`, `usePwaUpdates.ts`, `AuthContext.tsx`)**
   - Workbox `navigateFallbackDenylist` and `NetworkOnly` rules block caching of `/api/*` and `*.pdf`.
   - Authenticated API and PDF/logo/QR endpoints return `Cache-Control: private, no-store` (`no-cache, must-revalidate` on auth routes).
   - `AuthContext` clears TanStack Query cache and increments `apiClient` `sessionEpoch` on login, logout, and `401` responses.
   - SW uses `registerType: 'prompt'` with `skipWaiting: false`, and `usePwaUpdates` uses `useIsMutating()` (`shouldDeferAppUpdate`) to prevent reloads during active billing, payment, or delivery mutations.
4. **Database Storage Quota & Scope Reporting (`storageMonitoringService.ts`, `AdminMonitoringPanels.tsx`)**
   - Atlas quota footprint uses `logicalDataSizeBytes + indexSizeBytes` (`accountingBasis: 'LOGICAL_DATA_PLUS_INDEXES'`).
   - API and UI explicitly mark metrics as `scope: 'DATABASE_ONLY'` with `sharedClusterNote` clarifying exclusion of `admin`/`local` and co-hosted databases.
5. **Financial Reconciliation & SaaS Payment Isolation (`financialReconciliationService.ts`, `platformAnalyticsService.ts`)**
   - Read-only reconciliation audits 13+ invariants across customer accounts, ledgers, invoices, lines, delivery billing locks, payments, allocations, adjustments, refunds, and audit events.
   - `SaaSSubscriptionPaymentModel` is isolated from shop tenant ledgers; pending UTR submissions are excluded from verified platform revenue.

---

## 5. Required Environment Variables, Backup, Isolated Test & Rollback Procedures

### 5.1 Required Environment Variables (`render.yaml` / Production)

| Variable | Secret (`sync: false`) | Required Production Value / Constraint |
|---|---|---|
| `NODE_ENV` | No | `production` |
| `NODE_VERSION` | No | `22.21.1` (`engines.node >= 22.18.0`) |
| `BUN_VERSION` | No | `1.4.5` |
| `MONGODB_URI` | **Yes** | MongoDB Atlas replica-set SRV URI (`kachnarsoft` cluster) |
| `MONGODB_DB_NAME` | No | `dailydoodh` |
| `JWT_SECRET` | **Yes** | High-entropy random string `>= 32` characters (`openssl rand -hex 32`) |
| `JWT_EXPIRES_IN` | No | `1d` |
| `COOKIE_NAME` | No | `dd_session` |
| `BCRYPT_SALT_ROUNDS` | No | `12` |
| `APP_URL` | **Yes** | `https://dailydoodh-staging.onrender.com` |
| `CORS_ORIGINS` | **Yes** | `https://dailydoodh-staging.onrender.com` |
| `TRUST_PROXY` | No | `1` (Render edge proxy hop; never `true` or `*`) |
| `ENABLE_ADMIN_BOOTSTRAP` | No | `false` (must remain `false`) |
| `STORAGE_QUOTA_MB` | No | `512` (configurable via Super Admin settings / env) |
| `BULK_INVOICE_MAX_BATCH` | No | `25` |
| `BULK_DOWNLOAD_CONCURRENCY_PER_SHOP` | No | `1` |
| `BULK_DOWNLOAD_CONCURRENCY_GLOBAL` | No | `2` |

### 5.2 Pre-Release Backup & Isolated Restore Verification (`docs/DEPLOYMENT.md`)

1. **Create Pre-Deploy Logical Archive of Production (`dailydoodh`)**:
   ```bash
   mongodump \
     --uri="$PROD_MONGODB_URI" \
     --db=dailydoodh \
     --gzip \
     --archive="dailydoodh-predeploy-$(date -u +%Y%m%dT%H%M%SZ).archive.gz"
   ```
2. **Verify Archive Restoration in an Isolated Temporary Database (never overwrite `dailydoodh`)**:
   ```bash
   mongorestore \
     --uri="$STAGING_OR_TEST_MONGODB_URI" \
     --nsFrom="dailydoodh.*" \
     --nsTo="dailydoodh_restore_verify.*" \
     --gzip \
     --archive="dailydoodh-predeploy-TIMESTAMP.archive.gz"
   ```
   Verify document counts across `users`, `shops`, `customers`, `invoices`, `customerpayments`, `customerrefunds`, `customerledgerentries`, `shoplogoassets`, and `shopcounters` in `dailydoodh_restore_verify`, then drop only `dailydoodh_restore_verify`.
3. **Run the 11 Isolated Live Integration Tests Against `dailydoodh_test`**:
   ```bash
   export MONGODB_TEST_URI="mongodb+srv://<test_user>:<password>@<cluster>.mongodb.net/dailydoodh_test?retryWrites=true&w=majority"
   export MONGODB_TEST_DB_NAME="dailydoodh_test"

   npm test
   ```
   Confirm all 206 tests (`195` unit/mocked + `11` live integration) pass with 0 skipped/failed tests. (`testDatabase.ts` explicitly rejects non-test database names.)
4. **Read-Only Production Foundation Audit (Zero Writes)**:
   ```bash
   ENABLE_ADMIN_BOOTSTRAP=false MONGODB_DB_NAME=dailydoodh npm run verify:db
   ```

### 5.3 Manual Deployment & Rollback Procedure

- **Deploy**: Push verified commit to GitHub, confirm all env vars in Section 5.1 on the existing `dailydoodh` Render service (do not create a duplicate service), trigger **Manual Deploy** in Render Dashboard, and verify `GET /api/ready` (`200`) and `GET /api/health` (`database.dbName: "dailydoodh"`, `bootstrap.enabled: false`, `transactionsSupported: true`).
- **Rollback**:
  1. Keep `ENABLE_ADMIN_BOOTSTRAP=false` and run zero destructive DB commands.
  2. In Render Dashboard -> `dailydoodh` -> **Events / Deploys**, redeploy the previous verified commit.
  3. Confirm `/api/ready` returns HTTP `200` and `/api/health` reports healthy DB connectivity.
  4. Only if data corruption occurred, restore from the pre-deploy archive verified in Section 5.2 during a brief maintenance window.

---

## 6. Release Acceptance & Pilot Shop Acceptance Criteria

Execute these checks after manual deploy on `https://dailydoodh-staging.onrender.com`:

- [ ] **Existing Shop Data & Account Preservation**: Super Admin, existing Shop Owners, and Delivery Employees log in with existing credentials; all historical customers, deliveries, invoices, ledgers, trial dates, and plans remain intact (`ENABLE_ADMIN_BOOTSTRAP=false`).
- [ ] **Customer, Employee & Subscription Management**: Creating/editing/pausing/reactivating customers, managing delivery employees/routes/leaves, and adding/updating customer subscriptions obey plan limits and IST effective pricing.
- [ ] **Daily Deliveries**: Morning and evening delivery sheets, Delivered/Not Delivered/Cancelled/Undo actions, extra items, and cross-employee route privacy work cleanly.
- [ ] **Monthly Billing, Payments, Refunds & Reconciliation**: Monthly invoice generation, void/reissue, partial/advance payments, customer refunds, expenses, and `/shop/finance/reports` reconciliation report zero errors.
- [ ] **Individual & Bulk PDF Downloads**: Single invoice PDF, payment/refund receipt PDFs, account statement PDF, and bulk Combined PDF + ZIP downloads render shop branding, Indian currency formatting, and VOID watermarks without server contention failures.
- [ ] **UPI QR & WhatsApp Sharing**: Shop UPI QR settings, downloadable QR PNG, invoice QR embedding, and WhatsApp share links (`wa.me`) work on desktop and mobile.
- [ ] **SaaS Payment Verification & Plan Enforcement**: Shop Owners can view plans and submit renewal UTRs; Super Admin can verify/reject UTRs; expired shops enforce read-only mode while allowing renewal submission.
- [ ] **Shop Onboarding**: Super Admin transaction-safe shop creation (2-calendar-month trial, duplicate validation) and Shop Owner resumable setup wizard work end-to-end.
- [ ] **Platform Analytics & Storage Monitoring**: Super Admin dashboard reflects accurate monthly/quarterly/annual IST metrics, verified-only SaaS revenue, and `DATABASE_ONLY` logical + index storage vs 512 MB threshold.
- [ ] **English, Hindi & Telugu Interfaces**: Switching between `en-IN`, `hi-IN`, and `te-IN` on Login, Shop Settings, Employee Profile, and Admin Profile updates UI immediately without logout or mutation interruption, preserving raw customer names/codes.
- [ ] **Android Chrome & iOS Safari PWA Installation**: Installable manifest/icons work; Android native install prompt and iOS Safari Add-to-Home-Screen instructions appear only when not standalone, respect dismissal cooldown, and SW update prompts defer during active mutations.
- [ ] **Render Cold-Start Recovery**: First visit after idle spin-down recovers gracefully via loading/waking banner and automatic GET retry without duplicating POST mutations.

### Pilot Shop Sign-Off Gate

Pilot shops may be onboarded once:
1. Pre-deploy backup & restore verification (Section 5.2) succeeds.
2. All 11 live integration tests pass against `dailydoodh_test`.
3. Every item in the Section 6 acceptance checklist passes on the hosted service with zero `5xx` errors in Super Admin Health Monitoring and zero financial reconciliation errors.

---

## 7. Final Recommendation

**Status: CONDITIONAL GO (Codebase READY; Pending Pre-Deploy Live Database & Hosted Acceptance)**

- **Codebase, Security, Build & Automated Unit/API Suite**: **GO** — 195/195 tests pass, `tsc --noEmit` passes, `vite build` + PWA precache succeeds with clean `dist/` hygiene, 3,984-key trilingual coverage is 100% verified, and no release-blocking code defects were found.
- **Before Production Promotion**: Complete the 3 unexecuted external environment gates in Section 2.4 (pre-deploy `mongodump` + isolated restore check, 11 live integration tests against `dailydoodh_test`, and post-deploy smoke/pilot checklist on Render).
