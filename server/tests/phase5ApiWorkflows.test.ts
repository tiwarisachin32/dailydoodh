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
  customerDeliveryExceptions: [] as AnyDoc[],
  employeeLeaves: [] as AnyDoc[],
  temporaryDeliveryAssignments: [] as AnyDoc[],
  shopHolidays: [] as AnyDoc[],
  operationalExceptionEvents: [] as AnyDoc[],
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
      if (!cond.some((sub) => matchesFilter(doc, sub as Record<string, unknown>))) {
        return false;
      }
      continue;
    }
    if (key === '$and' && Array.isArray(cond)) {
      if (!cond.every((sub) => matchesFilter(doc, sub as Record<string, unknown>))) {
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
      if (idx >= 0) col[idx] = doc;
      else col.push(doc);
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
  const populateFields: string[] = [];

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
    populate(field: string) {
      populateFields.push(field);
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
            if (pf === 'userId') {
              copy.userId =
                stores.users.find((u) => String(u._id) === String(copy.userId)) ??
                copy.userId;
            }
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
  if (update.$addToSet && typeof update.$addToSet === 'object') {
    for (const [k, val] of Object.entries(
      update.$addToSet as Record<string, unknown>
    )) {
      const arr = Array.isArray(doc[k]) ? [...(doc[k] as unknown[])] : [];
      if (!arr.some((x) => String(x) === String(val))) arr.push(val);
      doc[k] = arr;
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
      if (target) applyUpdateOps(target, update);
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
  ShopSubscriptionModel: buildModelMock(() => stores.subscriptions, { status: 'TRIAL' }),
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
    leaveLockVersion: 0,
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
    exceptionLockVersion: 0,
  }),
}));
vi.mock('../src/models/CustomerStatusHistory.ts', () => ({
  CustomerStatusHistoryModel: buildModelMock(
    () => stores.customerStatusHistory,
    { safeMetadata: {} }
  ),
}));
vi.mock('../src/models/CustomerAssignmentHistory.ts', () => ({
  CustomerAssignmentHistoryModel: buildModelMock(() => stores.customerAssignmentHistory),
}));
vi.mock('../src/models/OpeningBalanceHistory.ts', () => ({
  OpeningBalanceHistoryModel: buildModelMock(() => stores.openingBalanceHistory),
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
  CustomerDeliveryExceptionModel: buildModelMock(
    () => stores.customerDeliveryExceptions,
    {
      status: 'SCHEDULED',
      version: 1,
      selectedWeekdays: [],
    }
  ),
}));
vi.mock('../src/models/EmployeeLeave.ts', () => ({
  EmployeeLeaveModel: buildModelMock(() => stores.employeeLeaves, {
    status: 'SCHEDULED',
    version: 1,
  }),
}));
vi.mock('../src/models/TemporaryDeliveryAssignment.ts', () => ({
  TemporaryDeliveryAssignmentModel: buildModelMock(
    () => stores.temporaryDeliveryAssignments,
    {
      status: 'ACTIVE',
      version: 1,
    }
  ),
}));
vi.mock('../src/models/ShopHoliday.ts', () => ({
  ShopHolidayModel: buildModelMock(() => stores.shopHolidays, {
    status: 'SCHEDULED',
    version: 1,
  }),
}));
vi.mock('../src/models/OperationalExceptionEvent.ts', () => ({
  OperationalExceptionEventModel: buildModelMock(
    () => stores.operationalExceptionEvents,
    {}
  ),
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
  getWeekdayForBusinessDate,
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

describe('Phase 5: Customer Vacations, Quantity Overrides, Planned Extras, Employee Leave & Shop Holidays API Suite', () => {
  beforeEach(() => {
    for (const arr of Object.values(stores)) {
      arr.length = 0;
    }
  });

  it('Scenario A & E & G: Vacation + Shop Holiday overlap deduplication, monthly estimate math, reconciliation & pending restoration', async () => {
    await seedShopWithOwner({
      name: 'NandaDairy',
      mobile: '9800100001',
      email: 'nanda@dairy.in',
    });
    const owner = await loginAgent('9800100001', 'OwnerPass123!');

    const today = getIstBusinessDateString();
    const tomorrow = addDaysToBusinessDate(today, 1);
    const day2 = addDaysToBusinessDate(today, 2);
    const day3 = addDaysToBusinessDate(today, 3);
    const monthStr = today.slice(0, 7);

    // Product ₹60/L
    const prodRes = await owner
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
    expect(prodRes.status).toBe(201);
    const productId = prodRes.body.data.product._id;

    // Customer & 1L/day subscription
    const custRes = await owner
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Anita Sharma',
        mobile: '9811100001',
        addressLine1: '12 Tilak Road',
      });
    expect(custRes.status).toBe(201);
    const customerId = custRes.body.data.customer._id;

    const subRes = await owner
      .post(`/api/shop/customers/${customerId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    expect(subRes.status).toBe(201);

    // Baseline estimate before vacation
    const estBefore = await owner.get(
      `/api/shop/customers/${customerId}/subscription-estimate?month=${monthStr}`
    );
    expect(estBefore.status).toBe(200);
    const baseScheduled = estBefore.body.data.scheduledOccurrencesCount;
    const baseAmount = estBefore.body.data.estimatedMonthlyChargesPaise;

    // Preview 3-day vacation (tomorrow .. day3)
    const vacPreview = await owner
      .post('/api/shop/delivery-exceptions/preview')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId,
        exceptionType: 'VACATION',
        startDate: tomorrow,
        endDateInclusive: day3,
        applicableShift: 'ALL_SHIFTS',
        reason: 'Family travel',
      });
    expect(vacPreview.status).toBe(200);
    expect(vacPreview.body.data.affectedDaysCount).toBe(3);

    // Create today+tomorrow vacation so today's generated pending delivery is also tested!
    const vacRes = await owner
      .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'VACATION',
        startDate: today,
        endDateInclusive: day2,
        applicableShift: 'ALL_SHIFTS',
        reason: 'Out of station',
        operationId: 'op-vac-create-1',
      });
    expect(vacRes.status).toBe(201);
    const vacId = vacRes.body.data.exception._id;

    // Customer stays ACTIVE & subscription stays ACTIVE
    const custDetail = await owner.get(`/api/shop/customers/${customerId}`);
    expect(custDetail.status).toBe(200);
    expect(custDetail.body.data.customer.status).toBe('ACTIVE');
    expect(custDetail.body.data.vacationStatus.isOnVacationToday).toBe(true);
    expect(custDetail.body.data.vacationStatus.nextEligibleDeliveryDate).toBe(day3);

    // Generate today deliveries -> customer suppressed by vacation, 0 items created for today
    const genRes = await owner
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'MORNING', operationId: 'op-gen-vac-1' });
    expect(genRes.status).toBe(200);
    expect(genRes.body.data.createdStopsCount).toBe(0);

    // Schedule overlapping Shop Holiday on today..tomorrow (overlaps vacation on today & tomorrow)
    const holPreview = await owner
      .post('/api/shop/holidays/preview')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        startDate: today,
        endDateInclusive: tomorrow,
        applicableShift: 'ALL_SHIFTS',
      });
    expect(holPreview.status).toBe(200);
    // Already suppressed by vacation on today & tomorrow
    expect(holPreview.body.data.alreadySuppressedOccurrencesCount).toBeGreaterThanOrEqual(
      1
    );

    const holRes = await owner
      .post('/api/shop/holidays')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        holidayName: 'Shop Maintenance',
        startDate: today,
        endDateInclusive: tomorrow,
        applicableShift: 'ALL_SHIFTS',
        reason: 'Cold storage cleaning',
        operationId: 'op-hol-1',
      });
    expect(holRes.status).toBe(201);

    // Check daily forecast today -> 0 final expected, overlapping vacation + holiday NOT double-subtracted!
    const forecastRes = await owner.get(`/api/shop/requirements/daily?date=${today}`);
    expect(forecastRes.status).toBe(200);
    expect(forecastRes.body.data.morningTotalsByUnit).toEqual([]);
    const mlBreakdown = forecastRes.body.data.breakdownByUnit.find(
      (u: { baseUnit: string }) => u.baseUnit === 'ML'
    );
    expect(mlBreakdown.originalRecurringQuantityBase).toBe(1000);
    expect(mlBreakdown.holidayReductionBase + mlBreakdown.vacationReductionBase).toBe(
      1000
    );
    expect(mlBreakdown.finalExpectedQuantityBase).toBe(0);

    // Check calendar shows SHOP_HOLIDAY as primary precedence on today & retains both reasons
    const calRes = await owner.get(
      `/api/shop/customers/${customerId}/subscription-calendar?month=${monthStr}`
    );
    expect(calRes.status).toBe(200);
    const todayDay = calRes.body.data.days.find(
      (d: { date: string }) => d.date === today
    );
    expect(todayDay.lines[0].eligibilityStatus).toBe('SHOP_HOLIDAY');
    expect(todayDay.lines[0].suppressionReasons).toHaveLength(2);
    expect(baseScheduled).toBeGreaterThanOrEqual(1);
    expect(baseAmount).toBeGreaterThanOrEqual(6000);

    // Cancel holiday, then cancel vacation with restorePendingToday -> auto-reconciliation creates today's pending stop, and subsequent generate is idempotent
    await owner
      .post(`/api/shop/holidays/${holRes.body.data.holiday._id}/cancel`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Cancelled' });
    const cancelVacRes = await owner
      .post(`/api/shop/delivery-exceptions/${vacId}/cancel`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Trip postponed', restorePendingToday: true });
    expect(cancelVacRes.status).toBe(200);
    expect(cancelVacRes.body.data.reconciliation.addedItemsCount).toBe(1);

    const stopsAfterCancel = await owner.get(`/api/shop/deliveries?date=${today}`);
    expect(stopsAfterCancel.status).toBe(200);
    expect(stopsAfterCancel.body.data.items).toHaveLength(1);
    expect(stopsAfterCancel.body.data.items[0].status).toBe('PENDING');

    const genAfterCancel = await owner
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'MORNING', operationId: 'op-gen-vac-2' });
    expect(genAfterCancel.status).toBe(200);
    expect(genAfterCancel.body.data.createdStopsCount).toBe(0);
    expect(genAfterCancel.body.data.existingItemsSkippedCount).toBe(1);
  });

  it('Scenario B, C & F: Temporary Quantity Override, Planned Extra Milk, Reconciliation, Completed Item Protection & Audit Events', async () => {
    await seedShopWithOwner({
      name: 'Kamdhenu',
      mobile: '9800100002',
      email: 'kamdhenu@dairy.in',
    });
    const owner = await loginAgent('9800100002', 'OwnerPass123!');

    const today = getIstBusinessDateString();
    const tomorrow = addDaysToBusinessDate(today, 1);

    const prodRes = await owner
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
    const productId = prodRes.body.data.product._id;

    const cust1Res = await owner
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Rohan Kulkarni',
        mobile: '9811100002',
        addressLine1: '101 Camp',
      });
    const cust1Id = cust1Res.body.data.customer._id;

    const cust2Res = await owner
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Meera Joshi',
        mobile: '9811100003',
        addressLine1: '102 Camp',
      });
    const cust2Id = cust2Res.body.data.customer._id;

    const sub1Res = await owner
      .post(`/api/shop/customers/${cust1Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    const sub1Id = sub1Res.body.data.subscription._id;

    const sub2Res = await owner
      .post(`/api/shop/customers/${cust2Id}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    const sub2Id = sub2Res.body.data.subscription._id;

    // Generate today's sheet first (before Phase 5 exceptions)
    const genRes = await owner
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'MORNING', operationId: 'op-gen-sc-b' });
    expect(genRes.status).toBe(200);
    expect(genRes.body.data.createdStopsCount).toBe(2);

    // Complete cust2's delivery NOW before scheduling any same-day exception (Scenario F)
    const stopsRes = await owner.get(`/api/shop/deliveries?date=${today}`);
    const cust2Stop = stopsRes.body.data.items.find(
      (s: { customerId: string }) => s.customerId === cust2Id
    );
    const compCust2 = await owner
      .post(`/api/shop/deliveries/${cust2Stop._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expectedVersion: cust2Stop.version,
        operationId: 'op-comp-cust2',
      });
    expect(compCust2.status).toBe(200);

    // Now preview & create a same-day SKIP_DELIVERY on cust2 -> preview flags 1 protected completed item, completed item untouched!
    const skipPreview = await owner
      .post('/api/shop/delivery-exceptions/preview')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: cust2Id,
        exceptionType: 'SKIP_DELIVERY',
        startDate: today,
        endDateInclusive: today,
      });
    expect(skipPreview.status).toBe(200);
    expect(skipPreview.body.data.existingProtectedCompletedItemsCount).toBe(1);

    const skipCust2 = await owner
      .post(`/api/shop/customers/${cust2Id}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'SKIP_DELIVERY',
        startDate: today,
        endDateInclusive: today,
        reason: 'Same day skip after delivery',
      });
    expect(skipCust2.status).toBe(201);

    const cust2AfterSkip = await owner.get(`/api/shop/deliveries/${cust2Stop._id}`);
    expect(cust2AfterSkip.body.data.stop.status).toBe('DELIVERED');
    expect(cust2AfterSkip.body.data.stop.items[0].status).toBe('DELIVERED');
    expect(cust2AfterSkip.body.data.stop.items[0].actualAmountPaise).toBe(7000);

    // Set QUANTITY_OVERRIDE (1000 -> 2000) on PENDING cust1 -> reconciles pending delivery item to 2000ml with regularScheduledQuantityBase=1000!
    // First reject invalid increment (700ml)
    const badOv = await owner
      .post(`/api/shop/customers/${cust1Id}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'QUANTITY_OVERRIDE',
        customerSubscriptionId: sub1Id,
        startDate: today,
        endDateInclusive: tomorrow,
        applicableShift: 'MORNING',
        overrideQuantityBase: 700,
        reason: 'Invalid step',
      });
    expect(badOv.status).toBe(400);

    const ovRes = await owner
      .post(`/api/shop/customers/${cust1Id}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'QUANTITY_OVERRIDE',
        customerSubscriptionId: sub1Id,
        startDate: today,
        endDateInclusive: tomorrow,
        applicableShift: 'MORNING',
        overrideQuantityBase: 2000,
        reason: 'Guests at home',
        operationId: 'op-ov-1',
      });
    expect(ovRes.status).toBe(201);

    // Overlapping quantity override on same subscription/shift rejected (409)
    const overlapOv = await owner
      .post(`/api/shop/customers/${cust1Id}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'QUANTITY_OVERRIDE',
        customerSubscriptionId: sub1Id,
        startDate: tomorrow,
        endDateInclusive: tomorrow,
        applicableShift: 'MORNING',
        overrideQuantityBase: 1500,
        reason: 'Duplicate',
      });
    expect(overlapOv.status).toBe(409);

    // Also schedule a Planned Extra requirement on today -> auto-added to cust1 pending stop!
    const extraRes = await owner
      .post(`/api/shop/customers/${cust1Id}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'EXTRA_REQUIREMENT',
        productId,
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'MORNING',
        extraQuantityBase: 500,
        recurrenceMode: 'SINGLE_DATE',
        reason: 'Extra kheer milk',
        operationId: 'op-extra-1',
      });
    expect(extraRes.status).toBe(201);

    // Duplicate planned extra rejected (409)
    const dupExtra = await owner
      .post(`/api/shop/customers/${cust1Id}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'EXTRA_REQUIREMENT',
        productId,
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'MORNING',
        extraQuantityBase: 500,
        recurrenceMode: 'SINGLE_DATE',
        reason: 'Dup',
      });
    expect(dupExtra.status).toBe(409);

    const cust1Stop = stopsRes.body.data.items.find(
      (s: { customerId: string }) => s.customerId === cust1Id
    );
    const stop1Detail = await owner.get(`/api/shop/deliveries/${cust1Stop._id}`);
    expect(stop1Detail.status).toBe(200);
    expect(stop1Detail.body.data.stop.items).toHaveLength(2);
    const recItem = stop1Detail.body.data.stop.items.find(
      (i: { sourceType: string }) => i.sourceType === 'RECURRING_SUBSCRIPTION'
    );
    const extraItem = stop1Detail.body.data.stop.items.find(
      (i: { isPlannedExtra: boolean }) => i.isPlannedExtra
    );
    expect(recItem.scheduledQuantityBase).toBe(2000);
    expect(recItem.regularScheduledQuantityBase).toBe(1000);
    expect(recItem.isQuantityOverride).toBe(true);
    expect(extraItem.scheduledQuantityBase).toBe(500);

    // Operations Calendar & Daily Summary & Detail Audit History
    const calRes = await owner.get(
      `/api/shop/operations/calendar?startDate=${today}&endDate=${tomorrow}`
    );
    expect(calRes.status).toBe(200);
    expect(calRes.body.data.events.length).toBeGreaterThanOrEqual(3);

    const sumRes = await owner.get(`/api/shop/operations/summary?date=${today}`);
    expect(sumRes.status).toBe(200);
    expect(sumRes.body.data.date).toBe(today);

    const exDetail = await owner.get(
      `/api/shop/delivery-exceptions/${ovRes.body.data.exception._id}`
    );
    expect(exDetail.status).toBe(200);
    expect(exDetail.body.data.events.length).toBeGreaterThanOrEqual(1);
    expect(sub2Id).toBeTruthy();
  });

  it('Scenario D: Employee Leave + Temporary Coverage strategies, validations, stop reassignment, privacy & non-financial Employee APIs', async () => {
    await seedShopWithOwner({
      name: 'Gopala',
      mobile: '9800100003',
      email: 'gopala@dairy.in',
    });
    const owner = await loginAgent('9800100003', 'OwnerPass123!');

    const today = getIstBusinessDateString();
    const tomorrow = addDaysToBusinessDate(today, 1);

    // Create 3 employees
    const e1 = await owner
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Raju Yadav',
        mobile: '9822000001',
        preferredShift: 'MORNING',
        initialPassword: 'EmpPassword1!',
      });
    const e2 = await owner
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Suresh Patil',
        mobile: '9822000002',
        preferredShift: 'MORNING',
        initialPassword: 'EmpPassword2!',
      });
    const e3 = await owner
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Mahesh Kale',
        mobile: '9822000003',
        preferredShift: 'MORNING',
        initialPassword: 'EmpPassword3!',
      });
    const emp1Id = e1.body.data.employee._id;
    const emp2Id = e2.body.data.employee._id;
    const emp3Id = e3.body.data.employee._id;

    const routeRes = await owner
      .post('/api/shop/routes')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ routeName: 'Kothrud East', locality: 'Kothrud' });
    const routeId = routeRes.body.data.route._id;

    const prodRes = await owner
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
    const productId = prodRes.body.data.product._id;

    // 2 customers assigned to emp1
    const c1 = await owner
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Cust One',
        mobile: '9833000001',
        addressLine1: '10 Main Rd',
        routeId,
        assignedEmployeeId: emp1Id,
      });
    const c2 = await owner
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Cust Two',
        mobile: '9833000002',
        addressLine1: '11 Main Rd',
        assignedEmployeeId: emp1Id,
      });
    const cust1Id = c1.body.data.customer._id;
    const cust2Id = c2.body.data.customer._id;

    for (const cid of [cust1Id, cust2Id]) {
      await owner
        .post(`/api/shop/customers/${cid}/subscriptions`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          productId,
          quantityBase: 1000,
          frequency: 'DAILY',
          deliveryShift: 'MORNING',
          pricingMode: 'STANDARD_RATE',
          startDate: today,
        });
    }

    // Generate today's deliveries -> both stops belong to emp1
    await owner
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'MORNING', operationId: 'op-gen-leave-1' });

    // Self-replacement rejected (400)
    const selfRes = await owner
      .post(`/api/shop/employees/${emp1Id}/leaves`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        startDate: today,
        endDateInclusive: tomorrow,
        applicableShift: 'MORNING',
        replacementStrategy: 'SINGLE_EMPLOYEE',
        replacementEmployeeId: emp1Id,
        reason: 'Self test',
      });
    expect(selfRes.status).toBe(400);

    // Split coverage: route -> emp2, cust2 -> emp3
    const leaveRes = await owner
      .post(`/api/shop/employees/${emp1Id}/leaves`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        startDate: today,
        endDateInclusive: tomorrow,
        applicableShift: 'MORNING',
        leaveType: 'PLANNED',
        replacementStrategy: 'SPLIT_EMPLOYEES',
        splitAssignments: [
          {
            assignmentScope: 'SPECIFIC_ROUTE',
            routeId,
            replacementEmployeeId: emp2Id,
          },
          {
            assignmentScope: 'SPECIFIC_CUSTOMER',
            customerId: cust2Id,
            replacementEmployeeId: emp3Id,
          },
        ],
        reason: 'Village wedding',
        notes: 'Private HR note: family matter',
        operationId: 'op-leave-1',
      });
    expect(leaveRes.status).toBe(201);

    // Verify permanent customer.assignedEmployeeId stayed emp1!
    const cust1Detail = await owner.get(`/api/shop/customers/${cust1Id}`);
    expect(cust1Detail.body.data.customer.assignedEmployeeId).toBe(emp1Id);

    // Verify today's forecast keeps total shop quantity = 2000 ML
    const forecastRes = await owner.get(`/api/shop/requirements/daily?date=${today}`);
    expect(forecastRes.status).toBe(200);
    expect(forecastRes.body.data.totalsByUnit).toEqual([
      expect.objectContaining({ baseUnit: 'ML', totalQuantityBase: 2000 }),
    ]);

    // Verify today's pending stops were reassigned: cust1 -> emp2, cust2 -> emp3
    const stopsRes = await owner.get(`/api/shop/deliveries?date=${today}`);
    const s1 = stopsRes.body.data.items.find(
      (s: { customerId: string }) => s.customerId === cust1Id
    );
    const s2 = stopsRes.body.data.items.find(
      (s: { customerId: string }) => s.customerId === cust2Id
    );
    expect(s1.assignedEmployeeId).toBe(emp2Id);
    expect(s1.isTemporaryCoverage).toBe(true);
    expect(s2.assignedEmployeeId).toBe(emp3Id);
    expect(s2.isTemporaryCoverage).toBe(true);

    // Circular replacement check: if emp2 now tries to take leave and assign emp1 as replacement -> 409
    const circularRes = await owner
      .post(`/api/shop/employees/${emp2Id}/leaves`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'MORNING',
        replacementStrategy: 'SINGLE_EMPLOYEE',
        replacementEmployeeId: emp1Id,
        reason: 'Circular check',
      });
    expect(circularRes.status).toBe(409);

    // Login as emp2 and verify non-financial & privacy-safe Employee APIs
    const emp2Agent = await loginAgent('9822000002', 'EmpPassword2!');

    // Employee blocked from Shop Owner Phase 5 endpoints
    const empForbidden = await emp2Agent.get('/api/shop/holidays');
    expect(empForbidden.status).toBe(403);

    const empDash = await emp2Agent.get('/api/employee/dashboard');
    expect(empDash.status).toBe(200);
    assertNoPricingKeysAnywhere(empDash.body.data);
    expect(empDash.body.data.temporaryAssignmentsTodayCount).toBe(1);
    expect(JSON.stringify(empDash.body.data)).not.toContain('Village wedding');
    expect(JSON.stringify(empDash.body.data)).not.toContain('Private HR note');

    const empDeliveries = await emp2Agent.get('/api/employee/deliveries');
    expect(empDeliveries.status).toBe(200);
    assertNoPricingKeysAnywhere(empDeliveries.body.data);
    expect(empDeliveries.body.data.items).toHaveLength(1);
    expect(empDeliveries.body.data.items[0].customerId).toBe(cust1Id);
    expect(empDeliveries.body.data.items[0].isTemporaryCoverage).toBe(true);

    const empAssignments = await emp2Agent.get('/api/employee/temporary-assignments');
    expect(empAssignments.status).toBe(200);
    assertNoPricingKeysAnywhere(empAssignments.body.data);
    expect(empAssignments.body.data.items[0].label).toBe('Temporary route coverage');

    // Login as emp1 -> sees own leave, has 0 morning stops today
    const emp1Agent = await loginAgent('9822000001', 'EmpPassword1!');
    const emp1Leaves = await emp1Agent.get('/api/employee/leaves');
    expect(emp1Leaves.status).toBe(200);
    expect(emp1Leaves.body.data.items).toHaveLength(1);
    const emp1Deliveries = await emp1Agent.get('/api/employee/deliveries');
    expect(emp1Deliveries.body.data.items).toHaveLength(0);

    expect(getWeekdayForBusinessDate(today)).toBeTruthy();
  });

  it('Scenario G: Enforces tenant isolation, strict Zod validation, NoSQL injection rejection, and expired subscription read-only mode', async () => {
    const { shopId: shopAId } = await seedShopWithOwner({
      name: 'ShopAlpha',
      mobile: '9800100010',
      email: 'alpha@dairy.in',
    });
    await seedShopWithOwner({
      name: 'ShopBeta',
      mobile: '9800100011',
      email: 'beta@dairy.in',
    });
    await seedShopWithOwner({
      name: 'ShopExpired',
      mobile: '9800100012',
      email: 'expired@dairy.in',
      expired: true,
    });

    const ownerA = await loginAgent('9800100010', 'OwnerPass123!');
    const ownerB = await loginAgent('9800100011', 'OwnerPass123!');
    const ownerExpired = await loginAgent('9800100012', 'OwnerPass123!');

    const today = getIstBusinessDateString();

    // Create holiday in Shop A
    const holA = await ownerA
      .post('/api/shop/holidays')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        holidayName: 'Alpha Holiday',
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'ALL_SHIFTS',
        reason: 'Test',
      });
    expect(holA.status).toBe(201);
    const holAId = holA.body.data.holiday._id;

    // Shop B cannot access, edit, or cancel Shop A holiday
    const crossGet = await ownerB.get(`/api/shop/holidays/${holAId}`);
    expect(crossGet.status).toBe(404);
    const crossCancel = await ownerB
      .post(`/api/shop/holidays/${holAId}/cancel`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Tamper' });
    expect(crossCancel.status).toBe(404);

    // Invalid ObjectId rejected with 400
    const badIdRes = await ownerA.get('/api/shop/delivery-exceptions/not-an-id');
    expect(badIdRes.status).toBe(400);

    // Unexpected field & NoSQL injection rejected by strict Zod schemas
    const injRes = await ownerA
      .post('/api/shop/holidays')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        holidayName: 'Inject',
        startDate: today,
        endDateInclusive: today,
        shopId: String(shopAId),
        $where: '1==1',
      });
    expect(injRes.status).toBe(400);

    // Expired subscription blocked from Phase 5 mutations (403), allowed to read calendar
    const expHol = await ownerExpired
      .post('/api/shop/holidays')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        holidayName: 'Blocked',
        startDate: today,
        endDateInclusive: today,
        reason: 'Expired',
      });
    expect(expHol.status).toBe(403);

    const expRead = await ownerExpired.get('/api/shop/operations/calendar');
    expect(expRead.status).toBe(200);
  });

  it('Phase 5.1: Suppresses Planned Extras consistently across Calendar, Estimate, Forecast, Generation, Reconciliation, and Employee Delivery List', async () => {
    await seedShopWithOwner({
      name: 'ExtraSupDairy',
      mobile: '9800100020',
      email: 'extrasup@dairy.in',
    });
    const owner = await loginAgent('9800100020', 'OwnerPass123!');

    const today = getIstBusinessDateString();
    const tomorrow = addDaysToBusinessDate(today, 1);
    const monthStr = today.slice(0, 7);

    const empRes = await owner
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Vikram Singh',
        mobile: '9822000020',
        preferredShift: 'BOTH',
        initialPassword: 'EmpPassword20!',
      });
    expect(empRes.status).toBe(201);
    const empId = empRes.body.data.employee._id;

    const milkRes = await owner
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'A2 Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 500,
        initialPricePaise: 8000,
      });
    const milkId = milkRes.body.data.product._id;

    const curdRes = await owner
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Fresh Curd',
        category: 'CURD',
        baseUnit: 'GRAM',
        displayUnit: 'KG',
        minimumQuantityBase: 250,
        quantityStepBase: 250,
        initialPricePaise: 10000,
      });
    expect(curdRes.status).toBe(201);
    const curdId = curdRes.body.data.product._id;

    const custRes = await owner
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Kavita Rao',
        mobile: '9833000020',
        addressLine1: '45 Dairy Colony',
        assignedEmployeeId: empId,
      });
    const customerId = custRes.body.data.customer._id;

    // Customer has a Morning A2 Milk Planned Extra (500ml = 4000 paise) and an Evening Fresh Curd Planned Extra (500g = 5000 paise)
    const extraMilkRes = await owner
      .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'EXTRA_REQUIREMENT',
        productId: milkId,
        startDate: today,
        endDateInclusive: tomorrow,
        applicableShift: 'MORNING',
        extraQuantityBase: 500,
        recurrenceMode: 'DATE_RANGE',
        autoReconcileToday: false,
        reason: 'Festival extra milk',
      });
    expect(extraMilkRes.status).toBe(201);

    const extraCurdRes = await owner
      .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'EXTRA_REQUIREMENT',
        productId: curdId,
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'EVENING',
        extraQuantityBase: 500,
        recurrenceMode: 'SINGLE_DATE',
        autoReconcileToday: false,
        reason: 'Evening curd',
      });
    expect(extraCurdRes.status).toBe(201);

    // Apply a MORNING + SPECIFIC_PRODUCT (A2 Milk) SKIP_DELIVERY today -> suppresses morning milk extra, leaves evening curd extra active!
    const prodSkipRes = await owner
      .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'SKIP_DELIVERY',
        scopeType: 'SPECIFIC_PRODUCT',
        productId: milkId,
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'MORNING',
        autoReconcileToday: false,
        reason: 'Milk not needed morning',
      });
    expect(prodSkipRes.status).toBe(201);

    // 1. Monthly Calendar: today has A2 Milk as DELIVERY_SKIPPED (0 paise) & Fresh Curd as SCHEDULED (5000 paise)
    const calRes = await owner.get(
      `/api/shop/customers/${customerId}/subscription-calendar?month=${monthStr}`
    );
    expect(calRes.status).toBe(200);
    const todayCal = calRes.body.data.days.find((d: { date: string }) => d.date === today);
    const milkLine = todayCal.lines.find((l: { productId: string }) => l.productId === milkId);
    const curdLine = todayCal.lines.find((l: { productId: string }) => l.productId === curdId);
    expect(milkLine.eligibilityStatus).toBe('DELIVERY_SKIPPED');
    expect(milkLine.estimatedAmountPaise).toBe(0);
    expect(curdLine.eligibilityStatus).toBe('PLANNED_EXTRA');
    expect(curdLine.estimatedAmountPaise).toBe(5000);

    // 2. Monthly Estimate: today's milk excluded; tomorrow's milk (4000) + today's curd (5000) included
    const estRes = await owner.get(
      `/api/shop/customers/${customerId}/subscription-estimate?month=${monthStr}`
    );
    expect(estRes.status).toBe(200);
    if (tomorrow.slice(0, 7) === monthStr) {
      expect(estRes.body.data.estimatedMonthlyChargesPaise).toBe(9000);
    } else {
      expect(estRes.body.data.estimatedMonthlyChargesPaise).toBe(5000);
    }

    // 3. Daily Milk Forecast: today has 0 ML morning milk, 500 GRAM evening curd
    const forecastRes = await owner.get(`/api/shop/requirements/daily?date=${today}`);
    expect(forecastRes.status).toBe(200);
    expect(forecastRes.body.data.morningTotalsByUnit).toEqual([]);
    expect(forecastRes.body.data.eveningTotalsByUnit).toEqual([
      expect.objectContaining({ baseUnit: 'GRAM', totalQuantityBase: 500 }),
    ]);

    // 4. Generate today: only Evening Curd stop/item generated; Morning Milk suppressed!
    const genRes = await owner
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'ALL', operationId: 'op-p51-gen-1' });
    expect(genRes.status).toBe(200);
    expect(genRes.body.data.createdStopsCount).toBe(1);
    expect(genRes.body.data.createdItemsCount).toBe(1);

    // 5. Employee Delivery List + Skipped Summary shows Evening Curd stop & Morning Milk (Planned Extra) in skippedSummary!
    const empAgent = await loginAgent('9822000020', 'EmpPassword20!');
    const empList = await empAgent.get('/api/employee/deliveries?shift=ALL');
    expect(empList.status).toBe(200);
    expect(empList.body.data.items).toHaveLength(1);
    expect(empList.body.data.items[0].deliveryShift).toBe('EVENING');
    expect(empList.body.data.skippedSummary).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          customerId,
          productName: 'A2 Milk (Planned Extra)',
          deliveryShift: 'MORNING',
          operationalReason: 'Customer Delivery Skip',
        }),
      ])
    );

    // 6. Now schedule Customer Vacation today -> Pending Reconciliation cancels Evening Curd stop cleanly & excludes from forecast!
    const vacRes = await owner
      .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'VACATION',
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'ALL_SHIFTS',
        reason: 'Urgent travel',
      });
    expect(vacRes.status).toBe(201);
    expect(vacRes.body.data.reconciliation.cancelledPendingItemsCount).toBe(1);

    const empListAfterVac = await empAgent.get('/api/employee/deliveries?shift=ALL');
    expect(empListAfterVac.body.data.items).toHaveLength(1);
    expect(empListAfterVac.body.data.items[0].status).toBe('CANCELLED');
    expect(empListAfterVac.body.data.items[0].items[0].status).toBe('CANCELLED');
    expect(empListAfterVac.body.data.skippedSummary).toHaveLength(2);

    const empPendingAfterVac = await empAgent.get(
      '/api/employee/deliveries?shift=ALL&status=PENDING'
    );
    expect(empPendingAfterVac.body.data.items).toHaveLength(0);

    const forecastAfterVac = await owner.get(`/api/shop/requirements/daily?date=${today}`);
    expect(forecastAfterVac.body.data.totalsByUnit).toEqual([]);
  });

  it('Phase 5.1: Enforces cancellation provenance (Holiday+Vacation overlap), manual cancellation non-restoration, permanent assignment restoration & edit overlap guards', async () => {
    await seedShopWithOwner({
      name: 'ProvenanceDairy',
      mobile: '9800100021',
      email: 'prov@dairy.in',
    });
    const owner = await loginAgent('9800100021', 'OwnerPass123!');

    const today = getIstBusinessDateString();
    const tomorrow = addDaysToBusinessDate(today, 1);

    const e1 = await owner
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ fullName: 'Emp One', mobile: '9822000021', initialPassword: 'EmpPassword21!' });
    const e2 = await owner
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ fullName: 'Emp Two', mobile: '9822000022', initialPassword: 'EmpPassword22!' });
    const e3 = await owner
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ fullName: 'Emp Three', mobile: '9822000023', initialPassword: 'EmpPassword23!' });
    const emp1Id = e1.body.data.employee._id;
    const emp2Id = e2.body.data.employee._id;
    const emp3Id = e3.body.data.employee._id;

    const prod = await owner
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
    const productId = prod.body.data.product._id;

    const cust = await owner
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Amit Verma',
        mobile: '9833000021',
        addressLine1: '10 Provenance St',
        assignedEmployeeId: emp1Id,
      });
    const customerId = cust.body.data.customer._id;

    const sub = await owner
      .post(`/api/shop/customers/${customerId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    const subId = sub.body.data.subscription._id;

    // 1. Generate today's sheet
    await owner
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'MORNING', operationId: 'op-prov-gen' });

    // 2. Apply Vacation -> pending item cancelled cleanly
    const vac = await owner
      .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'VACATION',
        startDate: today,
        endDateInclusive: tomorrow,
        applicableShift: 'ALL_SHIFTS',
        reason: 'Trip',
      });
    const vacId = vac.body.data.exception._id;

    // 3. Apply overlapping Shop Holiday -> item stays CANCELLED
    const hol = await owner
      .post('/api/shop/holidays')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        holidayName: 'Grid Shutdown',
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'MORNING',
        reason: 'Power off',
      });
    const holId = hol.body.data.holiday._id;

    // 4. Cancel Vacation -> Item MUST remain CANCELLED because Shop Holiday still suppresses it!
    const cancelVac = await owner
      .post(`/api/shop/delivery-exceptions/${vacId}/cancel`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Back early', restorePendingToday: true });
    expect(cancelVac.status).toBe(200);
    expect(cancelVac.body.data.reconciliation.restoredPendingItemsCount).toBe(0);

    const stopsStillCancelled = await owner.get(`/api/shop/deliveries?date=${today}`);
    expect(stopsStillCancelled.body.data.items[0].items[0].status).toBe('CANCELLED');

    // 5. Now cancel Shop Holiday -> Item restored to PENDING once!
    const cancelHol = await owner
      .post(`/api/shop/holidays/${holId}/cancel`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Power restored' });
    expect(cancelHol.status).toBe(200);
    expect(cancelHol.body.data.reconciliation.restoredPendingItemsCount).toBe(1);

    const stopsRestored = await owner.get(`/api/shop/deliveries?date=${today}`);
    expect(stopsRestored.body.data.items).toHaveLength(1);
    const stop = stopsRestored.body.data.items[0];
    expect(stop.items).toHaveLength(1);
    expect(stop.items[0].status).toBe('PENDING');

    // 6. Quantity override applied then cancelled restores regular scheduled quantity (1000 ML)
    const ov = await owner
      .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'QUANTITY_OVERRIDE',
        customerSubscriptionId: subId,
        startDate: today,
        endDateInclusive: tomorrow,
        applicableShift: 'MORNING',
        overrideQuantityBase: 2000,
        reason: 'Guests',
      });
    const ovId = ov.body.data.exception._id;
    let stopDetail = await owner.get(`/api/shop/deliveries/${stop._id}`);
    expect(stopDetail.body.data.stop.items[0].scheduledQuantityBase).toBe(2000);

    await owner
      .post(`/api/shop/delivery-exceptions/${ovId}/cancel`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Guests left' });
    stopDetail = await owner.get(`/api/shop/deliveries/${stop._id}`);
    expect(stopDetail.body.data.stop.items[0].scheduledQuantityBase).toBe(1000);
    expect(stopDetail.body.data.stop.items[0].isQuantityOverride).toBe(false);

    // 7. Edit overlap checks: two separate non-overlapping overrides/leaves/holidays cannot be edited to overlap
    const ovA = await owner
      .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'QUANTITY_OVERRIDE',
        customerSubscriptionId: subId,
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'MORNING',
        overrideQuantityBase: 1500,
        reason: 'Ov A',
      });
    const ovB = await owner
      .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'QUANTITY_OVERRIDE',
        customerSubscriptionId: subId,
        startDate: tomorrow,
        endDateInclusive: tomorrow,
        applicableShift: 'MORNING',
        overrideQuantityBase: 2500,
        reason: 'Ov B',
      });
    expect(ovA.status).toBe(201);
    expect(ovB.status).toBe(201);

    const ovBOverlapPatch = await owner
      .patch(`/api/shop/delivery-exceptions/${ovB.body.data.exception._id}`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ startDate: today });
    expect(ovBOverlapPatch.status).toBe(409);

    await owner
      .post(`/api/shop/delivery-exceptions/${ovA.body.data.exception._id}/cancel`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Cleanup' });
    await owner
      .post(`/api/shop/delivery-exceptions/${ovB.body.data.exception._id}/cancel`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Cleanup' });

    // 8. Employee leave coverage + permanent employee update mid-leave + cancel leave restores NEW permanent employee (emp3)!
    const leaveRes = await owner
      .post(`/api/shop/employees/${emp1Id}/leaves`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'MORNING',
        replacementStrategy: 'SINGLE_EMPLOYEE',
        replacementEmployeeId: emp2Id,
        reason: 'Day off',
      });
    expect(leaveRes.status).toBe(201);
    stopDetail = await owner.get(`/api/shop/deliveries/${stop._id}`);
    expect(stopDetail.body.data.stop.assignedEmployeeId).toBe(emp2Id);

    // Permanently reassign customer to emp3
    const custReassign = await owner
      .patch(`/api/shop/customers/${customerId}/assignment`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ assignedEmployeeId: emp3Id, reason: 'Permanent route shift' });
    expect(custReassign.status).toBe(200);

    // Cancel emp1's leave -> stop restores current permanent employee (emp3), NOT stale emp1!
    const cancelLeave = await owner
      .post(`/api/shop/employee-leaves/${leaveRes.body.data.leave._id}/cancel`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Returned' });
    expect(cancelLeave.status).toBe(200);
    stopDetail = await owner.get(`/api/shop/deliveries/${stop._id}`);
    expect(stopDetail.body.data.stop.assignedEmployeeId).toBe(emp3Id);
    expect(stopDetail.body.data.stop.isTemporaryCoverage).toBe(false);

    // 9. Manual CUSTOMER_MANUAL/SHOP_MANUAL cancellation is NEVER auto-restored by later Vacation + Cancel Vacation!
    const manualSkip = await owner
      .post(`/api/shop/delivery-items/${stop.items[0]._id}/cancel`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Customer skipped manually' });
    expect(manualSkip.status).toBe(200);

    const vacAfterManual = await owner
      .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'VACATION',
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'ALL_SHIFTS',
        reason: 'Vac after manual',
      });
    await owner
      .post(`/api/shop/delivery-exceptions/${vacAfterManual.body.data.exception._id}/cancel`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ reason: 'Cancel vac', restorePendingToday: true });

    stopDetail = await owner.get(`/api/shop/deliveries/${stop._id}`);
    expect(stopDetail.body.data.stop.items[0].status).toBe('CANCELLED');
    expect(stopDetail.body.data.stop.items[0].cancellationSource).toBe('CUSTOMER_MANUAL');
  });

  it('Phase 5.1: Verifies actual delivery charge integrity (1000->2000->1500 @ 6000 paise = 9000 paise), stale expectedVersion conflicts, partial stop attribution & legacy Phase 4 compatibility', async () => {
    await seedShopWithOwner({
      name: 'BillingPrepDairy',
      mobile: '9800100022',
      email: 'billingprep@dairy.in',
    });
    const owner = await loginAgent('9800100022', 'OwnerPass123!');
    const today = getIstBusinessDateString();

    const emp1 = await owner
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ fullName: 'Emp A', mobile: '9822000024', initialPassword: 'EmpPassword24!' });
    const emp2 = await owner
      .post('/api/shop/employees')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ fullName: 'Emp B', mobile: '9822000025', initialPassword: 'EmpPassword25!' });
    const emp1Id = emp1.body.data.employee._id;
    const emp2Id = emp2.body.data.employee._id;

    const prod = await owner
      .post('/api/shop/products')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        name: 'Standard Milk',
        category: 'MILK',
        baseUnit: 'ML',
        displayUnit: 'LITRE',
        minimumQuantityBase: 500,
        quantityStepBase: 500,
        initialPricePaise: 6000,
      });
    const productId = prod.body.data.product._id;

    const cust = await owner
      .post('/api/shop/customers')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        fullName: 'Charge Integrity Customer',
        mobile: '9833000022',
        addressLine1: '1 Ledger Way',
        assignedEmployeeId: emp1Id,
      });
    const customerId = cust.body.data.customer._id;

    const sub = await owner
      .post(`/api/shop/customers/${customerId}/subscriptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId,
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        pricingMode: 'STANDARD_RATE',
        startDate: today,
      });
    const subId = sub.body.data.subscription._id;

    // Schedule Override 2000 ML + Generate today
    await owner
      .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        exceptionType: 'QUANTITY_OVERRIDE',
        customerSubscriptionId: subId,
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'MORNING',
        overrideQuantityBase: 2000,
        reason: 'Double quantity',
      });
    await owner
      .post('/api/shop/deliveries/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ date: today, shift: 'MORNING', operationId: 'op-charge-gen' });

    // Employee leave coverage replacement emp2
    await owner
      .post(`/api/shop/employees/${emp1Id}/leaves`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        startDate: today,
        endDateInclusive: today,
        applicableShift: 'MORNING',
        replacementStrategy: 'SINGLE_EMPLOYEE',
        replacementEmployeeId: emp2Id,
        reason: 'Coverage test',
      });

    const stopsRes = await owner.get(`/api/shop/deliveries?date=${today}`);
    const stop = stopsRes.body.data.items[0];
    const recurringItem = stop.items[0];
    expect(recurringItem.actualAmountPaise).toBe(0); // PENDING = 0

    // Add ad-hoc extra order item (starts PENDING -> 0 paise)
    const addExtra = await owner
      .post(`/api/shop/deliveries/${stop._id}/items`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        productId,
        quantityBase: 500,
        notes: 'Ad hoc extra',
        operationId: 'op-charge-extra-1',
      });
    expect(addExtra.status).toBe(201);
    const extraOrderItemId = addExtra.body.data.itemId;
    const stopWithExtra = await owner.get(`/api/shop/deliveries/${stop._id}`);
    const extraOrderItem = stopWithExtra.body.data.stop.items.find(
      (i: { _id: string }) => i._id === extraOrderItemId
    );
    expect(extraOrderItem.actualAmountPaise).toBe(0);

    // Partial delivery 1500 ML on override 2000 ML @ 6000 paise/1000 ML -> 9000 paise (exact integer!)
    const partialComplete = await owner
      .post(`/api/shop/delivery-items/${recurringItem._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        deliveredQuantityBase: 1500,
        reason: 'Customer asked for 1.5L today',
        expectedVersion: recurringItem.version,
      });
    expect(partialComplete.status).toBe(200);
    expect(partialComplete.body.data.stopStatus).toBe('PARTIALLY_COMPLETED');

    const afterPartial = await owner.get(`/api/shop/deliveries/${stop._id}`);
    const deliveredRec = afterPartial.body.data.stop.items.find(
      (i: { _id: string }) => i._id === recurringItem._id
    );
    expect(deliveredRec.deliveredQuantityBase).toBe(1500);
    expect(deliveredRec.actualAmountPaise).toBe(9000);
    expect(Number.isInteger(deliveredRec.actualAmountPaise)).toBe(true);

    // Stale expectedVersion rejected with 409 VERSION_CONFLICT
    const staleComplete = await owner
      .post(`/api/shop/delivery-items/${recurringItem._id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ deliveredQuantityBase: 1000, expectedVersion: recurringItem.version });
    expect(staleComplete.status).toBe(409);

    // Reassigning remaining pending item inside partially completed stop preserves completed item's deliveredBy/amount!
    const reassignRes = await owner
      .patch(`/api/shop/deliveries/${stop._id}/reassign`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ assignedEmployeeId: emp1Id, reason: 'Handover pending item' });
    expect(reassignRes.status).toBe(200);

    // Mark extra order NOT_DELIVERED -> 0 paise
    const missedRes = await owner
      .post(`/api/shop/delivery-items/${extraOrderItemId}/not-delivered`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ exceptionCode: 'PRODUCT_UNAVAILABLE', reason: 'Out of stock' });
    expect(missedRes.status).toBe(200);

    const afterMissed = await owner.get(`/api/shop/deliveries/${stop._id}`);
    const missedExtra = afterMissed.body.data.stop.items.find(
      (i: { _id: string }) => i._id === extraOrderItemId
    );
    expect(missedExtra.actualAmountPaise).toBe(0);
    const preservedRec = afterMissed.body.data.stop.items.find(
      (i: { _id: string }) => i._id === recurringItem._id
    );
    expect(preservedRec.actualAmountPaise).toBe(9000);
    expect(preservedRec.deliveredBy).toBeTruthy();

    // Legacy Phase 4 document compatibility (missing all Phase 5 optional fields)
    const storedStop = stores.deliveryStops.find((s) => String(s._id) === String(stop._id))!;
    const legacyShopId = new mongoose.Types.ObjectId(storedStop.shopId as mongoose.Types.ObjectId);
    const legacyCustId = new mongoose.Types.ObjectId(customerId);
    const legacyStopId = new mongoose.Types.ObjectId();
    const yesterday = addDaysToBusinessDate(today, -1);

    stores.deliveryStops.push({
      _id: legacyStopId,
      shopId: legacyShopId,
      customerId: legacyCustId,
      routeId: null,
      assignedEmployeeId: new mongoose.Types.ObjectId(emp1Id),
      deliveryDate: yesterday,
      deliveryShift: 'EVENING',
      status: 'DELIVERED',
      customerNameSnapshot: 'Charge Integrity Customer',
      customerCodeSnapshot: 'CUST-0001',
      customerMobileSnapshot: '9833000022',
      deliveryAddressSnapshot: '1 Ledger Way',
      version: 1,
      // Explicitly NO Phase 5 fields (isTemporaryCoverage / temporaryAssignmentId / originalAssignedEmployeeId)
    });
    stores.deliveryItems.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: legacyShopId,
      deliveryStopId: legacyStopId,
      customerId: legacyCustId,
      customerSubscriptionId: new mongoose.Types.ObjectId(subId),
      productId: new mongoose.Types.ObjectId(productId),
      deliveryDate: yesterday,
      deliveryShift: 'EVENING',
      sourceType: 'RECURRING_SUBSCRIPTION',
      productNameSnapshot: 'Standard Milk',
      productCodeSnapshot: 'PRD-0001',
      baseUnitSnapshot: 'ML',
      displayUnitSnapshot: 'LITRE',
      // Explicitly NO Phase 5 fields (plannedExceptionId, quantityOverrideExceptionId, regularScheduledQuantityBase, cancellationSource, etc.)
      scheduledQuantityBase: 1000,
      deliveredQuantityBase: 1000,
      status: 'DELIVERED',
      pricingModeSnapshot: 'STANDARD_RATE',
      rateStatus: 'RESOLVED',
      pricePaiseSnapshot: 6000,
      pricingQuantityBaseSnapshot: 1000,
      actualAmountPaise: 6000,
      billingLockStatus: 'UNLOCKED',
      occurrenceKey: `LEGACY:${subId}:${yesterday}:EVENING`,
      version: 1,
    });

    const legacyStopList = await owner.get(`/api/shop/deliveries?date=${yesterday}`);
    expect(legacyStopList.status).toBe(200);
    expect(legacyStopList.body.data.items).toHaveLength(1);
    expect(legacyStopList.body.data.items[0].isTemporaryCoverage).toBe(false);
    expect(legacyStopList.body.data.items[0].items[0].isPlannedExtra).toBe(false);
    expect(legacyStopList.body.data.items[0].items[0].isQuantityOverride).toBe(false);
    expect(legacyStopList.body.data.items[0].items[0].cancellationSource).toBeNull();
    expect(legacyStopList.body.data.items[0].items[0].displayUnitSnapshot).toBe('LITRE');

    const legacyCustHist = await owner.get(
      `/api/shop/customers/${customerId}/deliveries?month=${today.slice(0, 7)}`
    );
    expect(legacyCustHist.status).toBe(200);
    if (yesterday.slice(0, 7) === today.slice(0, 7)) {
      expect(legacyCustHist.body.data.summary.totalActualAmountPaise).toBe(15000);
    } else {
      expect(legacyCustHist.body.data.summary.totalActualAmountPaise).toBe(9000);
      const prevHist = await owner.get(
        `/api/shop/customers/${customerId}/deliveries?month=${yesterday.slice(0, 7)}`
      );
      expect(prevHist.status).toBe(200);
      expect(prevHist.body.data.summary.totalActualAmountPaise).toBe(6000);
    }
  });
});
