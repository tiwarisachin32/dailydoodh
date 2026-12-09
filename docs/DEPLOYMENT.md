# DailyDoodh — Production & Render Staging Deployment Guide

## 1. Runtime, Lockfile & Deployment Commands

- **Node.js Version**: `>= 22.18.0` LTS (verified on `v22.23.5`; pinned to `22.21.1` in `render.yaml` and `Dockerfile`). Node 22.18+ natively executes `node server.ts` without experimental flags or `tsx` in production.
- **Package Manager & Lockfile**: `bun.lock` (reproducible installs via Bun `1.4.5`; `npm` `10.9.9` is also supported).
- **Exact Build & Start Commands (Render Native Node & Bare Metal)**:
  ```bash
  bun install --frozen-lockfile && npm run build
  npm start
  ```
  (`render.yaml` sets `NODE_ENV=production`, `NODE_VERSION=22.21.1`, `BUN_VERSION=1.4.5`, and `npm start` executes `node server.ts`).
- **Exact Docker Build & Container Run Commands**:
  ```bash
  docker build -t dailydoodh:staging .
  docker run --rm -p 3000:3000 -e PORT=3000 --env-file .env.staging dailydoodh:staging
  ```
- **Health & Readiness Endpoints**:
  - `GET /api/ready` — Configured in `render.yaml` (`healthCheckPath: /api/ready`). Returns `200` only when MongoDB is connected, foundation verification passes, and the process is not shutting down; returns `503` otherwise.
  - `GET /api/health` — Diagnostic status (`200` with `ready: true | false`, DB ping, transaction support, and foundation checks).

---

## 2. Production Artifact Hygiene & GitHub Readiness

- `vite.config.ts` (`prepare-production-dist-assets` build hook) preserves original workspace files on disk while stripping `dist/assets/aistudio/`, `dist/src/assets/aistudio/`, and any stray `.env*`, `*.log`, or `.DS_Store` files from `dist/`.
- `server.ts` blocks `/assets/aistudio` requests with HTTP `404` in production as defense-in-depth.
- `.gitignore` excludes `.env*` (except `.env.example`), `.aistudio/`, `public/assets/aistudio/`, `node_modules/`, `dist/`, `coverage/`, `test-results/`, `tmp/`, `temp/`, `*.log`, `*.tsbuildinfo`, `*.archive.gz`, `*.dump`, and `dump/`.
- `.dockerignore` excludes `.aistudio/`, `public/assets/aistudio/`, `.env*` (except `.env.example`), `server/tests/`, `vitest.config.ts`, logs, dumps, and `docs/` from Docker builds.
- Required runtime assets remain bundled cleanly in Git:
  - `bun.lock`, `package.json`, `render.yaml`, `Dockerfile`, `.dockerignore`, `.gitignore`, `.env.example`
  - `server.ts`, `server/src/**`, `server/assets/fonts/NotoSans-{Regular,Bold}.ttf`
  - `public/assets/brand/*`, `public/manifest.webmanifest`
  - `src/**`, `index.html`, `vite.config.ts`, `tsconfig.json`

---

## 3. Render Blueprint (`render.yaml`) & GitHub-to-Render Steps

### 3.1 Blueprint Highlights (`render.yaml`)
- **Service Name**: `dailydoodh` (hosted URL: `https://dailydoodh-staging.onrender.com`)
- **Service Type / Runtime**: `web` / `node` (Singapore region: `singapore`)
- **Plan**: `free` (explicitly prevents Render Blueprints from defaulting to paid `starter`; upgrade manually only after approval)
- **Auto Deploy**: `autoDeployTrigger: off` (manual deploy control; preserves existing service identity without creating duplicate Render services)
- **Build / Start / Health Check**: `bun install --frozen-lockfile && npm run build`, `npm start`, `/api/ready`
- **Secret Placeholders (`sync: false`)**: `MONGODB_URI`, `JWT_SECRET`, `APP_URL`, `CORS_ORIGINS`
- **Non-Secret Defaults**: `MONGODB_DB_NAME=dailydoodh`, `JWT_EXPIRES_IN=1d`, `COOKIE_NAME=dd_session`, `BCRYPT_SALT_ROUNDS=12`, `TRUST_PROXY=1`, `ENABLE_ADMIN_BOOTSTRAP=false`

### 3.2 GitHub-to-Render Deployment Steps (Existing Service Preservation)
1. Verify local repository status (`git status`) ensures zero `.env*` secrets, `*.archive.gz` dumps, or `public/assets/aistudio/` files are staged, then push your branch to GitHub.
2. Connect the existing `dailydoodh` Render web service (`render.yaml`) rather than provisioning a duplicate Render service, and confirm these 4 `sync: false` environment variables remain configured:
   - `MONGODB_URI`: MongoDB Atlas replica-set SRV URI for the `kachnarsoft` cluster.
   - `JWT_SECRET`: High-entropy random secret >= 32 characters (e.g., `openssl rand -hex 32`).
   - `APP_URL`: Exact Render HTTPS URL (`https://dailydoodh-staging.onrender.com`).
   - `CORS_ORIGINS`: Same exact origin (`https://dailydoodh-staging.onrender.com`).
3. Verify Render's Singapore outbound IP ranges remain allowlisted in MongoDB Atlas (Section 5.2).
4. Trigger manual deploy in Render Dashboard, monitor build logs (`bun install --frozen-lockfile && npm run build`), and verify `/api/ready` returns HTTP `200` and `/api/health` confirms `database.dbName: "dailydoodh"` and `bootstrap.enabled: false`.

---

## 4. Reverse-Proxy & Hosting Configuration (Without Weakening Security)

On Render, external HTTPS traffic passes through Cloudflare/Render edge proxies and reaches Express internally over HTTP with `X-Forwarded-Proto: https` and `X-Forwarded-For`.

- `TRUST_PROXY=1` configures `app.set('trust proxy', 1)`:
  - Resolves real client IP in `req.ip` for `express-rate-limit` without triggering permissive `trust proxy: true` errors or allowing arbitrary `X-Forwarded-For` spoofing.
  - Validates trusted proxy hop `0` in `isFromTrustedProxy()` so `resolveRequestOrigin()` and `isTrustedHttpsRequest()` honor `X-Forwarded-Proto: https` and `Host`/`X-Forwarded-Host` while issuing `HttpOnly; Secure; SameSite=None; Partitioned` auth cookies and enforcing strict `CORS_ORIGINS` + CSRF checks.

| Hosting Provider | Build / Start | `TRUST_PROXY` | Notes |
|---|---|---|---|
| **Render (Native Node — `render.yaml`)** | `bun install --frozen-lockfile && npm run build` / `npm start` | `1` | `NODE_VERSION=22.21.1`, `BUN_VERSION=1.4.5`, health check `/api/ready`. No persistent disk needed (`ShopLogoAsset` stored in MongoDB). |
| **Cloud Run / Fly.io / Railway (Docker)** | `./Dockerfile` | `1` (or `2` behind CDN) | Host injects `PORT`; non-root `node` handles `SIGTERM`. |
| **VPS (Ubuntu + Nginx + systemd)** | `npm run build` / `NODE_ENV=production npm start` | `loopback,linklocal,uniquelocal` | Terminate TLS at Nginx, forward `X-Forwarded-*` headers, `client_max_body_size 5m`. |

---

## 5. MongoDB Atlas Setup, Backup, Isolation & Verification Runbook

> **Mandatory Safety Rule**: Never run destructive tests against `dailydoodh`. Never run `syncIndexes()`, drop collections/indexes, overwrite existing administrator credentials, or set `ENABLE_ADMIN_BOOTSTRAP=true` on existing data.

### 5.1 MongoDB Atlas Credentials & Least-Privilege Separation
1. Keep separate Atlas database users for production (`dailydoodh`) and automated isolated testing (`dailydoodh_test`), granting `readWrite` only to the intended database.
2. Confirm the `kachnarsoft` Atlas cluster runs as a **replica set** so multi-document financial and operational transactions remain enabled.

### 5.2 Render Outbound IP Allowlisting in MongoDB Atlas
1. In Render Dashboard -> `dailydoodh` -> **Connect** -> **Outbound** tab, copy the Singapore outbound CIDR IP ranges for your service.
2. In MongoDB Atlas -> **Network Access** -> **Add IP Address**, keep each Render Singapore outbound CIDR range allowlisted (avoid permanent `0.0.0.0/0` unless using VPC peering / PrivateLink on paid tiers).

### 5.3 Backup Schedule, Frequency & Retention Targets
- **Daily Automated Snapshots (Atlas)**: Enable daily scheduled backups in MongoDB Atlas (or external scheduled `mongodump` cron when using Atlas M0 Free Tier, which does not include automated Cloud Backup snapshots).
  - **Recommended Cadence**: Automated daily off-peak `mongodump` (02:00 IST) retained for at least 14 days, plus mandatory on-demand pre-release archive before any production deploy or schema index addition.
  - **Recovery Objectives**: RPO <= 24 hours (daily dump) / near-zero pre-deploy (pre-release archive); RTO <= 30 minutes.
- **Pre-Release Logical Archive Command**:
```bash
mongodump \
  --uri="$PROD_MONGODB_URI" \
  --db=dailydoodh \
  --gzip \
  --archive="dailydoodh-predeploy-$(date -u +%Y%m%dT%H%M%SZ).archive.gz"
```

### 5.4 Verify Backup Restoration into an Isolated Database
Test restore into a separate temporary database (never overwrite `dailydoodh`):
```bash
mongorestore \
  --uri="$STAGING_OR_TEST_MONGODB_URI" \
  --nsFrom="dailydoodh.*" \
  --nsTo="dailydoodh_restore_verify.*" \
  --gzip \
  --archive="dailydoodh-predeploy-TIMESTAMP.archive.gz"
```
Verify document counts and sample ledger integrity across `users`, `shops`, `customers`, `invoices`, `customerpayments`, `customerrefunds`, `customerledgerentries`, `shoplogoassets`, and `shopcounters` in `dailydoodh_restore_verify`, then drop only `dailydoodh_restore_verify` afterward (`db.getSiblingDB('dailydoodh_restore_verify').dropDatabase()`).

### 5.5 Read-Only Production Integrity Audit
With read-only credentials or booted app pointing to `dailydoodh` (`ENABLE_ADMIN_BOOTSTRAP=false`):
1. Check `GET /api/health` -> verify `ready: true`, `database.transactionsSupported: true`, `foundation.dbNameValid: true`, `foundation.indexIssuesCount: 0`, `bootstrap.enabled: false`.
2. Or run `npm run verify:db` locally with `MONGODB_URI` pointing to `dailydoodh` (`MONGODB_DB_NAME=dailydoodh`) and `ENABLE_ADMIN_BOOTSTRAP=false` (read-only index/admin/plan audit; performs zero writes or `syncIndexes()`).

### 5.6 Run All Isolated Live Integration Tests Against `dailydoodh_test`
```bash
export MONGODB_TEST_URI="mongodb+srv://<test_user>:<password>@<cluster>.mongodb.net/dailydoodh_test?retryWrites=true&w=majority"
export MONGODB_TEST_DB_NAME="dailydoodh_test"

npm test
```
Verify `server/tests/liveIntegration.test.ts` executes all **11 live integration tests** cleanly alongside the mocked/unit suite. Never point `MONGODB_TEST_URI` at `dailydoodh` (`testDatabase.ts` blocks non-test DB names).

### 5.7 Customer Refund Acceptance on Isolated Test/Staging DB (`dailydoodh_test`)
1. On isolated test/staging DB (never against live production `dailydoodh` customer accounts), create a test shop + customer and record an overpayment via `POST /api/shop/payments` so `unappliedAdvancePaise > 0`.
2. Issue a customer refund via `POST /api/shop/customer-refunds` (verify server rejects refunds exceeding refundable advance or non-refundable credits).
3. Verify atomic ledger entry, updated customer balance, PDF download (`GET /api/shop/customer-refunds/:id/pdf`), and zero discrepancy in `GET /api/shop/finance/reconciliation`.

### 5.8 Rollback Procedure
If post-deploy verification surfaces any regression:
1. Keep `ENABLE_ADMIN_BOOTSTRAP=false` and do not run destructive database commands or drop collections/indexes.
2. In Render Dashboard -> `dailydoodh` -> **Events / Deploys**, roll back to the previous verified deploy commit (`autoDeployTrigger: off` prevents unwanted re-deploys).
3. Confirm `GET /api/ready` returns HTTP `200` and `GET /api/health` shows healthy connectivity to `dailydoodh`.
4. Only if application data corruption occurred (extremely rare given additive-only deployments), restore from the pre-deploy archive verified in Section 5.4 after scheduling a brief maintenance window (`maintenanceMode: true`).

---

## 6. Phase 8.5 Production Release Acceptance Checklist

Complete these manual checks before clearing a hosted release:

- [ ] **Existing Credentials & Data Preserved**: Super Admin, Shop Owners, and Delivery Employees log in cleanly with existing credentials; zero customer/delivery/ledger data reset.
- [ ] **Production Config & Security Verified**: `GET /api/health` confirms `dbName: "dailydoodh"`, `bootstrap.enabled: false`, `transactionsSupported: true`; `GET /api/ready` returns `200`; `Set-Cookie` carries `HttpOnly; Secure; SameSite=None; Partitioned`.
- [ ] **Hosted Billing Summary**: Shop Owner Billing Summary loads without errors or console failures for empty, active, and closed billing periods.
- [ ] **Daily Deliveries**: Morning & evening delivery execution, delivered/skipped updates, and route/customer privacy isolation work cleanly.
- [ ] **Billing, Payments & Reports**: Invoice generation, partial/advance payment allocation, refunds, void/reissue, and financial reconciliation reports match paise-exact ledger balances.
- [ ] **PDFs & UPI QR**: Monthly invoice PDF, payment receipt PDF, refund receipt PDF, account statement PDF, and shop logo + UPI QR render accurately without font/image errors.
- [ ] **WhatsApp Share**: Share payload preparation and browser `wa.me` launch work cleanly across desktop and mobile without leaking private tokens.
- [ ] **PWA & Mobile Responsiveness**: Installable manifest/assets load cleanly; 375px mobile layouts have zero clipped controls or horizontal overflow.
- [ ] **MongoDB Atlas 500 MB Capacity Monitoring**: Verify Atlas cluster storage metrics remain safely below quota thresholds (especially `deliveryevents`, `auditlogs`, and `shoplogoassets`).
- [ ] **Render Cold-Start Recovery**: First visit after idle spin-down recovers cleanly via retry/loading states once `/api/ready` reports `200`.

