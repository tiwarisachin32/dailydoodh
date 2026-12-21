# DailyDoodh — Native Android Mobile Experience (Phase 9.3)

Phase 9.3 adds native Android usability, hardware back navigation, lifecycle coordination, keyboard-aware mobile spacing, smooth splash dismissal, and external navigation confinement on top of Phase 9.1 (Capacitor `8.7.1`) and Phase 9.2 (opt-in secure native auth), while preserving Web/PWA behavior unchanged.

## 1. Pinned Official Capacitor 8 Plugins

Only the five required official Capacitor 8 plugins are installed and pinned alongside `@capacitor/core@8.7.1`, `@capacitor/cli@8.7.1`, and `@capacitor/android@8.7.1`:

| Plugin | Pinned Version | Purpose |
| --- | --- | --- |
| `@capacitor/app` | `8.1.2` | Hardware back button, foreground/background state changes, clean app exit |
| `@capacitor/network` | `8.0.1` | Authoritative native connectivity updates bridged into `useOnlineStatus` |
| `@capacitor/keyboard` | `8.0.6` | Soft-keyboard height updates (`--keyboard-inset-bottom`, `body.keyboard-open`) |
| `@capacitor/status-bar` | `8.0.4` | Branded `#193E52` status bar with light icons and non-overlapping WebView |
| `@capacitor/splash-screen` | `8.0.2` | Controlled launch splash fade-out with anti-hang fallback |

Synced into `android/app/src/main/assets/capacitor.plugins.json` via `npx cap sync android`.

## 2. Android Hardware Back Navigation

Implemented in `src/services/nativeLifecycleBridge.ts`, `src/services/nativeOverlayStack.ts`, and `src/components/NativeAndroidRuntime.tsx` in strict priority order:

1. **Dismiss open overlays first** — Registered LIFO overlay stack, followed by fallback Escape/close-button dismissal for `[role="dialog"][aria-modal="true"]`, `[role="alertdialog"]`, `[aria-expanded="true"][aria-haspopup]`, and `[role="menu"]`.
2. **Navigate to previous authorized screen** — Uses React Router history only when authenticated, password change is not forced, and `window.history.state.idx > 0`.
3. **Return to role-specific home screen** — `/admin`, `/shop`, `/employee`, `/customer`, or `/login` (`SUPER_ADMIN` remains restricted from native mobile auth).
4. **Double-press exit guard** — From the home/root screen, displays a localized toast (`Press back again to exit` in EN/HI/TE) and exits only on a second press within `2000ms`.

On logout, open overlays are cleared, the exit guard resets, navigation replaces to `/login`, and `window.history.replaceState({ idx: 0 }, '', '/login')` prevents Back from returning to stale authenticated routes.

## 3. Mobile Layout, Insets, Touch Targets & Startup

- **Status bar & safe area**: `StatusBar.setOverlaysWebView({ overlay: false })`, `Style.Dark` (light icons on dark background), and `#193E52` background keep the WebView below the status bar so safe-area padding is never duplicated.
- **Keyboard awareness**: `Keyboard` listeners update `--keyboard-inset-bottom` and toggle `body.keyboard-open`. `.mobile-main-pb` applies `calc(5.5rem + env(safe-area-inset-bottom, 0px) + var(--keyboard-inset-bottom, 0px))` on mobile viewports (`< 1024px`). `capacitor.config.ts` sets `Keyboard.resizeOnFullScreen: true`.
- **Touch targets & localization**: `CustomerShell.tsx` mobile Sign Out and bottom navigation links enforce `min-h-[44px]`. `AppShell.tsx` bottom navigation links enforce `min-h-[44px] min-w-0` so long Hindi and Telugu labels truncate cleanly without overflow.
- **Splash & slow-startup handling**: `capacitor.config.ts` sets `SplashScreen` (`launchShowDuration: 0`, `launchAutoHide: false`, `launchFadeOutDuration: 200`, `backgroundColor: '#F8F1E3'`, `showSpinner: false`, `androidScaleType: 'CENTER_CROP'`). `NativeAndroidRuntime` hides the splash once auth loading resolves, with a `5000ms` failsafe timeout. `RouteLoadingFallback` in `src/app/AppRouter.tsx` displays a recoverable EN/HI/TE reload prompt after `12000ms` so startup never hangs indefinitely.
- **EN/HI/TE copy**: Added `native.pressBackAgainToExit`, `router.loadingTakingLongTitle`, and `router.loadingTakingLongBody` across all three locales.

## 4. Network & App Lifecycle Safety

- `src/hooks/useOnlineStatus.ts` subscribes to the shared single-listener `subscribeNativeNetworkStatus` bridge alongside browser `online`/`offline` events, deduplicating repeated same-state events to avoid banner flicker.
- On foreground resume (`appStateChange`), active/unavailable sessions revalidate with a `5000ms` cooldown; transient network failures never clear valid sessions.
- On reconnection, active **read-only** idle React Query queries are refreshed (`queryClient.refetchQueries`). Financial and operational mutations are **never** automatically retried, and no offline transaction queues or background sync exist.
- All listeners are guarded by `isNativeCapacitorPlatform()` and cleanly removed on unmount or re-mount to prevent duplicate listeners and Web/PWA side effects.

## 5. External Navigation Confinement & Permissions

- `src/services/nativeNavigationSafety.ts` allows only `https:`, `tel:` (validated phone number), and `mailto:` external links.
- Blocks `http:`, `javascript:`, `data:`, `file:`, `intent:`, protocol-relative `//` URLs, and embedded URL credentials.
- External `https:` links open with `target="_blank"` and `rel="noopener noreferrer external"` outside the authenticated WebView.
- `android/app/src/main/AndroidManifest.xml` preserves `android:allowBackup="false"`, `android:usesCleartextTraffic="false"`, and requests **only** `android.permission.INTERNET` (no camera, contacts, location, or storage permissions).
- `capacitor.config.ts` keeps `androidScheme: 'https'`, `cleartext: false`, `allowMixedContent: false`, `webContentsDebuggingEnabled: false`, and no remote `server.url`.

## 6. Rollout Flag Defaults

All five rollout flags remain disabled by default in `.env.example`:
- `ENABLE_ADMIN_BOOTSTRAP=false`
- `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`
- `ENABLE_POS_SALES=false`
- `ENABLE_CUSTOMER_PORTAL=false`
- `ENABLE_NATIVE_MOBILE_AUTH=false`
- `VITE_ANDROID_AUTH_MODE=cookie`
- `VITE_API_BASE_URL=`

## 7. Verification Summary

- **Production build (`compile_applet`)**: Succeeded.
- **TypeScript 5.9.3 typecheck (`lint_applet`)**: Passed (frontend and backend, 0 errors).
- **Capacitor sync (`npx cap sync android`)**: Succeeded; 5 Android plugins detected (`0.233s`).
- **Vitest (`npx vitest run --maxWorkers=2 --reporter=dot`)**: `56 passed | 1 skipped (57 files)`; `419 passed | 12 skipped (431 tests)`, 0 failures (includes 12 new Phase 9.3 tests in `server/tests/phase93NativeAndroidExperience.test.ts`).
- **EN/HI/TE locale parity**: 8 modules checked, 0 issues.
- **Secret scan**: Clean across `src/`, `server/src/`, `capacitor.config.ts`, `android/app/src/main/java/`, `android/app/src/main/res/`, `android/app/src/main/AndroidManifest.xml`, and `.env.example`.
- **`bun audit`**: 0 critical, 0 high, 4 moderate transitive build/CLI-time advisories (`glob` / `minimatch` via `@capacitor/cli` and `vite-plugin-pwa`).
- **`AppRouter.tsx` `lazyNamed` count**: Preserved at 41.

### Blocked Checks (Container Limitations)

- **JDK / Gradle / Android APK compilation**: Unavailable (`java`, `javac`, `adb` not installed; `JAVA_HOME` and `ANDROID_HOME` unset).
- **Live MongoDB integration tests**: 12 tests skipped (`MONGODB_TEST_URI` not configured).
- **Physical Android device QA**: Hardware back button feel, soft keyboard resizing, splash timing, status bar contrast, and external intent dispatch require verification on an Android device or emulator with JDK/Android SDK installed.

## 8. Deferred Items (Out of Scope for Phase 9.3)

- Native PDF download/sharing plugins
- Native UPI intent plugins
- Push notifications (FCM)
- Offline synchronization / transaction queues
- Release APK/AAB signing and store deployment
