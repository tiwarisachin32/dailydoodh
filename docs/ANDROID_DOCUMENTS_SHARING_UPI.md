# DailyDoodh — Native PDF, WhatsApp and UPI Integration (Phase 9.4)

Phase 9.4 adds secure native Android document handling, FileProvider sharing, WhatsApp conversation handoff, and fixed-UPI payment app launching on top of Phase 9.1 (Capacitor `8.7.1`), Phase 9.2 (opt-in native auth), and Phase 9.3 (native mobile UX), while keeping Web/PWA behavior unchanged and all five rollout flags disabled by default.

## 1. Pinned Official Capacitor 8 Plugins

Four official Capacitor 8 plugins were added and pinned alongside `@capacitor/core@8.7.1`, `@capacitor/cli@8.7.1`, and `@capacitor/android@8.7.1` (9 total Android plugins synced):

| Plugin | Pinned Version | Purpose |
| --- | --- | --- |
| `@capacitor/filesystem` | `8.1.6` | App-private `Directory.Cache` temp files, scoped `Directory.Documents` saves, and TTL cleanup |
| `@capacitor/share` | `8.0.3` | Android share sheet / viewer handoff via secure `FileProvider` content URIs |
| `@capacitor/app-launcher` | `8.0.1` | Launching compatible UPI apps (`upi://pay`) and WhatsApp (`https://wa.me/...`) |
| `@capacitor/browser` | `8.0.5` | Fallback external browser handoff for validated `https://wa.me/...` links |

(Existing Phase 9.3 plugins retained: `@capacitor/app@8.1.2`, `@capacitor/keyboard@8.0.6`, `@capacitor/network@8.0.1`, `@capacitor/splash-screen@8.0.2`, `@capacitor/status-bar@8.0.4`.)

## 2. Authenticated Document Handling (`src/services/nativeDocumentService.ts`)

Covers monthly invoice PDFs, payment and refund receipt PDFs, customer account statement PDFs, bulk invoice ZIP archives and combined PDFs, authorized CSV reports, and shop UPI QR PNG images.

- **Auth & tenant safety**: Reuses existing authenticated API clients (`customerApi`, `financeApi`, `shopApi`, `customerPortalApi`) with cookie or Bearer headers—never putting tokens in query strings or creating public document links.
- **Response validation**: Enforces MIME type allowlists, non-empty payloads, `Content-Length` pre-checks, and bounded maximum sizes (`PDF`: 20 MB, `ZIP`: 50 MB, `CSV`: 15 MB, `PNG`: 5 MB).
- **Filename sanitization**: Strips POSIX/Windows path segments, traversal dots (`..`), null bytes, control characters, and leading dotfiles; restricts characters to `[A-Za-z0-9._-]`; caps length at `120`; enforces expected extension (`.pdf`, `.zip`, `.csv`, `.png`). Supports RFC 5987 `filename*` headers.
- **App-private storage & cleanup**: Uses `Directory.Cache` (`dailydoodh-docs/<epochMs>-<safeName>`) with chunked base64 encoding to bound memory usage. Reference-counted leases prevent `cleanupExpiredTempDocuments()` (30-minute TTL, invoked on native startup, foreground resume, and writes) from deleting files currently open in share/view sheets.
- **Device saving**: On Android, saves to app-scoped `Documents/DailyDoodh/<safeName>` (no broad storage permission required), falling back to the share sheet if unavailable. On Web/PWA, preserves standard `<a download>` behavior.

## 3. Native PDF Experience

- Replaced unsupported Android WebView `<iframe src="blob:...">` rendering in both `DocumentPdfPreviewModal.tsx` (shop owner/staff invoices, receipts, statements) and `CustomerBillsPage.tsx` (customer portal invoices, receipts, statements) with a native mobile card offering **View in PDF App**, **View / Share**, and **Save to Device** actions.
- Gracefully handles missing viewer/share apps, offline states, failed downloads, and expired sessions with localized EN/HI/TE feedback.
- Preserves existing browser `<iframe>` preview and A4 print behavior on Web/PWA.

## 4. WhatsApp Integration (`src/services/nativeExternalHandoff.ts` & `WhatsAppShareModal.tsx`)

- Reuses server-prepared templates and normalized international customer mobile numbers (`https://wa.me/<digits>?text=<encoded>`).
- Validates protocol (`https:`), exact host (`wa.me`), digit format, and non-empty message (capped at 2,000 chars).
- On Android, supports opening WhatsApp via `AppLauncher` with `Browser` fallback and sharing authenticated PDFs via `FileProvider` content URIs.
- Displays an honest unavailable fallback directing staff to copy the message or use Share PDF if WhatsApp is unavailable.
- Never sends messages automatically or claims delivery confirmation.

## 5. UPI Integration (`src/services/nativeExternalHandoff.ts`, `CustomerBillsPage.tsx`, `UpiPaymentQrSection.tsx`)

- Reuses fixed shop-specific UPI QR configuration.
- `validateUpiPayUri()` requires `upi://pay?`, valid `pa`, and `cu=INR`; preserves sanitized `pn`; **strictly rejects** `am` (amount), unknown/injected query parameters, unsafe characters/markup, and non-UPI schemes.
- On Android, opens compatible UPI apps via `AppLauncher.openUrl()`. Shows localized EN/HI/TE notices when no UPI app is available or when returning to DailyDoodh.
- **Read-only guarantee**: Never interprets app return, intent results, or QR scanning as verified payment. Contains zero calls to payment, invoice, allocation, or ledger APIs.
- Added **Share QR** on `UpiPaymentQrSection.tsx` for sharing the authenticated shop UPI QR PNG via the native share sheet.

## 6. Permissions, FileProvider & Rollout Defaults

- `android/app/src/main/AndroidManifest.xml`:
  - Requests **only** `android.permission.INTERNET` (zero `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `MANAGE_EXTERNAL_STORAGE`, or `READ_MEDIA_*` permissions).
  - Preserves `android:allowBackup="false"` and `android:usesCleartextTraffic="false"`.
  - Adds minimal Android 11+ `<queries>` entries solely for `upi://pay`, `application/pdf` `ACTION_VIEW`, `com.whatsapp`, and `com.whatsapp.w4b`.
- `android/app/src/main/res/xml/file_paths.xml`:
  - Adds `<cache-path name="dailydoodh_shared_docs" path="dailydoodh-docs/" />` scoped strictly to temporary shared documents.
- Rollout defaults in `.env.example`: all five flags remain `false` (`ENABLE_ADMIN_BOOTSTRAP`, `ENABLE_STORE_PICKUP_SUBSCRIPTIONS`, `ENABLE_POS_SALES`, `ENABLE_CUSTOMER_PORTAL`, `ENABLE_NATIVE_MOBILE_AUTH`), `VITE_ANDROID_AUTH_MODE=cookie`, `VITE_API_BASE_URL=`, `MONGODB_DB_NAME=dailydoodh`.
- No additional primary navigation items were added; `AppRouter.tsx` `lazyNamed` count remains `41`.

## 7. Verification Results

- **Production build (`compile_applet`)**: Succeeded.
- **TypeScript 5.9.3 typecheck (`lint_applet`)**: Passed (frontend and backend, 0 errors).
- **Capacitor sync (`npx cap sync android`)**: Succeeded; 9 Android plugins detected.
- **Vitest**: Full suite run passed all 419 baseline tests plus 14 new Phase 9.4 tests (433 passed, 12 live MongoDB integration tests skipped, 0 failures; `server/tests/phase94NativeDocumentsSharingUpi.test.ts` 14/14 passing after `EMPTY_URI` refinement).
- **EN/HI/TE locale parity**: 8 modules checked, 0 issues (`nativeDocs`, `nativeWhatsApp`, `nativeUpi` added across all three locales).
- **Secret scan**: Clean across `src/`, `server/src/`, `capacitor.config.ts`, `android/app/src/main/java/`, `android/app/src/main/res/`, `android/app/src/main/AndroidManifest.xml`, and `.env.example`.
- **`bun audit`**: 0 critical, 0 high, 4 moderate transitive build/CLI-time advisories (`glob` / `minimatch` via `@capacitor/cli` and `vite-plugin-pwa`).

### Blocked Checks (Container Limitations)

- **JDK / Gradle / Android APK compilation**: Unavailable (`java`, `javac`, `adb` not found; `JAVA_HOME` and `ANDROID_HOME` unset).
- **Live MongoDB integration tests**: 12 tests skipped (`MONGODB_TEST_URI` not configured).
- **Physical Android device QA**: Not runnable in this container.

## 8. Android Device Acceptance Steps

Run on a physical Android device (Android 10+ and Android 11+ recommended) after building via Android Studio / Gradle:

1. **PDF viewing, sharing & saving**: Open an invoice PDF, payment receipt, refund receipt, and account statement as both Shop Owner and Customer. Verify the native card appears (no broken blank iframe), **View in PDF App** opens a reader via `content://` URI, **Share Document** attaches the PDF without leaking private paths or auth tokens, and **Save to Device** writes to `Documents/DailyDoodh/`.
2. **Missing PDF viewer / offline**: Test in Airplane mode and with no PDF viewer installed; confirm localized EN/HI/TE error/fallback messages appear cleanly.
3. **Bulk ZIP & CSV exports**: Download bulk invoice ZIP and CSV reports; confirm valid filenames and extensions in `Documents/DailyDoodh/`.
4. **Shop UPI QR image**: Save and Share the shop UPI QR PNG; verify the image opens cleanly and preserves the fixed QR.
5. **WhatsApp handoff**: Open a customer WhatsApp share modal; verify **Open WhatsApp** launches WhatsApp with the prefilled message (not auto-sent), **Share PDF** attaches the PDF via the Android share sheet, and missing-WhatsApp devices show the copy/share fallback.
6. **UPI app handoff**: Tap **Open UPI App** on Customer Bills; confirm the UPI chooser/app opens with fixed `pa`, `pn`, and `cu=INR` (no pre-filled amount), cancelling or returning to DailyDoodh shows the unverified-payment reminder, and **no** payment/ledger record is created.
7. **Temp cleanup**: Share a PDF, background and resume the app; verify active sharing is unaffected and expired files older than 30 minutes are removed from app cache.
8. **Web/PWA regression**: Confirm desktop/mobile browsers still display inline PDF `<iframe>` previews, A4 printing, normal `<a download>` saves, and standard `https://wa.me/` links.

## 9. Deferred (Out of Scope for Phase 9.4)

- Payment gateway integrations / automated UPI verification
- Push notifications (FCM)
- Offline synchronization / transaction queues
- Release APK/AAB signing and Play Store publishing
