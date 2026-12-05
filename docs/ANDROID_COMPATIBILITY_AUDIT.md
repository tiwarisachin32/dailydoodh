# DailyDoodh — Android & Capacitor Compatibility Audit (Read-Only Assessment)

**Scope**: Read-only readiness audit for wrapping the existing DailyDoodh React SPA in Capacitor Android after web MVP deployment. No Capacitor packages were installed, no Android project was generated, and web security/auth architecture was left intact.

---

## 1. API Base URL & Network Requests
- **Current State**: Every frontend network call uses relative `/api/...` paths (`src/services/apiClient.ts`, `src/services/financeApi.ts`, `src/services/shopApi.ts`, `src/services/customerApi.ts`), which assumes frontend HTML and backend `/api` share the same origin.
- **Capacitor Impact**: Inside a packaged Capacitor Android bundle, local static files are served from `https://localhost` (`androidScheme: 'https'`) or `http://localhost`, so relative `/api/...` calls would target the local WebView asset server instead of the production API host.
- **Required Future Change**: Introduce a centralized `buildApiUrl(path)` helper in `src/services/apiClient.ts` driven by `import.meta.env.VITE_API_BASE_URL` (empty `''` on web so same-origin `/api/...` stays unchanged; `https://api-or-app.yourdomain.com` when building the Capacitor Android bundle), and update the direct `fetch('/api/...')` calls in `shopApi.ts`, `customerApi.ts`, and `financeApi.ts` to use it.

## 2. Authentication Cookies, SameSite & Origin Handling
- **Current State**: Backend issues `HttpOnly`, `Secure`, `SameSite=None`, `Partitioned=true` cookies over HTTPS (`server/src/controllers/authController.ts`), enforces `X-Requested-With: DailyDoodh` + `Origin` matching against `CORS_ORIGINS` (`server/src/middleware/csrf.ts`), and `server/src/config/env.ts` parses `CORS_ORIGINS` via `new URL(origin).origin`.
- **Capacitor Impact**:
  1. `new URL('capacitor://localhost').origin` evaluates to the string `'null'` in Node 22, so non-HTTP schemes cannot be added cleanly to `CORS_ORIGINS` without explicit scheme validation.
  2. Using Capacitor's recommended `server.androidScheme: 'https'` gives the WebView origin `https://localhost`, which `new URL('https://localhost').origin` parses cleanly as `https://localhost`.
  3. Cross-site third-party cookie restrictions and `Partitioned` (`CHIPS`) behavior in Android WebView between `https://localhost` and `https://your-domain.com` can block or drop `HttpOnly` cookies unless either:
     - Capacitor loads the hosted HTTPS app origin directly / shares site (`https://app.yourdomain.com`), OR
     - Capacitor uses `@capacitor/http` / native CookieManager bridging / a future scoped native Bearer-token transport opt-in.
- **Required Future Change**: Decide during Capacitor phase between (a) `androidScheme: 'https'` + `https://localhost` added explicitly in `CORS_ORIGINS` with native CookieManager / Capacitor HTTP validation across Android 10–15 WebViews, or (b) additive Bearer header support for native mobile clients behind explicit mobile client flags, without relaxing web `HttpOnly` + CSRF protections.

## 3. PDF Preview, Download & Printing (`DocumentPdfPreviewModal.tsx` & `financeApi.ts`)
- **Current State**:
  - `DocumentPdfPreviewModal.tsx` creates a `URL.createObjectURL(blob)` URL and renders `<iframe src={blobUrl} />` + `frameWin.print()` + `<a download={filename}>`.
  - `financeApi.ts` and `customerApi.ts` trigger file downloads via synthetic `<a href={blobUrl} download={filename}>.click()`.
- **Capacitor Impact**:
  - **High-priority blocker on Android WebView**: Android System WebView does **not** have Chromium's built-in desktop PDF viewer plugin, so `<iframe src="blob:...">` renders blank or triggers an unhandled download prompt.
  - `<a download="...blob:...">` does not natively save to Android `Downloads/` or open a system PDF viewer inside WebView without a custom `DownloadListener` or Capacitor plugins.
  - `iframe.contentWindow.print()` on an empty/unsupported PDF iframe fails silently or falls back to `window.print()` (printing the modal backdrop rather than the PDF!).
- **Required Future Change**: Detect Capacitor native runtime (`Capacitor.isNativePlatform()`), write fetched PDF `Blob` to cache via `@capacitor/filesystem`, open/share via `@capacitor/share` or native Android FileProvider intent / PDF viewer (`pdfjs-dist` canvas preview or native viewer), and wire native Android print adapter (`PrintManager`) or PDF share for A4 printing.

## 4. WhatsApp Deep Links & Web Share API (`WhatsAppShareModal.tsx`)
- **Current State**:
  - `Open WhatsApp` renders `<a href="https://wa.me/..." target="_blank" rel="noopener noreferrer">`.
  - `Share PDF via Device` checks `navigator.canShare({ files: [pdfFile] })` and calls `navigator.share({ files: [pdfFile], text, title })`.
- **Capacitor Impact**:
  - Android WebView intercepts `<a target="_blank" href="https://wa.me/...">` inside the WebView unless `shouldOverrideUrlLoading` / `@capacitor/browser` or native `AppLauncher` routes `wa.me` / `whatsapp://` links to the external WhatsApp app.
  - Android WebView often returns `false` or throws `NotAllowedError` for `navigator.canShare({ files })` on WebView `blob:`-backed `File` objects.
- **Required Future Change**: In Capacitor builds, route `https://wa.me/...` via `@capacitor/app-launcher` or external Intent so Android opens WhatsApp directly, and back `Share PDF via Device` with `@capacitor/filesystem` + `@capacitor/share` (sharing a cached `file://` / `content://` PDF URI natively to WhatsApp or Android share sheet).

## 5. UPI QR Links (`upi://pay?...`)
- **Current State**: UPI QR codes encode `upi://pay?pa=...&pn=...&cu=INR` inside local PNG images (`ShopSettingsPage.tsx` and PDFs).
- **Capacitor Impact**: Fully compatible inside images and PDFs. If a clickable "Open UPI App" button is ever added later on Android, it will need Android `<queries>` intent filtering in `AndroidManifest.xml` for `upi://`.

## 6. Responsive Layout, Viewport, Keyboard & Safe Areas
- **Current State**:
  - `index.html` already includes `viewport-fit=cover` and `<meta name="theme-color" content="#193E52" />`.
  - `src/index.css` defines `.pb-safe { padding-bottom: env(safe-area-inset-bottom, 0px); }` used on the fixed mobile bottom nav bar in `AppShell.tsx`.
  - Mobile layout uses sticky 56px top bar + fixed bottom bar (`<= 5` ergonomic targets, min `44px` hit areas).
- **Capacitor Impact**:
  - Edge-to-edge Android 15 (`SDK 35`) status-bar / gesture-bar insets require `pt-safe` on sticky top header (`AppShell.tsx`) in addition to `.pb-safe` on the bottom nav, plus `@capacitor/status-bar` configuration.
  - Modals (`DocumentPdfPreviewModal.tsx`, `WhatsAppShareModal.tsx`, `PaymentFormModal.tsx`) use `h-[92vh]` — switching to `dvh` (`max-h-[92dvh]`) prevents the Android soft keyboard from clipping modal inputs/footers when open.

## 7. Navigation & Android Hardware Back Button
- **Current State**: React Router `<BrowserRouter>` handles nested routes and modals via React state (`useState`) without URL history entries or `popstate`/`backButton` listeners.
- **Capacitor Impact**: Pressing the Android hardware/gesture Back button inside Capacitor defaults to exiting the app immediately unless intercepted via `@capacitor/app` `App.addListener('backButton', ...)`.
- **Required Future Change**: Register a Capacitor `backButton` handler in `AppRouter` / root shell that closes open modals first, navigates `navigate(-1)` when browser history depth > 0, and prompts/minimizes cleanly at the dashboard root route instead of exiting abruptly.

## 8. Offline & Network Error Handling
- **Current State**: `apiRequest` + React Query propagate clear user-facing errors on failed requests (`LoginPage.tsx` health banner, modal `Retry` buttons in `DocumentPdfPreviewModal.tsx` / `WhatsAppShareModal.tsx`). Service worker caching is not registered yet (`manifest.webmanifest` is present).
- **Capacitor Impact**: Delivery employees in low-signal residential areas will encounter intermittent network drops (`TypeError: Failed to fetch`).
- **Required Future Change**: Add a lightweight `@capacitor/network` online/offline banner + graceful fetch error message mapping (`Failed to fetch` -> `"No internet connection. Check your mobile data and tap Retry."`) and ensure idempotency keys (`operationId`) remain preserved across retries (backend financial endpoints already enforce `operationId` idempotency!).

---

## Summary of Pre-Capacitor Readiness
| Area | Web Production Status | Future Capacitor Effort |
|---|---|---|
| Backend API & Data Model | Ready (no changes needed except `CORS_ORIGINS` / cookie policy decision) | Low |
| Frontend API Client | Uses relative `/api/*` in 4 service files | Low (`VITE_API_BASE_URL` prefix) |
| PDF Preview / Print / Download | Works in desktop/mobile browsers | Medium (`@capacitor/filesystem` + `@capacitor/share` / PDF renderer) |
| WhatsApp Share | Works in mobile browsers | Low–Medium (`AppLauncher` + native file share) |
| Mobile UI / Safe Areas / Back Button | Responsive 5-tab mobile nav ready | Low (`backButton`, `dvh`, top safe area) |
