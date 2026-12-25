# DailyDoodh — Google Play Store Release Readiness Audit (Phase 9.7.1)

- **Audit Date**: 2026-12-23
- **Application Name**: DailyDoodh
- **Package ID (`applicationId` / `namespace`)**: `in.kachnarsoft.dailydoodh` (unchanged)
- **Repository Baseline**: Capacitor `8.7.1`, TypeScript `5.9.3`, Gradle `8.14.3`, AGP `8.13.0`, JDK `21`
- **Status**: **Pre-Submission Audit Complete — NOT Ready for Production Play Store Rollout Yet** (blockers listed in Section 3)
- **Scope Guard**: No package ID changes, dependency upgrades, signing key generation, database changes, rollout flag activation, or deployments were performed in Phase 9.7.1.

---

## 1. Android Release Readiness Audit (Static Inspection)

> **Important**: Native Gradle / AAB compilation, `bundletool`, and `zipalign` cannot run in this Linux container (no JDK, Android SDK, or `adb`). Items verified by static inspection are separated from items requiring local Windows / Android Studio execution.

| Audit Area | Current Repository State | Status | Notes / Action Required |
|---|---|---|---|
| **Package ID** | `in.kachnarsoft.dailydoodh` (`android/app/build.gradle`, `capacitor.config.ts`, `strings.xml`) | **VERIFIED** | Locked. Do not change after first Play Console upload. |
| **`versionName` & `versionCode`** | `versionCode 1`, `versionName "1.0"` in `android/app/build.gradle` (`package.json` is `"1.0.0"`) | **DRIFT / BLOCKER** | The v1.0.1 signed APK was tested externally, but this repository still has `versionCode 1` / `versionName "1.0"`. Before uploading an AAB to Play Console, synchronize `versionCode` (strictly greater than any previously uploaded Play version, e.g., `2` or matching release branch) and `versionName` (e.g., `"1.0.1"` or `"1.1.0"`). |
| **SDK & Gradle Compatibility** | `minSdkVersion 24` (Android 7.0), `compileSdkVersion 36`, `targetSdkVersion 36`; Gradle Wrapper `8.14.3`; AGP `8.13.0`; Java `21` across Capacitor & all 9 plugins | **VERIFIED (Static)** | Meets Android 15/16 modern target API requirements (confirm exact Play Console target API deadline at submission date). |
| **Android App Bundle (`.aab`) Readiness** | Standard `com.android.application` module, no split/flavor conflicts, no custom packaging blockers | **READY (Needs Local Build)** | Build locally via Android Studio (*Build → Generate Signed Bundle / APK → Android App Bundle*) or `.\gradlew.bat bundleRelease`. Verify output at `android\app\build\outputs\bundle\release\app-release.aab`. |
| **16 KB Memory Page Size Compatibility** | **0 `.so` native libraries** found in `android/` or `node_modules/@capacitor*`; no `jniLibs`, `externalNativeBuild`, or NDK usage | **VERIFIED (Source) / CHECK BUILT AAB** | Pure Java/Kotlin/AndroidX plugins at source level. After building the `.aab` locally, run Android Studio **APK Analyzer** (and `zipalign -c -P 16 -v 4` on universal APK extracted via `bundletool`) to verify no transitive AAR introduces unaligned native `.so` binaries. |
| **Release Build Optimization (`minifyEnabled`)** | `minifyEnabled false`; uses deprecated `proguard-android.txt`; defensive keep rules for `SecureAuthStoragePlugin` already in `android/app/proguard-rules.pro` | **ADVISORY** | Acceptable for initial internal testing. When enabling R8 minification in a future release, switch to `proguard-android-optimize.txt` and regression-test Keystore auth, PDF sharing, WhatsApp, and UPI handoff. |
| **Manifest Permissions** | App declares **only** `android.permission.INTERNET`; `@capacitor/network` merges `ACCESS_NETWORK_STATE`. No storage, camera, location, contacts, SMS, or notification permissions currently declared. | **VERIFIED** | Minimal permission footprint. When FCM push is implemented later (Phase 9.7.3), `POST_NOTIFICATIONS` (Android 13+) will be explicitly added and runtime-requested. |
| **Android 11+ `<queries>` Visibility** | Scoped to `upi://pay`, `application/pdf`, `com.whatsapp`, `com.whatsapp.w4b` | **VERIFIED** | Minimal and purpose-bound; no `QUERY_ALL_PACKAGES`. |
| **FileProvider Configuration** | `exported="false"`, `grantUriPermissions="true"`, authority `${applicationId}.fileprovider`. `file_paths.xml` includes `dailydoodh-docs/` cache path plus Capacitor defaults (`external-path path="."`, `cache-path path="."`). | **VERIFIED / TIGHTENING OPPORTUNITY** | Secure defaults. Consider removing unused Capacitor default root `path="."` entries in a future hardening pass so only `dailydoodh-docs/` is exposed if plugin usage permits. |
| **Backup, Cleartext & WebView Security** | `android:allowBackup="false"`, `android:usesCleartextTraffic="false"`; `capacitor.config.ts`: `androidScheme: 'https'`, `cleartext: false`, `allowMixedContent: false`, `webContentsDebuggingEnabled: false` | **VERIFIED** | Strong release defaults. `MainActivity.java` registers `SecureAuthStoragePlugin` before `super.onCreate`. |
| **Signing Config & Secret Exclusions** | No hardcoded keystore or passwords in `android/app/build.gradle`. Root `.gitignore` and `android/.gitignore` exclude `*.jks`, `*.keystore`, `*.p12`, `*.pfx`, `*.pepk`, `key.properties`, `keystore.properties`, `android/local.properties`, `google-services.json`, `*.aab`, `*.apk`. | **VERIFIED** | Use **Google Play App Signing** with an upload keystore kept strictly outside git and backed up securely offline (losing an upload key is recoverable via Play Console reset; losing a non-Play-managed key is permanent). |
| **Production API Configuration** | `src/services/apiConfig.ts` enforces strict HTTPS origin for `VITE_API_BASE_URL` (no credentials, path, query, or hash); native runtime fails closed if unset. `.env.example` leaves `VITE_API_BASE_URL=` empty so Web/PWA keeps relative `/api/...`. | **VERIFIED** | Always verify the release `.aab` build was compiled with the production HTTPS `VITE_API_BASE_URL` (and matching `CORS_ORIGINS` on Render). |
| **Native Auth & Customer Portal Flags** | Default rollout flags in `.env.example` and `server/src/config/env.ts`: `ENABLE_CUSTOMER_PORTAL=false`, `ENABLE_NATIVE_MOBILE_AUTH=false`, `VITE_ANDROID_AUTH_MODE=cookie`. `SUPER_ADMIN` is explicitly blocked from `native_bearer` auth (`PLATFORM_ADMIN_WEB_ONLY`). | **VERIFIED** | Document clearly in Play Console reviewer notes which login modes are active on the production backend during review. Note: if testing Android on WebView cookie mode across origins (`https://localhost` → `https://<render-host>`), verify third-party cookie behavior on the exact target release; otherwise plan controlled opt-in of `ENABLE_NATIVE_MOBILE_AUTH=true`. |
| **Debug Logging & Sensitive Data** | `android/app/src/main/java/`: **0** `Log.*`, `System.out`, `printStackTrace`, or debug WebView flags. `src/`: only **1** `console.warn` (`src/hooks/usePwaUpdates.ts`). `server/src/middleware/errorHandler.ts` redacts sensitive error text. `SecureAuthStoragePlugin` encrypts refresh tokens with AES-256-GCM inside `AndroidKeyStore` (`MODE_PRIVATE`, randomized IV, no plaintext logging). | **VERIFIED** | Clean logging hygiene. Ensure `server/src/services/bootstrapService.ts` logs never emit env values (already status-only). |

### Local Pre-Upload Checks Required on Windows (Not Run Here)

1. Synchronize `versionCode` and `versionName` in `android/app/build.gradle` with the release branch.
2. Build production web bundle with the HTTPS backend URL (`VITE_API_BASE_URL=https://<production-domain>`), run `npm run android:sync`, and build a signed `.aab` (`.\gradlew.bat bundleRelease` or Android Studio).
3. Inspect the signed `.aab` in Android Studio **APK Analyzer** (verify `applicationId`, `versionCode`, `versionName`, permissions, absence of debug flags, and 16 KB alignment of any packaged `.so` files).
4. Smoke-test the release build installed via Play Console **Internal Testing** (not just sideloaded debug/release APK) to confirm Play App Signing certificate behavior with cookies/HTTPS/UPI/WhatsApp/PDF viewing.

---

## 2. Google Play Store Compliance Audit

Items are explicitly marked as **Verified from Repo/Known Standard** vs **Requires Current Play Policy / Legal Review**.

| Compliance Item | Requirement | Current State | Status / Action |
|---|---|---|---|
| **Organization Developer Account** | Business SaaS apps representing a company (`in.kachnarsoft.dailydoodh`) should publish under a verified Google Play **Organization** account (D-U-N-S number, legal entity verification, official website & support email). | Not stored in repo. | **Action (Play Console / Legal)**: Verify organization account status, D-U-N-S verification, and public developer contact details in Play Console. (Avoids personal-account 14-day/12-tester closed-testing rule in most cases — verify current Play Console onboarding rules.) |
| **Privacy Policy URL (Live Public HTTPS)** | Required in Play Console AND accessible from inside the app (e.g., Login/Profile). Must disclose data collected, purpose, retention, third-party processors (MongoDB Atlas, Render, and FCM once added), contact email, and user rights. | **Missing in app.** `src/app/AppRouter.tsx` redirects all unknown routes (`*`) to `/login`. | **BLOCKER**: Host a public HTTPS Privacy Policy (e.g., on KachnarSoft website or a dedicated public `/privacy-policy` SPA route) and add an in-app link. Review legal wording against India's **DPDP Act 2023** (*Requires Legal Review*). |
| **Terms of Service** | Recommended for multi-tenant SaaS, covering shop owner responsibilities, customer portal terms, billing disclaimers, and UPI manual verification. | **Missing in app.** | **Action (Legal Review)**: Publish public Terms of Service alongside Privacy Policy. |
| **Account Deletion & Financial Record Retention** | Google Play mandates an in-app account deletion path **and** a public web deletion-request URL for apps with accounts/login. Lawful retention of financial/tax/audit ledgers is permitted if clearly disclosed and decoupled from personal profile/login access. | **Missing public web URL & self-service request flow.** (Currently staff/shop admins manage customer/employee deactivation while preserving historical invoices/ledgers.) | **BLOCKER**: Provide (a) a public HTTPS account-deletion request page explaining how to request deletion/deactivation and (b) an in-app option/instructions. Explicitly disclose that login credentials, push tokens, and active portal access are removed while immutable invoices, receipts, and ledger records are retained as required by Indian accounting/tax laws (*Requires Legal Review*). |
| **Data Safety Form** | Accurate declaration of collected/shared data types, encryption in transit, deletion support, and optional/required status. | Draft matrix in Section 2.1 below. | **Action (Play Console)**: Complete based on *enabled* features at submission time. Re-update the form before enabling FCM push (`Device or other IDs` / push token). |
| **App Access Instructions (Reviewers)** | Because DailyDoodh requires login (no anonymous public browse), Google reviewers **must** be given working demo credentials for an isolated demo shop (never production customer data). | Not automated. | **BLOCKER**: Provision a dedicated non-production/isolated demo shop on the reviewed backend with sample products, deliveries, and invoices. Provide **Shop Owner** and **Delivery Employee** credentials (plus **Customer** credentials if `ENABLE_CUSTOMER_PORTAL=true` in production at review time) and step-by-step navigation notes. |
| **Subscription Billing Policy Applicability** | Determine whether Shop Owner SaaS subscription payments (currently manual UPI verification outside Google Play Billing) trigger Play's Payments Policy. | DailyDoodh collects SaaS fees via manual UPI outside the app; customers pay their local milk shop directly for **physical milk deliveries** (physical goods are generally exempt from Play Billing). | **Requires Current Play Policy & Legal Review**: Physical dairy deliveries paid to local shops are exempt. For **B2B SaaS digital subscriptions** paid by Shop Owners, verify with Google Play's current **Alternative Billing / India User Choice Billing / Multiplatform SaaS Consumption-Only** policy whether the Android app may show subscription status without offering in-app digital checkout links/CTAs. Currently safer to keep SaaS plan purchase/upgrade instructions strictly on web or consumption-only until verified. |
| **Content Rating & Target Audience** | Complete IARC questionnaire in Play Console; set target audience strictly to **18+ / business & household adults** (not directed at children; no Families policy scope). | Not submitted. | **Action (Play Console)**: Complete questionnaire (no violence/UGC marketplace/ads; business utility). |
| **Store Listing Assets** | Required: 512×512 hi-res icon, **1024×500 feature graphic**, phone screenshots (min 2, 16:9 or 9:16), short description (≤80 chars), full description (≤4000 chars), support email/website, and multilingual listings (EN/HI/TE optional). | `public/assets/brand/icon-512.png` exists; `dailydoodh-og-image.png` is `1200×630` (**not** `1024×500`). | **Action (Marketing / Design)**: Export a `1024×500` feature graphic and capture clean screenshots from the real Android device (no PII/real customer phone numbers). |
| **Internal Testing & Release Track** | Upload signed `.aab` to **Internal Testing** → verify install, updates, cookies/auth, PDF/WhatsApp/UPI, back button → promote to **Closed Testing** → **Production** (staged rollout e.g. 10% → 50% → 100%). | Not started. | **Action (Play Console)**: Keep staged rollout and monitor Play Vitals (ANRs, crashes, WebView issues). |

### 2.1 Draft Data Safety Declaration Inventory (Pre-FCM Baseline)

| Data Category | Exact Fields in DailyDoodh | Collected? | Shared w/ 3rd Parties? | Encrypted in Transit? | Purpose | Notes |
|---|---|---|---|---|---|---|
| **Personal Info** | Name, mobile/WhatsApp number, email, delivery address | Yes | No (tenant-scoped to shop & platform operators only) | Yes (HTTPS/TLS) | App functionality, account management, milk delivery & billing | Never sold or used for ads. |
| **Financial Info** | Milk invoice amounts, payments, refunds, ledger balances, UPI reference/UTR (manual) | Yes | No (UPI handoff leaves app to user's UPI app directly) | Yes (HTTPS/TLS) | App functionality (invoicing & bookkeeping) | DailyDoodh does not collect card numbers or bank passwords. |
| **Location** | Optional shop/customer lat/lng coordinates (entered/managed by shop, no GPS permission) | Optional (server-side) | No | Yes (HTTPS/TLS) | Delivery route management | No Android runtime location permission requested. |
| **App Activity / Diagnostics** | Audit logs, operational events, server latency metrics (in-memory) | Yes (internal audit) | No | Yes (HTTPS/TLS) | Fraud prevention, security, auditability | No third-party ad/analytics SDKs installed. |
| **Device / Other IDs (Future FCM)** | FCM registration token, platform, app version | **Not yet** (add in Phase 9.7.3) | Processed by Google FCM strictly for delivery | Yes (HTTPS/TLS) | Push notification delivery | **Update Data Safety form before enabling push.** |

*Disclaimer: Data Safety answers and DPDP Act 2023 / Play Billing applicability must be confirmed against current Google Play Console wording and qualified legal advice prior to submission.*

---

## 3. Release Blockers Summary (Must Close Before Production Promotion)

1. **Repository version drift**: `android/app/build.gradle` still shows `versionCode 1` / `versionName "1.0"` despite external v1.0.1 APK testing.
2. **Public HTTPS Privacy Policy URL** + in-app link (not yet hosted in SPA).
3. **Account Deletion Web URL** + in-app instructions explaining login/token removal vs lawful financial ledger retention.
4. **Play Console App Access credentials** backed by an isolated demo shop (never real customer data).
5. **Store listing graphics**: `1024×500` feature graphic and PII-free Android screenshots.
6. **Legal/policy confirmation**: Shop Owner SaaS subscription display vs Play Payments Policy in India.
7. **Local signed `.aab` build & 16 KB check**: Build with HTTPS `VITE_API_BASE_URL` and inspect via APK Analyzer / `bundletool`.

---

## 4. Non-Blocking Hardening Notes (Post-Internal-Testing)

- Evaluate enabling R8 (`minifyEnabled true` + `proguard-android-optimize.txt`) after verifying keep rules for Capacitor plugins and `SecureAuthStoragePlugin`.
- Tighten `android/app/src/main/res/xml/file_paths.xml` to remove unused Capacitor default root `path="."` entries once confirmed unneeded by `@capacitor/share` / `@capacitor/filesystem`.
- Ensure the production Render service has `autoDeployTrigger: off` preserved and `CORS_ORIGINS` strictly matching the web domain plus `https://localhost` if cookie-mode Android WebView is used.

---

## 5. Phase 9.7.1A & 9.7.2 Alignment Notes (Contact Verification, Delivery Location & In-App Inbox)

- **In-App Notification Foundation (Phase 9.7.2)**: MongoDB-first inbox and preferences are implemented behind `ENABLE_IN_APP_NOTIFICATIONS=false` (`ENABLE_PUSH_NOTIFICATIONS=false`, `ENABLE_SCHEDULED_REMINDERS=false`). No new Android manifest permissions, Firebase SDKs, SMS providers, or external tracking SDKs were added in Phase 9.7.2.
- **Contact Verification (Future — Phase 9.7.1A)**:
  - Before enabling mobile OTP or email verification, update the **Privacy Policy**, **Data Safety** form (phone/email verification purpose, SMS/email processor disclosure if third-party providers are enabled), and **App Access** reviewer instructions (ensure demo accounts work without live SMS delivery).
  - **Recorded Security Decision**: Six-digit OTPs **must use keyed HMAC hashing** with a dedicated server-side key (never unkeyed hashes). OTPs and verification tokens are never logged or embedded in notifications.
  - Existing accounts remain accessible with no forced lockout or automatic account merging.
- **Customer Delivery Location (Future — Phase 9.7.1A)**:
  - If an Android runtime location permission or map picker is introduced later, update the Play Store **Data Safety** form (`Precise` vs `Approximate` location, optional status, purpose = delivery routing) and request permission only contextually with a clear disclosure.
  - **Recorded Policy Decision**: The location-change approval distance is **configurable**, with **mandatory Shop Owner approval for any serviceability change**.
  - Exact GPS coordinates are never stored in notification records or push payloads.

