# DailyDoodh

**Milk Delivery Made Simple** — Multi-tenant milk delivery and subscription management SaaS for Indian dairy shops.

## Phase 1 Scope

- Multi-tenant architecture with strict server-side `shopId` isolation (`SUPER_ADMIN`, `SHOP_OWNER`, `DELIVERY_EMPLOYEE`).
- JWT authentication stored in HTTP-only cookies with CSRF origin/header protection, bcrypt password hashing, and rate limiting.
- Explicit, idempotent Super Admin and default plan/settings initialization script.
- Transactional shop onboarding workflow with automatic 2-calendar-month Basic free trial (`Asia/Kolkata`).
- Server-timestamp-derived subscription lifecycle (`TRIAL`, `ACTIVE`, `GRACE_PERIOD`, `EXPIRED`, `SUSPENDED`) with read-only enforcement after the 7-day grace period.
- Mobile-first responsive React UI (desktop sidebar + mobile bottom navigation).

## Quick Start

1. Copy `.env.example` to `.env` (or configure secrets in your hosting environment).
2. Set `MONGODB_URI`, `JWT_SECRET` (>= 32 random chars), and the `SUPER_ADMIN_*` variables.
3. Initialize Super Admin & default plans:
   ```bash
   npm run init:admin
   ```
4. Start the development server (port 3000):
   ```bash
   npm run dev
   ```
5. Run automated tests:
   ```bash
   npm test
   ```
