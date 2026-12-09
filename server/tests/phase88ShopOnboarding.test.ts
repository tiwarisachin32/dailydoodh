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
  productPrices: [] as AnyDoc[],
  customerSubscriptions: [] as AnyDoc[],
  customerSubscriptionRevisions: [] as AnyDoc[],
  shopHolidays: [] as AnyDoc[],
  deliveryStops: [] as AnyDoc[],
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

function compareOrder(a: unknown, b: unknown): number {
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() - b.getTime();
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }
  const sa = String(a ?? '');
  const sb = String(b ?? '');
  if (sa < sb) return -1;
  if (sa > sb) return 1;
  return 0;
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
        if (val === null || val === undefined || compareOrder(val, ops.$lte) > 0) {
          return false;
        }
      }
      if ('$lt' in ops) {
        if (val === null || val === undefined || compareOrder(val, ops.$lt) >= 0) {
          return false;
        }
      }
      if ('$gte' in ops) {
        if (val === null || val === undefined || compareOrder(val, ops.$gte) < 0) {
          return false;
        }
      }
      if ('$gt' in ops) {
        if (val === null || val === undefined || compareOrder(val, ops.$gt) <= 0) {
          return false;
        }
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
  if (path === 'ownerUserId' || path === 'actorUserId' || path === 'verifiedByUserId') {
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
          const cmp = compareOrder(a[k], b[k]);
          if (cmp !== 0) return cmp * dir;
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

function applyUpdateOps(target: AnyDoc, update: Record<string, unknown>) {
  if (update.$set && typeof update.$set === 'object') {
    Object.assign(target, update.$set);
  }
  if (update.$inc && typeof update.$inc === 'object') {
    for (const [k, delta] of Object.entries(update.$inc as Record<string, number>)) {
      target[k] = Number(target[k] ?? 0) + Number(delta);
    }
  }
  if (update.$addToSet && typeof update.$addToSet === 'object') {
    for (const [k, val] of Object.entries(update.$addToSet as Record<string, unknown>)) {
      const current = Array.isArray(target[k]) ? [...(target[k] as unknown[])] : [];
      if (!current.some((item) => compareValues(item, val))) {
        current.push(val);
      }
      target[k] = current;
    }
  }
  target.updatedAt = new Date();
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
    async exists(filter: Record<string, unknown> = {}) {
      const matched = getCollection().find((d) => matchesFilter(d, filter));
      return matched ? { _id: matched._id } : null;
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
    async updateOne(filter: Record<string, unknown>, update: Record<string, unknown>) {
      const col = getCollection();
      const target = col.find((d) => matchesFilter(d, filter));
      if (!target) return { matchedCount: 0, modifiedCount: 0 };
      applyUpdateOps(target, update);
      return { matchedCount: 1, modifiedCount: 1 };
    },
    async updateMany(filter: Record<string, unknown>, update: Record<string, unknown>) {
      const col = getCollection();
      const targets = col.filter((d) => matchesFilter(d, filter));
      for (const target of targets) {
        applyUpdateOps(target, update);
      }
      return { matchedCount: targets.length, modifiedCount: targets.length };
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
        if (filter.shopId && !target.shopId) {
          target.shopId = filter.shopId;
        }
        col.push(target);
      }
      if (target) {
        applyUpdateOps(target, update);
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
    morningDeliveryEnabled: true,
    eveningDeliveryEnabled: true,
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
  SaaSSubscriptionPaymentModel: buildModelMock(() => stores.saasPayments, {
    currency: 'INR',
    status: 'PENDING_VERIFICATION',
    billingMonths: 1,
  }),
}));
vi.mock('../src/models/ShopSubscriptionHistory.ts', () => ({
  ShopSubscriptionHistoryModel: buildModelMock(() => stores.subscriptionHistory, {}),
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
    openingBalanceType: 'NONE',
    billingMode: 'MONTHLY_BILL',
    isActive: true,
  }),
}));
vi.mock('../src/models/DeliveryRoute.ts', () => ({
  DeliveryRouteModel: buildModelMock(() => stores.routes, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/EmployeeProfile.ts', () => ({
  EmployeeProfileModel: buildModelMock(() => stores.employeeProfiles, {
    status: 'ACTIVE',
    preferredShift: 'MORNING',
  }),
}));
vi.mock('../src/models/ExpenseCategory.ts', () => ({
  ExpenseCategoryModel: buildModelMock(() => stores.expenseCategories, {
    status: 'ACTIVE',
    isDefault: false,
  }),
}));
vi.mock('../src/models/Product.ts', () => ({
  ProductModel: buildModelMock(() => stores.products, {
    status: 'ACTIVE',
    version: 1,
  }),
}));
vi.mock('../src/models/ProductPrice.ts', () => ({
  ProductPriceModel: buildModelMock(() => stores.productPrices, {
    status: 'ACTIVE',
    effectiveToDateExclusive: null,
  }),
}));
vi.mock('../src/models/CustomerSubscription.ts', () => ({
  CustomerSubscriptionModel: buildModelMock(() => stores.customerSubscriptions, {
    status: 'ACTIVE',
    version: 1,
  }),
}));
vi.mock('../src/models/CustomerSubscriptionRevision.ts', () => ({
  CustomerSubscriptionRevisionModel: buildModelMock(
    () => stores.customerSubscriptionRevisions,
    {}
  ),
}));
vi.mock('../src/models/ShopHoliday.ts', () => ({
  ShopHolidayModel: buildModelMock(() => stores.shopHolidays, { status: 'SCHEDULED' }),
}));
vi.mock('../src/models/DeliveryStop.ts', () => ({
  DeliveryStopModel: buildModelMock(() => stores.deliveryStops, {}),
}));
vi.mock('../src/models/Invoice.ts', () => ({ InvoiceModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerPayment.ts', () => ({
  CustomerPaymentModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerLedgerEntry.ts', () => ({
  CustomerLedgerEntryModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerAccountBalance.ts', () => ({
  CustomerAccountBalanceModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerStatusHistory.ts', () => ({
  CustomerStatusHistoryModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerAssignmentHistory.ts', () => ({
  CustomerAssignmentHistoryModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/OpeningBalanceHistory.ts', () => ({
  OpeningBalanceHistoryModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerImportBatch.ts', () => ({
  CustomerImportBatchModel: buildModelMock(() => [], {}),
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
vi.mock('../src/models/OperationalExceptionEvent.ts', () => ({
  OperationalExceptionEventModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/BillingPeriod.ts', () => ({
  BillingPeriodModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/BulkBillingJob.ts', () => ({
  BulkBillingJobModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerRefund.ts', () => ({
  CustomerRefundModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/Expense.ts', () => ({ ExpenseModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/FinancialAdjustment.ts', () => ({
  FinancialAdjustmentModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/FinancialAuditEvent.ts', () => ({
  FinancialAuditEventModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/FinancialOperationRequest.ts', () => ({
  FinancialOperationRequestModel: buildModelMock(() => [], {}),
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
vi.mock('../src/models/ShopLogoAsset.ts', () => ({
  ShopLogoAssetModel: buildModelMock(() => [], {}),
}));

import { createApiApp } from '../src/app.ts';
import { env } from '../src/config/env.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import { getIstBusinessDateString } from '../src/utils/dateTime.ts';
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

describe('Phase 8.8 — Shop Onboarding & Resumable Guided Setup', () => {
  let superAdminId: mongoose.Types.ObjectId;
  let adminCookie: string;
  let basicPlanId: mongoose.Types.ObjectId;
  let proPlanId: mongoose.Types.ObjectId;

  beforeEach(async () => {
    Object.values(stores).forEach((arr) => {
      arr.length = 0;
    });

    await ensureDefaultPlansAndSettings();

    const basic = stores.plans.find((p) => p.planCode === 'BASIC')!;
    const pro = stores.plans.find((p) => p.planCode === 'PROFESSIONAL')!;
    basicPlanId = basic._id;
    proPlanId = pro._id;

    superAdminId = new mongoose.Types.ObjectId();
    const pwHash = await hashPassword('AdminPassword123!');
    stores.users.push({
      _id: superAdminId,
      name: 'Platform Admin',
      email: 'admin@dailydoodh.in',
      mobile: '9999900001',
      passwordHash: pwHash,
      role: 'SUPER_ADMIN',
      shopId: null,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    });

    adminCookie = makeCookie(superAdminId, 'SUPER_ADMIN', null);
  });

  it('1. Super Admin shop onboarding supports plan selection, 2-month free trial, duplicate validation, and no public self-registration', async () => {
    // Confirm unrestricted public registration does NOT exist
    const publicRegRes = await request(app).post('/api/auth/register').send({
      shopName: 'Rogue Dairy',
      mobile: '9111100001',
    });
    expect(publicRegRes.status).toBe(404);

    // Reject inactive plan selection
    const inactivePlanId = new mongoose.Types.ObjectId();
    stores.plans.push({
      _id: inactivePlanId,
      planCode: 'LEGACY',
      name: 'Legacy Plan',
      monthlyPricePaise: 9900,
      maxCustomers: 50,
      maxEmployees: 2,
      isActive: false,
    });

    const inactivePlanRes = await request(app)
      .post('/api/admin/shops')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        shopName: 'Inactive Plan Dairy',
        ownerName: 'Ramesh Patil',
        mobile: '9822000111',
        email: 'ramesh@dairy.in',
        address: 'Shop 4, Main Market',
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411001',
        planId: String(inactivePlanId),
        initialPassword: 'ShopPassword123!',
      });
    expect(inactivePlanRes.status).toBe(400);
    expect(inactivePlanRes.body.error.code).toBe('PLAN_INACTIVE');

    // Reject invalid UPI ID format
    const invalidUpiRes = await request(app)
      .post('/api/admin/shops')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        shopName: 'Gokul Fresh Dairy',
        ownerName: 'Suresh Kulkarni',
        mobile: '9822000112',
        email: 'suresh@gokuldairy.in',
        address: 'Plot 12, Sector 9',
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411001',
        upiId: 'not valid upi',
        planId: String(proPlanId),
        initialPassword: 'ShopPassword123!',
      });
    expect(invalidUpiRes.status).toBe(400);

    // Create shop on PROFESSIONAL plan
    const createRes = await request(app)
      .post('/api/admin/shops')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        shopName: 'Gokul Fresh Dairy',
        ownerName: 'Suresh Kulkarni',
        mobile: '9822000112',
        email: 'suresh@gokuldairy.in',
        address: 'Plot 12, Sector 9',
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411001',
        upiId: 'gokuldairy@okicici',
        planId: String(proPlanId),
        initialPassword: 'ShopPassword123!',
      });

    expect(createRes.status).toBe(201);
    const { shop, owner, subscription } = createRes.body.data;
    expect(shop.shopName).toBe('Gokul Fresh Dairy');
    expect(shop.upiId).toBe('gokuldairy@okicici');
    expect(shop.onboarding.currentStep).toBe(1);
    expect(owner.mustChangePassword).toBe(true);
    expect(owner.role).toBe('SHOP_OWNER');
    expect(String(subscription.planId)).toBe(String(proPlanId));
    expect(subscription.status).toBe('TRIAL');
    expect(subscription.customerLimitSnapshot).toBe(500);
    expect(subscription.employeeLimitSnapshot).toBe(10);
    expect(subscription.monthlyPriceSnapshotPaise).toBe(24900);

    // 2 calendar months free trial verified against trialEndsAt vs trialStartedAt (~58–62 days)
    const trialDays =
      (new Date(subscription.trialEndsAt).getTime() -
        new Date(subscription.trialStartedAt).getTime()) /
      86_400_000;
    expect(trialDays).toBeGreaterThanOrEqual(58);
    expect(trialDays).toBeLessThanOrEqual(63);

    // TRIAL_STARTED history + SHOP_CREATED audit log recorded with selected plan metadata
    expect(stores.subscriptionHistory).toHaveLength(1);
    expect(stores.subscriptionHistory[0].eventType).toBe('TRIAL_STARTED');
    expect(stores.subscriptionHistory[0].planCodeSnapshot).toBe('PROFESSIONAL');

    const createdAudit = stores.auditLogs.find((a) => a.action === 'SHOP_CREATED');
    expect(createdAudit).toBeDefined();
    expect((createdAudit!.safeMetadata as Record<string, unknown>).planCode).toBe(
      'PROFESSIONAL'
    );

    // Duplicate mobile or email rejected with 409 DUPLICATE_SHOP_OWNER
    const dupOwnerRes = await request(app)
      .post('/api/admin/shops')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        shopName: 'Another Dairy',
        ownerName: 'Duplicate Owner',
        mobile: '9822000112',
        email: 'another@dairy.in',
        address: 'Plot 99',
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411002',
        initialPassword: 'ShopPassword123!',
      });
    expect(dupOwnerRes.status).toBe(409);
    expect(dupOwnerRes.body.error.code).toBe('DUPLICATE_SHOP_OWNER');

    // Duplicate shop contact when owner email/mobile is unique still rejected with 409 DUPLICATE_SHOP_CONTACT
    stores.shops.push({
      _id: new mongoose.Types.ObjectId(),
      shopName: 'Orphan Shop Contact',
      shopCode: 'DD-ORPHAN',
      ownerName: 'Legacy Owner',
      mobile: '9822000199',
      email: 'contactonly@dairy.in',
      address: 'Lane 1',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      status: 'ACTIVE',
    });

    const dupShopContactRes = await request(app)
      .post('/api/admin/shops')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        shopName: 'Conflict Contact Dairy',
        ownerName: 'New User',
        mobile: '9822000199',
        email: 'freshowner@dairy.in',
        address: 'Lane 2',
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411001',
        initialPassword: 'ShopPassword123!',
      });
    expect(dupShopContactRes.status).toBe(409);
    expect(dupShopContactRes.body.error.code).toBe('DUPLICATE_SHOP_CONTACT');
  });

  it('2. drives resumable 7-step guided setup from real DB collections, supports skips, dismiss/resume, and prevents duplicate onboarding records', async () => {
    const createRes = await request(app)
      .post('/api/admin/shops')
      .set('Cookie', adminCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        shopName: 'Nanda Dairy Farm',
        ownerName: 'Anita Sharma',
        mobile: '9811100022',
        email: 'anita@nandadairy.in',
        address: '14 MG Road',
        city: 'Indore',
        state: 'Madhya Pradesh',
        postalCode: '452001',
        planId: String(basicPlanId),
        initialPassword: 'ShopPassword123!',
      });
    expect(createRes.status).toBe(201);

    const shopId = new mongoose.Types.ObjectId(String(createRes.body.data.shop._id));
    const ownerId = new mongoose.Types.ObjectId(String(createRes.body.data.owner._id));
    // Simulate completed initial password change
    stores.users.find((u) => String(u._id) === String(ownerId))!.mustChangePassword = false;
    const ownerCookie = makeCookie(ownerId, 'SHOP_OWNER', shopId);

    // Initial state: checklist visible, 0/7 completed
    const initialRes = await request(app)
      .get('/api/shop/onboarding')
      .set('Cookie', ownerCookie);
    expect(initialRes.status).toBe(200);
    expect(initialRes.body.data.onboarding.checklistVisible).toBe(true);
    expect(initialRes.body.data.onboarding.isCompleted).toBe(false);
    expect(initialRes.body.data.onboarding.progressPercent).toBe(0);
    expect(initialRes.body.data.onboarding.steps).toHaveLength(7);

    // Required steps (SHOP_PROFILE, MILK_PRODUCTS) cannot be skipped
    const skipCoreRes = await request(app)
      .patch('/api/shop/onboarding')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ skipStep: 'MILK_PRODUCTS' });
    expect(skipCoreRes.status).toBe(400);
    expect(skipCoreRes.body.error.code).toBe('REQUIRED_STEP_CANNOT_BE_SKIPPED');

    // Launch cannot complete before an active priced milk product exists
    const prematureLaunchRes = await request(app)
      .patch('/api/shop/onboarding')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ completeOnboarding: true });
    expect(prematureLaunchRes.status).toBe(400);
    expect(prematureLaunchRes.body.error.code).toBe('ONBOARDING_CORE_INCOMPLETE');

    // Step 1: Confirm profile
    const step1Res = await request(app)
      .patch('/api/shop/onboarding')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirmProfile: true, currentStep: 2 });
    expect(step1Res.status).toBe(200);
    expect(
      step1Res.body.data.onboarding.steps.find(
        (s: { key: string }) => s.key === 'SHOP_PROFILE'
      ).status
    ).toBe('COMPLETED');

    // Step 2: Review subscription
    const step2Res = await request(app)
      .patch('/api/shop/onboarding')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ markSubscriptionReviewed: true, currentStep: 3 });
    expect(step2Res.status).toBe(200);
    expect(
      step2Res.body.data.onboarding.steps.find(
        (s: { key: string }) => s.key === 'SUBSCRIPTION_REVIEW'
      ).status
    ).toBe('COMPLETED');

    // Step 3: Create Buffalo Milk product with active selling rate using real product endpoint
    const todayIst = getIstBusinessDateString();
    const productRes = await request(app)
      .post('/api/shop/products')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Buffalo Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 250,
        initialPricePaise: 7000,
        initialPriceEffectiveFromDate: todayIst,
      });
    expect(productRes.status).toBe(201);
    const productId = String(productRes.body.data.product._id);

    // Step 4: Skip optional Team & Routes initially, then add route & verify live reflection
    const skipStep4Res = await request(app)
      .patch('/api/shop/onboarding')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ skipStep: 'TEAM_AND_ROUTES', currentStep: 5 });
    expect(skipStep4Res.status).toBe(200);
    expect(
      skipStep4Res.body.data.onboarding.steps.find(
        (s: { key: string }) => s.key === 'TEAM_AND_ROUTES'
      ).status
    ).toBe('SKIPPED');

    const routeRes = await request(app)
      .post('/api/shop/routes')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        routeName: 'Vijay Nagar Morning',
        locality: 'Vijay Nagar',
      });
    expect(routeRes.status).toBe(201);

    // Step 5: Add Customer
    const customerRes = await request(app)
      .post('/api/shop/customers')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Meera Joshi',
        mobile: '9811199988',
        addressLine1: 'B-12 Vijay Nagar',
        preferredShift: 'MORNING',
        openingBalancePaise: 50000,
        openingBalanceType: 'DUE',
      });
    expect(customerRes.status).toBe(201);
    const customerId = String(customerRes.body.data.customer._id);

    // Step 6: Add Milk Subscription
    const milkSubRes = await request(app)
      .post(`/api/shop/customers/${customerId}/subscriptions`)
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: todayIst,
      });
    expect(milkSubRes.status).toBe(201);

    // Verify dismiss & resume checklist preserves existing progress & records without duplicates
    const dismissRes = await request(app)
      .patch('/api/shop/onboarding')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ dismissChecklist: true });
    expect(dismissRes.status).toBe(200);
    expect(dismissRes.body.data.onboarding.isDismissed).toBe(true);
    expect(dismissRes.body.data.onboarding.checklistVisible).toBe(false);

    const resumeRes = await request(app)
      .patch('/api/shop/onboarding')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ resumeChecklist: true });
    expect(resumeRes.status).toBe(200);
    expect(resumeRes.body.data.onboarding.isDismissed).toBe(false);
    expect(resumeRes.body.data.onboarding.checklistVisible).toBe(true);
    expect(resumeRes.body.data.onboarding.summary.productsWithRateCount).toBe(1);
    expect(resumeRes.body.data.onboarding.summary.activeRoutesCount).toBe(1);
    expect(resumeRes.body.data.onboarding.summary.activeOrPausedCustomersCount).toBe(1);
    expect(
      resumeRes.body.data.onboarding.summary.activeOrPausedSubscriptionsCount
    ).toBe(1);
    expect(stores.products).toHaveLength(1);
    expect(stores.customers).toHaveLength(1);

    // Step 7: Complete Onboarding -> marks 7/7 completed and hides checklist cleanly
    const completeRes = await request(app)
      .patch('/api/shop/onboarding')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ completeOnboarding: true });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.onboarding.isCompleted).toBe(true);
    expect(completeRes.body.data.onboarding.checklistVisible).toBe(false);
    expect(completeRes.body.data.onboarding.progressPercent).toBe(100);
    expect(
      stores.auditLogs.some((a) => a.action === 'SHOP_ONBOARDING_COMPLETED')
    ).toBe(true);
  });

  it('3. enforces RBAC, cross-tenant isolation, read-only subscription rules, and seamless backward compatibility for existing operational shops', async () => {
    const legacyShopId = new mongoose.Types.ObjectId();
    const legacyOwnerId = new mongoose.Types.ObjectId();
    const otherShopId = new mongoose.Types.ObjectId();
    const otherOwnerId = new mongoose.Types.ObjectId();
    const employeeId = new mongoose.Types.ObjectId();

    const pwHash = await hashPassword('Password123!');
    const oldTrialStart = new Date('2025-11-01T00:00:00.000Z');
    const oldTrialEnd = new Date('2026-01-01T00:00:00.000Z');
    const oldGraceEnd = new Date('2026-01-08T00:00:00.000Z');

    stores.users.push(
      {
        _id: legacyOwnerId,
        name: 'Legacy Owner',
        email: 'legacy@dairy.in',
        mobile: '9800000001',
        passwordHash: pwHash,
        role: 'SHOP_OWNER',
        shopId: legacyShopId,
        status: 'ACTIVE',
      },
      {
        _id: employeeId,
        name: 'Legacy Rider',
        email: 'rider@legacy.in',
        mobile: '9800000002',
        passwordHash: pwHash,
        role: 'DELIVERY_EMPLOYEE',
        shopId: legacyShopId,
        status: 'ACTIVE',
      },
      {
        _id: otherOwnerId,
        name: 'Other Owner',
        email: 'other@dairy.in',
        mobile: '9800000003',
        passwordHash: pwHash,
        role: 'SHOP_OWNER',
        shopId: otherShopId,
        status: 'ACTIVE',
      }
    );

    // Existing operational shop WITHOUT onboarding field + negotiated ₹79 plan pricing
    stores.shops.push(
      {
        _id: legacyShopId,
        shopCode: 'DD-LEGACY',
        shopName: 'Legacy Operational Dairy',
        ownerName: 'Legacy Owner',
        mobile: '9800000001',
        email: 'legacy@dairy.in',
        address: 'Old Market Road',
        city: 'Pune',
        state: 'Maharashtra',
        postalCode: '411001',
        status: 'ACTIVE',
      },
      {
        _id: otherShopId,
        shopCode: 'DD-OTHER',
        shopName: 'Other Fresh Dairy',
        ownerName: 'Other Owner',
        mobile: '9800000003',
        email: 'other@dairy.in',
        address: 'Ring Road',
        city: 'Jaipur',
        state: 'Rajasthan',
        postalCode: '302001',
        status: 'ACTIVE',
      }
    );

    const legacySubId = new mongoose.Types.ObjectId();
    stores.subscriptions.push(
      {
        _id: legacySubId,
        shopId: legacyShopId,
        planId: basicPlanId,
        status: 'ACTIVE',
        trialStartedAt: oldTrialStart,
        trialEndsAt: oldTrialEnd,
        currentPeriodStart: oldTrialEnd,
        currentPeriodEnd: new Date(Date.now() + 20 * 86_400_000),
        gracePeriodEndsAt: oldGraceEnd,
        nextRenewalAt: new Date(Date.now() + 20 * 86_400_000),
        customerLimitSnapshot: 100,
        employeeLimitSnapshot: 3,
        monthlyPriceSnapshotPaise: 7900,
      },
      {
        _id: new mongoose.Types.ObjectId(),
        shopId: otherShopId,
        planId: basicPlanId,
        status: 'EXPIRED',
        trialStartedAt: oldTrialStart,
        trialEndsAt: oldTrialEnd,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        gracePeriodEndsAt: oldGraceEnd,
        nextRenewalAt: oldTrialEnd,
        customerLimitSnapshot: 100,
        employeeLimitSnapshot: 3,
        monthlyPriceSnapshotPaise: 9900,
      }
    );

    // Legacy shop already has deliveries/products/customers
    const prodId = new mongoose.Types.ObjectId();
    const custId = new mongoose.Types.ObjectId();
    stores.products.push({
      _id: prodId,
      shopId: legacyShopId,
      productCode: 'PRD-001',
      name: 'Cow Milk',
      normalizedName: 'cow milk',
      category: 'MILK',
      baseUnit: 'ML',
      displayUnit: 'LITRE',
      minimumQuantityBase: 500,
      quantityStepBase: 500,
      status: 'ACTIVE',
    });
    stores.productPrices.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: legacyShopId,
      productId: prodId,
      pricePaise: 6000,
      pricingQuantityBase: 1000,
      effectiveFromDate: '2026-01-01',
      effectiveToDateExclusive: null,
      status: 'ACTIVE',
    });
    stores.customers.push({
      _id: custId,
      shopId: legacyShopId,
      customerCode: 'CUST-001',
      fullName: 'Existing Household',
      mobile: '9898989898',
      addressLine1: 'Sector 2',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
    });
    stores.customerSubscriptions.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: legacyShopId,
      customerId: custId,
      productId: prodId,
      quantityBase: 1000,
      frequency: 'DAILY',
      deliveryShift: 'MORNING',
      status: 'ACTIVE',
    });
    stores.deliveryStops.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: legacyShopId,
      customerId: custId,
      deliveryDate: '2026-02-01',
      shift: 'MORNING',
    });

    const legacyCookie = makeCookie(legacyOwnerId, 'SHOP_OWNER', legacyShopId);
    const employeeCookie = makeCookie(employeeId, 'DELIVERY_EMPLOYEE', legacyShopId);
    const otherCookie = makeCookie(otherOwnerId, 'SHOP_OWNER', otherShopId);

    // Existing operational shop defaults cleanly to completed & checklist hidden without touching subscription/trial dates
    const legacyOnboardingRes = await request(app)
      .get('/api/shop/onboarding')
      .set('Cookie', legacyCookie);
    expect(legacyOnboardingRes.status).toBe(200);
    expect(legacyOnboardingRes.body.data.onboarding.isOperationalShop).toBe(true);
    expect(
      legacyOnboardingRes.body.data.onboarding.isLegacyShopWithoutOnboarding
    ).toBe(true);
    expect(legacyOnboardingRes.body.data.onboarding.checklistVisible).toBe(false);
    expect(legacyOnboardingRes.body.data.onboarding.isCompleted).toBe(true);
    expect(legacyOnboardingRes.body.data.onboarding.subscriptionSummary.monthlyPricePaise).toBe(
      7900
    );

    const legacySubAfter = stores.subscriptions.find(
      (s) => String(s._id) === String(legacySubId)
    )!;
    expect(new Date(legacySubAfter.trialEndsAt as Date).toISOString()).toBe(
      oldTrialEnd.toISOString()
    );
    expect(legacySubAfter.monthlyPriceSnapshotPaise).toBe(7900);

    // Delivery employee cannot access shop onboarding routes
    const empGetRes = await request(app)
      .get('/api/shop/onboarding')
      .set('Cookie', employeeCookie);
    expect(empGetRes.status).toBe(403);

    const empPatchRes = await request(app)
      .patch('/api/shop/onboarding')
      .set('Cookie', employeeCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ dismissChecklist: true });
    expect(empPatchRes.status).toBe(403);

    // Cross-tenant isolation: Other shop only sees its own 0 products/customers, never Legacy shop's
    const otherOnboardingRes = await request(app)
      .get('/api/shop/onboarding')
      .set('Cookie', otherCookie);
    expect(otherOnboardingRes.status).toBe(200);
    expect(otherOnboardingRes.body.data.onboarding.shopId).toBe(String(otherShopId));
    expect(
      otherOnboardingRes.body.data.onboarding.summary.activeProductsCount
    ).toBe(0);
    expect(
      otherOnboardingRes.body.data.onboarding.summary.totalCustomersCount
    ).toBe(0);

    // Expired read-only shop cannot mutate onboarding step confirmation, but can dismiss/resume checklist
    const readOnlyConfirmRes = await request(app)
      .patch('/api/shop/onboarding')
      .set('Cookie', otherCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirmProfile: true });
    expect(readOnlyConfirmRes.status).toBe(403);
    expect(readOnlyConfirmRes.body.error.code).toBe('SUBSCRIPTION_READ_ONLY');

    const readOnlyDismissRes = await request(app)
      .patch('/api/shop/onboarding')
      .set('Cookie', otherCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ dismissChecklist: true });
    expect(readOnlyDismissRes.status).toBe(200);
    expect(readOnlyDismissRes.body.data.onboarding.isDismissed).toBe(true);
  });
});
