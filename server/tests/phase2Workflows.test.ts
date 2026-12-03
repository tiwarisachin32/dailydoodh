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

function matchesCondition(val: unknown, cond: unknown): boolean {
  if (cond instanceof RegExp) {
    return typeof val === 'string' && cond.test(val);
  }
  if (cond === null) {
    return val === null || val === undefined;
  }
  if (typeof cond === 'object' && cond !== null) {
    const obj = cond as Record<string, unknown>;
    if ('$in' in obj && Array.isArray(obj.$in)) {
      return obj.$in.map(String).includes(String(val));
    }
    if ('$ne' in obj) {
      if (obj.$ne === null) return val !== null && val !== undefined;
      return String(val) !== String(obj.$ne);
    }
    if ('$lte' in obj) {
      return typeof val === 'number' && val <= Number(obj.$lte);
    }
    if ('$gte' in obj) {
      return typeof val === 'number' && val >= Number(obj.$gte);
    }
  }
  return String(val) === String(cond);
}

function matchesFilter(doc: AnyDoc, filter: Record<string, unknown>): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(cond)) {
      if (!cond.some((sub) => matchesFilter(doc, sub as Record<string, unknown>))) {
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
  if (update.$addToSet && typeof update.$addToSet === 'object') {
    for (const [k, val] of Object.entries(
      update.$addToSet as Record<string, unknown>
    )) {
      const arr = Array.isArray(doc[k]) ? [...(doc[k] as unknown[])] : [];
      if (!arr.some((x) => String(x) === String(val))) {
        arr.push(val);
      }
      doc[k] = arr;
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
    async insertMany(items: Record<string, unknown>[]) {
      const col = getCollection();
      return items.map((item) => {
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
    async deleteOne(filter: Record<string, unknown>) {
      const col = getCollection();
      const idx = col.findIndex((d) => matchesFilter(d, filter));
      if (idx >= 0) col.splice(idx, 1);
      return { deletedCount: idx >= 0 ? 1 : 0 };
    },
  };
}

let mockTxSupported = false;

vi.mock('../src/config/database.ts', () => ({
  isDatabaseConnected: () => true,
  pingDatabase: async () => true,
  supportsMongoTransactions: async () => mockTxSupported,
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
import { env } from '../src/config/env.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import {
  inspectShopCounterIntegrity,
  runCapacityTransaction,
} from '../src/services/shopCounterService.ts';
import { escapeCsvCell } from '../src/utils/sanitize.ts';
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

describe('DailyDoodh Phase 2 Workflows, Capacity, Isolation & CSV Suite (Mocked Store)', () => {
  beforeEach(() => {
    mockTxSupported = false;
    Object.values(stores).forEach((arr) => {
      arr.length = 0;
    });
  });

  it('handles customer CRUD, duplicate & shared-mobile warnings, status lifecycle, original ID reactivation, and opening balance lock/history', async () => {
    const { agent } = await seedShopWithOwner({
      name: 'Kaveri',
      mobile: '9800000001',
      email: 'kaveri@dairy.in',
    });

    // 1. Create customer with +91 mobile and DUE opening balance
    const c1Res = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Ramesh Verma',
        mobile: '+91 98765 43210',
        addressLine1: 'Flat 101, Royal Homes',
        locality: 'Kothrud',
        openingBalanceType: 'DUE',
        openingBalancePaise: 125000,
        openingBalanceAsOfDate: '2026-11-01',
        openingBalanceNotes: 'Oct register due',
      });
    expect(c1Res.status).toBe(201);
    const c1 = c1Res.body.data.customer;
    expect(c1.customerCode).toBe('CUST-0001');
    expect(c1.mobile).toBe('9876543210');
    expect(c1.whatsappNumber).toBe('9876543210');
    expect(c1.openingBalancePaise).toBe(125000);
    expect(stores.customerStatusHistory).toHaveLength(1);
    expect(stores.openingBalanceHistory).toHaveLength(1);

    // 2. Duplicate mobile rejected unless explicit shared family confirmation is passed
    const dupRes = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Sunita Verma',
        mobile: '9876543210',
        addressLine1: 'Flat 101, Royal Homes',
      });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('DUPLICATE_CUSTOMER_MOBILE');

    const sharedRes = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Sunita Verma',
        mobile: '9876543210',
        addressLine1: 'Flat 101, Royal Homes',
        allowSharedMobile: true,
      });
    expect(sharedRes.status).toBe(201);
    expect(sharedRes.body.data.customer.customerCode).toBe('CUST-0002');

    // 3. Invalid opening balances rejected
    const badOb = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Bad Balance',
        mobile: '9876543211',
        addressLine1: '12 Street',
        openingBalanceType: 'NONE',
        openingBalancePaise: 5000,
      });
    expect(badOb.status).toBe(400);

    // 4. Update customer & opening balance -> appends OpeningBalanceHistory
    const updRes = await agent
      .patch(`/api/shop/customers/${c1._id}`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        openingBalanceType: 'ADVANCE',
        openingBalancePaise: 50000,
        openingBalanceNotes: 'Corrected advance',
      });
    expect(updRes.status).toBe(200);
    expect(updRes.body.data.customer.openingBalancePaise).toBe(50000);
    expect(stores.openingBalanceHistory).toHaveLength(2);

    // Once openingBalanceConsumed = true, direct opening balance edit is locked
    const storedC1 = stores.customers.find((d) => String(d._id) === c1._id)!;
    storedC1.openingBalanceConsumed = true;
    const lockedObRes = await agent
      .patch(`/api/shop/customers/${c1._id}`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ openingBalanceType: 'DUE', openingBalancePaise: 1000 });
    expect(lockedObRes.status).toBe(409);
    expect(lockedObRes.body.error.code).toBe('OPENING_BALANCE_LOCKED');

    // 5. Pause -> Resume -> Deactivate -> Reactivate preserving original _id and code
    const pauseRes = await agent
      .patch(`/api/shop/customers/${c1._id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'PAUSED', reason: 'Out of station' });
    expect(pauseRes.status).toBe(200);
    expect(pauseRes.body.data.customer.status).toBe('PAUSED');

    const resumeRes = await agent
      .patch(`/api/shop/customers/${c1._id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'ACTIVE', reason: 'Returned' });
    expect(resumeRes.status).toBe(200);

    const deactRes = await agent
      .patch(`/api/shop/customers/${c1._id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE', reason: 'Relocated' });
    expect(deactRes.status).toBe(200);
    expect(deactRes.body.data.customer.status).toBe('INACTIVE');
    expect(deactRes.body.data.customer.deactivationReason).toBe('Relocated');

    const reactRes = await agent
      .patch(`/api/shop/customers/${c1._id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        status: 'ACTIVE',
        addressLine1: 'Flat 305, Green Park',
        reason: 'Moved back',
      });
    expect(reactRes.status).toBe(200);
    expect(reactRes.body.data.customer._id).toBe(c1._id);
    expect(reactRes.body.data.customer.customerCode).toBe('CUST-0001');
    expect(reactRes.body.data.customer.openingBalancePaise).toBe(50000);

    const statusHistRes = await agent.get(
      `/api/shop/customers/${c1._id}/status-history`
    );
    expect(statusHistRes.status).toBe(200);
    expect(statusHistRes.body.data.items).toHaveLength(5);

    const balHistRes = await agent.get(
      `/api/shop/customers/${c1._id}/opening-balance-history`
    );
    expect(balHistRes.status).toBe(200);
    expect(balHistRes.body.data.items).toHaveLength(2);
  });

  it('handles employee creation, forced password change, permissions, password reset session invalidation, deactivation reassignment, and reactivation', async () => {
    const { agent: ownerAgent } = await seedShopWithOwner({
      name: 'Narmada',
      mobile: '9800000002',
      email: 'narmada@dairy.in',
    });

    // Create 2 delivery employees
    const emp1Res = await ownerAgent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Vikram Singh',
        mobile: '9711111111',
        preferredShift: 'MORNING',
        generateTempPassword: true,
      });
    expect(emp1Res.status).toBe(201);
    expect(emp1Res.body.data.employee.employeeCode).toBe('EMP-0001');
    expect(emp1Res.body.data.temporaryPassword).toBeTruthy();
    expect(emp1Res.body.data.employee.passwordHash).toBeUndefined();
    const emp1Id = emp1Res.body.data.employee._id;
    const emp1TempPw = emp1Res.body.data.temporaryPassword as string;

    const emp2Res = await ownerAgent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Arjun Patel',
        mobile: '9722222222',
        preferredShift: 'EVENING',
        generateTempPassword: true,
      });
    expect(emp2Res.status).toBe(201);
    const emp2Id = emp2Res.body.data.employee._id;

    // Create customer assigned to emp1 with DUE opening balance
    const custRes = await ownerAgent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Meera Joshi',
        mobile: '9733333333',
        addressLine1: '14 Lake View',
        assignedEmployeeId: emp1Id,
        openingBalanceType: 'DUE',
        openingBalancePaise: 30000,
      });
    expect(custRes.status).toBe(201);
    const custId = custRes.body.data.customer._id;

    // Unassigned customer for isolation test
    await ownerAgent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Unassigned Customer',
        mobile: '9744444444',
        addressLine1: '99 Other Lane',
      });

    // Employee logs in -> forced password change blocks employee customers endpoint
    const empAgent = request.agent(app);
    await empAgent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9711111111', password: emp1TempPw });

    const blockedEmp = await empAgent.get('/api/employee/customers');
    expect(blockedEmp.status).toBe(403);
    expect(blockedEmp.body.error.code).toBe('PASSWORD_CHANGE_REQUIRED');

    await empAgent
      .post('/api/auth/change-password')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        currentPassword: emp1TempPw,
        newPassword: 'EmployeeNewPass1!',
      });

    // Assigned customer list returns ONLY assigned customer and hides openingBalance by default
    const empCustList = await empAgent.get('/api/employee/customers');
    expect(empCustList.status).toBe(200);
    expect(empCustList.body.data.items).toHaveLength(1);
    expect(empCustList.body.data.items[0]._id).toBe(custId);
    expect(empCustList.body.data.items[0].openingBalancePaise).toBeUndefined();

    // Employee cannot change own permissions or access shop subscription
    const selfPerm = await empAgent
      .patch(`/api/shop/employees/${emp1Id}/permissions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ canViewAssignedCustomerBalance: true });
    expect(selfPerm.status).toBe(403);

    // Owner enables canViewAssignedCustomerBalance -> employee sees balance
    await ownerAgent
      .patch(`/api/shop/employees/${emp1Id}/permissions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ canViewAssignedCustomerBalance: true });

    const empWithBal = await empAgent.get(`/api/employee/customers/${custId}`);
    expect(empWithBal.status).toBe(200);
    expect(empWithBal.body.data.customer.openingBalancePaise).toBe(30000);

    // Owner disables canViewAssignedCustomers -> employee customer access denied (403)
    await ownerAgent
      .patch(`/api/shop/employees/${emp1Id}/permissions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ canViewAssignedCustomers: false });
    const empDenied = await empAgent.get('/api/employee/customers');
    expect(empDenied.status).toBe(403);
    expect(empDenied.body.error.code).toBe('PERMISSION_DENIED');

    // Password reset revokes empAgent session
    const resetRes = await ownerAgent
      .post(`/api/shop/employees/${emp1Id}/reset-password`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ generateTempPassword: true });
    expect(resetRes.status).toBe(200);
    expect(resetRes.body.data.temporaryPassword).toBeTruthy();

    const afterReset = await empAgent.get('/api/employee/dashboard');
    expect(afterReset.status).toBe(401);
    expect(afterReset.body.error.code).toBe('SESSION_INVALIDATED');

    // Deactivate emp1 without reassignment action -> rejected with count
    const needAction = await ownerAgent
      .patch(`/api/shop/employees/${emp1Id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE' });
    expect(needAction.status).toBe(400);
    expect(needAction.body.error.code).toBe('EMPLOYEE_HAS_ASSIGNED_CUSTOMERS');

    // Deactivate emp1 WITH reassign to emp2 -> customer stays ACTIVE and moves to emp2
    const deactEmp1 = await ownerAgent
      .patch(`/api/shop/employees/${emp1Id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        status: 'INACTIVE',
        reassignmentAction: 'REASSIGN',
        targetEmployeeId: emp2Id,
      });
    expect(deactEmp1.status).toBe(200);
    expect(deactEmp1.body.data.reassignedCustomersCount).toBe(1);

    const custAfterEmpDeact = await ownerAgent.get(`/api/shop/customers/${custId}`);
    expect(custAfterEmpDeact.body.data.customer.status).toBe('ACTIVE');
    expect(custAfterEmpDeact.body.data.customer.assignedEmployeeId).toBe(emp2Id);

    // Reactivate emp1 -> reuses IDs and does NOT restore previous customer assignment
    const reactEmp1 = await ownerAgent
      .patch(`/api/shop/employees/${emp1Id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'ACTIVE' });
    expect(reactEmp1.status).toBe(200);
    expect(reactEmp1.body.data.employee._id).toBe(emp1Id);
    const custStillEmp2 = await ownerAgent.get(`/api/shop/customers/${custId}`);
    expect(custStillEmp2.body.data.customer.assignedEmployeeId).toBe(emp2Id);
  });

  it('enforces Basic limits (100 customers, 3 employees), concurrent limits, failure rollback, transaction safety guard, and expired read-only/export', async () => {
    const { shopId, agent } = await seedShopWithOwner({
      name: 'Ganga',
      mobile: '9800000003',
      email: 'ganga@dairy.in',
    });

    // Seed 98 active/paused customers and 25 inactive customers
    for (let i = 1; i <= 98; i += 1) {
      stores.customers.push({
        _id: new mongoose.Types.ObjectId(),
        shopId,
        customerCode: `CUST-${String(i).padStart(4, '0')}`,
        fullName: `Cust ${i}`,
        mobile: `960000${String(i).padStart(4, '0')}`,
        addressLine1: '10 Dairy Street',
        city: 'Pune',
        state: 'MH',
        status: i <= 90 ? 'ACTIVE' : 'PAUSED',
        preferredShift: 'MORNING',
        customerSince: '2026-11-01',
        openingBalancePaise: 0,
        openingBalanceType: 'NONE',
        openingBalanceConsumed: false,
      });
    }
    const inactiveId = new mongoose.Types.ObjectId();
    stores.customers.push({
      _id: inactiveId,
      shopId,
      customerCode: 'CUST-0099',
      fullName: 'Inactive Extra',
      mobile: '9600000099',
      addressLine1: '10 Dairy Street',
      city: 'Pune',
      state: 'MH',
      status: 'INACTIVE',
      preferredShift: 'MORNING',
      customerSince: '2026-11-01',
      openingBalancePaise: 0,
      openingBalanceType: 'NONE',
      openingBalanceConsumed: false,
    });

    // Only 2 customer slots left out of 100 -> fire 5 concurrent creations
    const concurrentCreates = await Promise.all(
      [1, 2, 3, 4, 5].map((n) =>
        agent
          .post('/api/shop/customers')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            fullName: `Race Cust ${n}`,
            mobile: `955550000${n}`,
            addressLine1: `${n} Race Lane`,
          })
      )
    );
    const createdCount = concurrentCreates.filter((r) => r.status === 201).length;
    const rejectedCount = concurrentCreates.filter((r) => r.status === 403).length;
    expect(createdCount).toBe(2);
    expect(rejectedCount).toBe(3);

    // 101st counted customer & reactivating inactive customer both rejected at 100/100
    const reactFull = await agent
      .patch(`/api/shop/customers/${String(inactiveId)}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'ACTIVE' });
    expect(reactFull.status).toBe(403);
    expect(reactFull.body.error.code).toBe('PLAN_CUSTOMER_LIMIT_REACHED');

    // Employee capacity: Basic permits 3 active delivery employees; 4th rejected
    for (let e = 1; e <= 3; e += 1) {
      const empRes = await agent
        .post('/api/shop/employees')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: `Emp ${e}`,
          mobile: `944440000${e}`,
          preferredShift: 'MORNING',
          generateTempPassword: true,
        });
      expect(empRes.status).toBe(201);
    }
    const fourthEmp = await agent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Emp 4',
        mobile: '9444400004',
        preferredShift: 'MORNING',
        generateTempPassword: true,
      });
    expect(fourthEmp.status).toBe(403);
    expect(fourthEmp.body.error.code).toBe('PLAN_EMPLOYEE_LIMIT_REACHED');

    // Deactivate 1 employee -> frees 1 slot -> new employee creation succeeds
    const firstEmpId = String(stores.employees[0]._id);
    await agent
      .patch(`/api/shop/employees/${firstEmpId}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE' });

    const replacementEmp = await agent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Replacement Emp',
        mobile: '9444400005',
        preferredShift: 'MORNING',
        generateTempPassword: true,
      });
    expect(replacementEmp.status).toBe(201);

    // Failed creation (invalid route assignment) must not leak employee/customer capacity
    const dashBeforeFail = await agent.get('/api/shop/dashboard');
    const usedBefore = dashBeforeFail.body.data.usage.activeOrPausedCustomers;
    // Free 1 slot first by pausing? No, deactivate 1 active customer so slot is 99/100
    const activeCustId = String(stores.customers[0]._id);
    await agent
      .patch(`/api/shop/customers/${activeCustId}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE' });

    const failCust = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Fail Route Cust',
        mobile: '9333300001',
        addressLine1: 'Bad Route',
        routeId: new mongoose.Types.ObjectId().toString(),
      });
    expect(failCust.status).toBe(400);
    const dashAfterFail = await agent.get('/api/shop/dashboard');
    expect(dashAfterFail.body.data.usage.activeOrPausedCustomers).toBe(
      usedBefore - 1
    );

    // Transaction safety check in non-test mode when transactions unavailable -> fails with 503
    const origIsTest = env.isTest;
    (env as { isTest: boolean }).isTest = false;
    try {
      await expect(
        runCapacityTransaction(async () => 'ok')
      ).rejects.toMatchObject({
        statusCode: 503,
        code: 'TRANSACTION_SAFETY_UNAVAILABLE',
      });
    } finally {
      (env as { isTest: boolean }).isTest = origIsTest;
    }

    // Expired shop blocks mutations but allows reading and CSV exports
    const { agent: expiredAgent } = await seedShopWithOwner({
      name: 'ExpiredShop',
      mobile: '9800000004',
      email: 'expired@dairy.in',
      expired: true,
    });
    const expMutate = await expiredAgent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Blocked',
        mobile: '9123456789',
        addressLine1: 'Blocked Road',
      });
    expect(expMutate.status).toBe(403);
    expect(expMutate.body.error.code).toBe('SUBSCRIPTION_READ_ONLY');

    const expRead = await expiredAgent.get('/api/shop/customers');
    expect(expRead.status).toBe(200);
    const expCsv = await expiredAgent.get('/api/shop/customers/export');
    expect(expCsv.status).toBe(200);
    expect(expCsv.headers['content-type']).toContain('text/csv');
  });

  it('enforces strict Shop A / Shop B tenant isolation across customers, employees, and routes', async () => {
    const shopA = await seedShopWithOwner({
      name: 'Alpha',
      mobile: '9800000011',
      email: 'alpha@dairy.in',
    });
    const shopB = await seedShopWithOwner({
      name: 'Beta',
      mobile: '9800000012',
      email: 'beta@dairy.in',
    });

    const empBRes = await shopB.agent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Beta Emp',
        mobile: '9700000012',
        preferredShift: 'MORNING',
        generateTempPassword: true,
      });
    const empBId = empBRes.body.data.employee._id;

    const routeBRes = await shopB.agent
      .post('/api/shop/routes')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ routeName: 'Beta Route', locality: 'Beta Colony' });
    const routeBId = routeBRes.body.data.route._id;

    const custBRes = await shopB.agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Beta Customer',
        mobile: '9600000012',
        addressLine1: 'Beta Address',
      });
    const custBId = custBRes.body.data.customer._id;

    // Shop A cannot read or edit Shop B customer/employee
    const readCrossCust = await shopA.agent.get(`/api/shop/customers/${custBId}`);
    expect(readCrossCust.status).toBe(404);

    const editCrossEmp = await shopA.agent
      .patch(`/api/shop/employees/${empBId}`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ fullName: 'Hacked Name' });
    expect(editCrossEmp.status).toBe(404);

    // Shop A cannot assign Shop B's employee or route to Shop A customer
    const crossEmpAssign = await shopA.agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Alpha Cust',
        mobile: '9600000011',
        addressLine1: 'Alpha Address',
        assignedEmployeeId: empBId,
      });
    expect(crossEmpAssign.status).toBe(400);
    expect(crossEmpAssign.body.error.code).toBe('INVALID_EMPLOYEE_ASSIGNMENT');

    const crossRouteAssign = await shopA.agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Alpha Cust 2',
        mobile: '9600000013',
        addressLine1: 'Alpha Address 2',
        routeId: routeBId,
      });
    expect(crossRouteAssign.status).toBe(400);
    expect(crossRouteAssign.body.error.code).toBe('INVALID_ROUTE_ASSIGNMENT');
  });

  it('handles CSV import preview, validation, duplicates, idempotent commit, capacity guard, formula injection protection, and route sequencing', async () => {
    const { shopId, agent } = await seedShopWithOwner({
      name: 'Surya',
      mobile: '9800000021',
      email: 'surya@dairy.in',
    });

    // Create existing active & inactive customer + route + employee
    const routeRes = await agent
      .post('/api/shop/routes')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ routeName: 'Green Park', locality: 'Green Park' });
    const routeId = routeRes.body.data.route._id;

    const existingActive = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Existing Active',
        mobile: '9911111111',
        addressLine1: '101 Park',
      });
    expect(existingActive.status).toBe(201);

    const existingInactiveRes = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Existing Inactive',
        mobile: '9922222222',
        addressLine1: '102 Park',
      });
    const inactiveId = existingInactiveRes.body.data.customer._id;
    await agent
      .patch(`/api/shop/customers/${inactiveId}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE', reason: 'Moved' });

    const csv = [
      'customer_name,mobile,address,route_code,opening_balance_type,opening_balance_amount',
      '"=HYPERLINK(""http://evil"")",9933333333,103 Park,RTE-0001,DUE,250',
      '+FormulaName,9944444444,104 Park,RTE-0001,NONE,0',
      'DupInFile,9933333333,105 Park,RTE-0001,NONE,0',
      'BadMobile,12345,106 Park,RTE-0001,NONE,0',
      'ExistingActiveRow,9911111111,101 Park,RTE-0001,NONE,0',
      'ExistingInactiveRow,9922222222,102 Park,RTE-0001,NONE,0',
    ].join('\n');

    const previewRes = await agent
      .post('/api/shop/customers/import/preview')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ csvContent: csv });
    expect(previewRes.status).toBe(200);
    expect(previewRes.body.data.totalRows).toBe(6);
    expect(previewRes.body.data.validRows).toBe(2);
    expect(previewRes.body.data.invalidRows).toBe(1);
    expect(previewRes.body.data.duplicateRowsInFile).toBe(1);
    expect(previewRes.body.data.existingActiveMatches).toBe(1);
    expect(previewRes.body.data.inactiveCustomerMatches).toBe(1);

    // Idempotent commit
    const idempotencyKey = 'batch-key-12345';
    const commit1 = await agent
      .post('/api/shop/customers/import/commit')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ csvContent: csv, idempotencyKey });
    expect(commit1.status).toBe(201);
    expect(commit1.body.data.importedCount).toBe(2);
    expect(commit1.body.data.idempotentReplay).toBe(false);

    // Inactive customer must NOT be auto-reactivated
    const inactiveCheck = stores.customers.find(
      (c) => String(c._id) === inactiveId
    )!;
    expect(inactiveCheck.status).toBe('INACTIVE');

    // Replay same key -> idempotent replay without creating duplicates
    const commit2 = await agent
      .post('/api/shop/customers/import/commit')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ csvContent: csv, idempotencyKey });
    expect(commit2.status).toBe(201);
    expect(commit2.body.data.idempotentReplay).toBe(true);
    expect(commit2.body.data.importedCount).toBe(2);

    // Formula injection protection on CSV export
    expect(escapeCsvCell('=1+1')).toBe("'=1+1");
    expect(escapeCsvCell('+SUM(A1)')).toBe("'+SUM(A1)");
    expect(escapeCsvCell('-cmd')).toBe("'-cmd");
    expect(escapeCsvCell('@evil')).toBe("'@evil");

    const exportRes = await agent.get('/api/shop/customers/export');
    expect(exportRes.status).toBe(200);
    expect(exportRes.text).toContain("'=HYPERLINK");
    expect(exportRes.text).toContain("'+FormulaName");

    // Capacity guard blocks import exceeding available capacity
    const sub = stores.subscriptions.find(
      (s) => String(s.shopId) === String(shopId)
    )!;
    sub.customerLimitSnapshot = 3; // currently 3 active customers exist
    const overCapCommit = await agent
      .post('/api/shop/customers/import/commit')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        csvContent: 'customer_name,mobile,address\nOverCap,9955555555,109 Park',
        idempotencyKey: 'over-cap-key',
      });
    expect(overCapCommit.status).toBe(403);
    expect(overCapCommit.body.error.code).toBe('PLAN_CUSTOMER_LIMIT_REACHED');

    // Route sequencing & route deactivation guard
    const routeCustomersRes = await agent.get(
      `/api/shop/routes/${routeId}/customers`
    );
    expect(routeCustomersRes.status).toBe(200);
    const routeCustIds = routeCustomersRes.body.data.customers.map(
      (c: { _id: string }) => c._id
    );
    const reversed = [...routeCustIds].reverse();
    const reorderRes = await agent
      .post(`/api/shop/routes/${routeId}/reorder-customers`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ orderedCustomerIds: reversed });
    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.data.updatedCount).toBe(2);

    const routeNeedConfirm = await agent
      .patch(`/api/shop/routes/${routeId}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE' });
    expect(routeNeedConfirm.status).toBe(400);
    expect(routeNeedConfirm.body.error.code).toBe('ROUTE_HAS_CUSTOMERS');

    const routeConfirmed = await agent
      .patch(`/api/shop/routes/${routeId}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE', unassignCustomers: true });
    expect(routeConfirmed.status).toBe(200);
    expect(routeConfirmed.body.data.route.status).toBe('INACTIVE');
  });

  it('enforces Phase 2.1 integrity rules: CSV idempotency conflict (409), leading-control formula escaping, opening balance date/notes audit, employee INACTIVE customer exclusion, and read-only counter audit', async () => {
    const { shopId, agent } = await seedShopWithOwner({
      name: 'KaveriAudit',
      mobile: '9800000031',
      email: 'audit@dairy.in',
    });

    // 1. Create employee & two customers (one will become INACTIVE)
    const empRes = await agent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Audit Emp',
        mobile: '9755555551',
        preferredShift: 'MORNING',
        generateTempPassword: true,
      });
    expect(empRes.status).toBe(201);
    const empId = empRes.body.data.employee._id;
    const empTempPw = empRes.body.data.temporaryPassword as string;

    const custActiveRes = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Active Assigned',
        mobile: '9655555551',
        addressLine1: '1 Audit Lane',
        assignedEmployeeId: empId,
        openingBalanceType: 'DUE',
        openingBalancePaise: 20000,
        openingBalanceAsOfDate: '2026-11-01',
        openingBalanceNotes: 'Initial ledger',
      });
    expect(custActiveRes.status).toBe(201);
    const activeCustId = custActiveRes.body.data.customer._id;

    // 2. Negative/fractional opening balance paise rejected
    const negOb = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Neg Bal',
        mobile: '9655555552',
        addressLine1: '2 Audit Lane',
        openingBalanceType: 'DUE',
        openingBalancePaise: -500,
      });
    expect(negOb.status).toBe(400);

    const fracOb = await agent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Frac Bal',
        mobile: '9655555553',
        addressLine1: '3 Audit Lane',
        openingBalanceType: 'DUE',
        openingBalancePaise: 12.5,
      });
    expect(fracOb.status).toBe(400);

    // 3. Updating ONLY openingBalanceAsOfDate or notes creates OpeningBalanceHistory + audit log
    const dateOnlyUpd = await agent
      .patch(`/api/shop/customers/${activeCustId}`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        openingBalanceAsOfDate: '2026-11-05',
        openingBalanceNotes: 'Adjusted register date',
      });
    expect(dateOnlyUpd.status).toBe(200);
    expect(stores.openingBalanceHistory).toHaveLength(2);
    expect(
      stores.auditLogs.some((a) => a.action === 'OPENING_BALANCE_UPDATED')
    ).toBe(true);

    // Zeroing opening balance (DUE -> NONE) also records audit history
    const zeroOutUpd = await agent
      .patch(`/api/shop/customers/${activeCustId}`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        openingBalanceType: 'NONE',
        openingBalancePaise: 0,
      });
    expect(zeroOutUpd.status).toBe(200);
    expect(zeroOutUpd.body.data.customer.openingBalancePaise).toBe(0);
    expect(stores.openingBalanceHistory).toHaveLength(3);

    // 4. Employee logs in, changes password, and can see assigned active customer, NOT deactivated customer
    const empAgent = request.agent(app);
    await empAgent
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9755555551', password: empTempPw });
    await empAgent
      .post('/api/auth/change-password')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ currentPassword: empTempPw, newPassword: 'AuditEmpPassword1!' });

    const empSeeActive = await empAgent.get(
      `/api/employee/customers/${activeCustId}`
    );
    expect(empSeeActive.status).toBe(200);

    await agent
      .patch(`/api/shop/customers/${activeCustId}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE', reason: 'Stopped service' });

    const empSeeInactive = await empAgent.get(
      `/api/employee/customers/${activeCustId}`
    );
    expect(empSeeInactive.status).toBe(404);
    expect(empSeeInactive.body.error.code).toBe('ASSIGNED_CUSTOMER_NOT_FOUND');

    // 5. CSV idempotency key reuse with a DIFFERENT payload returns 409 IDEMPOTENCY_KEY_CONFLICT
    const csvA = 'customer_name,mobile,address\nRow One,9655555561,10 Road';
    const csvB = 'customer_name,mobile,address\nRow Two,9655555562,20 Road';
    const commitFirst = await agent
      .post('/api/shop/customers/import/commit')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ csvContent: csvA, idempotencyKey: 'shared-key-conflict-test' });
    expect(commitFirst.status).toBe(201);

    const commitConflict = await agent
      .post('/api/shop/customers/import/commit')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ csvContent: csvB, idempotencyKey: 'shared-key-conflict-test' });
    expect(commitConflict.status).toBe(409);
    expect(commitConflict.body.error.code).toBe('IDEMPOTENCY_KEY_CONFLICT');

    // 6. Leading spaces / control chars / NBSP before formula triggers are neutralized
    expect(escapeCsvCell('  =SUM(A1)')).toBe("'  =SUM(A1)");
    expect(escapeCsvCell('\t+1+1')).toBe("'\t+1+1");
    expect(escapeCsvCell('\u00A0@cmd')).toBe("'\u00A0@cmd");

    // 7. Read-only ShopCounter inspection detects consistency without writing
    const report = await inspectShopCounterIntegrity(shopId);
    expect(report.checkedShops).toBe(1);
    expect(report.healthyShops).toBe(1);
    expect(report.driftedShops).toBe(0);
  });
});
