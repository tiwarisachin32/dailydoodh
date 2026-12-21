# DailyDoodh — Android Windows Build Guide & Readiness Audit (Phase 9.5.1)

This guide documents the static Android project audit and exact step-by-step instructions to compile, install, and test the **debug** Android APK locally on Windows using Android Studio and Gradle.

> **Important status note:** Native Gradle/APK compilation has **not** been executed in this cloud container because JDK, Android SDK, and `adb` are unavailable here. All findings below are from static source inspection only.

## 1. Static Android Project Audit

| Area | Audited Value | Status / Notes |
| --- | --- | --- |
| App Name | `DailyDoodh` | Verified (`strings.xml`, `capacitor.config.ts`) |
| Package / Application ID | `in.kachnarsoft.dailydoodh` | Verified (`android/app/build.gradle`, `AndroidManifest.xml`, `strings.xml`) |
| App Version | `versionCode 1`, `versionName "1.0"` | Verified (`android/app/build.gradle`) |
| Capacitor | `8.7.1` (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`) | Verified (`package.json`) |
| Gradle Wrapper | `8.14.3` (`gradle-8.14.3-all.zip`) | Verified (`android/gradle/wrapper/gradle-wrapper.properties`) |
| Android Gradle Plugin (AGP) | `8.13.0` | Compatible with Gradle `8.14.3` and Android Studio Narwhal / latest stable |
| Required JDK | **JDK 21** (`JavaVersion.VERSION_21`) | Required by Capacitor 8 and all 9 plugins (`capacitor.build.gradle`) |
| Kotlin (via `@capacitor/filesystem`) | `2.2.20` + `kotlinx-coroutines-core:1.10.2` | First Gradle sync downloads Kotlin 2.2.20 from Maven Central / Google Maven |
| Minimum SDK | `24` (Android 7.0) | Verified (`android/variables.gradle`) |
| Compile SDK | `36` (Android 16) | Verified (`android/variables.gradle` and all 9 plugins) |
| Target SDK | `36` (Android 16) | Verified (`android/variables.gradle`) |
| AndroidX Libraries | `appcompat:1.7.1`, `activity:1.11.0`, `coordinatorlayout:1.3.0`, `core:1.17.0`, `fragment:1.8.9`, `core-splashscreen:1.2.0`, `webkit:1.14.0` | Verified (`android/variables.gradle`) |
| Java Memory | `org.gradle.jvmargs=-Xmx1536m` | Consider increasing to `-Xmx2048m` locally if Gradle hits OOM |
| Network Security | `androidScheme: "https"`, `cleartext: false`, `allowMixedContent: false`, `usesCleartextTraffic="false"`, `webContentsDebuggingEnabled: false` | Verified — no remote `server.url` |
| Backups | `android:allowBackup="false"` | Verified — prevents cloud/ADB extraction of encrypted prefs |
| Custom Keystore Plugin | `SecureAuthStoragePlugin.java` (AES-256-GCM, `AndroidKeyStore`, `MODE_PRIVATE`, randomized IV, no plaintext/logging) | Registered in `MainActivity.onCreate` **before** `super.onCreate` |
| ProGuard Keep Rules | `SecureAuthStoragePlugin` and `@PluginMethod` keep rules added | Protects future `minifyEnabled true` release builds |
| FileProvider | `${applicationId}.fileprovider`, `exported="false"`, `grantUriPermissions="true"`, scoped `dailydoodh-docs/` cache path | Verified (`AndroidManifest.xml`, `res/xml/file_paths.xml`) |
| Merged Permissions | `android.permission.INTERNET` (app) + `android.permission.ACCESS_NETWORK_STATE` (merged by `@capacitor/network`) | Minimal — zero camera/contacts/location/broad-storage permissions |
| Android 11+ `<queries>` | `upi://pay`, `application/pdf` `ACTION_VIEW`, `com.whatsapp`, `com.whatsapp.w4b` | Verified (`AndroidManifest.xml`) |
| Icons & Splash Assets | Adaptive launcher XMLs (`ic_launcher.xml`, `ic_launcher_round.xml`), mipmap PNGs (`mdpi`–`xxxhdpi`), portrait/landscape splash drawables (`splash.png`), `#F8F1E3` background, `#193E52` primary, `#0F766E` accent | All referenced resources present |
| Git Exclusions | Root `.gitignore` and `android/.gitignore` now exclude `*.jks`, `*.keystore`, `*.p12`, `*.pfx`, `*.pepk`, `key.properties`, `keystore.properties`, `google-services.json`, `local.properties`, and `.env*` | Hardened in Phase 9.5.1 |

### Integrated Native Plugins (9 Total)

1. `@capacitor/app@8.1.2`
2. `@capacitor/app-launcher@8.0.1`
3. `@capacitor/browser@8.0.5`
4. `@capacitor/filesystem@8.1.6`
5. `@capacitor/keyboard@8.0.6`
6. `@capacitor/network@8.0.1`
7. `@capacitor/share@8.0.3`
8. `@capacitor/splash-screen@8.0.2`
9. `@capacitor/status-bar@8.0.4`

### Potential Native Build Notes / Risks to Watch on First Windows Compile

- **JDK mismatch**: Android Studio must use **JDK 21** (bundled JBR 21 in modern Android Studio works best). Using JDK 17 will fail with `invalid target release: 21`.
- **Android SDK Platform 36 missing**: Install **Android SDK Platform 36** and matching **Build-Tools 36.x** in Android Studio **SDK Manager**.
- **First sync download**: Gradle 8.14.3, AGP 8.13.0, and Kotlin 2.2.20 (`@capacitor/filesystem`) will be downloaded on first run; ensure uninterrupted HTTPS access to `services.gradle.org`, `dl.google.com`, and `repo.maven.apache.org`.
- **AGP deprecation notice**: `android/app/build.gradle` uses `proguard-android.txt` (still accepted by AGP 8.13.0 for debug builds; switch to `proguard-android-optimize.txt` only when configuring release builds later).
- **Bundle memory**: `org.gradle.jvmargs=-Xmx1536m` is tight on some Windows machines; raising it to `-Xmx2048m` locally can avoid Gradle daemon OOM errors.
- **No `google-services.json`**: Intentionally absent (FCM push notifications are not implemented); `build.gradle` safely skips the plugin with an info log.

### Verified `package.json` Scripts

- `android:build`: `npm run build`
- `android:sync`: `npm run build && npx cap sync android`
- `android:open`: `npx cap open android`

---

## 2. Required Software Versions on Windows

- **Node.js**: `>= 22.18.0` (LTS 22.x recommended)
- **Bun**: `1.4.x` (matches `bun.lock` lockfile)
- **JDK**: **OpenJDK 21** (or Android Studio's embedded JetBrains Runtime 21)
- **Android Studio**: Latest stable supporting **AGP 8.13.0** and **API 36** (Android Studio Narwhal / 2025.1+ or newer)
- **Android SDK Components**:
  - Android SDK Platform **36** (Android 16)
  - Android SDK Build-Tools **36.x**
  - Android SDK Platform-Tools (includes `adb`)
  - Google USB Driver (if testing on a physical Android phone)

---

## 3. Exact Windows Build Commands (PowerShell)

### Step 1: Verify local prerequisites

```powershell
node -v
bun -v
java -version
adb version
```

### Step 2: Install project dependencies (preserving `bun.lock`)

```powershell
bun install --frozen-lockfile
```

### Step 3: Configure API base URL (HTTPS only)

Create an uncommitted `.env.local` (already ignored by `.gitignore`) or set the variable in PowerShell **before** building web assets. **Never** put server secrets (`JWT_SECRET`, `MONGODB_URI`, etc.) in `.env.local` or any `VITE_*` variable.

```powershell
# Example pointing at your deployed HTTPS backend (no trailing slash)
$env:VITE_API_BASE_URL="https://your-backend-domain.example"
$env:VITE_ANDROID_AUTH_MODE="cookie"
```

> Keep all five backend rollout flags `false` by default (`ENABLE_ADMIN_BOOTSTRAP`, `ENABLE_STORE_PICKUP_SUBSCRIPTIONS`, `ENABLE_POS_SALES`, `ENABLE_CUSTOMER_PORTAL`, `ENABLE_NATIVE_MOBILE_AUTH`). Only enable gated native auth in a dedicated staging/test environment if testing Bearer+Keystore mode.

### Step 4: Build Android web assets

```powershell
npm run android:build
```

### Step 5: Synchronize Capacitor Android project

```powershell
npm run android:sync
```

(Or `npx cap sync android` if `dist/` was just built.)

### Step 6: Open Android Studio (optional visual sync/debug)

```powershell
npm run android:open
```

Inside Android Studio:
1. Confirm **Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK** is **JDK 21**.
2. Wait for Gradle Sync to finish and verify SDK Platform 36 is installed.

### Step 7: Build the debug APK from PowerShell

```powershell
Set-Location android
.\gradlew.bat assembleDebug
Set-Location ..
```

### Step 8: Locate the generated debug APK

```text
android\app\build\outputs\apk\debug\app-debug.apk
```

### Step 9: Install onto a connected Android device via ADB

Enable **Developer options → USB debugging** on the phone, connect via USB, and run:

```powershell
adb devices
adb install -r android\app\build\outputs\apk\debug\app-debug.apk
```

To stream runtime logs (confirming no sensitive credentials are logged):

```powershell
adb logcat -s Capacitor Console Chromium
```

---

## 4. Security Checklist Before Building

- Confirm no `.jks`, `.keystore`, `.p12`, `.pfx`, `key.properties`, `keystore.properties`, `google-services.json`, or `android/local.properties` files are tracked in Git.
- Confirm `VITE_API_BASE_URL` uses `https://` only (cleartext `http://` is blocked at both app and Android manifest layers).
- Confirm `capacitor.config.ts` has no remote `server.url`.
- Confirm **no** signing keys are generated or committed during Phase 9.5.1.
