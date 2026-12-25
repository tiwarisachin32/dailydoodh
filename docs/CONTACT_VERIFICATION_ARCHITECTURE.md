# DailyDoodh — Contact Verification Architecture (Phase 9.7.1A)

- **Status**: **Architecture & Documentation Only** — No dependencies installed, no auth modified, no indexes created, no rollout flags enabled, no production data changed, no deployment performed.
- **Scope**: Mobile OTP verification, optional email verification, secure email verification links, password recovery, and contact-change reverification for **Shop Owners (`SHOP_OWNER`)**, **Employees (`DELIVERY_EMPLOYEE`)**, and **Customers (`CUSTOMER`)**.
- **Existing Identity Guarantee**: `User` (`_id`, `mobile`, `email`, `shopId`, `tokenVersion`) and shop-scoped `Customer` (`_id`, `shopId`, `mobile`, `portalTokenVersion`) remain the authoritative account identities. **Zero automatic account merging** and **zero forced lockout of existing unverified accounts**.

---

## 1. Current Baseline & Rollout Principles

From inspection of `server/src/models/User.ts` and `server/src/models/Customer.ts`:
- `User` has unique `mobile` and sparse unique `email`, plus `tokenVersion` and `mustChangePassword` — no verification metadata yet.
- `Customer` has `mobile`, optional `email`, `whatsappNumber`, `alternateMobile`, and sparse portal auth fields (`portalAccessStatus`, `portalTokenVersion`, `unique_enabled_portal_mobile_per_shop` partial unique index) — no verification metadata yet.
- Neither `User` nor `Customer` stores OTPs or verification tokens.

### Independent Disabled-by-Default Rollout Flags

| Env Flag | Default | Purpose |
|---|---|---|
| `ENABLE_CONTACT_VERIFICATION` | `false` | Master gate for verification status fields, profile badges, and verification APIs. When `false`, zero writes to verification collections and existing auth behaves identically. |
| `ENABLE_MOBILE_OTP_VERIFICATION` | `false` | Enables SMS/OTP send & verify endpoints (requires configured SMS adapter). |
| `REQUIRE_VERIFIED_MOBILE_FOR_NEW_CUSTOMER_PORTAL` | `false` | Enforces mobile OTP verification **only for newly activated customer portal accounts** (`portalActivatedAt >= rolloutCutoffAt`). Never locks out pre-existing active customers. |
| `ENABLE_EMAIL_VERIFICATION` | `false` | Enables optional email verification links (shop owners, employees, customers). |
| `ENABLE_PASSWORD_RECOVERY` | `false` | Enables self-service forgot-password / reset-password via verified mobile OTP or verified email link. |

*Note*: Provider API keys (`RESEND_API_KEY`, `MSG91_AUTH_KEY`, etc.) must live strictly in server-side `process.env` — never `VITE_`-prefixed and never committed to git.

---

## 2. Policy Rules by Role

| Role | Mobile Verification | Email Verification | Password Recovery | Contact Change |
|---|---|---|---|---|
| **Shop Owner (`SHOP_OWNER`)** | Recommended at rollout; grace-period prompt for existing owners (no hard lockout) | Optional (strongly recommended for account recovery & billing notices) | Verified mobile OTP **or** verified email link | Requires verifying **new** mobile/email before replacing stored value; notifies old contact (in-app/email if verified) |
| **Employee (`DELIVERY_EMPLOYEE`)** | Recommended; optional owner-assisted verification fallback during pilot | Optional | Verified mobile OTP, verified email link, **or** existing owner reset flow | New mobile/email stays pending until OTP/link verified; owner alerted via audit log & notification |
| **Customer (`CUSTOMER`)** | **Mandatory for newly activated portal accounts** once `REQUIRE_VERIFIED_MOBILE_FOR_NEW_CUSTOMER_PORTAL=true`; existing active customers grandfathered with non-blocking prompt | **Strictly optional** (many local dairy customers operate mobile-only) | Verified mobile OTP **or** verified email link (if verified); falls back to shop-owner temp-password reset | New mobile/email verified **before** committing; enforces `unique_enabled_portal_mobile_per_shop` and rejects collisions with clear message (no auto-merge) |
| **Platform Admin (`SUPER_ADMIN`)** | Web-only; outside self-service SMS lockout scope | Recommended via Resend | CLI/operator recovery preserved | Manual privileged update |

---

## 3. Proposed Data Models (Additive & Storage-Minimal)

> Do **not** create these fields/collections or indexes in Phase 9.7.1A.

### 3.1 Additive Sparse Fields on `User` and `Customer`

Add **optional, sparse** fields so existing documents remain valid without backfill migrations:

| Field (`User` / `Customer`) | Type | Default | Meaning |
|---|---|---|---|
| `mobileVerified` | `boolean` | `undefined` (treated as `false`) | Whether current `mobile` has passed OTP verification |
| `mobileVerifiedAt` | `Date \| null` | `undefined` | Timestamp of last verified mobile confirmation |
| `mobileVerificationMethod` | `'SMS_OTP' \| 'FIREBASE_PHONE' \| null` | `undefined` | Audit metadata (never stores OTP) |
| `emailVerified` | `boolean` | `undefined` (treated as `false`) | Whether current `email` has passed link verification |
| `emailVerifiedAt` | `Date \| null` | `undefined` | Timestamp of last verified email confirmation |
| `pendingMobile` / `pendingEmail` | `string \| null` | `undefined` | Optional unverified contact awaiting confirmation on contact-change flow (never overwrites active login identifier until verified!) |

### 3.2 `ContactVerificationChallenge` (Short-Lived OTP & Email Token Store)

Unified compact collection for OTPs, email verification links, contact-change confirmations, and password-reset tokens.

| Field | Type | Notes |
|---|---|---|
| `_id` | `ObjectId` | Primary key |
| `shopId` | `ObjectId \| null` | Mandatory for `SHOP_OWNER`, `DELIVERY_EMPLOYEE`, `CUSTOMER` |
| `subjectType` | `'USER' \| 'CUSTOMER'` | Mirrors `NativeAuthSession` |
| `subjectId` | `ObjectId \| null` | Bound account ID (nullable only for future Phase 10 public registration) |
| `purpose` | `'MOBILE_VERIFY' \| 'EMAIL_VERIFY' \| 'MOBILE_CHANGE' \| 'EMAIL_CHANGE' \| 'PASSWORD_RESET'` | Single-purpose binding (prevents cross-flow token replay!) |
| `channel` | `'SMS_OTP' \| 'EMAIL_LINK'` | Delivery mechanism |
| `targetHash` | `string` | HMAC-SHA256 of normalized E.164 mobile or lowercase email (indexed; minimizes raw PII in challenge store) |
| `secretHash` | `string` | **Salted SHA-256 / scrypt hash** of 6-digit OTP or 32-byte URL-safe random token (`select: false`). **Never store plaintext OTP or raw token.** |
| `attemptCount` | `number` | Incremented atomically via `$inc` on every failed verify check |
| `maxAttempts` | `number` | `5` for SMS OTP; `1` successful use for email link (3 invalid checks max) |
| `resendCount` | `number` | Max `3` resends per 30-min rolling window |
| `lastSentAt` | `Date` | Enforces resend cooldown |
| `consumedAt` | `Date \| null` | Single-use enforcement (atomic `findOneAndUpdate({ consumedAt: null })`) |
| `providerRef` | `string \| null` | Provider message ID only (bounded ≤ 80 chars, never message body/OTP) |
| `expiresAt` | `Date` | **TTL (`expireAfterSeconds: 0`)**: OTP = **5 min**; Email verify link = **24 hr**; Password reset link = **30 min**; Reset grant token = **10 min** |
| `createdAt` | `Date` | Audit timestamp |

**Indexes (future phase):**
1. `{ subjectType: 1, subjectId: 1, purpose: 1, consumedAt: 1 }` — Active challenge lookup & invalidation.
2. `{ targetHash: 1, purpose: 1, createdAt: -1 }` — Abuse & rate-limit accounting.
3. `{ expiresAt: 1 }` — **TTL (`expireAfterSeconds: 0`)** so MongoDB stays tiny automatically.

### 3.3 `VerificationRateLimitBucket` (Optional Multi-Instance Safe Limiter)

Or reuse `express-rate-limit` for in-process protection + MongoDB TTL counters when horizontal scaling is introduced:
- Per-IP limit (prevents SMS pumping / enumeration).
- Per-`targetHash` limit (max `3` OTPs / 30 min, max `10` OTPs / 24 hr).
- Per-account limit (`subjectId`).

---

## 4. Security Controls & Anti-Abuse Design

| Control | Concrete Specification |
|---|---|
| **OTP Generation** | `crypto.randomInt(100000, 1000000)` (CSPRNG 6-digit numeric). Never `Math.random()`. |
| **Email Token Generation** | `crypto.randomBytes(32).toString('base64url')` (256-bit entropy). Delivered via HTTPS link only; verified via `crypto.timingSafeEqual` on hashed value. |
| **Expiry** | SMS OTP: **5 min**; Email verify link: **24 hr**; Password reset link/token: **30 min** (single-use). |
| **Resend Cooldown** | **60 seconds** minimum between sends for same `(targetHash, purpose)` (HTTP `429` + `Retry-After`). |
| **Attempt Limits** | Max **5** wrong OTP entries per challenge → challenge immediately locked/expired (`consumedAt` or deleted); fresh OTP required after cooldown. |
| **Anti-Enumeration** | Forgot-password & email-verify responses always return a **generic success message** (`"If a matching verified account exists, instructions have been sent."`) with uniform latency so attackers cannot probe registered phone numbers or emails. |
| **Single-Use & Superseded Invalidation** | Issuing a new challenge atomically invalidates prior unconsumed challenges for the same `(subjectType, subjectId, purpose)`. |
| **Password Reset Session Revocation** | Completing a password reset increments `tokenVersion` / `portalTokenVersion`, revokes **all** `NativeAuthSession` families, and (once Phase 9.7.3 lands) revokes **all** `NotificationDeviceToken` rows. |
| **Contact Change Safety** | Changing mobile/email requires (a) active authenticated session (re-enter current password recommended), (b) verification of the **new** contact first, and (c) unique-constraint check inside the existing scope (`User.mobile` global / `Customer` per-shop portal). Never merges accounts or transfers financial history. |
| **Logging & PII Hygiene** | **Never log** OTPs, raw email tokens, reset links, Authorization headers, or unmasked phone/email values. Mask targets in audit logs (e.g., `+91******3210`, `a***@example.com`). Redact query string tokens in HTTP access logs (`POST` verification body preferred over long-lived `GET` redirects where possible). |
| **No Client-Side OTP Truth** | Server always verifies OTP/token or Firebase ID token (`verifyIdToken` server-side checking `phone_number`, `aud`, `iss`, `exp`, `auth_time` freshness). Client flags like `verified: true` are never trusted. |

---

## 5. Proposed API Endpoints

Role-scoped authenticated endpoints reuse existing `authenticate`, `requireRoles`, `requireTenantScope`, and `csrfProtection`. Public recovery/link endpoints apply strict IP + target rate limits and anti-enumeration responses.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/{shop\|employee\|customer}/profile/verification-status` | Authenticated | Return `{ mobile, mobileVerified, mobileVerifiedAt, email, emailVerified, emailVerifiedAt, pendingMobile, pendingEmail }` (masked/own-account only). |
| `POST` | `/api/{shop\|employee\|customer}/verification/mobile/send` | Authenticated | Send OTP to own mobile (or `newMobile` for change flow). Enforces cooldown & quotas. |
| `POST` | `/api/{shop\|employee\|customer}/verification/mobile/verify` | Authenticated | Verify 6-digit OTP (or server-verified Firebase ID token if Firebase adapter chosen). Commits `mobileVerified=true` (or swaps `pendingMobile` → `mobile`). |
| `POST` | `/api/{shop\|employee\|customer}/verification/email/send` | Authenticated | Send verification link to optional own email (or `newEmail`). |
| `POST` | `/api/auth/verification/email/confirm` | Public (token-bound) | Consume single-use hashed email token (`POST` body submitted by SPA `/verify-email` route — prevents email link scanners/prefetchers from consuming `GET` links!). |
| `POST` | `/api/auth/password-recovery/request` | Public (rate-limited) | Accept `{ roleMode: 'staff' \| 'customer', shopCode?, identifier, channel: 'mobile' \| 'email' }`. Generic response. |
| `POST` | `/api/auth/password-recovery/verify-otp` | Public (rate-limited) | Verify mobile OTP and return short-lived (10 min) single-use `resetGrantToken` bound to that account. |
| `POST` | `/api/auth/password-recovery/reset` | Public (grant/link token) | Validate token + new password policy, update `passwordHash`, bump `tokenVersion`/`portalTokenVersion`, revoke native sessions & push tokens. |

---

## 6. Provider Evaluation (India Focus)

| Option | Pricing Snapshot *(Verify Current Pricing Before Purchasing)* | Pros | Limitations & Compliance Notes |
|---|---|---|---|
| **Firebase Phone Auth** *(SMS via Google)* | Historically ~10k free SMS/mo on older plans; **verify current Blaze pay-as-you-go India SMS rates** (~₹0.50–₹0.85+ / SMS depending on region/tier + SMS pumping protection fees). Requires Google Cloud billing enabled. | Built-in reCAPTCHA / Play Integrity SMS-pumping defense, zero DLT registration overhead initially, works well with Android. | Adds **Firebase Auth SDK dependency** on client + `google-services.json`, risk of **auth duality** (must only be used as a *phone proof verifier* exchanging ID token for DailyDoodh's existing JWT — never replace DailyDoodh auth!), strict daily SMS quotas, and India SMS deliverability can occasionally trail local DLT routes. |
| **Indian SMS Providers** *(MSG91 / Fast2SMS / Textlocal / Kaleyra)* | Typically **~₹0.15–₹0.35 per transactional/OTP SMS** in India (volume packs; **verify GST & current slab**). | Lowest unit cost in India, high delivery rate to Indian carriers (Jio/Airtel/Vi), simple REST API (zero client SDK bloat, keeps Android binary tiny), works identically on Web, PWA & Android. | **TRAI DLT Registration Mandatory** in India: Business entity KYC (~₹5,900 one-time / platform-dependent), Sender ID (Header) approval, and exact OTP **template ID** approval before sending to Indian numbers. Must implement own SMS-pumping rate limits. |
| **Resend** *(Transactional Email)* | Free tier typically **~3,000 emails/mo (100/day)**; Pro ~$20/mo (~50k emails/mo) — **verify current pricing**. | Clean modern REST API, zero heavy SDK needed (`fetch` works cleanly), great deliverability with SPF/DKIM/DMARC, simple React/HTML templates. | Requires owning a verified sending domain (`@kachnarsoft.in` or `@dailydoodh.in`) with DNS SPF/DKIM records. 100/day free cap is plenty for pilot, monitor during bulk growth. |

### Recommended Provider Strategy
- **Abstraction Layer**: Define `SmsVerificationAdapter` and `EmailSenderAdapter` interfaces in `server/src/services/verification/` so providers are swappable via env config without touching business logic.
- **Recommended Primary Combination for India Pilot**:
  - **Mobile OTP**: **Indian DLT-compliant SMS provider (e.g., MSG91)** behind `SmsVerificationAdapter` — lower unit cost, full backend control, zero client-side Firebase Auth SDK bloat, and exact compatibility with DailyDoodh's existing JWT/session model. *(Alternative if DLT entity paperwork is not yet complete for a tiny test pilot: Firebase Phone Auth strictly as a server-verified proof token, keeping DailyDoodh JWT as the sole session authority.)*
  - **Email**: **Resend** behind `EmailSenderAdapter` (zero-cost free tier covers pilot comfortably; verify custom domain SPF/DKIM/DMARC).
- **TRAI DLT Compliance Checklist (India SMS)**: Entity registration (PAN/GST/COI), 6-char transactional Header (e.g., `DLYDDH`), pre-approved OTP template in EN (plus HI/TE templates if localized SMS desired — note Unicode SMS halves single-segment char limit from 160 to 70 chars, doubling SMS cost!), and principal-entity ID (PEID) passed on API calls.

---

## 7. Migration Strategy & Phased Implementation

1. **Zero Destructive Migrations**: All new fields on `User` and `Customer` are optional/sparse (`undefined` interpreted as unverified). Existing logins, shop operations, and financial records work unchanged.
2. **Grandfather Existing Users**: Record `CONTACT_VERIFICATION_CUTOFF_AT` when `REQUIRE_VERIFIED_MOBILE_FOR_NEW_CUSTOMER_PORTAL` is first turned on. Accounts activated before the cutoff show a dismissible **"Verify Mobile"** banner — never locked out.
3. **Phased Sequence**:
   - **9.7.2A**: Schema additions (sparse fields + `ContactVerificationChallenge`), adapter interfaces, mock/test adapters, core OTP/link service, rate limits, profile badges (all flags `false`).
   - **9.7.2B**: Integrate Resend email adapter (`ENABLE_EMAIL_VERIFICATION=false`) + public `/verify-email` confirmation page + password recovery endpoints (`ENABLE_PASSWORD_RECOVERY=false`).
   - **9.7.2C**: Complete TRAI DLT registration + integrate chosen SMS provider (`ENABLE_MOBILE_OTP_VERIFICATION=false`), test on real Indian carrier numbers (Jio/Airtel/Vi).
   - **9.7.2D**: Pilot rollout with one shop; optionally enable `REQUIRE_VERIFIED_MOBILE_FOR_NEW_CUSTOMER_PORTAL=true` **only** for newly activated customer accounts.
4. **Future Phase 10 Compatibility**: `ContactVerificationChallenge` supports `subjectId: null` so future public marketplace registration (mobile OTP → create `GlobalCustomerIdentity` → verified linking to existing shop `Customer`) reuses the exact same OTP security engine.
