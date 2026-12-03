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
  deliveryStops: [] as AnyDoc[],
  deliveryItems: [] as AnyDoc[],
  deliveryEvents: [] as AnyDoc[],
  deliveryOperationRequests: [] as AnyDoc[],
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
    if (!matchesCondition(doc[key], cond)) return false;
  }
  return true;
}

function wrapDoc(col: AnyDoc[], doc: AnyDoc, omitFields: string[]) {
  const wrapper = Object.assign(doc, {
    toJSON() {
      const copy: AnyDoc = { ...doc };
      for (const f of omitFields) delete copy[f];
      return copy;
    },
    async save() {
      doc.updatedAt = new Date();
      const idx = col.findIndex((d) => String(d._id) === String(doc._id));
      if (idx >= 0) {
        col[idx] = doc;
      } else {
        col.push(doc);
      }
      return wrapper;
    },
  });
  return wrapper;
}

function makeQuery(
  col: AnyDoc[],
  docs: AnyDoc[],
  omitFields: string[],
  single: boolean
) {
  let result = [...docs];
  let isLean = false;
  let includeHidden = false;
  let selectFields: string[] | null = null;
  let limitVal: number | null = null;
  let skipVal = 0;

  const q = {
    select(sel: string | Record<string, 1 | 0>) {
      if (typeof sel === 'string') {
        if (sel.includes('+passwordHash')) includeHidden = true;
        if (!sel.startsWith('+') && !sel.startsWith('-')) {
          selectFields = sel.split(/\s+/).filter(Boolean);
        }
      }
      return q;
    },
    sort(spec: Record<string, 1 | -1>) {
      const entries = Object.entries(spec);
      result.sort((a, b) => {
        for (const [k, dir] of entries) {
          const av = a[k];
          const bv = b[k];
          if (av === bv) continue;
          if (av === undefined || av === null) return 1;
          if (bv === undefined || bv === null) return -1;
          const cmp = compareScalar(av, bv);
          if (cmp !== 0) return cmp * dir;
        }
        return 0;
      });
      return q;
    },
    skip(n: number) {
      skipVal = n;
      return q;
    },
    limit(n: number) {
      limitVal = n;
      return q;
    },
    populate() {
      return q;
    },
    session() {
      return q;
    },
    lean() {
      isLean = true;
      return q;
    },
    then(resolve: (val: unknown) => void, reject?: (err: unknown) => void) {
      try {
        let sliced = result.slice(skipVal);
        if (limitVal !== null) sliced = sliced.slice(0, limitVal);
        const mapped = sliced.map((d) => {
          const copy: AnyDoc = { ...d };
          if (!includeHidden) {
            for (const f of omitFields) delete copy[f];
          }
          if (selectFields) {
            const picked: AnyDoc = { _id: copy._id };
            for (const f of selectFields) {
              if (f in copy) picked[f] = copy[f];
            }
            return picked;
          }
          return isLean ? copy : wrapDoc(col, d, omitFields);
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
  omitFields: string[] = [],
  compositeUniqueKeys: string[][] = []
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
        for (const tuple of compositeUniqueKeys) {
          const allPresent = tuple.every(
            (k) => item[k] !== undefined && item[k] !== null
          );
          if (allPresent) {
            const exists = col.some((existing) =>
              tuple.every((k) => String(existing[k]) === String(item[k]))
            );
            if (exists) {
              const dupErr = new Error('E11000 duplicate key') as Error & {
                code: number;
              };
              dupErr.code = 11000;
              throw dupErr;
            }
          }
        }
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
  getConnectedDatabaseName: () => 'dailydoodh_test_mock',
  getDatabaseStatus: () => ({
    state: 'connected',
    configured: true,
    dbName: 'dailydoodh_test_mock',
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
    eveningDeliveryEnabled: true,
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
  DeliveryStopModel: buildModelMock(
    () => stores.deliveryStops,
    { status: 'PENDING', version: 1, deliverySequence: null },
    [],
    [['shopId', 'customerId', 'deliveryDate', 'deliveryShift']]
  ),
}));
vi.mock('../src/models/DeliveryItem.ts', () => ({
  DeliveryItemModel: buildModelMock(
    () => stores.deliveryItems,
    {
      status: 'PENDING',
      deliveredQuantityBase: 0,
      actualAmountPaise: 0,
      version: 1,
      billingLockStatus: 'UNLOCKED',
      lockedInvoiceId: null,
      lockedAt: null,
    },
    [],
    [['shopId', 'occurrenceKey']]
  ),
}));
vi.mock('../src/models/DeliveryEvent.ts', () => ({
  DeliveryEventModel: buildModelMock(() => stores.deliveryEvents, {}),
}));
vi.mock('../src/models/DeliveryOperationRequest.ts', () => ({
  DeliveryOperationRequestModel: buildModelMock(
    () => stores.deliveryOperationRequests,
    { status: 'COMPLETED', responseStatusCode: 200 },
    [],
    [['shopId', 'actorUserId', 'operationType', 'idempotencyKey']]
  ),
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

function assertNoPricingKeysAnywhere(value: unknown, path = 'root'): void {
  if (Array.isArray(value)) {
    value.forEach((entry, idx) =>
      assertNoPricingKeysAnywhere(entry, `${path}[${idx}]`)
    );
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      const lower = key.toLowerCase();
      if (
        lower !== 'rateunavailable' &&
        (lower.includes('price') ||
          lower.includes('paise') ||
          lower.includes('amount') ||
          lower.includes('pricingmode') ||
          lower.includes('billinglock') ||
          lower.includes('invoice') ||
          lower === 'ratestatus')
      ) {
        throw new Error(
          `Forbidden pricing/financial key "${key}" found at ${path}.${key}`
        );
      }
      assertNoPricingKeysAnywhere(val, `${path}.${key}`);
    }
  }
}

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
    eveningDeliveryEnabled: true,
    activatedAt: new Date(),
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
    status: opts.expired ? 'EXPIRED' : 'TRIAL',
    trialStartedAt: new Date(now - 90 * 86400_000),
    trialEndsAt: new Date(opts.expired ? now - 15 * 86400_000 : now + 30 * 86400_000),
    gracePeriodEndsAt: new Date(
      opts.expired ? now - 8 * 86400_000 : now + 37 * 86400_000
    ),
    nextRenewalAt: new Date(opts.expired ? now - 15 * 86400_000 : now + 30 * 86400_000),
    customerLimitSnapshot: 100,
    employeeLimitSnapshot: 3,
    monthlyPriceSnapshotPaise: 9900,
  });

  return { shopId, ownerId, subId };
}

async function loginAgent(identifier: string, password: string) {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier, password });
  expect(res.status).toBe(200);
  if (res.body.data.user.mustChangePassword) {
    const chRes = await agent
      .post('/api/auth/change-password')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ currentPassword: password, newPassword: `${password}New` });
    expect(chRes.status).toBe(200);
  }
  return agent;
}

describe('Phase 4: Daily Delivery Generation, Tracking, Completion, Permissions, Snapshots & Security', () => {
  beforeEach(() => {
    for (const arr of Object.values(stores)) {
      arr.length = 0;
    }
  });

  it('generates daily sheets idempotently, excludes paused/inactive, preserves snapshots on rate changes, and supports reconciliation', async () => {
    await seedShopWithOwner({
      name: 'Shree Dairy',
      mobile: '9820100001',
      email: 'shree@dairy.test',
    });
    const ownerAgent = await loginAgent('9820100001', 'OwnerPass123!');

    const today = getIstBusinessDateString();
    const tomorrow = addDaysToBusinessDate(today, 1);

    // Create route & employee
    const routeRes = await ownerAgent
      .post('/api/shop/routes')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ routeName: 'Shivaji Nagar', locality: 'West Zone' });
    expect(routeRes.status).toBe(201);
    const routeId = routeRes.body.data.route._id;

    const empRes = await ownerAgent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Ramesh Delivery',
        mobile: '9820200001',
        preferredShift: 'MORNING',
        assignedRouteIds: [routeId],
        initialPassword: 'EmpPassword1!',
      });
    expect(empRes.status).toBe(201);
    const empId = empRes.body.data.employee._id;

    // Create two products: Milk with rate, Curd WITHOUT rate initially
    const milkRes = await ownerAgent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Buffalo Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 500,
        initialPricePaise: 7000,
      });
    expect(milkRes.status).toBe(201);
    const milkId = milkRes.body.data.product._id;

    const curdRes = await ownerAgent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Fresh Curd',
        category: 'CURD',
        baseUnit: 'GRAM',
        displayUnit: 'GRAM',
        minimumQuantityBase: 250,
        quantityStepBase: 250,
      });
    expect(curdRes.status).toBe(201);
    const curdId = curdRes.body.data.product._id;

    // Customers: Active C1, Paused C2
    const c1Res = await ownerAgent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Sita Sharma',
        mobile: '9820300001',
        addressLine1: 'Flat 101, Rose Apt',
        assignedEmployeeId: empId,
        routeId,
        deliverySequence: 1,
      });
    expect(c1Res.status).toBe(201);
    const c1Id = c1Res.body.data.customer._id;

    const c2Res = await ownerAgent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Paused Mohan',
        mobile: '9820300002',
        addressLine1: 'Flat 102, Rose Apt',
        assignedEmployeeId: empId,
      });
    expect(c2Res.status).toBe(201);
    const c2Id = c2Res.body.data.customer._id;

    // Pause C2
    await ownerAgent
      .patch(`/api/shop/customers/${c2Id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'PAUSED', reason: 'Out of station' });

    // Create subscriptions on C1 (Milk morning + Curd morning w/o rate) & C2 (Milk morning)
    const subMilk = await ownerAgent
      .post(`/api/shop/customers/${c1Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 1500,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(subMilk.status).toBe(201);
    const subMilkId = subMilk.body.data.subscription._id;

    const subCurd = await ownerAgent
      .post(`/api/shop/customers/${c1Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: curdId,
        quantityBase: 500,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(subCurd.status).toBe(201);

    await ownerAgent
      .post(`/api/shop/customers/${c2Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });

    // Reject future date generation
    const futureRes = await ownerAgent
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: tomorrow, shift: 'ALL', operationId: 'gen-future-1' });
    expect(futureRes.status).toBe(400);

    // Reject historical date without explicit backfill confirmation & reason
    const yesterday = addDaysToBusinessDate(today, -1);
    const histRejected = await ownerAgent
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: yesterday, shift: 'ALL', operationId: 'gen-hist-bad' });
    expect(histRejected.status).toBe(400);

    // Generate today's deliveries with operationId
    const gen1 = await ownerAgent
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'ALL', operationId: 'gen-today-op-1' });
    expect(gen1.status).toBe(200);
    expect(gen1.body.data.createdStopsCount).toBe(1);
    expect(gen1.body.data.createdItemsCount).toBe(2); // C1 milk + curd; C2 excluded (PAUSED)
    expect(gen1.body.data.unresolvedRateItemsCount).toBe(1); // Curd missing rate

    // Same operationId + same payload replays cleanly
    const replayRes = await ownerAgent
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'ALL', operationId: 'gen-today-op-1' });
    expect(replayRes.status).toBe(200);
    expect(replayRes.body.data.createdItemsCount).toBe(2);

    // Same operationId + different payload -> 409 conflict
    const conflictRes = await ownerAgent
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'MORNING', operationId: 'gen-today-op-1' });
    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.error.code).toBe('IDEMPOTENCY_KEY_CONFLICT');

    // Second generate with new operationId skips duplicates
    const gen2 = await ownerAgent
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'ALL', operationId: 'gen-today-op-2' });
    expect(gen2.status).toBe(200);
    expect(gen2.body.data.createdItemsCount).toBe(0);
    expect(gen2.body.data.existingItemsSkippedCount).toBe(2);

    // List today's stops -> verify RATE_UNAVAILABLE blocks stop & curd completion
    const listRes = await ownerAgent.get(`/api/shop/deliveries?date=${today}`);
    expect(listRes.status).toBe(200);
    const stop = listRes.body.data.items[0];
    expect(stop.hasUnresolvedRate).toBe(true);
    const milkItem = stop.items.find(
      (i: Record<string, unknown>) => i.productNameSnapshot === 'Buffalo Milk'
    );
    const curdItem = stop.items.find(
      (i: Record<string, unknown>) => i.productNameSnapshot === 'Fresh Curd'
    );
    expect(milkItem.estimatedAmountPaise).toBe(10500); // 1.5L @ ₹70/L
    expect(curdItem.rateStatus).toBe('RATE_UNAVAILABLE');
    expect(curdItem.estimatedAmountPaise).toBeNull();

    // Completing curd or whole stop while rate unresolved fails with 409
    const blockedStop = await ownerAgent
      .post(`/api/shop/deliveries/${stop._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ operationId: 'blocked-stop-1' });
    expect(blockedStop.status).toBe(409);
    expect(blockedStop.body.error.code).toBe('RATE_UNAVAILABLE_CANNOT_COMPLETE');

    const blockedCurd = await ownerAgent
      .post(`/api/shop/delivery-items/${curdItem._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ operationId: 'blocked-curd-1' });
    expect(blockedCurd.status).toBe(409);

    // Mark milk delivered first, BEFORE reconciling curd rate & milk qty revision
    const markMilk = await ownerAgent
      .post(`/api/shop/delivery-items/${milkItem._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ operationId: 'complete-milk-1' });
    expect(markMilk.status).toBe(200);

    // Add Curd rate covering today + revise Milk qty to 2000ml + add future Milk rate tomorrow
    await ownerAgent
      .post(`/api/shop/products/${curdId}/prices`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ pricePaise: 12000, effectiveFromDate: today });

    await ownerAgent
      .patch(`/api/shop/customer-subscriptions/${subMilkId}`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ effectiveFromDate: today, quantityBase: 2000 });

    await ownerAgent
      .post(`/api/shop/products/${milkId}/prices`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ pricePaise: 8000, effectiveFromDate: tomorrow });

    // Reconcile pending deliveries for today
    const recRes = await ownerAgent
      .post('/api/shop/deliveries/reconcile')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'ALL', operationId: 'reconcile-1' });
    expect(recRes.status).toBe(200);
    expect(recRes.body.data.preservedCompletedItemsCount).toBe(1); // Already-delivered Milk preserved!
    expect(recRes.body.data.updatedPendingItemsCount).toBe(1); // Curd rate resolved!

    // Check Milk snapshot stayed at 7000 paise/1500ml & Curd is now RESOLVED (6000 paise for 500g @ 12000/kg)
    const afterRec = await ownerAgent.get(`/api/shop/deliveries?date=${today}`);
    const refreshedStop = afterRec.body.data.items[0];
    const refreshedMilk = refreshedStop.items.find(
      (i: Record<string, unknown>) => i.productNameSnapshot === 'Buffalo Milk'
    );
    const refreshedCurd = refreshedStop.items.find(
      (i: Record<string, unknown>) => i.productNameSnapshot === 'Fresh Curd'
    );
    expect(refreshedMilk.deliveredQuantityBase).toBe(1500);
    expect(refreshedMilk.pricePaiseSnapshot).toBe(7000);
    expect(refreshedMilk.actualAmountPaise).toBe(10500);
    expect(refreshedCurd.rateStatus).toBe('RESOLVED');
    expect(refreshedCurd.estimatedAmountPaise).toBe(6000);

    // Now Curd can be completed cleanly
    const completeCurd = await ownerAgent
      .post(`/api/shop/delivery-items/${refreshedCurd._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ operationId: 'complete-curd-1' });
    expect(completeCurd.status).toBe(200);
    expect(completeCurd.body.data.stopStatus).toBe('DELIVERED');
  });

  it('enforces employee permissions, strict non-financial payloads, 15-minute undo, extra orders, and Shop Owner correction + billing lock', async () => {
    await seedShopWithOwner({
      name: 'Kisan Dairy',
      mobile: '9820100010',
      email: 'kisan@dairy.test',
    });
    const ownerAgent = await loginAgent('9820100010', 'OwnerPass123!');
    const today = getIstBusinessDateString();

    const emp1Res = await ownerAgent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Vikram Rider',
        mobile: '9820200010',
        preferredShift: 'BOTH',
        initialPassword: 'EmpPassword1!',
      });
    const emp1Id = emp1Res.body.data.employee._id;

    const emp2Res = await ownerAgent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Ajay Rider',
        mobile: '9820200011',
        preferredShift: 'MORNING',
        initialPassword: 'EmpPassword1!',
      });
    const emp2Id = emp2Res.body.data.employee._id;

    const milkRes = await ownerAgent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Cow Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 500,
        initialPricePaise: 6000,
      });
    const milkId = milkRes.body.data.product._id;

    const paneerRes = await ownerAgent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Malai Paneer',
        category: 'PANEER',
        baseUnit: 'GRAM',
        displayUnit: 'KG',
        minimumQuantityBase: 200,
        quantityStepBase: 100,
        initialPricePaise: 40000,
      });
    const paneerId = paneerRes.body.data.product._id;

    const c1Res = await ownerAgent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Neha Kulkarni',
        mobile: '9820300010',
        addressLine1: '14 MG Road',
        assignedEmployeeId: emp1Id,
      });
    const c1Id = c1Res.body.data.customer._id;

    const c2Res = await ownerAgent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Other Emp Customer',
        mobile: '9820300011',
        addressLine1: '15 MG Road',
        assignedEmployeeId: emp2Id,
      });
    const c2Id = c2Res.body.data.customer._id;

    // Morning & Evening subs for C1 (tests calendar days vs visits counting!)
    const subMorningRes = await ownerAgent
      .post(`/api/shop/customers/${c1Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    const subMorningId = subMorningRes.body.data.subscription._id;

    await ownerAgent
      .post(`/api/shop/customers/${c1Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 500,
        frequency: 'DAILY',
        deliveryShift: 'EVENING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });

    await ownerAgent
      .post(`/api/shop/customers/${c2Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });

    const emp1Agent = await loginAgent('9820200010', 'EmpPassword1!');
    const emp2Agent = await loginAgent('9820200011', 'EmpPassword1!');

    // Employee prepares today's sheet
    const prepRes = await emp1Agent
      .post('/api/employee/deliveries/prepare-today')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ shift: 'ALL', operationId: 'emp1-prep-1' });
    expect(prepRes.status).toBe(200);
    expect(prepRes.body.data.createdStopsCount).toBe(2); // C1 morning + C1 evening (never C2!)
    assertNoPricingKeysAnywhere(prepRes.body);

    const empDash = await emp1Agent.get('/api/employee/dashboard');
    expect(empDash.status).toBe(200);
    assertNoPricingKeysAnywhere(empDash.body);

    const empProducts = await emp1Agent.get('/api/employee/products');
    expect(empProducts.status).toBe(200);
    expect(empProducts.body.data.items).toHaveLength(2);
    assertNoPricingKeysAnywhere(empProducts.body);

    const empList = await emp1Agent.get('/api/employee/deliveries?status=ALL');
    expect(empList.status).toBe(200);
    expect(empList.body.data.items).toHaveLength(2);
    assertNoPricingKeysAnywhere(empList.body);

    const empSummary = await emp1Agent.get('/api/employee/deliveries/summary');
    expect(empSummary.status).toBe(200);
    assertNoPricingKeysAnywhere(empSummary.body);

    const morningStop = empList.body.data.items.find(
      (s: Record<string, unknown>) => s.deliveryShift === 'MORNING'
    );
    const eveningStop = empList.body.data.items.find(
      (s: Record<string, unknown>) => s.deliveryShift === 'EVENING'
    );
    const morningItem = morningStop.items[0];
    const eveningItem = eveningStop.items[0];

    // Cross-employee isolation: emp2 cannot view or complete emp1's stop
    const emp2ForbiddenDetail = await emp2Agent.get(
      `/api/employee/deliveries/${morningStop._id}`
    );
    expect(emp2ForbiddenDetail.status).toBe(404);
    const emp2ForbiddenComplete = await emp2Agent
      .post(`/api/employee/deliveries/${morningStop._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ operationId: 'cross-emp-1' });
    expect(emp2ForbiddenComplete.status).toBe(403);

    // Default employee lacks canUpdateDeliveredQuantity, canAddExtraDeliveryItems, canUndoOwnDelivery, canBulkMarkDelivery
    const qtyAdjustDenied = await emp1Agent
      .post(`/api/employee/delivery-items/${morningItem._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        deliveredQuantityBase: 1500,
        reason: 'Customer asked for extra',
        operationId: 'adj-denied-1',
      });
    expect(qtyAdjustDenied.status).toBe(403);

    const extraDenied = await emp1Agent
      .post(`/api/employee/deliveries/${morningStop._id}/items`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: paneerId,
        quantityBase: 500,
        markDelivered: true,
        operationId: 'extra-denied-1',
      });
    expect(extraDenied.status).toBe(403);

    const bulkDenied = await emp1Agent
      .post('/api/employee/deliveries/bulk-complete')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        stopIds: [morningStop._id],
        operationId: 'bulk-denied-1',
      });
    expect(bulkDenied.status).toBe(403);

    // Owner enables quantity adjust, extra item, undo, and bulk mark for emp1
    const permPatch = await ownerAgent
      .patch(`/api/shop/employees/${emp1Id}/permissions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        canUpdateDeliveredQuantity: true,
        canAddExtraDeliveryItems: true,
        canUndoOwnDelivery: true,
        canBulkMarkDelivery: true,
        canRecordCustomerCancellation: true,
      });
    expect(permPatch.status).toBe(200);

    // Now emp1 adjusts morning delivered qty to 1500ml -> recurring subscription stays 1000ml!
    const qtyAdjustOk = await emp1Agent
      .post(`/api/employee/delivery-items/${morningItem._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        deliveredQuantityBase: 1500,
        reason: 'Festival extra milk requested',
        operationId: 'adj-ok-1',
      });
    expect(qtyAdjustOk.status).toBe(200);
    assertNoPricingKeysAnywhere(qtyAdjustOk.body);

    const revAfterAdjust = stores.customerSubscriptionRevisions.find(
      (r) => String(r.subscriptionId) === String(subMorningId)
    );
    expect(revAfterAdjust?.quantityBase).toBe(1000);

    // Undo within 15 minutes succeeds
    const undoOk = await emp1Agent
      .post(`/api/employee/delivery-items/${morningItem._id}/undo`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Tapped wrong item', operationId: 'undo-ok-1' });
    expect(undoOk.status).toBe(200);
    assertNoPricingKeysAnywhere(undoOk.body);

    // Re-deliver, then simulate >15 minutes elapsed -> UNDO_WINDOW_EXPIRED
    await emp1Agent
      .post(`/api/employee/delivery-items/${morningItem._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ operationId: 'redeliver-1' });
    const storedMorningItem = stores.deliveryItems.find(
      (it) => String(it._id) === String(morningItem._id)
    )!;
    storedMorningItem.deliveredAt = new Date(Date.now() - 20 * 60_000);

    const undoExpired = await emp1Agent
      .post(`/api/employee/delivery-items/${morningItem._id}/undo`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ operationId: 'undo-expired-1' });
    expect(undoExpired.status).toBe(409);
    expect(undoExpired.body.error.code).toBe('UNDO_WINDOW_EXPIRED');

    // Add extra order (500g Malai Paneer @ 40000/kg = 20000 paise) and mark delivered
    const extraOk = await emp1Agent
      .post(`/api/employee/deliveries/${morningStop._id}/items`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: paneerId,
        quantityBase: 500,
        markDelivered: true,
        notes: 'Extra paneer',
        operationId: 'extra-ok-1',
      });
    expect(extraOk.status).toBe(201);
    assertNoPricingKeysAnywhere(extraOk.body);

    // Bulk complete evening stop
    const bulkOk = await emp1Agent
      .post('/api/employee/deliveries/bulk-complete')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        stopIds: [eveningStop._id],
        notes: 'Evening round complete',
        operationId: 'bulk-ok-1',
      });
    expect(bulkOk.status).toBe(200);
    expect(bulkOk.body.data.completedStopsCount).toBe(1);

    // Shop Owner corrects evening item to NOT_DELIVERED -> logs DELIVERY_CORRECTED & sets amount to 0
    const latestEveningItem = stores.deliveryItems.find(
      (it) => String(it._id) === String(eveningItem._id)
    )!;
    const correctRes = await ownerAgent
      .post(`/api/shop/delivery-items/${eveningItem._id}/correct`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        status: 'NOT_DELIVERED',
        exceptionCode: 'CUSTOMER_UNAVAILABLE',
        reason: 'Customer called to clarify door was locked',
        expectedVersion: latestEveningItem.version,
        operationId: 'correct-ev-1',
      });
    expect(correctRes.status).toBe(200);

    // Customer monthly delivery history: deactivate customer first -> history still accessible!
    await ownerAgent
      .patch(`/api/shop/customers/${c1Id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE', reason: 'Moved away' });

    const monthStr = today.slice(0, 7);
    const histRes = await ownerAgent.get(
      `/api/shop/customers/${c1Id}/deliveries?month=${monthStr}`
    );
    expect(histRes.status).toBe(200);
    // Morning stop delivered Milk (1000ml = 6000p) + Extra Paneer (500g = 20000p), Evening corrected to NOT_DELIVERED (0p)
    expect(histRes.body.data.summary.deliveredCalendarDaysCount).toBe(1);
    expect(histRes.body.data.summary.deliveredVisitsCount).toBe(1);
    expect(histRes.body.data.summary.totalActualAmountPaise).toBe(26000);
    expect(
      histRes.body.data.events.some(
        (ev: Record<string, unknown>) => ev.eventType === 'DELIVERY_CORRECTED'
      )
    ).toBe(true);

    // Now lock item for future Phase 5 invoice -> Shop Owner correction must fail with 409 DELIVERY_BILLING_LOCKED
    latestEveningItem.billingLockStatus = 'LOCKED';
    const lockedRes = await ownerAgent
      .post(`/api/shop/delivery-items/${eveningItem._id}/correct`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        status: 'CANCELLED',
        reason: 'Cannot edit locked item',
        expectedVersion: latestEveningItem.version,
        operationId: 'correct-locked-1',
      });
    expect(lockedRes.status).toBe(409);
    expect(lockedRes.body.error.code).toBe('DELIVERY_BILLING_LOCKED');
  });

  it('enforces reassignment rules, multi-tenant isolation, expired subscription block, and NoSQL operator rejection', async () => {
    await seedShopWithOwner({
      name: 'Shop Alpha',
      mobile: '9820100020',
      email: 'alpha@dairy.test',
    });
    await seedShopWithOwner({
      name: 'Shop Beta',
      mobile: '9820100021',
      email: 'beta@dairy.test',
    });
    await seedShopWithOwner({
      name: 'Shop Expired',
      mobile: '9820100022',
      email: 'expired@dairy.test',
      expired: true,
    });

    const alphaAgent = await loginAgent('9820100020', 'OwnerPass123!');
    const betaAgent = await loginAgent('9820100021', 'OwnerPass123!');
    const expiredAgent = await loginAgent('9820100022', 'OwnerPass123!');
    const today = getIstBusinessDateString();

    const empAlphaRes = await alphaAgent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Alpha Rider',
        mobile: '9820200020',
        preferredShift: 'MORNING',
        initialPassword: 'EmpPassword1!',
      });
    const empAlphaId = empAlphaRes.body.data.employee._id;

    const empBetaRes = await betaAgent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Beta Rider',
        mobile: '9820200021',
        preferredShift: 'MORNING',
        initialPassword: 'EmpPassword1!',
      });
    const empBetaId = empBetaRes.body.data.employee._id;

    const prodRes = await alphaAgent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Toned Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 500,
        initialPricePaise: 5400,
      });
    const prodId = prodRes.body.data.product._id;

    const custRes = await alphaAgent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Alpha Customer',
        mobile: '9820300020',
        addressLine1: 'Alpha Street',
      });
    const custId = custRes.body.data.customer._id;

    await alphaAgent
      .post(`/api/shop/customers/${custId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: prodId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });

    await alphaAgent
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'ALL', operationId: 'alpha-gen-1' });

    const alphaStops = await alphaAgent.get(`/api/shop/deliveries?date=${today}`);
    const stopId = alphaStops.body.data.items[0]._id;

    // Cross-tenant employee assignment rejected
    const crossEmpAssign = await alphaAgent
      .patch(`/api/shop/deliveries/${stopId}/reassign`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ assignedEmployeeId: empBetaId, operationId: 'reassign-cross-1' });
    expect(crossEmpAssign.status).toBe(400);

    // Valid reassignment to empAlpha succeeds
    const validReassign = await alphaAgent
      .patch(`/api/shop/deliveries/${stopId}/reassign`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        assignedEmployeeId: empAlphaId,
        reason: 'Route cover',
        operationId: 'reassign-ok-1',
      });
    expect(validReassign.status).toBe(200);

    // Shop Beta cannot read or complete Shop Alpha's stop
    const betaRead = await betaAgent.get(`/api/shop/deliveries/${stopId}`);
    expect(betaRead.status).toBe(404);
    const betaMutate = await betaAgent
      .post(`/api/shop/deliveries/${stopId}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ operationId: 'beta-hijack-1' });
    expect(betaMutate.status).toBe(404);

    // Mark Alpha stop delivered -> subsequent reassignment blocked as terminal
    await alphaAgent
      .post(`/api/shop/deliveries/${stopId}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ operationId: 'alpha-complete-1' });

    const terminalReassign = await alphaAgent
      .patch(`/api/shop/deliveries/${stopId}/reassign`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ assignedEmployeeId: null, operationId: 'reassign-term-1' });
    expect(terminalReassign.status).toBe(409);

    // Expired shop subscription blocks delivery mutations (403) while allowing read access (200)
    const expRead = await expiredAgent.get(`/api/shop/deliveries?date=${today}`);
    expect(expRead.status).toBe(200);

    const expGen = await expiredAgent
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'ALL', operationId: 'exp-gen-1' });
    expect(expGen.status).toBe(403);

    // NoSQL operator injection checks
    const nosqlQuery = await alphaAgent.get('/api/shop/deliveries?search[$ne]=foo');
    expect(nosqlQuery.status).toBe(400);

    const nosqlBody = await alphaAgent
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: { $gt: '2020-01-01' }, shift: 'ALL' });
    expect(nosqlBody.status).toBe(400);
  });

  it('verifies end-to-end Phase 3 -> Phase 4 flow: product ₹60/L, morning 500ml & evening 1500ml, forecast, generation, completion, exclusions, and snapshot immutability', async () => {
    await seedShopWithOwner({
      name: 'Fresh Milk Co',
      mobile: '9820100099',
      email: 'fresh@dairy.test',
    });
    const ownerAgent = await loginAgent('9820100099', 'OwnerPass123!');
    const today = getIstBusinessDateString();
    const tomorrow = addDaysToBusinessDate(today, 1);

    const empRes = await ownerAgent
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Vikram Rider',
        mobile: '9820200099',
        preferredShift: 'BOTH',
        initialPassword: 'EmpPassword1!',
      });
    expect(empRes.status).toBe(201);
    const empId = empRes.body.data.employee._id;

    // Product: Pure Milk ₹60/L (6000 paise / 1000 ML)
    const milkRes = await ownerAgent
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Pure Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 500,
        initialPricePaise: 6000,
      });
    expect(milkRes.status).toBe(201);
    const milkId = milkRes.body.data.product._id;

    // Active customer (c1), Paused customer (c2), Future-start customer (c3)
    const c1Res = await ownerAgent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Active Priya',
        mobile: '9820300091',
        addressLine1: '101 Milk Villa',
        assignedEmployeeId: empId,
      });
    const c1Id = c1Res.body.data.customer._id;

    const c2Res = await ownerAgent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Paused Karan',
        mobile: '9820300092',
        addressLine1: '102 Milk Villa',
        assignedEmployeeId: empId,
      });
    const c2Id = c2Res.body.data.customer._id;
    await ownerAgent
      .patch(`/api/shop/customers/${c2Id}/status`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'PAUSED', reason: 'Away for week' });

    const c3Res = await ownerAgent
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Future Neha',
        mobile: '9820300093',
        addressLine1: '103 Milk Villa',
        assignedEmployeeId: empId,
      });
    const c3Id = c3Res.body.data.customer._id;

    // C1 Morning 500 ML + Evening 1500 ML
    const subMorn = await ownerAgent
      .post(`/api/shop/customers/${c1Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 500,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(subMorn.status).toBe(201);

    const subEve = await ownerAgent
      .post(`/api/shop/customers/${c1Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 1500,
        frequency: 'DAILY',
        deliveryShift: 'EVENING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(subEve.status).toBe(201);

    // Paused customer C2 + future-start customer C3
    await ownerAgent
      .post(`/api/shop/customers/${c2Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    await ownerAgent
      .post(`/api/shop/customers/${c3Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId: milkId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: tomorrow,
      });

    // Forecast for today excludes paused C2 and future-start C3 -> 500 + 1500 = 2000 ML
    const forecastRes = await ownerAgent.get(
      `/api/shop/requirements/daily?date=${today}`
    );
    expect(forecastRes.status).toBe(200);
    expect(forecastRes.body.data.scheduledCustomersCount).toBe(1);
    expect(forecastRes.body.data.expectedDeliveryLinesCount).toBe(2);
    expect(forecastRes.body.data.totalsByUnit).toEqual([
      expect.objectContaining({ baseUnit: 'ML', totalQuantityBase: 2000 }),
    ]);

    // Generate daily deliveries for today
    const genRes = await ownerAgent
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'ALL', operationId: 'e2e-gen-today' });
    expect(genRes.status).toBe(200);
    expect(genRes.body.data.createdStopsCount).toBe(2);
    expect(genRes.body.data.createdItemsCount).toBe(2);

    const stopsRes = await ownerAgent.get(`/api/shop/deliveries?date=${today}`);
    expect(stopsRes.status).toBe(200);
    expect(stopsRes.body.data.items).toHaveLength(2);

    const morningStop = stopsRes.body.data.items.find(
      (s: Record<string, unknown>) => s.deliveryShift === 'MORNING'
    );
    const eveningStop = stopsRes.body.data.items.find(
      (s: Record<string, unknown>) => s.deliveryShift === 'EVENING'
    );
    expect(morningStop.items[0].scheduledQuantityBase).toBe(500);
    expect(morningStop.items[0].estimatedAmountPaise).toBe(3000); // ₹30
    expect(eveningStop.items[0].scheduledQuantityBase).toBe(1500);
    expect(eveningStop.items[0].estimatedAmountPaise).toBe(9000); // ₹90

    // Complete both stops
    const completeMorn = await ownerAgent
      .post(`/api/shop/deliveries/${morningStop._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ operationId: 'e2e-comp-morn' });
    expect(completeMorn.status).toBe(200);

    const completeEve = await ownerAgent
      .post(`/api/shop/deliveries/${eveningStop._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ operationId: 'e2e-comp-eve' });
    expect(completeEve.status).toBe(200);

    // Edit subscription & raise product rate from tomorrow -> completed deliveries stay immutable!
    await ownerAgent
      .post(`/api/shop/products/${milkId}/prices`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ pricePaise: 8000, effectiveFromDate: tomorrow });
    await ownerAgent
      .patch(
        `/api/shop/customer-subscriptions/${subMorn.body.data.subscription._id}`
      )
      .set('X-Requested-With', 'DailyDoodh')
      .send({ effectiveFromDate: tomorrow, quantityBase: 1000 });

    const custHist = await ownerAgent.get(
      `/api/shop/customers/${c1Id}/deliveries?month=${today.slice(0, 7)}`
    );
    expect(custHist.status).toBe(200);
    expect(custHist.body.data.summary.totalActualAmountPaise).toBe(12000); // ₹30 + ₹90 = ₹120 unchanged
  });
});
