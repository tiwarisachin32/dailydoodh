# DailyDoodh — Phase 8.13.6 Controlled Production Release Checklist

- **Application**: DailyDoodh (Web Application & Installable PWA)
- **Release Scope**: Phase 8.12 + Phase 8.13.1–8.13.6 (Employee Pickup Permissions, Daily Store Pickup Queue, Hybrid Schedules & Temporary Fulfilment Overrides, Unified Pickup + Delivery Billing, Pickup Reports & Dashboard, Controlled Release Readiness)
- **Mandatory Baseline Production Configuration**:
  - `MONGODB_DB_NAME="dailydoodh"`
  - `ENABLE_ADMIN_BOOTSTRAP="false"`
  - `ENABLE_STORE_PICKUP_SUBSCRIPTIONS="false"` (env activation gate)
  - `STORE_PICKUP_BILLING_INTEGRATION_READY=true` (constant in `server/src/constants/domain.ts`)
  - `Shop.storePickupSettings.enabled=false` (per-shop opt-in default; not exposed for self-serve toggle in Stage A)
- **Target Hosted Service**: Existing Render web service `dailydoodh` (`https://dailydoodh-staging.onrender.com`, `singapore`, `free`, `autoDeployTrigger: off`)
- **Target Production Database**: Existing `dailydoodh` database on shared MongoDB Atlas replica-set cluster (zero new Atlas databases, zero new clusters, zero paid infrastructure)
- **Android / Capacitor**: Intentionally **deferred**; zero Capacitor/Android dependencies present.

---

## 1. Mandatory Safety & Backward-Compatibility Guarantees

1. **Preserve existing pilot shop & data**: Preserve all existing users, credentials, shop settings, trial dates, customers, employees, subscriptions, deliveries, invoices, payments, refunds, ledger entries, and branding logos.
2. **Non-destructive startup & indexing (`server/src/config/database.ts`)**: `verifyAndEnsureMissingIndexes()` inspects existing indexes via `collection.indexes()` and creates only missing indexes via `createIndexes()`. It **never** calls `syncIndexes()`, `dropDatabase()`, or `dropCollection()`, and retains the original `DeliveryStop` 4-field unique index `{ shopId: 1, customerId: 1, deliveryDate: 1, deliveryShift: 1 }`.
3. **Legacy `HOME_DELIVERY` compatibility**:
   - Existing `CustomerSubscription`, `CustomerSubscriptionRevision`, `DeliveryStop`, and `DeliveryItem` records lacking `fulfilmentMode` continue resolving to `HOME_DELIVERY` via `resolveFulfilmentMode()`.
   - Existing `EmployeeProfile` accounts without explicit pickup permission fields retain `canHandleHomeDelivery: true` and `canHandleStorePickup: false` via schema defaults and `normalizeEmployeePermissions()`.
   - Existing `Invoice` and `InvoiceDeliverySource` records remain untouched (`billingLockStatus` / `homeDeliverySubtotalPaise` / `storePickupSubtotalPaise` are strictly additive/optional); `getBillingReport` preserves all existing `summary` fields and places channel totals under sibling `fulfilmentBreakdown`.
4. **Zero test writes to production**: Never run tests or `mongorestore` against production `dailydoodh` or the shared Atlas cluster.

---

## 2. MongoDB Storage Footprint & Index Assessment

| Item | Phase 8.13 Change | Shared Atlas Impact |
|---|---|---|
| New collections | **0** (reuses existing collections across operations and billing) | Zero extra collection overhead |
| New non-unique indexes beyond Phase 8.12 | **2 additive non-unique indexes**: `{ shopId: 1, fulfilmentMode: 1, deliveryDate: 1, deliveryShift: 1 }` on `DeliveryStop` and `DeliveryItem` | Created safely without dropping existing indexes; minimal RAM footprint |
| New unique indexes | **0** (reuses existing `{ shopId: 1, customerId: 1, deliveryDate: 1, deliveryShift: 1 }` on `DeliveryStop` and `{ shopId: 1, occurrenceKey: 1 }` on `DeliveryItem`) | Mixed-mode customers share 1 `DeliveryStop` per `(shopId, customerId, deliveryDate, deliveryShift)` |
| Document field growth | Strictly additive optional fields (`fulfilmentMode`, `hybridFulfilmentSchedule`, `pickupStatus`, `extraQuantityBase`, `collectedBy`, `collectedAt`, `homeDeliverySubtotalPaise`, `storePickupSubtotalPaise`) | Legacy `HOME_DELIVERY` records incur negligible storage growth |

---

## 3. Pre-Deployment Local Backup & Local Restoration Verification

Run on your **local workstation** before manually deploying (never create a restore database on the shared Atlas cluster):

### 3.1 Compressed Logical Backup (`mongodump`)

```bash
mkdir -p ~/dailydoodh-backups && chmod 700 ~/dailydoodh-backups
BACKUP_FILE="$HOME/dailydoodh-backups/dailydoodh-p8136-$(date -u +%Y%m%dT%H%M%SZ).archive.gz"

# Export PROD_MONGODB_URI in your local shell only (never save to repo files)
mongodump \
  --uri="$PROD_MONGODB_URI" \
  --db=dailydoodh \
  --gzip \
  --archive="$BACKUP_FILE"

sha256sum "$BACKUP_FILE" > "${BACKUP_FILE}.sha256"
ls -lh "$BACKUP_FILE"
```

### 3.2 Local Restoration Verification (`dailydoodh_restore_verify`, Zero Atlas Overhead)

```bash
docker run -d --name dd-restore-check -p 127.0.0.1:27018:27017 mongo:7

mongorestore \
  --uri="mongodb://127.0.0.1:27018" \
  --nsFrom="dailydoodh.*" \
  --nsTo="dailydoodh_restore_verify.*" \
  --gzip \
  --archive="$BACKUP_FILE"

docker exec dd-restore-check mongosh --quiet "mongodb://127.0.0.1:27017/dailydoodh_restore_verify" --eval '
  ["users","shops","customers","products","employeeprofiles","customersubscriptions","customersubscriptionrevisions","deliverystops","deliveryitems","invoices","customerpayments","customerrefunds","customerledgerentries","shopcounters"].forEach(c => {
    print(c + ": " + db.getCollection(c).countDocuments());
  });
'

docker rm -f dd-restore-check
```

### 3.3 Read-Only Production DB Foundation Check

```bash
ENABLE_ADMIN_BOOTSTRAP=false MONGODB_URI="$PROD_MONGODB_URI" MONGODB_DB_NAME=dailydoodh npm run verify:db
```
Confirm: connected DB is `dailydoodh`, replica-set transactions are supported, and `indexIssuesCount === 0`.

---

## 4. Stage A — Manual Render Deployment (Store Pickup Disabled by Default)

### 4.1 Verify Render Environment Variables (`dailydoodh`)

Confirm existing Render secrets/vars remain preserved (do **not** rotate `JWT_SECRET` or change `MONGODB_URI`):

- `NODE_ENV=production`
- `MONGODB_DB_NAME=dailydoodh`
- `ENABLE_ADMIN_BOOTSTRAP=false`
- `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false` *(or unset, defaults to `false`)*
- `TRUST_PROXY=1`
- `APP_URL=https://dailydoodh-staging.onrender.com`
- `CORS_ORIGINS=https://dailydoodh-staging.onrender.com`
- `BULK_INVOICE_MAX_BATCH=25`, `BULK_DOWNLOAD_CONCURRENCY_PER_SHOP=1`, `BULK_DOWNLOAD_CONCURRENCY_GLOBAL=2`

### 4.2 Trigger Manual Deploy

1. Push the verified release commit to the repository branch connected to `dailydoodh` (`autoDeployTrigger: off`).
2. In Render Dashboard -> **`dailydoodh`** -> **Manual Deploy -> Deploy latest commit**.
3. Wait for build (`bun install --frozen-lockfile && npm run build`) and health check (`/api/ready`) to go **Live**.
4. Confirm startup logs show `MONGODB_DB_NAME="dailydoodh"`, `ENABLE_ADMIN_BOOTSTRAP=false`, `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`, and zero errors.

### 4.3 Hosted Read-Only Smoke Tests (Zero DB Writes)

Allow up to ~60s on first request if the Render free instance is waking from idle:

```bash
BASE_URL="https://dailydoodh-staging.onrender.com"

curl -fsS -w "\nHTTP %{http_code}\n" "$BASE_URL/api/ready"
curl -fsS "$BASE_URL/api/health"
curl -fsSI "$BASE_URL/" | grep -iE '^(http/|cache-control:|strict-transport-security:|x-content-type-options:)'
curl -fsSI "$BASE_URL/manifest.webmanifest" | grep -iE '^(http/|content-type:|cache-control:)'
curl -fsSI "$BASE_URL/sw.js" | grep -iE '^(http/|content-type:|cache-control:)'
curl -sS -o /dev/null -w "aistudio_probe HTTP %{http_code}\n" "$BASE_URL/assets/aistudio/probe"
curl -sS -i "$BASE_URL/api/auth/me" | grep -iE '^(http/|cache-control:)'
```

Confirm:
- [ ] `/api/ready` returns HTTP `200` (`success: true`).
- [ ] `/api/health` reports `database.dbName: "dailydoodh"`, `database.ready: true`, `database.transactionsSupported: true`, `foundation.indexIssuesCount: 0`, and `bootstrap.enabled: false`.
- [ ] `/`, `/manifest.webmanifest`, and `/sw.js` return HTTP `200` with `Cache-Control: no-store, no-cache, must-revalidate`.
- [ ] `/assets/aistudio/probe` returns HTTP `404`.
- [ ] Unauthenticated `/api/auth/me` returns HTTP `401` with non-cacheable headers (`private, no-store` / `no-cache`).
- [ ] Super Admin read-only login succeeds; Health Monitoring confirms existing pilot shop intact and acceptable `DATABASE_ONLY` storage.

### 4.4 Authenticated Home Delivery Regression Checks (Stage A)

On the preserved pilot shop while `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false` and `storePickupSettings.enabled=false`:
- [ ] Existing Shop Owner and Delivery Employee accounts log in without password reset issues.
- [ ] Shop Owner Dashboard hides pickup-only KPI blocks (`pickupEnabled: false, hasPickupActivity: false`) and displays normal home delivery + finance summaries cleanly.
- [ ] Customers, routes, products, rate cards, and existing `HOME_DELIVERY` subscriptions load cleanly; creating a new `HOME_DELIVERY` subscription succeeds while `STORE_PICKUP` / `HYBRID` cleanly remain gated (`409`).
- [ ] Daily delivery sheets, completion/partial/undo, monthly billing, payments, PDFs, CSV exports, and read-only financial reconciliation (`0` errors) behave identically to Phase 8.12.
- [ ] Employee delivery workflow and mobile layout render cleanly in `en-IN`, `hi-IN`, and `te-IN`; no cached private API/PDF bytes persist across login/logout.

---

## 5. Safe Disablement & Rollback Procedure

1. **Instant Feature Kill-Switch (Zero Redeploy if toggling shop flag; Env Toggle via Render)**:
   - Set `Shop.storePickupSettings.enabled = false` for the shop and/or set `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false` on Render and restart.
   - New `STORE_PICKUP` / `HYBRID` subscriptions and `FULFILMENT_OVERRIDE -> STORE_PICKUP` requests immediately return `409 STORE_PICKUP_ACTIVATION_GATED`.
   - Already-generated pickup items can still be completed, cancelled, undone within window, billed, voided, and reconciled without stranding customer charges.
2. **Code Rollback**:
   - Keep `ENABLE_ADMIN_BOOTSTRAP=false` and `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`.
   - In Render Dashboard -> `dailydoodh` -> **Events / Deploys**, redeploy the previous known-good commit, wait for `/api/ready` HTTP `200`, and re-run Section 4.3 read-only checks.
   - **Never** drop collections or indexes during rollback; restore from Section 3.1 backup only if verified corruption occurred (after taking a forensic dump first).

---

## 6. Mandatory Pre-Activation Gate: Local MongoDB Replica-Set Live Suite (Zero Cost)

**Required BEFORE activating Store Pickup (`Stage B`) on any shop:**

Execute all automated + isolated live MongoDB integration tests (`server/tests/liveIntegration.test.ts` — **12 live test suites** covering Phase 1–6 transactions, concurrency, billing, refunds, **and** Phase 8.13 pickup confirmation concurrency, hybrid occurrence generation, invoice locking, duplicate billing prevention, and transaction rollback) against an isolated local replica set (`dailydoodh_test`):

```bash
# Option A (Docker): Start isolated local single-node replica set
docker run -d --name dd-mongo-rs0 -p 127.0.0.1:27017:27017 mongo:7 \
  mongod --replSet rs0 --bind_ip_all
sleep 3
docker exec dd-mongo-rs0 mongosh --quiet --eval \
  'rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] })'

# Option B (Native local mongod, if Docker unavailable):
# mkdir -p /tmp/dd-mongo-rs0
# mongod --replSet rs0 --dbpath /tmp/dd-mongo-rs0 --port 27017 --bind_ip 127.0.0.1 --fork --logpath /tmp/dd-mongo-rs0/mongod.log
# mongosh --quiet --eval 'rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] })'

# Run full Vitest suite strictly against isolated dailydoodh_test
env -u MONGODB_URI \
  MONGODB_TEST_URI="mongodb://127.0.0.1:27017/dailydoodh_test?replicaSet=rs0&directConnection=true" \
  MONGODB_TEST_DB_NAME="dailydoodh_test" \
  ENABLE_ADMIN_BOOTSTRAP="false" \
  npm test

# Cleanup container/daemon
docker rm -f dd-mongo-rs0
```

- **Gate Criteria**: `MONGODB_TEST_DB_NAME === 'dailydoodh_test'` verified, **40/40 test files** pass, **273/273 tests pass (0 failed, 0 skipped)**, and zero unexpected index or reconciliation errors.

---

## 7. Stage B — Future Single-Shop Store Pickup Activation Procedure

Proceed **only after** Stage A smoke/regression checks and Section 6 local live verification pass:

1. In Render Dashboard -> `dailydoodh` -> **Environment**, set `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=true` (keep `ENABLE_ADMIN_BOOTSTRAP=false`) and restart/redeploy.
2. Enable `storePickupSettings.enabled = true` on **only the designated pilot shop** (leaving all other shops at `enabled: false`):
   ```bash
   # Target strictly ONE pilot shop by shopCode
   mongosh "$PROD_MONGODB_URI/dailydoodh" --eval '
     db.shops.updateOne(
       { shopCode: "<PILOT_SHOP_CODE>" },
       { $set: { "storePickupSettings.enabled": true, "storePickupSettings.morningPickupEnabled": true, "storePickupSettings.eveningPickupEnabled": true } }
     );
   '
   ```
3. Configure counter employee permissions explicitly (`STORE_PICKUP_ONLY` or `HOME_DELIVERY_AND_STORE_PICKUP`; existing riders remain `HOME_DELIVERY_ONLY`).
4. Pilot smoke test on the opted-in shop:
   - Create `STORE_PICKUP` and `HYBRID` subscriptions + preview schedule + temporary `FULFILMENT_OVERRIDE`.
   - Generate pickup queue, confirm full/partial collection + extra quantity (verify no double-counting) + not-collected/undo.
   - Verify Shop Owner Dashboard distinguishes **Combined Milk Supply Value** from **Collected Cash/UPI Payments**.
   - Generate unified monthly invoice -> verify `homeDeliverySubtotalPaise` + `storePickupSubtotalPaise`, PDF output, void/reissue lock restoration, Finance Reports filtering (`ALL`/`HOME_DELIVERY`/`STORE_PICKUP`), CSV exports, and financial reconciliation (`0` errors).

---

## 8. Phase 8.13.6 Release Verification Summary (Executed 2026-12-12)

| Verification Check | Result | Details |
|---|---|---|
| **Automated Test Suite (`npx vitest run`)** | **PASSED** | **39 passed test files**, **1 safely skipped (`server/tests/liveIntegration.test.ts`)**; **261 passed tests**, **0 failed**, **12 safely skipped (DEFERRED, not passed)** |
| **TypeScript Validation (`npm run lint`)** | **PASSED** | `0` errors across frontend, backend, and tests (including new Phase 8.13 live tests) |
| **Production Build (`npm run build`)** | **PASSED** | Clean Vite + PWA Workbox bundle (`dist/`) |
| **Multilingual Parity (`en-IN`, `hi-IN`, `te-IN`)** | **PASSED** | **4,279 keys per locale** across **8 namespaces**: `0` missing keys, `0` extra keys, `0` `{{variable}}` interpolation mismatches |
| **Dependency Security (`bun audit`)** | **NON-BLOCKING DEV-ONLY** | **4 Moderate advisories** (`0` High, `0` Critical, `0` Runtime) in `vite-plugin-pwa > workbox-build > glob@11.1.0` & `minimatch@10.2.6, 5.1.9` |
| **Secret, Config & Unsafe Pattern Scan** | **PASSED** | Zero `.env` secrets committed; `ENABLE_ADMIN_BOOTSTRAP=false` & `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`; zero `syncIndexes()`, `dropDatabase()`, `dropCollection()`, `dangerouslySetInnerHTML`, `.innerHTML`, `window.alert()`, `window.open()`, or Android/Capacitor packages |

### 8.1 Deployment Recommendation
- **Status**: **CONDITIONAL GO — STAGE A MANUAL DEPLOY WITH STORE PICKUP DISABLED (`ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`)**
- **Hold on Stage B (`ENABLE_STORE_PICKUP_SUBSCRIPTIONS=true`)**: Keep Store Pickup disabled in production until Section 3 backup/restore verification, Stage A home-delivery regression checks, and Section 6 isolated local MongoDB replica-set live verification (`273/273`) are completed cleanly.
