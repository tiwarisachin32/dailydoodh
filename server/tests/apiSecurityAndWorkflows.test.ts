import mongoose from 'mongoose';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// In-memory Mongoose store harness for isolated Supertest API integration testing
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
    if (cond instanceof RegExp) {
      if (typeof val !== 'string' || !cond.test(val)) return false;
    } else if (
      typeof cond === 'object' &&
      cond !== null &&
      '$in' in cond &&
      Array.isArray((cond as { $in: unknown[] }).$in)
    ) {
      const allowed = (cond as { $in: unknown[] }).$in.map(String);
      if (!allowed.includes(String(val))) return false;
    } else if (cond === null) {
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
  let populateFields: string[] = [];

  const q = {
    select(sel: string) {
      if (sel.includes('+passwordHash')) includePassword = true;
      return q;
    },
    session() {
      return q;
    },
    sort(spec: Record<string, 1 | -1>) {
      const entries = Object.entries(spec);
      result.sort((a, b) => {
        for (const [k, dir] of entries) {
          const av = a[k] instanceof Date ? (a[k] as Date).getTime() : String(a[k] ?? '');
          const bv = b[k] instanceof Date ? (b[k] as Date).getTime() : String(b[k] ?? '');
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
    populate(field: string) {
      populateFields.push(field);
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
          for (const pf of populateFields) {
            if (pf === 'planId') {
              copy.planId =
                stores.plans.find((p) => String(p._id) === String(copy.planId)) ??
                copy.planId;
            }
            if (pf === 'shopId') {
              copy.shopId =
                stores.shops.find((s) => String(s._id) === String(copy.shopId)) ??
                copy.shopId;
            }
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
    async deleteOne(filter: Record<string, unknown>) {
      const col = getCollection();
      const idx = col.findIndex((d) => matchesFilter(d, filter));
      if (idx >= 0) col.splice(idx, 1);
      return { deletedCount: idx >= 0 ? 1 : 0 };
    },
    findOneAndUpdate(
      filter: Record<string, unknown>,
      update: Record<string, unknown>,
      options: { upsert?: boolean; new?: boolean } = {}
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
      if (target) {
        if (update.$set && typeof update.$set === 'object') {
          Object.assign(target, update.$set);
        }
        if (update.$inc && typeof update.$inc === 'object') {
          for (const [k, delta] of Object.entries(
            update.$inc as Record<string, number>
          )) {
            target[k] = Number(target[k] ?? 0) + Number(delta);
          }
        }
        target.updatedAt = new Date();
      }
      return makeQuery(col, target ? [target] : [], omitFields, true);
    },
  };
}

vi.mock('../src/config/database.ts', () => ({
  isDatabaseConnected: () => true,
  pingDatabase: async () => true,
  supportsMongoTransactions: async () => false,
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
vi.mock('../src/models/Customer.ts', () => ({
  CustomerModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/DeliveryRoute.ts', () => ({
  DeliveryRouteModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/EmployeeProfile.ts', () => ({
  EmployeeProfileModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/Product.ts', () => ({
  ProductModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/ProductPrice.ts', () => ({
  ProductPriceModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerSubscription.ts', () => ({
  CustomerSubscriptionModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerSubscriptionRevision.ts', () => ({
  CustomerSubscriptionRevisionModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/DeliveryStop.ts', () => ({
  DeliveryStopModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/DeliveryItem.ts', () => ({
  DeliveryItemModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/DeliveryEvent.ts', () => ({
  DeliveryEventModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/DeliveryOperationRequest.ts', () => ({
  DeliveryOperationRequestModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerDeliveryException.ts', () => ({
  CustomerDeliveryExceptionModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/EmployeeLeave.ts', () => ({
  EmployeeLeaveModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/TemporaryDeliveryAssignment.ts', () => ({
  TemporaryDeliveryAssignmentModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/ShopHoliday.ts', () => ({
  ShopHolidayModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/OperationalExceptionEvent.ts', () => ({
  OperationalExceptionEventModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/BillingPeriod.ts', () => ({
  BillingPeriodModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/BulkBillingJob.ts', () => ({
  BulkBillingJobModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerAccountBalance.ts', () => ({
  CustomerAccountBalanceModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerLedgerEntry.ts', () => ({
  CustomerLedgerEntryModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerPayment.ts', () => ({
  CustomerPaymentModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerRefund.ts', () => ({
  CustomerRefundModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/Expense.ts', () => ({
  ExpenseModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/ExpenseCategory.ts', () => ({
  ExpenseCategoryModel: buildModelMock(() => stores.expenseCategories, {
    status: 'ACTIVE',
    isDefault: false,
  }),
}));
vi.mock('../src/models/ShopCounter.ts', () => ({
  ShopCounterModel: buildModelMock(() => stores.shopCounters, {
    countedCustomers: 0,
    activeEmployees: 0,
    customerSeq: 0,
    employeeSeq: 0,
    routeSeq: 0,
    productSeq: 0,
    subscriptionSeq: 0,
    holidayLockVersion: 0,
    leaveLockVersion: 0,
    invoiceSeq: 0,
    paymentSeq: 0,
    refundSeq: 0,
    adjustmentSeq: 0,
    expenseSeq: 0,
    expenseCategorySeq: 0,
    ledgerEntrySeq: 0,
    bulkBillingJobSeq: 0,
  }),
}));
vi.mock('../src/models/FinancialAdjustment.ts', () => ({
  FinancialAdjustmentModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/FinancialAuditEvent.ts', () => ({
  FinancialAuditEventModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/FinancialOperationRequest.ts', () => ({
  FinancialOperationRequestModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/Invoice.ts', () => ({
  InvoiceModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/InvoiceDeliverySource.ts', () => ({
  InvoiceDeliverySourceModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/InvoiceLine.ts', () => ({
  InvoiceLineModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/PaymentAllocation.ts', () => ({
  PaymentAllocationModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/SaaSSubscriptionPayment.ts', () => ({
  SaaSSubscriptionPaymentModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/ShopSubscriptionHistory.ts', () => ({
  ShopSubscriptionHistoryModel: buildModelMock(() => [], {}),
}));

import { createApiApp } from '../src/app.ts';
import { validateIsolatedTestConfig } from '../src/config/testDatabase.ts';
import {
  ensureDefaultPlansAndSettings,
  initializeSuperAdminFromEnv,
} from '../src/services/initService.ts';
import { assertTenantOwnership } from '../src/middleware/tenant.ts';
import { hashPassword } from '../src/utils/password.ts';

const app = createApiApp();

describe('DailyDoodh Phase 1 API, Security, Multi-Tenancy & Onboarding', () => {
  beforeEach(() => {
    stores.users.length = 0;
    stores.shops.length = 0;
    stores.plans.length = 0;
    stores.subscriptions.length = 0;
    stores.settings.length = 0;
    stores.auditLogs.length = 0;
    stores.shopCounters.length = 0;
    stores.expenseCategories.length = 0;
  });

  it('initializes default plans & Super Admin idempotently without overwriting existing credentials', async () => {
    await expect(
      initializeSuperAdminFromEnv({
        SUPER_ADMIN_NAME: 'Platform Owner',
        SUPER_ADMIN_EMAIL: 'admin@dailydoodh.in',
        SUPER_ADMIN_MOBILE: '9999900000',
        SUPER_ADMIN_PASSWORD: 'password123', // Weak password must fail
      })
    ).rejects.toThrow();

    const first = await initializeSuperAdminFromEnv({
      SUPER_ADMIN_NAME: 'Platform Owner',
      SUPER_ADMIN_EMAIL: 'admin@dailydoodh.in',
      SUPER_ADMIN_MOBILE: '9999900000',
      SUPER_ADMIN_PASSWORD: 'StrongAdminPassword1!',
    });

    expect(first.superAdmin.created).toBe(true);
    expect(first.defaults.plansCreated).toEqual([
      'BASIC',
      'PROFESSIONAL',
      'BUSINESS',
    ]);
    expect(first.defaults.settingsCreated).toBe(true);
    expect(stores.plans).toHaveLength(3);

    const basic = stores.plans.find((p) => p.planCode === 'BASIC')!;
    expect(basic.monthlyPricePaise).toBe(9900);
    expect(basic.maxCustomers).toBe(100);
    expect(basic.maxEmployees).toBe(3);

    // Second run with different password MUST NOT overwrite existing Super Admin
    const second = await initializeSuperAdminFromEnv({
      SUPER_ADMIN_NAME: 'Attacker Override',
      SUPER_ADMIN_EMAIL: 'admin@dailydoodh.in',
      SUPER_ADMIN_MOBILE: '9999900000',
      SUPER_ADMIN_PASSWORD: 'AnotherStrongPassword2!',
    });

    expect(second.superAdmin.created).toBe(false);
    expect(second.superAdmin.reason).toBe('ALREADY_EXISTS');
    expect(second.defaults.plansCreated).toEqual([]);
    expect(second.defaults.settingsCreated).toBe(false);
    expect(stores.users).toHaveLength(1);
  });

  it('handles Super Admin login, rejects invalid credentials, enforces RBAC, and excludes passwordHash', async () => {
    await initializeSuperAdminFromEnv({
      SUPER_ADMIN_NAME: 'Platform Owner',
      SUPER_ADMIN_EMAIL: 'admin@dailydoodh.in',
      SUPER_ADMIN_MOBILE: '9999900000',
      SUPER_ADMIN_PASSWORD: 'StrongAdminPassword1!',
    });

    const badLogin = await request(app)
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: 'admin@dailydoodh.in', password: 'WrongPassword99' });
    expect(badLogin.status).toBe(401);

    const agent = request.agent(app);
    const loginRes = await agent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        identifier: '9999900000',
        password: 'StrongAdminPassword1!',
      });

    expect(loginRes.status).toBe(200);
    expect(loginRes.headers['set-cookie']).toBeDefined();
    expect(loginRes.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(loginRes.body.data.user.role).toBe('SUPER_ADMIN');
    expect(loginRes.body.data.user.passwordHash).toBeUndefined();

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.passwordHash).toBeUndefined();

    const emptyShopsRes = await agent.get('/api/admin/shops');
    expect(emptyShopsRes.status).toBe(200);
    expect(emptyShopsRes.body.data.shops).toEqual([]);
  });

  it('onboards a shop with 2-month Basic trial, prevents duplicate owners, and enforces forced password change', async () => {
    await initializeSuperAdminFromEnv({
      SUPER_ADMIN_NAME: 'Platform Owner',
      SUPER_ADMIN_EMAIL: 'admin@dailydoodh.in',
      SUPER_ADMIN_MOBILE: '9999900000',
      SUPER_ADMIN_PASSWORD: 'StrongAdminPassword1!',
    });

    const adminAgent = request.agent(app);
    await adminAgent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: 'admin@dailydoodh.in', password: 'StrongAdminPassword1!' });

    const shopPayload = {
      shopName: 'Kaveri Milk Dairy',
      ownerName: 'Suresh Kumar',
      mobile: '9876543210',
      email: 'suresh@kaveridairy.in',
      address: '12 Market Road',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      initialPassword: 'TempShopPassword1!',
    };

    const createRes = await adminAgent
      .post('/api/admin/shops')
      .set('X-Requested-With', 'DailyDoodh')
      .send(shopPayload);

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.shop.shopCode).toMatch(/^DD-/);
    expect(createRes.body.data.owner.role).toBe('SHOP_OWNER');
    expect(createRes.body.data.owner.mustChangePassword).toBe(true);
    expect(createRes.body.data.owner.passwordHash).toBeUndefined();
    expect(createRes.body.data.subscription.status).toBe('TRIAL');
    expect(createRes.body.data.subscription.customerLimitSnapshot).toBe(100);
    expect(createRes.body.data.subscription.employeeLimitSnapshot).toBe(3);

    // Duplicate owner mobile/email rejected
    const dupRes = await adminAgent
      .post('/api/admin/shops')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ ...shopPayload, shopName: 'Another Dairy' });
    expect(dupRes.status).toBe(409);

    // Shop owner signs in -> forced password change blocks shop dashboard until password updated
    const ownerAgent = request.agent(app);
    const ownerLogin = await ownerAgent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9876543210', password: 'TempShopPassword1!' });
    expect(ownerLogin.status).toBe(200);

    const blockedDashboard = await ownerAgent.get('/api/shop/dashboard');
    expect(blockedDashboard.status).toBe(403);
    expect(blockedDashboard.body.error.code).toBe('PASSWORD_CHANGE_REQUIRED');

    const changePw = await ownerAgent
      .post('/api/auth/change-password')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        currentPassword: 'TempShopPassword1!',
        newPassword: 'OwnerNewPassword2!',
      });
    expect(changePw.status).toBe(200);

    const allowedDashboard = await ownerAgent.get('/api/shop/dashboard');
    expect(allowedDashboard.status).toBe(200);
    expect(allowedDashboard.body.data.shop.shopName).toBe('Kaveri Milk Dairy');

    // Unauthorized plan modification & admin access rejected for Shop Owner
    const planId = String(stores.plans[0]._id);
    const unauthPlanEdit = await ownerAgent
      .patch(`/api/admin/plans/${planId}`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ monthlyPricePaise: 100 });
    expect(unauthPlanEdit.status).toBe(403);
    expect(unauthPlanEdit.body.error.code).toBe('FORBIDDEN_ROLE');

    // Plan edit by Super Admin preserves existing subscription snapshots
    const adminPlanEdit = await adminAgent
      .patch(`/api/admin/plans/${planId}`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ monthlyPricePaise: 14900, maxCustomers: 150 });
    expect(adminPlanEdit.status).toBe(200);
    expect(stores.subscriptions[0].monthlyPriceSnapshotPaise).toBe(9900);
    expect(stores.subscriptions[0].customerLimitSnapshot).toBe(100);
  });

  it('rejects inactive users, enforces cross-shop isolation, and restricts expired shops to read-only', async () => {
    await ensureDefaultPlansAndSettings();
    const basicPlan = stores.plans.find((p) => p.planCode === 'BASIC')!;

    const shopAId = new mongoose.Types.ObjectId();
    const shopBId = new mongoose.Types.ObjectId();

    stores.shops.push(
      {
        _id: shopAId,
        shopCode: 'DD-SHOPA1',
        shopName: 'Shop A Dairy',
        ownerName: 'Owner A',
        mobile: '9111111111',
        email: 'a@dairy.in',
        address: 'Addr A',
        city: 'Pune',
        state: 'MH',
        postalCode: '411001',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        billingCycle: 'CALENDAR_MONTH',
        status: 'ACTIVE',
      },
      {
        _id: shopBId,
        shopCode: 'DD-SHOPB2',
        shopName: 'Shop B Dairy',
        ownerName: 'Owner B',
        mobile: '9222222222',
        email: 'b@dairy.in',
        address: 'Addr B',
        city: 'Pune',
        state: 'MH',
        postalCode: '411002',
        currency: 'INR',
        timezone: 'Asia/Kolkata',
        billingCycle: 'CALENDAR_MONTH',
        status: 'ACTIVE',
      }
    );

    const pwHash = await hashPassword('ValidPass123!');
    stores.users.push(
      {
        _id: new mongoose.Types.ObjectId(),
        name: 'Owner A',
        email: 'a@dairy.in',
        mobile: '9111111111',
        passwordHash: pwHash,
        role: 'SHOP_OWNER',
        shopId: shopAId,
        status: 'ACTIVE',
        mustChangePassword: false,
      },
      {
        _id: new mongoose.Types.ObjectId(),
        name: 'Inactive Employee',
        email: null,
        mobile: '9333333333',
        passwordHash: pwHash,
        role: 'DELIVERY_EMPLOYEE',
        shopId: shopAId,
        status: 'INACTIVE',
        mustChangePassword: false,
      },
      {
        _id: new mongoose.Types.ObjectId(),
        name: 'Active Employee',
        email: null,
        mobile: '9444444444',
        passwordHash: pwHash,
        role: 'DELIVERY_EMPLOYEE',
        shopId: shopAId,
        status: 'ACTIVE',
        mustChangePassword: false,
      }
    );

    // Expired trial & expired grace period for Shop A
    const pastTrialEnd = new Date(Date.now() - 20 * 24 * 60 * 60 * 1000);
    const pastGraceEnd = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    stores.subscriptions.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      planId: basicPlan._id,
      status: 'TRIAL',
      trialStartedAt: new Date(Date.now() - 80 * 24 * 60 * 60 * 1000),
      trialEndsAt: pastTrialEnd,
      currentPeriodStart: null,
      currentPeriodEnd: null,
      gracePeriodEndsAt: pastGraceEnd,
      nextRenewalAt: pastTrialEnd,
      customerLimitSnapshot: 100,
      employeeLimitSnapshot: 3,
      monthlyPriceSnapshotPaise: 9900,
    });

    // 1. Inactive user login rejected
    const inactiveRes = await request(app)
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9333333333', password: 'ValidPass123!' });
    expect(inactiveRes.status).toBe(403);
    expect(inactiveRes.body.error.code).toBe('ACCOUNT_INACTIVE');

    // 2. Delivery employee cannot access shop owner financial/settings endpoints
    const empAgent = request.agent(app);
    await empAgent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9444444444', password: 'ValidPass123!' });
    const empForbidden = await empAgent.get('/api/shop/subscription');
    expect(empForbidden.status).toBe(403);

    const empDash = await empAgent.get('/api/employee/dashboard');
    expect(empDash.status).toBe(200);
    expect(empDash.body.data.shop.upiId).toBeUndefined();

    // 3. Shop Owner A login -> Cross-shop tampering rejected, expired shop read-only enforced
    const ownerAAgent = request.agent(app);
    await ownerAAgent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9111111111', password: 'ValidPass123!' });

    // Attempt to override shopId in body -> rejected by requireTenantScope
    const crossTenantBody = await ownerAAgent
      .patch('/api/shop/profile')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ shopId: String(shopBId), shopName: 'Hacked' });
    expect(crossTenantBody.status).toBe(403);
    expect(crossTenantBody.body.error.code).toBe('CROSS_TENANT_FORBIDDEN');

    // Reusable ownership assertion rejects guessed Shop B ID
    expect(() => assertTenantOwnership(shopBId, String(shopAId))).toThrow();

    // Expired subscription blocks write operations (403 SUBSCRIPTION_READ_ONLY)
    const expiredWrite = await ownerAAgent
      .patch('/api/shop/profile')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ shopName: 'Updated Name' });
    expect(expiredWrite.status).toBe(403);
    expect(expiredWrite.body.error.code).toBe('SUBSCRIPTION_READ_ONLY');

    // Subscription & read endpoints remain accessible after expiry
    const subRead = await ownerAAgent.get('/api/shop/subscription');
    expect(subRead.status).toBe(200);
    expect(subRead.body.data.subscriptionState.effectiveStatus).toBe('EXPIRED');
    expect(subRead.body.data.subscriptionState.isReadOnly).toBe(true);
  });

  it('invalidates existing JWT sessions after password change and Super Admin password reset', async () => {
    await initializeSuperAdminFromEnv({
      SUPER_ADMIN_NAME: 'Platform Owner',
      SUPER_ADMIN_EMAIL: 'admin@dailydoodh.in',
      SUPER_ADMIN_MOBILE: '9999900000',
      SUPER_ADMIN_PASSWORD: 'StrongAdminPassword1!',
    });

    const adminAgent = request.agent(app);
    await adminAgent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: 'admin@dailydoodh.in', password: 'StrongAdminPassword1!' });

    const createRes = await adminAgent
      .post('/api/admin/shops')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        shopName: 'Session Dairy',
        ownerName: 'Ramesh',
        mobile: '9888877777',
        email: 'ramesh@sessiondairy.in',
        address: '45 Milk Colony',
        city: 'Jaipur',
        state: 'Rajasthan',
        postalCode: '302001',
        initialPassword: 'InitialPassword1!',
      });
    expect(createRes.status).toBe(201);
    const shopId = createRes.body.data.shop._id;

    // Two concurrent owner sessions
    const ownerSession1 = request.agent(app);
    const ownerSession2 = request.agent(app);
    await ownerSession1
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9888877777', password: 'InitialPassword1!' });
    await ownerSession2
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9888877777', password: 'InitialPassword1!' });

    // Owner changes password on session 1 -> session 1 gets rotated cookie, session 2 is revoked
    const pwChangeRes = await ownerSession1
      .post('/api/auth/change-password')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        currentPassword: 'InitialPassword1!',
        newPassword: 'UpdatedPassword2!',
      });
    expect(pwChangeRes.status).toBe(200);

    const s1AfterChange = await ownerSession1.get('/api/shop/dashboard');
    expect(s1AfterChange.status).toBe(200);

    const s2AfterChange = await ownerSession2.get('/api/shop/dashboard');
    expect(s2AfterChange.status).toBe(401);
    expect(s2AfterChange.body.error.code).toBe('SESSION_INVALIDATED');

    // Super Admin resets owner access -> session 1 is also revoked immediately
    const resetRes = await adminAgent
      .post(`/api/admin/shops/${shopId}/reset-owner-access`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ temporaryPassword: 'AdminResetPass3!' });
    expect(resetRes.status).toBe(200);

    const s1AfterReset = await ownerSession1.get('/api/shop/dashboard');
    expect(s1AfterReset.status).toBe(401);
    expect(s1AfterReset.body.error.code).toBe('SESSION_INVALIDATED');
  });

  it('enforces CSRF protection, safe health payload, and isolated test DB guardrails', async () => {
    await initializeSuperAdminFromEnv({
      SUPER_ADMIN_NAME: 'Platform Owner',
      SUPER_ADMIN_EMAIL: 'admin@dailydoodh.in',
      SUPER_ADMIN_MOBILE: '9999900000',
      SUPER_ADMIN_PASSWORD: 'StrongAdminPassword1!',
    });

    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.data.ready).toBe(true);
    expect(healthRes.body.data.environment).toBe('test');
    expect(JSON.stringify(healthRes.body)).not.toContain('mongodb+srv');

    const agent = request.agent(app);
    await agent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: 'admin@dailydoodh.in', password: 'StrongAdminPassword1!' });

    // Cookie-authenticated mutation without X-Requested-With is blocked
    const missingCsrfHeader = await agent
      .patch('/api/admin/settings')
      .send({ maintenanceMode: true });
    expect(missingCsrfHeader.status).toBe(403);
    expect(missingCsrfHeader.body.error.code).toBe('CSRF_HEADER_REQUIRED');

    // Disallowed Origin is blocked
    const badOrigin = await agent
      .patch('/api/admin/settings')
      .set('Origin', 'https://evil.example.com')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ maintenanceMode: true });
    expect(badOrigin.status).toBe(403);
    expect(badOrigin.body.error.code).toBe('CSRF_ORIGIN_MISMATCH');

    // Isolated test DB validator rejects missing URI, application DB name, and matching URIs
    expect(() =>
      validateIsolatedTestConfig({
        MONGODB_TEST_URI: '',
        MONGODB_TEST_DB_NAME: 'dailydoodh_test',
      })
    ).toThrow(/MONGODB_TEST_URI/);

    expect(() =>
      validateIsolatedTestConfig({
        MONGODB_TEST_URI: 'mongodb+srv://testuser:pass@cluster.example.net/dailydoodh',
        MONGODB_TEST_DB_NAME: 'dailydoodh',
        MONGODB_DB_NAME: 'dailydoodh',
      })
    ).toThrow(/dailydoodh_test/);

    expect(() =>
      validateIsolatedTestConfig({
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.net/dailydoodh',
        MONGODB_TEST_URI: 'mongodb+srv://user:pass@cluster.example.net/dailydoodh',
        MONGODB_TEST_DB_NAME: 'dailydoodh_test',
        MONGODB_DB_NAME: 'dailydoodh',
      })
    ).toThrow(/separate credentials/);

    expect(
      validateIsolatedTestConfig({
        MONGODB_URI: 'mongodb+srv://appuser:pass@cluster.example.net/dailydoodh',
        MONGODB_TEST_URI:
          'mongodb+srv://testuser:pass@cluster.example.net/dailydoodh_test',
        MONGODB_TEST_DB_NAME: 'dailydoodh_test',
        MONGODB_DB_NAME: 'dailydoodh',
      })
    ).toEqual({
      uri: 'mongodb+srv://testuser:pass@cluster.example.net/dailydoodh_test',
      dbName: 'dailydoodh_test',
    });
  });

  it('rejects NoSQL query operators, nested operator objects, malformed ObjectIds, unexpected strict fields, and handles empty/populated $in shop queries safely', async () => {
    await initializeSuperAdminFromEnv({
      SUPER_ADMIN_NAME: 'Platform Owner',
      SUPER_ADMIN_EMAIL: 'admin@dailydoodh.in',
      SUPER_ADMIN_MOBILE: '9999900000',
      SUPER_ADMIN_PASSWORD: 'StrongAdminPassword1!',
    });

    // 1. NoSQL operator injection in login body rejected cleanly
    const operatorLogin = await request(app)
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: { $ne: null }, password: { $gt: '' } });
    expect(operatorLogin.status).toBe(400);
    expect(operatorLogin.body.error.code).toBe('INVALID_INPUT_KEYS');

    const dotKeyLogin = await request(app)
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: 'admin@dailydoodh.in', password: 'StrongAdminPassword1!', 'nested.key': 'x' });
    expect(dotKeyLogin.status).toBe(400);
    expect(dotKeyLogin.body.error.code).toBe('INVALID_INPUT_KEYS');

    const extraFieldLogin = await request(app)
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        identifier: 'admin@dailydoodh.in',
        password: 'StrongAdminPassword1!',
        role: 'SUPER_ADMIN',
      });
    expect(extraFieldLogin.status).toBe(400);
    expect(extraFieldLogin.body.error.code).toBe('VALIDATION_ERROR');

    // 2. Super Admin login & malformed ObjectId route params rejected
    const adminAgent = request.agent(app);
    await adminAgent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: 'admin@dailydoodh.in', password: 'StrongAdminPassword1!' });

    const badObjectId = await adminAgent.get('/api/admin/shops/not-an-objectid');
    expect(badObjectId.status).toBe(400);
    expect(badObjectId.body.error.code).toBe('VALIDATION_ERROR');

    // 3. NoSQL query injection ($regex, $where, $ne, unexpected params) rejected on list endpoints
    const queryOpRes = await adminAgent.get(
      '/api/admin/shops?search[$regex]=.*&status[$ne]=ACTIVE'
    );
    expect(queryOpRes.status).toBe(400);
    expect(queryOpRes.body.error.code).toBe('INVALID_INPUT_KEYS');

    const extraQueryRes = await adminAgent.get('/api/admin/shops?where=1');
    expect(extraQueryRes.status).toBe(400);
    expect(extraQueryRes.body.error.code).toBe('VALIDATION_ERROR');

    // 4. Empty-shop search returning 0 shops safely skips $in query, and non-matching search works cleanly
    const emptySearchShops = await adminAgent.get(
      '/api/admin/shops?search=NonExistentDairyXYZ'
    );
    expect(emptySearchShops.status).toBe(200);
    expect(emptySearchShops.body.data.shops).toEqual([]);

    // 5. Create two shops and confirm populated $in subscription lookup succeeds
    for (let i = 1; i <= 2; i += 1) {
      const sRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: `Dairy ${i}`,
          ownerName: `Owner ${i}`,
          mobile: `981111111${i}`,
          email: `owner${i}@dairy.in`,
          address: `${i} Milk Road`,
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: 'TempShopPassword1!',
        });
      expect(sRes.status).toBe(201);
    }

    const listPopulated = await adminAgent.get('/api/admin/shops');
    expect(listPopulated.status).toBe(200);
    expect(listPopulated.body.data.shops).toHaveLength(2);
    expect(listPopulated.body.data.shops[0].subscription).toBeDefined();
  });
});
