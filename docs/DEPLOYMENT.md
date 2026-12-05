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
- **Service Name**: `dailydoodh-staging`
- **Service Type / Runtime**: `web` / `node` (Singapore region: `singapore`)
- **Plan**: `free` (explicitly prevents Render Blueprints from defaulting to paid `starter`; upgrade manually only after approval)
- **Auto Deploy**: `autoDeployTrigger: off` (prevents automatic deployments on push during initial staging validation)
- **Build / Start / Health Check**: `bun install --frozen-lockfile && npm run build`, `npm start`, `/api/ready`
- **Secret Placeholders (`sync: false`)**: `MONGODB_URI`, `JWT_SECRET`, `APP_URL`, `CORS_ORIGINS`
- **Non-Secret Defaults**: `MONGODB_DB_NAME=dailydoodh_staging`, `JWT_EXPIRES_IN=1d`, `COOKIE_NAME=dd_session`, `BCRYPT_SALT_ROUNDS=12`, `TRUST_PROXY=1`, `ENABLE_ADMIN_BOOTSTRAP=false`

### 3.2 GitHub-to-Render Staging Deployment Steps
1. Verify local repository status (`git status`) ensures zero `.env*` secrets, `*.archive.gz` dumps, or `public/assets/aistudio/` files are staged, then push your branch to GitHub.
2. In Render Dashboard -> **New +** -> **Blueprint**, connect your GitHub repository containing `render.yaml`.
3. Render parses `dailydoodh-staging` (`singapore`, `free`, `autoDeployTrigger: off`) and prompts for the 4 `sync: false` variables:
   - `MONGODB_URI`: MongoDB Atlas replica-set SRV URI for staging (do not point staging tests at production `dailydoodh`).
   - `JWT_SECRET`: Fresh random secret >= 32 characters (e.g., `openssl rand -hex 32`).
   - `APP_URL`: Exact Render HTTPS URL (e.g., `https://dailydoodh-staging.onrender.com`).
   - `CORS_ORIGINS`: Same exact origin (e.g., `https://dailydoodh-staging.onrender.com`).
4. Before triggering the initial deploy, allowlist Render's outbound IPs in MongoDB Atlas (Section 5.2).
5. Trigger manual deploy in Render Dashboard, monitor build logs (`bun install --frozen-lockfile && npm run build`), and verify `/api/ready` returns HTTP `200`.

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

### 5.1 MongoDB Atlas Staging Credentials
1. Create a dedicated least-privilege Atlas database user (e.g., `dailydoodh_staging_app`) in **Database Access** scoped to `readWrite` on `dailydoodh_staging` and `dailydoodh_test` only (do **not** grant access to `dailydoodh` from staging credentials).
2. Confirm the Atlas cluster is a **replica set** (`M0`+ Atlas clusters support multi-document transactions).

### 5.2 Render Outbound IP Allowlisting in MongoDB Atlas
1. In Render Dashboard -> `dailydoodh-staging` -> **Connect** -> **Outbound** tab, copy the Singapore outbound CIDR IP ranges for your service.
2. In MongoDB Atlas -> **Network Access** -> **Add IP Address**, add each Render Singapore outbound CIDR range cleanly (avoid permanent `0.0.0.0/0` unless using VPC peering / PrivateLink on paid tiers).

### 5.3 Back Up Existing `dailydoodh` Production Database
Trigger an Atlas Cloud Backup snapshot in MongoDB Atlas Console **and/or** capture a compressed logical archive:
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
Verify document counts across `users`, `shops`, `customers`, `invoices`, `customerpayments`, `customerrefunds`, `customerledgerentries`, and `shopcounters` in `dailydoodh_restore_verify`, then drop only `dailydoodh_restore_verify` afterward.

### 5.5 Read-Only Production Integrity Audit
With read-only credentials or booted app pointing to `dailydoodh` (`ENABLE_ADMIN_BOOTSTRAP=false`):
1. Check `GET /api/health` -> verify `ready: true`, `database.transactionsSupported: true`, `foundation.dbNameValid: true`, `foundation.indexIssuesCount: 0`, `bootstrap.enabled: false`.
2. Or run `npm run verify:db` locally with `MONGODB_URI` pointing to `dailydoodh` (`MONGODB_DB_NAME=dailydoodh`) and `ENABLE_ADMIN_BOOTSTRAP=false` (read-only index/admin/plan audit; performs zero writes or `syncIndexes()`).

### 5.6 Run All 11 Live Integration Tests Against Isolated `dailydoodh_test`
```bash
export MONGODB_TEST_URI="mongodb+srv://<staging_user>:<password>@<cluster>.mongodb.net/dailydoodh_test?retryWrites=true&w=majority"
export MONGODB_TEST_DB_NAME="dailydoodh_test"

npm test
```
Verify `server/tests/liveIntegration.test.ts` executes all **11 live integration tests** (160/160 total tests passing when combined with the 149 mocked-store/packaging tests). Never point `MONGODB_TEST_URI` at `dailydoodh` (`testDatabase.ts` enforces this guard).

### 5.7 Customer Refund Acceptance on Staging (`dailydoodh_staging`)
1. Initialize staging Super Admin **only inside `dailydoodh_staging`** via `MONGODB_URI=<staging_uri> MONGODB_DB_NAME=dailydoodh_staging npm run init:admin` (never touch `dailydoodh` admin credentials).
2. Create a staging test shop + customer, record an overpayment via `POST /api/shop/payments` so `unappliedAdvancePaise > 0`.
3. Issue a customer refund via `POST /api/shop/customer-refunds` (verify server rejects refunds exceeding refundable advance or non-refundable credits).
4. Verify atomic ledger entry, updated customer balance, PDF download (`GET /api/shop/customer-refunds/:id/pdf`), and zero discrepancy in `GET /api/shop/finance/reconciliation`.

### 5.8 Rollback
If staging/production verification surfaces any issue: keep `ENABLE_ADMIN_BOOTSTRAP=false`, redeploy the prior Render deploy/commit, and verify `GET /api/ready` returns `200`. No destructive DB rollback is needed because all Phase 7.x and 8.x changes are additive.
