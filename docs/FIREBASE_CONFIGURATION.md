# Firebase Configuration Guide (FCM HTTP v1 Only)

DailyDoodh uses Firebase **strictly for Android push notifications (FCM HTTP v1)**. Do **not** enable Firebase Authentication, Cloud Firestore, Realtime Database, or Google Analytics.

## 1. Create a Firebase Project

1. Open the Firebase Console and create (or select) your production project for DailyDoodh.
2. Skip or disable Google Analytics during setup.
3. Do **not** enable Firebase Authentication or Firestore.

## 2. Register the Android App

1. Add an Android app with the exact package name: **`in.kachnarsoft.dailydoodh`**.
2. Download `google-services.json`.
3. Place it locally at `android/app/google-services.json` (never commit it to Git; both `/.gitignore` and `/android/.gitignore` ignore it).
4. `android/app/build.gradle` already checks for `google-services.json` inside a safe `try/catch` and applies `com.google.gms.google-services` only when present.

## 3. Generate a Server Service Account Key

1. In Firebase Console: **Project Settings -> Service accounts -> Firebase Admin SDK**.
2. Click **Generate new private key** to download the JSON file.
3. Store this file strictly outside source control and outside the Android/frontend build directories.

## 4. Backend Environment Variables (Server-Side Only)

Configure **either** `FCM_SERVICE_ACCOUNT_JSON` **or** the three individual variables:

| Variable | Required | Description |
| --- | --- | --- |
| `ENABLE_IN_APP_NOTIFICATIONS` | Yes (to activate) | Keep `false` until rollout. |
| `ENABLE_PUSH_NOTIFICATIONS` | Yes (to activate) | Keep `false` until rollout. Requires in-app flag too. |
| `FCM_SERVICE_ACCOUNT_JSON` | Option A | Single-line JSON string of the downloaded service account key. |
| `FCM_PROJECT_ID` | Option B | Firebase `project_id`. |
| `FCM_CLIENT_EMAIL` | Option B | Service account `client_email`. |
| `FCM_PRIVATE_KEY` | Option B | Service account `private_key` (escaped `\n` supported). |
| `FCM_TOKEN_ENCRYPTION_KEY` | Recommended | Random 32+ character AES-256-GCM key for encrypting stored FCM tokens. |
| `NOTIFICATION_CRON_SECRET` | Optional | Random 24+ character secret protecting `POST /api/internal/notifications/dispatch`. |

Never prefix any of these variables with `VITE_` and never embed them in `capacitor.config.ts` or Android resources.

## 5. Windows Android Build Steps

After placing `android/app/google-services.json`:

```powershell
npm run build
npx cap sync android
npm run android:open
```

In Android Studio:
1. Wait for Gradle sync to finish.
2. Confirm `in.kachnarsoft.dailydoodh` and `android.permission.POST_NOTIFICATIONS` appear in the merged manifest.
3. Build a debug or signed release APK/AAB using your local `key.properties` (never committed).

## 6. Render Deployment Checklist

1. Add the server-side FCM environment variables in Render Dashboard -> Environment.
2. Keep `ENABLE_PUSH_NOTIFICATIONS=false` until verified in staging/pilot.
3. Confirm `/api/health` reports `features.pushConfigured: true` (boolean only; no secrets exposed).
4. **Render free-tier note**: Free web services spin down during idle periods. Server-startup recovery handles queued `FCM_PUSH` jobs on wake; for predictable retry timing under sleep, configure an external cron/pinger to call `POST /api/internal/notifications/dispatch` with header `x-cron-secret: <NOTIFICATION_CRON_SECRET>` every few minutes (or upgrade to an always-on instance).
5. **No automatic deployment**: Enable rollout flags only after manual acceptance testing on a physical Android device.
