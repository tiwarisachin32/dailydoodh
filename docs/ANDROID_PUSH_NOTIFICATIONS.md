# Android Push Notifications (Phase 9.7.4)

DailyDoodh extends its MongoDB-first notification foundation with Android push delivery using **Firebase Cloud Messaging (FCM HTTP v1)** via the Firebase Admin SDK on the Express backend and **`@capacitor/push-notifications` `8.1.4`** on Android.

## Architecture Principles

- **MongoDB remains the source of truth**: Business events still commit in MongoDB and write to `NotificationEventOutbox` -> `Notification` first. Push delivery is an asynchronous fan-out channel (`channel: 'FCM_PUSH'`) triggered **after** an in-app notification is inserted.
- **Zero Firebase Auth, Firestore, or Analytics**: Firebase is used strictly for FCM HTTP v1 push transport. Existing JWT cookie authentication and optional native bearer authentication remain unchanged.
- **Non-blocking delivery**: Push failures never roll back or delay committed delivery, billing, payment, or request operations.
- **Strict rollout gates**: Push is inactive unless **all three** are true:
  1. `ENABLE_IN_APP_NOTIFICATIONS=true`
  2. `ENABLE_PUSH_NOTIFICATIONS=true`
  3. Valid server-side FCM credentials are configured.
  When any condition is false, no devices register, no push jobs are queued into `NotificationEventOutbox`, and no FCM requests are sent.

## Role Scope

- Supported Android push roles: `SHOP_OWNER`, `DELIVERY_EMPLOYEE`, `CUSTOMER`.
- `SUPER_ADMIN` remains **web-only**. No device registration endpoints are mounted on `/api/admin`, and `registerOrRotateDeviceToken` rejects `SUPER_ADMIN` with `403 PLATFORM_ADMIN_WEB_ONLY`.

## Device Registration & Security

- Model: `NotificationDeviceToken` (`server/src/models/NotificationDeviceToken.ts`).
- **Token protection**: Raw FCM registration tokens are encrypted at rest with AES-256-GCM (`tokenEncrypted`, `select: false`) using `FCM_TOKEN_ENCRYPTION_KEY` (or a domain-separated key derived from `JWT_SECRET` if unset). A deterministic SHA-256 `tokenHash` powers unique indexing, deduplication, and safe internal references. Raw tokens are never returned by APIs or written to logs.
- **Limits & rotation**: Maximum **5 active devices per recipient** (`DEVICE_LIMIT_EVICTED` removes the oldest `lastActiveAt`). Rotating a token on the same `installationId` marks the older token `REVOKED` (`TOKEN_ROTATED`).
- **Shared-device isolation**: Upserting by globally unique `tokenHash` atomically reassigns device ownership to the newly authenticated user/customer so the previous account stops receiving alerts on that phone.
- **Revocation triggers**: Logout (cookie and native bearer), native session/family revocation, password change/reset, employee deactivation, customer deactivation, customer portal suspension, portal-enabled mobile number change, shop suspension/deactivation, and user-initiated removal in preferences.

## API Endpoints

Mounted on `/api/shop`, `/api/employee`, and `/api/customer` (strictly authenticated and tenant-scoped):

- `GET /notifications/devices` — lists active devices (safe metadata only: fingerprint, label, locale, timestamps).
- `POST /notifications/devices` — registers or rotates the current Android device token.
- `DELETE /notifications/devices/:deviceId` — revokes a device by `_id`, `tokenHash`, or `installationId`.

Internal recovery endpoint:

- `POST /api/internal/notifications/dispatch` — requires header `x-cron-secret` matching `NOTIFICATION_CRON_SECRET` (`>= 24` chars, constant-time comparison). Recovers due `IN_APP` and `FCM_PUSH` outbox jobs in bounded batches.

## Android Channels & Experience

Four channels are created on Android after notification permission is granted:

| Channel ID | Name | Importance | Categories |
| --- | --- | --- | --- |
| `milk_delivery` | Milk Delivery | High (4) | `DELIVERY`, `SCHEDULE` |
| `billing_payments` | Billing & Payments | High (4) | `BILLING`, `PAYMENT`, `SUBSCRIPTION` |
| `requests_updates` | Requests & Updates | Default (3) | `REQUEST`, `ACCOUNT`, `SYSTEM` |
| `security_alerts` | Security & Important Alerts | Max (5) | `SECURITY`, or `CRITICAL` priority |

- Android 13+ `POST_NOTIFICATIONS` permission is requested **contextually** from notification preferences — never aggressively on cold start.
- Permission denial is handled gracefully with instructions to enable notifications in Android App Info.
- Foreground pushes show a compact dismissible banner and refresh the unread notification count query.
- Tapping a notification validates the `deepLink` against the authenticated user's role prefix (`isSafeRoleDeepLink`) and queues cold-start taps until authentication finishes and `mustChangePassword` is false.
- **No new bottom navigation tab** is added.

## Delivery Semantics & Limitations

- **At-least-once delivery**: FCM HTTP v1 and network timeouts cannot guarantee strict exactly-once delivery. DailyDoodh minimizes duplicates via deterministic outbox `eventId` (`push:<notificationId>`), atomic processing leases, `sentTokenHashes` per-device deduplication, and Android `collapseKey` / notification `tag`. A crash occurring *after* FCM accepts a message and *before* MongoDB records `sentTokenHashes` can still cause a duplicate push on retry.
- **Payload privacy**: Push titles (<= 80 chars) and bodies (<= 180 chars) are compact and localized in EN/HI/TE. Exact addresses, GPS coordinates, OTPs, passwords, tokens, UPI/bank details, and large invoice breakdowns are stripped by defense-in-depth sanitization.
- **Quiet hours**: Non-security pushes occurring during a recipient's configured IST quiet window are deferred (`nextAttemptAt` shifted to window end) without consuming retry budget. `SECURITY` and `CRITICAL` alerts always bypass quiet hours and category/push mutes.
- **Render free-tier sleep limitation**: On Render free instances, the backend sleeps after inactivity. Immediate pushes dispatch inline while the server is awake; any jobs delayed during restarts or sleep are recovered at server startup or when an external scheduler calls `POST /api/internal/notifications/dispatch`.
