# DailyDoodh — Android Authentication & API Connectivity (Phase 9.2)

This document records the authentication assessment, dual-mode architecture, security controls, configuration defaults, blocked checks, and physical-device acceptance plan for DailyDoodh on Android.

---

## 1. Existing Web/PWA Authentication Assessment

Inspected backend and frontend authentication components:

- **Session Cookie (`dd_session`)**: `HttpOnly; Secure; SameSite=None; Partitioned` on HTTPS (`server/src/controllers/authController.ts`), `SameSite=Lax` on local HTTP.
- **Revocation**: `tokenVersion` (`User`) and `portalTokenVersion` (`Customer`) are already incremented on logout, password change, password reset, account suspension, and customer portal suspension/disablement.
- **Password Change Enforcement**: `requirePasswordChanged` blocks platform access until `mustChangePassword` is cleared.
- **Rollout & Entitlement Gates**: `ENABLE_CUSTOMER_PORTAL`, `shop.status`, `customer.status`, `portalAccessStatus`, and `evaluateShopCustomerPortalEligibility()` are enforced on every authenticated request.
- **CORS & CSRF**:
  - Exact origin allowlist (`CORS_ORIGINS` + `APP_URL`). Wildcard `*` and literal `null` origins are now explicitly rejected in `server/src/config/env.ts`, `server/src/app.ts`, and `server/src/middleware/csrf.ts`.
  - `Origin` header validation applies whenever present; `X-Requested-With: DailyDoodh` is required whenever the session cookie is present on state-changing routes.

### Android WebView Cookie Compatibility Evaluation

- The bundled Capacitor Android app loads from `https://localhost` (`androidScheme: 'https'`, no remote `server.url`) and calls the remote HTTPS API (`VITE_API_BASE_URL`).
- Those are **cross-site origins**, so `dd_session` behaves as a **third-party cookie** inside Android System WebView.
- Because third-party cookie persistence varies across Android System WebView versions, OEM browsers, and Privacy Sandbox changes, **WebView cookie compatibility must NOT be assumed without physical device verification**.

---

## 2. Dual-Mode Architecture (Web Cookie Preserved + Gated Native Token Flow)

| Mode | Default | Transport | Token Storage | Use Case |
|---|---|---|---|---|
| **Cookie Mode** (`cookie`) | **Yes (Default)** | `HttpOnly; Secure; SameSite=None; Partitioned` cookie (`credentials: 'include'`) | OS/Browser cookie jar | Web, PWA, and optional Android cookie testing |
| **Gated Native Token Mode** (`native`) | **No (Disabled by default)** | `Authorization: Bearer <accessToken>` (`credentials: 'omit'`) | Access token: **JS memory only**; Refresh token: **Android Keystore (AES-256-GCM)** | Production Android once enabled & device-verified |

Existing Web/PWA authentication behavior is unchanged. No client-supplied platform header is trusted for identity, authorization, or bypassing rollout/entitlement/CSRF rules.

---

## 3. Native Token Security Controls

When explicitly enabled (`ENABLE_NATIVE_MOBILE_AUTH=true` on server + `VITE_ANDROID_AUTH_MODE=native` on Android build):

1. **Short-lived Access Tokens (`server/src/utils/jwt.ts`)**:
   - Signed with dedicated claim `typ: 'dd_native_access'` and `sid: <NativeAuthSession._id>`.
   - Default TTL `15m`; hard-capped at `1 hour` (`60 * 60 * 1000` ms) even if configured higher.
   - **Token confusion blocked**: native access tokens are rejected by web cookie verification (`verifyAuthToken`), and web cookie JWTs are rejected by native Bearer verification (`verifyNativeAccessToken`).
2. **Rotating, Revocable Refresh Credentials (`server/src/models/NativeAuthSession.ts`)**:
   - Opaque 256-bit random token (`crypto.randomBytes(32).toString('base64url')`).
   - Stored **only as SHA-256 hash** (`refreshTokenHash`) in MongoDB with a TTL index on `expiresAt` (`expireAfterSeconds: 0`) so expired sessions auto-purge.
   - Tracks `previousRefreshTokenHash`, `familyId`, `tokenVersionSnapshot`, `rotationCount`, `revokedAt`, and `revokedReason`.
3. **Atomic Rotation & Replay/Reuse Detection (`server/src/services/nativeAuthService.ts`)**:
   - `POST /api/auth/native/refresh` performs an atomic compare-and-swap (`findOneAndUpdate` on active `refreshTokenHash` + `revokedAt: null` + unexpired).
   - Under concurrent replay or reuse of a previously rotated token (`previousRefreshTokenHash`), the **entire `familyId` is immediately revoked** (`REFRESH_REUSE_DETECTED`), an audit event is recorded without logging raw tokens or hashes, and `401 REFRESH_TOKEN_REUSED` is returned.
   - Every refresh and every Bearer request re-validates live account status, `tokenVersion`/`portalTokenVersion`, `shop.status`, `ENABLE_CUSTOMER_PORTAL`, and shop module entitlements.
   - Any cross-tenant claim mismatch (`role`, `shopId`, or `tokenVersionSnapshot`) immediately revokes the session family (`SESSION_CLAIM_MISMATCH`).
4. **Android Keystore-Backed Storage (`SecureAuthStoragePlugin.java`)**:
   - Zero extra npm dependencies added (`bun.lock` and Capacitor `8.7.1` preserved).
   - Encrypts the opaque refresh token using an `AndroidKeyStore` AES-256-GCM hardware-backed key (`dailydoodh_refresh_token_key_v1`, randomized 12-byte IV per write).
   - Writes only IV + ciphertext to `MODE_PRIVATE` SharedPreferences (`dd_native_auth_keystore`), excluded from backups (`android:allowBackup="false"`).
   - Corrupted or invalidated ciphertext (e.g., lock-screen/keystore reset) wipes cleanly and prompts re-login rather than crashing.
   - Registered in `MainActivity.java`.
   - **No authentication tokens** are ever stored in `localStorage`, `sessionStorage`, `IndexedDB`, or ordinary Capacitor `Preferences`.
5. **Role Restrictions**:
   - Supports **Shop Owner**, **Delivery Employee**, and **Customer** (preserving shop-code/mobile login, mandatory first-login password change, activation, suspension, and reset flows).
   - **Platform Admin (`SUPER_ADMIN`) is web-only**: blocked on server (`403 PLATFORM_ADMIN_WEB_ONLY`) across native login, session issuance, refresh, and Bearer auth, AND rejected client-side on native Android in both cookie and native modes.
6. **Client Session Lifecycle & Mutation Safety (`src/services/nativeAuthSession.ts`, `apiClient.ts`, `AuthContext.tsx`)**:
   - **Startup / Restoration**: Checks Keystore for a refresh credential; restores silently without forcing logout on offline/5xx errors.
   - **Single-Flight Refresh**: Concurrent `401` / expiring calls share one in-flight refresh promise to prevent false replay detection.
   - **App Resume**: Revalidates on `visibilitychange` (`visible`) in native Capacitor without dropping credentials when offline.
   - **No Mutation Retries**: On `401` in native token mode, only idempotent `GET`/`HEAD` reads refresh-and-retry once. **`POST`/`PUT`/`PATCH`/`DELETE` mutations are never automatically retried.**
   - **Password Changes**: Changing password (in web cookie mode or native Bearer mode) increments `tokenVersion`/`portalTokenVersion`, revokes existing native sessions, and rotates a fresh native token pair for the active Android device.
   - **Logout**: Calls `POST /api/auth/native/logout` best-effort and always wipes both in-memory access token and Keystore refresh token in `finally` (even offline).

---

## 4. Configuration Defaults (`.env.example`)

All rollout gates remain `false` by default:

```dotenv
MONGODB_DB_NAME=dailydoodh
ENABLE_ADMIN_BOOTSTRAP=false
ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false
ENABLE_POS_SALES=false
ENABLE_CUSTOMER_PORTAL=false
ENABLE_NATIVE_MOBILE_AUTH=false
NATIVE_ACCESS_TOKEN_EXPIRES_IN=15m
NATIVE_REFRESH_TOKEN_TTL_DAYS=30
VITE_API_BASE_URL=
VITE_ANDROID_AUTH_MODE=cookie
```

Server CORS configuration for an Android backend must explicitly list the exact Capacitor origin without wildcards:

```dotenv
CORS_ORIGINS=https://your-web-app.example,https://localhost
```

---

## 5. Verification Summary & Blocked Environment Checks

| Check | Result |
|---|---|
| `npm run typecheck` (TS 5.9.3 frontend + backend) | Passed (0 errors) |
| Production Vite build (`compile_applet`) | Passed |
| Vitest suite (`--maxWorkers=2`) | **55 passed \| 1 skipped (56 files); 407 passed \| 12 skipped (419 tests), 0 failures** (394 prior + 13 new Phase 9.2 tests) |
| Translation parity (`en-IN`, `hi-IN`, `te-IN`) | 8/8 modules checked, 0 issues |
| Secret scan (`src/`, `server/src/`, `capacitor.config.ts`, Android Java/XML/manifest, `.env.example`) | Clean |
| `bun audit` | 0 critical/high; 4 pre-existing moderate transitive build/CLI-time advisories (`glob`, `minimatch` under `vite-plugin-pwa` & `@capacitor/cli`) |
| `npx cap sync android` | Passed (0.219s; Capacitor `8.7.1` & `bun.lock` preserved) |
| **Native Gradle / Java compile & APK build** | **Blocked / Not run** — JDK (`java`) and Android SDK (`ANDROID_HOME`) are not installed in this container |
| **Live MongoDB integration tests (12 skipped)** | **Blocked / Not run** — `MONGODB_TEST_URI` is not configured in this container |
| **Physical Android WebView cookie & Keystore QA** | **Blocked / Not run** — requires physical Android device & isolated HTTPS test backend |

---

## 6. Physical Device Acceptance Checklist

Run against an **isolated HTTPS test backend and test database** (never production):

1. Build Android app in **cookie mode** (`VITE_ANDROID_AUTH_MODE=cookie`, `VITE_API_BASE_URL=https://<test-api>`), verify login persistence across app force-stop/reopen on Android 10–15 devices with current and older Android System WebView versions.
2. Enable `ENABLE_NATIVE_MOBILE_AUTH=true` on the isolated test server and rebuild with `VITE_ANDROID_AUTH_MODE=native`.
3. Verify `SecureAuthStoragePlugin` compiles cleanly in Android Studio (JDK 21, SDK 36) and encrypts refresh tokens under `AndroidKeyStore` (confirm no plaintext token appears in `shared_prefs/dd_native_auth_keystore.xml` on a debuggable test device or via `run-as`).
4. Verify **Shop Owner**, **Delivery Employee**, and **Customer** (shop-code + mobile) logins succeed, while **Platform Admin (`SUPER_ADMIN`)** is rejected with the web-only message.
5. Verify mandatory first-login password change rotates tokens and revokes the previous session on a second device.
6. Verify account suspension, customer portal suspension, and `ENABLE_CUSTOMER_PORTAL=false` immediately revoke active sessions and refresh attempts.
7. Verify airplane-mode / network drop on resume does **not** clear stored Keystore credentials or force logout.
8. Verify logout revokes the server session and clears both memory and Keystore credentials.
9. Verify concurrent foreground requests after access-token expiry trigger only **one** refresh call and never retry financial or operational mutations.
10. Verify zero tokens or credentials appear in Logcat or backend logs.

---

## 7. Deferred Beyond Phase 9.2

Not implemented in this phase:

- Native PDF viewing, download, and share sheets
- Native UPI payment intent / launcher plugins
- Push notifications (FCM / Firebase)
- Offline data synchronization
- Release keystore creation, ProGuard rules, and APK / AAB signing
