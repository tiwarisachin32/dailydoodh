# DailyDoodh — Notification Implementation Roadmap (Phase 9.7.1 → 9.7.5)

> **Stop Gate**: Implementation does **not** begin until Phase 9.7.1 is reviewed and explicitly approved. All rollout flags remain `false` by default across every phase until manual pilot activation.

---

## Phase Sequence

### Phase 9.7.2 — In-App Notification Foundation (No Firebase / No Event Wiring Yet)
**Status**: Foundation implemented behind `ENABLE_IN_APP_NOTIFICATIONS=false` (with `ENABLE_PUSH_NOTIFICATIONS=false` and `ENABLE_SCHEDULED_REMINDERS=false` reserved placeholders).
- Env flags added (`ENABLE_IN_APP_NOTIFICATIONS=false`, `ENABLE_PUSH_NOTIFICATIONS=false`, `ENABLE_SCHEDULED_REMINDERS=false`) in `.env.example`, `server/src/config/env.ts`, `render.yaml`, `/api/health`, `/api/auth/me`, and `AuthContext`.
- MongoDB models added: `Notification` (60-day default TTL, recipient-scoped unique `dedupeKey`, cursor list index, partial unread index) and sparse `NotificationPreference` (per-subject unique index, category overrides, locale, future IST quiet hours).
- Internal-only `notificationService.ts` (no public notification creation endpoint) with strict recipient/tenant isolation, role-scoped deep-link allowlist, sensitive-param blocking (OTPs, tokens, secrets, exact coordinates, PII), `<= 1 KB` param cap, and sparse preference storage.
- Authenticated role-scoped endpoints under `/api/admin`, `/api/shop`, `/api/employee`, and `/api/customer` (read/manage access preserved even if a shop subscription is expired).
- `notifications` i18n namespace (`en-IN`, `hi-IN`, `te-IN`) with full key and placeholder parity.
- Shared `NotificationBellButton` + inbox drawer (`AppShell.tsx`, `CustomerShell.tsx`) and `NotificationPreferencesCard` (all 4 Settings/Profile pages), completely hidden when `ENABLE_IN_APP_NOTIFICATIONS=false`.
- **Deferred (Not in 9.7.2)**: Business event wiring, `NotificationJobRun`, Firebase/FCM push delivery, scheduled reminders, contact verification, and delivery location features.

### Phase 9.7.2B — Business Event Integration (Pending Approval)
- Wire non-blocking event emitters into existing request approvals, delivery exceptions/completions, invoices, payments, refunds, and SaaS subscription verification services.
- **Exit Criteria**: Non-blocking failure isolation, duplicate retry idempotency, and zero writes when `ENABLE_IN_APP_NOTIFICATIONS=false`.

### Phase 9.7.3 — Android FCM Push Notifications & Token Lifecycle
**Goal**: Add optional Android push notifications behind `ENABLE_PUSH_NOTIFICATIONS=false` using Firebase Cloud Messaging (HTTP v1 via Firebase Admin SDK).
- Prerequisites (operator setup, **never committed to git**): Create Firebase project, register Android package `in.kachnarsoft.dailydoodh`, download local `google-services.json`, generate server-side service account secret for Render env vars, update Play Store **Data Safety** form for push token collection.
- Pin official compatible Capacitor plugin (`@capacitor/push-notifications` compatible with Capacitor `8.7.1`) and add `POST_NOTIFICATIONS` permission with runtime prompt (contextual pre-prompt — never on first cold launch before login).
- Add `NotificationDeviceToken` and `NotificationOutbox` MongoDB models with TTL cleanup, max-5-device cap, and atomic shared-device reassignment.
- Hook instant revocation into existing logout, password change, account suspension, and `suspendCustomerPortalAccess` flows.
- Implement `dispatchDueOutboxBatch()` with atomic lease claiming, exponential backoff (max 5 attempts), `FCM_UNREGISTERED` invalidation, and non-blocking immediate attempt for awake server.
- Add protected internal endpoint `POST /api/internal/notifications/dispatch` (`timingSafeEqual` cron secret).
- Configure Android notification channels (`dd_deliveries`, `dd_requests`, `dd_billing`, `dd_account`) and safe deep-link tap handling respecting role/auth guards.
- **Exit Criteria**: Mocked FCM adapter tests (success, transient retry, permanent `UNREGISTERED`, logout revocation, shared-device reassignment, suspended shop skip), Capacitor sync clean, physical Android device QA (foreground, background, cold-start tap, permission denied fallback, EN/HI/TE push text).

### Phase 9.7.4 — Scheduled Reminders & Render Free-Tier Reliability
**Goal**: Add idempotent IST scheduled reminders behind `ENABLE_SCHEDULED_REMINDERS=false`.
- Implement `runDueReminderWindows()` using `NotificationJobRun` uniqueness locks:
  - Request cutoff summary (Shop Owner)
  - Shift start reminder (Delivery Employee)
  - Invoice due / overdue reminders (Customer)
  - SaaS trial/plan expiry reminders (Shop Owner)
  - Storage quota warning (Platform Admin)
- Add protected endpoint `POST /api/internal/notifications/run-reminders`.
- Document external scheduler setup (GitHub Actions cron or free HTTPS cron service) with cold-start-safe timeout (`60s`) and secret rotation.
- **Exit Criteria**: Tests proving duplicate cron fires produce zero duplicate notifications, DST/IST boundary accuracy, quiet-hours filtering, and disabled-flag gating.

### Phase 9.7.5 — Controlled Pilot Rollout & Monitoring
**Goal**: Gradual, reversible activation for a single pilot shop before broader launch.
1. Enable `ENABLE_IN_APP_NOTIFICATIONS=true` on staging/pilot → verify unread counts, inbox pagination, EN/HI/TE, and MongoDB storage impact.
2. Enable `ENABLE_PUSH_NOTIFICATIONS=true` after Play Store Data Safety update and local signed `.aab` Internal Testing QA.
3. Enable `ENABLE_SCHEDULED_REMINDERS=true` with external scheduler monitoring.
4. Rollback lever: flip any individual env flag back to `false` (instant disable, zero schema changes or data loss).

### Phase 9.7.6+ — Contact Verification & Customer Delivery Location (From Phase 9.7.1A — Future, Not Started)
- **Contact Verification**: Mobile OTP and optional customer email verification across Shop Owners, Employees, and Customers with expiry, resend cooldown, attempt limits, rate limiting, reverification on contact changes, and zero forced lockout of existing users.
  - **Recorded Security Decision**: Six-digit OTPs **must use keyed HMAC hashing** (never unkeyed hashes). OTPs and verification tokens are never logged or stored in notifications.
- **Customer Delivery Location**: Additive optional location fields on customer records with user-initiated updates and route/serviceability checks.
  - **Recorded Policy Decision**: Location change approval distance is **configurable**, with **mandatory Shop Owner approval for any serviceability change**.

---

## Dependency & Cost Posture

| Component | Cost Tier | Notes |
|---|---|---|
| MongoDB Collections & TTL Indexes | Existing Atlas cluster | Compact schema (~350–500 B/doc) with automatic 60-day TTL expiry keeps storage well within free/shared quota. |
| Firebase Cloud Messaging (FCM) | Free (no per-message fee) | Server-side Admin SDK only when `ENABLE_PUSH_NOTIFICATIONS=true`. |
| Scheduled Triggers | Free (GitHub Actions / cron-job.org) | Handles Render free-tier sleep without upgrading hosting plan. |
| Existing Web/PWA + Auth | Unchanged | No impact when flags are `false`. |

