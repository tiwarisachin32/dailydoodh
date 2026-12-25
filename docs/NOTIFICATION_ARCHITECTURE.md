# DailyDoodh — Unified Notification System Architecture (Phase 9.7.1)

- **Design Status**: **Architecture Only — No code, collections, env flags, or Firebase packages implemented in Phase 9.7.1.**
- **Primary Database**: Existing MongoDB (`dailydoodh`), preserving strict storage minimalism (Atlas free/shared tier awareness).
- **Authentication**: Existing JWT cookie + opt-in `native_bearer` (`NativeAuthSession`) authentication **unchanged**.
- **Covered Roles**: `SUPER_ADMIN` (web-only), `SHOP_OWNER`, `DELIVERY_EMPLOYEE`, `CUSTOMER`.
- **Supported Locales**: `en-IN`, `hi-IN`, `te-IN` (matching existing `src/i18n/locales/` namespaces).

---

## 1. Architectural Principles

1. **Best-Effort, Non-Blocking Side Effects**: Notification creation or push failure must **never** roll back or slow down milk deliveries, pickup confirmations, customer request approvals, invoices, payments, refunds, or SaaS subscription updates.
2. **Event-First & Outbox Pattern**: Domain services enqueue a compact outbox/intent record *after* commit (or within the same MongoDB transaction only as a tiny insert with graceful fallback, never calling FCM inside a DB transaction).
3. **MongoDB Is the Source of Truth**: In-app inbox state (`readAt`, `archivedAt`, `unreadCount`) lives in MongoDB. Firebase Cloud Messaging (FCM) is strictly a **stateless wake-up / delivery transport** for Android push — never a second database.
4. **Zero Sensitive Data in Push Payloads**: Never include passwords, OTPs, full addresses, mobile numbers, JWTs, bank/UPI details, or complete invoice breakdowns inside FCM payloads (lock-screen privacy + payload-size hygiene). Send concise localized summaries plus a safe internal `deepLink` route.
5. **Storage Efficiency**: Store compact template keys + structured `templateParams` (instead of pre-rendered copies in 3 languages), enforce TTL retention indexes, and cap per-user device tokens.

---

## 2. Independent Disabled-by-Default Rollout Flags

Add three independent boolean environment flags in `server/src/config/env.ts` (and `.env.example` / `render.yaml`) — **all `false` by default**:

| Env Variable | Default | Purpose | Failure / Off Behavior |
|---|---|---|---|
| `ENABLE_IN_APP_NOTIFICATIONS` | `false` | Enables inbox persistence, bell/badge UI, preferences API, and domain event recording | Zero writes to notification collections; existing flows completely unchanged. |
| `ENABLE_PUSH_NOTIFICATIONS` | `false` | Enables device token registration endpoints and FCM outbound dispatch worker | In-app notifications still work if enabled; no Firebase Admin SDK initialization required when `false`. |
| `ENABLE_SCHEDULED_REMINDERS` | `false` | Enables idempotent scheduled reminder trigger endpoints (cutoff reminders, overdue bills, trial expiry, low-activity alerts) | Reminder endpoints return `403` / `FEATURE_DISABLED`; no cron side effects. |

All existing rollout flags remain untouched (`ENABLE_ADMIN_BOOTSTRAP=false`, `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`, `ENABLE_POS_SALES=false`, `ENABLE_CUSTOMER_PORTAL=false`, `ENABLE_NATIVE_MOBILE_AUTH=false`, `VITE_ANDROID_AUTH_MODE=cookie`).

---

## 3. Proposed MongoDB Data Models (Minimal Storage)

> Do **not** add these models in Phase 9.7.1. Implement only when Phase 9.7.2+ is approved.

### 3.1 `Notification` (In-App Inbox)

Single compact document per recipient per event. No duplicated localized strings.

| Field | Type | Notes |
|---|---|---|
| `_id` | `ObjectId` | Primary key |
| `shopId` | `ObjectId \| null` | `null` **only** for `SUPER_ADMIN` platform-wide notifications; mandatory for all shop-scoped roles (strict tenant isolation) |
| `recipientType` | `'USER' \| 'CUSTOMER'` | Mirrors `NativeAuthSession.subjectType` |
| `recipientId` | `ObjectId` | `User._id` or `Customer._id` |
| `recipientRole` | `UserRole` | `SUPER_ADMIN \| SHOP_OWNER \| DELIVERY_EMPLOYEE \| CUSTOMER` |
| `eventType` | `string` | Canonical code from `NOTIFICATION_EVENT_MATRIX.md` |
| `category` | `string` | `REQUESTS \| DELIVERIES \| BILLING \| PAYMENTS \| SUBSCRIPTION \| SYSTEM \| ACCOUNT` |
| `priority` | `'LOW' \| 'NORMAL' \| 'HIGH'` | Controls Android notification channel & badge prominence |
| `titleKey` / `bodyKey` | `string` | i18n key under `notifications:*` namespace |
| `params` | `object` (bounded ≤ 1 KB) | Safe interpolation tokens only (e.g., `requestCode`, `invoiceNumber`, `amountPaise`, `dateIst`, `shift`, `shopName`) |
| `deepLink` | `string \| null` | Validated app-internal path only (e.g., `/customer/bills?invoiceId=...`) |
| `entityType` / `entityId` | `string \| null`, `ObjectId \| null` | Optional reference for client cache invalidation & audit |
| `dedupeKey` | `string` | Deterministic idempotency key per recipient (unique index!) |
| `readAt` | `Date \| null` | `null` = unread |
| `expiresAt` | `Date` | TTL deletion timestamp (default: 60 days for `LOW`/`NORMAL`, 90 days for `HIGH`/billing) |
| `createdAt` | `Date` | Creation timestamp (cursor pagination) |

**Indexes (storage-efficient):**
1. `{ recipientType: 1, recipientId: 1, dedupeKey: 1 }` — **Unique** (prevents duplicate notifications on retries / double-clicks).
2. `{ shopId: 1, recipientType: 1, recipientId: 1, createdAt: -1, _id: -1 }` — Cursor pagination for inbox listing (exact tenant + recipient prefix).
3. `{ shopId: 1, recipientType: 1, recipientId: 1, readAt: 1 }` — Partial filter `{ readAt: null }` for ultra-fast, tiny unread-count index!
4. `{ expiresAt: 1 }` — **TTL (`expireAfterSeconds: 0`)** for automatic cleanup.

*Estimated document size*: ~350–500 bytes (≈ 2 MB per 5,000 retained notifications).

### 3.2 `NotificationDeviceToken` (Multiple Android Devices per Subject)

| Field | Type | Notes |
|---|---|---|
| `_id` | `ObjectId` | Primary key |
| `shopId` | `ObjectId \| null` | `null` only for `SUPER_ADMIN` (never registered on native bearer) |
| `subjectType` | `'USER' \| 'CUSTOMER'` | Matches `NativeAuthSession` |
| `subjectId` | `ObjectId` | Account owner |
| `role` | `UserRole` | Snapshot checked on dispatch |
| `nativeSessionId` | `ObjectId \| null` | Linked to `NativeAuthSession._id` when using native bearer auth (auto-revoked on session logout!) |
| `tokenHash` | `string` | SHA-256 hash of FCM token (unique lookup & deduplication without exposing raw tokens in indexes/logs) |
| `tokenEncrypted` | `string` (or `select: false` `token`) | Raw FCM registration token needed to send via FCM HTTP v1; **never returned by any API**, `select: false` |
| `platform` | `'ANDROID'` | Extensible later for `'WEB_PUSH'` / `'IOS'` |
| `locale` | `'en-IN' \| 'hi-IN' \| 'te-IN'` | Updated on login/language change so FCM push matches user's active language |
| `appVersion` | `string` | e.g., `1.0.1` |
| `deviceLabel` | `string \| null` | Sanitized ≤ 80 chars |
| `status` | `'ACTIVE' \| 'REVOKED' \| 'INVALID'` | Marked `INVALID` immediately on FCM `UNREGISTERED` / `SENDER_ID_MISMATCH` |
| `revokedReason` | `string \| null` | `LOGOUT \| PASSWORD_CHANGE \| ACCOUNT_SUSPENDED \| SHOP_SUSPENDED \| TOKEN_REPLACED \| FCM_UNREGISTERED` |
| `lastSeenAt` | `Date` | Updated on app foreground / token refresh |
| `expiresAt` | `Date` | TTL (e.g., 90 days after `lastSeenAt` for stale uninstalled devices) |

**Indexes:**
1. `{ tokenHash: 1 }` — **Unique** (one active owner per physical device token; re-login on a shared device atomically reassigns ownership to the new user!).
2. `{ subjectType: 1, subjectId: 1, status: 1 }` — Fast active-device lookup at push dispatch time (cap at **max 5 active devices per subject**, evicting oldest `lastSeenAt`).
3. `{ nativeSessionId: 1 }` — Sparse index for instant logout revocation.
4. `{ expiresAt: 1 }` — **TTL (`expireAfterSeconds: 0`)**.

### 3.3 `NotificationPreference` (Per-Subject Preferences)

Sparse document created only when a user customizes preferences (defaults live in code — **zero storage** for users on defaults!).

| Field | Type | Notes |
|---|---|---|
| `shopId` | `ObjectId \| null` | Tenant isolation |
| `subjectType` | `'USER' \| 'CUSTOMER'` | Owner type |
| `subjectId` | `ObjectId` | Owner ID |
| `inAppEnabled` | `boolean` | Default `true` |
| `pushEnabled` | `boolean` | Default `true` (critical security notices bypass non-critical toggles only for in-app) |
| `categories` | `Map/Object` | Boolean overrides per category (`REQUESTS`, `DELIVERIES`, `BILLING`, `PAYMENTS`, `SUBSCRIPTION`, `SYSTEM`) |
| `quietHours` | `{ enabled: boolean, startHhMm: string, endHhMm: string }` | Evaluated in `Asia/Kolkata` (default disabled; never blocks `HIGH` account-security events) |
| `updatedAt` | `Date` | Timestamp |

**Index**: `{ subjectType: 1, subjectId: 1 }` — **Unique**.

### 3.4 `NotificationOutbox` (Durable Queue & Bounded Retry)

Guarantees reliable push delivery without losing events across Render free-tier restarts or transient FCM outages.

| Field | Type | Notes |
|---|---|---|
| `_id` | `ObjectId` | Primary key |
| `notificationId` | `ObjectId` | Reference to `Notification._id` |
| `shopId` | `ObjectId \| null` | Tenant scope |
| `channel` | `'FCM_PUSH'` | Extensible later |
| `status` | `'PENDING' \| 'PROCESSING' \| 'SENT' \| 'SKIPPED' \| 'FAILED_PERMANENT'` | State machine |
| `attemptCount` | `number` | Starts `0`, max `5` |
| `maxAttempts` | `number` | Default `5` |
| `nextAttemptAt` | `Date` | Exponential backoff with jitter: `30s → 2m → 10m → 30m → 2h` |
| `lockedAt` / `lockedBy` | `Date \| null`, `string \| null` | Atomic lease claim (5-min stale-lock recovery so crashes never strand jobs) |
| `dedupeKey` | `string` | **Unique** with `channel` |
| `lastErrorCode` | `string \| null` | Bounded ≤ 64 chars (never store raw tokens or stack traces) |
| `expiresAt` | `Date` | TTL: `7 days` after `SENT`/`SKIPPED`, `14 days` after `FAILED_PERMANENT` |

**Indexes:**
1. `{ dedupeKey: 1, channel: 1 }` — **Unique**.
2. `{ status: 1, nextAttemptAt: 1 }` — Fast batch claim for worker (`limit(50)`).
3. `{ expiresAt: 1 }` — **TTL (`expireAfterSeconds: 0`)**.

### 3.5 `NotificationJobRun` (Scheduled Reminder Checkpoints)

Tiny singleton-per-job-window collection to guarantee **idempotent scheduled reminders** even if triggered multiple times by an external scheduler.

| Field | Type | Notes |
|---|---|---|
| `jobKey` | `string` | e.g., `REQUEST_CUTOFF_REMINDER`, `OVERDUE_BILL_REMINDER`, `TRIAL_EXPIRY_REMINDER` |
| `windowKey` | `string` | IST window string, e.g., `2026-12-24:MORNING_CUTOFF` or `2026-12-24:DAILY` |
| `status` | `'RUNNING' \| 'COMPLETED' \| 'FAILED'` | Atomic lock |
| `processedCount` / `enqueuedCount` | `number` | Bounded counters |
| `startedAt` / `completedAt` | `Date` | Timing |
| `expiresAt` | `Date` | TTL: `30 days` |

**Index**: `{ jobKey: 1, windowKey: 1 }` — **Unique**.

---

## 4. Proposed API Endpoints

All endpoints sit under existing role-scoped routers (`/api/admin`, `/api/shop`, `/api/employee`, `/api/customer`) reusing `authenticate`, `requirePasswordChanged`, `requireRoles`, `requireTenantScope`, and `csrfProtection`. Shared controller/service logic eliminates duplication.

| Method | Path (per role prefix) | Role(s) | Feature Gate | Purpose |
|---|---|---|---|---|
| `GET` | `/notifications` | All 4 | `ENABLE_IN_APP_NOTIFICATIONS` | Cursor-paginated inbox (`?limit=20&cursor=...&unreadOnly=true&category=...`). Always scoped to `req.auth.user._id` + `req.auth.shop?._id`. |
| `GET` | `/notifications/unread-count` | All 4 | `ENABLE_IN_APP_NOTIFICATIONS` | Lightweight `{ unreadCount }` using partial index. |
| `PATCH` | `/notifications/:id/read` | All 4 | `ENABLE_IN_APP_NOTIFICATIONS` | Mark single owned notification read (verifies recipient & tenant ownership). |
| `POST` | `/notifications/read-all` | All 4 | `ENABLE_IN_APP_NOTIFICATIONS` | Mark all unread notifications for current recipient read (optionally by category). |
| `GET` | `/notifications/preferences` | All 4 | `ENABLE_IN_APP_NOTIFICATIONS` | Fetch effective preferences (defaults merged with sparse DB doc). |
| `PATCH` | `/notifications/preferences` | All 4 | `ENABLE_IN_APP_NOTIFICATIONS` | Update category toggles, `pushEnabled`, and IST quiet hours (Zod-validated). |
| `POST` | `/notifications/devices` | Owner, Employee, Customer | `ENABLE_PUSH_NOTIFICATIONS` | Register or refresh FCM Android token (binds `tokenHash`, `locale`, `nativeSessionId`, enforces max 5 devices/subject, atomically reassigns token ownership on shared devices). |
| `DELETE` | `/notifications/devices/:tokenHashOrId` | Owner, Employee, Customer | `ENABLE_PUSH_NOTIFICATIONS` | Revoke device token on logout / disable push. |
| `POST` | `/api/internal/notifications/dispatch` | Cron Secret Header (constant-time `timingSafeEqual`) | `ENABLE_PUSH_NOTIFICATIONS` | Claim & dispatch due `NotificationOutbox` rows (max 50/call). |
| `POST` | `/api/internal/notifications/run-reminders` | Cron Secret Header (constant-time `timingSafeEqual`) | `ENABLE_SCHEDULED_REMINDERS` | Run due IST reminder windows idempotently via `NotificationJobRun`. |

*(Note: `SUPER_ADMIN` remains web-only for `native_bearer` auth; `SUPER_ADMIN` gets full in-app inbox notifications on the web portal without Android FCM registration.)*

---

## 5. Multilingual Localization (`en-IN`, `hi-IN`, `te-IN`)

- **In-app inbox**: API returns `titleKey`, `bodyKey`, and bounded `params`. The frontend renders using a new `notifications` i18n namespace under `src/i18n/locales/{en-IN,hi-IN,te-IN}/notifications.ts`, ensuring existing parity tests cover every key and `{{var}}` placeholder. Switching language immediately translates historical inbox entries!
- **Android push notifications**: Server renders title/body at FCM dispatch time using the recipient device's stored `locale` (falling back to `User.preferredLocale` / `Customer.portalPreferredLocale`, then `en-IN`), sharing the same localized template dictionary compiled for server use (zero duplicate string tables).

---

## 6. Security, Tenant Isolation & Token Revocation

1. **Strict Tenant & Recipient Binding**: Every read/update query includes `{ shopId, recipientType, recipientId }`. Cross-tenant or cross-user IDs return `404` (never leaking existence).
2. **Safe Deep Links (Strict Allowlist)**:
   - Only app-internal relative paths matching a **server-defined allowlist** per role are accepted/emitted (e.g., `/customer/bills`, `/customer/my-milk`, `/customer/calendar`, `/shop/customers/:id`, `/shop/billing`, `/shop/invoices/:id`, `/shop/payments/:id`, `/shop/subscription`, `/employee/deliveries`, `/employee/pickups`, `/admin/shops/:id`, `/admin/subscription-payments`).
   - Reject external URLs (`http:`, `https:`, `javascript:`, `data:`, `//`), path traversal (`..`), unexpected query keys, or cross-role routes.
   - On Android push tap, the client re-validates the route against the **currently authenticated user's role & active session** via `AppRouter` guards (if logged out, redirect to `/login` without executing stale navigation or leaking the target entity ID).
3. **Token Revocation & Suspension Integration** (reuse existing auth services):
   - **Explicit Logout**: Revoke linked `deviceToken` (`revokedReason: 'LOGOUT'`) inside existing logout handler (`authRoutes` / `nativeAuthService.revokeNativeSessionByRefreshToken`).
   - **Password Change / Token Version Bump**: Revoke **all** active `NotificationDeviceToken` rows for the subject (`PASSWORD_CHANGE`).
   - **Account / Customer Portal Suspension / Deactivation**: Revoke **all** active device tokens immediately (`ACCOUNT_SUSPENDED` / `suspendCustomerPortalAccess`).
   - **Shop Suspension / Deactivation**: At FCM dispatch time, re-verify `shop.status === ACTIVE` (and `customer.portalAccessStatus === ACTIVE` / `user.status === ACTIVE`); if suspended, skip & mark token revoked or outbox `SKIPPED`.
   - **Shared Device Login**: Because `tokenHash` is unique, registering a token for User B atomically reassigns/revokes User A's binding — preventing cross-user notification leaks on shared family/delivery phones!
4. **Firebase Credentials Security**:
   - Server uses a dedicated **Firebase Admin SDK Service Account** loaded strictly from server-side `process.env` (`FCM_SERVICE_ACCOUNT_JSON` or individual `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY` — **never** committed to git, **never** `VITE_` prefixed).
   - Android uses `google-services.json` (already excluded in `android/.gitignore`), kept strictly local on the build machine / CI secret.
5. **Cron Endpoint Auth**:
   - Protected by `NOTIFICATION_CRON_SECRET` (`>= 32` chars in prod, verified with `crypto.timingSafeEqual`), rate-limited, and never accepting JWT/cookie auth so it cannot be abused by normal users.

---

## 7. Reliable Scheduling Despite Render Free-Tier Sleep

Render's free web plan spins down after ~15 minutes of inactivity, so **in-process `setInterval` / `node-cron` timers are unreliable**. Design solution:

1. **External Wake-and-Trigger Scheduler** (zero paid infra):
   - Use **GitHub Actions scheduled workflow** (or external cron service like cron-job.org / UptimeRobot) calling `POST https://<render-host>/api/internal/notifications/dispatch` (e.g., every 10–15 min during 05:00–22:00 IST) and `POST /api/internal/notifications/run-reminders` (at key IST windows: e.g., 05:00, 14:00, 19:00, 21:00 IST).
   - External caller allows a 60s timeout so Render free-tier cold start succeeds cleanly.
2. **Opportunistic Immediate Dispatch (When Awake)**:
   - Immediately after enqueuing a `HIGH` or `NORMAL` event (e.g., request approved/rejected, payment recorded), fire a non-blocking `setImmediate` / detached `void dispatchDueOutboxBatch(10)` so active users receive push notifications within **1–2 seconds** with zero cron wait.
   - If the server sleeps before completion or FCM returns `5xx`/`UNAVAILABLE`, the persisted `NotificationOutbox` row guarantees the next cron trigger or server wakeup retries it cleanly!
3. **Startup Catch-Up**:
   - On server startup (only when `ENABLE_PUSH_NOTIFICATIONS=true`), schedule one delayed non-blocking check (`setTimeout(..., 15_000)`) to drain any pending outbox items left over from shutdown/sleep.
4. **In-App Always Accurate**:
   - Even if push is delayed by sleep, opening the app refreshes `/notifications/unread-count` and `/notifications` directly from MongoDB.
5. **Future Paid-Tier Upgrade Path**:
   - When migrating to Render Starter / dedicated worker, simply point the same `dispatchDueOutboxBatch` and `runDueReminderWindows` service functions at an always-on loop — zero schema or API redesign.
