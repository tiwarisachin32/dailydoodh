# DailyDoodh — Phase 8.14.2A: Platform-Level Module Entitlements

Phase 8.14.2A introduces **Platform Admin-controlled business module entitlements** (`DELIVERY`, `PICKUP`, `POS`) across backend services, Express routes, React UIs, and Super Admin controls prior to enabling POS checkout.

- **Runtime MongoDB collections added in Phase 8.14.2A**: `0`
- **Runtime MongoDB indexes added in Phase 8.14.2A**: `0`
- **Destructive migrations / historical backfills / index drops**: `0`
- **SaaS module-based pricing calculations added**: `0` (existing plan rates and negotiated shop snapshots remain preserved)
- **Feature rollout gates retained disabled by default**:
  - `ENABLE_ADMIN_BOOTSTRAP=false`
  - `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`
  - `ENABLE_POS_SALES=false`

---

## 1. Business Modules & Valid Combinations

DailyDoodh models three independent shop modules (`PLATFORM_MODULES`):

1. **`DELIVERY`** — Home delivery routes, delivery staff assignments, daily delivery sheets, and doorstep subscriptions (`HOME_DELIVERY`, `HYBRID`).
2. **`PICKUP`** — Store pickup counter schedules, counter collection sheets, and pickup/hybrid subscriptions (`STORE_PICKUP`, `HYBRID`).
3. **`POS`** — Walk-in sales, standard-rate counter catalog preview, counter billing, and POS staff permissions.

All **7 non-empty combinations** are supported:
- `{ DELIVERY }` (also the strict legacy default)
- `{ PICKUP }` (pickup-only shops require no delivery routes or shifts)
- `{ POS }` (POS-only shops require no delivery routes, delivery staff, or recurring milk subscriptions)
- `{ DELIVERY, PICKUP }` (prerequisite for `HYBRID` customer subscriptions)
- `{ DELIVERY, POS }`
- `{ PICKUP, POS }`
- `{ DELIVERY, PICKUP, POS }`

Empty module sets are rejected (`400 AT_LEAST_ONE_MODULE_REQUIRED`). `HYBRID` customer subscriptions require **both** `DELIVERY` and `PICKUP` to be actively entitled (`403 HYBRID_MODULE_ENTITLEMENT_REQUIRED`).

---

## 2. Additive Schema Extensions (Zero New Collections)

| Existing Model | Additive Optional Fields | Legacy Compatibility Behavior |
| --- | --- | --- |
| `Plan` (`server/src/models/Plan.ts`) | `includedModules`, `availableModules` | Plans missing these fields default to `includedModules: ['DELIVERY']` and `availableModules: ['DELIVERY', 'PICKUP', 'POS']`. |
| `ShopSubscription` (`server/src/models/ShopSubscription.ts`) | `moduleEntitlements[]` (`module`, `status`, `source`, `effectiveFrom`, `expiresAt`, `isComplimentary`, `reason`, `grantedBy`, `grantedAt`, `revokedBy`, `revokedAt`, `revocationReason`) | Documents with `moduleEntitlements === undefined` resolve strictly to `{ DELIVERY }` with source `LEGACY_DEFAULT`. Neither `PICKUP` nor `POS` is ever auto-granted to existing shops. |
| `ShopSubscriptionHistory` (`server/src/models/ShopSubscriptionHistory.ts`) | Event types `MODULE_ENTITLEMENTS_UPDATED`, `MODULE_GRANTED`, `COMPLIMENTARY_MODULE_GRANTED`, `MODULE_REVOKED`, plus `affectedModules[]` and `moduleChangesSummary` | Existing history documents remain untouched; all entitlement changes write immutable audit snapshots. |

---

## 3. Centralized 5-Layer Runtime Resolution

`resolveShopModuleEntitlements()` in `server/src/services/moduleEntitlementService.ts` computes authoritative per-module state across five ordered layers:

1. **Global Rollout Flag** (`ENABLE_STORE_PICKUP_SUBSCRIPTIONS` for `PICKUP`, `ENABLE_POS_SALES` for `POS`, always `true` for `DELIVERY`).
2. **Platform Module Entitlement** (only `SUPER_ADMIN` can grant, schedule, set expiry, or revoke; active window requires `status === 'ACTIVE'` and `effectiveFrom <= now < expiresAt`).
3. **Shop SaaS Subscription Lifecycle** (active trial/paid/grace permits mutations; expired/suspended forces read-only financial access).
4. **Shop-Level Opt-In Settings** (`shop.storePickupSettings.enabled` for `PICKUP`, `shop.posSettings.enabled` for `POS`).
5. **Employee Account Permissions** (granular permissions on `EmployeeProfile`, enforced by `requireHomeDeliveryAccess`, `requireStorePickupAccess`, and `requirePosSalesAccess`).

### Module Statuses & Error Codes

- `ACTIVE`: Currently within `[effectiveFrom, expiresAt)` and not revoked.
- `UPCOMING`: Scheduled `effectiveFrom > now` — blocks live operational access (`403 MODULE_UPCOMING`) until the start window arrives.
- `EXPIRED`: `now >= expiresAt` — blocks live operational access (`403 MODULE_EXPIRED`).
- `REVOKED`: Explicitly disabled (`status === 'REVOKED'`) — blocks live operational access (`403 MODULE_REVOKED`).
- `NOT_ENTITLED`: Not granted to the shop (`403 MODULE_NOT_ENTITLED`).

---

## 4. Platform Admin Controls & Obligations Pre-Check

- **Shop Onboarding (`POST /api/admin/shops`)**: Super Admin chooses initial modules (`modules` or per-module `moduleEntitlements` with optional `effectiveFrom`, `expiresAt`, `isComplimentary`, and `reason`).
- **Plan Configuration (`POST/PATCH /api/admin/plans`)**: Configures default `includedModules` and `availableModules` (validating that `availableModules` is a superset of `includedModules`).
- **Pre-Check Obligations (`POST /api/admin/shops/:id/modules/check-obligations`)**: Scans active/paused subscriptions (`HOME_DELIVERY`, `STORE_PICKUP`, `HYBRID`), pending delivery/pickup items, scheduled future fulfilment overrides, active POS settings, POS-only products, and active POS staff before restriction.
- **Module Entitlement Update (`PATCH /api/admin/shops/:id/modules`)**:
  - Requires `reason` on complimentary grants (`400 COMPLIMENTARY_REASON_REQUIRED`) and revocations (`400 REVOCATION_REASON_REQUIRED`).
  - Rejects `expiresAt <= effectiveFrom` (`400 INVALID_MODULE_DATE_RANGE`) and empty active module sets (`400 AT_LEAST_ONE_MODULE_REQUIRED`).
  - Returns `409 UNRESOLVED_MODULE_OBLIGATIONS` when restricting a module with active schedules/pending items unless `confirmUnresolvedObligations: true` is supplied.
  - Preserves existing SaaS plan rates, billing periods, and negotiated shop price snapshots across renewals and module changes.

---

## 5. Continuity & Security Guarantees

- **Shop Owner Cannot Self-Grant Modules**: Shop settings (`PATCH /api/shop/profile`) and employee permission updates (`POST /api/shop/employees`, `PATCH /api/shop/employees/:id/permissions`) reject enabling `PICKUP` or `POS` unless Platform Admin has actively entitled the module for that shop.
- **Preserved Employee DB Permissions**: When a shop's module expires or is revoked, employees retain their stored permission flags in MongoDB so access resumes seamlessly if restored by Platform Admin; owners can still inspect or uncheck preserved blocked tracks.
- **Historical & Financial Continuity**: Invoices, customer dues, payment collections, refunds, customer ledgers, expenses, and financial/operational reports remain readable and settleable regardless of module expiry or revocation.
