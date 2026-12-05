# DailyDoodh — Production Deployment, Container & Database Verification Guide

## 1. Runtime, Lockfile & Deployment Commands

- **Node.js Version**: `>= 22.18.0` LTS (verified on `v22.23.5`; Dockerfile pinned to `node:22.21.1-bookworm-slim`). Node 22.18+ natively executes `node server.ts` without experimental flags or `tsx` in production.
- **Package Manager & Lockfile**: `bun.lock` (reproducible installs via Bun `1.4.5`; `npm` `10.9.9` is also supported).
- **Exact Build & Start Commands (Bare Metal / PaaS)**:
  ```bash
  bun install --frozen-lockfile
  npm run build
  NODE_ENV=production npm start
  ```
- **Exact Docker Build & Container Run Commands**:
  ```bash
  # Build production image locally
  docker build -t dailydoodh:staging .

  # Run container (supply production env file; never bake .env into image)
  docker run --rm -p 3000:3000 -e PORT=3000 --env-file .env.staging dailydoodh:staging
  ```
- **Health & Readiness Endpoints**:
  - `GET /api/ready` — Recommended load-balancer / container readiness probe (`200` when MongoDB + foundation are ready; `503` when degraded, starting, or shutting down).
  - `GET /api/health` — Diagnostic status (`200` with `ready: true | false`, DB ping, transaction support, and foundation checks).

---

## 2. Production Artifact Hygiene

- `vite.config.ts` (`prepare-production-dist-assets` build hook) preserves original workspace files on disk while stripping `dist/assets/aistudio/`, `dist/src/assets/aistudio/`, and any stray `.env*`, `*.log`, or `.DS_Store` files from `dist/`.
- `server.ts` blocks `/assets/aistudio` requests with HTTP `404` in production as defense-in-depth.
- `.dockerignore` excludes `.aistudio/`, `public/assets/aistudio/`, `.env*` (except `.env.example`), `server/tests/`, `vitest.config.ts`, logs, dumps, and `docs/` from Docker builds.
- Required runtime assets remain bundled cleanly:
  - `public/assets/brand/*` and `public/manifest.webmanifest`
  - `server/assets/fonts/NotoSans-{Regular,Bold}.ttf`
  - Compiled `dist/` React application

---

## 3. Required Production Environment Variables

Configure all values in your host secret manager (never hardcode credentials or expose private vars with `VITE_`):

| Variable | Required | Value / Guidance |
|---|---|---|
| `NODE_ENV` | Yes | `production` |
| `PORT` | Host-injected | Dynamic port bound on `0.0.0.0` (defaults to `3000`) |
| `MONGODB_URI` | Yes | MongoDB Atlas replica-set SRV connection string |
| `MONGODB_DB_NAME` | Yes | `dailydoodh` (never change in production) |
| `JWT_SECRET` | Yes | High-entropy random secret (`>= 32` chars, non-placeholder) |
| `JWT_EXPIRES_IN` | Recommended | `1d` |
| `COOKIE_NAME` | Recommended | `dd_session` |
| `BCRYPT_SALT_ROUNDS` | Recommended | `12` |
| `APP_URL` | Yes | Exact public HTTPS URL (e.g. `https://staging.dailydoodh.in`) |
| `CORS_ORIGINS` | Yes | Comma-separated exact allowed HTTPS origins (must include `APP_URL`) |
| `TRUST_PROXY` | Recommended | Host-specific reverse-proxy setting (see Section 4) |
| `ENABLE_ADMIN_BOOTSTRAP` | Yes | **`false`** (must stay disabled in staging/production) |

---

## 4. Hosting & Reverse-Proxy Configuration (Without Weakening Security)

DailyDoodh uses `TRUST_PROXY` to configure Express `trust proxy` without ever allowing permissive wildcard `true`/`*` (which `parseTrustProxy` rejects at boot):

| Hosting Provider | Recommended Build / Start | `TRUST_PROXY` | Notes |
|---|---|---|---|
| **Render (Web Service)** | Docker (`./Dockerfile`) or Native Node (`bun install --frozen-lockfile && npm run build` / `npm start`) | `1` (or `2` if Cloudflare sits in front of Render) | Readiness check: `/api/ready`. No persistent disk needed (`ShopLogoAsset` stored in MongoDB). |
| **Cloud Run / Fly.io / Railway** | Docker (`./Dockerfile`) | `1` (single edge proxy) or `2` (CDN + edge proxy) | Host injects `PORT`; `node server.ts` runs as PID 1 non-root user `node` and drains cleanly on `SIGTERM`. |
| **VPS (Ubuntu + Nginx + systemd)** | `npm run build` + `NODE_ENV=production npm start` | `loopback,linklocal,uniquelocal` (default) | Configure Nginx TLS termination with `proxy_pass http://127.0.0.1:3000`, `X-Forwarded-Proto $scheme`, `X-Forwarded-For $proxy_add_x_forwarded_for`, and `client_max_body_size 5m`. |

---

## 5. Database Backup, Isolation, Verification & Refund Acceptance Runbook

> **Safety Rule**: Never run destructive tests against `dailydoodh`. Never run `syncIndexes()`, drop collections/indexes, or enable `ENABLE_ADMIN_BOOTSTRAP=true` on existing production data.

### 5.1 Back Up Existing `dailydoodh` Database
Trigger an Atlas Cloud Backup snapshot in MongoDB Atlas Console **and/or** take a compressed logical archive:
```bash
mongodump \
  --uri="$MONGODB_URI" \
  --db=dailydoodh \
  --gzip \
  --archive="dailydoodh-predeploy-$(date -u +%Y%m%dT%H%M%SZ).archive.gz"
```

### 5.2 Verify Restoration into an Isolated Database
Verify backup integrity by restoring into a non-production database (never overwrite `dailydoodh`):
```bash
mongorestore \
  --uri="$MONGODB_TEST_URI" \
  --nsFrom="dailydoodh.*" \
  --nsTo="dailydoodh_restore_verify.*" \
  --gzip \
  --archive="dailydoodh-predeploy-TIMESTAMP.archive.gz"
```
Inspect key collections (`users`, `shops`, `customers`, `invoices`, `customerpayments`, `customerrefunds`, `customerledgerentries`, `shopcounters`) in `dailydoodh_restore_verify`, then drop only the temporary restore-verification DB when finished.

### 5.3 Read-Only Production Integrity Check
With `MONGODB_URI` pointing to `dailydoodh` and `ENABLE_ADMIN_BOOTSTRAP=false`:
1. Start or deploy the read-only health check / foundation verification:
   - Via HTTP probe on booted staging/production app: inspect `GET /api/health` (`ready: true`, `database.transactionsSupported: true`, `foundation.dbNameValid: true`, `foundation.indexIssuesCount: 0`, `bootstrap.enabled: false`).
   - Or via CLI (`npm run verify:db` — requires `SUPER_ADMIN_*` presence in env purely for its read-only presence check; performs zero writes or `syncIndexes()`).

### 5.4 Isolated Live Integration Suite (`dailydoodh_test` — All 11 Live Tests)
Configure an isolated test database completely separate from `dailydoodh`:
```bash
export MONGODB_TEST_URI="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/dailydoodh_test?retryWrites=true&w=majority"
export MONGODB_TEST_DB_NAME="dailydoodh_test"

npm test
```
Verify `server/tests/liveIntegration.test.ts` runs all **11 live integration tests** (passing alongside the 146 core tests = **157 passing tests, 0 skipped**).

### 5.5 Customer Refund Acceptance Verification Checklist
Run on staging / `dailydoodh_test` (never on live shop customer records):
1. Record an unapplied advance / overpayment for a test customer via `POST /api/shop/payments`.
2. Issue a refund via `POST /api/shop/customer-refunds` (verify server rejects amounts exceeding refundable advance or non-refundable promotional credits).
3. Verify atomic ledger debit entry, reduced `unappliedAdvancePaise`, updated net balance, and receipt number generation.
4. Download `GET /api/shop/customer-refunds/:id/pdf` and verify shop branding snapshot, Indian ₹ amount in words, and refund source breakdown.
5. Verify financial reconciliation (`GET /api/shop/finance/reconciliation`) remains `0` discrepancy.

### 5.6 Application Rollback
Because all Phase 7.x and 8.1 updates are strictly additive and backward-compatible:
1. Keep `ENABLE_ADMIN_BOOTSTRAP=false`.
2. Redeploy the previous container tag or Git release commit.
3. Verify `GET /api/ready` returns `200` and smoke-check login + invoice/receipt PDF generation.
