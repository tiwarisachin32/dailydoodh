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

import {
  buildPaymentCustomerListFilters,
  evaluatePaymentCustomerEligibility,
  getCustomerStatusBadgeStyle,
  isCustomerOpeningBalancePending,
  PAYMENT_CUSTOMER_PAGE_SIZE,
} from '../../src/features/shop/finance/paymentCustomerSelectionUtils.ts';
import { ApiClientError } from '../../src/services/apiClient.ts';
import { customerApi } from '../../src/services/customerApi.ts';
import type {
  CustomerAccountOverviewResponse,
  CustomerRecord,
} from '../../src/types/api.ts';
import { createApiApp } from '../src/app.ts';
import {
  resetManagedBootstrapStatusForTesting,
  setRuntimeStartupPhase,
} from '../src/services/bootstrapService.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import { getIstBusinessDateString } from '../src/utils/dateTime.ts';
import { hashPassword } from '../src/utils/password.ts';

const app = createApiApp();
const originalFetch = globalThis.fetch;

function shiftMonth(ym: string, deltaMonths: number): string {
  const [yStr, mStr] = ym.split('-');
  const total = Number(yStr) * 12 + (Number(mStr) - 1) + deltaMonths;
  const year = Math.floor(total / 12);
  const month = (((total % 12) + 12) % 12) + 1;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

async function seedShopFixture() {
  await ensureDefaultPlansAndSettings();
  const plan = stores.plans.find((p) => p.planCode === 'STANDARD') ?? stores.plans[0];
  const shopId = new mongoose.Types.ObjectId();
  const shopBId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const ownerBId = new mongoose.Types.ObjectId();
  const emp1UserId = new mongoose.Types.ObjectId();
  const emp1ProfileId = new mongoose.Types.ObjectId();
  const emp2UserId = new mongoose.Types.ObjectId();
  const emp2ProfileId = new mongoose.Types.ObjectId();
  const routeId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();

  const todayIst = getIstBusinessDateString();
  const prevMonth = shiftMonth(todayIst.slice(0, 7), -1);
  const ownerPasswordHash = await hashPassword('OwnerPass123!');
  const empPasswordHash = await hashPassword('RiderPass123!');

  stores.users.push(
    {
      _id: ownerId,
      role: 'SHOP_OWNER',
      fullName: 'Gokul Owner',
      email: 'owner@gokul.in',
      mobile: '9822001100',
      passwordHash: ownerPasswordHash,
      status: 'ACTIVE',
      mustChangePassword: false,
      shopId,
      tokenVersion: 0,
    },
    {
      _id: ownerBId,
      role: 'SHOP_OWNER',
      fullName: 'Other Owner',
      email: 'owner@other.in',
      mobile: '9822009900',
      passwordHash: ownerPasswordHash,
      status: 'ACTIVE',
      mustChangePassword: false,
      shopId: shopBId,
      tokenVersion: 0,
    },
    {
      _id: emp1UserId,
      role: 'DELIVERY_EMPLOYEE',
      fullName: 'Ramesh Rider',
      email: 'ramesh@gokul.in',
      mobile: '9822001101',
      passwordHash: empPasswordHash,
      status: 'ACTIVE',
      mustChangePassword: false,
      shopId,
      tokenVersion: 0,
    },
    {
      _id: emp2UserId,
      role: 'DELIVERY_EMPLOYEE',
      fullName: 'Mahesh Temp',
      email: 'mahesh@gokul.in',
      mobile: '9822001102',
      passwordHash: empPasswordHash,
      status: 'ACTIVE',
      mustChangePassword: false,
      shopId,
      tokenVersion: 0,
    }
  );

  stores.shops.push(
    {
      _id: shopId,
      shopCode: 'SHP-GOKUL',
      shopName: 'Gokul Dairy',
      ownerName: 'Gokul Owner',
      ownerUserId: ownerId,
      mobile: '9822001100',
      email: 'owner@gokul.in',
      address: '10 Dairy Rd',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      status: 'ACTIVE',
      allowEmployeePaymentCollection: true,
      defaultInvoiceDueDays: 7,
      defaultPaymentAllocationStrategy: 'OLDEST_DUE_FIRST',
      invoicePrefix: 'INV',
      paymentReceiptPrefix: 'RCPT',
      expensePrefix: 'EXP',
    },
    {
      _id: shopBId,
      shopCode: 'SHP-OTHER',
      shopName: 'Other Dairy',
      ownerName: 'Other Owner',
      ownerUserId: ownerBId,
      mobile: '9822009900',
      email: 'owner@other.in',
      address: '99 Other Rd',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      status: 'ACTIVE',
      allowEmployeePaymentCollection: true,
      defaultInvoiceDueDays: 7,
      defaultPaymentAllocationStrategy: 'OLDEST_DUE_FIRST',
      invoicePrefix: 'INV',
      paymentReceiptPrefix: 'RCPT',
      expensePrefix: 'EXP',
    }
  );

  const now = Date.now();
  stores.subscriptions.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId,
      planId: plan._id,
      status: 'ACTIVE',
      currentPeriodStart: new Date(now - 10 * 86400_000),
      currentPeriodEnd: new Date(now + 30 * 86400_000),
      trialStartedAt: new Date(now - 90 * 86400_000),
      trialEndsAt: new Date(now + 60 * 86400_000),
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopBId,
      planId: plan._id,
      status: 'ACTIVE',
      currentPeriodStart: new Date(now - 10 * 86400_000),
      currentPeriodEnd: new Date(now + 30 * 86400_000),
      trialStartedAt: new Date(now - 90 * 86400_000),
      trialEndsAt: new Date(now + 60 * 86400_000),
    }
  );

  stores.employees.push(
    {
      _id: emp1ProfileId,
      shopId,
      userId: emp1UserId,
      employeeCode: 'EMP-001',
      fullName: 'Ramesh Rider',
      mobile: '9822001101',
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
    },
    {
      _id: emp2ProfileId,
      shopId,
      userId: emp2UserId,
      employeeCode: 'EMP-002',
      fullName: 'Mahesh Temp',
      mobile: '9822001102',
      status: 'ACTIVE',
      assignedRouteIds: [],
      leaveLockVersion: 0,
      permissions: {
        canViewAssignedCustomers: true,
        canMarkDelivery: true,
        canUpdateDeliveredQuantity: false,
        canRecordCustomerCancellation: false,
        canCollectPayment: true,
        canViewAssignedCustomerBalance: false,
        canAddExtraDeliveryItems: false,
        canUndoOwnDelivery: false,
        canBulkMarkDelivery: false,
      },
    }
  );

  stores.routes.push({
    _id: routeId,
    shopId,
    routeCode: 'RTE-0001',
    routeName: 'Model Colony Route',
    status: 'ACTIVE',
  });

  stores.products.push({
    _id: productId,
    shopId,
    productCode: 'PRD-0001',
    name: 'Fresh Cow Milk',
    category: 'MILK',
    unitType: 'VOLUME_ML',
    baseUnit: 'ML',
    displayUnit: 'L',
    pricingQuantityBase: 1000,
    minimumQuantityBase: 500,
    quantityStepBase: 500,
    status: 'ACTIVE',
    version: 1,
  });

  stores.productPrices.push({
    _id: new mongoose.Types.ObjectId(),
    shopId,
    productId,
    pricePaise: 6000,
    pricingQuantityBase: 1000,
    effectiveFromDate: `${shiftMonth(prevMonth, -2)}-01`,
    effectiveToDateExclusive: null,
    status: 'ACTIVE',
  });

  const ownerAgent = request.agent(app);
  await ownerAgent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'owner@gokul.in', password: 'OwnerPass123!' })
    .expect(200);

  const ownerBAgent = request.agent(app);
  await ownerBAgent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'owner@other.in', password: 'OwnerPass123!' })
    .expect(200);

  const emp1Agent = request.agent(app);
  await emp1Agent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'ramesh@gokul.in', password: 'RiderPass123!' })
    .expect(200);

  const emp2Agent = request.agent(app);
  await emp2Agent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'mahesh@gokul.in', password: 'RiderPass123!' })
    .expect(200);

  return {
    shopId,
    shopBId,
    emp1ProfileId,
    emp2ProfileId,
    routeId,
    productId,
    todayIst,
    prevMonth,
    ownerAgent,
    ownerBAgent,
    emp1Agent,
    emp2Agent,
  };
}

function addCustomer(params: {
  shopId: mongoose.Types.ObjectId;
  customerCode: string;
  fullName: string;
  mobile: string;
  alternateMobile?: string | null;
  status?: 'ACTIVE' | 'PAUSED' | 'INACTIVE';
  locality?: string | null;
  addressLine1?: string;
  addressLine2?: string | null;
  buildingName?: string | null;
  flatNumber?: string | null;
  assignedEmployeeId?: mongoose.Types.ObjectId | null;
  routeId?: mongoose.Types.ObjectId | null;
  openingBalanceType?: 'NONE' | 'DUE' | 'ADVANCE';
  openingBalancePaise?: number;
  openingBalanceConsumed?: boolean;
}) {
  const id = new mongoose.Types.ObjectId();
  stores.customers.push({
    _id: id,
    shopId: params.shopId,
    customerCode: params.customerCode,
    fullName: params.fullName,
    mobile: params.mobile,
    alternateMobile: params.alternateMobile ?? null,
    addressLine1: params.addressLine1 ?? '12 Main Rd',
    addressLine2: params.addressLine2 ?? null,
    flatNumber: params.flatNumber ?? null,
    buildingName: params.buildingName ?? null,
    locality: params.locality ?? null,
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411004',
    status: params.status ?? 'ACTIVE',
    preferredShift: 'MORNING',
    assignedEmployeeId: params.assignedEmployeeId ?? null,
    routeId: params.routeId ?? null,
    openingBalanceType: params.openingBalanceType ?? 'NONE',
    openingBalancePaise: params.openingBalancePaise ?? 0,
    openingBalanceConsumed: params.openingBalanceConsumed ?? false,
    openingBalanceAsOfDate: '2026-01-01',
  });
  return id;
}

function addDeliveredItem(params: {
  shopId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  deliveryDate: string;
  qtyBase?: number;
  pricePaiseSnapshot?: number;
}) {
  const stopId = new mongoose.Types.ObjectId();
  const itemId = new mongoose.Types.ObjectId();
  const qtyBase = params.qtyBase ?? 1000;
  const price = params.pricePaiseSnapshot ?? 6000;
  const actual = Math.round((qtyBase / 1000) * price);

  stores.deliveryStops.push({
    _id: stopId,
    shopId: params.shopId,
    customerId: params.customerId,
    deliveryDate: params.deliveryDate,
    deliveryShift: 'MORNING',
    status: 'DELIVERED',
    version: 1,
  });
  stores.deliveryItems.push({
    _id: itemId,
    shopId: params.shopId,
    deliveryStopId: stopId,
    customerId: params.customerId,
    productId: params.productId,
    deliveryDate: params.deliveryDate,
    deliveryShift: 'MORNING',
    occurrenceKey: `occ-${String(params.customerId)}-${params.deliveryDate}`,
    sourceType: 'RECURRING_SUBSCRIPTION',
    productNameSnapshot: 'Fresh Cow Milk',
    baseUnitSnapshot: 'ML',
    displayUnitSnapshot: 'L',
    pricingQuantityBaseSnapshot: 1000,
    pricingModeSnapshot: 'STANDARD_RATE',
    pricePaiseSnapshot: price,
    rateStatus: 'RESOLVED',
    scheduledQuantityBase: qtyBase,
    deliveredQuantityBase: qtyBase,
    actualAmountPaise: actual,
    status: 'DELIVERED',
    billingLockStatus: 'UNLOCKED',
    lockedInvoiceId: null,
    version: 1,
  });
}

beforeEach(() => {
  for (const list of Object.values(stores)) list.length = 0;
  mockRuntime.dbConnected = true;
  mockRuntime.pingOk = true;
  mockRuntime.txSupported = false;
  mockRuntime.dbName = 'dailydoodh_test_mock';
  setRuntimeStartupPhase('READY');
  resetManagedBootstrapStatusForTesting();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('Phase 6.2 Targeted Fix — Payment Customer Selection & Eligibility', () => {
  it('reproduces root cause limit=200 validation failure and verifies fixed limit<=100 query populates ACTIVE, PAUSED, and INACTIVE customers', async () => {
    const { shopId, ownerAgent } = await seedShopFixture();

    const activeId = addCustomer({
      shopId,
      customerCode: 'CUST-0001',
      fullName: 'Asha Kulkarni',
      mobile: '9822002201',
      status: 'ACTIVE',
      locality: 'Kothrud',
    });
    const pausedId = addCustomer({
      shopId,
      customerCode: 'CUST-0002',
      fullName: 'Bhaskar Joshi',
      mobile: '9822002202',
      status: 'PAUSED',
      locality: 'Bavdhan',
    });
    const inactiveId = addCustomer({
      shopId,
      customerCode: 'CUST-0003',
      fullName: 'Chetan Deshmukh',
      mobile: '9822002203',
      status: 'INACTIVE',
      openingBalanceType: 'DUE',
      openingBalancePaise: 15000,
      openingBalanceConsumed: false,
    });

    // Previous broken call: limit=200 triggered HTTP 400 VALIDATION_ERROR
    const brokenRes = await ownerAgent
      .get('/api/shop/customers?limit=200')
      .expect(400);
    expect(brokenRes.body.success).toBe(false);
    expect(brokenRes.body.error.code).toBe('VALIDATION_ERROR');

    // Fixed selector query parameters (status: ALL, limit: 25)
    const filters = buildPaymentCustomerListFilters({ page: 1 });
    expect(filters.limit).toBe(PAYMENT_CUSTOMER_PAGE_SIZE);
    expect(filters.limit).toBeLessThanOrEqual(100);
    expect(filters.status).toBe('ALL');

    const fixedRes = await ownerAgent
      .get(
        `/api/shop/customers?sortBy=${filters.sortBy}&sortDir=${filters.sortDir}&page=${filters.page}&limit=${filters.limit}`
      )
      .expect(200);

    expect(fixedRes.body.success).toBe(true);
    expect(fixedRes.body.data.pagination.total).toBe(3);
    const ids = fixedRes.body.data.items.map((c: { _id: string }) => c._id);
    expect(ids).toEqual([String(activeId), String(pausedId), String(inactiveId)]);
  });

  it('supports case-insensitive search by name, customer code, mobile, alternateMobile, locality, and address fields', async () => {
    const { shopId, ownerAgent } = await seedShopFixture();

    addCustomer({
      shopId,
      customerCode: 'CUST-0101',
      fullName: 'Meera Gokhale',
      mobile: '9811112222',
      alternateMobile: '9766554433',
      locality: 'Deccan Gymkhana',
      addressLine1: '42 Prabhat Road',
      addressLine2: 'Near Kamla Nehru Park',
      buildingName: 'Sahyadri Enclave',
      flatNumber: 'B-402',
    });
    addCustomer({
      shopId,
      customerCode: 'CUST-0102',
      fullName: 'Rohan Kale',
      mobile: '9833334444',
      locality: 'Viman Nagar',
      addressLine1: '18 Airport Road',
    });

    const queries = [
      { term: 'meera', expectedCode: 'CUST-0101' },
      { term: 'cust-0101', expectedCode: 'CUST-0101' },
      { term: '981111', expectedCode: 'CUST-0101' },
      { term: '9766554433', expectedCode: 'CUST-0101' },
      { term: 'deccan', expectedCode: 'CUST-0101' },
      { term: 'prabhat', expectedCode: 'CUST-0101' },
      { term: 'kamla nehru', expectedCode: 'CUST-0101' },
      { term: 'sahyadri', expectedCode: 'CUST-0101' },
      { term: 'b-402', expectedCode: 'CUST-0101' },
      { term: 'viman', expectedCode: 'CUST-0102' },
    ];

    for (const q of queries) {
      const res = await ownerAgent
        .get(`/api/shop/customers?search=${encodeURIComponent(q.term)}&limit=25`)
        .expect(200);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].customerCode).toBe(q.expectedCode);
    }

    const noMatchRes = await ownerAgent
      .get('/api/shop/customers?search=nonexistent-xyz&limit=25')
      .expect(200);
    expect(noMatchRes.body.data.items).toHaveLength(0);
    expect(noMatchRes.body.data.pagination.total).toBe(0);
  });

  it('paginates customers beyond page 1 and handles empty shops cleanly', async () => {
    const { shopId, ownerAgent, ownerBAgent } = await seedShopFixture();

    // Empty shop check (Shop B has zero customers)
    const emptyRes = await ownerBAgent
      .get('/api/shop/customers?page=1&limit=25')
      .expect(200);
    expect(emptyRes.body.data.items).toEqual([]);
    expect(emptyRes.body.data.pagination.total).toBe(0);

    // Seed 30 customers in Shop A
    for (let i = 1; i <= 30; i += 1) {
      const padded = String(i).padStart(2, '0');
      addCustomer({
        shopId,
        customerCode: `CUST-00${padded}`,
        fullName: `Customer ${padded}`,
        mobile: `98220030${padded}`,
      });
    }

    const page1 = await ownerAgent
      .get('/api/shop/customers?sortBy=fullName&sortDir=asc&page=1&limit=25')
      .expect(200);
    expect(page1.body.data.items).toHaveLength(25);
    expect(page1.body.data.pagination).toMatchObject({
      page: 1,
      limit: 25,
      total: 30,
      totalPages: 2,
    });

    const page2 = await ownerAgent
      .get('/api/shop/customers?sortBy=fullName&sortDir=asc&page=2&limit=25')
      .expect(200);
    expect(page2.body.data.items).toHaveLength(5);
    expect(page2.body.data.items[0].customerCode).toBe('CUST-0026');
    expect(page2.body.data.items[4].customerCode).toBe('CUST-0030');
  });

  it('verifies frontend customerApi.list retry/error/abort behavior and paymentCustomerSelectionUtils eligibility state', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            error: { code: 'SERVICE_UNAVAILABLE', message: 'Temporary fetch failure' },
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              items: [{ _id: 'c1', customerCode: 'CUST-1', fullName: 'Asha' }],
              localities: ['Kothrud'],
              usage: {},
              pagination: { page: 1, limit: 25, total: 1, totalPages: 1 },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const controller = new AbortController();
    const filters = buildPaymentCustomerListFilters({ search: '  Asha  ', page: 1, limit: 500 });
    expect(filters.limit).toBe(100); // clamped safely to backend max 100
    expect(filters.search).toBe('Asha');

    await expect(
      customerApi.list(filters, { signal: controller.signal })
    ).rejects.toBeInstanceOf(ApiClientError);

    const retryData = await customerApi.list(filters, { signal: controller.signal });
    expect(retryData.items).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondCallInit = fetchMock.mock.calls[1]?.[1] as RequestInit;
    expect(secondCallInit.signal).toBe(controller.signal);

    // Loading state: submit disabled (prevents ₹0 flash submission)
    const loadingState = evaluatePaymentCustomerEligibility({
      customerId: 'c1',
      accountData: undefined,
      isAccountLoading: true,
      isAccountError: false,
    });
    expect(loadingState.canSubmit).toBe(false);
    expect(loadingState.blockReason).toContain('Loading');

    // Error state: submit disabled
    const errorState = evaluatePaymentCustomerEligibility({
      customerId: 'c1',
      accountData: undefined,
      isAccountLoading: false,
      isAccountError: true,
    });
    expect(errorState.canSubmit).toBe(false);
    expect(errorState.blockReason).toContain('Retry');

    const baseCustomer = {
      _id: 'c1',
      customerCode: 'CUST-1',
      fullName: 'Asha',
      mobile: '9822002201',
      addressLine1: '12 Main Rd',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      openingBalancePaise: 0,
      openingBalanceType: 'NONE',
      openingBalanceConsumed: false,
    } as CustomerRecord;

    // Opening balance pending -> blocked
    const pendingCustomer = {
      ...baseCustomer,
      openingBalanceType: 'DUE',
      openingBalancePaise: 50000,
      openingBalanceConsumed: false,
    } as CustomerRecord;
    expect(isCustomerOpeningBalancePending(pendingCustomer)).toBe(true);
    const pendingEligibility = evaluatePaymentCustomerEligibility({
      customerId: 'c1',
      isAccountLoading: false,
      isAccountError: false,
      accountData: {
        customer: pendingCustomer,
        account: {
          netBalancePaise: 0,
          openingDuesRemainingPaise: 0,
          outstandingInvoicesPaise: 0,
          outstandingObligationsPaise: 0,
          unappliedAdvancePaise: 0,
          obligations: [],
        },
      } as unknown as CustomerAccountOverviewResponse,
    });
    expect(pendingEligibility.canSubmit).toBe(false);
    expect(pendingEligibility.openingBalancePending).toBe(true);

    // Active zero-balance / no-invoice advance payment allowed
    const advanceEligibility = evaluatePaymentCustomerEligibility({
      customerId: 'c1',
      isAccountLoading: false,
      isAccountError: false,
      accountData: {
        customer: baseCustomer,
        account: {
          netBalancePaise: 0,
          openingDuesRemainingPaise: 0,
          outstandingInvoicesPaise: 0,
          outstandingObligationsPaise: 0,
          unappliedAdvancePaise: 0,
          obligations: [],
        },
      } as unknown as CustomerAccountOverviewResponse,
    });
    expect(advanceEligibility.canSubmit).toBe(true);
    expect(advanceEligibility.infoBanner).toContain('unapplied advance credit');

    // Inactive customer with open dues allowed
    const inactiveWithDues = evaluatePaymentCustomerEligibility({
      customerId: 'c1',
      isAccountLoading: false,
      isAccountError: false,
      accountData: {
        customer: { ...baseCustomer, status: 'INACTIVE' } as CustomerRecord,
        account: {
          netBalancePaise: 6000,
          openingDuesRemainingPaise: 0,
          outstandingInvoicesPaise: 6000,
          outstandingObligationsPaise: 6000,
          unappliedAdvancePaise: 0,
          obligations: [
            {
              targetType: 'INVOICE',
              targetId: 'inv-1',
              label: 'INV-0001',
              remainingAmountPaise: 6000,
            },
          ],
        },
      } as unknown as CustomerAccountOverviewResponse,
    });
    expect(inactiveWithDues.canSubmit).toBe(true);
    expect(inactiveWithDues.unpaidInvoices).toHaveLength(1);
    expect(inactiveWithDues.infoBanner).toContain('Inactive customer with outstanding dues');
    expect(getCustomerStatusBadgeStyle('PAUSED').label).toBe('Paused');
  });

  it('blocks payments for customers with uninitialized opening balances and supports preselection + invoice allocation + advance/paused/inactive settlement + idempotency', async () => {
    const { shopId, productId, prevMonth, ownerAgent } = await seedShopFixture();

    const pendingObCustId = addCustomer({
      shopId,
      customerCode: 'CUST-OB1',
      fullName: 'Pending Opening Balance',
      mobile: '9822004001',
      openingBalanceType: 'DUE',
      openingBalancePaise: 25000,
      openingBalanceConsumed: false,
    });

    const activeCustId = addCustomer({
      shopId,
      customerCode: 'CUST-ACT1',
      fullName: 'Active Zero Advance',
      mobile: '9822004002',
      status: 'ACTIVE',
    });

    const pausedCustId = addCustomer({
      shopId,
      customerCode: 'CUST-PAU1',
      fullName: 'Paused Customer',
      mobile: '9822004003',
      status: 'PAUSED',
    });

    const inactiveCustId = addCustomer({
      shopId,
      customerCode: 'CUST-INA1',
      fullName: 'Inactive With Invoice',
      mobile: '9822004004',
      status: 'INACTIVE',
    });

    // 1. Opening balance pending account check + backend 409 block
    const pendingAcc = await ownerAgent
      .get(`/api/shop/customers/${pendingObCustId}/account`)
      .expect(200);
    expect(pendingAcc.body.data.customer.openingBalanceConsumed).toBe(false);
    expect(pendingAcc.body.data.customer.openingBalancePaise).toBe(25000);

    const blockedPay = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: String(pendingObCustId),
        amountPaise: 10000,
        paymentMethod: 'CASH',
        operationId: 'pay-pending-ob-1',
      })
      .expect(409);
    expect(blockedPay.body.error.code).toBe('OPENING_BALANCE_NOT_INITIALIZED');

    // 2. Active customer without invoice records advance credit cleanly
    const advPay = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: String(activeCustId),
        amountPaise: 50000,
        paymentMethod: 'UPI',
        referenceNumber: 'UTR-ADV-1',
        operationId: 'pay-adv-active-1',
      })
      .expect(201);
    expect(advPay.body.data.unappliedAmountPaise).toBe(50000);
    expect(advPay.body.data.customerNetBalancePaise).toBe(-50000);

    // 3. Paused customer payment allowed
    const pausedPay = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: String(pausedCustId),
        amountPaise: 20000,
        paymentMethod: 'CASH',
        operationId: 'pay-paused-1',
      })
      .expect(201);
    expect(pausedPay.body.data.payment.amountPaise).toBe(20000);

    // 4. Inactive customer with delivered item -> generate invoice -> preview manual allocation -> pay partial + replay + conflict
    addDeliveredItem({
      shopId,
      customerId: inactiveCustId,
      productId,
      deliveryDate: `${prevMonth}-05`,
      qtyBase: 2000,
      pricePaiseSnapshot: 6000, // ₹120 = 12000 paise
    });

    const invRes = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: String(inactiveCustId),
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'inv-inactive-1',
      })
      .expect(201);
    const invoiceId = invRes.body.data.invoice._id as string;

    const accBefore = await ownerAgent
      .get(`/api/shop/customers/${inactiveCustId}/account`)
      .expect(200);
    expect(accBefore.body.data.account.outstandingObligationsPaise).toBe(12000);
    expect(accBefore.body.data.account.obligations).toHaveLength(1);

    const previewRes = await ownerAgent
      .post('/api/shop/payments/preview')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: String(inactiveCustId),
        amountPaise: 7000,
        allocationStrategy: 'MANUAL',
        manualAllocations: [
          { targetType: 'INVOICE', targetId: invoiceId, amountPaise: 7000 },
        ],
      })
      .expect(200);
    expect(previewRes.body.data.currentNetBalancePaise).toBe(12000);
    expect(previewRes.body.data.projectedNetBalancePaise).toBe(5000);

    const payPayload = {
      customerId: String(inactiveCustId),
      amountPaise: 7000,
      paymentMethod: 'BANK_TRANSFER',
      referenceNumber: 'NEFT-901',
      allocationStrategy: 'MANUAL',
      manualAllocations: [
        { targetType: 'INVOICE', targetId: invoiceId, amountPaise: 7000 },
      ],
      operationId: 'pay-inactive-partial-1',
    };

    const payRes = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send(payPayload)
      .expect(201);
    expect(payRes.body.data.allocatedAmountPaise).toBe(7000);
    expect(payRes.body.data.customerNetBalancePaise).toBe(5000);

    // Same operationId + payload replays safely without double posting
    const replayRes = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send(payPayload)
      .expect(201);
    expect(replayRes.body.data.payment._id).toBe(payRes.body.data.payment._id);

    // Same operationId + different amount rejects with 409 IDEMPOTENCY_KEY_CONFLICT
    const conflictRes = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        ...payPayload,
        amountPaise: 8000,
      })
      .expect(409);
    expect(conflictRes.body.error.code).toBe('IDEMPOTENCY_KEY_CONFLICT');
  });

  it('enforces cross-shop tenant isolation and employee assigned-customer / balance-privacy restrictions', async () => {
    const { shopId, shopBId, emp1ProfileId, ownerAgent, emp1Agent, emp2Agent } =
      await seedShopFixture();

    const shopACustomerId = addCustomer({
      shopId,
      customerCode: 'CUST-A1',
      fullName: 'Assigned Customer',
      mobile: '9822005001',
      assignedEmployeeId: emp1ProfileId,
    });
    const shopBCustomerId = addCustomer({
      shopId: shopBId,
      customerCode: 'CUST-B1',
      fullName: 'Secret Shop B Customer',
      mobile: '9822009999',
    });

    // Cross-shop isolation: Shop A list & search never return Shop B customer
    const listRes = await ownerAgent
      .get('/api/shop/customers?search=Secret&limit=25')
      .expect(200);
    expect(listRes.body.data.items).toHaveLength(0);

    // Shop A owner cannot view account, preview, or record payment for Shop B customer
    await ownerAgent
      .get(`/api/shop/customers/${shopBCustomerId}/account`)
      .expect(404);
    await ownerAgent
      .post('/api/shop/payments/preview')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: String(shopBCustomerId),
        amountPaise: 5000,
      })
      .expect(404);
    await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: String(shopBCustomerId),
        amountPaise: 5000,
        paymentMethod: 'CASH',
        operationId: 'cross-shop-pay-1',
      })
      .expect(404);

    // Employee 2 (not assigned to customer — e.g., temporary coverage) cannot view balance or collect payment
    const emp2Bal = await emp2Agent
      .get(`/api/employee/customers/${shopACustomerId}/balance`)
      .expect(403);
    expect(['PERMISSION_DENIED', 'CUSTOMER_NOT_ASSIGNED_TO_EMPLOYEE']).toContain(
      emp2Bal.body.error.code
    );

    const emp2Collect = await emp2Agent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: String(shopACustomerId),
        amountPaise: 5000,
        paymentMethod: 'CASH',
        operationId: 'emp2-unassigned-pay',
      })
      .expect(403);
    expect(emp2Collect.body.error.code).toBe('CUSTOMER_NOT_ASSIGNED_TO_EMPLOYEE');

    // Employee 1 assigned to customer: when canViewAssignedCustomerBalance=false, balance is omitted even on replay
    const emp1Doc = stores.employees.find(
      (e) => String(e._id) === String(emp1ProfileId)
    )!;
    (emp1Doc.permissions as Record<string, boolean>).canViewAssignedCustomerBalance = false;

    const collectPayload = {
      customerId: String(shopACustomerId),
      amountPaise: 5000,
      paymentMethod: 'CASH',
      operationId: 'emp1-private-pay-1',
    };
    const emp1Pay = await emp1Agent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send(collectPayload)
      .expect(201);
    expect(emp1Pay.body.data.payment.amountPaise).toBe(5000);
    expect(emp1Pay.body.data.customerNetBalancePaise).toBeUndefined();
    expect(emp1Pay.body.data.allocations).toBeUndefined();
    expect(emp1Pay.body.data.allocatedAmountPaise).toBeUndefined();
    expect(emp1Pay.body.data.unappliedAmountPaise).toBeUndefined();

    const emp1Replay = await emp1Agent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send(collectPayload)
      .expect(201);
    expect(emp1Replay.body.data.payment._id).toBe(emp1Pay.body.data.payment._id);
    expect(emp1Replay.body.data.customerNetBalancePaise).toBeUndefined();
    expect(emp1Replay.body.data.allocations).toBeUndefined();
  });
});
