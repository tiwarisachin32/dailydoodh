# DailyDoodh — Android Setup (Phase 9.1: Capacitor Foundation)

This guide documents the Capacitor Android foundation created in Phase 9.1. Existing Web and PWA behavior, backend cookie/CORS/CSRF security controls, and all four rollout flags remain unchanged.

---

## 1. Pinned Capacitor & Android Versions

| Package | Version | Rationale |
|---|---|---|
| `@capacitor/core` | `8.7.1` | Exact match with CLI & Android runtime; supports Node.js `>=22.0.0`. |
| `@capacitor/cli` | `8.7.1` | Exact match; Capacitor `9.2.0` requires Node.js `>=24.0.0`, which is incompatible with this project's `node >= 22.18.0` engine. |
| `@capacitor/android` | `8.7.1` | Exact match; bundles local `dist/` assets into the Android WebView project. |

Android Gradle configuration (`android/variables.gradle` & `android/gradle/wrapper/gradle-wrapper.properties`):

- **App Name**: `DailyDoodh`
- **App ID / Namespace**: `in.kachnarsoft.dailydoodh`
- **Web Directory**: `dist` (bundled local web assets; **no** remote `server.url`)
- **WebView Scheme**: `https` (`https://localhost`)
- **Cleartext Traffic**: Disabled (`cleartext: false`, `allowMixedContent: false`, `android:usesCleartextTraffic="false"`)
- **Device Backups**: Disabled (`android:allowBackup="false"`)
- **WebView Debugging**: Disabled (`webContentsDebuggingEnabled: false`)
- **SDK Targets**: `minSdkVersion 24`, `compileSdkVersion 36`, `targetSdkVersion 36`
- **Gradle Wrapper**: `gradle-8.14.3-all.zip`

---

## 2. Required Local Development Toolchain

To compile, run, or debug the native Android project locally, install:

- **Node.js**: `>=22.18.0` (verified on `v22.24.0`)
- **Bun** (lockfile workflow): `bun.lock` is the repository lockfile
- **JDK**: **Java 21** (recommended for Gradle 8.14 and Capacitor 8 / Android Gradle Plugin)
- **Android Studio**: Latest stable (Ladybug / Meerkat or newer)
- **Android SDK**: API Level **36** (Platform SDK & Build Tools) plus an emulator image or physical Android device (API 24+)

> **Container limitation**: This build environment does **not** have a JDK (`java: not found`) or Android SDK (`ANDROID_HOME` unset). Native Gradle / APK compilation (`./gradlew assembleDebug`) was **not** executed here and must be run on a workstation with JDK 21 and the Android SDK installed.

---

## 3. Centralized API URL Resolution

All frontend network requests (`src/services/apiClient.ts`, `shopApi.ts`, `financeApi.ts`, `customerPortalApi.ts`, and `customerApi.ts`) route through `resolveApiUrl()` in `src/services/apiConfig.ts`.

- **Web / PWA (`VITE_API_BASE_URL` unset/empty)**: Requests continue using exact root-relative `/api/...` paths unchanged.
- **Android / explicit backend builds (`VITE_API_BASE_URL` set)**:
  - Must be a valid **HTTPS origin** (for example, `https://api.dailydoodh.example`).
  - Trailing slash is normalized away; embedded credentials, `http://` schemes, path prefixes, query parameters, and hash fragments are rejected with `ApiConfigError`.
  - Protocol-relative (`//...`) and non-root-relative request paths are rejected.
- **Native guard**: If running inside a native Capacitor WebView with `VITE_API_BASE_URL` unset, `resolveApiUrl()` fails immediately with `API_BASE_URL_REQUIRED` instead of sending requests to `https://localhost/api/...`.
- **Auth & resilience preserved**: `credentials: 'include'`, `X-Requested-With: DailyDoodh`, `AbortSignal` forwarding, request timeouts (`DEFAULT_API_TIMEOUT_MS`), GET retries, and in-flight deduplication remain unchanged. Configuration errors fail fast without retrying.
- **No secrets embedded**: Never put database URIs, JWT secrets, API keys, or credentials in `VITE_*` variables or the Android bundle.

Example Android build command:

```bash
VITE_API_BASE_URL=https://api.your-domain.example npm run android:sync
```

---

## 4. Development Commands

| Script | Command | Purpose |
|---|---|---|
| `npm run android:build` | `npm run build` | Builds the production Vite bundle into `dist/` |
| `npm run android:sync` | `npm run build && npx cap sync android` | Rebuilds `dist/` and copies bundled assets and config into `android/` |
| `npm run android:open` | `npx cap open android` | Opens the native project in Android Studio |

After opening `android/` in Android Studio:

1. Let Gradle sync complete with JDK 21 and Android SDK 36.
2. Select an emulator or USB-debugging Android device.
3. Run the `app` target.

Note: Always set `VITE_API_BASE_URL` to your HTTPS backend origin when running `android:sync` for device or emulator testing against a real backend.

---

## 5. Branding Assets, Safe Areas & Status Bar

Assets generated from `/public/assets/brand/` using `sharp`:

- **Launcher icons** (`mipmap-mdpi`, `hdpi`, `xhdpi`, `xxhdpi`, `xxxhdpi`):
  - `ic_launcher.png` (square, `#F8F1E3` cream background)
  - `ic_launcher_round.png` (circular mask)
  - `ic_launcher_foreground.png` (adaptive foreground with safe-zone padding from `icon-maskable-512.png`)
  - Adaptive background color in `android/app/src/main/res/values/ic_launcher_background.xml`: `#F8F1E3`
- **Splash drawables** (all 11 `drawable*` density/orientation buckets):
  - Centered `dailydoodh-logo-full.png` on `#F8F1E3` cream background
- **Android theme & metadata**:
  - `android/app/src/main/res/values/colors.xml`: `colorPrimary` / `colorPrimaryDark` `#193E52`, `colorAccent` `#0F766E`, `splashBackground` `#F8F1E3`
  - `android/app/src/main/res/values/styles.xml`: `AppTheme.NoActionBar` sets `#193E52` status bar and white navigation bar; `AppTheme.NoActionBarLaunch` uses `windowSplashScreenBackground` `#F8F1E3` and transitions to `AppTheme.NoActionBar`
  - `android/app/src/main/res/values/strings.xml`: `DailyDoodh` and `in.kachnarsoft.dailydoodh`
- **Viewport & safe areas** (existing web setup preserved):
  - `index.html` already configures `viewport-fit=cover` and `<meta name="theme-color" content="#193E52" />`
  - `src/index.css` already provides `.pb-safe` and `.pt-safe` helpers using `env(safe-area-inset-*)`
  - No screens were redesigned in Phase 9.1; verify edge-to-edge inset behavior on real API 35/36 devices in a later mobile UI pass

---

## 6. Android Authentication Requirements (Phase 9.2 Planning)

No new authentication mechanism was added in Phase 9.1, and existing cookie, CORS, and CSRF protections were **not** weakened. Before Android devices can authenticate against a remote backend, Phase 9.2 must decide and verify how cross-origin sessions behave between the bundled WebView origin (`https://localhost`) and the HTTPS API origin:

1. **Current backend protections**:
   - Session cookie (`dd_session`, `HttpOnly`) uses `sameSite: 'none'` and `secure: true` on HTTPS requests (`server/src/controllers/authController.ts`).
   - CSRF middleware (`server/src/middleware/csrf.ts`) validates the `Origin` header against `CORS_ORIGINS` (or same-origin request host) on state-changing requests and requires `X-Requested-With: DailyDoodh` whenever the session cookie is present.
2. **Cookie-based option (minimal backend change)**:
   - Backend must be served over HTTPS behind proper proxy headers (`TRUST_PROXY`).
   - `CORS_ORIGINS` must explicitly allow `https://localhost` (no wildcards with credentials).
   - Verify Android System WebView third-party cookie acceptance across target Android versions (note: Privacy Sandbox / WebView cookie policies may affect cross-site cookies over time).
3. **Hardened mobile alternative (evaluate in Phase 9.2)**:
   - Short-lived bearer tokens stored in Android Keystore / EncryptedSharedPreferences via a dedicated native plugin, paired with explicit server-side session revocation and unchanged CSRF protection for browser cookies.

---

## 7. Rollout Flags & Safety Posture

All four rollout flags remain disabled in `.env.example`:

- `ENABLE_ADMIN_BOOTSTRAP=false`
- `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`
- `ENABLE_POS_SALES=false`
- `ENABLE_CUSTOMER_PORTAL=false`
- `MONGODB_DB_NAME=dailydoodh`
- `VITE_API_BASE_URL=` (empty by default for Web/PWA relative paths)

---

## 8. Deferred Beyond Phase 9.1

Do **not** consider the following complete yet — they belong to subsequent phases:

- Native Android authentication / Keystore session storage
- Native PDF viewing, download, and share sheets
- Native UPI payment intent / app launcher plugins
- Push notifications (FCM / Firebase)
- Offline data synchronization
- Release keystore creation, ProGuard tuning, and APK / AAB signing
- On-device / emulator Gradle compilation and visual safe-area QA

---

## 9. Phase 9.1 Verification Summary

| Check | Result |
|---|---|
| `npm run typecheck` (TS 5.9.3 frontend + backend) | Passed (0 errors) |
| Production Vite build (`compile_applet`) | Passed (PWA assets generated) |
| `npx cap add android` & `npx cap sync android` | Passed (`android/app/src/main/assets/public/index.html` bundled) |
| Vitest suite (`--maxWorkers=2`) | **54 passed \| 1 skipped (55 files); 394 passed \| 12 skipped (406 tests), 0 failures** (384 prior + 10 new Phase 9.1 tests) |
| Translation parity (`en-IN`, `hi-IN`, `te-IN`) | 8/8 modules checked, 0 issues |
| Secret scan (`src/`, `server/src/`, `capacitor.config.ts`, Android XML/manifest, `.env.example`) | Clean |
| `bun audit` | 0 critical/high; 4 moderate transitive CLI/build-time advisories (`glob`, `minimatch` under `vite-plugin-pwa > workbox-build` and `@capacitor/cli > rimraf`) |
| Native Gradle / APK build | **Not run** — JDK and Android SDK are not installed in this container |
