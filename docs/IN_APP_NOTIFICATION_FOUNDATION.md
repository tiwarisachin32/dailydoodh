# DailyDoodh — In-App Notification Foundation (Phase 9.7.2)

- **Status**: Foundation implemented behind disabled-by-default rollout flags.
- **Scope**: MongoDB-first in-app notification inbox, preferences, APIs, localization (`en-IN`, `hi-IN`, `te-IN`), and shared responsive UI for all four roles (`SUPER_ADMIN`, `SHOP_OWNER`, `DELIVERY_EMPLOYEE`, `CUSTOMER`).
- **Out of Scope (Deferred)**: Business event emitters, Firebase/FCM push notifications, Android `POST_NOTIFICATIONS` permission, scheduled reminders, SMS/email delivery, contact verification, and delivery location management.

---

## 1. Rollout Flags (All `false` by Default)

| Environment Variable | Default | Active in Phase 9.7.2? | Purpose |
|---|---|---|---|
| `ENABLE_IN_APP_NOTIFICATIONS` | `false` | **Yes** | Gates all notification APIs (`403 NOTIFICATIONS_DISABLED` when off), `/api/health` + `/api/auth/me` flag (`inAppNotificationsEnabled`), bell/inbox UI, and preference cards. |
| `ENABLE_PUSH_NOTIFICATIONS` | `false` | No (placeholder) | Reserved for future Android FCM integration. Activates no runtime behavior. |
| `ENABLE_SCHEDULED_REMINDERS` | `false` | No (placeholder) | Reserved for future IST scheduled reminders. Activates no runtime behavior. |

When `ENABLE_IN_APP_NOTIFICATIONS=false`:
- Notification endpoints return `403` (`NOTIFICATIONS_DISABLED`).
- Internal `createNotification()` refuses writes.
- Frontend hides the bell button, inbox drawer, and preferences cards completely across all four portals.
- No polling requests are issued.

---

## 2. Database Models & Storage Efficiency

### 2.1 `Notification` (`server/src/models/Notification.ts`)
Compact documents (~350–500 bytes typical) with automatic TTL expiry:
- **Recipient & Tenant Identity**: `shopId` (`null` strictly for `SUPER_ADMIN`, required `ObjectId` for `SHOP_OWNER`, `DELIVERY_EMPLOYEE`, `CUSTOMER`), `recipientType` (`USER` | `CUSTOMER`), `recipientId`, `recipientRole`.
- **Content**: `eventType` (uppercase identifier), `category` (`DELIVERY`, `BILLING`, `PAYMENT`, `REQUEST`, `SCHEDULE`, `ACCOUNT`, `SECURITY`, `SUBSCRIPTION`, `SYSTEM`), `titleKey`, `bodyKey`, sanitized bounded `params` (≤ 16 keys, ≤ 120 chars/string, ≤ 1 KB serialized UTF-8).
- **Metadata**: `priority` (`LOW`, `NORMAL`, `HIGH`, `CRITICAL`), validated relative `deepLink`, recipient-scoped `dedupeKey`, `readAt`, `createdAt`, `expiresAt` (default **60 days**, clamped `1–90 days`).

**Indexes**:
1. `uniq_recipient_dedupe`: `{ recipientType: 1, recipientId: 1, dedupeKey: 1 }` (`unique: true`) — idempotent duplicate prevention.
2. `idx_recipient_inbox_cursor`: `{ shopId: 1, recipientType: 1, recipientId: 1, createdAt: -1, _id: -1 }` — cursor pagination.
3. `idx_recipient_unread_partial`: `{ shopId: 1, recipientType: 1, recipientId: 1, readAt: 1 }` with `partialFilterExpression: { readAt: null }` — fast unread badge counts with minimal index size.
4. `ttl_notification_expiry`: `{ expiresAt: 1 }` with `expireAfterSeconds: 0` — automatic Atlas storage cleanup.

### 2.2 `NotificationPreference` (`server/src/models/NotificationPreference.ts`)
Sparse storage — documents are **only** created when a user explicitly saves preferences; reads otherwise return in-memory defaults without writing to MongoDB.
- Fields: `subjectType`, `subjectId`, `shopId`, `inAppEnabled` (default `true`), `categories` (per-category boolean overrides; `SECURITY` remains always on), `language` (`en-IN`/`hi-IN`/`te-IN`), `quietHours` (`{ enabled, startHhMm, endHhMm }` in 24-hour IST, stored for future push/scheduled phases), `updatedAt`.
- Index: `uniq_preference_subject` `{ subjectType: 1, subjectId: 1 }` (`unique: true`).

---

## 3. Security & Isolation Controls

- **No Public Creation API**: Only internal server code can call `createNotification()` in `server/src/services/notificationService.ts`. No `POST /notifications` creation route exists anywhere.
- **Zero Client-Supplied Identity**: Controllers derive `recipientType`, `recipientId`, `recipientRole`, and `shopId` strictly from `req.auth`. Zod schemas use `.strict()`, rejecting unexpected keys (`recipientId`, `shopId`, `role`, etc.).
- **Cross-Recipient / Cross-Tenant Protection**: Queries always scope by `{ shopId, recipientType, recipientId, expiresAt: { $gt: now } }`. Attempting to mark another user's or tenant's notification read returns `404 NOTIFICATION_NOT_FOUND` without leaking existence.
- **Safe Deep-Link Allowlist**: Both server and client reject external schemes (`http:`, `https:`, `javascript:`, `data:`, `upi:`, `mailto:`, `tel:`), protocol-relative URLs (`//`), path traversal (`..`), backslashes, whitespace, fragments, and cross-role route prefixes (`/admin`, `/shop`, `/employee`, `/customer`).
- **Sensitive Parameter Blocker**: `sanitizeNotificationParams()` rejects keys such as `otp`, `password`, `token`, `secret`, `jwt`, `pin`, `upi`, `lat`, `latitude`, `lng`, `longitude`, `coordinates`, `address`, `email`, `mobile`, and `phone`.
- **Expired Subscription Access**: Shop and Employee notification routes intentionally omit `requireWritableSubscription` so expired tenants retain authorized read/manage access to existing notifications.
- **Session Cache Isolation**: React Query keys include `[userId, role, shopId ?? 'platform']`, and `AuthContext` clears the query cache on login, logout, and unauthorized responses.

---

## 4. Authenticated Role-Scoped API Surface

Mounted under each role router (`/api/admin`, `/api/shop`, `/api/employee`, `/api/customer`) with `requireDatabase`, `authenticate`, `requirePasswordChanged`, `requireRoles(...)`, and `requireTenantScope` (for non-admin roles):

- `GET /notifications?unreadOnly=&category=&limit=&cursor=`
- `GET /notifications/unread-count`
- `PATCH /notifications/:id/read`
- `POST /notifications/read-all` (optional `{ category }`)
- `GET /notifications/preferences`
- `PATCH /notifications/preferences`

---

## 5. Frontend Integration & Polling Discipline

- **Client API**: `src/services/notificationsApi.ts`
- **Hooks**: `src/hooks/useNotifications.ts` — unread count polls at most every `60s`, paused automatically when offline (`useOnlineStatus`), when the tab is backgrounded (`visibilitychange` / `refetchIntervalInBackground: false`), or when the feature flag is off.
- **Shared Bell & Inbox Drawer**: `src/components/notifications/NotificationCenter.tsx` — integrated into both `AppShell.tsx` (desktop & mobile headers) and `CustomerShell.tsx` (header only; preserves simplified navigation and 5-tab mobile bottom nav).
- **Preferences Card**: `src/components/notifications/NotificationPreferencesCard.tsx` — integrated into `PlatformSettingsPage.tsx`, `ShopSettingsPage.tsx`, `EmployeeProfilePage.tsx`, and `CustomerProfilePage.tsx`.
- **Localization**: `src/i18n/locales/{en-IN,hi-IN,te-IN}/notifications.ts` with 100% key and `{{var}}` parity.
- **Safe Rendering**: Uses standard React text interpolation with zero raw HTML injection.

---

## 6. Storage Implications (MongoDB Atlas Free/Shared Tier)

- Average `Notification` document + index overhead is roughly **~0.5–0.8 KB** depending on params.
- At **1,000 notifications/day** with **60-day TTL**, steady-state collection size is ~**60,000 docs (~30–48 MB)**.
- At **200 notifications/day** (small pilot), steady-state is ~**12,000 docs (~6–10 MB)**.
- Sparse `NotificationPreference` adds zero documents for users using defaults.
- Partial unread index only indexes unread docs (`readAt: null`), keeping index memory minimal.
- Monitor total usage via existing Super Admin storage analytics before enabling high-volume business events in future phases.

---

## 7. Recorded Future Architecture Decisions (Phase 9.7.1A)

1. **Six-digit OTPs** must use **keyed HMAC hashing** (never plain or unkeyed hashes) when contact verification is implemented.
2. **Delivery location change approval distance** must be **configurable**, with **mandatory approval for any serviceability change**.
