# Phase 9.7.4 Push Notification Acceptance Checklist

## Automated Verification Scope

Automated tests (`server/tests/phase974AndroidPushNotifications.test.ts`) mock Firebase Admin SDK and Capacitor PushNotifications and perform **zero real push sends**.

- [x] Rollout flags default to `false` (`ENABLE_IN_APP_NOTIFICATIONS`, `ENABLE_PUSH_NOTIFICATIONS`, `ENABLE_SCHEDULED_REMINDERS`, `ENABLE_NATIVE_MOBILE_AUTH`) and `VITE_ANDROID_AUTH_MODE=cookie`.
- [x] Push remains completely inactive unless both in-app + push flags are `true` AND FCM credentials are configured.
- [x] Zero push outbox jobs accumulate when disabled or unconfigured.
- [x] Root `.gitignore` and `android/.gitignore` exclude `google-services.json` and service account credential JSON files.
- [x] FCM tokens encrypted at rest (AES-256-GCM) with unique SHA-256 hash; never returned or logged.
- [x] `SUPER_ADMIN` rejected from push device registration and `/api/admin` has no device endpoints.
- [x] Device rotation, atomic shared-device reassignment, and max-5 active devices cap enforced.
- [x] Revocation hooked into cookie logout, native logout, native session/family revoke, password change/reset, employee deactivation, customer deactivation, portal suspension, mobile change, and shop suspension/deactivation.
- [x] Recipient and shop eligibility revalidated before dispatch; `SECURITY`/`CRITICAL` always bypass mute & quiet hours.
- [x] IST overnight quiet hours defer dispatch cleanly without burning retry budget.
- [x] Per-device dedupe via `sentTokenHashes`, bounded retries with exponential backoff, permanent failure handling, and automatic cleanup of `UNREGISTERED` / `INVALID_ARGUMENT` / `SENDER_ID_MISMATCH` tokens.
- [x] Compact localized EN/HI/TE payloads with 100% key and placeholder parity and sensitive-field stripping.
- [x] Safe deep-link validation for foreground taps and cold-start queue (blocked during `mustChangePassword` and cross-role switches).
- [x] Web/PWA remains a no-op for native push registration and Android permission prompts.
- [x] No new bottom navigation tab added.

## Manual Physical-Device Testing Checklist (Pre-Rollout)

Perform on a real Android 13+ device (and optionally Android 11/12) with test accounts **only after** manually adding `google-services.json` and server FCM credentials:

1. **Permission flow**: Open Notification Preferences on Android -> tap **Enable notifications** -> verify Android 13+ `POST_NOTIFICATIONS` dialog appears and all 4 channels appear in Android App Info -> Notifications.
2. **Permission denial**: Deny permission -> verify clear guidance appears with no repeated popup spam and in-app notifications continue working.
3. **Foreground delivery**: Keep app open -> trigger a delivery update -> verify compact foreground banner appears and unread count badge refreshes without page reload.
4. **Background & killed-app delivery**: Background or force-close app -> trigger an invoice or delivery update -> verify system notification appears on the right channel (`milk_delivery` / `billing_payments`) -> tap notification -> verify app opens and navigates to the authorized route only after auth check.
5. **Cold-start deep link while logged out**: Log out -> trigger/open a stale deep link -> verify user lands on `/login` first and cannot access protected routes without logging in.
6. **Shared device switch**: Log in as Customer A (register device) -> log out -> log in as Customer B on the same phone -> trigger update for Customer A -> verify Customer B's phone does **not** receive Customer A's alert.
7. **Account revocation**: Suspend customer / deactivate employee / reset password -> confirm device token is revoked and no further pushes arrive.
8. **Localization**: Switch language to Hindi (`hi-IN`) and Telugu (`te-IN`), re-sync device, and verify push title/body arrive in the chosen language.
9. **Quiet hours**: Enable quiet hours covering current IST time -> verify non-security alert defers until window end while a password-change security alert arrives immediately.
10. **Web/PWA regression**: Verify web login, bell inbox, and preferences work with zero Android permission prompts or errors.

## Known Limitations

- **At-least-once delivery**: Network crashes between FCM acceptance and MongoDB `sentTokenHashes` update can still cause an occasional duplicate push.
- **Render free-tier sleep**: Backend spin-down delays retries/recovery until startup or an external cron hits `POST /api/internal/notifications/dispatch`.
- **Android compilation**: Native Gradle/APK compilation must still be executed locally in Android Studio on Windows with `android/app/google-services.json` and release signing keystore.
