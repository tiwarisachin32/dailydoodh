# DailyDoodh — Production Release & Controlled Pilot Checklist (Phase 8.12.2)

- **Application**: DailyDoodh (Web Application & Installable PWA)
- **Release Version**: `1.0.0` (`package.json`)
- **Supersedes / Extends**: Phase 8.12.1 Final Production Release Readiness (2026-12-10)
- **Commit Identifier**: Workspace Snapshot (no `.git` directory present in build container; record exact `git rev-parse HEAD` SHA from your release branch before triggering manual Render deploy)
- **Preparation Date (IST)**: 2026-12-11
- **Target Hosted Service**: Existing Render web service `dailydoodh` (`https://dailydoodh-staging.onrender.com`, `singapore` region, `free` plan)
- **Target Production Database**: Existing `dailydoodh` database on shared MongoDB Atlas replica-set cluster (no additional Atlas databases or clusters created)
- **Deployment Mode**: **Resource-Constrained Controlled Pilot (1 Real Milk Shop)** — zero paid infrastructure required
- **Scope Freeze**: MVP core features complete through Phase 8.11 (Multilingual Support). No new features, Store Pickup, POS, Customer Login, or Android/Capacitor dependencies are included.

---

## 1. Mandatory Release & Pilot Safety Guardrails

- **Reuse existing infrastructure only**: Continue using the existing `dailydoodh` Render web service and existing `dailydoodh` database on MongoDB Atlas. Do **not** provision additional Atlas databases, Atlas clusters, duplicate Render services, or paid tiers.
- **Preserve all production data and env vars**: Preserve all existing MongoDB collections, documents, credentials, negotiated pricing, trial dates, historical financial/delivery records, and Render environment variables.
- **Non-destructive schema policy**: **No** database resets, destructive migrations, `syncIndexes()`, collection drops, or index drops.
- **Bootstrap locked off**: Keep `ENABLE_ADMIN_BOOTSTRAP=false` in production at all times.
- **Zero test execution against production**: **Never** point `npm test`, `MONGODB_TEST_URI`, or `mongorestore` at `dailydoodh` or the shared Atlas cluster.
- **Manual deployment only**: `autoDeployTrigger: off` remains enabled in `render.yaml`; deploy manually only after creating and verifying a local pre-deploy backup.

---

## 2. Verification Results (Executed 2026-12-11)

### 2.1 Passed Checks

| Check | Command / Scope | Result | Details |
|---|---|---|---|
| **Automated Test Suite** | `npm test` (`vitest run`) | **PASSED** | **195 passed** across 34 test files, **0 failed**, **11 safely skipped** (`server/tests/liveIntegration.test.ts` — status: **DEFERRED, not passed**; see Section 2.4). Duration: 70.86s. |
| **TypeScript Type Check** | `npm run lint` (`tsc --noEmit`) | **PASSED** | Zero TypeScript errors across client, server, and test files. |
| **Production Build & PWA** | `npm run build` (`vite build`) | **PASSED** | Production Vite bundle and `vite-plugin-pwa` v2.0.0 service worker build cleanly with zero errors. |
| **Secret & Unsafe Pattern Scan** | Repository-wide regex grep (excluding `node_modules`, `dist`, `.git`, lockfiles) | **PASSED** | Zero hardcoded real credentials, AWS/Google API keys, private keys, live Stripe keys, `ENABLE_ADMIN_BOOTSTRAP=true` configs, `dangerouslySetInnerHTML`, `.innerHTML`, `eval()`, `new Function()`, `child_process`, `syncIndexes()`, `dropDatabase()`, or `dropCollection()` calls in runtime code (`src/`, `server/src/`, `server.ts`, `vite.config.ts`). Only synthetic redacted fixtures exist in `server/tests/` and placeholders in `docs/`. |
| **Android / Capacitor Absence** | `package.json`, workspace root, regex grep | **PASSED** | Zero Capacitor packages installed; no `capacitor.config.*` or `android/` directory exists (references appear only in `docs/ANDROID_COMPATIBILITY_AUDIT.md`). |
| **Render Config & Startup Safety** | `render.yaml`, `server/src/config/env.ts`, `server.ts` | **PASSED** | Confirmed single service `dailydoodh` (`free`, `singapore`, `autoDeployTrigger: off`, `MONGODB_DB_NAME: dailydoodh`, `TRUST_PROXY: "1"`, `ENABLE_ADMIN_BOOTSTRAP: "false"`, `healthCheckPath: /api/ready`). Runtime probe verified fail-fast rejection when `NODE_ENV=production` with missing/weak `JWT_SECRET` or missing `MONGODB_URI`. Graceful `SIGTERM`/`SIGINT` shutdown with 10s cap and 3s DB disconnect race confirmed. |
| **Environment Isolation Hygiene** | Workspace root & `server/` | **PASSED** | No `.env`, `.env.local`, or `.env.test` files exist in root or `server/` (only `.env.example`). `MONGODB_URI`, `MONGODB_TEST_URI`, and `MONGODB_TEST_DB_NAME` are unset; `isIsolatedTestDbConfigured()` returns `false`. |
| **Multilingual Parity & Keys** *(Phase 8.11 baseline; no code changes since)* | `en-IN`, `hi-IN`, `te-IN` across 8 namespaces | **PASSED** | **3,984 flattened keys** checked: 0 missing keys, 0 extra keys, 0 `{{var}}` interpolation mismatches, 0 cross-script contamination, **4,020 static `t()` lookups** resolved cleanly. (`submitUtrIntroPrefix` is intentionally `""` in `hi-IN`/`te-IN` for natural SOV phrasing.) |

### 2.2 Failed Checks

- **None** (`0` failures across all executed checks).

### 2.3 Dependency Audit (Non-Blocking Build-Time Advisories)

| Tool | Severity | Package Path | Assessment |
|---|---|---|---|
| `bun audit v1.4.5` | **4 Moderate** (0 High, 0 Critical, 0 Runtime) | `vite-plugin-pwa > workbox-build > glob@11.1.0` (`GHSA-3g3m-2fjr-6pw4`, `GHSA-c6wh-w8c3-cv3g`) and `minimatch@10.2.6, 5.1.9` (`GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4`) | **Build-time `devDependencies` only.** Not included in production runtime bundle (`dist/`) and not invoked by `server.ts`. Upgrade `vite-plugin-pwa` when upstream updates `workbox-build`. *(Note: project uses `bun.lock`, so `npm audit` is unavailable without generating a separate `package-lock.json`.)* |

### 2.4 Deferred / Unexecuted Checks (NOT Passed)

| Check | Status | Reason | Required Action / Gate |
|---|---|---|---|
| **11 Isolated Live MongoDB Integration Tests** (`server/tests/liveIntegration.test.ts`) | **DEFERRED (NOT PASSED)** | Existing MongoDB Atlas cluster is shared with other applications and has limited capacity; no separate `dailydoodh_test` Atlas database is available. Tests must **never** run against production `dailydoodh`. | Accepted as a controlled risk for **1 pilot shop only**. Must be executed and pass (`206/206`) on a local MongoDB replica set (Section 5.3) or dedicated non-production Atlas database before unrestricted commercial rollout. |
| **Pre-Deploy Local Production Backup & Local Restore Verification** | **PENDING (Operator Action)** | Production Atlas credentials are intentionally excluded from the build environment. | **Mandatory before manual Render deploy** — execute Section 5.2 using local workstation storage and a local MongoDB instance. |
| **Read-Only Hosted Smoke Tests** (`https://dailydoodh-staging.onrender.com`) | **PENDING (Post-Deploy)** | Automatic deployment is disabled (`autoDeployTrigger: off`). | **Mandatory immediately after manual Render deploy** — execute Section 6.1. |
| **Controlled Single-Shop Pilot Acceptance** | **PENDING (Post-Deploy)** | Live pilot execution with one real milk shop. | Execute Section 6.2 during initial pilot rollout before adding additional shops. |

#### Deferred Live Integration Test Inventory (`server/tests/liveIntegration.test.ts` — 11 Tests, All Safely Skipped)

These 11 tests are guarded by `testDatabase.ts` (requiring `MONGODB_TEST_DB_NAME === 'dailydoodh_test'`, separate URI credentials from `MONGODB_URI`, and post-connect database name verification) and were **skipped, not passed**:

1. Idempotent Super Admin initialization, login, invalid password rejection, and shop onboarding transaction.
2. Calendar-month, leap-year, grace-period, and expired read-only rules on persisted records.
3. Live MongoDB transactions, concurrent 100-customer & 3-employee boundaries, counter init race, rollback, unique codes, and CSV idempotency conflicts.
4. Phase 3 live MongoDB product, rate card, subscription revision, atomic deactivation, and daily forecast transactions.
5. Phase 4 live MongoDB delivery generation, idempotency conflict race, optimistic version check, and transactional completion.
6. Phase 4.1 legacy `ShopCounter`/`Customer` recovery and full ₹60/L subscription-to-delivery workflow on real MongoDB transactions.
7. Phase 5 live MongoDB vacation, quantity override concurrency, leave coverage, holiday reconciliation, and restoration transactions.
8. Phase 5.1 live MongoDB concurrency locks for duplicate extras, overlapping holidays/leaves, mutual circular leaves, and completion-vs-vacation races.
9. Phase 6 live MongoDB replica-set billing atomicity, concurrent duplicate invoice & refund race safety, period close, and reconciliation.
10. Phase 6.1 live MongoDB replica-set concurrency safety across opening balances, individual vs bulk invoices, concurrent payments/advances/refunds/voids, period close vs posting, duplicate `operationId`, rollback, and reconciliation.
11. Phase 6.2 remaining live MongoDB concurrency, lock serialization, rollback, audit atomicity, and reconciliation scenarios.

### 2.5 Infrastructure Constraints & Residual Risk Register

| Risk | Likelihood / Impact | Pilot Mitigation | Permanent Resolution (Pre-Commercial) |
|---|---|---|---|
| **Deferred live replica-set transaction & concurrency verification** (11 tests above) | Low–Medium / High (financial accuracy if a rare write race hits real MongoDB) | Core business rules & idempotency covered by 195 passing automated tests; confirm `database.transactionsSupported: true` in `/api/health`; restrict pilot to **1 milk shop** (low concurrent writer contention); avoid two users generating the same shop's monthly bill simultaneously; run read-only `/shop/finance/reports` reconciliation after billing runs. | Run all 11 live tests against a local Docker/native MongoDB replica set (Section 5.3) or a dedicated Atlas test database and confirm `206/206` pass. |
| **Shared MongoDB Atlas cluster storage & connection limits** | Medium / Medium–High (could affect co-hosted apps if storage fills) | Zero new Atlas databases created; verify free space across co-hosted databases in Atlas UI before deploy; monitor `DATABASE_ONLY` logical + index storage inside Super Admin Health Monitoring (remembering it excludes `admin`, `local`, and co-hosted databases); keep backups strictly on **local disk**. | Monitor weekly growth during pilot; move `dailydoodh` to a dedicated Atlas cluster before multi-shop commercial scaling. |
| **Render free-tier spin-down & memory limits** | Medium / Low–Medium (slow first load; memory spikes during PDF generation) | `autoDeployTrigger: off`; bulk exports capped at `BULK_INVOICE_MAX_BATCH=25`, `BULK_DOWNLOAD_CONCURRENCY_PER_SHOP=1`, `BULK_DOWNLOAD_CONCURRENCY_GLOBAL=2`; client retries idle-wake `GET` once automatically and never retries `POST` mutations. | Educate the pilot shop on the initial wake-up banner after idle periods; upgrade to an always-on tier only when revenue justifies it. |
| **Build-time `vite-plugin-pwa` transitive audit findings** | Very Low / Low | `devDependencies` only; absent from deployed runtime and `dist/`. | Update `vite-plugin-pwa` once upstream bumps `workbox-build`. |

---

## 3. Configuration & Security Audit Summary

1. **Render Service Identity (`render.yaml`)**: Single web service `dailydoodh` (`runtime: node`, `plan: free`, `region: singapore`, `autoDeployTrigger: off`). Build: `bun install --frozen-lockfile && npm run build`; Start: `npm start` (`node server.ts`); Health check: `/api/ready`.
2. **Startup & Env Validation (`server/src/config/env.ts`)**: Fails fast in `NODE_ENV=production` if `JWT_SECRET` is missing, `< 32` chars, or a known placeholder, or if `MONGODB_URI` is unset. Rejects `TRUST_PROXY=true` or `*`. Defaults `ENABLE_ADMIN_BOOTSTRAP` to `false`.
3. **MongoDB Readiness & Non-Destructive Startup (`server/src/config/database.ts`, `bootstrapService.ts`, `server.ts`)**: `verifyAndEnsureMissingIndexes()` inspects existing indexes and adds only missing indexes without `syncIndexes()` or dropping collections/indexes. `/api/ready` returns HTTP `503` if connectivity, DB name (`dailydoodh`), or index verification fails. Logged errors strip `mongodb(+srv)://...` credentials.
4. **HTTPS, CORS, CSRF & Session Security**: Strict origin allowlist (`CORS_ORIGINS` + trusted request origin); cookie-authenticated mutations require `X-Requested-With`; `HttpOnly; Secure; SameSite=None; Partitioned` session cookie over HTTPS; `JWT_EXPIRES_IN=1d` with server-side `tokenVersion` revocation; rate limits on login/password change (20 / 15 min), API (200 / min), CSV imports (25 / 15 min), and bulk PDF downloads (20 / 10 min); logo uploads capped at 1 MB with magic-byte checks, SVG rejection, EXIF strip, and `sharp` re-encode.
5. **Production Asset & Service Worker Hygiene (`vite.config.ts`, `server.ts`)**: `closeBundle` strips workspace attachments, `.env*`, `*.log`, and `.DS_Store`. Production server returns `404` for `/assets/aistudio*` and serves `index.html`, `manifest.webmanifest`, `sw.js`, and `registerSW.js` with `Cache-Control: no-store, no-cache, must-revalidate`.

---

## 4. Technical Readiness Highlights

1. **Bulk PDF/ZIP Concurrency Guards**: Per-shop (`1`) and process-wide (`2`) active export slots returning HTTP `429` under contention, tenant ownership verified before acquiring a slot, batch cap `25` (hard max `50`), 90s timeout + disconnect cancellation, guaranteed `finally` release.
2. **Trilingual Localization (`src/i18n/index.ts`)**: `en-IN` bundled synchronously as fallback; `hi-IN` and `te-IN` lazy-loaded on demand without logout or interrupting active forms/mutations.
3. **API Cache Isolation & SW Update Safety**: `/api/*` and `*.pdf` excluded from Workbox precache navigation fallback and served `NetworkOnly`; authenticated responses return `Cache-Control: private, no-store`; TanStack Query cache reset + `sessionEpoch` bump on login/logout/`401`; SW uses `registerType: 'prompt'` with deferred updates while mutations are active.
4. **Storage Quota Reporting**: `LOGICAL_DATA_PLUS_INDEXES` reported explicitly as `DATABASE_ONLY` with a shared-cluster disclaimer.
5. **Financial Reconciliation & SaaS Ledger Isolation**: Read-only reconciliation checks 13+ invariants; `SaaSSubscriptionPaymentModel` stays isolated from tenant customer ledgers; pending UTRs are excluded from verified platform revenue.

---

## 5. Pilot Deployment, Local Backup, Optional Local Test & Rollback Procedures

### 5.1 Preserve Existing Production Environment Variables (Render `dailydoodh`)

Verify (do **not** delete or regenerate existing secrets) on the existing Render service:

| Variable | Secret (`sync: false`) | Expected Production Value |
|---|---|---|
| `NODE_ENV` | No | `production` |
| `NODE_VERSION` | No | `22.21.1` (`engines.node >= 22.18.0`) |
| `BUN_VERSION` | No | `1.4.5` |
| `MONGODB_URI` | **Yes** | Existing MongoDB Atlas replica-set SRV URI (preserve unchanged) |
| `MONGODB_DB_NAME` | No | `dailydoodh` |
| `JWT_SECRET` | **Yes** | Existing random secret `>= 32` chars (preserve to avoid invalidating active sessions) |
| `JWT_EXPIRES_IN` | No | `1d` |
| `COOKIE_NAME` | No | `dd_session` |
| `BCRYPT_SALT_ROUNDS` | No | `12` |
| `APP_URL` | **Yes** | `https://dailydoodh-staging.onrender.com` |
| `CORS_ORIGINS` | **Yes** | `https://dailydoodh-staging.onrender.com` |
| `TRUST_PROXY` | No | `1` (never `true` or `*`) |
| `ENABLE_ADMIN_BOOTSTRAP` | No | `false` (**must remain `false`**) |
| `STORAGE_QUOTA_MB` | Optional | Defaults to `512` (adjust if shared cluster budget is lower) |
| `BULK_INVOICE_MAX_BATCH` | Optional | Defaults to `25` |
| `BULK_DOWNLOAD_CONCURRENCY_PER_SHOP` | Optional | Defaults to `1` |
| `BULK_DOWNLOAD_CONCURRENCY_GLOBAL` | Optional | Defaults to `2` |

### 5.2 Local Production Backup & Local Restoration Verification (Zero Atlas Overhead)

Perform this on your **local workstation** (never create a restore database on the shared Atlas cluster). Requires MongoDB Database Tools (`mongodump` / `mongorestore`).

1. **Take a compressed logical backup of `dailydoodh` to local disk**:
   ```bash
   mkdir -p ~/dailydoodh-backups && chmod 700 ~/dailydoodh-backups
   BACKUP_FILE="$HOME/dailydoodh-backups/dailydoodh-predeploy-$(date -u +%Y%m%dT%H%M%SZ).archive.gz"

   # Export PROD_MONGODB_URI in your current shell without writing it to any repo file
   mongodump \
     --uri="$PROD_MONGODB_URI" \
     --db=dailydoodh \
     --gzip \
     --archive="$BACKUP_FILE"

   sha256sum "$BACKUP_FILE" > "${BACKUP_FILE}.sha256"
   ls -lh "$BACKUP_FILE"
   ```
   Store a second encrypted copy offline (do **not** commit backups to Git).

2. **Verify archive restoration on a LOCAL MongoDB instance only** (never on Atlas):
   ```bash
   # Start a temporary isolated local container (free, local disk only)
   docker run -d --name dd-restore-check -p 127.0.0.1:27018:27017 mongo:7

   # Restore backup archive into the local container under dailydoodh_restore_verify
   mongorestore \
     --uri="mongodb://127.0.0.1:27018" \
     --nsFrom="dailydoodh.*" \
     --nsTo="dailydoodh_restore_verify.*" \
     --gzip \
     --archive="$BACKUP_FILE"

   # Compare collection presence and document counts against expected production totals
   docker exec dd-restore-check mongosh --quiet "mongodb://127.0.0.1:27017/dailydoodh_restore_verify" --eval '
     ["users","shops","customers","products","employees","subscriptions","deliveries","invoices","customerpayments","customerrefunds","customerledgerentries","shoplogoassets","shopcounters","saassubscriptionpayments"].forEach(c => {
       print(c + ": " + db.getCollection(c).countDocuments());
     });
   '

   # Remove the temporary local container when verification completes
   docker rm -f dd-restore-check
   ```
   *(If Docker/local `mongod` is temporarily unavailable, at minimum verify archive readability with `mongorestore --uri="mongodb://127.0.0.1:27018" --dryRun --gzip --archive="$BACKUP_FILE"` once a local daemon is available, and complete a full local restore verification before onboarding additional shops.)*

3. **Run the read-only production foundation check (zero writes)**:
   ```bash
   ENABLE_ADMIN_BOOTSTRAP=false MONGODB_URI="$PROD_MONGODB_URI" MONGODB_DB_NAME=dailydoodh npm run verify:db
   ```
   Confirm database name is `dailydoodh`, connection is healthy, replica-set transactions are supported, and zero unexpected index mismatches are flagged.

### 5.3 Optional Local MongoDB Replica-Set Testing Procedure (For Running the 11 Deferred Live Tests)

When ready to execute all 11 deferred live integration tests at **zero cost** and with **zero Atlas usage**:

1. **Start a local single-node MongoDB replica set**:
   - **Option A (Docker):**
     ```bash
     docker run -d --name dd-mongo-rs0 -p 127.0.0.1:27017:27017 mongo:7 \
       mongod --replSet rs0 --bind_ip_all

     sleep 3
     docker exec dd-mongo-rs0 mongosh --quiet --eval \
       'rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] })'
     ```
   - **Option B (Native local `mongod` without Docker):**
     ```bash
     mkdir -p /tmp/dd-mongo-rs0
     mongod --replSet rs0 --dbpath /tmp/dd-mongo-rs0 --port 27017 --bind_ip 127.0.0.1 --fork --logpath /tmp/dd-mongo-rs0/mongod.log
     mongosh --quiet --eval 'rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] })'
     ```

2. **Run the full test suite against local `dailydoodh_test` (explicitly unsetting `MONGODB_URI`)**:
   ```bash
   env -u MONGODB_URI \
     MONGODB_TEST_URI="mongodb://127.0.0.1:27017/dailydoodh_test?replicaSet=rs0&directConnection=true" \
     MONGODB_TEST_DB_NAME="dailydoodh_test" \
     ENABLE_ADMIN_BOOTSTRAP="false" \
     npm test
   ```
   Expected result when all succeed: **35 passed test files, 206 passed tests, 0 skipped, 0 failed**.

3. **Clean up local replica set**:
   ```bash
   docker rm -f dd-mongo-rs0
   # Or for native mongod: mongosh --eval 'db.adminCommand({ shutdown: 1 })' && rm -rf /tmp/dd-mongo-rs0
   ```

4. Record the execution date, commit SHA, and `206/206` result in Section 2 of this checklist before moving beyond a single-shop pilot.

### 5.4 Manual Deployment & Rollback Procedure

#### Manual Deployment
1. Complete Section 5.2 (local backup + local restore verification + read-only `verify:db`).
2. Record the **current live Render deploy commit SHA** (your rollback target) and check Atlas dashboard storage headroom for the shared cluster.
3. Push the release commit to the repository branch connected to the existing `dailydoodh` Render service.
4. In Render Dashboard → existing **`dailydoodh`** service (do **not** create a new service) → **Environment**, confirm Section 5.1 values are preserved and **`ENABLE_ADMIN_BOOTSTRAP=false`**.
5. Click **Manual Deploy → Deploy latest commit**.
6. Wait for build (`bun install --frozen-lockfile && npm run build`) and startup health check (`/api/ready`) to turn **Live**. Inspect Render startup logs to confirm no crash loop, `MONGODB_DB_NAME="dailydoodh"`, bootstrap disabled, and zero leaked secrets.
7. Run the read-only hosted smoke tests in Section 6.1 immediately.

#### Rollback Procedure
1. Keep `ENABLE_ADMIN_BOOTSTRAP=false`. Do **not** drop collections, drop indexes, or run destructive scripts.
2. In Render Dashboard → `dailydoodh` → **Events / Deploys**, locate the previously verified live deploy recorded in Step 2 above and trigger **Rollback / Redeploy this commit**.
3. Wait for `/api/ready` to return HTTP `200` and re-run Section 6.1 read-only smoke tests.
4. If (and only if) data corruption occurred during the failed release, pause pilot traffic during a maintenance window and restore the verified pre-deploy local archive (Section 5.2) using `mongorestore --uri="$PROD_MONGODB_URI" --db=dailydoodh --drop --gzip --archive="$BACKUP_FILE"` **only after** capturing a separate forensic snapshot of the current state first.

---

## 6. Hosted Smoke Tests & Controlled Pilot Acceptance

### 6.1 Read-Only Hosted Smoke Tests (Zero Database Writes)

Run immediately after manual deployment (allow up to ~60s on the first call if the Render free instance is waking from idle):

```bash
BASE_URL="https://dailydoodh-staging.onrender.com"

# 1. Readiness probe (expect HTTP 200 and success: true)
curl -fsS -w "\nHTTP %{http_code}\n" "$BASE_URL/api/ready"

# 2. Health probe (verify: status="ok", ready=true, database.dbName="dailydoodh",
#    database.transactionsSupported=true, foundation.dbNameValid=true,
#    foundation.indexIssuesCount=0, bootstrap.enabled=false)
curl -fsS "$BASE_URL/api/health"

# 3. Root HTML shell (expect HTTP 200 and Cache-Control containing no-store)
curl -fsSI "$BASE_URL/" | grep -iE '^(http/|cache-control:|strict-transport-security:|x-content-type-options:)'

# 4. PWA manifest & service worker (expect HTTP 200 and no-store)
curl -fsSI "$BASE_URL/manifest.webmanifest" | grep -iE '^(http/|content-type:|cache-control:)'
curl -fsSI "$BASE_URL/sw.js" | grep -iE '^(http/|content-type:|cache-control:)'

# 5. Workspace asset block check (expect HTTP 404)
curl -sS -o /dev/null -w "aistudio_probe HTTP %{http_code}\n" "$BASE_URL/assets/aistudio/probe"

# 6. Unauthenticated session guard (expect HTTP 401 and no-store/no-cache)
curl -sS -i "$BASE_URL/api/auth/me" | grep -iE '^(http/|cache-control:)'
```

Pass checklist:
- [ ] `/api/ready` returns HTTP `200` (`"success": true`).
- [ ] `/api/health` shows `database.dbName: "dailydoodh"`, `database.ready: true`, `database.transactionsSupported: true`, `foundation.dbNameValid: true`, `foundation.indexIssuesCount: 0`, and `bootstrap.enabled: false`.
- [ ] `/`, `/manifest.webmanifest`, and `/sw.js` return HTTP `200` with `no-store` caching headers.
- [ ] `/assets/aistudio/probe` returns HTTP `404`.
- [ ] Unauthenticated `/api/auth/me` returns HTTP `401` with non-cacheable headers.
- [ ] Super Admin read-only login succeeds with existing credentials; existing shops/records remain intact; Health Monitoring shows `0` `5xx` errors and acceptable `DATABASE_ONLY` storage usage.

### 6.2 Controlled Pilot Acceptance Checks (One Real Milk Shop)

Perform organically while onboarding and operating **one real milk shop** (avoid creating throwaway test records in production `dailydoodh`):

- [ ] **Account & Data Preservation**: Existing Super Admin, Shop Owner, and Delivery Employee credentials continue working without resets; historical customers, deliveries, invoices, ledgers, trial dates, and plans remain unchanged.
- [ ] **Pilot Shop Onboarding & Trial**: Pilot shop profile, owner credentials, selected plan, and 2-calendar-month trial expiry are saved accurately; guided setup wizard resumes cleanly after refresh.
- [ ] **Catalog & Effective Pricing**: Milk products, units, and IST effective selling prices are configured cleanly.
- [ ] **Employees & Routes**: Real delivery employee account(s) and route assignments work; employee sees only assigned route customers.
- [ ] **Customers & Subscriptions**: Real customers and morning/evening recurring quantities are added within plan limits.
- [ ] **Daily Delivery Workflow**: Morning/evening delivery sheet loads on mobile; Delivered / Not Delivered / Cancelled / Undo and any extra item or pause behave accurately without duplicate submissions.
- [ ] **Monthly Billing & Payments**: Generating invoice(s) produces accurate IST totals; recording a payment (full, partial, or advance) and any refund updates ledger balances cleanly. *(During pilot, only one owner session should trigger monthly bulk billing at a time.)*
- [ ] **Read-Only Financial Reconciliation**: `/shop/finance/reports` reconciliation shows **zero** balance, allocation, invoice, or ledger anomalies after billing and payment days.
- [ ] **Individual & Bulk PDFs**: Single invoice PDF, receipt PDF, and a small bulk Combined PDF / ZIP download (≤ 25 invoices) render shop branding, `₹` formatting, and VOID watermark (where applicable) without HTTP `5xx` errors.
- [ ] **UPI QR & WhatsApp Sharing**: Shop UPI QR settings (if used by pilot shop) embed on eligible invoices and open `wa.me` share links cleanly on mobile.
- [ ] **Multilingual UI (`en-IN`, `hi-IN`, `te-IN`)**: Switching language on Login, Shop Settings, Employee Profile, and Admin Profile updates labels immediately without logout, keeping raw customer/business names untranslated.
- [ ] **Mobile PWA & Cold-Start UX**: App installs cleanly on pilot Android Chrome (or iOS Safari via Add to Home Screen), wake-up banner recovers smoothly after Render idle spin-down, and no duplicate mutations occur.
- [ ] **Weekly Local Backup & Atlas Headroom**: Take a fresh local `mongodump` at the end of pilot week 1 and verify shared Atlas cluster disk headroom remains comfortable.

### 6.3 Exit Criteria Before Expanding Beyond 1 Pilot Shop (Commercial Gate)

Do **not** open DailyDoodh to general multi-shop onboarding until all of the following are complete:

1. All **11 deferred live integration tests** in `server/tests/liveIntegration.test.ts` pass (`206/206`) on a local MongoDB replica set (Section 5.3) or a dedicated non-production Atlas database.
2. Pilot shop completes at least one live billing-and-collection cycle with **zero** reconciliation discrepancies and **zero** unresolved severity-1/severity-2 bugs.
3. Scheduled local/off-cluster logical backups and at least one full local restore verification have succeeded.
4. Shared MongoDB Atlas storage/connection headroom is confirmed sufficient — or `dailydoodh` is migrated to a dedicated database cluster.

---

## 7. Final Recommendation

**Status: CONDITIONAL GO — CONTROLLED SINGLE-SHOP PILOT ONLY**  
*(NOT approved for unrestricted commercial multi-shop launch.)*

- **Approved for Controlled Pilot (1 real milk shop)**, strictly contingent on:
  1. Executing the local pre-deploy `mongodump` backup, local restore verification, and read-only `verify:db` check (Section 5.2).
  2. Manually deploying to the existing `dailydoodh` Render service with all existing production env vars preserved and `ENABLE_ADMIN_BOOTSTRAP=false` (Section 5.4).
  3. Passing all read-only hosted smoke tests (Section 6.1), including confirming `database.transactionsSupported: true` and `database.dbName: "dailydoodh"`.
- **Rationale**: All **195** automated unit/API tests, TypeScript validation, production build, secret scan, Render config review, and startup fail-fast safety checks pass with zero release-blocking code defects and zero paid infrastructure changes. However, because the shared MongoDB Atlas cluster cannot currently host a separate `dailydoodh_test` database, the **11 isolated live MongoDB replica-set integration tests remain DEFERRED (not passed)**, so live concurrency and transaction behavior must remain bounded to one closely monitored pilot shop until verified via Section 5.3.
- **Unrestricted Commercial Launch**: **HOLD** until all Section 6.3 exit criteria are satisfied.
