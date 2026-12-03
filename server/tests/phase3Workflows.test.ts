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
  employees: [] as AnyDoc[],
  routes: [] as AnyDoc[],
  customers: [] as AnyDoc[],
  customerStatusHistory: [] as AnyDoc[],
  customerAssignmentHistory: [] as AnyDoc[],
  openingBalanceHistory: [] as AnyDoc[],
  shopCounters: [] as AnyDoc[],
  importBatches: [] as AnyDoc[],
  products: [] as AnyDoc[],
  productPrices: [] as AnyDoc[],
  customerSubscriptions: [] as AnyDoc[],
  customerSubscriptionRevisions: [] as AnyDoc[],
};

function compareScalar(a: unknown, b: unknown): number {
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function matchesCondition(val: unknown, cond: unknown): boolean {
  if (cond instanceof RegExp) {
    return typeof val === 'string' && cond.test(val);
  }
  if (cond === null) {
    return val === null || val === undefined;
  }
  if (
    typeof cond === 'object' &&
    cond !== null &&
    !(cond instanceof mongoose.Types.ObjectId) &&
    !(cond instanceof Date)
  ) {
    const obj = cond as Record<string, unknown>;
    if ('$in' in obj && Array.isArray(obj.$in)) {
      if (!obj.$in.map(String).includes(String(val))) return false;
    }
    if ('$ne' in obj) {
      if (obj.$ne === null) {
        if (val === null || val === undefined) return false;
      } else if (String(val) === String(obj.$ne)) {
        return false;
      }
    }
    if ('$lte' in obj) {
      if (val === null || val === undefined || compareScalar(val, obj.$lte) > 0) {
        return false;
      }
    }
    if ('$lt' in obj) {
      if (val === null || val === undefined || compareScalar(val, obj.$lt) >= 0) {
        return false;
      }
    }
    if ('$gte' in obj) {
      if (val === null || val === undefined || compareScalar(val, obj.$gte) < 0) {
        return false;
      }
    }
    if ('$gt' in obj) {
      if (val === null || val === undefined || compareScalar(val, obj.$gt) <= 0) {
        return false;
      }
    }
    if (
      '$in' in obj ||
      '$ne' in obj ||
      '$lte' in obj ||
      '$lt' in obj ||
      '$gte' in obj ||
      '$gt' in obj
    ) {
      return true;
    }
  }
  return String(val) === String(cond);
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
    if (key === '$and' && Array.isArray(cond)) {
      if (
        !cond.every((sub) => matchesFilter(doc, sub as Record<string, unknown>))
      ) {
        return false;
      }
      continue;
    }
    if (!matchesCondition(doc[key], cond)) {
      return false;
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
  const populateFields: string[] = [];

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
          const avRaw = a[k];
          const bvRaw = b[k];
          if (typeof avRaw === 'number' && typeof bvRaw === 'number') {
            if (avRaw < bvRaw) return -1 * dir;
            if (avRaw > bvRaw) return 1 * dir;
            continue;
          }
          const av =
            avRaw instanceof Date ? avRaw.getTime() : String(avRaw ?? '');
          const bv =
            bvRaw instanceof Date ? bvRaw.getTime() : String(bvRaw ?? '');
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

function applyUpdateOps(doc: AnyDoc, update: Record<string, unknown>) {
  if (update.$set && typeof update.$set === 'object') {
    Object.assign(doc, update.$set);
  }
  if (update.$inc && typeof update.$inc === 'object') {
    for (const [k, delta] of Object.entries(
      update.$inc as Record<string, number>
    )) {
      doc[k] = Number(doc[k] ?? 0) + Number(delta);
    }
  }
  doc.updatedAt = new Date();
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
    countDocuments(filter: Record<string, unknown> = {}) {
      const count = getCollection().filter((d) => matchesFilter(d, filter)).length;
      const promise = Promise.resolve(count) as Promise<number> & {
        session: () => Promise<number>;
      };
      promise.session = () => promise;
      return promise;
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
          ...structuredClone(defaults),
          ...item,
        };
        col.push(doc);
        return wrapDoc(col, doc, omitFields);
      });
      return Array.isArray(input) ? created : created[0];
    },
    async updateOne(
      filter: Record<string, unknown>,
      update: Record<string, unknown>
    ) {
      const col = getCollection();
      const target = col.find((d) => matchesFilter(d, filter));
      if (!target) return { modifiedCount: 0 };
      applyUpdateOps(target, update);
      return { modifiedCount: 1 };
    },
    async updateMany(
      filter: Record<string, unknown>,
      update: Record<string, unknown>
    ) {
      const col = getCollection();
      let modifiedCount = 0;
      for (const doc of col) {
        if (matchesFilter(doc, filter)) {
          applyUpdateOps(doc, update);
          modifiedCount += 1;
        }
      }
      return { modifiedCount };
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
          ...structuredClone(defaults),
          ...(update.$setOnInsert && typeof update.$setOnInsert === 'object'
            ? (update.$setOnInsert as Record<string, unknown>)
            : {}),
        };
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
    morningDeliveryEnabled: true,
    eveningDeliveryEnabled: false,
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
vi.mock('../src/models/EmployeeProfile.ts', () => ({
  EmployeeProfileModel: buildModelMock(() => stores.employees, {
    status: 'ACTIVE',
    assignedRouteIds: [],
    permissions: {
      canViewAssignedCustomers: true,
      canMarkDelivery: true,
      canUpdateDeliveredQuantity: false,
      canRecordCustomerCancellation: false,
      canCollectPayment: false,
      canViewAssignedCustomerBalance: false,
      canAddExtraDeliveryItems: false,
      canUndoOwnDelivery: false,
      canBulkMarkDelivery: false,
    },
  }),
}));
vi.mock('../src/models/DeliveryRoute.ts', () => ({
  DeliveryRouteModel: buildModelMock(() => stores.routes, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/Customer.ts', () => ({
  CustomerModel: buildModelMock(() => stores.customers, {
    status: 'ACTIVE',
    preferredShift: 'MORNING',
    openingBalancePaise: 0,
    openingBalanceType: 'NONE',
    openingBalanceConsumed: false,
    subscriptionVersion: 0,
  }),
}));
vi.mock('../src/models/CustomerStatusHistory.ts', () => ({
  CustomerStatusHistoryModel: buildModelMock(
    () => stores.customerStatusHistory,
    { safeMetadata: {} }
  ),
}));
vi.mock('../src/models/CustomerAssignmentHistory.ts', () => ({
  CustomerAssignmentHistoryModel: buildModelMock(
    () => stores.customerAssignmentHistory
  ),
}));
vi.mock('../src/models/OpeningBalanceHistory.ts', () => ({
  OpeningBalanceHistoryModel: buildModelMock(
    () => stores.openingBalanceHistory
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
  }),
}));
vi.mock('../src/models/CustomerImportBatch.ts', () => ({
  CustomerImportBatchModel: buildModelMock(() => stores.importBatches),
}));
vi.mock('../src/models/Product.ts', () => ({
  ProductModel: buildModelMock(() => stores.products, {
    status: 'ACTIVE',
    version: 1,
    pricingQuantityBase: 1000,
  }),
}));
vi.mock('../src/models/ProductPrice.ts', () => ({
  ProductPriceModel: buildModelMock(() => stores.productPrices, {
    status: 'ACTIVE',
    pricingQuantityBase: 1000,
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
    {
      lifecycleStatus: 'ACTIVE',
      selectedWeekdays: [],
      pricingMode: 'STANDARD_RATE',
    }
  ),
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
  ExpenseCategoryModel: buildModelMock(() => [], {}),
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

import { createApiApp } from '../src/app.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import {
  addDaysToBusinessDate,
  getIstBusinessDateString,
} from '../src/utils/dateTime.ts';
import { hashPassword } from '../src/utils/password.ts';

const app = createApiApp();

async function seedShopWithOwner(opts: {
  name: string;
  mobile: string;
  email: string;
  expired?: boolean;
}) {
  await ensureDefaultPlansAndSettings();
  const basicPlan = stores.plans.find((p) => p.planCode === 'BASIC')!;
  const shopId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const subId = new mongoose.Types.ObjectId();

  stores.shops.push({
    _id: shopId,
    shopCode: `DD-${opts.name.slice(0, 4).toUpperCase()}01`,
    shopName: opts.name,
    ownerName: `${opts.name} Owner`,
    mobile: opts.mobile,
    email: opts.email,
    address: '10 Dairy Road',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    billingCycle: 'CALENDAR_MONTH',
    status: 'ACTIVE',
    morningDeliveryEnabled: true,
    eveningDeliveryEnabled: false,
  });

  stores.users.push({
    _id: ownerId,
    name: `${opts.name} Owner`,
    email: opts.email,
    mobile: opts.mobile,
    passwordHash: await hashPassword('OwnerPass123!'),
    role: 'SHOP_OWNER',
    shopId,
    status: 'ACTIVE',
    mustChangePassword: false,
    tokenVersion: 0,
  });

  const now = Date.now();
  stores.subscriptions.push({
    _id: subId,
    shopId,
    planId: basicPlan._id,
    status: 'TRIAL',
    trialStartedAt: new Date(now - 75 * 86400_000),
    trialEndsAt: opts.expired
      ? new Date(now - 20 * 86400_000)
      : new Date(now + 45 * 86400_000),
    currentPeriodStart: null,
    currentPeriodEnd: null,
    gracePeriodEndsAt: opts.expired
      ? new Date(now - 10 * 86400_000)
      : new Date(now + 52 * 86400_000),
    nextRenewalAt: opts.expired
      ? new Date(now - 20 * 86400_000)
      : new Date(now + 45 * 86400_000),
    customerLimitSnapshot: 100,
    employeeLimitSnapshot: 3,
    monthlyPriceSnapshotPaise: 9900,
  });

  const agent = request.agent(app);
  await agent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: opts.mobile, password: 'OwnerPass123!' });

  return { shopId, ownerId, subId, agent };
}

function assertNoPricingKeysAnywhere(payload: unknown): void {
  const forbiddenKeys = new Set([
    'pricePaise',
    'fixedPricePaise',
    'pricingMode',
    'estimatedAmountPaise',
    'estimatedMonthlyChargesPaise',
    'currentRate',
    'effectiveRate',
    'ratePaise',
  ]);

  function walk(node: unknown) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      expect(forbiddenKeys.has(k)).toBe(false);
      walk(v);
    }
  }

  walk(payload);
}

describe('DailyDoodh Phase 3 API Workflows, Forecasts, Lifecycle & Security Suite', () => {
  beforeEach(() => {
    Object.values(stores).forEach((arr) => {
      arr.length = 0;
    });
  });

  it('enforces product CRUD, unit locking, effective-dated rate cards, cancellation, and atomic deactivation without auto-restart', async () => {
    const { agent } = await seedShopWithOwner({
      name: 'Gokul',
      mobile: '9800000101',
      email: 'gokul@dairy.in',
    });

    const today = getIstBusinessDateString();
    const tomorrow = addDaysToBusinessDate(today, 1);
    const nextWeek = addDaysToBusinessDate(today, 7);

    // 1. Create Buffalo Milk (ML / LITRE) with initial standard rate ₹70/L
    const prodRes = await agent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Buffalo Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 250,
        initialPricePaise: 7000,
      });
    expect(prodRes.status).toBe(201);
    const product = prodRes.body.data.product;
    expect(product.productCode).toBe('PRD-0001');
    expect(product.pricingQuantityBase).toBe(1000);
    expect(prodRes.body.data.currentRate.pricePaise).toBe(7000);

    // 2. Duplicate product name (case-insensitive) -> 409
    const dupRes = await agent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'buffalo milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 250,
      });
    expect(dupRes.status).toBe(409);

    // 3. Base unit lock once price/subscription history exists
    const unitChangeRes = await agent
      .patch(`/api/shop/products/${product._id}`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ baseUnit: 'GRAM', displayUnit: 'KG' });
    expect(unitChangeRes.status).toBe(409);

    // 4. Schedule future rate change ₹74/L from tomorrow (closes old period cleanly)
    const futureRateRes = await agent
      .post(`/api/shop/products/${product._id}/prices`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        pricePaise: 7400,
        effectiveFromDate: tomorrow,
        changeReason: 'Seasonal procurement increase',
      });
    expect(futureRateRes.status).toBe(201);

    // Overlapping rate on tomorrow fails -> 409
    const overlapRateRes = await agent
      .post(`/api/shop/products/${product._id}/prices`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        pricePaise: 7500,
        effectiveFromDate: tomorrow,
      });
    expect(overlapRateRes.status).toBe(409);

    // Schedule another future rate from nextWeek and cancel it without deleting history
    const nextWeekRateRes = await agent
      .post(`/api/shop/products/${product._id}/prices`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        pricePaise: 7800,
        effectiveFromDate: nextWeek,
      });
    expect(nextWeekRateRes.status).toBe(201);
    const nextWeekPriceId = nextWeekRateRes.body.data.price._id;

    const cancelRateRes = await agent
      .post(`/api/shop/products/${product._id}/prices/${nextWeekPriceId}/cancel`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Cancelled hike' });
    expect(cancelRateRes.status).toBe(200);
    expect(cancelRateRes.body.data.price.status).toBe('CANCELLED');

    // Create customer & active subscription
    const custRes = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Anita Joshi',
        mobile: '9822001122',
        addressLine1: '15 Dairy Park',
      });
    expect(custRes.status).toBe(201);
    const custId = custRes.body.data.customer._id;

    const subRes = await agent
      .post(`/api/shop/customers/${custId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: product._id,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(subRes.status).toBe(201);
    const subId = subRes.body.data.subscription._id;

    // 5. Deactivating product without stopAffectedSubscriptions=true fails -> 409
    const blockDeact = await agent
      .patch(`/api/shop/products/${product._id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE' });
    expect(blockDeact.status).toBe(409);
    expect(blockDeact.body.error.code).toBe('PRODUCT_HAS_ACTIVE_SUBSCRIPTIONS');

    // Deactivate atomically stopping affected subscriptions
    const deactOk = await agent
      .patch(`/api/shop/products/${product._id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        status: 'INACTIVE',
        stopAffectedSubscriptions: true,
        reason: 'Discontinued buffalo supply',
      });
    expect(deactOk.status).toBe(200);
    expect(deactOk.body.data.stoppedSubscriptionsCount).toBe(1);

    // 6. Reactivating product does NOT auto-restart stopped subscription
    const reactOk = await agent
      .patch(`/api/shop/products/${product._id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'ACTIVE', reason: 'Restored supply' });
    expect(reactOk.status).toBe(200);

    const subDetail = await agent.get(`/api/shop/customer-subscriptions/${subId}`);
    expect(subDetail.status).toBe(200);
    expect(subDetail.body.data.subscription.status).toBe('STOPPED');
  });

  it('supports multi-product & dual-shift subscriptions, revision slicing, customer reactivation confirmation, mixed-unit daily forecast, and monthly calendar estimates', async () => {
    const { agent } = await seedShopWithOwner({
      name: 'Nandini',
      mobile: '9800000202',
      email: 'nandini@dairy.in',
    });

    const today = getIstBusinessDateString();
    const tomorrow = addDaysToBusinessDate(today, 1);
    const currentMonth = today.slice(0, 7);

    // Create Milk (ML), Paneer (GRAM), Buttermilk (PACKET)
    const milkRes = await agent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Cow Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 250,
        initialPricePaise: 6000,
      });
    const paneerRes = await agent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Fresh Paneer',
        category: 'PANEER',
        baseUnit: 'GRAM',
        displayUnit: 'GRAM',
        minimumQuantityBase: 200,
        quantityStepBase: 100,
        initialPricePaise: 40000,
      });
    const chhaasRes = await agent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Masala Chhaas',
        category: 'BUTTERMILK',
        baseUnit: 'PACKET',
        displayUnit: 'PACKET',
        minimumQuantityBase: 1,
        quantityStepBase: 1,
        initialPricePaise: 1500,
      });

    const milkId = milkRes.body.data.product._id;
    const paneerId = paneerRes.body.data.product._id;
    const chhaasId = chhaasRes.body.data.product._id;

    // Employee + Route + 2 Customers (1 assigned, 1 unassigned)
    const empRes = await agent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Raju Yadav',
        mobile: '9811111111',
        preferredShift: 'BOTH',
        generateTempPassword: true,
      });
    const empId = empRes.body.data.employee._id;

    const routeRes = await agent
      .post('/api/shop/routes')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        routeName: 'Baner East',
        locality: 'Baner',
        assignedEmployeeId: empId,
      });
    const routeId = routeRes.body.data.route._id;

    const custAssignedRes = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Suresh Kulkarni',
        mobile: '9833000001',
        addressLine1: '101 Baner Rd',
        assignedEmployeeId: empId,
        routeId,
      });
    const custAssignedId = custAssignedRes.body.data.customer._id;

    const custUnassignedRes = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Meera Nair',
        mobile: '9833000002',
        addressLine1: '202 Baner Rd',
      });
    const custUnassignedId = custUnassignedRes.body.data.customer._id;

    // Morning + Evening separate subscriptions for same milk product
    const subMorn = await agent
      .post(`/api/shop/customers/${custAssignedId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(subMorn.status).toBe(201);

    // Duplicate active Morning milk -> 409
    const dupShiftSub = await agent
      .post(`/api/shop/customers/${custAssignedId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 500,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(dupShiftSub.status).toBe(409);

    // Evening milk with customer fixed rate ₹55/L
    const subEve = await agent
      .post(`/api/shop/customers/${custAssignedId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 500,
        frequency: 'DAILY',
        deliveryShift: 'EVENING',
        pricingMode: 'CUSTOMER_FIXED_RATE',
        fixedPricePaise: 5500,
        startDate: today,
      });
    expect(subEve.status).toBe(201);

    // Multi-product: Paneer (200g) & Chhaas (2 packets) for unassigned customer
    await agent
      .post(`/api/shop/customers/${custUnassignedId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: paneerId,
        quantityBase: 200,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    await agent
      .post(`/api/shop/customers/${custUnassignedId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: chhaasId,
        quantityBase: 2,
        frequency: 'DAILY',
        deliveryShift: 'EVENING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });

    // Update Morning milk from tomorrow to 1500ml & verify revision split
    const editRes = await agent
      .patch(
        `/api/shop/customer-subscriptions/${subMorn.body.data.subscription._id}`
      )
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        effectiveFromDate: tomorrow,
        quantityBase: 1500,
        changeReason: 'Extra milk from tomorrow',
      });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.revision.revisionNumber).toBe(2);

    // Daily requirement forecast keeps units strictly separated (ML, GRAM, PACKET)
    const dailyRes = await agent.get(
      `/api/shop/requirements/daily?date=${today}`
    );
    expect(dailyRes.status).toBe(200);
    const daily = dailyRes.body.data;
    expect(daily.label).toBe('Expected Requirement');
    expect(daily.scheduledCustomersCount).toBe(2);
    expect(daily.expectedDeliveryLinesCount).toBe(4);
    expect(daily.unassignedDeliveriesCount).toBe(2);
    expect(daily.totalsByUnit).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ baseUnit: 'ML', totalQuantityBase: 1500 }),
        expect.objectContaining({ baseUnit: 'GRAM', totalQuantityBase: 200 }),
        expect.objectContaining({ baseUnit: 'PACKET', totalQuantityBase: 2 }),
      ])
    );

    // Customer monthly calendar preview
    const calRes = await agent.get(
      `/api/shop/customers/${custAssignedId}/subscription-calendar?month=${currentMonth}`
    );
    expect(calRes.status).toBe(200);
    expect(calRes.body.data.label).toBe('Estimated Monthly Charges');
    expect(calRes.body.data.scheduledOccurrencesCount).toBeGreaterThan(0);

    // Deactivate customer, then reactivate without subscriptionRestartDecision -> 400
    await agent
      .patch(`/api/shop/customers/${custAssignedId}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE', reason: 'Moved away' });

    const missingDecision = await agent
      .patch(`/api/shop/customers/${custAssignedId}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'ACTIVE', reason: 'Returned' });
    expect(missingDecision.status).toBe(400);
    expect(missingDecision.body.error.code).toBe(
      'SUBSCRIPTION_RESTART_CONFIRMATION_REQUIRED'
    );

    // Reactivate with PAUSE_ON_REACTIVATE -> active subscriptions become PAUSED
    const pauseOnReact = await agent
      .patch(`/api/shop/customers/${custAssignedId}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        status: 'ACTIVE',
        reason: 'Returned, pause milk for now',
        subscriptionRestartDecision: 'PAUSE_ON_REACTIVATE',
      });
    expect(pauseOnReact.status).toBe(200);

    const custSubsAfter = await agent.get(
      `/api/shop/customers/${custAssignedId}/subscriptions`
    );
    expect(
      custSubsAfter.body.data.items.every(
        (s: { status: string }) => s.status === 'PAUSED'
      )
    ).toBe(true);
  });

  it('enforces tenant isolation, strict employee non-financial responses, mutation blocks, expired subscription protection, and NoSQL operator rejection', async () => {
    const shopA = await seedShopWithOwner({
      name: 'Shop Alpha',
      mobile: '9800000301',
      email: 'alpha@dairy.in',
    });
    const shopB = await seedShopWithOwner({
      name: 'Shop Beta',
      mobile: '9800000302',
      email: 'beta@dairy.in',
    });
    const shopExpired = await seedShopWithOwner({
      name: 'Shop Expired',
      mobile: '9800000303',
      email: 'expired@dairy.in',
      expired: true,
    });

    const today = getIstBusinessDateString();

    // Create product, employee, route, customer & subscription in Shop A
    const prodRes = await shopA.agent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Alpha Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 500,
        initialPricePaise: 6400,
      });
    const prodId = prodRes.body.data.product._id;

    const empRes = await shopA.agent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Alpha Runner',
        mobile: '9844000001',
        preferredShift: 'MORNING',
        initialPassword: 'TempEmpPassword1!',
        generateTempPassword: false,
      });
    expect(empRes.status).toBe(201);
    const empId = empRes.body.data.employee._id;

    const custRes = await shopA.agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Alpha Buyer',
        mobile: '9844000002',
        addressLine1: '12 Alpha Street',
        assignedEmployeeId: empId,
      });
    const custId = custRes.body.data.customer._id;

    const subRes = await shopA.agent
      .post(`/api/shop/customers/${custId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: prodId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'CUSTOMER_FIXED_RATE',
        fixedPricePaise: 6200,
        startDate: today,
      });
    const subId = subRes.body.data.subscription._id;

    // Cross-tenant access by Shop B -> 404
    const crossProd = await shopB.agent.get(`/api/shop/products/${prodId}`);
    expect(crossProd.status).toBe(404);
    const crossSub = await shopB.agent.get(
      `/api/shop/customer-subscriptions/${subId}`
    );
    expect(crossSub.status).toBe(404);
    const crossCal = await shopB.agent.get(
      `/api/shop/customers/${custId}/subscription-calendar`
    );
    expect(crossCal.status).toBe(404);

    // Employee login & non-financial security verification
    const empAgent = request.agent(app);
    await empAgent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9844000001', password: 'TempEmpPassword1!' });
    await empAgent
      .post('/api/auth/change-password')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        currentPassword: 'TempEmpPassword1!',
        newPassword: 'EmpStrongPassword2!',
      });

    // Employee cannot access shop owner product/subscription/requirement endpoints
    const empForbiddenShop = await empAgent.get('/api/shop/products');
    expect(empForbiddenShop.status).toBe(403);
    const empMutateSub = await empAgent
      .post(`/api/shop/customers/${custId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({});
    expect(empMutateSub.status).toBe(403);

    // Employee endpoints strictly omit ALL pricing fields
    const empCusts = await empAgent.get('/api/employee/customers');
    expect(empCusts.status).toBe(200);
    assertNoPricingKeysAnywhere(empCusts.body.data);
    expect(empCusts.body.data.items[0].subscriptions).toHaveLength(1);

    const empCustSubs = await empAgent.get(
      `/api/employee/customers/${custId}/subscriptions`
    );
    expect(empCustSubs.status).toBe(200);
    assertNoPricingKeysAnywhere(empCustSubs.body.data);

    const empReq = await empAgent.get(
      `/api/employee/requirements/daily?date=${today}`
    );
    expect(empReq.status).toBe(200);
    assertNoPricingKeysAnywhere(empReq.body.data);

    // Expired shop subscription blocks Phase 3 mutations
    const expCreate = await shopExpired.agent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Expired Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 500,
      });
    expect(expCreate.status).toBe(403);

    // NoSQL $-operator injection rejected
    const injectionRes = await shopA.agent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: { $gt: '' },
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 500,
      });
    expect(injectionRes.status).toBe(400);
  });

  it('handles legacy ShopCounter/Customer documents, all 6 frequencies, step validation, fixed pricing, 500-char notes, and stopped re-subscription', async () => {
    const { shopId, ownerId, agent } = await seedShopWithOwner({
      name: 'Legacy Dairy',
      mobile: '9800000401',
      email: 'legacy@dairy.in',
    });

    const today = getIstBusinessDateString();
    const tomorrow = addDaysToBusinessDate(today, 1);

    // Create product (ML/LITRE, min 500, step 500, ₹60/L)
    const milkRes = await agent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Pure Cow Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 500,
        initialPricePaise: 6000,
      });
    expect(milkRes.status).toBe(201);
    const milkId = milkRes.body.data.product._id;

    // Create a second active product + inactive product for validation coverage
    const curdRes = await agent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Farm Curd',
        category: 'CURD',
        baseUnit: 'GRAM',
        displayUnit: 'KG',
        minimumQuantityBase: 250,
        quantityStepBase: 250,
        initialPricePaise: 12000,
      });
    expect(curdRes.status).toBe(201);
    const curdId = curdRes.body.data.product._id;

    const inactiveProdRes = await agent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Seasonal Ghee',
        category: 'GHEE',
        baseUnit: 'GRAM',
        displayUnit: 'KG',
        minimumQuantityBase: 500,
        quantityStepBase: 500,
      });
    expect(inactiveProdRes.status).toBe(201);
    const inactiveProdId = inactiveProdRes.body.data.product._id;
    await agent
      .patch(`/api/shop/products/${inactiveProdId}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE', reason: 'Out of season' });

    // Create active customer & simulate legacy Phase 2 ShopCounter + Customer docs
    const custRes = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Legacy Ramesh',
        mobile: '9855000001',
        addressLine1: '10 Old Market',
      });
    expect(custRes.status).toBe(201);
    const custId = custRes.body.data.customer._id;

    // Simulate legacy Customer with subscriptionVersion: null
    const storedCust = stores.customers.find(
      (c) => String(c._id) === String(custId)
    )!;
    storedCust.subscriptionVersion = null;

    // Simulate legacy ShopCounter lacking subscriptionSeq (null) while SUB-0001 already exists
    const storedCounter = stores.shopCounters.find(
      (sc) => String(sc.shopId) === String(shopId)
    )!;
    storedCounter.subscriptionSeq = null;
    stores.customerSubscriptions.push({
      _id: new mongoose.Types.ObjectId(),
      shopId,
      customerId: new mongoose.Types.ObjectId(),
      subscriptionCode: 'SUB-0001',
      productId: new mongoose.Types.ObjectId(milkId),
      deliveryShift: 'MORNING',
      status: 'ACTIVE',
      version: 1,
      createdBy: ownerId,
      updatedBy: ownerId,
    });

    // Creating subscription heals counter (SUB-0002) and Customer.subscriptionVersion without 500 or E11000
    const longNotes = 'A'.repeat(450);
    const createdMorning = await agent
      .post(`/api/shop/customers/${custId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 500,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
        notes: longNotes,
      });
    expect(createdMorning.status).toBe(201);
    expect(createdMorning.body.data.subscription.subscriptionCode).toBe('SUB-0002');
    expect(createdMorning.body.data.revision.notes).toBe(longNotes);
    expect(storedCust.subscriptionVersion).toBe(1);

    // Reject below-minimum & invalid-step quantities cleanly (400)
    const belowMin = await agent
      .post(`/api/shop/customers/${custId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 250,
        frequency: 'DAILY',
        deliveryShift: 'EVENING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(belowMin.status).toBe(400);
    expect(belowMin.body.error.code).toBe('QUANTITY_BELOW_MINIMUM');

    const badStep = await agent
      .post(`/api/shop/customers/${custId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 750,
        frequency: 'DAILY',
        deliveryShift: 'EVENING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(badStep.status).toBe(400);
    expect(badStep.body.error.code).toBe('QUANTITY_INVALID_INCREMENT');

    // Reject inactive product (400)
    const inactiveProdAttempt = await agent
      .post(`/api/shop/customers/${custId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: inactiveProdId,
        quantityBase: 500,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(inactiveProdAttempt.status).toBe(400);
    expect(inactiveProdAttempt.body.error.code).toBe('INACTIVE_PRODUCT_NOT_ALLOWED');

    // Evening subscription with CUSTOMER_FIXED_RATE and SELECTED_WEEKDAYS
    const subEve = await agent
      .post(`/api/shop/customers/${custId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 1500,
        frequency: 'SELECTED_WEEKDAYS',
        selectedWeekdays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'],
        deliveryShift: 'EVENING',
        pricingMode: 'CUSTOMER_FIXED_RATE',
        fixedPricePaise: 5800,
        startDate: today,
      });
    expect(subEve.status).toBe(201);

    // Additional customers covering ALTERNATE_DAYS, EVERY_N_DAYS, WEEKDAYS, WEEKENDS
    const cust2Res = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Frequency Tester',
        mobile: '9855000002',
        addressLine1: '11 Old Market',
      });
    const cust2Id = cust2Res.body.data.customer._id;

    const freqCases = [
      {
        productId: milkId,
        quantityBase: 1000,
        frequency: 'ALTERNATE_DAYS',
        deliveryShift: 'MORNING',
      },
      {
        productId: milkId,
        quantityBase: 1000,
        frequency: 'EVERY_N_DAYS',
        intervalDays: 3,
        deliveryShift: 'EVENING',
      },
      {
        productId: curdId,
        quantityBase: 250,
        frequency: 'WEEKDAYS',
        deliveryShift: 'MORNING',
      },
      {
        productId: curdId,
        quantityBase: 500,
        frequency: 'WEEKENDS',
        deliveryShift: 'EVENING',
      },
    ];
    for (const fc of freqCases) {
      const res = await agent
        .post(`/api/shop/customers/${cust2Id}/subscriptions`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          ...fc,
          pricingMode: 'STANDARD_RATE',
          startDate: tomorrow,
        });
      expect(res.status).toBe(201);
    }

    // Stop Morning milk on custId, then verify new subscription for same product+shift succeeds (201)
    const stopRes = await agent
      .patch(
        `/api/shop/customer-subscriptions/${createdMorning.body.data.subscription._id}/status`
      )
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'STOPPED', effectiveDate: today, reason: 'Stop to restart' });
    expect(stopRes.status).toBe(200);

    const resubRes = await agent
      .post(`/api/shop/customers/${custId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(resubRes.status).toBe(201);

    // Inactive customer cannot create subscription (400)
    await agent
      .patch(`/api/shop/customers/${cust2Id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE', reason: 'Closed account' });

    const inactiveCustSub = await agent
      .post(`/api/shop/customers/${cust2Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 500,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(inactiveCustSub.status).toBe(400);
    expect(inactiveCustSub.body.error.code).toBe('CUSTOMER_INACTIVE_CANNOT_SUBSCRIBE');
  });
});
