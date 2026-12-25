# DailyDoodh — Phase 9.7.4.1: Firebase Configuration & Physical Device Testing Checklist

- **Phase**: 9.7.4.1 (Preparation & Verification Only — **no** production changes, flag flips, deploys, or real push sends performed)
- **Baseline**: Phase 9.7.4 accepted (`468` passing tests, `0` failures, Capacitor `8.7.1`, `@capacitor/push-notifications@8.1.4`, `firebase-admin@14.7.0`, TypeScript `5.9.3`)
- **Android Package ID**: `in.kachnarsoft.dailydoodh` (locked)
- **Scope Guard**: Stop before Phase 9.7.5. Never commit `google-services.json`, service account JSON files, keystores, `key.properties`, or `.env*` secrets to Git.

---

## 1. Inspected Source Baseline

Reviewed directly from the repository:

- `server/src/config/env.ts` — Environment parsing, boolean flags, `TRUST_PROXY`, `CORS_ORIGINS`, and server-only `FCM_*` / `NOTIFICATION_CRON_SECRET` variables.
- `server/src/services/fcmClientService.ts` — Lazy `firebase-admin` FCM HTTP v1 client (`dailydoodh-fcm-push`), `Option A` vs `Option B` credential parsing, `isFcmConfigured()`, `isPushDeliveryActive()`, error classification, and send path.
- `server/src/services/notificationPushService.ts` — Durable `NotificationEventOutbox` (`channel: 'FCM_PUSH'`) enqueue, atomic leases (`60s`), `sentTokenHashes` per-device dedupe, IST quiet hours deferral, retry backoff, recipient/shop eligibility revalidation, EN/HI/TE rendering, sensitive-data sanitization, and `recoverPendingPushNotificationEvents()`.
- `server/src/services/notificationDeviceService.ts` — AES-256-GCM token encryption (`FCM_TOKEN_ENCRYPTION_KEY` or domain-separated `JWT_SECRET` fallback), SHA-256 `tokenHash`, max 5 active devices, atomic shared-device reassignment, rotation, and revocation helpers.
- `server/src/controllers/authController.ts` & `src/features/auth/AuthContext.tsx` — Cookie-mode and native-bearer logout/password-change revocation behavior.
- `server/src/routes/internalRoutes.ts` & `server.ts` — Startup recovery and `POST /api/internal/notifications/dispatch` (`x-cron-secret`).
- `server/src/middleware/csrf.ts` & `server/src/app.ts` — Origin/CORS checks and CSRF rules for Android WebView cookie mode and external cron calls.
- `android/build.gradle`, `android/app/build.gradle`, `android/app/capacitor.build.gradle`, `android/app/src/main/AndroidManifest.xml`, `android/.gitignore`, `capacitor.config.ts`, `render.yaml`, and `docs/FIREBASE_CONFIGURATION.md`.

---

## 2. Exact FCM Environment Variables (Server-Side Only)

> **Never** prefix any variable below with `VITE_`. **Never** paste credentials into chat, Git, `capacitor.config.ts`, or Android resources.

### 2.1 Feature Flags (Keep `false` Until Staging Verification)

| Variable | Expected Format | Status | Where to Obtain / Notes |
| --- | --- | --- | --- |
| `ENABLE_IN_APP_NOTIFICATIONS` | `true` or `false` (strict string match via `parseBooleanFlag`) | **Required to activate** (default `false`) | Set in Render Dashboard → Environment. Must be `true` for push to work. |
| `ENABLE_PUSH_NOTIFICATIONS` | `true` or `false` | **Required to activate** (default `false`) | Set in Render Dashboard → Environment. Push stays completely inactive unless **both** in-app + push flags are `true` **and** `isFcmConfigured()` is `true`. |
| `ENABLE_SCHEDULED_REMINDERS` | `true` or `false` | Keep `false` | Out of scope for Phase 9.7.4.1 (do not enable). |
| `ENABLE_NATIVE_MOBILE_AUTH` | `true` or `false` | Keep `false` (for cookie mode) | Leave `false` while testing `VITE_ANDROID_AUTH_MODE=cookie`. |

### 2.2 Firebase Admin SDK Credentials (Choose Option A **or** Option B)

In `server/src/services/fcmClientService.ts`, **Option A takes precedence over Option B** if `FCM_SERVICE_ACCOUNT_JSON` is non-empty. Configure **one** option only.

| Variable | Expected Value Format | Status | Where to Obtain |
| --- | --- | --- | --- |
| `FCM_SERVICE_ACCOUNT_JSON` | Single-line minified JSON object containing `project_id`, `client_email`, and `private_key` (must contain `BEGIN PRIVATE KEY`; escaped `\n` inside `private_key` is handled automatically) | **Option A** (Recommended; leave blank if using Option B) | Firebase Console → **Project Settings** → **Service accounts** → **Firebase Admin SDK** → **Generate new private key** (minify downloaded JSON to one line locally before pasting into Render). |
| `FCM_PROJECT_ID` | Firebase project ID string (e.g., `dailydoodh-prod-xxxxx`) | **Option B** (Required if Option A is blank) | `project_id` field in the downloaded service account JSON (also visible in Firebase Console → **Project Settings** → **General**). |
| `FCM_CLIENT_EMAIL` | Service account email (`firebase-adminsdk-xxxxx@<project-id>.iam.gserviceaccount.com`) | **Option B** (Required if Option A is blank) | `client_email` field in the downloaded service account JSON. |
| `FCM_PRIVATE_KEY` | PEM private key starting with `-----BEGIN PRIVATE KEY-----` and ending with `-----END PRIVATE KEY-----` (escaped `\n` is converted to real newlines in `server/src/config/env.ts`) | **Option B** (Required if Option A is blank) | `private_key` field in the downloaded service account JSON. Copy exact value without outer JSON quotes. |

### 2.3 Security & Recovery Secrets

| Variable | Expected Value Format | Status | Where to Obtain / Notes |
| --- | --- | --- | --- |
| `FCM_TOKEN_ENCRYPTION_KEY` | High-entropy random string, **>= 32 characters** (64 hex chars recommended) | **Strongly Recommended** (falls back to SHA-256 derived from `JWT_SECRET` if unset or `< 32` chars) | Generate locally via PowerShell (below). Store safely outside Git. **Do not rotate casually** — rotating this key (or rotating `JWT_SECRET` when this is unset) invalidates decryption of stored FCM tokens (`TOKEN_DECRYPT_FAILED`) until devices re-register. |
| `NOTIFICATION_CRON_SECRET` | High-entropy random string, **>= 24 characters** (64 hex chars recommended) | **Optional** (required to enable `POST /api/internal/notifications/dispatch`) | Generate locally via PowerShell (below). If unset or `< 24` chars, the endpoint returns `403 INTERNAL_DISPATCH_DISABLED`. |

### 2.4 Existing Staging Variables That Affect Android Cookie Mode

| Variable | Expected Format | Status | Notes |
| --- | --- | --- | --- |
| `APP_URL` | Exact HTTPS origin of backend (no trailing slash) | **Required** | `https://dailydoodh-staging.onrender.com` |
| `CORS_ORIGINS` | Comma-separated exact HTTPS origins | **Required** | For Android WebView **cookie mode** (`androidScheme: 'https'`), include **`https://localhost`** alongside the web origin: `https://dailydoodh-staging.onrender.com,https://localhost` |
| `TRUST_PROXY` | Integer hop count `1` | **Required** | Already `1` in `render.yaml` (`true` or `*` throws at startup). |
| `JWT_SECRET` | Random string >= 32 chars | **Required** | Preserve existing value — do not regenerate. |
| `MONGODB_URI` / `MONGODB_DB_NAME` | Existing MongoDB Atlas SRV URI / DB name | **Required** | Preserve existing values (`dailydoodh` or isolated staging DB). |

### 2.5 Safe PowerShell Commands (Windows)

Run locally in PowerShell — do **not** paste the generated outputs into Git or chat.

**Generate `FCM_TOKEN_ENCRYPTION_KEY` (32 random bytes = 64 hex characters):**
```powershell
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
($bytes | ForEach-Object { $_.ToString("x2") }) -join ""
```

**Generate `NOTIFICATION_CRON_SECRET` (32 random bytes = 64 hex characters):**
```powershell
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
($bytes | ForEach-Object { $_.ToString("x2") }) -join ""
```

**Minify service account JSON to one line (copy directly to clipboard without printing to terminal history):**
```powershell
(Get-Content -Raw -Path "C:\path\outside\repo\firebase-service-account.json" | ConvertFrom-Json | ConvertTo-Json -Compress) | Set-Clipboard
```

> Delete or move the downloaded service account JSON file to an encrypted password manager / secure offline folder after copying it into Render. Never place it inside the project folder.

---

## 3. Exact Render Configuration Steps (`dailydoodh` / `dailydoodh-staging`)

> **Important Service Name Check**: `render.yaml` defines `name: dailydoodh` with hosted URL `https://dailydoodh-staging.onrender.com` (`singapore` region, `free` plan, `autoDeployTrigger: off`). In Render Dashboard, open the **existing** service serving `https://dailydoodh-staging.onrender.com` — **do not** create a duplicate service.

1. Open **Render Dashboard** → select the existing staging web service (`dailydoodh` / `dailydoodh-staging`).
2. Confirm **Settings → Auto-Deploy** remains **Off** (`autoDeployTrigger: off`).
3. Confirm **Settings → Build Command** is `bun install --frozen-lockfile && npm run build`, **Start Command** is `npm start`, and **Health Check Path** is `/api/ready`.
4. Go to **Environment** and add **only** the new variables (keep existing `MONGODB_URI`, `MONGODB_DB_NAME`, `JWT_SECRET`, `COOKIE_NAME`, `BCRYPT_SALT_ROUNDS`, `TRUST_PROXY`, etc. untouched):
   - **Option A** *(recommended)*: `FCM_SERVICE_ACCOUNT_JSON` (paste minified JSON from clipboard).
     *(Or **Option B**: `FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY`.)*
   - `FCM_TOKEN_ENCRYPTION_KEY` (64-char hex from PowerShell).
   - `NOTIFICATION_CRON_SECRET` (64-char hex from PowerShell).
   - `ENABLE_IN_APP_NOTIFICATIONS=false` *(keep `false` until step 8)*
   - `ENABLE_PUSH_NOTIFICATIONS=false` *(keep `false` until step 8)*
   - `ENABLE_SCHEDULED_REMINDERS=false`
   - `ENABLE_NATIVE_MOBILE_AUTH=false`
5. Verify `CORS_ORIGINS` for Android cookie-mode testing:
   - Check that `CORS_ORIGINS` contains `https://dailydoodh-staging.onrender.com,https://localhost` (no trailing slashes, no spaces, no `*`).
   - Verify `APP_URL` equals `https://dailydoodh-staging.onrender.com`.
6. Click **Save Changes** (note: in Render, saving env vars may trigger a restart depending on your dashboard toggle — use **Save, rebuild, and deploy** only when you are ready to deploy the Phase 9.7.4 commit).
7. **Post-deploy credential check (still flags `false`)**:
   - Call `GET https://dailydoodh-staging.onrender.com/api/ready` → expect HTTP `200`.
   - Call `GET https://dailydoodh-staging.onrender.com/api/health` → verify:
     - `data.features.inAppNotificationsEnabled === false`
     - `data.features.pushNotificationsEnabled === false`
     - `data.features.pushConfigured === true` *(boolean only; confirms credentials parsed cleanly with zero secret exposure)*
8. **Only after** the pilot APK with `google-services.json` is built and you are ready to run the controlled test in Section 10:
   - Flip `ENABLE_IN_APP_NOTIFICATIONS=true` and `ENABLE_PUSH_NOTIFICATIONS=true` on staging only.
   - Verify `GET /api/health` reports `pushNotificationsEnabled: true` and `pushConfigured: true`.
   - *Rollback*: Set `ENABLE_PUSH_NOTIFICATIONS=false` to immediately stop all new push queueing and sending without affecting in-app notifications or core operations.
9. **Optional external scheduler for retry/quiet-hours wakeup (recommended on Render Free plan)**:
   - Configure a cron job (e.g., cron-job.org / GitHub Actions / UptimeRobot-style webhook) every **5 minutes** calling:
     - **Method**: `POST`
     - **URL**: `https://dailydoodh-staging.onrender.com/api/internal/notifications/dispatch`
     - **Headers**: `Content-Type: application/json` and `x-cron-secret: <NOTIFICATION_CRON_SECRET>` *(do **not** send `Origin` or `Cookie` headers so CSRF checks pass cleanly)*
     - **Body**: `{"limit": 25}`
   - Expect HTTP `200` with `{ success: true, data: { inApp: {...}, push: {...} } }`.

---

## 4. Android `google-services.json` & Gradle Verification

Static inspection results:

| Check | Repository State | Status |
| --- | --- | --- |
| Root Gradle plugin classpath | `android/build.gradle` line 11 declares `classpath 'com.google.gms:google-services:4.4.4'` | **VERIFIED** |
| App Gradle safe plugin application | `android/app/build.gradle` lines 47–54 checks `file('google-services.json')` inside `try/catch` and applies `com.google.gms.google-services` only when present and non-empty | **VERIFIED** |
| Capacitor plugin synced | `android/app/capacitor.build.gradle` includes `implementation project(':capacitor-push-notifications')` (10 plugins total) | **VERIFIED** |
| Runtime permission | `android/app/src/main/AndroidManifest.xml` line 42 declares `<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />` | **VERIFIED** |
| Manifest security flags | `android:allowBackup="false"`, `android:usesCleartextTraffic="false"`, `launchMode="singleTask"` | **VERIFIED** |
| WebView / Capacitor config | `capacitor.config.ts`: `androidScheme: 'https'`, `cleartext: false`, `allowMixedContent: false`, `webContentsDebuggingEnabled: false`, `PushNotifications: { presentationOptions: ['badge', 'sound', 'alert'] }` | **VERIFIED** |
| SDK & JDK versions | `minSdkVersion 24`, `compileSdkVersion 36`, `targetSdkVersion 36`, `JavaVersion.VERSION_21`, Gradle `8.14.3`, AGP `8.13.0` | **VERIFIED (Static)** |
| Git secret exclusions | Both `/.gitignore` and `/android/.gitignore` exclude `google-services.json`, `**/google-services.json`, `*firebase-adminsdk*.json`, `*service-account*.json`, `firebase-service-account.json`, `*.jks`, `*.keystore`, `key.properties` | **VERIFIED** |
| `google-services.json` presence | **Not present in repo** (intentional) | **MANUAL STEP** |

### Local Placement Verification

1. In Firebase Console → **Project Settings** → **General** → **Your apps**, verify the Android app package name is exactly **`in.kachnarsoft.dailydoodh`**.
2. Download `google-services.json` and place it at:
   ```text
   android\app\google-services.json
   ```
3. Verify it is ignored by Git (must print `android/app/google-services.json`):
   ```powershell
   git check-ignore -v android/app/google-services.json
   ```
4. During Gradle sync in Android Studio, verify the `google-services.json not found` info message **no longer appears** and the task `:app:processReleaseGoogleServices` (or `processDebugGoogleServices`) succeeds.

> **Important Note on `google-services.json`**: Firebase console does not require SHA-1/SHA-256 fingerprints purely for FCM HTTP v1 push notifications (only for Firebase Auth/Dynamic Links/Google Sign-In, which DailyDoodh does **not** use). Double-check `client[0].client_info.android_client_info.package_name === "in.kachnarsoft.dailydoodh"` inside the downloaded file.

---

## 5. Security & Privacy Review

### 5.1 Shared-Device Token Reassignment
- `NotificationDeviceToken` enforces a **globally unique index** on `tokenHash` (`uniq_device_token_hash`, SHA-256 of the raw FCM token).
- When User B logs in on a shared phone previously registered to User A and calls `POST /notifications/devices`, `findOneAndUpdate({ tokenHash }, ...)` **atomically overwrites** `shopId`, `subjectType`, `subjectId`, `role`, `installationId`, `nativeSessionId`, `language`, `status: 'ACTIVE'`, and clears `revokedReason`/`revokedAt`.
- User A immediately stops receiving pushes on that physical device.
- **Note**: Maximum 5 active devices per recipient; registering a 6th evicts the oldest `lastActiveAt` device (`DEVICE_LIMIT_EVICTED`).

### 5.2 Cookie-Mode Authentication Behavior (`VITE_ANDROID_AUTH_MODE=cookie`)
- Capacitor Android serves from `https://localhost` (`androidScheme: 'https'`) and sends authenticated API calls to `https://dailydoodh-staging.onrender.com` with `credentials: 'include'`.
- `buildSessionCookieOptions()` sets `HttpOnly; Secure; SameSite=None; Partitioned` on HTTPS requests.
- `CORS_ORIGINS` on Render **must** include `https://localhost` so preflight requests, cookies, and CSRF origin checks (`server/src/middleware/csrf.ts`) succeed.
- **Known risk to validate on target phones**: Older or restricted Android System WebView versions occasionally block third-party partitioned cookies between `https://localhost` and `https://<render-host>`. If `SESSION_COOKIE_BLOCKED` appears on a physical test phone, test updating Android System WebView — and note `ENABLE_NATIVE_MOBILE_AUTH` stays `false` in this phase.
- `handleRegisterNotificationDevice()` records `nativeSessionId: null` in cookie mode (expected; revocation happens via subject-wide / installation-ID revocation below).

### 5.3 Logout & Account Revocation Behavior
- **Client pre-logout (`src/features/auth/AuthContext.tsx`)**: Calls `revokeCurrentDeviceBeforeLogout(user?.role, pushNotificationsEnabled)` (1.5s timeout so offline logout never hangs), which calls `DELETE /notifications/devices/:installationId` and then `PushNotifications.unregister()`. Also clears any queued cold-start deep link (`clearPendingPushDeepLink()`).
- **Server cookie logout (`server/src/controllers/authController.ts`)**: Clears cookie, increments `tokenVersion` / `portalTokenVersion` (**invalidating all active cookie sessions** for that account), and revokes **ALL** active `NotificationDeviceToken` records for that user/customer (`USER_LOGOUT`).
  - *Behavioral caveat*: In cookie mode, logging out on Phone A also stops push notifications on Phone B for the same account until Phone B logs in again. (Fail-closed security posture.)
- **Offline logout caveat**: If Phone A is completely offline when tapping Logout, the 1.5s `DELETE` request times out; local `PushNotifications.unregister()` is still called, and the server token remains active only until that user's next login/password-change/revocation or FCM returns `UNREGISTERED`.
- **Other revocation hooks verified**: Password change/reset, employee deactivation, customer deactivation, customer portal suspension, portal-enabled mobile number change, shop suspension/deactivation, and native session/family revocation.

### 5.4 Notification Payload Privacy
- **Displayed notification (`notification.title`, `notification.body`)**: Rendered server-side in recipient/device locale (`en-IN`, `hi-IN`, `te-IN`), truncated to compact limits (`NOTIFICATION_PUSH_TITLE_MAX_LENGTH` / `NOTIFICATION_PUSH_BODY_MAX_LENGTH`).
- **Defense-in-depth sanitizer (`notificationPushService.ts`)**: Any template param whose key contains `otp`, `password`, `secret`, `token`, `credential`, `jwt`, `bearer`, `cookie`, `pin`, `cvv`, `upi`, `bank`, `ifsc`, `address`, `street`, `landmark`, `flat`, `latitude`, `longitude`, `coord`, `mobile`, `phone`, `email`, `balance`, or `breakdown` is stripped (`''`) before rendering.
- **FCM `data` map (lines 720–728)**: Contains **only** `notificationId`, `eventType`, `category`, `priority`, `channelId`, `deepLink`, and `role`. Zero PII, monetary breakdowns, phone numbers, addresses, GPS coordinates, or tokens.
- **Token hygiene**: Raw FCM tokens are AES-256-GCM encrypted (`tokenEncrypted`, `select: false`), never returned by any HTTP API (only 8-char `tokenFingerprint`), and never logged.

---

## 6. Durable Outbox Dispatch During Render Cold Starts & Restarts

Reviewed from `server.ts`, `server/src/services/notificationPushService.ts`, and `server/src/routes/internalRoutes.ts`:

| Scenario | Actual Behavior | Operational Implication / Caveat |
| --- | --- | --- |
| **Normal request while awake** | In-app notification inserts trigger fire-and-forget `triggerPushDispatchForCreatedNotifications()` → inserts `FCM_PUSH` row into `NotificationEventOutbox` → dispatches inline. | Push never blocks or rolls back committed delivery/billing/payment DB transactions. |
| **Render Free-tier cold start / boot** | `server.ts` waits up to 4s for DB/foundation init, binds port, then runs `recoverPendingPushNotificationEvents({ limit: 25 })` asynchronously once connected (if `isPushDeliveryActive()`). | Only the oldest **25** due jobs recover per startup. Extra queued jobs wait for another boot or `POST /api/internal/notifications/dispatch`. |
| **Mid-send crash / SIGTERM restart** | Claimed jobs hold a `60_000 ms` (60s) lease (`PUSH_OUTBOX_LEASE_MS`). On restart after lease expiry, recovery reclaims the job (`status: 'PROCESSING', leaseExpiresAt <= now`). | **At-least-once edge case**: If the server dies *after* FCM accepts a send and *before* MongoDB saves `sentTokenHashes`, that device can receive 1 duplicate push (mitigated by Android `collapseKey` / `tag = dedupeKey`). |
| **Retry backoff (transient FCM error)** | Exponential backoff: `30s → 60s → 120s → 240s → 480s` (capped `30m`), up to `maxAttempts` (`5`), then marked `FAILED` (TTL 14 days). | **Important**: There is **no in-process background `setInterval` poller**. Deferred retries stay `PENDING` until either a restart or an external cron calls `POST /api/internal/notifications/dispatch`. |
| **IST quiet hours deferral** | Non-security pushes inside configured IST window shift `nextAttemptAt` to window end **without** decrementing retry budget (`$inc: { attempts: -1 }`). | Requires startup wake or external cron after quiet window ends to dispatch deferred pushes on time. `SECURITY` / `CRITICAL` alerts always bypass quiet hours. |
| **Disabled / unconfigured flags** | `enqueuePushJobsForNotifications()` and `dispatchPushOutboxEventNow()` return immediately as no-ops. | **Zero** push jobs accumulate in MongoDB while flags are `false` or FCM is unconfigured. |

---

## 7. Android Version Mismatch Inspection & Recommendation

| Source | Current Value | Notes |
| --- | --- | --- |
| `android/app/build.gradle` (lines 10–11) | `versionCode 1`, `versionName "1.0"` | **Out of sync** with tested pilot build. |
| `package.json` (line 4) | `"version": "1.0.0"` | Web package baseline. |
| Previously tested signed pilot APK (Phase 9.7.1 notes) | Reported as **`v1.0.1`** | Built externally outside this repo's `android/app/build.gradle`. |

### Recommendation for Next Pilot APK
- **Recommended**: Update `android/app/build.gradle` **locally on your Windows release branch** (after confirming against all previously distributed APKs and Play Console) to:
  - **`versionCode 3`**
  - **`versionName "1.1.0"`**
- **Mandatory check before building**: Confirm on your test phones / Play Console (Internal Testing → App Bundle Explorer) that **`3` is strictly greater than every previously installed or uploaded `versionCode`**.
  - Check installed version on a connected Android phone via ADB:
    ```powershell
    adb shell dumpsys package in.kachnarsoft.dailydoodh | Select-String "versionCode|versionName"
    ```
  - If any prior build already used `versionCode 3` or higher, bump to `previousMax + 1`.
- *(No edit was made to `android/app/build.gradle` in Phase 9.7.4.1 per scope rules.)*

---

## 8. Windows Build Instructions (Existing Signing Key & `in.kachnarsoft.dailydoodh`)

> Prerequisites: Node.js `>= 22.18.0`, Bun `1.4.x`, **JDK 21** (Android Studio bundled JBR 21), Android Studio supporting AGP `8.13.0`, Android SDK Platform **36** + Build-Tools **36.x**, and your **existing** release keystore (`.jks` / `.keystore`) stored outside Git.

### Step 1: Verify `google-services.json` and Prerequisites
```powershell
node -v
bun -v
java -version
Test-Path android\app\google-services.json   # Must return True
git check-ignore -v android/app/google-services.json
```

### Step 2: Install Dependencies (preserving `bun.lock`)
```powershell
bun install --frozen-lockfile
```

### Step 3: Set Build-Time Frontend Variables (HTTPS Only, Cookie Mode)
```powershell
$env:VITE_API_BASE_URL="https://dailydoodh-staging.onrender.com"
$env:VITE_ANDROID_AUTH_MODE="cookie"
```
*(Do **not** set any `FCM_*`, `JWT_SECRET`, or `MONGODB_URI` variables here.)*

### Step 4: Build Web Assets & Sync Capacitor Android Project
```powershell
npm run android:sync
```
Confirm CLI output detects **10 Capacitor plugins**, including `@capacitor/push-notifications@8.1.4`.

### Step 5: Open Android Studio & Bump Version (if confirmed `3 > max prior`)
```powershell
npm run android:open
```
In Android Studio:
1. Verify **Gradle JDK** = **JDK 21** (`Settings → Build, Execution, Deployment → Build Tools → Gradle`).
2. Confirm Gradle Sync completes cleanly with `google-services.json` applied (no `google-services.json not found` log).
3. Update `versionCode 3` / `versionName "1.1.0"` in `android/app/build.gradle` *(only after verifying `3` exceeds all previously distributed builds)*.
4. Confirm `applicationId` is still `in.kachnarsoft.dailydoodh`.

### Step 6: Build Signed Pilot APK Using Your Existing Keystore
> `android/app/build.gradle` intentionally has no hardcoded `signingConfigs`. Sign via Android Studio using your **existing** keystore (do **not** generate a new key — matching the existing signing certificate lets Android upgrade cleanly over the prior pilot APK without uninstalling).

1. **Build → Generate Signed App Bundle / APK...**
2. Select **APK** (for direct pilot device install) → **Next**.
3. Choose your **existing** keystore path, enter store password, key alias, and key password locally in the wizard (never commit them).
4. Select **release** build variant → **Create**.
5. Output path: `android\app\release\app-release.apk`.

### Step 7: Install & Verify on Physical Android Device
```powershell
adb devices
adb install -r android\app\release\app-release.apk
adb shell dumpsys package in.kachnarsoft.dailydoodh | Select-String "versionCode|versionName"
```
*(If Android says `INSTALL_FAILED_UPDATE_INCOMPATIBLE`, verify you used the exact same existing keystore — do not force-overwrite customer devices.)*

---

## 9. Physical-Device Acceptance Checklist

Test on at least one **Android 13+** device (and ideally one **Android 11/12** device) using **isolated test accounts only** (Section 10).

### A. Role Coverage
- [ ] **Shop Owner** (`SHOP_OWNER`): Enables notifications, registers device, sees up to `N / 5` active devices in Notification Preferences, receives shop-scoped alerts (e.g., new customer request).
- [ ] **Delivery Employee** (`DELIVERY_EMPLOYEE`): Enables notifications, registers device, receives employee-scoped alerts (e.g., customer assignment or approved skip/vacation).
- [ ] **Customer** (`CUSTOMER`): *(Only if `ENABLE_CUSTOMER_PORTAL=true` on isolated test shop)* Enables notifications, registers device, receives customer-scoped alerts (delivery update, request approval, invoice/payment).
- [ ] **Platform Admin** (`SUPER_ADMIN`): Confirmed **blocked** on Android (web-only; no device registration).

### B. Permission & Android Channels
- [ ] No aggressive `POST_NOTIFICATIONS` prompt appears automatically on cold start.
- [ ] Opening Notification Preferences → tapping **Enable notifications** shows the Android 13+ permission dialog.
- [ ] **Allow**: Android App Info → Notifications displays all 4 channels: `Milk Delivery`, `Billing & Payments`, `Requests & Updates`, `Security & Important Alerts`.
- [ ] **Deny** (test fresh install or reset app notification permission): Graceful guidance message appears; no repeat popup spam; in-app bell inbox still works normally.

### C. Delivery States (Foreground / Background / Closed)
- [ ] **Foreground** (app open): Compact dismissible banner appears with localized title/body; tapping **Open** navigates safely; unread bell badge refreshes without reload.
- [ ] **Background** (app minimized): System notification tray alert appears on the correct channel (`milk_delivery` / `billing_payments` / `requests_updates` / `security_alerts`).
- [ ] **Closed / Force-Stopped** (swiped away from Recents): System notification arrives and wakes properly when tapped.

### D. Tap Handling & Deep-Link Security
- [ ] Tapping a **foreground/background** notification opens the exact authorized role route (`/shop/...`, `/employee/...`, `/customer/...`).
- [ ] Tapping a notification after **cold start** waits for auth hydration before navigating.
- [ ] Cross-role / logged-out safety: If logged out (or switched to a different role) before tapping a stale notification, user lands on `/login` or their own home — never enters the previous role's route.
- [ ] Privacy check: Lock-screen / notification text contains zero OTPs, passwords, tokens, full addresses, GPS coordinates, mobile numbers, or UPI/bank details.

### E. Language Preferences (`en-IN` / `hi-IN` / `te-IN`)
- [ ] Switch account language to Hindi (`hi-IN`), verify device preference re-syncs, trigger test notification → arrives in Hindi.
- [ ] Switch account language to Telugu (`te-IN`), trigger test notification → arrives in Telugu.
- [ ] Switch back to English (`en-IN`), trigger test notification → arrives in English.
- [ ] Note any case where Android does **not** re-emit the `registration` event after switching language in-place (log result for follow-up if needed).

### F. Quiet Hours & Critical Override
- [ ] Enable IST quiet hours covering the current time → trigger a normal delivery/request notification → confirm it is **deferred** (`QUIET_HOURS_DEFERRED` in outbox) and does **not** arrive immediately.
- [ ] Trigger a `SECURITY` alert (e.g., password change) during quiet hours → confirm it arrives immediately on `security_alerts`.

### G. Logout, Shared Device & Duplicate Prevention
- [ ] **Logout revocation**: Log out → trigger an event for that account → confirm the phone receives **nothing**.
- [ ] **Shared-device switch**: Log in as Test Account A (enable push) → switch/log in as Test Account B on the same phone (enable push) → trigger event for Account A → confirm Account B's phone receives **nothing** for Account A.
- [ ] **Duplicate prevention**: Trigger a single delivery/request event → verify only **1** notification arrives on the device. Call `POST /api/internal/notifications/dispatch` again → confirm **0** duplicate sends (`sentTokenHashes` dedupe).
- [ ] **Web/PWA regression**: Confirm web browser login, bell inbox, and Notification Preferences work with zero Android prompts or console errors.

---

## 10. Controlled Push Test (Zero Notifications to Existing Client Customers)

There is **no** admin "send broadcast" or "test push" endpoint in the repository, and DailyDoodh never requires modifying real customer records to test push delivery. Follow this strictly isolated procedure:

1. **Create (or reuse) one dedicated isolated QA shop** on staging (e.g., `DD-PUSH-QA` — never use an active client shop):
   - 1 QA **Shop Owner** account (your test phone/login).
   - 1 QA **Delivery Employee** account (your test phone/login).
   - 1 QA **Customer** account (your own mobile number, never a real customer's).
   - **Why this is completely safe**: DailyDoodh notifications are strictly tenant-scoped (`shopId`) and recipient-scoped (`recipientType`, `recipientId`), and push delivery only sends to accounts that have **explicitly registered** an active `NotificationDeviceToken` in MongoDB. Existing client shops and customers have **0** registered Android device tokens, so enabling push on staging produces **zero** pushes to them.
   - *(Extra safety check before flipping flags)*: Confirm via read-only MongoDB query that `db.notificationdevicetokens.countDocuments({ status: 'ACTIVE' })` only matches your QA shop/accounts, and verify `db.notificationeventoutboxes.countDocuments({ channel: 'FCM_PUSH', status: { $in: ['PENDING', 'PROCESSING'] } })` is `0` while flags are `false`.
2. **Generate real events strictly inside the QA shop**:
   - **Customer push**: Mark the QA customer's milk delivery delivered/cancelled, or approve/reject a QA customer request.
   - **Shop Owner push**: Submit a request from the QA customer account.
   - **Employee push**: Assign/reassign the QA customer to the QA employee, or approve a skip/vacation for that QA customer.
   - **Security push** *(quiet-hours bypass)*: Change password on the QA test account from a second browser session (verify immediate alert, then re-login).
3. **Optional manual recovery check (tests cron path safely)**:
   ```powershell
   Invoke-RestMethod -Method Post `
     -Uri "https://dailydoodh-staging.onrender.com/api/internal/notifications/dispatch" `
     -Headers @{ "x-cron-secret" = "<NOTIFICATION_CRON_SECRET>" } `
     -ContentType "application/json" `
     -Body '{"limit": 25}'
   ```
   *(Run locally only; do not save the secret in shell history scripts.)*
4. **Cleanup after testing**:
   - Log out of QA accounts on the test device (revokes device tokens).
   - Confirm QA shop has `0` active `NotificationDeviceToken` records.
   - Disable `ENABLE_PUSH_NOTIFICATIONS=false` until formal rollout approval.

---

## 11. Outstanding Blockers Before Physical Device Push Test

1. **Firebase local Android file**: Download `google-services.json` for `in.kachnarsoft.dailydoodh` and place locally at `android/app/google-services.json` (not in repo).
2. **Render staging env vars**: Configure `FCM_SERVICE_ACCOUNT_JSON` (or Option B triplet), `FCM_TOKEN_ENCRYPTION_KEY`, `NOTIFICATION_CRON_SECRET`, and verify `CORS_ORIGINS` includes `https://localhost` for cookie mode.
3. **Render manual deploy**: Deploy Phase 9.7.4 commit to existing staging service (`autoDeployTrigger: off`) and verify `GET /api/health` shows `pushConfigured: true` before flipping flags.
4. **Version alignment**: Confirm previous max distributed `versionCode` on phones / Play Console before updating `android/app/build.gradle` from `1 / "1.0"` to `3 / "1.1.0"`.
5. **Local Windows signed build**: Compile and sign the pilot APK on Windows using JDK 21 + existing keystore (cannot be compiled in this Linux container).
6. **External cron (recommended for Render Free plan)**: Needed for timely retry backoff and IST quiet-hours deferral wakeup without relying on server restarts.
7. **Play Store Data Safety update (prior to Play submission)**: Disclose FCM registration token (`Device or other IDs`) before publishing a push-enabled release to Google Play.
8. **Outdated doc note (non-blocking)**: `docs/ANDROID_WINDOWS_BUILD_GUIDE.md` still reflects the pre-Phase-9.7.4 baseline (9 plugins, no `google-services.json`); follow Section 8 of this checklist for FCM builds.
