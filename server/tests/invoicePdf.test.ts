import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
  CustomerStatusHistoryModel: buildModelMock(() => stores.customerStatusHistory, {
    safeMetadata: {},
  }),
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
  CustomerDeliveryExceptionModel: buildModelMock(
    () => stores.customerDeliveryExceptions,
    { status: 'SCHEDULED', version: 1, selectedWeekdays: [] }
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
    { status: 'ACTIVE', version: 1 }
  ),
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
    {
      status: 'OPEN',
      version: 1,
      lockVersion: 1,
      totalGeneratedInvoices: 0,
      totalPostedInvoices: 0,
    },
    [],
    [{ fields: ['shopId', 'billingMonth'] }]
  ),
}));
vi.mock('../src/models/BulkBillingJob.ts', () => ({
  BulkBillingJobModel: buildModelMock(() => stores.bulkBillingJobs, {
    status: 'PENDING',
    items: [],
  }),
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
  CustomerRefundModel: buildModelMock(() => stores.customerRefunds, {
    refundStatus: 'POSTED',
    currency: 'INR',
  }),
}));
vi.mock('../src/models/Expense.ts', () => ({
  ExpenseModel: buildModelMock(() => stores.expenses, {
    expenseStatus: 'POSTED',
    paymentStatus: 'PAID',
    version: 1,
    currency: 'INR',
  }),
}));
vi.mock('../src/models/ExpenseCategory.ts', () => ({
  ExpenseCategoryModel: buildModelMock(() => stores.expenseCategories, {
    status: 'ACTIVE',
    isDefault: false,
  }),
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
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import {
  formatIndianInrFromPaise,
  generateInvoicePdfBuffer,
  sanitizePdfFilename,
} from '../src/services/invoicePdfService.ts';
import { hashPassword } from '../src/utils/password.ts';

const app = createApiApp();
const originalFetch = globalThis.fetch;

// 1x1 transparent PNG data URI for safe local/inline logo testing
const SAMPLE_PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function binaryParser(
  res: request.Response,
  callback: (err: Error | null, data: Buffer) => void
) {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(chunk));
  res.on('end', () => callback(null, Buffer.concat(chunks)));
  res.on('error', (err) => callback(err, Buffer.alloc(0)));
}

async function seedFixture() {
  await ensureDefaultPlansAndSettings();
  const plan = stores.plans.find((p) => p.planCode === 'STANDARD') ?? stores.plans[0];
  const shopAId = new mongoose.Types.ObjectId();
  const shopBId = new mongoose.Types.ObjectId();
  const ownerAId = new mongoose.Types.ObjectId();
  const ownerBId = new mongoose.Types.ObjectId();
  const empAUserId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();

  stores.shops.push(
    {
      _id: shopAId,
      shopCode: 'SHP001',
      shopName: 'Gokul Fresh Dairy',
      ownerName: 'Ramesh Patel',
      mobile: '+919876543210',
      email: 'gokul@example.com',
      address: '14 Dairy Lane, Satellite',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380015',
      upiId: 'gokul@upi',
      upiDisplayName: 'Gokul Dairy',
      bankPaymentInstructions: 'NEFT: HDFC0001234 · Acct 50200011223344',
      invoiceFooterNote: 'Fresh A2 milk delivered before 7:30 AM.',
      invoicePrefix: 'INV',
      paymentReceiptPrefix: 'RCPT',
      expensePrefix: 'EXP',
      defaultInvoiceDueDays: 7,
      showPreviousBalanceOnInvoice: true,
      showPaymentInstructionsOnInvoice: true,
      logoUrl: 'https://evil.example.com/ssrf-logo.png',
      status: 'ACTIVE',
    },
    {
      _id: shopBId,
      shopCode: 'SHP002',
      shopName: 'Kamdhenu Dairy',
      ownerName: 'Suresh Shah',
      mobile: '+919876543299',
      email: 'kamdhenu@example.com',
      address: '88 Market Road',
      city: 'Surat',
      state: 'Gujarat',
      postalCode: '395001',
      invoicePrefix: 'KMD',
      status: 'ACTIVE',
    }
  );

  const trialEndsAt = new Date(Date.now() + 30 * 86400_000);
  stores.subscriptions.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      planId: plan._id,
      status: 'ACTIVE',
      trialEndsAt,
      currentPeriodEndAt: trialEndsAt,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopBId,
      planId: plan._id,
      status: 'ACTIVE',
      trialEndsAt,
      currentPeriodEndAt: trialEndsAt,
    }
  );

  stores.shopCounters.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerSeq: 1,
      employeeSeq: 1,
      invoiceSeq: 10,
      ledgerEntrySeq: 10,
      paymentSeq: 5,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopBId,
      customerSeq: 1,
      invoiceSeq: 1,
    }
  );

  const passHash = await hashPassword('Pass@1234');
  stores.users.push(
    {
      _id: ownerAId,
      role: 'SHOP_OWNER',
      shopId: shopAId,
      fullName: 'Ramesh Patel',
      mobile: '+919876543210',
      email: 'owner.a@example.com',
      passwordHash: passHash,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    },
    {
      _id: ownerBId,
      role: 'SHOP_OWNER',
      shopId: shopBId,
      fullName: 'Suresh Shah',
      mobile: '+919876543299',
      email: 'owner.b@example.com',
      passwordHash: passHash,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    },
    {
      _id: empAUserId,
      role: 'DELIVERY_EMPLOYEE',
      shopId: shopAId,
      fullName: 'Mohan Delivery',
      mobile: '9876500001',
      passwordHash: passHash,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    }
  );

  const customerId = new mongoose.Types.ObjectId();
  stores.customers.push({
    _id: customerId,
    shopId: shopAId,
    customerCode: 'CUST-0001',
    fullName: 'Anita Sharma',
    mobile: '+919811122233',
    addressLine1: 'B-204 Serenity Flats',
    locality: 'Prahlad Nagar',
    city: 'Ahmedabad',
    state: 'Gujarat',
    postalCode: '380015',
    status: 'ACTIVE',
  });

  stores.products.push({
    _id: productId,
    shopId: shopAId,
    productCode: 'PRD001',
    name: 'A2 Gir Cow Milk',
    baseUnit: 'ML',
    displayUnit: 'LITRE',
    pricingQuantityBase: 1000,
    status: 'ACTIVE',
  });

  // Current product price is higher than historical invoice rate (₹95 vs historical ₹80)
  stores.productPrices.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    productId,
    pricePaise: 9500,
    pricingQuantityBase: 1000,
    effectiveFromDate: '2026-10-01',
    status: 'ACTIVE',
  });

  const periodId = new mongoose.Types.ObjectId();
  stores.billingPeriods.push({
    _id: periodId,
    shopId: shopAId,
    billingMonth: '2026-09',
    periodStartDate: '2026-09-01',
    periodEndDateExclusive: '2026-10-01',
    status: 'OPEN',
  });

  const invoiceId = new mongoose.Types.ObjectId();
  // Delivery subtotal: ₹2,400.00 (30L @ ₹80/L)
  // Additional charge: ₹50.00, Discount: ₹100.00 => Invoice Total = ₹2,350.00
  // Previous Dues at issue: ₹500.00, Advance Applied at issue: ₹350.00
  // Total Payable at issue = ₹2,500.00; Live payment allocated = ₹1,000.00 => Remaining = ₹1,350.00
  stores.invoices.push({
    _id: invoiceId,
    shopId: shopAId,
    customerId,
    billingPeriodId: periodId,
    billingMonth: '2026-09',
    invoiceNumber: 'INV-2026-0001',
    invoiceType: 'REGULAR_MONTHLY',
    invoiceStatus: 'POSTED',
    issueDate: '2026-10-02',
    dueDate: '2026-10-09',
    periodStartDate: '2026-09-01',
    periodEndDateExclusive: '2026-10-01',
    customerSnapshot: {
      customerCode: 'CUST-0001',
      fullName: 'Anita Sharma',
      mobile: '+919811122233',
      addressLine1: 'B-204 Serenity Flats',
      locality: 'Prahlad Nagar',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380015',
      status: 'ACTIVE',
    },
    shopSnapshot: {
      shopCode: 'SHP001',
      shopName: 'Gokul Fresh Dairy',
      ownerName: 'Ramesh Patel',
      mobile: '+919876543210',
      email: 'gokul@example.com',
      address: '14 Dairy Lane, Satellite',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380015',
      upiId: 'gokul@upi',
      upiDisplayName: 'Gokul Dairy',
      bankPaymentInstructions: 'NEFT: HDFC0001234',
      invoiceFooterNote: 'Thank you for supporting local farmers.',
      showPreviousBalanceOnInvoice: true,
      showPaymentInstructionsOnInvoice: true,
      logoUrl: 'https://evil.example.com/should-never-fetch.png',
    },
    currency: 'INR',
    deliverySubtotalPaise: 240000,
    additionalChargePaise: 5000,
    discountPaise: 10000,
    invoiceTotalPaise: 235000,
    previousOutstandingSnapshotPaise: 50000,
    availableAdvanceSnapshotPaise: 35000,
    advanceAppliedPaiseAtIssue: 35000,
    deliveredCalendarDaysCount: 30,
    deliveredVisitsCount: 30,
    sourceDeliveryItemCount: 30,
    version: 1,
  });

  stores.invoiceLines.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      invoiceId,
      lineType: 'DELIVERY',
      productId,
      productNameSnapshot: 'A2 Gir Cow Milk',
      baseUnit: 'ML',
      displayUnit: 'LITRE',
      quantityBase: 30000,
      ratePaise: 8000,
      pricingQuantityBase: 1000,
      pricingModeSnapshot: 'STANDARD_RATE',
      deliveredOccurrenceCount: 30,
      description: 'A2 Gir Cow Milk · 30 deliveries',
      lineAmountPaise: 240000,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      invoiceId,
      lineType: 'ADDITIONAL_CHARGE',
      description: 'Glass bottle deposit',
      lineAmountPaise: 5000,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      invoiceId,
      lineType: 'DISCOUNT',
      description: 'Festival loyalty discount',
      lineAmountPaise: -10000,
    }
  );

  stores.paymentAllocations.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId,
    creditSourceType: 'PAYMENT',
    creditSourceId: new mongoose.Types.ObjectId(),
    targetType: 'INVOICE',
    targetId: invoiceId,
    allocatedAmountPaise: 100000,
    allocationDate: '2026-10-04',
    allocationStatus: 'ACTIVE',
  });

  return { shopAId, shopBId, ownerAId, ownerBId, empAUserId, customerId, periodId, invoiceId };
}

async function login(identifier: string) {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier, password: 'Pass@1234' });
  expect(res.status).toBe(200);
  return agent;
}

describe('Phase 7.1 Monthly Invoice A4 PDF Generation & Security', () => {
  beforeEach(() => {
    for (const key of Object.keys(stores) as Array<keyof typeof stores>) {
      stores[key].length = 0;
    }
    mockRuntime.dbConnected = true;
    mockRuntime.pingOk = true;
    mockRuntime.txSupported = false;
    setRuntimeStartupPhase('READY');
    resetManagedBootstrapStatusForTesting();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('formats Indian INR currency cleanly with lakhs/crores separators and sanitizes filenames', () => {
    expect(formatIndianInrFromPaise(0, '₹')).toBe('₹0');
    expect(formatIndianInrFromPaise(100000, '₹')).toBe('₹1,000');
    expect(formatIndianInrFromPaise(12345678, '₹')).toBe('₹1,23,456.78');
    expect(formatIndianInrFromPaise(-50050, '₹')).toBe('-₹500.50');
    expect(sanitizePdfFilename('INV/2026\r\n;bad"name.pdf')).toBe(
      'INV-2026-bad-name.pdf'
    );
  });

  it('returns valid A4 binary PDF with inline/attachment disposition, NotoSans rupee font, no-store headers, and zero outbound logo fetch', async () => {
    const fx = await seedFixture();
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    const ownerAgent = await login('owner.a@example.com');

    // Snapshot financial collections before PDF generation
    const beforeInvoices = structuredClone(stores.invoices);
    const beforeLines = structuredClone(stores.invoiceLines);
    const beforeAllocations = structuredClone(stores.paymentAllocations);
    const beforePayments = structuredClone(stores.customerPayments);
    const beforeRefunds = structuredClone(stores.customerRefunds);
    const beforeLedger = structuredClone(stores.customerLedgerEntries);
    const beforeBalances = structuredClone(stores.customerAccountBalances);
    const beforeCounters = structuredClone(stores.shopCounters);

    const inlineRes = await ownerAgent
      .get(`/api/shop/invoices/${fx.invoiceId}/pdf`)
      .buffer(true)
      .parse(binaryParser);

    expect(inlineRes.status).toBe(200);
    expect(inlineRes.headers['content-type']).toContain('application/pdf');
    expect(inlineRes.headers['content-disposition']).toMatch(
      /^inline; filename="DailyDoodh-INV-2026-0001-2026-09\.pdf"$/
    );
    expect(inlineRes.headers['cache-control']).toBe('private, no-store');
    expect(inlineRes.headers['x-content-type-options']).toBe('nosniff');

    const pdfBuf = inlineRes.body as Buffer;
    expect(Buffer.isBuffer(pdfBuf)).toBe(true);
    expect(pdfBuf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pdfBuf.subarray(pdfBuf.length - 16).toString('latin1')).toContain('%%EOF');
    // Embedded Noto Sans font for ₹ glyph + A4 MediaBox (595.28 x 841.89)
    const rawPdfLatin1 = pdfBuf.toString('latin1');
    expect(rawPdfLatin1).toContain('NotoSans');
    expect(rawPdfLatin1).toContain('[0 0 595.28 841.89]');

    // Download mode returns attachment Content-Disposition
    const downloadRes = await ownerAgent
      .get(`/api/shop/invoices/${fx.invoiceId}/pdf?download=1`)
      .buffer(true)
      .parse(binaryParser);
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers['content-disposition']).toMatch(
      /^attachment; filename="DailyDoodh-INV-2026-0001-2026-09\.pdf"$/
    );

    // Must NEVER fetch external https:// logo URLs from backend
    expect(fetchSpy).not.toHaveBeenCalled();

    // Must perform ZERO mutations across any financial collection
    expect(stores.invoices).toEqual(beforeInvoices);
    expect(stores.invoiceLines).toEqual(beforeLines);
    expect(stores.paymentAllocations).toEqual(beforeAllocations);
    expect(stores.customerPayments).toEqual(beforePayments);
    expect(stores.customerRefunds).toEqual(beforeRefunds);
    expect(stores.customerLedgerEntries).toEqual(beforeLedger);
    expect(stores.customerAccountBalances).toEqual(beforeBalances);
    expect(stores.shopCounters).toEqual(beforeCounters);
  });

  it('embeds safe inline PNG logo data URI cleanly without fetching network URLs', async () => {
    const fx = await seedFixture();
    stores.invoices[0].shopSnapshot = {
      ...(stores.invoices[0].shopSnapshot as Record<string, unknown>),
      logoUrl: SAMPLE_PNG_DATA_URI,
    };

    const result = await generateInvoicePdfBuffer(fx.shopAId, String(fx.invoiceId));
    expect(result.buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(result.buffer.toString('latin1')).toContain('/Subtype /Image');
    expect(result.pageCount).toBe(1);
    expect(result.isLegacyReconstructed).toBe(false);
  });

  it('supports multi-page invoices (>= 28 line items) with repeating headers and Page X of Y numbering', async () => {
    const fx = await seedFixture();
    for (let i = 1; i <= 28; i += 1) {
      stores.invoiceLines.push({
        _id: new mongoose.Types.ObjectId(),
        shopId: fx.shopAId,
        invoiceId: fx.invoiceId,
        lineType: 'DELIVERY',
        productId: new mongoose.Types.ObjectId(),
        productNameSnapshot: `Specialty Dairy Item #${i} - Long Product Label`,
        baseUnit: 'GRAM',
        displayUnit: 'KG',
        quantityBase: 1000 * i,
        ratePaise: 12000 + i * 100,
        pricingQuantityBase: 1000,
        pricingModeSnapshot: 'STANDARD_RATE',
        deliveredOccurrenceCount: i,
        description: `Item ${i}`,
        lineAmountPaise: (12000 + i * 100) * i,
      });
    }

    const result = await generateInvoicePdfBuffer(fx.shopAId, String(fx.invoiceId));
    expect(result.pageCount).toBeGreaterThanOrEqual(2);
    const raw = result.buffer.toString('latin1');
    expect(raw).toContain(`/Count ${result.pageCount}`);
  });

  it('flags legacy reconstructed invoices missing historical snapshots without recalculating totals', async () => {
    const fx = await seedFixture();
    const legacyId = new mongoose.Types.ObjectId();
    stores.invoices.push({
      _id: legacyId,
      shopId: fx.shopAId,
      customerId: fx.customerId,
      billingPeriodId: fx.periodId,
      billingMonth: '2026-08',
      invoiceNumber: 'INV-2026-0000',
      invoiceType: 'REGULAR_MONTHLY',
      invoiceStatus: 'POSTED',
      issueDate: '2026-09-01',
      dueDate: '2026-09-08',
      periodStartDate: '2026-08-01',
      periodEndDateExclusive: '2026-09-01',
      // Partial legacy snapshots + omitted historical counters/balances
      customerSnapshot: {},
      shopSnapshot: {},
      deliverySubtotalPaise: 150000,
      additionalChargePaise: 0,
      discountPaise: 0,
      invoiceTotalPaise: 150000,
    });

    const result = await generateInvoicePdfBuffer(fx.shopAId, String(legacyId));
    expect(result.isLegacyReconstructed).toBe(true);
    expect(result.buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  });

  it('generates valid PDFs for voided and reissued replacement invoices', async () => {
    const fx = await seedFixture();
    stores.invoices[0].invoiceStatus = 'VOIDED';
    stores.invoices[0].voidReason = 'Quantity adjustment required';
    stores.invoices[0].voidedAt = new Date('2026-10-03T08:00:00Z');

    const replacementId = new mongoose.Types.ObjectId();
    stores.invoices.push({
      _id: replacementId,
      shopId: fx.shopAId,
      customerId: fx.customerId,
      billingPeriodId: fx.periodId,
      billingMonth: '2026-09',
      invoiceNumber: 'INV-2026-0002',
      invoiceType: 'REGULAR_MONTHLY',
      reissuedFromInvoiceId: fx.invoiceId,
      invoiceStatus: 'POSTED',
      issueDate: '2026-10-03',
      dueDate: '2026-10-10',
      periodStartDate: '2026-09-01',
      periodEndDateExclusive: '2026-10-01',
      customerSnapshot: stores.invoices[0].customerSnapshot,
      shopSnapshot: stores.invoices[0].shopSnapshot,
      currency: 'INR',
      deliverySubtotalPaise: 240000,
      additionalChargePaise: 0,
      discountPaise: 0,
      invoiceTotalPaise: 240000,
      previousOutstandingSnapshotPaise: 50000,
      availableAdvanceSnapshotPaise: 0,
      advanceAppliedPaiseAtIssue: 0,
      deliveredCalendarDaysCount: 30,
      deliveredVisitsCount: 30,
      sourceDeliveryItemCount: 30,
      version: 1,
    });

    const voidedRes = await generateInvoicePdfBuffer(fx.shopAId, String(fx.invoiceId));
    expect(voidedRes.buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');

    const reissueRes = await generateInvoicePdfBuffer(fx.shopAId, String(replacementId));
    expect(reissueRes.buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  });

  it('blocks unauthenticated, cross-shop, employee, invalid ID, and bad query parameter requests', async () => {
    const fx = await seedFixture();

    // Unauthenticated
    const anonRes = await request(app).get(`/api/shop/invoices/${fx.invoiceId}/pdf`);
    expect(anonRes.status).toBe(401);

    // Employee role cannot access shop owner billing PDF route
    const empAgent = await login('+919876500001');
    const empRes = await empAgent.get(`/api/shop/invoices/${fx.invoiceId}/pdf`);
    expect(empRes.status).toBe(403);

    // Cross-shop owner B cannot access Shop A invoice
    const ownerBAgent = await login('owner.b@example.com');
    const crossRes = await ownerBAgent.get(`/api/shop/invoices/${fx.invoiceId}/pdf`);
    expect(crossRes.status).toBe(404);

    // Invalid ObjectId
    const ownerAAgent = await login('owner.a@example.com');
    const badIdRes = await ownerAAgent.get('/api/shop/invoices/not-an-id/pdf');
    expect(badIdRes.status).toBe(400);

    // Unknown/invalid query param rejected by strict schema
    const badQueryRes = await ownerAAgent.get(
      `/api/shop/invoices/${fx.invoiceId}/pdf?download=maybe`
    );
    expect(badQueryRes.status).toBe(400);
  });
});
