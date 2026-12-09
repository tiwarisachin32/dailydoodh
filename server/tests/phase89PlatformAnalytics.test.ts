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
  shopCounters: [] as AnyDoc[],
  expenseCategories: [] as AnyDoc[],
  customers: [] as AnyDoc[],
  employeeProfiles: [] as AnyDoc[],
  saasPayments: [] as AnyDoc[],
  subscriptionHistory: [] as AnyDoc[],
};

const mockDbRuntime = {
  connected: true,
  transactionsSupported: true,
  commandThrows: false,
  dbStatsData: {
    db: 'dailydoodh_test',
    collections: 43,
    objects: 12500,
    dataSize: 120 * 1024 * 1024, // 120 MB logical BSON
    storageSize: 40 * 1024 * 1024, // 40 MB compressed WiredTiger
    indexSize: 20 * 1024 * 1024, // 20 MB indexes -> 60 MB Atlas footprint
  } as Record<string, unknown> | null,
  collectionNames: ['deliveryitems', 'deliverystops', 'auditlogs', 'customers'],
};

function compareValues(a: unknown, b: unknown): boolean {
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  if (a === null || a === undefined) {
    return b === null || b === undefined;
  }
  return String(a) === String(b);
}

function matchesFilter(doc: AnyDoc, filter: Record<string, unknown>): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(cond)) {
      if (
        !cond.some((sub) => matchesFilter(doc, sub as Record<string, unknown>))
      ) {
        return false;
      }
      continue;
    }

    const val = doc[key];
    if (cond instanceof RegExp) {
      if (typeof val !== 'string' || !cond.test(val)) return false;
      continue;
    }
    if (
      cond &&
      typeof cond === 'object' &&
      !(cond instanceof mongoose.Types.ObjectId) &&
      !(cond instanceof Date)
    ) {
      const ops = cond as Record<string, unknown>;
      if ('$in' in ops && Array.isArray(ops.$in)) {
        if (!ops.$in.some((item) => compareValues(val, item))) return false;
      }
      if ('$ne' in ops) {
        if (compareValues(val, ops.$ne)) return false;
      }
      continue;
    }

    if (!compareValues(val, cond)) {
      return false;
    }
  }
  return true;
}

function resolvePopulatedDoc(id: unknown, path: string): unknown {
  if (!id) return id;
  if (path === 'planId') {
    const plan = stores.plans.find((p) => String(p._id) === String(id));
    return plan ? { ...plan } : id;
  }
  if (path === 'shopId') {
    const shop = stores.shops.find((s) => String(s._id) === String(id));
    return shop ? { ...shop } : id;
  }
  return id;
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
      const updated: AnyDoc = { ...this, updatedAt: new Date() };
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
  const populatePaths: string[] = [];

  const q = {
    select() {
      return q;
    },
    sort(spec: Record<string, 1 | -1>) {
      const entries = Object.entries(spec);
      result.sort((a, b) => {
        for (const [field, dir] of entries) {
          const av = a[field] as number | string | Date | undefined;
          const bv = b[field] as number | string | Date | undefined;
          const aNum = av instanceof Date ? av.getTime() : av;
          const bNum = bv instanceof Date ? bv.getTime() : bv;
          if ((aNum ?? '') < (bNum ?? '')) return dir === 1 ? -1 : 1;
          if ((aNum ?? '') > (bNum ?? '')) return dir === 1 ? 1 : -1;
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
    session() {
      return q;
    },
    populate(path: string) {
      populatePaths.push(path);
      return q;
    },
    async lean() {
      const applyPop = (doc: AnyDoc) => {
        const copy = { ...doc };
        for (const f of omitFields) delete copy[f];
        for (const p of populatePaths) {
          if (copy[p]) copy[p] = resolvePopulatedDoc(copy[p], p);
        }
        return copy;
      };
      if (single) {
        return result[0] ? applyPop(result[0]) : null;
      }
      return result.map(applyPop);
    },
    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: unknown) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      const val = single
        ? result[0]
          ? wrapDoc(collection, result[0], omitFields)
          : null
        : result.map((d) => wrapDoc(collection, d, omitFields));
      return Promise.resolve(val).then(onfulfilled, onrejected);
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
    findById(id: unknown) {
      const col = getCollection();
      const matched = col.filter((d) => String(d._id) === String(id));
      return makeQuery(col, matched, omitFields, true);
    },
    findOne(filter: Record<string, unknown> = {}) {
      const col = getCollection();
      const matched = col.filter((d) => matchesFilter(d, filter));
      return makeQuery(col, matched, omitFields, true);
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
    async insertMany(items: Record<string, unknown>[]) {
      return this.create(items);
    },
    async deleteOne(filter: Record<string, unknown>) {
      const col = getCollection();
      const idx = col.findIndex((d) => matchesFilter(d, filter));
      if (idx >= 0) col.splice(idx, 1);
      return { deletedCount: idx >= 0 ? 1 : 0 };
    },
    findOneAndUpdate(
      filter: Record<string, unknown>,
      update: Record<string, unknown>,
      options: { upsert?: boolean } = {}
    ) {
      const col = getCollection();
      let target = col.find((d) => matchesFilter(d, filter));
      if (!target && options.upsert) {
        const now = new Date();
        target = {
          _id: new mongoose.Types.ObjectId(),
          createdAt: now,
          updatedAt: now,
          ...defaults,
          ...(update.$setOnInsert && typeof update.$setOnInsert === 'object'
            ? (update.$setOnInsert as Record<string, unknown>)
            : {}),
        };
        col.push(target);
      }
      if (target && update.$set && typeof update.$set === 'object') {
        Object.assign(target, update.$set);
        target.updatedAt = new Date();
      }
      return makeQuery(col, target ? [target] : [], omitFields, true);
    },
  };
}

const dbCommandSpy = vi.fn(async (cmd: Record<string, unknown>) => {
  if (mockDbRuntime.commandThrows) {
    throw new Error(
      'not authorized on admin via mongodb+srv://admin:SuperSecret@cluster0.mongodb.net/dailydoodh'
    );
  }
  if ('dbStats' in cmd) {
    if (!mockDbRuntime.dbStatsData) {
      throw new Error('dbStats unavailable');
    }
    return mockDbRuntime.dbStatsData;
  }
  if ('collStats' in cmd) {
    const colName = String(cmd.collStats);
    const scaleFactor =
      colName === 'deliveryitems'
        ? 4
        : colName === 'deliverystops'
        ? 3
        : colName === 'auditlogs'
        ? 2
        : 1;
    return {
      count: 1000 * scaleFactor,
      avgObjSize: 320,
      size: 10 * 1024 * 1024 * scaleFactor,
      storageSize: 4 * 1024 * 1024 * scaleFactor,
      totalIndexSize: 2 * 1024 * 1024 * scaleFactor,
    };
  }
  return { ok: 1 };
});

vi.mock('../src/config/database.ts', () => ({
  isDatabaseConnected: () => mockDbRuntime.connected,
  pingDatabase: async () => mockDbRuntime.connected,
  supportsMongoTransactions: async () => mockDbRuntime.transactionsSupported,
  getDatabaseStatus: () => ({
    state: mockDbRuntime.connected ? 'connected' : 'disconnected',
    configured: true,
    dbName: 'dailydoodh_test',
    lastError: null,
  }),
  connectDatabase: async () => mockDbRuntime.connected,
  disconnectDatabase: async () => {},
}));

vi.mock('../src/models/User.ts', () => ({
  UserModel: buildModelMock(
    () => stores.users,
    {
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
      lastLoginAt: null,
    },
    ['passwordHash']
  ),
}));
vi.mock('../src/models/Shop.ts', () => ({
  ShopModel: buildModelMock(() => stores.shops, {
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    billingCycle: 'CALENDAR_MONTH',
    status: 'ACTIVE',
    invoicePrefix: 'DD',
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
    platformUpiEnabled: false,
    platformUpiId: null,
    platformUpiPayeeName: 'DailyDoodh',
    platformPaymentInstructions: '',
    storageQuotaMb: 512,
  }),
}));
vi.mock('../src/models/AuditLog.ts', () => ({
  AuditLogModel: buildModelMock(() => stores.auditLogs, { safeMetadata: {} }),
}));
vi.mock('../src/models/Customer.ts', () => ({
  CustomerModel: buildModelMock(() => stores.customers, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/EmployeeProfile.ts', () => ({
  EmployeeProfileModel: buildModelMock(() => stores.employeeProfiles, {
    status: 'ACTIVE',
  }),
}));
vi.mock('../src/models/SaaSSubscriptionPayment.ts', () => ({
  SaaSSubscriptionPaymentModel: buildModelMock(() => stores.saasPayments, {
    status: 'PENDING_VERIFICATION',
  }),
}));
vi.mock('../src/models/ShopSubscriptionHistory.ts', () => ({
  ShopSubscriptionHistoryModel: buildModelMock(() => stores.subscriptionHistory, {}),
}));

const { createApiApp } = await import('../src/app.ts');
const { env } = await import('../src/config/env.ts');
const { USER_ROLES } = await import('../src/constants/domain.ts');
const { signAuthToken } = await import('../src/utils/jwt.ts');
const { invalidatePlatformAnalyticsCache, resolveIstAnalyticsDateRange } = await import(
  '../src/services/platformAnalyticsService.ts'
);
const {
  getDatabaseStorageSnapshot,
  resetStorageMonitoringCacheForTesting,
} = await import('../src/services/storageMonitoringService.ts');
const {
  recordDbConnectDuration,
  recordSanitizedRuntimeError,
  resetRuntimeTelemetryForTesting,
} = await import('../src/services/runtimeTelemetryService.ts');

const app = createApiApp();

function cookieForUser(user: AnyDoc): string {
  const token = signAuthToken({
    sub: String(user._id),
    role: user.role as (typeof USER_ROLES)[keyof typeof USER_ROLES],
    shopId: user.shopId ? String(user.shopId) : null,
    tokenVersion: Number(user.tokenVersion ?? 0),
  });
  return `${env.cookieName}=${token}`;
}

describe('Phase 8.9: Platform Analytics & Monitoring', () => {
  let superAdmin: AnyDoc;
  let shopOwner: AnyDoc;
  let employee: AnyDoc;
  let basicPlan: AnyDoc;
  let proPlan: AnyDoc;
  let businessPlan: AnyDoc;
  let shopA: AnyDoc;
  let shopB: AnyDoc;
  let shopC: AnyDoc;

  beforeEach(() => {
    for (const arr of Object.values(stores)) {
      arr.length = 0;
    }
    mockDbRuntime.connected = true;
    mockDbRuntime.transactionsSupported = true;
    mockDbRuntime.commandThrows = false;
    mockDbRuntime.dbStatsData = {
      db: 'dailydoodh_test',
      collections: 43,
      objects: 12500,
      dataSize: 120 * 1024 * 1024,
      storageSize: 40 * 1024 * 1024,
      indexSize: 20 * 1024 * 1024,
    };
    dbCommandSpy.mockClear();

    invalidatePlatformAnalyticsCache();
    resetStorageMonitoringCacheForTesting();
    resetRuntimeTelemetryForTesting();

    // Stub mongoose.connection.db with read-only command/listCollections helpers
    Object.defineProperty(mongoose.connection, 'db', {
      configurable: true,
      get() {
        if (!mockDbRuntime.connected) return undefined;
        return {
          databaseName: 'dailydoodh_test',
          command: dbCommandSpy,
          listCollections: () => ({
            toArray: async () =>
              mockDbRuntime.collectionNames.map((name) => ({ name })),
          }),
          collection: () => ({
            aggregate: () => ({
              toArray: async () => {
                throw new Error('aggregate $collStats denied in test mock');
              },
            }),
          }),
        };
      },
    });

    basicPlan = {
      _id: new mongoose.Types.ObjectId(),
      planCode: 'BASIC',
      name: 'Basic',
      monthlyPricePaise: 9900,
      maxCustomers: 100,
      maxEmployees: 3,
      features: ['Billing'],
      isActive: true,
      sortOrder: 1,
    };
    proPlan = {
      _id: new mongoose.Types.ObjectId(),
      planCode: 'PRO',
      name: 'Professional',
      monthlyPricePaise: 24900,
      maxCustomers: 500,
      maxEmployees: 10,
      features: ['Analytics'],
      isActive: true,
      sortOrder: 2,
    };
    businessPlan = {
      _id: new mongoose.Types.ObjectId(),
      planCode: 'BUSINESS',
      name: 'Business',
      monthlyPricePaise: 49900,
      maxCustomers: 2000,
      maxEmployees: 30,
      features: ['Scale'],
      isActive: true,
      sortOrder: 3,
    };
    stores.plans.push(basicPlan, proPlan, businessPlan);

    stores.settings.push({
      _id: new mongoose.Types.ObjectId(),
      singletonKey: 'GLOBAL',
      applicationName: 'DailyDoodh',
      trialDurationMonths: 2,
      gracePeriodDays: 7,
      defaultCurrency: 'INR',
      defaultTimezone: 'Asia/Kolkata',
      maintenanceMode: false,
      storageQuotaMb: 512,
    });

    superAdmin = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Platform Admin',
      email: 'admin@dailydoodh.in',
      mobile: '9999900000',
      role: USER_ROLES.SUPER_ADMIN,
      shopId: null,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    };

    // Exact IST boundary dates:
    // 2026-03-31T18:29:59.999Z === 2026-03-31 23:59:59.999 IST (Q1 / March 2026)
    // 2026-03-31T18:30:00.000Z === 2026-04-01 00:00:00.000 IST (Q2 / April 2026)
    shopA = {
      _id: new mongoose.Types.ObjectId(),
      shopCode: 'DD-ALPHA',
      shopName: 'Alpha Dairy',
      ownerName: 'Ramesh Patel',
      status: 'ACTIVE',
      createdAt: new Date('2026-03-31T18:29:59.999Z'),
    };
    shopB = {
      _id: new mongoose.Types.ObjectId(),
      shopCode: 'DD-BETA',
      shopName: 'Beta Milk Point',
      ownerName: 'Sita Devi',
      status: 'ACTIVE',
      createdAt: new Date('2026-03-31T18:30:00.000Z'),
    };
    shopC = {
      _id: new mongoose.Types.ObjectId(),
      shopCode: 'DD-GAMMA',
      shopName: 'Gamma Farms',
      ownerName: 'Kiran Verma',
      status: 'SUSPENDED',
      createdAt: new Date('2026-04-10T10:00:00.000Z'),
    };
    stores.shops.push(shopA, shopB, shopC);

    shopOwner = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Ramesh Patel',
      mobile: '9876543210',
      role: USER_ROLES.SHOP_OWNER,
      shopId: shopA._id,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    };
    employee = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Delivery Rider',
      mobile: '9876500001',
      role: USER_ROLES.DELIVERY_EMPLOYEE,
      shopId: shopA._id,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    };
    const employee2 = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Delivery Rider 2',
      mobile: '9876500002',
      role: USER_ROLES.DELIVERY_EMPLOYEE,
      shopId: shopB._id,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    };
    stores.users.push(superAdmin, shopOwner, employee, employee2);

    const now = Date.now();
    // Shop A: ACTIVE paid Pro plan expiring in 4 days (triggers expiringIn7DaysCount + MRR)
    stores.subscriptions.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: shopA._id,
      planId: proPlan._id,
      status: 'ACTIVE',
      trialStartedAt: new Date('2026-01-01T00:00:00.000Z'),
      trialEndsAt: new Date('2026-03-01T00:00:00.000Z'),
      currentPeriodStart: new Date('2026-03-01T00:00:00.000Z'),
      currentPeriodEnd: new Date(now + 4 * 86_400_000),
      gracePeriodEndsAt: new Date(now + 11 * 86_400_000),
      nextRenewalAt: new Date(now + 4 * 86_400_000),
      monthlyPriceSnapshotPaise: 24900,
    });
    // Shop B: TRIAL Basic plan
    stores.subscriptions.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: shopB._id,
      planId: basicPlan._id,
      status: 'TRIAL',
      trialStartedAt: new Date('2026-04-01T00:00:00.000Z'),
      trialEndsAt: new Date(now + 30 * 86_400_000),
      currentPeriodStart: null,
      currentPeriodEnd: null,
      gracePeriodEndsAt: new Date(now + 37 * 86_400_000),
      nextRenewalAt: new Date(now + 30 * 86_400_000),
      monthlyPriceSnapshotPaise: 9900,
    });
    // Shop C: SUSPENDED Business plan (never paid)
    stores.subscriptions.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: shopC._id,
      planId: businessPlan._id,
      status: 'SUSPENDED',
      trialStartedAt: new Date('2026-04-10T00:00:00.000Z'),
      trialEndsAt: new Date('2026-06-10T00:00:00.000Z'),
      currentPeriodStart: null,
      currentPeriodEnd: null,
      gracePeriodEndsAt: null,
      nextRenewalAt: null,
      monthlyPriceSnapshotPaise: 49900,
    });

    stores.customers.push(
      { _id: new mongoose.Types.ObjectId(), shopId: shopA._id, status: 'ACTIVE' },
      { _id: new mongoose.Types.ObjectId(), shopId: shopA._id, status: 'ACTIVE' },
      { _id: new mongoose.Types.ObjectId(), shopId: shopB._id, status: 'PAUSED' }
    );

    // SaaS Subscription Payments: 2 VERIFIED (March IST & April IST), 1 PENDING, 1 REJECTED
    stores.saasPayments.push(
      {
        _id: new mongoose.Types.ObjectId(),
        shopId: shopA._id,
        planId: proPlan._id,
        planCodeSnapshot: 'PRO',
        planNameSnapshot: 'Professional',
        amountPaise: 24900,
        status: 'VERIFIED',
        verifiedAt: new Date('2026-03-31T18:29:59.000Z'), // March IST (Q1)
      },
      {
        _id: new mongoose.Types.ObjectId(),
        shopId: shopA._id,
        planId: proPlan._id,
        planCodeSnapshot: 'PRO',
        planNameSnapshot: 'Professional',
        amountPaise: 49800,
        status: 'VERIFIED',
        verifiedAt: new Date('2026-03-31T18:30:00.000Z'), // April 1 IST (Q2)
      },
      {
        _id: new mongoose.Types.ObjectId(),
        shopId: shopB._id,
        planId: basicPlan._id,
        planCodeSnapshot: 'BASIC',
        planNameSnapshot: 'Basic',
        amountPaise: 9900,
        status: 'PENDING_VERIFICATION',
        verifiedAt: null,
      },
      {
        _id: new mongoose.Types.ObjectId(),
        shopId: shopC._id,
        planId: businessPlan._id,
        planCodeSnapshot: 'BUSINESS',
        planNameSnapshot: 'Business',
        amountPaise: 49900,
        status: 'REJECTED',
        verifiedAt: new Date('2026-04-05T10:00:00.000Z'),
      }
    );
  });

  it('enforces strict SUPER_ADMIN-only authorization and query validation on analytics endpoints', async () => {
    await request(app).get('/api/admin/analytics').expect(401);
    await request(app).get('/api/admin/analytics/storage').expect(401);
    await request(app).get('/api/admin/analytics/health').expect(401);

    const ownerCookie = cookieForUser(shopOwner);
    const empCookie = cookieForUser(employee);

    await request(app)
      .get('/api/admin/analytics')
      .set('Cookie', ownerCookie)
      .expect(403);
    await request(app)
      .get('/api/admin/analytics/storage')
      .set('Cookie', ownerCookie)
      .expect(403);
    await request(app)
      .get('/api/admin/analytics/health')
      .set('Cookie', empCookie)
      .expect(403);

    const adminCookie = cookieForUser(superAdmin);
    await request(app)
      .get('/api/admin/analytics?period=WEEKLY')
      .set('Cookie', adminCookie)
      .expect(400);
    await request(app)
      .get('/api/admin/analytics?period=QUARTERLY&quarter=5&year=2026')
      .set('Cookie', adminCookie)
      .expect(400);
  });

  it('calculates deterministic IST monthly/quarterly/annual ranges and separates verified SaaS revenue from pending/rejected', async () => {
    const adminCookie = cookieForUser(superAdmin);

    // Check April 2026 IST monthly boundary
    const aprilRes = await request(app)
      .get('/api/admin/analytics?period=MONTHLY&month=2026-04')
      .set('Cookie', adminCookie)
      .expect(200);

    const april = aprilRes.body.data;
    expect(april.range.timezone).toBe('Asia/Kolkata');
    expect(april.range.startIso).toBe('2026-03-31T18:30:00.000Z');
    expect(april.range.endExclusiveIso).toBe('2026-04-30T18:30:00.000Z');

    // Only shopB (2026-03-31T18:30Z = Apr 1 IST) and shopC (Apr 10 IST) fall in April 2026
    expect(april.business.newlyRegisteredInPeriod).toBe(2);
    expect(april.business.totalShops).toBe(3);
    expect(april.business.activeShops).toBe(2);
    expect(april.business.suspendedShops).toBe(1);
    expect(april.business.totalActiveCustomers).toBe(2);
    expect(april.business.totalPausedCustomers).toBe(1);
    expect(april.business.totalActiveEmployees).toBe(2);
    expect(april.business.trialToPaidConversion.convertedShopsCount).toBe(1);
    expect(april.business.trialToPaidConversion.totalTrackedShopsCount).toBe(3);

    // Revenue isolation: PENDING (9900) and REJECTED (49900) excluded!
    // Total verified = 24900 + 49800 = 74700; April verified = 49800; Projected MRR = 24900; ARR = 298800
    expect(april.revenue.verifiedRevenueTotalPaise).toBe(74700);
    expect(april.revenue.verifiedRevenueInPeriodPaise).toBe(49800);
    expect(april.revenue.pendingVerificationCount).toBe(1);
    expect(april.revenue.pendingVerificationAmountPaise).toBe(9900);
    expect(april.revenue.projectedActiveMrrPaise).toBe(24900);
    expect(april.revenue.projectedArrPaise).toBe(24900 * 12);

    // Q1 2026 IST should include shopA (Mar 31 23:59:59.999 IST) and its 24900 payment
    const q1Res = await request(app)
      .get('/api/admin/analytics?period=QUARTERLY&quarter=1&year=2026')
      .set('Cookie', adminCookie)
      .expect(200);
    expect(q1Res.body.data.business.newlyRegisteredInPeriod).toBe(1);
    expect(q1Res.body.data.revenue.verifiedRevenueInPeriodPaise).toBe(24900);

    // Annual 2026 helper buckets all 12 months cleanly
    const annualRange = resolveIstAnalyticsDateRange({
      period: 'ANNUAL',
      year: 2026,
    });
    expect(annualRange.trendBuckets).toHaveLength(12);
    expect(annualRange.startIso).toBe('2025-12-31T18:30:00.000Z');
  });

  it('distinguishes logical vs compressed storage, uses Atlas M0 logical+index accounting with DATABASE_ONLY scope, enforces 15-minute cache, and fires 60%/80%/90% alerts', async () => {
    const adminCookie = cookieForUser(superAdmin);

    // Lower quota to 150 MB via settings -> 140 MB (120 MB dataSize + 20 MB indexSize) = 93.33% => CRITICAL_90
    await request(app)
      .patch('/api/admin/settings')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ storageQuotaMb: 150 })
      .expect(200);

    const first = await request(app)
      .get('/api/admin/analytics/storage')
      .set('Cookie', adminCookie)
      .expect(200);

    const s1 = first.body.data.storage;
    expect(s1.statsAvailable).toBe(true);
    expect(s1.scope).toBe('DATABASE_ONLY');
    expect(s1.cache.cached).toBe(false);
    expect(s1.measured.logicalDataSizeBytes).toBe(120 * 1024 * 1024);
    expect(s1.measured.compressedStorageSizeBytes).toBe(40 * 1024 * 1024);
    expect(s1.measured.indexSizeBytes).toBe(20 * 1024 * 1024);
    expect(s1.measured.compressedDiskFootprintBytes).toBe(60 * 1024 * 1024);
    expect(s1.measured.atlasM0QuotaFootprintBytes).toBe(140 * 1024 * 1024);
    expect(s1.measured.estimatedAtlasFootprintBytes).toBe(140 * 1024 * 1024);
    expect(s1.quota.scope).toBe('DATABASE_ONLY');
    expect(s1.quota.accountingBasis).toBe('LOGICAL_DATA_PLUS_INDEXES');
    expect(s1.quota.sharedClusterNote).toContain('Database-only');
    expect(s1.quota.alertLevel).toBe('CRITICAL_90');
    expect(s1.growthEstimate.isEstimate).toBe(true);
    expect(s1.topCollections[0].name).toBe('deliveryitems');

    const commandCountAfterFirst = dbCommandSpy.mock.calls.length;

    // Second request uses 15-minute cache (no extra dbStats/collStats commands)
    const second = await request(app)
      .get('/api/admin/analytics/storage')
      .set('Cookie', adminCookie)
      .expect(200);
    expect(second.body.data.storage.cache.cached).toBe(true);
    expect(dbCommandSpy.mock.calls.length).toBe(commandCountAfterFirst);

    // Manual refresh bypasses cache
    const refreshed = await request(app)
      .get('/api/admin/analytics/storage?refresh=true')
      .set('Cookie', adminCookie)
      .expect(200);
    expect(refreshed.body.data.storage.cache.cached).toBe(false);
    expect(dbCommandSpy.mock.calls.length).toBeGreaterThan(
      commandCountAfterFirst
    );

    // Threshold checks at 165 MB (84.85% -> WARNING_80) and 200 MB (70.0% -> NOTICE_60)
    const warnSnap = await getDatabaseStorageSnapshot({ quotaMb: 165 });
    expect(warnSnap.quota.alertLevel).toBe('WARNING_80');
    const noticeSnap = await getDatabaseStorageSnapshot({ quotaMb: 200 });
    expect(noticeSnap.quota.alertLevel).toBe('NOTICE_60');
  });

  it('reports unavailable storage metrics explicitly instead of returning zero when dbStats fails', async () => {
    const adminCookie = cookieForUser(superAdmin);
    mockDbRuntime.commandThrows = true;

    const res = await request(app)
      .get('/api/admin/analytics?refresh=true&storageRefresh=true')
      .set('Cookie', adminCookie)
      .expect(200);

    const { storage, alerts } = res.body.data;
    expect(storage.statsAvailable).toBe(false);
    expect(storage.unavailableReason).toContain('[REDACTED_MONGODB_URI]');
    expect(storage.unavailableReason).not.toContain('SuperSecret');
    expect(storage.measured.logicalDataSizeBytes).toBeNull();
    expect(storage.measured.compressedStorageSizeBytes).toBeNull();
    expect(storage.measured.indexSizeBytes).toBeNull();
    expect(storage.measured.estimatedAtlasFootprintBytes).toBeNull();
    expect(storage.quota.utilizationPercent).toBeNull();
    expect(storage.quota.alertLevel).toBe('UNKNOWN');
    expect(storage.growthEstimate.methodology).toBe('UNAVAILABLE');
    expect(
      alerts.some((a: { id: string }) => a.id === 'storage-unavailable')
    ).toBe(true);
  });

  it('tracks process-local API latency, cold start timing, operational alerts, and redacts PII/secrets from recent errors', async () => {
    const adminCookie = cookieForUser(superAdmin);

    recordDbConnectDuration(415);
    recordSanitizedRuntimeError({
      statusCode: 500,
      code: 'DB_ERROR',
      method: 'GET',
      path: `/api/shops/${String(shopA._id)}/invoices?token=abc`,
      message:
        'Failed connecting mongodb+srv://user:pass123@cluster.net/db with Bearer eyJhbGciOiJIUzI1NiJ9 for owner@dairy.in +91 9876543210',
    });

    // Trigger an analytics request first so API latency buffer captures real request telemetry
    const overviewRes = await request(app)
      .get('/api/admin/analytics')
      .set('Cookie', adminCookie)
      .expect(200);

    const healthRes = await request(app)
      .get('/api/admin/analytics/health')
      .set('Cookie', adminCookie)
      .expect(200);

    const health = healthRes.body.data.health;
    expect(health.version).toBeTruthy();
    expect(health.database.ready).toBe(true);
    expect(health.database.transactionsSupported).toBe(true);
    expect(health.coldStart.dbConnectDurationMs).toBe(415);
    expect(typeof health.coldStart.isRecentColdStart).toBe('boolean');
    expect(health.apiMetrics.scope).toBe('PROCESS_LOCAL');
    expect(health.apiMetrics.totalRequests).toBeGreaterThanOrEqual(1);
    expect(health.apiMetrics.avgLatencyMs).not.toBeNull();

    // Verify full redaction on sanitized error entry
    expect(health.recentErrors).toHaveLength(1);
    const errEntry = health.recentErrors[0];
    expect(errEntry.path).toBe('/api/shops/:id/invoices');
    expect(errEntry.message).toContain('[REDACTED_MONGODB_URI]');
    expect(errEntry.message).toContain('Bearer [REDACTED_TOKEN]');
    expect(errEntry.message).toContain('[REDACTED_EMAIL]');
    expect(errEntry.message).toContain('[REDACTED_PHONE]');
    expect(errEntry.message).not.toContain('pass123');
    expect(errEntry.message).not.toContain('9876543210');

    // Operational alerts detect pending UTR payments & expiring shopA
    const alertIds = overviewRes.body.data.alerts.map(
      (a: { id: string }) => a.id
    );
    expect(alertIds).toContain('pending-payments');
    expect(alertIds).toContain('upcoming-expirations');
  });
});
