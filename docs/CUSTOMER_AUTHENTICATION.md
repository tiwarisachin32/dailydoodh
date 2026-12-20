# DailyDoodh — Customer Authentication & Account Linking (Phase 8.15.1 / 8.15.1.2)

## Overview

Phase 8.15.1 introduces secure, owner-assisted customer login (`CUSTOMER` role) linked directly to existing `Customer` records and `Shop` tenants without altering existing staff accounts, historical financial records, or non-portal customers.

## Rollout Safety Gate

- Environment variable: `ENABLE_CUSTOMER_PORTAL=false` (disabled by default in `.env.example` and production).
- When disabled:
  - `GET /api/health` reports `data.features.customerPortalEnabled: false`.
  - Customer login (`POST /api/auth/customer/login`), portal profile (`GET /api/customer/profile`), enable, reset-password, and reactivate endpoints return `403 CUSTOMER_PORTAL_DISABLED`.
  - Existing `authenticate` middleware rejects `CUSTOMER` session tokens with `403 CUSTOMER_PORTAL_DISABLED`.
  - **Emergency suspension remains available**: authorized Shop Owners can still suspend customer portal access (`POST /api/shop/customers/:id/portal-access/suspend`) even while the rollout flag is off.
  - All staff (`SUPER_ADMIN`, `SHOP_OWNER`, `DELIVERY_EMPLOYEE`) flows remain unaffected.
- Other rollout flags remain unchanged and disabled:
  - `ENABLE_ADMIN_BOOTSTRAP=false`
  - `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`
  - `ENABLE_POS_SALES=false`
  - `MONGODB_DB_NAME=dailydoodh`

## Zero-Migration Architecture & Multi-Shop Isolation

The existing `users` collection enforces a globally unique `{ mobile: 1 }` index. To preserve zero-migration safety and support customers who buy from multiple shops with the same mobile number, customer portal authentication uses **sparse optional fields directly on `Customer`**:

- `portalAccessStatus`: `NOT_ENABLED` | `ACTIVATION_PENDING` | `ACTIVE` | `SUSPENDED`
- `portalPasswordHash` (`select: false`, stripped from `toJSON()` and `toObject()`)
- `portalMustChangePassword`
- `portalTokenVersion`
- `portalEnabledAt`, `portalEnabledBy`, `portalActivatedAt`, `portalLastLoginAt`
- `portalSuspendedAt`, `portalSuspendedBy`, `portalSuspendedReason`
- `portalPreferredLocale`

### Database-Enforced Uniqueness & Concurrency Safety

- Partial unique index on `Customer`: `unique_enabled_portal_mobile_per_shop` on `{ shopId: 1, mobile: 1 }` filtered to `portalAccessStatus` in `['ACTIVATION_PENDING', 'ACTIVE', 'SUSPENDED']`.
- Existing customers without portal login (`portalAccessStatus` omitted/undefined) are completely ignored by this index—zero migration required and no impact on duplicate non-portal mobile numbers.
- Activation uses an atomic conditional `findOneAndUpdate` (`$inc: { portalTokenVersion: 1 }`), preventing concurrent double-activation or credential overwrite; duplicate-key `11000` errors translate cleanly to `409 PORTAL_MOBILE_ALREADY_LINKED`.

### Multi-Shop Rules

- Customers sign in using **Shop Code + Mobile Number + Password**.
- Shop codes are trimmed and uppercased; Indian mobile numbers are normalized (handling spaces and `+91` prefixes).
- The same mobile number may hold separate customer logins at different shops (and may coexist with a staff user's mobile).
- Within a single shop, duplicate enabled portal logins sharing the same mobile number are rejected with `409 PORTAL_MOBILE_ALREADY_LINKED` (both on activation and on mobile-number edits).

## Exact Activation & Login Instructions (Isolated Test Environments Only)

> Keep `ENABLE_CUSTOMER_PORTAL=false` in production and `.env.example` until approved for rollout.

### Shop Owner: Enable Customer Login
1. Sign in as a **Shop Owner** on `/login` (**Staff Login** tab).
2. Navigate to **Customers** (`/shop/customers`) and open an active customer record (`/shop/customers/:id`).
3. Scroll to the **Customer App Access** card (visible inside the Overview tab).
4. Verify the shop has an active `DELIVERY` or `PICKUP` module entitlement and the customer has a valid 10-digit Indian mobile number.
5. Click **Enable Customer Login**.
6. Copy the **one-time temporary password** and instructions (Shop Code, registered mobile number, and temporary password) from the modal before closing it. The plaintext password is never persisted and cannot be retrieved again.

### Customer: First Login & Password Change
1. Open `/login` and switch to the **Customer Login** tab.
2. Enter the **Shop Code**, **Mobile Number**, and **Temporary Password**.
3. On first sign-in (`ACTIVATION_PENDING`), you are redirected to set a permanent password. All `/api/customer/*` endpoints remain blocked (`403 PASSWORD_CHANGE_REQUIRED`) until the password is changed.
4. Submit a new password meeting strength requirements (different from the temporary password).
5. Your account transitions to `ACTIVE`, pre-change session tokens are revoked, and you land on **Home** (`/customer`).
6. Use **Profile** (`/customer/profile`) to view customer/shop contact details, change language (`en-IN`, `hi-IN`, `te-IN`), change your password, or sign out.

### Shop Owner: Reset, Suspend & Reactivate
- **Reset Password** (`POST /api/shop/customers/:id/portal-access/reset-password`): Issues a fresh one-time temporary password, increments `portalTokenVersion` to invalidate existing sessions, requires password change again, and moves non-suspended accounts to `ACTIVATION_PENDING`. Blocked for inactive customers (`400 CUSTOMER_INACTIVE`).
- **Suspend Access** (`POST /api/shop/customers/:id/portal-access/suspend`): Immediately revokes active sessions and blocks login (`403 CUSTOMER_ACCESS_SUSPENDED`) while preserving all customer, subscription, delivery, and billing history. Works even when `ENABLE_CUSTOMER_PORTAL=false` or the shop subscription is read-only.
- **Reactivate Access** (`POST /api/shop/customers/:id/portal-access/reactivate`): Requires rollout flag enabled, active customer status, stored password hash, and active module entitlement. Restores `ACTIVE` (or `ACTIVATION_PENDING` if password change is pending) and increments `portalTokenVersion`.

## Security Safeguards

- **Password hashing & policy**: Reuses bcrypt hashing, `generateTemporaryPassword`, and `validatePasswordStrength`.
- **No plaintext temp passwords or hash leaks**: Temporary passwords are returned only once in the enable/reset response (`Cache-Control: no-store`) and never persisted in MongoDB, audit logs, or CSV exports. `portalPasswordHash` uses `select: false` and is stripped in `toJSON()` and `toObject()`.
- **Anti-enumeration**: `loginCustomerWithCredentials` evaluates a dummy bcrypt hash on unknown shop codes, unknown mobile numbers, or `NOT_ENABLED` accounts and returns an identical generic `401 INVALID_CREDENTIALS` error.
- **Session security & revocation**: Reuses HttpOnly JWT cookies, CSRF verification headers (`X-Requested-With`), and `authRateLimiter`. Enable, reset, suspend, reactivate, password change, mobile edit on portal-enabled accounts, customer deactivation, and logout all increment `portalTokenVersion`, immediately invalidating prior tokens.
- **Inactive customer enforcement**: Deactivated customers (`status === INACTIVE`) are blocked across login, active sessions, password resets, and reactivation until reactivated as customers.
- **Tenant & role isolation**: `requireRoles` strictly separates `CUSTOMER` from `SUPER_ADMIN`, `SHOP_OWNER`, and `DELIVERY_EMPLOYEE`. `requireTenantScope` binds customer requests strictly to their own `shopId`.
- **Expired shop subscriptions**: Customers retain read-only access to their foundation profile during expired shop subscriptions (`isReadOnly: true`, `canModifyOrders: false`, `canSubmitPayments: false`).

## Development Tooling Notes (Phase 8.15.1.2)

- **TypeScript compiler**: Pinned to exact `typescript@5.9.3` (resolving the TypeScript `7.0.2` full-project hang).
- **Explicit project boundaries**:
  - `tsconfig.base.json` — shared compiler settings (`strictNullChecks: true`, `noEmit: true`).
  - `tsconfig.frontend.json` — `src/` and `vite.config.ts` (`npm run typecheck:frontend`).
  - `tsconfig.backend.json` — `server.ts` and `server/src/` (`npm run typecheck:backend`).
  - `npm run typecheck` and `npm run lint` run both projects cleanly.
- **Vite preview hosts**: `vite.config.ts` configures `server.allowedHosts: ['.run.app', 'localhost', '127.0.0.1']` so AI Studio dynamic preview URLs return HTTP `200` while untrusted hosts are rejected with HTTP `403`.

## UI Foundation & Deferred Scope

- **Customer Portal Shell (`/customer`, `/customer/profile`)**: Responsive desktop sidebar and mobile bottom navigation with prepared navigation slots (`Home`, `My Milk`, `Calendar`, `Bills`, `Profile`). Only implemented screens (**Home** and **Profile**) are rendered—no dead links.
- **Deferred beyond Phase 8.15.1.2**: Public self-registration, SMS OTP, customer order edits, pause/resume/extra requests, billing/payment actions, online payments, POS checkout, and Android builds.
