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
  routes: [] as AnyDoc[],
  products: [] as AnyDoc[],
  invoices: [] as AnyDoc[],
  customerPayments: [] as AnyDoc[],
  ledgerEntries: [] as AnyDoc[],
  accountBalances: [] as AnyDoc[],
  saasPayments: [] as AnyDoc[],
  subscriptionHistory: [] as AnyDoc[],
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
      if (!cond.some((sub) => matchesFilter(doc, sub as Record<string, unknown>))) {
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
      if ('$lte' in ops) {
        if (Number(val ?? 0) > Number(ops.$lte)) return false;
      }
      if ('$lt' in ops) {
        if (Number(val ?? 0) >= Number(ops.$lt)) return false;
      }
      if ('$gte' in ops) {
        if (Number(val ?? 0) < Number(ops.$gte)) return false;
      }
      if ('$gt' in ops) {
        if (Number(val ?? 0) <= Number(ops.$gt)) return false;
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
  if (path === 'ownerUserId') {
    const user = stores.users.find((u) => String(u._id) === String(id));
    return user ? { ...user } : id;
  }
  if (path === 'actorUserId' || path === 'verifiedByUserId') {
    const user = stores.users.find((u) => String(u._id) === String(id));
    return user ? { ...user } : id;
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
  let includePassword = false;
  const populatePaths: string[] = [];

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
          const av = a[k] instanceof Date ? (a[k] as Date).getTime() : Number(a[k] ?? 0);
          const bv = b[k] instanceof Date ? (b[k] as Date).getTime() : Number(b[k] ?? 0);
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
    populate(path: string) {
      populatePaths.push(path);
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
          for (const p of populatePaths) {
            copy[p] = resolvePopulatedDoc(copy[p], p);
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
  omitFields: string[] = [],
  uniqueFields: string[] = []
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
        for (const uf of uniqueFields) {
          if (
            item[uf] !== undefined &&
            item[uf] !== null &&
            col.some((d) => String(d[uf]) === String(item[uf]))
          ) {
            const err = new Error(`E11000 duplicate key error on ${uf}`) as Error & {
              code?: number;
            };
            err.code = 11000;
            throw err;
          }
        }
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
      options: { upsert?: boolean; new?: boolean } = {}
    ) {
      const col = getCollection();
      // Execute match+mutate synchronously so concurrent async callers cannot both match the same state.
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
        if (filter.shopId && !target.shopId) {
          target.shopId = filter.shopId;
        }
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
    invoicePrefix: 'DD',
    upiEnabled: false,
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
    platformUpiPayeeName: null,
    platformPaymentInstructions: null,
  }),
}));
vi.mock('../src/models/AuditLog.ts', () => ({
  AuditLogModel: buildModelMock(() => stores.auditLogs, { safeMetadata: {} }),
}));
vi.mock('../src/models/SaaSSubscriptionPayment.ts', () => ({
  SaaSSubscriptionPaymentModel: buildModelMock(
    () => stores.saasPayments,
    {
      currency: 'INR',
      status: 'PENDING_VERIFICATION',
      billingMonths: 1,
    },
    [],
    ['utrNormalized']
  ),
}));
vi.mock('../src/models/ShopSubscriptionHistory.ts', () => ({
  ShopSubscriptionHistoryModel: buildModelMock(
    () => stores.subscriptionHistory,
    {}
  ),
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
vi.mock('../src/models/Customer.ts', () => ({
  CustomerModel: buildModelMock(() => stores.customers, {
    status: 'ACTIVE',
    openingBalancePaise: 0,
    billingMode: 'MONTHLY_BILL',
    isActive: true,
  }),
}));
vi.mock('../src/models/DeliveryRoute.ts', () => ({
  DeliveryRouteModel: buildModelMock(() => stores.routes, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/EmployeeProfile.ts', () => ({
  EmployeeProfileModel: buildModelMock(() => stores.employeeProfiles, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/ExpenseCategory.ts', () => ({
  ExpenseCategoryModel: buildModelMock(() => stores.expenseCategories, {
    status: 'ACTIVE',
    isDefault: false,
  }),
}));
vi.mock('../src/models/Invoice.ts', () => ({
  InvoiceModel: buildModelMock(() => stores.invoices, {}),
}));
vi.mock('../src/models/CustomerPayment.ts', () => ({
  CustomerPaymentModel: buildModelMock(() => stores.customerPayments, {}),
}));
vi.mock('../src/models/CustomerLedgerEntry.ts', () => ({
  CustomerLedgerEntryModel: buildModelMock(() => stores.ledgerEntries, {}),
}));
vi.mock('../src/models/CustomerAccountBalance.ts', () => ({
  CustomerAccountBalanceModel: buildModelMock(() => stores.accountBalances, {}),
}));
vi.mock('../src/models/Product.ts', () => ({ ProductModel: buildModelMock(() => stores.products, {}) }));
vi.mock('../src/models/ProductPrice.ts', () => ({ ProductPriceModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerSubscription.ts', () => ({ CustomerSubscriptionModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerSubscriptionRevision.ts', () => ({ CustomerSubscriptionRevisionModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerStatusHistory.ts', () => ({ CustomerStatusHistoryModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerAssignmentHistory.ts', () => ({ CustomerAssignmentHistoryModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/OpeningBalanceHistory.ts', () => ({ OpeningBalanceHistoryModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerImportBatch.ts', () => ({ CustomerImportBatchModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/DeliveryStop.ts', () => ({ DeliveryStopModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/DeliveryItem.ts', () => ({ DeliveryItemModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/DeliveryEvent.ts', () => ({ DeliveryEventModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/DeliveryOperationRequest.ts', () => ({ DeliveryOperationRequestModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerDeliveryException.ts', () => ({ CustomerDeliveryExceptionModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/EmployeeLeave.ts', () => ({ EmployeeLeaveModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/TemporaryDeliveryAssignment.ts', () => ({ TemporaryDeliveryAssignmentModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/ShopHoliday.ts', () => ({ ShopHolidayModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/OperationalExceptionEvent.ts', () => ({ OperationalExceptionEventModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/BillingPeriod.ts', () => ({ BillingPeriodModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/BulkBillingJob.ts', () => ({ BulkBillingJobModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerRefund.ts', () => ({ CustomerRefundModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/Expense.ts', () => ({ ExpenseModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/FinancialAdjustment.ts', () => ({ FinancialAdjustmentModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/FinancialAuditEvent.ts', () => ({ FinancialAuditEventModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/FinancialOperationRequest.ts', () => ({ FinancialOperationRequestModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/InvoiceDeliverySource.ts', () => ({ InvoiceDeliverySourceModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/InvoiceLine.ts', () => ({ InvoiceLineModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/PaymentAllocation.ts', () => ({ PaymentAllocationModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/ShopLogoAsset.ts', () => ({ ShopLogoAssetModel: buildModelMock(() => [], {}) }));

import { createApiApp } from '../src/app.ts';
import { env } from '../src/config/env.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import { signAuthToken } from '../src/utils/jwt.ts';
import { hashPassword } from '../src/utils/password.ts';

const app = createApiApp();

function makeCookie(
  userId: mongoose.Types.ObjectId,
  role: 'SUPER_ADMIN' | 'SHOP_OWNER' | 'DELIVERY_EMPLOYEE',
  shopId: mongoose.Types.ObjectId | null
): string {
  const token = signAuthToken({
    sub: String(userId),
    role,
    shopId: shopId ? String(shopId) : null,
    tokenVersion: 0,
  });
  return `${env.cookieName}=${token}`;
}

describe('Phase 8.7 — SaaS Subscription, Usage Enforcement & Manual UPI Payment Verification', () => {
  let superAdminId: mongoose.Types.ObjectId;
  let adminCookie: string;
  let basicPlanId: mongoose.Types.ObjectId;
  let proPlanId: mongoose.Types.ObjectId;
  let bizPlanId: mongoose.Types.ObjectId;
  let shopAId: mongoose.Types.ObjectId;
  let ownerAId: mongoose.Types.ObjectId;
  let ownerACookie: string;
  let employeeAId: mongoose.Types.ObjectId;
  let employeeACookie: string;
  let shopBId: mongoose.Types.ObjectId;
  let ownerBId: mongoose.Types.ObjectId;
  let ownerBCookie: string;

  beforeEach(async () => {
    Object.values(stores).forEach((arr) => {
      arr.length = 0;
    });

    await ensureDefaultPlansAndSettings();

    const basic = stores.plans.find((p) => p.planCode === 'BASIC')!;
    const pro = stores.plans.find((p) => p.planCode === 'PROFESSIONAL')!;
    const biz = stores.plans.find((p) => p.planCode === 'BUSINESS')!;
    basicPlanId = basic._id;
    proPlanId = pro._id;
    bizPlanId = biz._id;

    superAdminId = new mongoose.Types.ObjectId();
    ownerAId = new mongoose.Types.ObjectId();
    employeeAId = new mongoose.Types.ObjectId();
    ownerBId = new mongoose.Types.ObjectId();
    shopAId = new mongoose.Types.ObjectId();
    shopBId = new mongoose.Types.ObjectId();

    const pwHash = await hashPassword('TestPassword123!');
    stores.users.push(
      {
        _id: superAdminId,
        name: 'Platform Admin',
        email: 'admin@dailydoodh.in',
        mobile: '9999900001',
        passwordHash: pwHash,
        role: 'SUPER_ADMIN',
        shopId: null,
        status: 'ACTIVE',
      },
      {
        _id: ownerAId,
        name: 'Owner Alpha',
        email: 'alpha@dairy.in',
        mobile: '9888800001',
        passwordHash: pwHash,
        role: 'SHOP_OWNER',
        shopId: shopAId,
        status: 'ACTIVE',
      },
      {
        _id: employeeAId,
        name: 'Rider Alpha',
        email: 'rider@dairy.in',
        mobile: '9777700001',
        passwordHash: pwHash,
        role: 'DELIVERY_EMPLOYEE',
        shopId: shopAId,
        status: 'ACTIVE',
      },
      {
        _id: ownerBId,
        name: 'Owner Beta',
        email: 'beta@dairy.in',
        mobile: '9666600001',
        passwordHash: pwHash,
        role: 'SHOP_OWNER',
        shopId: shopBId,
        status: 'ACTIVE',
      }
    );

    const now = new Date();
    const future30d = new Date(now.getTime() + 30 * 86_400_000);
    const future37d = new Date(now.getTime() + 37 * 86_400_000);

    stores.shops.push(
      {
        _id: shopAId,
        shopName: 'Alpha Dairy',
        shopCode: 'SHOP-A',
        ownerUserId: ownerAId,
        contactMobile: '9888800001',
        city: 'Pune',
        state: 'Maharashtra',
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        status: 'ACTIVE',
        upiEnabled: false,
      },
      {
        _id: shopBId,
        shopName: 'Beta Dairy',
        shopCode: 'SHOP-B',
        ownerUserId: ownerBId,
        contactMobile: '9666600001',
        city: 'Jaipur',
        state: 'Rajasthan',
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        status: 'ACTIVE',
        upiEnabled: false,
      }
    );

    // Shop A has an active Professional subscription with a grandfathered negotiated price (₹199)
    stores.subscriptions.push(
      {
        _id: new mongoose.Types.ObjectId(),
        shopId: shopAId,
        planId: proPlanId,
        status: 'ACTIVE',
        trialStartedAt: new Date(now.getTime() - 90 * 86_400_000),
        trialEndsAt: new Date(now.getTime() - 30 * 86_400_000),
        currentPeriodStart: new Date(now.getTime() - 15 * 86_400_000),
        currentPeriodEnd: future30d,
        gracePeriodEndsAt: future37d,
        nextRenewalAt: future30d,
        customerLimitSnapshot: 500,
        employeeLimitSnapshot: 10,
        monthlyPriceSnapshotPaise: 19900,
      },
      // Shop B is in an active 2-month free trial
      {
        _id: new mongoose.Types.ObjectId(),
        shopId: shopBId,
        planId: basicPlanId,
        status: 'TRIAL',
        trialStartedAt: new Date(now.getTime() - 10 * 86_400_000),
        trialEndsAt: future30d,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        gracePeriodEndsAt: future37d,
        nextRenewalAt: future30d,
        customerLimitSnapshot: 100,
        employeeLimitSnapshot: 3,
        monthlyPriceSnapshotPaise: 9900,
      }
    );

    stores.shopCounters.push(
      {
        _id: new mongoose.Types.ObjectId(),
        shopId: shopAId,
        countedCustomers: 0,
        activeEmployees: 1,
        customerSeq: 0,
        employeeSeq: 1,
      },
      {
        _id: new mongoose.Types.ObjectId(),
        shopId: shopBId,
        countedCustomers: 0,
        activeEmployees: 0,
        customerSeq: 0,
        employeeSeq: 0,
      }
    );

    adminCookie = makeCookie(superAdminId, 'SUPER_ADMIN', null);
    ownerACookie = makeCookie(ownerAId, 'SHOP_OWNER', shopAId);
    employeeACookie = makeCookie(employeeAId, 'DELIVERY_EMPLOYEE', shopAId);
    ownerBCookie = makeCookie(ownerBId, 'SHOP_OWNER', shopBId);
  });

  it('1. preserves default plan structure and protects existing paid periods & negotiated pricing when Super Admin edits plans', async () => {
    const basic = stores.plans.find((p) => p.planCode === 'BASIC')!;
    const pro = stores.plans.find((p) => p.planCode === 'PROFESSIONAL')!;
    const biz = stores.plans.find((p) => p.planCode === 'BUSINESS')!;

    expect(basic.monthlyPricePaise).toBe(9900);
    expect(basic.maxCustomers).toBe(100);
    expect(basic.maxEmployees).toBe(3);
    expect(pro.monthlyPricePaise).toBe(24900);
    expect(pro.maxCustomers).toBe(500);
    expect(pro.maxEmployees).toBe(10);
    expect(biz.monthlyPricePaise).toBe(49900);
    expect(biz.maxCustomers).toBe(2000);
    expect(biz.maxEmployees).toBe(30);

    // Super Admin updates Professional plan pricing, limits & description
    const patchRes = await request(app)
      .patch(`/api/admin/plans/${String(proPlanId)}`)
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        monthlyPricePaise: 29900,
        maxCustomers: 650,
        maxEmployees: 15,
        description: 'Updated growth tier',
        features: ['650 customers', '15 delivery staff'],
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.plan.monthlyPricePaise).toBe(29900);
    expect(patchRes.body.data.plan.description).toBe('Updated growth tier');

    // Shop A's active subscription snapshot remains unchanged (₹199 grandfathered, 500 customers, 10 employees)
    const shopSub = stores.subscriptions.find(
      (s) => String(s.shopId) === String(shopAId)
    )!;
    expect(shopSub.monthlyPriceSnapshotPaise).toBe(19900);
    expect(shopSub.customerLimitSnapshot).toBe(500);
    expect(shopSub.employeeLimitSnapshot).toBe(10);

    const shopBundleRes = await request(app)
      .get('/api/shop/subscription')
      .set('Cookie', ownerACookie);
    expect(shopBundleRes.status).toBe(200);
    const proOption = shopBundleRes.body.data.availablePlans.find(
      (o: { planCode: string }) => o.planCode === 'PROFESSIONAL'
    );
    expect(proOption.effectiveMonthlyPricePaise).toBe(19900);
    expect(proOption.isCurrentPlan).toBe(true);
    expect(proOption.requestType).toBe('RENEWAL');
  });

  it('2. enforces trial, 7-day grace, EXPIRED read-only (allowing billing reads & SaaS renewal payments), and prevents restarting trial after paid period', async () => {
    const now = Date.now();
    const shopBSub = stores.subscriptions.find(
      (s) => String(s.shopId) === String(shopBId)
    )!;

    const activeTrialBundle = await request(app)
      .get('/api/shop/subscription')
      .set('Cookie', ownerBCookie);
    expect(activeTrialBundle.status).toBe(200);
    expect(activeTrialBundle.body.data.subscriptionState.effectiveStatus).toBe('TRIAL');
    expect(activeTrialBundle.body.data.subscriptionState.isReadOnly).toBe(false);

    // Move Shop B into grace period (trialEndsAt 2 days ago, graceEnds 5 days ahead)
    shopBSub.trialEndsAt = new Date(now - 2 * 86_400_000);
    shopBSub.gracePeriodEndsAt = new Date(now + 5 * 86_400_000);

    const graceBundle = await request(app)
      .get('/api/shop/subscription')
      .set('Cookie', ownerBCookie);
    expect(graceBundle.status).toBe(200);
    expect(graceBundle.body.data.subscriptionState.effectiveStatus).toBe('GRACE_PERIOD');
    expect(graceBundle.body.data.subscriptionState.isReadOnly).toBe(false);

    // Move Shop B past grace period -> EXPIRED (read-only)
    shopBSub.trialEndsAt = new Date(now - 10 * 86_400_000);
    shopBSub.gracePeriodEndsAt = new Date(now - 3 * 86_400_000);

    const expiredCustomersRes = await request(app)
      .get('/api/shop/customers')
      .set('Cookie', ownerBCookie);
    expect(expiredCustomersRes.status).toBe(200);

    const expiredInvoicesRes = await request(app)
      .get('/api/shop/invoices')
      .set('Cookie', ownerBCookie);
    expect(expiredInvoicesRes.status).toBe(200);

    const blockedCreateCustomer = await request(app)
      .post('/api/shop/customers')
      .set('Cookie', ownerBCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Blocked Customer',
        mobile: '9111122222',
        addressLine1: 'Sector 4',
      });
    expect(blockedCreateCustomer.status).toBe(403);
    expect(blockedCreateCustomer.body.error.code).toBe('SUBSCRIPTION_READ_ONLY');

    // Configure platform UPI so EXPIRED shop can submit renewal payment even while read-only
    stores.settings[0].platformUpiEnabled = true;
    stores.settings[0].platformUpiId = 'dailydoodh.saas@upi';
    stores.settings[0].platformUpiPayeeName = 'DailyDoodh SaaS';

    const renewalPaymentRes = await request(app)
      .post('/api/shop/subscription/payments')
      .set('Cookie', ownerBCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        planId: String(basicPlanId),
        billingMonths: 1,
        utrReference: 'UTR-EXPIRED-RENEWAL-01',
        idempotencyKey: 'key-expired-01',
      });
    expect(renewalPaymentRes.status).toBe(201);
    expect(renewalPaymentRes.body.data.payment.status).toBe('PENDING_VERIFICATION');

    // SUSPENDED shop is blocked from submitting payment requests
    shopBSub.status = 'SUSPENDED';
    const suspendedPaymentRes = await request(app)
      .post('/api/shop/subscription/payments')
      .set('Cookie', ownerBCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        planId: String(basicPlanId),
        billingMonths: 1,
        utrReference: 'UTR-SUSPENDED-01',
      });
    expect(suspendedPaymentRes.status).toBe(403);
    expect(suspendedPaymentRes.body.error.code).toBe('SUBSCRIPTION_PAYMENT_NOT_ALLOWED');

    // Shop A already had a paid period (currentPeriodStart !== null) -> cannot restart trial
    const restartTrialRes = await request(app)
      .patch(`/api/admin/subscriptions/${String(shopAId)}`)
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ extendTrialMonths: 1, reason: 'Should be blocked' });
    expect(restartTrialRes.status).toBe(400);
    expect(restartTrialRes.body.error.code).toBe('TRIAL_ALREADY_USED');
  });

  it('3. enforces atomic customer & employee limits under concurrency, excludes INACTIVE customers, and safely preserves records on downgrade', async () => {
    const shopBSub = stores.subscriptions.find(
      (s) => String(s.shopId) === String(shopBId)
    )!;
    const shopBCounter = stores.shopCounters.find(
      (c) => String(c.shopId) === String(shopBId)
    )!;

    // Limit Shop B to 2 customers and 1 employee for concurrency test
    shopBSub.customerLimitSnapshot = 2;
    shopBSub.employeeLimitSnapshot = 1;
    shopBCounter.countedCustomers = 0;
    shopBCounter.activeEmployees = 0;

    // Pre-insert 1 INACTIVE customer (must NOT count against limit)
    stores.customers.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: shopBId,
      customerCode: 'CUST-999',
      fullName: 'Old Inactive Customer',
      mobile: '9000099999',
      addressLine1: 'Inactive Lane',
      status: 'INACTIVE',
      isActive: false,
    });

    // Fire 3 concurrent customer creations when limit is 2 -> strictly 2 succeed, 1 gets 403
    const customerResponses = await Promise.all([
      request(app)
        .post('/api/shop/customers')
        .set('Cookie', ownerBCookie)
        .set('X-Requested-With', 'DailyDoodh')
        .send({ fullName: 'Cust One', mobile: '9100000001', addressLine1: 'Lane 1' }),
      request(app)
        .post('/api/shop/customers')
        .set('Cookie', ownerBCookie)
        .set('X-Requested-With', 'DailyDoodh')
        .send({ fullName: 'Cust Two', mobile: '9100000002', addressLine1: 'Lane 2' }),
      request(app)
        .post('/api/shop/customers')
        .set('Cookie', ownerBCookie)
        .set('X-Requested-With', 'DailyDoodh')
        .send({ fullName: 'Cust Three', mobile: '9100000003', addressLine1: 'Lane 3' }),
    ]);

    expect(customerResponses.filter((r) => r.status === 201)).toHaveLength(2);
    const rejectedCustomer = customerResponses.find((r) => r.status === 403);
    expect(rejectedCustomer?.body.error.code).toBe('PLAN_CUSTOMER_LIMIT_REACHED');
    expect(shopBCounter.countedCustomers).toBe(2);

    // Fire 2 concurrent employee creations when limit is 1 -> strictly 1 succeeds, 1 gets 403
    const employeeResponses = await Promise.all([
      request(app)
        .post('/api/shop/employees')
        .set('Cookie', ownerBCookie)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Rider One',
          mobile: '9200000001',
          initialPassword: 'EmployeePassword1!',
        }),
      request(app)
        .post('/api/shop/employees')
        .set('Cookie', ownerBCookie)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Rider Two',
          mobile: '9200000002',
          initialPassword: 'EmployeePassword1!',
        }),
    ]);

    expect(employeeResponses.filter((r) => r.status === 201)).toHaveLength(1);
    const rejectedEmployee = employeeResponses.find((r) => r.status === 403);
    expect(rejectedEmployee?.body.error.code).toBe('PLAN_EMPLOYEE_LIMIT_REACHED');
    expect(shopBCounter.activeEmployees).toBe(1);

    // Downgrade Shop B limits below current usage (limit=1 customer): records remain intact, usage flags over-limit
    shopBSub.customerLimitSnapshot = 1;
    shopBCounter.countedCustomers = 2;

    const usageBundle = await request(app)
      .get('/api/shop/subscription')
      .set('Cookie', ownerBCookie);
    expect(usageBundle.status).toBe(200);
    expect(usageBundle.body.data.usage.activeOrPausedCustomers).toBe(2);
    expect(usageBundle.body.data.usage.isOverCustomerLimit).toBe(true);

    const blockedAfterDowngrade = await request(app)
      .post('/api/shop/customers')
      .set('Cookie', ownerBCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ fullName: 'Cust Four', mobile: '9100000004', addressLine1: 'Lane 4' });
    expect(blockedAfterDowngrade.status).toBe(403);
    expect(blockedAfterDowngrade.body.error.code).toBe('PLAN_CUSTOMER_LIMIT_REACHED');

    const inactiveCustId = String(
      stores.customers.find((c) => c.status === 'INACTIVE')!._id
    );
    const blockedReactivateAfterDowngrade = await request(app)
      .patch(`/api/shop/customers/${inactiveCustId}/status`)
      .set('Cookie', ownerBCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'ACTIVE' });
    expect(blockedReactivateAfterDowngrade.status).toBe(403);
    expect(blockedReactivateAfterDowngrade.body.error.code).toBe(
      'PLAN_CUSTOMER_LIMIT_REACHED'
    );
  });

  it('4. enforces manual UPI submission security, duplicate UTR rejection, idempotency, atomic verification, IST period extension & revenue separation', async () => {
    // Reject invalid Platform UPI ID
    const badUpiRes = await request(app)
      .patch('/api/admin/settings')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        platformUpiEnabled: true,
        platformUpiId: 'invalid upi id!',
      });
    expect(badUpiRes.status).toBe(400);

    // Save valid Platform UPI config (separate from shop UPI settings)
    const settingsRes = await request(app)
      .patch('/api/admin/settings')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        platformUpiEnabled: true,
        platformUpiId: 'DailyDoodh.Billing@okaxis',
        platformUpiPayeeName: 'DailyDoodh Platform',
        platformPaymentInstructions: 'Pay via UPI and enter your 12-digit UTR.',
      });
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.data.settings.platformUpiId).toBe(
      'dailydoodh.billing@okaxis'
    );

    const shopSubInfo = await request(app)
      .get('/api/shop/subscription')
      .set('Cookie', ownerACookie);
    expect(shopSubInfo.status).toBe(200);
    expect(shopSubInfo.body.data.platformUpi.enabled).toBe(true);
    expect(shopSubInfo.body.data.platformUpi.upiPaymentUri).toContain(
      'pa=dailydoodh.billing%40okaxis'
    );

    // Client attempting to spoof shopId is rejected at tenant guard (403) and tampered amountPaise is rejected by strict schema (400)
    const spoofRes = await request(app)
      .post('/api/shop/subscription/payments')
      .set('Cookie', ownerACookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        planId: String(bizPlanId),
        billingMonths: 3,
        utrReference: 'UTR-TAMPER-001',
        shopId: String(shopBId),
      });
    expect(spoofRes.status).toBe(403);

    const tamperAmountRes = await request(app)
      .post('/api/shop/subscription/payments')
      .set('Cookie', ownerACookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        planId: String(bizPlanId),
        billingMonths: 3,
        utrReference: 'UTR-TAMPER-002',
        amountPaise: 100,
      });
    expect(tamperAmountRes.status).toBe(400);

    // Shop A submits 3-month upgrade to Business plan (₹499 * 3 = ₹1,497 = 149700 paise)
    const submitRes = await request(app)
      .post('/api/shop/subscription/payments')
      .set('Cookie', ownerACookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        planId: String(bizPlanId),
        billingMonths: 3,
        utrReference: 'UTR-4455667788',
        notes: 'Paid via GPay',
        idempotencyKey: 'idem-shop-a-001',
      });

    expect(submitRes.status).toBe(201);
    const createdPayment = submitRes.body.data.payment;
    expect(createdPayment.status).toBe('PENDING_VERIFICATION');
    expect(createdPayment.amountPaise).toBe(49900 * 3);
    expect(String(createdPayment.shopId)).toBe(String(shopAId));
    expect(createdPayment.requestType).toBe('UPGRADE');

    // Subscription must NOT be activated before verification
    const shopASubBefore = stores.subscriptions.find(
      (s) => String(s.shopId) === String(shopAId)
    )!;
    expect(String(shopASubBefore.planId)).toBe(String(proPlanId));

    // Idempotent retry replays existing payment without duplicate creation
    const replayRes = await request(app)
      .post('/api/shop/subscription/payments')
      .set('Cookie', ownerACookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        planId: String(bizPlanId),
        billingMonths: 3,
        utrReference: 'UTR-4455667788',
        idempotencyKey: 'idem-shop-a-001',
      });
    expect(replayRes.status).toBe(200);
    expect(replayRes.body.data.idempotentReplay).toBe(true);
    expect(stores.saasPayments).toHaveLength(1);

    // Duplicate UTR from Shop B (with whitespace & lowercase variation) is rejected with 409
    const dupUtrRes = await request(app)
      .post('/api/shop/subscription/payments')
      .set('Cookie', ownerBCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        planId: String(basicPlanId),
        billingMonths: 1,
        utrReference: '  utr4455667788  ',
      });
    expect(dupUtrRes.status).toBe(409);
    expect(dupUtrRes.body.error.code).toBe('DUPLICATE_UTR_REFERENCE');

    // Before approval: verified revenue is 0, pending amount is ₹1,497, projected active MRR is ₹199
    const preApproveSummaryRes = await request(app)
      .get('/api/admin/subscriptions')
      .set('Cookie', adminCookie);
    expect(preApproveSummaryRes.status).toBe(200);
    expect(preApproveSummaryRes.body.data.statusBreakdown).toEqual({
      total: 2,
      trial: 1,
      active: 1,
      gracePeriod: 0,
      expired: 0,
      suspended: 0,
    });
    expect(preApproveSummaryRes.body.data.revenueSummary.verifiedRevenueTotalPaise).toBe(0);
    expect(
      preApproveSummaryRes.body.data.revenueSummary.pendingVerificationAmountPaise
    ).toBe(49900 * 3);
    expect(
      preApproveSummaryRes.body.data.revenueSummary.projectedActiveMonthlyRevenuePaise
    ).toBe(19900);

    // Concurrent double-approval by Super Admin -> strictly 1 succeeds, 1 returns 409
    const previousEndTime = (shopASubBefore.currentPeriodEnd as Date).getTime();
    const [approve1, approve2] = await Promise.all([
      request(app)
        .post(`/api/admin/subscription-payments/${String(createdPayment._id)}/verify`)
        .set('Cookie', adminCookie)
        .set('X-Requested-With', 'DailyDoodh')
        .send({ action: 'APPROVE', verificationNotes: 'Bank matched' }),
      request(app)
        .post(`/api/admin/subscription-payments/${String(createdPayment._id)}/verify`)
        .set('Cookie', adminCookie)
        .set('X-Requested-With', 'DailyDoodh')
        .send({ action: 'APPROVE', verificationNotes: 'Double click' }),
    ]);

    const statuses = [approve1.status, approve2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const shopASubAfter = stores.subscriptions.find(
      (s) => String(s.shopId) === String(shopAId)
    )!;
    expect(String(shopASubAfter.planId)).toBe(String(bizPlanId));
    expect(shopASubAfter.status).toBe('ACTIVE');
    expect(shopASubAfter.monthlyPriceSnapshotPaise).toBe(49900);
    expect(shopASubAfter.customerLimitSnapshot).toBe(2000);
    // Unexpired ACTIVE subscription extended seamlessly past previous currentPeriodEnd
    expect((shopASubAfter.currentPeriodEnd as Date).getTime()).toBeGreaterThan(
      previousEndTime + 80 * 86_400_000
    );

    // Reject path requires rejectionReason and preserves subscription when rejected
    const secondPayRes = await request(app)
      .post('/api/shop/subscription/payments')
      .set('Cookie', ownerBCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        planId: String(basicPlanId),
        billingMonths: 1,
        utrReference: 'UTR-BAD-991122',
      });
    expect(secondPayRes.status).toBe(201);
    const secondPayId = String(secondPayRes.body.data.payment._id);

    const rejectMissingReason = await request(app)
      .post(`/api/admin/subscription-payments/${secondPayId}/verify`)
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ action: 'REJECT' });
    expect(rejectMissingReason.status).toBe(400);

    const rejectRes = await request(app)
      .post(`/api/admin/subscription-payments/${secondPayId}/verify`)
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ action: 'REJECT', rejectionReason: 'UTR not credited in bank' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.payment.status).toBe('REJECTED');

    // Revenue summary reflects verified ₹1,497 strictly separated from ₹499 projected active MRR
    const postSummaryRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Cookie', adminCookie);
    expect(postSummaryRes.status).toBe(200);
    expect(postSummaryRes.body.data.revenueSummary.verifiedRevenueTotalPaise).toBe(
      49900 * 3
    );
    expect(postSummaryRes.body.data.revenueSummary.verifiedPaymentCount).toBe(1);
    expect(
      postSummaryRes.body.data.revenueSummary.projectedActiveMonthlyRevenuePaise
    ).toBe(49900);

    // Customer financial collections remained 100% isolated (0 docs touched)
    expect(stores.customerPayments).toHaveLength(0);
    expect(stores.invoices).toHaveLength(0);
    expect(stores.ledgerEntries).toHaveLength(0);
    expect(stores.accountBalances).toHaveLength(0);
  });

  it('5. enforces strict RBAC and cross-tenant isolation on SaaS subscription and payment routes', async () => {
    const empSubRes = await request(app)
      .get('/api/shop/subscription')
      .set('Cookie', employeeACookie);
    expect(empSubRes.status).toBe(403);

    const empPayRes = await request(app)
      .post('/api/shop/subscription/payments')
      .set('Cookie', employeeACookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        planId: String(basicPlanId),
        billingMonths: 1,
        utrReference: 'UTR-EMP-BLOCKED',
      });
    expect(empPayRes.status).toBe(403);

    const ownerAdminPayments = await request(app)
      .get('/api/admin/subscription-payments')
      .set('Cookie', ownerACookie);
    expect(ownerAdminPayments.status).toBe(403);

    const fakePayId = String(new mongoose.Types.ObjectId());
    const ownerVerifyAttempt = await request(app)
      .post(`/api/admin/subscription-payments/${fakePayId}/verify`)
      .set('Cookie', ownerACookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ action: 'APPROVE' });
    expect(ownerVerifyAttempt.status).toBe(403);
  });
});
