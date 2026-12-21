# DailyDoodh — Android Device Acceptance Checklist (Phase 9.5.1)

This checklist clearly separates **automated verification already run in this container** from **manual physical-device QA required after compiling the APK in Android Studio on Windows**.

## Part A — Automated Verification Completed (Container)

Already verified automatically via CI-equivalent commands in Phase 9.5.1:
- Vite production build (`dist/`), TypeScript 5.9.3 frontend + backend typecheck
- Capacitor Android sync (`npx cap sync android`) detecting all 9 pinned Capacitor 8 plugins
- Vitest regression suite covering auth, cookies, native token rotation/reuse detection, hardware back priority, exit guard, overlay stack, external URL safety, filename sanitization, MIME/size validation, temp file cleanup/leases, strict UPI validation (`no am`, read-only), WhatsApp URL validation, manifest/permission audits, and rollout flag defaults
- EN/HI/TE locale parity across all 8 modules
- Secret scan and `bun audit`

> **Not verified automatically (blocked here):** Gradle/APK compilation, Android Keystore runtime encryption/decryption, WebView cookie persistence, `FileProvider` sharing intents, soft-keyboard viewport behavior, WhatsApp/UPI app switching, and real-device rendering.

---

## Part B — Physical Android Device Acceptance (Manual QA)

Test on at least one **Android 10+** device and one **Android 11+** device using a non-production / staging backend (`VITE_API_BASE_URL=https://...`).

### 1. Authentication & Session Safety (All Roles)

| Role | Check | Expected Result | Pass / Fail |
| --- | --- | --- | --- |
| Shop Owner | Sign in (cookie mode, default) | Navigates to `/shop`; survives app restart and foreground resume | [ ] |
| Delivery Employee | Sign in (cookie mode) | Navigates to `/employee`; cannot access `/shop` or `/admin` routes | [ ] |
| Customer | Sign in (cookie mode, flag enabled on staging only) | Navigates to `/customer`; forced password change works on first login | [ ] |
| Super Admin | Attempt native mobile auth | Restricted on native mobile auth flow (web-only policy preserved) | [ ] |
| Shop Owner / Employee / Customer | Gated native auth mode (`ENABLE_NATIVE_MOBILE_AUTH=true` & `VITE_ANDROID_AUTH_MODE=token` on staging only) | Refresh token stored encrypted in Android Keystore; access token kept in memory only; logout revokes session server-side and wipes Keystore | [ ] |
| All | Session expiration / password change on another device | Next API call or foreground resume signs user out cleanly and clears overlays + navigation history | [ ] |
| All | Transient network outage | Active valid session is **not** wiped merely because the device loses connectivity | [ ] |

### 2. Core Workflows

- **Customer requests & approvals**:
  - Customer submits skip / quantity change / vacation request from My Milk or Calendar.
  - Shop Owner sees pending request, reviews server-calculated price impact, approves or rejects with reason.
  - Cutoff / auto-approval policy behaves as configured.
- **Delivery operations**:
  - Employee sees approved changes on daily route/list.
  - Employee records actual delivery / fulfilment and verifies totals update accurately.
- **Monthly billing & payment history**:
  - Shop Owner views invoices, records/views payments and refunds, checks account statements.
  - Customer views Bills tab: outstanding dues, latest invoice, provisional charges, advance balance, payments, refunds are clearly distinguished.

### 3. Native PDF, Downloads & Sharing

- **Shop Owner**: Open monthly invoice PDF, payment receipt PDF, refund receipt PDF, and customer account statement PDF.
  - Verify no broken/blank inline `<iframe>` appears.
  - **View in PDF App** opens external reader via `content://` URI (no raw private file path exposed).
  - **Share Document** opens Android share sheet cleanly.
  - **Save to Device** saves to `Documents/DailyDoodh/` with sanitized filename and `.pdf` extension.
- **Customer**: Repeat View / Share / Save for own invoice PDF, payment receipt PDF, refund receipt PDF, and statement PDF.
- **Bulk ZIP & CSV**: Download bulk invoice ZIP and CSV reports; confirm valid filenames and openable contents.
- **Shop UPI QR PNG**: Save and Share shop UPI QR PNG; confirm valid image without `am` parameter.
- **Error states**: Test offline mode, missing PDF viewer app, and expired session; verify localized EN/HI/TE error messages appear cleanly.
- **Temp cleanup**: Share a PDF, background and resume the app; active share succeeds and expired cache files (>30 min) are pruned.

### 4. WhatsApp & UPI Handoff

- **WhatsApp**:
  - Open WhatsApp Share modal for an invoice/receipt/statement.
  - Tap **Open WhatsApp** — opens conversation with normalized number and prefilled message (**not** auto-sent, no delivery confirmation claimed).
  - Tap **Share PDF** — attaches authenticated PDF via Android share sheet.
  - Test on a device/profile without WhatsApp — shows copy-message / Share PDF fallback.
- **UPI**:
  - Tap **Open UPI App** on Customer Bills.
  - Confirm UPI app/chooser opens with fixed shop `pa`, `pn`, and `cu=INR` (**no** prefilled `am` amount).
  - Cancel or return to DailyDoodh — shows unverified-payment reminder; **no** payment, invoice, allocation, or ledger entry is created.
  - Test without a UPI app installed — displays manual copy-UPI-ID fallback.

### 5. Navigation, Keyboard, Network & Lifecycle

- **Hardware back button priority**:
  1. Dismisses open dialog / modal / menu first.
  2. Goes back to previous authorized screen in stack.
  3. Returns to role home screen if history stack is empty.
  4. On home screen, shows localized toast `"Press back again to exit"` and exits only on second press within 2 seconds.
  5. After logout, pressing Back **never** navigates back to authenticated pages.
- **Keyboard & insets**:
  - Status bar is `#193E52` with light icons and does not overlap header content.
  - Opening soft keyboard on login, request forms, and payment modals scrolls focused inputs above the keyboard without duplicate bottom padding.
  - Bottom navigation touch targets are `>= 44px` tall.
- **Network transitions**:
  - Toggle Airplane mode off/on; verify localized offline and reconnecting banners appear without flickering.
  - Active read-only views refresh after reconnect; **no** financial/operational mutations replay automatically.
- **Splash & slow backend**:
  - Splash screen (`#F8F1E3`) fades smoothly into app without hanging indefinitely; slow startup shows reload recovery card after 12 seconds.

### 6. Localization & Visual QA (EN / HI / TE)

- Switch language across **English**, **Hindi (हिंदी)**, and **Telugu (తెలుగు)**.
- Verify bottom navigation labels truncate cleanly without overflowing or clipping.
- Verify offline banners, exit toast, native PDF card, WhatsApp unavailable fallback, and UPI notices render clearly in all three scripts.
- Verify **Web/PWA** regression in desktop and mobile browsers (inline PDF `<iframe>` preview, A4 print, `<a download>`, standard `https://wa.me/` link).

### 7. Sign-off Record

- Device model & Android version: `____________________`
- APK version / build date: `____________________`
- Backend environment tested: `____________________`
- Tested by / date: `____________________`
- Blocking issues found: `____________________`
