import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

interface AnyDoc extends Record<string, unknown> {
  _id: mongoose.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const stores = {
  users: [] as AnyDoc[],
  shops: [] as AnyDoc[],
  plans: [] as AnyDoc[],
  subscriptions: [] as AnyDoc[],
  settings: [] as AnyDoc[],
  auditLogs: [] as AnyDoc[],
};

function matchesFilter(doc: AnyDoc, filter: Record<string, unknown>): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(cond)) {
      if (!cond.some((sub) => matchesFilter(doc, sub as Record<string, unknown>))) {
        return false;
      }
      continue;
    }

    const val = doc[key];
    if (cond === null) {
      if (val !== null && val !== undefined) return false;
    } else {
      if (String(val) !== String(cond)) return false;
    }
  }
  return true;
}

function wrapDoc(
  collection: AnyDoc[],
  raw: AnyDoc,
  omitFields: string[] = []
): AnyDoc & {
  toJSON: () => Record<string, unknown>;
  save: () => Promise<AnyDoc>;
} {
  const clone: AnyDoc & {
    toJSON: () => Record<string, unknown>;
    save: () => Promise<AnyDoc>;
  } = {
    ...raw,
    toJSON() {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(this)) {
        if (typeof v === 'function') continue;
        if (omitFields.includes(k)) continue;
        out[k] = v;
      }
      return out;
    },
    async save() {
      const idx = collection.findIndex((d) => String(d._id) === String(raw._id));
      const updated = { ...this, updatedAt: new Date() };
      delete (updated as Record<string, unknown>).toJSON;
      delete (updated as Record<string, unknown>).save;
      if (idx >= 0) collection[idx] = updated;
      Object.assign(raw, updated);
      return clone;
    },
  };
  return clone;
}

function makeQuery(
  collection: AnyDoc[],
  docs: AnyDoc[],
  omitFields: string[] = [],
  single = false
) {
  let result = [...docs];
  let includePassword = false;

  const q = {
    select(sel: string) {
      if (sel.includes('+passwordHash')) includePassword = true;
      return q;
    },
    sort(spec: Record<string, 1 | -1>) {
      const entries = Object.entries(spec);
      result.sort((a, b) => {
        for (const [k, dir] of entries) {
          const av = Number(a[k] ?? 0);
          const bv = Number(b[k] ?? 0);
          if (av < bv) return -1 * dir;
          if (av > bv) return 1 * dir;
        }
        return 0;
      });
      return q;
    },
    skip(n: number) {
      result = result.slice(n);
      return q;
    },
    limit(n: number) {
      result = result.slice(0, n);
      return q;
    },
    populate() {
      return q;
    },
    lean() {
      return q;
    },
    then(resolve: (val: unknown) => void, reject?: (err: unknown) => void) {
      try {
        const mapped = result.map((d) => {
          const copy: AnyDoc = { ...d };
          if (!includePassword) {
            for (const f of omitFields) delete copy[f];
          }
          return wrapDoc(collection, copy, omitFields);
        });
        resolve(single ? (mapped[0] ?? null) : mapped);
      } catch (err) {
        if (reject) reject(err);
      }
    },
  };
  return q;
}

function buildModelMock(
  getCollection: () => AnyDoc[],
  defaults: Record<string, unknown> = {},
  omitFields: string[] = []
) {
  return {
    findOne(filter: Record<string, unknown> = {}) {
      const col = getCollection();
      const matched = col.filter((d) => matchesFilter(d, filter));
      return makeQuery(col, matched.slice(0, 1), omitFields, true);
    },
    findById(id: unknown) {
      const col = getCollection();
      const matched = col.filter((d) => String(d._id) === String(id));
      return makeQuery(col, matched.slice(0, 1), omitFields, true);
    },
    find(filter: Record<string, unknown> = {}) {
      const col = getCollection();
      const matched = col.filter((d) => matchesFilter(d, filter));
      return makeQuery(col, matched, omitFields, false);
    },
    async countDocuments(filter: Record<string, unknown> = {}) {
      return getCollection().filter((d) => matchesFilter(d, filter)).length;
    },
    async create(input: Record<string, unknown> | Record<string, unknown>[]) {
      const col = getCollection();
      const items = Array.isArray(input) ? input : [input];
      const created = items.map((item) => {
        const now = new Date();
        const doc: AnyDoc = {
          _id: new mongoose.Types.ObjectId(),
          createdAt: now,
          updatedAt: now,
          ...defaults,
          ...item,
        };
        col.push(doc);
        return wrapDoc(col, doc, omitFields);
      });
      return Array.isArray(input) ? created : created[0];
    },
  };
}

vi.mock('../src/config/database.ts', () => ({
  isDatabaseConnected: () => true,
  pingDatabase: async () => true,
  supportsMongoTransactions: async () => false,
  getConnectedDatabaseName: () => 'dailydoodh_test',
  getDatabaseStatus: () => ({
    state: 'connected',
    configured: true,
    dbName: 'dailydoodh_test',
    lastError: null,
  }),
  connectDatabase: async () => true,
  disconnectDatabase: async () => {},
}));

vi.mock('../src/models/User.ts', () => ({
  UserModel: buildModelMock(
    () => stores.users,
    { status: 'ACTIVE', mustChangePassword: false, lastLoginAt: null },
    ['passwordHash']
  ),
}));
vi.mock('../src/models/Shop.ts', () => ({
  ShopModel: buildModelMock(() => stores.shops, {
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    billingCycle: 'CALENDAR_MONTH',
    status: 'ACTIVE',
  }),
}));
vi.mock('../src/models/Plan.ts', () => ({
  PlanModel: buildModelMock(() => stores.plans, { isActive: true, features: [] }),
}));
vi.mock('../src/models/ShopSubscription.ts', () => ({
  ShopSubscriptionModel: buildModelMock(() => stores.subscriptions, {
    status: 'TRIAL',
  }),
}));
vi.mock('../src/models/PlatformSettings.ts', () => ({
  PlatformSettingsModel: buildModelMock(() => stores.settings, {
    singletonKey: 'GLOBAL',
    applicationName: 'DailyDoodh',
    trialDurationMonths: 2,
    gracePeriodDays: 7,
    defaultCurrency: 'INR',
    defaultTimezone: 'Asia/Kolkata',
    maintenanceMode: false,
  }),
}));
vi.mock('../src/models/AuditLog.ts', () => ({
  AuditLogModel: buildModelMock(() => stores.auditLogs, { safeMetadata: {} }),
}));
vi.mock('../src/models/SaaSSubscriptionPayment.ts', () => ({
  SaaSSubscriptionPaymentModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/ShopSubscriptionHistory.ts', () => ({
  ShopSubscriptionHistoryModel: buildModelMock(() => [], {}),
}));

import { createApiApp } from '../src/app.ts';
import { env } from '../src/config/env.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import { parseDurationToMs, signAuthToken } from '../src/utils/jwt.ts';
import { hashPassword } from '../src/utils/password.ts';
import {
  apiRequest,
  setUnauthorizedHandler,
} from '../../src/services/apiClient.ts';

const app = createApiApp();

describe('Phase 1.2 Authentication Session, Proxy Cookies, Protected Admin APIs & Stale State Regression Suite', () => {
  let superAdminId: mongoose.Types.ObjectId;

  beforeEach(async () => {
    stores.users.length = 0;
    stores.shops.length = 0;
    stores.plans.length = 0;
    stores.subscriptions.length = 0;
    stores.settings.length = 0;
    stores.auditLogs.length = 0;

    await ensureDefaultPlansAndSettings();

    superAdminId = new mongoose.Types.ObjectId();
    const passwordHash = await hashPassword('SuperAdminPass1!');
    // Deliberately omit tokenVersion to test backward-compatible default (0)
    stores.users.push({
      _id: superAdminId,
      name: 'Platform Owner',
      email: 'admin@dailydoodh.in',
      mobile: '9999900000',
      passwordHash,
      role: 'SUPER_ADMIN',
      shopId: null,
      status: 'ACTIVE',
      mustChangePassword: false,
    });
  });

  it('authenticates Super Admin with shopId=null, sets proper cookies over HTTP and HTTPS proxy, and grants access to all protected admin APIs', async () => {
    const agent = request.agent(app);
    const loginRes = await agent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9999900000', password: 'SuperAdminPass1!' });

    expect(loginRes.status).toBe(200);
    expect(loginRes.headers['cache-control']).toContain('no-store');
    const setCookies = loginRes.headers['set-cookie'];
    expect(setCookies).toBeDefined();
    expect(setCookies[0]).toContain(`${env.cookieName}=`);
    expect(setCookies[0]).toContain('HttpOnly');
    expect(setCookies[0]).toContain('Path=/');
    expect(setCookies[0]).toContain('SameSite=Lax');

    // Verify all protected Super Admin endpoints persist session across requests
    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.role).toBe('SUPER_ADMIN');
    expect(meRes.body.data.user.shopId).toBeNull();
    expect(meRes.headers['cache-control']).toContain('no-store');

    const dashRes = await agent.get('/api/admin/dashboard');
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.stats.totalShops).toBe(0);
    expect(dashRes.body.data.plans).toHaveLength(3);
    expect(dashRes.body.data.upcomingRenewals).toEqual([]);

    const [shopsRes, plansRes, subsRes, settingsRes] = await Promise.all([
      agent.get('/api/admin/shops'),
      agent.get('/api/admin/plans'),
      agent.get('/api/admin/subscriptions'),
      agent.get('/api/admin/settings'),
    ]);

    expect(shopsRes.status).toBe(200);
    expect(shopsRes.body.data.shops).toEqual([]);
    expect(plansRes.status).toBe(200);
    expect(plansRes.body.data.plans).toHaveLength(3);
    expect(subsRes.status).toBe(200);
    expect(subsRes.body.data.subscriptions).toEqual([]);
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.data.settings.defaultCurrency).toBe('INR');

    // Logout clears cookie with matching attributes and invalidates further requests
    const logoutRes = await agent
      .post('/api/auth/logout')
      .set('X-Requested-With', 'DailyDoodh');
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers['set-cookie'][0]).toContain(`${env.cookieName}=;`);

    const meAfterLogout = await agent.get('/api/auth/me');
    expect(meAfterLogout.status).toBe(401);
    expect(meAfterLogout.body.error.code).toBe('UNAUTHENTICATED');

    const dashAfterLogout = await agent.get('/api/admin/dashboard');
    expect(dashAfterLogout.status).toBe(401);
  });

  it('configures Secure, SameSite=None, and Partitioned cookies under trusted multi-hop HTTPS proxy and matches clearCookie options', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-Proto', 'https, http')
      .set('X-Forwarded-Host', 'ais-dev-preview.run.app, internal-proxy')
      .set('Origin', 'https://ais-dev-preview.run.app')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: 'admin@dailydoodh.in', password: 'SuperAdminPass1!' });

    expect(loginRes.status).toBe(200);
    const cookieHeader = loginRes.headers['set-cookie'][0];
    expect(cookieHeader).toContain('HttpOnly');
    expect(cookieHeader).toContain('Secure');
    expect(cookieHeader).toContain('SameSite=None');
    expect(cookieHeader).toContain('Partitioned');
    expect(cookieHeader).toContain('Path=/');

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('X-Forwarded-Proto', 'https, http')
      .set('X-Forwarded-Host', 'ais-dev-preview.run.app')
      .set('Origin', 'https://ais-dev-preview.run.app')
      .set('X-Requested-With', 'DailyDoodh');

    expect(logoutRes.status).toBe(200);
    const clearHeader = logoutRes.headers['set-cookie'][0];
    expect(clearHeader).toContain(`${env.cookieName}=;`);
    expect(clearHeader).toContain('Secure');
    expect(clearHeader).toContain('SameSite=None');
    expect(clearHeader).toContain('Partitioned');
  });

  it('rejects missing cookie, invalid JWT, expired JWT, tokenVersion mismatch, and unauthorized roles', async () => {
    // 1. Missing session cookie
    const missingCookie = await request(app).get('/api/admin/dashboard');
    expect(missingCookie.status).toBe(401);
    expect(missingCookie.body.error.code).toBe('UNAUTHENTICATED');

    // 2. Invalid JWT
    const invalidJwt = await request(app)
      .get('/api/admin/dashboard')
      .set('Cookie', [`${env.cookieName}=not.a.valid.jwt`]);
    expect(invalidJwt.status).toBe(401);
    expect(invalidJwt.body.error.code).toBe('SESSION_EXPIRED');

    // 3. Expired JWT
    const expiredToken = jwt.sign(
      {
        sub: String(superAdminId),
        role: 'SUPER_ADMIN',
        shopId: null,
        tokenVersion: 0,
      },
      env.jwtSecret,
      { expiresIn: -10 }
    );
    const expiredJwt = await request(app)
      .get('/api/admin/dashboard')
      .set('Cookie', [`${env.cookieName}=${expiredToken}`]);
    expect(expiredJwt.status).toBe(401);
    expect(expiredJwt.body.error.code).toBe('SESSION_EXPIRED');

    // 4. tokenVersion mismatch
    const mismatchedToken = signAuthToken({
      sub: String(superAdminId),
      role: 'SUPER_ADMIN',
      shopId: null,
      tokenVersion: 5,
    });
    const mismatchRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Cookie', [`${env.cookieName}=${mismatchedToken}`]);
    expect(mismatchRes.status).toBe(401);
    expect(mismatchRes.body.error.code).toBe('SESSION_INVALIDATED');

    // 5. Unauthorized role rejection (SHOP_OWNER cannot hit /api/admin/dashboard)
    const shopId = new mongoose.Types.ObjectId();
    stores.shops.push({
      _id: shopId,
      shopCode: 'DD-TEST1',
      shopName: 'Test Dairy',
      ownerName: 'Owner',
      mobile: '9888800001',
      email: 'owner@testdairy.in',
      status: 'ACTIVE',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      billingCycle: 'CALENDAR_MONTH',
    });
    const ownerId = new mongoose.Types.ObjectId();
    stores.users.push({
      _id: ownerId,
      name: 'Owner',
      email: 'owner@testdairy.in',
      mobile: '9888800001',
      passwordHash: await hashPassword('OwnerPass123!'),
      role: 'SHOP_OWNER',
      shopId,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    });

    const ownerToken = signAuthToken({
      sub: String(ownerId),
      role: 'SHOP_OWNER',
      shopId: String(shopId),
      tokenVersion: 0,
    });
    const forbiddenRole = await request(app)
      .get('/api/admin/dashboard')
      .set('Cookie', [`${env.cookieName}=${ownerToken}`]);
    expect(forbiddenRole.status).toBe(403);
    expect(forbiddenRole.body.error.code).toBe('FORBIDDEN_ROLE');
  });

  it('enforces password change session rotation, CSRF protection, and JWT duration parsing', async () => {
    expect(parseDurationToMs('1d')).toBe(86_400_000);
    expect(parseDurationToMs('12h')).toBe(43_200_000);
    expect(parseDurationToMs('3600')).toBe(3_600_000);

    const agent1 = request.agent(app);
    const agent2 = request.agent(app);

    await agent1
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9999900000', password: 'SuperAdminPass1!' });
    await agent2
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9999900000', password: 'SuperAdminPass1!' });

    // Missing CSRF header blocked
    const noCsrf = await agent1
      .patch('/api/admin/settings')
      .send({ maintenanceMode: true });
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.error.code).toBe('CSRF_HEADER_REQUIRED');

    // Disallowed origin blocked
    const badOrigin = await agent1
      .patch('/api/admin/settings')
      .set('Origin', 'https://attacker.example')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ maintenanceMode: true });
    expect(badOrigin.status).toBe(403);
    expect(badOrigin.body.error.code).toBe('CSRF_ORIGIN_MISMATCH');

    // Password change rotates agent1 cookie and revokes agent2
    const pwRes = await agent1
      .post('/api/auth/change-password')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        currentPassword: 'SuperAdminPass1!',
        newPassword: 'SuperAdminPass2!',
      });
    expect(pwRes.status).toBe(200);

    expect((await agent1.get('/api/admin/dashboard')).status).toBe(200);
    const revokedRes = await agent2.get('/api/admin/dashboard');
    expect(revokedRes.status).toBe(401);
    expect(revokedRes.body.error.code).toBe('SESSION_INVALIDATED');
  });

  it('notifies frontend unauthorized handler on 401 protected responses to clear stale auth state, while ignoring 403 and login 401', async () => {
    const unauthorizedEvents: Array<{ path: string; code: string }> = [];
    setUnauthorizedHandler((info) => unauthorizedEvents.push(info));

    const originalFetch = globalThis.fetch;
    try {
      const fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        expect(init?.credentials).toBe('include');
        const url = String(input);
        if (url === '/api/admin/dashboard') {
          return new Response(
            JSON.stringify({
              success: false,
              error: {
                code: 'UNAUTHENTICATED',
                message: 'Authentication required. Please log in.',
              },
            }),
            { status: 401, headers: { 'content-type': 'application/json' } }
          );
        }
        if (url === '/api/admin/forbidden') {
          return new Response(
            JSON.stringify({
              success: false,
              error: { code: 'FORBIDDEN_ROLE', message: 'Forbidden' },
            }),
            { status: 403, headers: { 'content-type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            success: false,
            error: { code: 'INVALID_CREDENTIALS', message: 'Invalid' },
          }),
          { status: 401, headers: { 'content-type': 'application/json' } }
        );
      });
      globalThis.fetch = fetchSpy as typeof fetch;

      await expect(apiRequest('/api/auth/login', { method: 'POST' })).rejects.toThrow();
      expect(unauthorizedEvents).toHaveLength(0);

      await expect(apiRequest('/api/admin/forbidden')).rejects.toThrow();
      expect(unauthorizedEvents).toHaveLength(0);

      await expect(apiRequest('/api/admin/dashboard')).rejects.toThrow();
      expect(unauthorizedEvents).toEqual([
        { path: '/api/admin/dashboard', code: 'UNAUTHENTICATED' },
      ]);
    } finally {
      globalThis.fetch = originalFetch;
      setUnauthorizedHandler(null);
    }
  });
});
