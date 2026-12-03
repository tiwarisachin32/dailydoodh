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
  billingPeriods: [] as AnyDoc[],
  bulkBillingJobs: [] as AnyDoc[],
  customerAccountBalances: [] as AnyDoc[],
  customerLedgerEntries: [] as AnyDoc[],
  customerPayments: [] as AnyDoc[],
  customerRefunds: [] as AnyDoc[],
  expenses: [] as AnyDoc[],
  expenseCategories: [] as AnyDoc[],
  financialAdjustments: [] as AnyDoc[],
  financialAuditEvents: [] as AnyDoc[],
  financialOperationRequests: [] as AnyDoc[],
  invoices: [] as AnyDoc[],
  invoiceDeliverySources: [] as AnyDoc[],
  invoiceLines: [] as AnyDoc[],
  paymentAllocations: [] as AnyDoc[],
};

const mockRuntime = {
  dbConnected: true,
  pingOk: true,
  txSupported: false,
  dbName: 'dailydoodh_test_mock',
};

function getPathValue(doc: Record<string, unknown>, path: string): unknown {
  if (!path.includes('.')) return doc[path];
  const parts = path.split('.');
  let cur: unknown = doc;
  for (const part of parts) {
    if (cur === null || cur === undefined || typeof cur !== 'object') {
      return undefined;
    }
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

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
    if ('$regex' in obj) {
      const rx = new RegExp(
        String(obj.$regex),
        typeof obj.$options === 'string' ? obj.$options : ''
      );
      if (typeof val !== 'string' || !rx.test(val)) return false;
    }
    if ('$in' in obj && Array.isArray(obj.$in)) {
      if (!obj.$in.map(String).includes(String(val))) return false;
    }
    if ('$nin' in obj && Array.isArray(obj.$nin)) {
      if (obj.$nin.map(String).includes(String(val))) return false;
    }
    if ('$ne' in obj) {
      if (obj.$ne === null) {
        if (val === null || val === undefined) return false;
      } else if (String(val) === String(obj.$ne)) {
        return false;
      }
    }
    if ('$exists' in obj) {
      const exists = val !== undefined;
      if (Boolean(obj.$exists) !== exists) return false;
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
      '$regex' in obj ||
      '$in' in obj ||
      '$nin' in obj ||
      '$ne' in obj ||
      '$exists' in obj ||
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
    if (!matchesCondition(getPathValue(doc, key), cond)) return false;
  }
  return true;
}

function stripMethods<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v !== 'function') out[k] = v;
  }
  return out as T;
}

function wrapDoc(col: AnyDoc[], doc: AnyDoc, omitFields: string[]) {
  const wrapper: AnyDoc & {
    toJSON: () => AnyDoc;
    save: () => Promise<AnyDoc>;
  } = {
    ...stripMethods(doc),
    toJSON() {
      const copy = stripMethods(this);
      for (const f of omitFields) delete copy[f];
      return copy;
    },
    async save() {
      const updated = stripMethods(this);
      updated.updatedAt = new Date();
      Object.assign(doc, updated);
      const idx = col.findIndex((d) => String(d._id) === String(doc._id));
      if (idx >= 0) col[idx] = doc;
      else col.push(doc);
      return wrapper;
    },
  };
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
          const copy: AnyDoc = stripMethods(d);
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
  compositeUniqueKeys: Array<{
    fields: string[];
    partialFilter?: (doc: AnyDoc) => boolean;
  }> = []
) {
  function insertItem(col: AnyDoc[], item: Record<string, unknown>) {
    const now = new Date();
    const doc: AnyDoc = {
      _id: new mongoose.Types.ObjectId(),
      createdAt: now,
      updatedAt: now,
      ...structuredClone(defaults),
      ...item,
    };
    for (const spec of compositeUniqueKeys) {
      if (spec.partialFilter && !spec.partialFilter(doc)) continue;
      const allPresent = spec.fields.every(
        (k) => doc[k] !== undefined && doc[k] !== null
      );
      if (allPresent) {
        const exists = col.some(
          (existing) =>
            (!spec.partialFilter || spec.partialFilter(existing)) &&
            spec.fields.every((k) => String(existing[k]) === String(doc[k]))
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
    col.push(doc);
    return wrapDoc(col, doc, omitFields);
  }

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
      const created = items.map((item) => insertItem(col, item));
      return Array.isArray(input) ? created : created[0];
    },
    async insertMany(items: Record<string, unknown>[]) {
      const col = getCollection();
      return items.map((item) => insertItem(col, item));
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
    async distinct(field: string, filter: Record<string, unknown> = {}) {
      const col = getCollection();
      const matched = col.filter((d) => matchesFilter(d, filter));
      const seen = new Set<string>();
      const out: unknown[] = [];
      for (const doc of matched) {
        const val = getPathValue(doc, field);
        if (val === undefined || val === null) continue;
        const key = String(val);
        if (!seen.has(key)) {
          seen.add(key);
          out.push(val);
        }
      }
      return out;
    },
  };
}

vi.mock('../src/config/database.ts', () => ({
  isDatabaseConnected: () => mockRuntime.dbConnected,
  pingDatabase: async () => mockRuntime.pingOk,
  supportsMongoTransactions: async () => mockRuntime.txSupported,
  getConnectedDatabaseName: () => mockRuntime.dbName,
  getDatabaseStatus: () => ({
    state: mockRuntime.dbConnected ? 'connected' : 'disconnected',
    configured: true,
    dbName: mockRuntime.dbName,
    lastError: null,
  }),
  connectDatabase: async () => mockRuntime.dbConnected,
  disconnectDatabase: async () => {},
}));

vi.mock('../src/models/User.ts', () => ({
  UserModel: buildModelMock(
    () => stores.users,
    { status: 'ACTIVE', mustChangePassword: false, tokenVersion: 0, lastLoginAt: null },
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
    invoicePrefix: 'INV',
    paymentReceiptPrefix: 'RCPT',
    expensePrefix: 'EXP',
    defaultInvoiceDueDays: 7,
    defaultPaymentAllocationStrategy: 'OLDEST_DUE_FIRST',
    allowEmployeePaymentCollection: false,
    showPreviousBalanceOnInvoice: true,
    showPaymentInstructionsOnInvoice: true,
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
    openingBalanceAsOfDate: null,
    subscriptionVersion: 0,
    exceptionLockVersion: 0,
  }),
}));
vi.mock('../src/models/CustomerStatusHistory.ts', () => ({
  CustomerStatusHistoryModel: buildModelMock(() => stores.customerStatusHistory, { safeMetadata: {} }),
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
  CustomerSubscriptionRevisionModel: buildModelMock(() => stores.customerSubscriptionRevisions, {
    lifecycleStatus: 'ACTIVE',
    selectedWeekdays: [],
    pricingMode: 'STANDARD_RATE',
  }),
}));
vi.mock('../src/models/DeliveryStop.ts', () => ({
  DeliveryStopModel: buildModelMock(
    () => stores.deliveryStops,
    { status: 'PENDING', version: 1, deliverySequence: null },
    [],
    [{ fields: ['shopId', 'customerId', 'deliveryDate', 'deliveryShift'] }]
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
      lockedBy: null,
    },
    [],
    [{ fields: ['shopId', 'occurrenceKey'] }]
  ),
}));
vi.mock('../src/models/DeliveryEvent.ts', () => ({
  DeliveryEventModel: buildModelMock(() => stores.deliveryEvents, {}),
}));
vi.mock('../src/models/DeliveryOperationRequest.ts', () => ({
  DeliveryOperationRequestModel: buildModelMock(() => stores.deliveryOperationRequests, {
    status: 'COMPLETED',
    responseStatusCode: 200,
  }),
}));
vi.mock('../src/models/CustomerDeliveryException.ts', () => ({
  CustomerDeliveryExceptionModel: buildModelMock(() => stores.customerDeliveryExceptions, {
    status: 'SCHEDULED',
    version: 1,
    selectedWeekdays: [],
  }),
}));
vi.mock('../src/models/EmployeeLeave.ts', () => ({
  EmployeeLeaveModel: buildModelMock(() => stores.employeeLeaves, {
    status: 'SCHEDULED',
    version: 1,
  }),
}));
vi.mock('../src/models/TemporaryDeliveryAssignment.ts', () => ({
  TemporaryDeliveryAssignmentModel: buildModelMock(() => stores.temporaryDeliveryAssignments, {
    status: 'ACTIVE',
    version: 1,
  }),
}));
vi.mock('../src/models/ShopHoliday.ts', () => ({
  ShopHolidayModel: buildModelMock(() => stores.shopHolidays, {
    status: 'SCHEDULED',
    version: 1,
  }),
}));
vi.mock('../src/models/OperationalExceptionEvent.ts', () => ({
  OperationalExceptionEventModel: buildModelMock(() => stores.operationalExceptionEvents, {}),
}));
vi.mock('../src/models/BillingPeriod.ts', () => ({
  BillingPeriodModel: buildModelMock(
    () => stores.billingPeriods,
    { status: 'OPEN', version: 1, totalGeneratedInvoices: 0, totalPostedInvoices: 0 },
    [],
    [{ fields: ['shopId', 'billingMonth'] }]
  ),
}));
vi.mock('../src/models/BulkBillingJob.ts', () => ({
  BulkBillingJobModel: buildModelMock(() => stores.bulkBillingJobs, { status: 'PENDING', items: [] }),
}));
vi.mock('../src/models/CustomerAccountBalance.ts', () => ({
  CustomerAccountBalanceModel: buildModelMock(
    () => stores.customerAccountBalances,
    { financeLockVersion: 1, netBalancePaise: 0 },
    [],
    [{ fields: ['shopId', 'customerId'] }]
  ),
}));
vi.mock('../src/models/CustomerLedgerEntry.ts', () => ({
  CustomerLedgerEntryModel: buildModelMock(() => stores.customerLedgerEntries, {}),
}));
vi.mock('../src/models/CustomerPayment.ts', () => ({
  CustomerPaymentModel: buildModelMock(
    () => stores.customerPayments,
    { paymentStatus: 'POSTED', version: 1, currency: 'INR' },
    [],
    [{ fields: ['shopId', 'paymentNumber'] }]
  ),
}));
vi.mock('../src/models/CustomerRefund.ts', () => ({
  CustomerRefundModel: buildModelMock(() => stores.customerRefunds, { status: 'POSTED', currency: 'INR' }),
}));
vi.mock('../src/models/Expense.ts', () => ({
  ExpenseModel: buildModelMock(() => stores.expenses, { expenseStatus: 'POSTED', version: 1, currency: 'INR' }),
}));
vi.mock('../src/models/ExpenseCategory.ts', () => ({
  ExpenseCategoryModel: buildModelMock(() => stores.expenseCategories, { status: 'ACTIVE', isDefault: false }),
}));
vi.mock('../src/models/FinancialAdjustment.ts', () => ({
  FinancialAdjustmentModel: buildModelMock(() => stores.financialAdjustments, {
    status: 'POSTED',
    version: 1,
    currency: 'INR',
    isRefundableCredit: false,
  }),
}));
vi.mock('../src/models/FinancialAuditEvent.ts', () => ({
  FinancialAuditEventModel: buildModelMock(() => stores.financialAuditEvents, {}),
}));
vi.mock('../src/models/FinancialOperationRequest.ts', () => ({
  FinancialOperationRequestModel: buildModelMock(
    () => stores.financialOperationRequests,
    { status: 'COMPLETED', responseStatusCode: 200 },
    [],
    [{ fields: ['shopId', 'actorUserId', 'operationType', 'idempotencyKey'] }]
  ),
}));
vi.mock('../src/models/Invoice.ts', () => ({
  InvoiceModel: buildModelMock(
    () => stores.invoices,
    {
      invoiceStatus: 'POSTED',
      invoiceType: 'REGULAR_MONTHLY',
      additionalChargePaise: 0,
      discountPaise: 0,
      advanceAppliedPaiseAtIssue: 0,
      version: 1,
      currency: 'INR',
    },
    [],
    [
      {
        fields: ['shopId', 'customerId', 'billingMonth'],
        partialFilter: (d) =>
          d.invoiceType === 'REGULAR_MONTHLY' && d.invoiceStatus === 'POSTED',
      },
    ]
  ),
}));
vi.mock('../src/models/InvoiceDeliverySource.ts', () => ({
  InvoiceDeliverySourceModel: buildModelMock(
    () => stores.invoiceDeliverySources,
    { sourceStatus: 'ACTIVE' },
    [],
    [
      {
        fields: ['shopId', 'deliveryItemId'],
        partialFilter: (d) => d.sourceStatus === 'ACTIVE',
      },
    ]
  ),
}));
vi.mock('../src/models/InvoiceLine.ts', () => ({
  InvoiceLineModel: buildModelMock(() => stores.invoiceLines, {}),
}));
vi.mock('../src/models/PaymentAllocation.ts', () => ({
  PaymentAllocationModel: buildModelMock(() => stores.paymentAllocations, {
    allocationStatus: 'ACTIVE',
  }),
}));

import { createApiApp } from '../src/app.ts';
import {
  resetManagedBootstrapStatusForTesting,
  setRuntimeStartupPhase,
} from '../src/services/bootstrapService.ts';
import { env } from '../src/config/env.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import {
  addDaysToBusinessDate,
  getIstBusinessDateString,
  getMonthCalendarRange,
} from '../src/utils/dateTime.ts';
import { escapeCsvCell } from '../src/utils/sanitize.ts';
import { hashPassword } from '../src/utils/password.ts';
import { runFinancialTransaction } from '../src/services/financialCoreService.ts';

const app = createApiApp();

function shiftMonth(ym: string, deltaMonths: number): string {
  const [yStr, mStr] = ym.split('-');
  const total = Number(yStr) * 12 + (Number(mStr) - 1) + deltaMonths;
  const year = Math.floor(total / 12);
  const month = (((total % 12) + 12) % 12) + 1;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

async function seedPhase61Fixture() {
  await ensureDefaultPlansAndSettings();
  const plan = stores.plans.find((p) => p.planCode === 'STANDARD') ?? stores.plans[0];
  const shopId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const empUserId = new mongoose.Types.ObjectId();
  const empProfileId = new mongoose.Types.ObjectId();
  const routeId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();
  const custMainId = new mongoose.Types.ObjectId();
  const custUnassignedId = new mongoose.Types.ObjectId();

  const todayIst = getIstBusinessDateString();
  const prevMonth = shiftMonth(todayIst.slice(0, 7), -1);
  const twoMonthsAgo = shiftMonth(todayIst.slice(0, 7), -2);

  stores.shops.push({
    _id: shopId,
    shopCode: 'DD-P61',
    shopName: 'Kaveri Dairy Integrity',
    ownerName: 'Ramesh Owner',
    mobile: '9833001122',
    email: 'owner@kaveri.in',
    address: '10 Integrity Plaza',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411004',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    billingCycle: 'CALENDAR_MONTH',
    status: 'ACTIVE',
    morningDeliveryEnabled: true,
    eveningDeliveryEnabled: false,
    upiId: 'kaveri@upi',
    upiDisplayName: 'Kaveri Dairy',
    invoicePrefix: 'INV',
    paymentReceiptPrefix: 'RCPT',
    expensePrefix: 'EXP',
    defaultInvoiceDueDays: 7,
    defaultPaymentAllocationStrategy: 'OLDEST_DUE_FIRST',
    allowEmployeePaymentCollection: true,
    showPreviousBalanceOnInvoice: true,
    showPaymentInstructionsOnInvoice: true,
  });

  stores.users.push(
    {
      _id: ownerId,
      name: 'Ramesh Owner',
      email: 'owner@kaveri.in',
      mobile: '9833001122',
      passwordHash: await hashPassword('OwnerPass123!'),
      role: 'SHOP_OWNER',
      shopId,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    },
    {
      _id: empUserId,
      name: 'Suresh Rider',
      email: 'suresh@kaveri.in',
      mobile: '9833001133',
      passwordHash: await hashPassword('RiderPass123!'),
      role: 'DELIVERY_EMPLOYEE',
      shopId,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    }
  );

  const now = Date.now();
  stores.subscriptions.push({
    _id: new mongoose.Types.ObjectId(),
    shopId,
    planId: plan._id,
    status: 'ACTIVE',
    currentPeriodStart: new Date(now - 10 * 86400_000),
    currentPeriodEnd: new Date(now + 30 * 86400_000),
    trialStartedAt: new Date(now - 60 * 86400_000),
    trialEndsAt: new Date(now + 60 * 86400_000),
  });

  stores.employees.push({
    _id: empProfileId,
    shopId,
    userId: empUserId,
    employeeCode: 'EMP001',
    fullName: 'Suresh Rider',
    mobile: '9833001133',
    status: 'ACTIVE',
    assignedRouteIds: [routeId],
    leaveLockVersion: 0,
    permissions: {
      canViewAssignedCustomers: true,
      canMarkDelivery: true,
      canUpdateDeliveredQuantity: false,
      canRecordCustomerCancellation: false,
      canCollectPayment: true,
      canViewAssignedCustomerBalance: true,
      canAddExtraDeliveryItems: false,
      canUndoOwnDelivery: false,
      canBulkMarkDelivery: false,
    },
  });

  stores.routes.push({
    _id: routeId,
    shopId,
    routeCode: 'RTE-0001',
    routeName: 'Kothrud Route',
    status: 'ACTIVE',
  });

  stores.products.push({
    _id: productId,
    shopId,
    productCode: 'PRD-0001',
    name: 'A2 Gir Cow Milk',
    category: 'MILK',
    unitType: 'VOLUME_ML',
    baseUnit: 'ML',
    displayUnit: 'L',
    pricingQuantityBase: 1000,
    status: 'ACTIVE',
    version: 1,
  });

  stores.customers.push(
    {
      _id: custMainId,
      shopId,
      customerCode: 'CUST-0001',
      fullName: 'Anita Sharma',
      mobile: '9844001101',
      addressLine1: '42 Karve Road',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411004',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      routeId,
      assignedEmployeeId: empProfileId,
      openingBalancePaise: 50000,
      openingBalanceType: 'DUE',
      openingBalanceConsumed: false,
      openingBalanceAsOfDate: `${prevMonth}-10`,
    },
    {
      _id: custUnassignedId,
      shopId,
      customerCode: 'CUST-0002',
      fullName: 'Unassigned Buyer',
      mobile: '9844001102',
      addressLine1: '99 Pashan Rd',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411021',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      routeId: null,
      assignedEmployeeId: null,
      openingBalancePaise: 0,
      openingBalanceType: 'NONE',
      openingBalanceConsumed: false,
      openingBalanceAsOfDate: `${prevMonth}-01`,
    }
  );

  stores.customerStatusHistory.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId,
      customerId: custMainId,
      newStatus: 'ACTIVE',
      previousStatus: null,
      effectiveDate: `${twoMonthsAgo}-01`,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId,
      customerId: custUnassignedId,
      newStatus: 'ACTIVE',
      previousStatus: null,
      effectiveDate: `${twoMonthsAgo}-01`,
    }
  );

  const ownerAgent = request.agent(app);
  await ownerAgent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'owner@kaveri.in', password: 'OwnerPass123!' })
    .expect(200);

  const empAgent = request.agent(app);
  await empAgent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'suresh@kaveri.in', password: 'RiderPass123!' })
    .expect(200);

  return {
    shopId,
    ownerId,
    empProfileId: String(empProfileId),
    productId,
    custMainId: String(custMainId),
    custUnassignedId: String(custUnassignedId),
    todayIst,
    prevMonth,
    twoMonthsAgo,
    ownerAgent,
    empAgent,
  };
}

function addDeliveredItem(params: {
  shopId: mongoose.Types.ObjectId;
  customerId: string | mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  deliveryDate: string;
  pricePaiseSnapshot: number;
  qtyBase?: number;
  actualAmountPaise?: number;
  occurrenceKey?: string;
  sourceType?: 'RECURRING_SUBSCRIPTION' | 'EXTRA_REQUIREMENT' | 'EXTRA_ORDER';
}) {
  const stopId = new mongoose.Types.ObjectId();
  const itemId = new mongoose.Types.ObjectId();
  const custObjId =
    typeof params.customerId === 'string'
      ? new mongoose.Types.ObjectId(params.customerId)
      : params.customerId;
  const qtyBase = params.qtyBase ?? 1000;
  const actualAmountPaise =
    params.actualAmountPaise ?? Math.round((qtyBase / 1000) * params.pricePaiseSnapshot);

  stores.deliveryStops.push({
    _id: stopId,
    shopId: params.shopId,
    customerId: custObjId,
    deliveryDate: params.deliveryDate,
    deliveryShift: 'MORNING',
    status: 'COMPLETED',
    version: 1,
  });
  stores.deliveryItems.push({
    _id: itemId,
    shopId: params.shopId,
    deliveryStopId: stopId,
    customerId: custObjId,
    productId: params.productId,
    deliveryDate: params.deliveryDate,
    deliveryShift: 'MORNING',
    occurrenceKey: params.occurrenceKey ?? `occ-${String(itemId)}`,
    sourceType: params.sourceType ?? 'RECURRING_SUBSCRIPTION',
    productNameSnapshot: 'A2 Gir Cow Milk',
    baseUnitSnapshot: 'ML',
    displayUnitSnapshot: 'L',
    pricingQuantityBaseSnapshot: 1000,
    pricingModeSnapshot: 'STANDARD_RATE',
    pricePaiseSnapshot: params.pricePaiseSnapshot,
    rateStatus: 'RESOLVED',
    plannedQuantityBase: qtyBase,
    deliveredQuantityBase: qtyBase,
    actualAmountPaise,
    status: 'DELIVERED',
    billingLockStatus: 'UNLOCKED',
    lockedInvoiceId: null,
    version: 1,
  });
  return { stopId, itemId };
}

describe('Phase 6.1: Financial Integrity, Application Readiness & Transaction Safety Verification', () => {
  beforeEach(() => {
    for (const key of Object.keys(stores) as Array<keyof typeof stores>) {
      stores[key].length = 0;
    }
    mockRuntime.dbConnected = true;
    mockRuntime.pingOk = true;
    mockRuntime.txSupported = false;
    mockRuntime.dbName = 'dailydoodh_test_mock';
    resetManagedBootstrapStatusForTesting();
    vi.restoreAllMocks();
  });

  // 1. Application readiness
  it('1. checks application readiness transitions (/api/health ready:true vs ready:false on degraded/in-progress)', async () => {
    setRuntimeStartupPhase('READY');
    const readyRes = await request(app).get('/api/health').expect(200);
    expect(readyRes.body.data.ready).toBe(true);
    expect(readyRes.body.data.status).toBe('ok');
    expect(readyRes.body.data.foundation.startupPhase).toBe('READY');

    // In-progress foundation check blocks readiness
    setRuntimeStartupPhase('VERIFYING_FOUNDATION');
    const inProgRes = await request(app).get('/api/health').expect(200);
    expect(inProgRes.body.data.ready).toBe(false);
    expect(inProgRes.body.data.status).toBe('degraded');

    // DB disconnected reports ready:false
    setRuntimeStartupPhase('READY');
    mockRuntime.dbConnected = false;
    mockRuntime.pingOk = false;
    const downRes = await request(app).get('/api/health').expect(200);
    expect(downRes.body.data.ready).toBe(false);
    expect(downRes.body.data.database.ready).toBe(false);
  });

  // 2 & 3. Calendar month completeness & Missing delivery occurrence detection
  it('2-3. detects missing delivery occurrences across the full calendar month and blocks posting until reconciled', async () => {
    const { shopId, productId, custMainId, prevMonth, ownerAgent } =
      await seedPhase61Fixture();

    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'op-init-comp' })
      .expect(200);

    // Seed an active daily subscription starting prevMonth-10
    const subId = new mongoose.Types.ObjectId();
    stores.customerSubscriptions.push({
      _id: subId,
      shopId,
      customerId: new mongoose.Types.ObjectId(custMainId),
      productId,
      subscriptionCode: 'SUB-0001',
      status: 'ACTIVE',
      version: 1,
    });
    stores.customerSubscriptionRevisions.push({
      _id: new mongoose.Types.ObjectId(),
      shopId,
      customerId: new mongoose.Types.ObjectId(custMainId),
      subscriptionId: subId,
      productId,
      revisionNumber: 1,
      quantityBase: 1000,
      frequency: 'DAILY',
      selectedWeekdays: [],
      deliveryShift: 'MORNING',
      pricingMode: 'STANDARD_RATE',
      effectiveFromDate: `${prevMonth}-10`,
      effectiveToDateExclusive: null,
      recurrenceAnchorDate: `${prevMonth}-10`,
      lifecycleStatus: 'ACTIVE',
    });

    // Generate items for every day from prevMonth-10..end EXCEPT prevMonth-12
    const range = getMonthCalendarRange(prevMonth);
    for (const d of range.dates) {
      if (d < `${prevMonth}-10` || d === `${prevMonth}-12`) continue;
      addDeliveredItem({
        shopId,
        customerId: custMainId,
        productId,
        deliveryDate: d,
        pricePaiseSnapshot: 7000,
        occurrenceKey: `REC:${String(subId)}:${d}:MORNING`,
      });
    }

    const compRes = await ownerAgent
      .get(`/api/shop/billing-periods/${prevMonth}/completeness?customerId=${custMainId}`)
      .expect(200);
    expect(compRes.body.data.isComplete).toBe(false);
    expect(compRes.body.data.missingOccurrencesCount).toBe(1);
    expect(compRes.body.data.missingOccurrences[0].deliveryDate).toBe(`${prevMonth}-12`);

    // Monthly invoice generation must fail cleanly with MISSING_EXPECTED_DELIVERIES
    const blockedInv = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'op-inv-missing-block',
      })
      .expect(409);
    expect(blockedInv.body.error.code).toBe('MISSING_EXPECTED_DELIVERIES');

    // Fill the missing occurrence -> completeness becomes true and generation succeeds
    addDeliveredItem({
      shopId,
      customerId: custMainId,
      productId,
      deliveryDate: `${prevMonth}-12`,
      pricePaiseSnapshot: 7000,
      occurrenceKey: `REC:${String(subId)}:${prevMonth}-12:MORNING`,
    });

    const compOk = await ownerAgent
      .get(`/api/shop/billing-periods/${prevMonth}/completeness?customerId=${custMainId}`)
      .expect(200);
    expect(compOk.body.data.isComplete).toBe(true);
    expect(compOk.body.data.missingOccurrencesCount).toBe(0);
  });

  // 4. Historical rate calculation
  it('4. calculates invoice line totals using historical delivery item snapshots rather than mutated product prices', async () => {
    const { shopId, productId, custMainId, prevMonth, ownerAgent } =
      await seedPhase61Fixture();

    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'op-init-rate' })
      .expect(200);

    // Rate was ₹60/L on day 10 and increased to ₹75/L on day 15
    addDeliveredItem({
      shopId,
      customerId: custMainId,
      productId,
      deliveryDate: `${prevMonth}-10`,
      pricePaiseSnapshot: 6000,
    });
    addDeliveredItem({
      shopId,
      customerId: custMainId,
      productId,
      deliveryDate: `${prevMonth}-15`,
      pricePaiseSnapshot: 7500,
    });

    // Mutate current product price after the month ended (₹99/L) — must NOT affect historical invoice!
    stores.productPrices.push({
      _id: new mongoose.Types.ObjectId(),
      shopId,
      productId,
      pricePaise: 9900,
      pricingQuantityBase: 1000,
      effectiveFromDate: getIstBusinessDateString(),
      status: 'ACTIVE',
    });

    const invRes = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'op-inv-hist-rate',
      })
      .expect(201);

    expect(invRes.body.data.invoice.deliverySubtotalPaise).toBe(13500);
    const invDetail = await ownerAgent
      .get(`/api/shop/invoices/${invRes.body.data.invoice._id}`)
      .expect(200);
    expect(invDetail.body.data.lines).toHaveLength(2);
    expect(
      invDetail.body.data.lines.map((l: { lineAmountPaise: number }) => l.lineAmountPaise).sort((a: number, b: number) => a - b)
    ).toEqual([6000, 7500]);
  });

  // 5 & 6. Duplicate invoices & Duplicate source billing
  it('5-6. blocks duplicate monthly invoices (409) and prevents double-billing the same delivery item', async () => {
    const { shopId, productId, custMainId, prevMonth, ownerAgent } =
      await seedPhase61Fixture();

    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'op-init-dup' })
      .expect(200);

    const { itemId } = addDeliveredItem({
      shopId,
      customerId: custMainId,
      productId,
      deliveryDate: `${prevMonth}-11`,
      pricePaiseSnapshot: 6500,
    });

    await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'op-dup-1',
      })
      .expect(201);

    // Distinct operationId for same customer & month MUST reject DUPLICATE_MONTHLY_INVOICE
    const dupInv = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'op-dup-2',
      })
      .expect(409);
    expect(dupInv.body.error.code).toBe('DUPLICATE_MONTHLY_INVOICE');

    // Attempt supplemental invoice with NO remaining unlocked delivery items -> 409 NO_BILLABLE_DELIVERIES
    const noSupp = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        billingMonth: prevMonth,
        invoiceType: 'SUPPLEMENTAL',
        operationId: 'op-supp-empty',
      })
      .expect(409);
    expect(noSupp.body.error.code).toBe('NO_BILLABLE_DELIVERIES');

    // Verify item is locked and strictly referenced once
    const lockedItem = stores.deliveryItems.find((i) => String(i._id) === String(itemId));
    expect(lockedItem?.billingLockStatus).toBe('LOCKED');
    expect(
      stores.invoiceDeliverySources.filter((s) => String(s.deliveryItemId) === String(itemId))
    ).toHaveLength(1);
  });

  // 7, 8 & 9. Opening balance initialization, cutover safeguard, & previous dues not duplicated
  it('7-9. enforces explicit opening balance initialization, excludes pre-cutover deliveries unless confirmed with reason, and never duplicates opening dues on invoices', async () => {
    const { shopId, productId, custMainId, prevMonth, ownerAgent } =
      await seedPhase61Fixture();

    // Pre-cutover item (before prevMonth-10) + post-cutover item (on prevMonth-12)
    addDeliveredItem({
      shopId,
      customerId: custMainId,
      productId,
      deliveryDate: `${prevMonth}-05`,
      pricePaiseSnapshot: 4000,
    });
    addDeliveredItem({
      shopId,
      customerId: custMainId,
      productId,
      deliveryDate: `${prevMonth}-12`,
      pricePaiseSnapshot: 8000,
    });

    // Unconfirmed opening balance initialization must fail
    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: false, operationId: 'op-unconfirmed-init' })
      .expect(400);

    // Initialize opening balances explicitly
    const initRes = await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'op-confirmed-init' })
      .expect(200);
    expect(initRes.body.data.initializedCount).toBe(1);

    // Preview excludes pre-cutover delivery by default and surfaces it cleanly
    const previewDefault = await ownerAgent
      .post('/api/shop/invoices/preview')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
      })
      .expect(200);
    expect(previewDefault.body.data.deliverySubtotalPaise).toBe(8000);
    expect(previewDefault.body.data.preCutoverExcludedAmountPaise).toBe(4000);
    expect(previewDefault.body.data.preCutoverDates).toEqual([`${prevMonth}-05`]);

    // Attempting includePreCutoverDeliveries without confirmPreCutoverInclusion MUST fail (400)
    const noConfirmPre = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        includePreCutoverDeliveries: true,
        operationId: 'op-pre-noconfirm',
      })
      .expect(400);
    expect(noConfirmPre.body.error.code).toBe('PRE_CUTOVER_CONFIRMATION_REQUIRED');

    // Generate default invoice (excludes pre-cutover item):
    // Invoice total = ₹80 (8000 paise) ONLY — does NOT bake ₹500 opening due into invoiceTotalPaise!
    // Account netBalancePaise = ₹500 + ₹80 = ₹580 (58000 paise) without duplication.
    const invRes = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'op-inv-cutover-clean',
      })
      .expect(201);
    expect(invRes.body.data.invoice.invoiceTotalPaise).toBe(8000);
    expect(invRes.body.data.customerNetBalancePaise).toBe(58000);

    // Explicitly confirming pre-cutover supplemental invoice with reason succeeds
    const suppPre = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        billingMonth: prevMonth,
        invoiceType: 'SUPPLEMENTAL',
        includePreCutoverDeliveries: true,
        confirmPreCutoverInclusion: true,
        preCutoverReason: 'Verified old dues exclude day 5 delivery',
        operationId: 'op-pre-confirmed',
      })
      .expect(201);
    expect(suppPre.body.data.invoice.invoiceTotalPaise).toBe(4000);
    expect(suppPre.body.data.customerNetBalancePaise).toBe(62000);
  });

  // 10, 11, 12 & 13. Partial payments, advance allocation, multi-source refunds & non-refundable credit protection
  it('10-13. handles partial payments, advance application, multi-source FIFO refunds, and rejects refunding promotional/non-refundable credits', async () => {
    const { shopId, productId, custUnassignedId, prevMonth, ownerAgent } =
      await seedPhase61Fixture();

    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'op-init-pay' })
      .expect(200);

    addDeliveredItem({
      shopId,
      customerId: custUnassignedId,
      productId,
      deliveryDate: `${prevMonth}-14`,
      pricePaiseSnapshot: 10000, // ₹100
    });

    const invRes = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'op-inv-partial',
      })
      .expect(201);
    const invId = invRes.body.data.invoice._id;

    // 10. Partial payment ₹40 -> PARTIALLY_PAID with ₹60 due
    await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        amountPaise: 4000,
        paymentMethod: 'CASH',
        operationId: 'op-pay-partial-1',
      })
      .expect(201);

    const invDetailPartial = await ownerAgent
      .get(`/api/shop/invoices/${invId}`)
      .expect(200);
    expect(invDetailPartial.body.data.invoice.paymentStatus).toBe('PARTIALLY_PAID');
    expect(invDetailPartial.body.data.invoice.remainingAmountPaise).toBe(6000);

    // 11 & 12. Payment A ₹90 (₹60 settles invoice, ₹30 advance) + Payment B ₹40 (₹40 advance) => ₹70 refundable advance across 2 sources
    await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        amountPaise: 9000,
        paymentMethod: 'UPI',
        referenceNumber: 'UTR-A',
        operationId: 'op-pay-a',
      })
      .expect(201);

    await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        amountPaise: 4000,
        paymentMethod: 'UPI',
        referenceNumber: 'UTR-B',
        operationId: 'op-pay-b',
      })
      .expect(201);

    // Multi-source refund of ₹55 spans ₹30 from Payment A + ₹25 from Payment B!
    const multiRefund = await ownerAgent
      .post('/api/shop/customer-refunds')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        amountPaise: 5500,
        refundMethod: 'UPI',
        reason: 'Multi-source advance settlement',
        operationId: 'op-multi-refund',
      })
      .expect(201);
    expect(multiRefund.body.data.refund.sourceAllocations).toHaveLength(2);
    expect(multiRefund.body.data.customerNetBalancePaise).toBe(-1500); // ₹15 left

    // 13. Issue a PROMOTIONAL_CREDIT adjustment of ₹50 (non-refundable by default)
    const promoRes = await ownerAgent
      .post('/api/shop/financial-adjustments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        adjustmentKind: 'PROMOTIONAL_CREDIT',
        direction: 'CREDIT',
        amountPaise: 5000,
        reason: 'Festival goodwill credit',
        operationId: 'op-promo-credit',
      })
      .expect(201);
    const promoId = promoRes.body.data.adjustment._id;

    // Customer account separates refundable (₹15) vs non-refundable (₹50)
    const acctRes = await ownerAgent
      .get(`/api/shop/customers/${custUnassignedId}/account`)
      .expect(200);
    expect(acctRes.body.data.account.refundableAdvancePaise).toBe(1500);
    expect(acctRes.body.data.account.nonRefundableCreditPaise).toBe(5000);

    // Attempting to refund ₹30 (exceeds ₹15 refundable, though total unapplied is ₹65) MUST FAIL!
    const nonRefBlocked = await ownerAgent
      .post('/api/shop/customer-refunds')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        amountPaise: 3000,
        refundMethod: 'CASH',
        reason: 'Trying to cash out promo credit',
        operationId: 'op-refund-promo-fail',
      })
      .expect(409);
    expect(nonRefBlocked.body.error.code).toBe(
      'NON_REFUNDABLE_CREDIT_CANNOT_BE_REFUNDED'
    );

    // Explicit sourceCreditId targeting promo adjustment also blocked
    const explicitPromoBlocked = await ownerAgent
      .post('/api/shop/customer-refunds')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        amountPaise: 1000,
        refundMethod: 'CASH',
        sourceCreditType: 'CREDIT_ADJUSTMENT',
        sourceCreditId: promoId,
        reason: 'Direct promo cashout attempt',
        operationId: 'op-refund-promo-direct',
      })
      .expect(409);
    expect(explicitPromoBlocked.body.error.code).toBe(
      'NON_REFUNDABLE_CREDIT_CANNOT_BE_REFUNDED'
    );
  });

  // 14, 15 & 16. Payment reversal, payment unallocation & invoice void and reissue
  it('14-16. supports payment unallocation, payment reversal, and invoice void + reissue cleanly', async () => {
    const { shopId, productId, custUnassignedId, prevMonth, ownerAgent } =
      await seedPhase61Fixture();

    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'op-init-unalloc' })
      .expect(200);

    addDeliveredItem({
      shopId,
      customerId: custUnassignedId,
      productId,
      deliveryDate: `${prevMonth}-18`,
      pricePaiseSnapshot: 12000,
    });

    const invRes = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'op-inv-void-flow',
      })
      .expect(201);
    const invId = invRes.body.data.invoice._id;

    // Record payment ₹120 settling invoice
    const payRes = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        amountPaise: 12000,
        paymentMethod: 'BANK_TRANSFER',
        referenceNumber: 'NEFT123',
        operationId: 'op-pay-void-flow',
      })
      .expect(201);
    const payId = payRes.body.data.payment._id;

    // Cannot void while active allocation exists
    const voidFail = await ownerAgent
      .post(`/api/shop/invoices/${invId}/void`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expectedVersion: 1,
        reason: 'Wrong discount',
        confirm: true,
      })
      .expect(409);
    expect(voidFail.body.error.code).toBe('INVOICE_HAS_ACTIVE_ALLOCATIONS');

    // Unallocate payment (releases cash receipt to unapplied advance without reversing cash inflow!)
    const unallocRes = await ownerAgent
      .post(`/api/shop/payments/${payId}/unallocate`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expectedVersion: 1,
        confirm: true,
        reason: 'Need to void and reissue invoice with discount',
        operationId: 'op-unalloc-1',
      })
      .expect(200);
    expect(unallocRes.body.data.releasedAmountPaise).toBe(12000);
    expect(unallocRes.body.data.unappliedAdvancePaise).toBe(12000);
    expect(unallocRes.body.data.payment.paymentStatus).toBe('POSTED');

    // Now void succeeds and unlocks delivery item
    await ownerAgent
      .post(`/api/shop/invoices/${invId}/void`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expectedVersion: 1,
        reason: 'Missing ₹20 discount',
        confirm: true,
      })
      .expect(200);

    // Reissue invoice with ₹20 discount -> ₹100 invoice auto-applies ₹100 of ₹120 advance, leaving ₹20 advance!
    const reissueRes = await ownerAgent
      .post(`/api/shop/invoices/${invId}/reissue`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        discountPaise: 2000,
        operationId: 'op-reissue-1',
      })
      .expect(201);
    expect(reissueRes.body.data.invoice.invoiceTotalPaise).toBe(10000);
    expect(reissueRes.body.data.invoice.advanceAppliedPaiseAtIssue).toBe(10000);
    expect(reissueRes.body.data.customerNetBalancePaise).toBe(-2000);

    // Reversing payment restores ₹100 invoice unpaid balance
    const revRes = await ownerAgent
      .post(`/api/shop/payments/${payId}/reverse`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expectedVersion: 2,
        confirm: true,
        reason: 'NEFT returned by bank',
      })
      .expect(200);
    expect(revRes.body.data.customerNetBalancePaise).toBe(10000);
  });

  // 17 & 18. Closed-period collections & Period closure validation
  it('17-18. validates billing period closure blockers and allows collections in the current open month for closed-month invoices', async () => {
    const { shopId, productId, custUnassignedId, prevMonth, todayIst, ownerAgent } =
      await seedPhase61Fixture();

    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'op-init-close' })
      .expect(200);

    addDeliveredItem({
      shopId,
      customerId: custUnassignedId,
      productId,
      deliveryDate: `${prevMonth}-15`,
      pricePaiseSnapshot: 9000,
    });

    // Unbilled delivered item blocks period close
    const closeUnbilledFail = await ownerAgent
      .post(`/api/shop/billing-periods/${prevMonth}/close`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true })
      .expect(409);
    expect(closeUnbilledFail.body.error.code).toBe('UNBILLED_DELIVERIES_BLOCK_CLOSE');

    await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'op-inv-for-close',
      })
      .expect(201);

    // Incomplete bulk billing job blocks period close
    stores.bulkBillingJobs.push({
      _id: new mongoose.Types.ObjectId(),
      shopId,
      jobNumber: 'BULK-001',
      billingMonth: prevMonth,
      status: 'PARTIAL',
      items: [],
    });
    const closeBulkFail = await ownerAgent
      .post(`/api/shop/billing-periods/${prevMonth}/close`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true })
      .expect(409);
    expect(closeBulkFail.body.error.code).toBe(
      'INCOMPLETE_BULK_BILLING_JOBS_BLOCK_CLOSE'
    );
    stores.bulkBillingJobs[0].status = 'COMPLETED';

    // Close cleanly
    const closeOk = await ownerAgent
      .post(`/api/shop/billing-periods/${prevMonth}/close`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, notes: 'Closed cleanly' })
      .expect(200);
    expect(closeOk.body.data.billingPeriod.status).toBe('CLOSED');

    // Backdating payment into closed prevMonth is blocked
    const backdatedPay = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        amountPaise: 9000,
        paymentDate: `${prevMonth}-25`,
        paymentMethod: 'CASH',
        operationId: 'op-pay-backdated-closed',
      })
      .expect(409);
    expect(backdatedPay.body.error.code).toBe('BILLING_PERIOD_CLOSED');

    // Collecting payment TODAY (open current month) for closed prevMonth's invoice SUCCEEDS!
    const currentCollection = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        amountPaise: 9000,
        paymentDate: todayIst,
        paymentMethod: 'CASH',
        operationId: 'op-pay-open-month-collect',
      })
      .expect(201);
    expect(currentCollection.body.data.allocatedAmountPaise).toBe(9000);
    expect(currentCollection.body.data.customerNetBalancePaise).toBe(0);
  });

  // 19, 20 & 21. Employee permission enforcement, Expense category compatibility & Cheque payment recording
  it('19-21. enforces employee permissions, keeps GET /expense-categories read-only until explicit init, and requires referenceNumber for CHEQUE', async () => {
    const {
      custMainId,
      custUnassignedId,
      ownerAgent,
      empAgent,
      empProfileId,
    } = await seedPhase61Fixture();

    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'op-init-emp-cheque' })
      .expect(200);

    // 20. GET /expense-categories starts empty and never mutates state
    const catEmpty = await ownerAgent.get('/api/shop/expense-categories').expect(200);
    expect(catEmpty.body.data.items).toHaveLength(0);
    expect(stores.expenseCategories).toHaveLength(0);

    const catInit = await ownerAgent
      .post('/api/shop/expense-categories/initialize-defaults')
      .set('X-Requested-With', 'DailyDoodh')
      .expect(200);
    expect(catInit.body.data.items.length).toBeGreaterThanOrEqual(5);

    // Calling initialize-defaults again is idempotent
    const catInitAgain = await ownerAgent
      .post('/api/shop/expense-categories/initialize-defaults')
      .set('X-Requested-With', 'DailyDoodh')
      .expect(200);
    expect(catInitAgain.body.data.items).toHaveLength(catInit.body.data.items.length);
    expect(stores.expenseCategories).toHaveLength(catInit.body.data.items.length);

    // 21. CHEQUE payment without referenceNumber -> 400
    await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 10000,
        paymentMethod: 'CHEQUE',
        operationId: 'op-cheque-missing-ref',
      })
      .expect(400);

    // CHEQUE payment with referenceNumber -> 201
    await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 10000,
        paymentMethod: 'CHEQUE',
        referenceNumber: 'CHQ-445566',
        operationId: 'op-cheque-ok',
      })
      .expect(201);

    // CHEQUE expense without referenceNumber -> 400
    await ownerAgent
      .post('/api/shop/expenses')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expenseCategoryId: String(catInit.body.data.items[0]._id),
        amountPaise: 5000,
        paymentMethod: 'CHEQUE',
        operationId: 'op-exp-cheque-noref',
      })
      .expect(400);

    // 19. Employee cheque collection requires referenceNumber and permission checks
    await empAgent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 5000,
        paymentMethod: 'CHEQUE',
        operationId: 'op-emp-chq-noref',
      })
      .expect(400);

    await empAgent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 5000,
        paymentMethod: 'CHEQUE',
        referenceNumber: 'CHQ-EMP-01',
        operationId: 'op-emp-chq-ok',
      })
      .expect(201);

    // Unassigned customer blocked
    await empAgent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        amountPaise: 5000,
        paymentMethod: 'CASH',
        operationId: 'op-emp-unassigned',
      })
      .expect(403);

    // Revoking employee permission blocks collection immediately
    const empDoc = stores.employees.find((e) => String(e._id) === empProfileId)!;
    (empDoc.permissions as Record<string, boolean>).canCollectPayment = false;
    await empAgent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 5000,
        paymentMethod: 'CASH',
        operationId: 'op-emp-perm-revoked',
      })
      .expect(403);
  });

  // 22. Financial reconciliation (read-only discrepancy detection without auto-repair)
  it('22. detects injected balance cache drift and ledger mismatch in reconciliation without auto-repairing', async () => {
    const { custMainId, ownerAgent } = await seedPhase61Fixture();

    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'op-init-recon' })
      .expect(200);

    const healthyRes = await ownerAgent
      .get('/api/shop/finance/reconciliation')
      .expect(200);
    expect(healthyRes.body.data.healthy).toBe(true);
    expect(healthyRes.body.data.summary.errorCount).toBe(0);

    // Inject stale cached balance drift for custMainId
    const bal = stores.customerAccountBalances.find(
      (b) => String(b.customerId) === custMainId
    )!;
    bal.netBalancePaise = 999999;

    const driftedRes = await ownerAgent
      .get('/api/shop/finance/reconciliation')
      .expect(200);
    expect(driftedRes.body.data.healthy).toBe(false);
    expect(driftedRes.body.data.summary.errorCount).toBeGreaterThanOrEqual(1);
    expect(
      driftedRes.body.data.anomalies.some(
        (a: { invariantCode: string }) => a.invariantCode === 'BALANCE_CACHE_DRIFT'
      )
    ).toBe(true);

    // Confirm read-only: reconciliation did NOT mutate the drifted cache value
    expect(bal.netBalancePaise).toBe(999999);
  });

  // 23. CSV injection protection
  it('23. sanitizes all formula-injection prefixes including leading spaces, control chars, tabs, CR, and non-breaking spaces across CSV exports', async () => {
    // Direct utility assertions covering all 9 vector classes from spec Section 24
    expect(escapeCsvCell('=1+1')).toBe("'=1+1");
    expect(escapeCsvCell('+CMD()')).toBe("'+CMD()");
    expect(escapeCsvCell('-2+3')).toBe("'-2+3");
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(escapeCsvCell('\t=1+1')).toBe("'\t=1+1");
    expect(escapeCsvCell('\r=1+1')).toBe('"\'\r=1+1"');
    expect(escapeCsvCell('   =HYPERLINK("a","b")')).toBe('"\'   =HYPERLINK(""a"",""b"")"');
    expect(escapeCsvCell('\x01+SUM(1,2)')).toBe('"\'\x01+SUM(1,2)"');
    expect(escapeCsvCell('\x01+CMD()')).toBe("'\x01+CMD()");
    expect(escapeCsvCell('\u00A0=2*3')).toBe("'\u00A0=2*3");
    expect(escapeCsvCell('120.50')).toBe('120.50');

    // Live route CSV check with non-breaking space formula customer name
    const { shopId, ownerAgent } = await seedPhase61Fixture();
    const evilCustId = new mongoose.Types.ObjectId();
    stores.customers.push({
      _id: evilCustId,
      shopId,
      customerCode: 'CUST-EVIL',
      fullName: '\u00A0=HYPERLINK("http://evil.test","Click")',
      mobile: '9855001199',
      addressLine1: '1 CSV Way',
      status: 'ACTIVE',
      openingBalancePaise: 3000,
      openingBalanceType: 'DUE',
      openingBalanceConsumed: false,
      openingBalanceAsOfDate: addDaysToBusinessDate(getIstBusinessDateString(), -10),
    });

    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'op-init-csv-evil' })
      .expect(200);

    const duesCsv = await ownerAgent
      .get('/api/shop/reports/outstanding-dues/export')
      .expect(200);
    expect(duesCsv.text).toContain("'\u00A0=HYPERLINK");
  });

  // 24. Transaction rollback & production transaction-safety enforcement
  it('24. rolls back partial mutations when a financial transaction fails mid-flight and blocks non-transactional writes outside test mode', async () => {
    const { shopId, productId, custUnassignedId, prevMonth, ownerAgent } =
      await seedPhase61Fixture();

    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'op-init-tx' })
      .expect(200);

    addDeliveredItem({
      shopId,
      customerId: custUnassignedId,
      productId,
      deliveryDate: `${prevMonth}-14`,
      pricePaiseSnapshot: 5000,
    });

    // Enable mocked replica-set transaction behavior that snapshots & rolls back stores on error
    mockRuntime.txSupported = true;
    const startSessionSpy = vi
      .spyOn(mongoose, 'startSession')
      .mockImplementation(async () => {
        const fakeSession = {
          async withTransaction(fn: () => Promise<void>) {
            const snapshot = structuredClone(stores);
            try {
              await fn();
            } catch (err) {
              for (const k of Object.keys(stores) as Array<keyof typeof stores>) {
                stores[k].length = 0;
                stores[k].push(...snapshot[k]);
              }
              throw err;
            }
          },
          async endSession() {},
        };
        return fakeSession as unknown as mongoose.ClientSession;
      });

    // Inject mid-transaction failure when saving financial audit event during invoice generation
    const { FinancialAuditEventModel } = await import(
      '../src/models/FinancialAuditEvent.ts'
    );
    const auditSpy = vi
      .spyOn(FinancialAuditEventModel, 'create')
      .mockRejectedValueOnce(new Error('Simulated mid-transaction DB failure'));

    await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custUnassignedId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'op-inv-tx-rollback',
      })
      .expect(500);

    // Every write performed before the failure (invoice, lines, ledger entry, item lock) must be rolled back!
    expect(stores.invoices).toHaveLength(0);
    expect(stores.invoiceLines).toHaveLength(0);
    expect(stores.invoiceDeliverySources).toHaveLength(0);
    expect(stores.deliveryItems[0].billingLockStatus).toBe('UNLOCKED');
    expect(stores.deliveryItems[0].lockedInvoiceId).toBeNull();
    expect(startSessionSpy).toHaveBeenCalled();

    auditSpy.mockRestore();

    // Non-test runtime without replica set must throw 503 TRANSACTION_SAFETY_UNAVAILABLE (never silent fallback)
    mockRuntime.txSupported = false;
    const prevIsTest = env.isTest;
    Object.defineProperty(env, 'isTest', { value: false, configurable: true });
    try {
      await expect(
        runFinancialTransaction(async () => 'should-not-run')
      ).rejects.toMatchObject({
        statusCode: 503,
        code: 'TRANSACTION_SAFETY_UNAVAILABLE',
      });
    } finally {
      Object.defineProperty(env, 'isTest', {
        value: prevIsTest,
        configurable: true,
      });
    }
  });
});
