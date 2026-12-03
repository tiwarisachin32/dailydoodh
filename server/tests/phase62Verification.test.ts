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
import { DEFAULT_EXPENSE_CATEGORIES } from '../src/constants/domain.ts';
import { resetManagedBootstrapStatusForTesting, setRuntimeStartupPhase } from '../src/services/bootstrapService.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import { computeAuthoritativeCustomerAccount } from '../src/services/customerAccountService.ts';
import {
  addDaysToBusinessDate,
  getIstBusinessDateString,
  getMonthCalendarRange,
} from '../src/utils/dateTime.ts';
import { hashPassword } from '../src/utils/password.ts';

const app = createApiApp();

function shiftMonth(ym: string, deltaMonths: number): string {
  const [yStr, mStr] = ym.split('-');
  const total = Number(yStr) * 12 + (Number(mStr) - 1) + deltaMonths;
  const year = Math.floor(total / 12);
  const month = (((total % 12) + 12) % 12) + 1;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

function getDaysInMonth(ym: string): number {
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function findLatestTwoCompletedMonthsStartingWith30DayMonth(currentMonth: string): {
  month1ThirtyDays: string;
  month2Next: string;
} {
  let candidate = shiftMonth(currentMonth, -2);
  for (let i = 0; i < 12; i += 1) {
    if (getDaysInMonth(candidate) === 30) {
      return {
        month1ThirtyDays: candidate,
        month2Next: shiftMonth(candidate, 1),
      };
    }
    candidate = shiftMonth(candidate, -1);
  }
  throw new Error('Unable to locate a completed 30-day calendar month.');
}

async function seedPhase62Fixture(opts?: {
  openingBalanceType?: 'NONE' | 'DUE' | 'ADVANCE';
  openingBalancePaise?: number;
  openingBalanceConsumed?: boolean;
}) {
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
  const custMainId = new mongoose.Types.ObjectId();
  const custShopBId = new mongoose.Types.ObjectId();

  const todayIst = getIstBusinessDateString();
  const currentMonth = todayIst.slice(0, 7);
  const { month1ThirtyDays, month2Next } =
    findLatestTwoCompletedMonthsStartingWith30DayMonth(currentMonth);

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
      fullName: 'Other Shop Owner',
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
      fullName: 'Ramesh Primary Rider',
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
      fullName: 'Mahesh Temp Rider',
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
      ownerName: 'Other Shop Owner',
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
      fullName: 'Ramesh Primary Rider',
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
      fullName: 'Mahesh Temp Rider',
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
        canViewAssignedCustomerBalance: true,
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
    pricePaise: 6000, // ₹60 / L
    pricingQuantityBase: 1000,
    effectiveFromDate: `${shiftMonth(month1ThirtyDays, -2)}-01`,
    effectiveToDateExclusive: null,
    status: 'ACTIVE',
  });

  const obType = opts?.openingBalanceType ?? 'DUE';
  const obPaise = opts?.openingBalancePaise ?? 20000; // ₹200 opening due
  const obConsumed = opts?.openingBalanceConsumed ?? false;

  stores.customers.push(
    {
      _id: custMainId,
      shopId,
      customerCode: 'CUST-0001',
      fullName: 'Asha Kulkarni',
      mobile: '9822002201',
      addressLine1: '15 Bhandarkar Rd',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411004',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      routeId,
      assignedEmployeeId: emp1ProfileId,
      customerSince: `${shiftMonth(month1ThirtyDays, -1)}-01`,
      openingBalanceType: obType,
      openingBalancePaise: obPaise,
      openingBalanceConsumed: obConsumed,
      openingBalanceAsOfDate: `${month1ThirtyDays}-01`,
    },
    {
      _id: custShopBId,
      shopId: shopBId,
      customerCode: 'CUST-B001',
      fullName: 'Other Shop Buyer',
      mobile: '9822009901',
      addressLine1: '99 Other Lane',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      openingBalanceType: 'NONE',
      openingBalancePaise: 0,
      openingBalanceConsumed: false,
      openingBalanceAsOfDate: `${month1ThirtyDays}-01`,
    }
  );

  stores.customerStatusHistory.push({
    _id: new mongoose.Types.ObjectId(),
    shopId,
    customerId: custMainId,
    newStatus: 'ACTIVE',
    previousStatus: null,
    effectiveDate: `${shiftMonth(month1ThirtyDays, -1)}-01`,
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
    ownerId,
    emp1ProfileId: String(emp1ProfileId),
    emp2ProfileId: String(emp2ProfileId),
    productId,
    custMainId: String(custMainId),
    custShopBId: String(custShopBId),
    todayIst,
    month1ThirtyDays,
    month2Next,
    ownerAgent,
    ownerBAgent,
    emp1Agent,
    emp2Agent,
  };
}

function addDeliveredItem(params: {
  shopId: mongoose.Types.ObjectId;
  customerId: string | mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  deliveryDate: string;
  pricePaiseSnapshot?: number;
  qtyBase?: number;
  status?: 'DELIVERED' | 'CANCELLED' | 'PENDING';
  actualAmountPaise?: number;
  occurrenceKey?: string;
}) {
  const stopId = new mongoose.Types.ObjectId();
  const itemId = new mongoose.Types.ObjectId();
  const custObjId =
    typeof params.customerId === 'string'
      ? new mongoose.Types.ObjectId(params.customerId)
      : params.customerId;
  const status = params.status ?? 'DELIVERED';
  const qtyBase = params.qtyBase ?? 1000;
  const price = params.pricePaiseSnapshot ?? 6000;
  const actual =
    params.actualAmountPaise ??
    (status === 'DELIVERED' ? Math.round((qtyBase / 1000) * price) : 0);

  stores.deliveryStops.push({
    _id: stopId,
    shopId: params.shopId,
    customerId: custObjId,
    deliveryDate: params.deliveryDate,
    deliveryShift: 'MORNING',
    status,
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
    occurrenceKey:
      params.occurrenceKey ?? `occ-${String(custObjId)}-${params.deliveryDate}`,
    sourceType: 'RECURRING_SUBSCRIPTION',
    productNameSnapshot: 'Fresh Cow Milk',
    baseUnitSnapshot: 'ML',
    displayUnitSnapshot: 'L',
    pricingQuantityBaseSnapshot: 1000,
    pricingModeSnapshot: 'STANDARD_RATE',
    pricePaiseSnapshot: price,
    rateStatus: 'RESOLVED',
    scheduledQuantityBase: qtyBase,
    deliveredQuantityBase: status === 'DELIVERED' ? qtyBase : 0,
    actualAmountPaise: actual,
    status,
    billingLockStatus: 'UNLOCKED',
    lockedInvoiceId: null,
    version: 1,
  });
  return { stopId, itemId };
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

describe('Phase 6.2 — Gap Closure, End-to-End 30-Day Acceptance & Cash Movement Verification', () => {
  // Section 6.1: Actor-bound idempotency & cross-actor/cross-shop replay isolation
  it('enforces actor-bound financial idempotency: same actor replays or conflicts on mismatch, second actor or second shop cannot hijack replay', async () => {
    const {
      shopId,
      productId,
      custMainId,
      custShopBId,
      month1ThirtyDays,
      ownerAgent,
      ownerBAgent,
      emp1Agent,
    } = await seedPhase62Fixture({ openingBalanceType: 'NONE', openingBalancePaise: 0 });

    addDeliveredItem({
      shopId,
      customerId: custMainId,
      productId,
      deliveryDate: `${month1ThirtyDays}-05`,
    });

    await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        billingMonth: month1ThirtyDays,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'inv-actor-test',
      })
      .expect(201);

    const sharedOpId = 'shared-payment-op-123';
    // Actor 1 (emp1) collects ₹100
    const r1 = await emp1Agent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 10000,
        paymentMethod: 'CASH',
        operationId: sharedOpId,
      })
      .expect(201);

    // Same actor + identical payload replays the exact same payment
    const r1Replay = await emp1Agent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 10000,
        paymentMethod: 'CASH',
        operationId: sharedOpId,
      })
      .expect(201);
    expect(r1Replay.body.data.payment.paymentNumber).toBe(
      r1.body.data.payment.paymentNumber
    );

    // Same actor + different payload rejects with 409 IDEMPOTENCY_KEY_CONFLICT
    const r1Mismatch = await emp1Agent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 15000,
        paymentMethod: 'CASH',
        operationId: sharedOpId,
      })
      .expect(409);
    expect(r1Mismatch.body.error.code).toBe('IDEMPOTENCY_KEY_CONFLICT');

    // Actor 2 (shop owner) submitting the SAME operationId gets an independent payment (does NOT replay emp1's receipt)
    const r2 = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 10000,
        paymentMethod: 'CASH',
        operationId: sharedOpId,
      })
      .expect(201);
    expect(r2.body.data.payment.paymentNumber).not.toBe(
      r1.body.data.payment.paymentNumber
    );

    // Shop B using same operationId creates its own independent payment in Shop B
    const rShopB = await ownerBAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custShopBId,
        amountPaise: 10000,
        paymentMethod: 'CASH',
        operationId: sharedOpId,
      })
      .expect(201);
    expect(String(rShopB.body.data.payment.shopId)).not.toBe(String(shopId));
    expect(stores.customerPayments).toHaveLength(3);
  });

  // Section 6.2 & 6.3: Independent permissions + response leakage prevention + temporary replacement block
  it('enforces independent canCollectPayment & canViewAssignedCustomerBalance, hides balances from collect response when disabled, and blocks temporary riders from customer finance', async () => {
    const {
      shopId,
      emp1ProfileId,
      emp2ProfileId,
      custMainId,
      todayIst,
      emp1Agent,
      emp2Agent,
    } = await seedPhase62Fixture({
      openingBalanceType: 'DUE',
      openingBalancePaise: 20000,
      openingBalanceConsumed: true,
    });

    // Seed opening due ledger entry matching consumed=true
    stores.customerLedgerEntries.push({
      _id: new mongoose.Types.ObjectId(),
      shopId,
      customerId: new mongoose.Types.ObjectId(custMainId),
      entryNumber: 'LED-OPEN-01',
      entryType: 'OPENING_DUE',
      direction: 'DEBIT',
      amountPaise: 20000,
      currency: 'INR',
      businessDate: todayIst,
      postedAt: new Date(),
      sourceType: 'OPENING_BALANCE',
      sourceId: new mongoose.Types.ObjectId(custMainId),
      description: 'Opening due',
    });

    const emp1Doc = stores.employees.find((e) => String(e._id) === emp1ProfileId)!;
    const perms = emp1Doc.permissions as Record<string, boolean>;

    // Case A: canViewAssignedCustomerBalance = true, canCollectPayment = false
    perms.canViewAssignedCustomerBalance = true;
    perms.canCollectPayment = false;

    const balRes = await emp1Agent
      .get(`/api/employee/customers/${custMainId}/balance`)
      .expect(200);
    expect(balRes.body.data.balance.netBalancePaise).toBe(20000);

    await emp1Agent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 5000,
        paymentMethod: 'CASH',
        operationId: 'emp-perm-blocked-collect',
      })
      .expect(403);
    await emp1Agent.get('/api/employee/payments/collected-by-me').expect(403);

    // Case B: canCollectPayment = true, canViewAssignedCustomerBalance = false
    perms.canViewAssignedCustomerBalance = false;
    perms.canCollectPayment = true;

    await emp1Agent
      .get(`/api/employee/customers/${custMainId}/balance`)
      .expect(403);

    const collectNoBalanceRes = await emp1Agent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 5000,
        paymentMethod: 'CASH',
        operationId: 'emp-collect-nobal',
      })
      .expect(201);
    expect(collectNoBalanceRes.body.data.payment.amountPaise).toBe(5000);
    // Strict security: none of net balance or remaining-balance allocations leak
    expect(collectNoBalanceRes.body.data.customerNetBalancePaise).toBeUndefined();
    expect(collectNoBalanceRes.body.data.allocations).toBeUndefined();
    expect(collectNoBalanceRes.body.data.allocatedAmountPaise).toBeUndefined();
    expect(collectNoBalanceRes.body.data.unappliedAmountPaise).toBeUndefined();

    // Also on idempotent replay when canViewAssignedCustomerBalance=false, balance fields stay omitted!
    const collectReplayNoBalance = await emp1Agent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 5000,
        paymentMethod: 'CASH',
        operationId: 'emp-collect-nobal',
      })
      .expect(201);
    expect(collectReplayNoBalance.body.data.customerNetBalancePaise).toBeUndefined();
    expect(collectReplayNoBalance.body.data.allocations).toBeUndefined();

    const collectedList = await emp1Agent
      .get('/api/employee/payments/collected-by-me')
      .expect(200);
    expect(collectedList.body.data.items).toHaveLength(1);

    // Case C: Temporary coverage rider (emp2) with active TemporaryDeliveryAssignment -> blocked from custMain balance & payment collection
    stores.temporaryDeliveryAssignments.push({
      _id: new mongoose.Types.ObjectId(),
      shopId,
      originalEmployeeId: new mongoose.Types.ObjectId(emp1ProfileId),
      replacementEmployeeId: new mongoose.Types.ObjectId(emp2ProfileId),
      customerId: new mongoose.Types.ObjectId(custMainId),
      startDate: todayIst,
      endDateInclusive: todayIst,
      applicableShift: 'ALL_SHIFTS',
      status: 'ACTIVE',
      version: 1,
    });

    const tempBalBlocked = await emp2Agent
      .get(`/api/employee/customers/${custMainId}/balance`)
      .expect(403);
    expect(tempBalBlocked.body.error.code).toBe('CUSTOMER_NOT_ASSIGNED_TO_EMPLOYEE');

    const tempCollectBlocked = await emp2Agent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 5000,
        paymentMethod: 'CASH',
        operationId: 'temp-rider-blocked',
      })
      .expect(403);
    expect(tempCollectBlocked.body.error.code).toBe('CUSTOMER_NOT_ASSIGNED_TO_EMPLOYEE');
  });

  // Section 6.4, 6.5, 6.6, 6.7, 6.8: Default categories (all 14), cleared-cheque, bulk restart/retry, period close error gate, uninitialized OB block
  it('verifies 14 default expense categories, cleared-cheque rules, bulk job restart/retry durability, reconciliation blocking period close, and uninitialized opening balance guards', async () => {
    const { shopId, productId, custMainId, month1ThirtyDays, ownerAgent } =
      await seedPhase62Fixture({
        openingBalanceType: 'DUE',
        openingBalancePaise: 20000,
        openingBalanceConsumed: false,
      });

    addDeliveredItem({
      shopId,
      customerId: custMainId,
      productId,
      deliveryDate: `${month1ThirtyDays}-08`,
    });

    // Uninitialized opening balance blocks invoice generation, payments, refunds, and financial adjustments
    const invBlocked = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        billingMonth: month1ThirtyDays,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'ob-block-inv',
      })
      .expect(409);
    expect(invBlocked.body.error.code).toBe('OPENING_BALANCE_NOT_INITIALIZED');

    const payBlocked = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 1000,
        paymentMethod: 'CASH',
        operationId: 'ob-block-pay',
      })
      .expect(409);
    expect(payBlocked.body.error.code).toBe('OPENING_BALANCE_NOT_INITIALIZED');

    const refBlocked = await ownerAgent
      .post('/api/shop/customer-refunds')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 1000,
        refundMethod: 'CASH',
        reason: 'Uninitialized test',
        operationId: 'ob-block-ref',
      })
      .expect(409);
    expect(refBlocked.body.error.code).toBe('OPENING_BALANCE_NOT_INITIALIZED');

    const adjBlocked = await ownerAgent
      .post('/api/shop/financial-adjustments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        adjustmentKind: 'ADDITIONAL_CHARGE',
        direction: 'DEBIT',
        amountPaise: 1000,
        reason: 'Uninitialized test',
        operationId: 'ob-block-adj',
      })
      .expect(409);
    expect(adjBlocked.body.error.code).toBe('OPENING_BALANCE_NOT_INITIALIZED');

    // Initialize opening balances -> now succeeds
    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'ob-init-p62' })
      .expect(200);

    // Complete 14 default expense categories & semantic alias deduplication
    expect(DEFAULT_EXPENSE_CATEGORIES).toHaveLength(14);
    const catRes = await ownerAgent
      .post('/api/shop/expense-categories/initialize-defaults')
      .set('X-Requested-With', 'DailyDoodh')
      .expect(200);
    expect(catRes.body.data.items).toHaveLength(14);
    const createdNames = new Set(
      catRes.body.data.items.map((c: { name: string }) => c.name)
    );
    for (const defName of DEFAULT_EXPENSE_CATEGORIES) {
      expect(createdNames.has(defName)).toBe(true);
    }

    // Cleared-cheque-only validation: cheque without reference fails 400 across payments, refunds, expenses; with ref succeeds
    await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 5000,
        paymentMethod: 'CHEQUE',
        operationId: 'chq-noref-1',
      })
      .expect(400);

    const chqPayRes = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custMainId,
        amountPaise: 5000,
        paymentMethod: 'CHEQUE',
        referenceNumber: 'HDFC-CHQ-900123',
        operationId: 'chq-ok-1',
      })
      .expect(201);
    expect(chqPayRes.body.data.payment.paymentMethod).toBe('CHEQUE');
    expect(chqPayRes.body.data.payment.referenceNumber).toBe('HDFC-CHQ-900123');

    await ownerAgent
      .post('/api/shop/expenses')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expenseCategoryId: String(catRes.body.data.items[0]._id),
        amountPaise: 2000,
        paymentMethod: 'CHEQUE',
        operationId: 'exp-chq-noref',
      })
      .expect(400);

    // Bulk billing job crash-recovery / lease expiration + retry durability
    const cust2Id = new mongoose.Types.ObjectId();
    stores.customers.push({
      _id: cust2Id,
      shopId,
      customerCode: 'CUST-0002',
      fullName: 'Second Buyer',
      mobile: '9822002299',
      addressLine1: '16 Bhandarkar Rd',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411004',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      openingBalanceType: 'NONE',
      openingBalancePaise: 0,
      openingBalanceConsumed: false,
      openingBalanceAsOfDate: `${month1ThirtyDays}-01`,
    });
    const pendingStop = addDeliveredItem({
      shopId,
      customerId: cust2Id,
      productId,
      deliveryDate: `${month1ThirtyDays}-09`,
      status: 'PENDING',
    });

    // Run bulk with batch maxCustomers=1 -> custMain generated, cust2 remains PENDING -> PARTIAL
    const bulkStart = await ownerAgent
      .post('/api/shop/invoices/bulk-generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        billingMonth: month1ThirtyDays,
        maxCustomers: 1,
        operationId: 'bulk-durability-op',
      })
      .expect(201);
    const jobId = String(bulkStart.body.data.job._id);
    expect(bulkStart.body.data.job.status).toBe('PARTIAL');

    // Simulate active lease blocking concurrent retry (409 BULK_JOB_ALREADY_PROCESSING)
    const jobStoreDoc = stores.bulkBillingJobs.find((j) => String(j._id) === jobId)!;
    jobStoreDoc.status = 'PROCESSING';
    jobStoreDoc.processingLeaseExpiresAt = new Date(Date.now() + 120_000);
    const activeLeaseErr = await ownerAgent
      .post(`/api/shop/invoices/bulk-jobs/${jobId}/retry`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({})
      .expect(409);
    expect(activeLeaseErr.body.error.code).toBe('BULK_JOB_ALREADY_PROCESSING');

    // Simulate expired crashed worker lease -> retry claims job & marks cust2 FAILED while PENDING item remains
    jobStoreDoc.processingLeaseExpiresAt = new Date(Date.now() - 10_000);
    const retryPartial = await ownerAgent
      .post(`/api/shop/invoices/bulk-jobs/${jobId}/retry`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({})
      .expect(200);
    expect(retryPartial.body.data.job.generatedCount).toBe(1);
    expect(retryPartial.body.data.job.failedCount).toBe(1);

    // Resolve cust2's pending delivery -> retry completes cleanly with 0 duplicates on custMain
    const pStop = stores.deliveryStops.find((s) => String(s._id) === String(pendingStop.stopId))!;
    const pItem = stores.deliveryItems.find((i) => String(i._id) === String(pendingStop.itemId))!;
    pStop.status = 'DELIVERED';
    pItem.status = 'DELIVERED';
    pItem.deliveredQuantityBase = 1000;
    pItem.actualAmountPaise = 6000;

    const retryComplete = await ownerAgent
      .post(`/api/shop/invoices/bulk-jobs/${jobId}/retry`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({})
      .expect(200);
    expect(retryComplete.body.data.job.status).toBe('COMPLETED');
    expect(retryComplete.body.data.job.generatedCount).toBe(2);
    expect(retryComplete.body.data.job.failedCount).toBe(0);

    // Reconciliation error blocks billing period closure
    const balCache = stores.customerAccountBalances.find(
      (b) => String(b.customerId) === custMainId
    )!;
    balCache.netBalancePaise = 999999; // inject reconciliation error
    const closeBlocked = await ownerAgent
      .post(`/api/shop/billing-periods/${month1ThirtyDays}/close`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, notes: 'Should block on error' })
      .expect(409);
    expect(closeBlocked.body.error.code).toBe('RECONCILIATION_ERRORS_BLOCK_CLOSE');
  });

  // Sections 7 & 8: Exact 30-day End-to-End Financial Acceptance Scenario + Expenses & Cash Movement Verification
  it('passes complete Section 7 30-day financial lifecycle (Steps A-F with idempotency retries & reconciliation) and Section 8 expense/cash movement & reversals', async () => {
    const { shopId, productId, custMainId, month1ThirtyDays, month2Next, todayIst, ownerAgent } =
      await seedPhase62Fixture({
        openingBalanceType: 'DUE',
        openingBalancePaise: 20000, // ₹200 opening due
        openingBalanceConsumed: false,
      });

    // Initialize opening balance ₹200 due into ledger
    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, operationId: 'sec7-ob-init' })
      .expect(200);

    // Set up CustomerSubscription + Product rate ₹60/L, 1L/day across full 30-day completed month1ThirtyDays:
    // Days 1..30: 3 vacation days (days 5,6,7) + 1 non-overlapping shop holiday (day 15) = 26 DELIVERED days
    const vacationDays = new Set([5, 6, 7]);
    const holidayDay = 15;
    for (let d = 1; d <= 30; d += 1) {
      const dateStr = `${month1ThirtyDays}-${String(d).padStart(2, '0')}`;
      const isCancelled = vacationDays.has(d) || d === holidayDay;
      addDeliveredItem({
        shopId,
        customerId: custMainId,
        productId,
        deliveryDate: dateStr,
        pricePaiseSnapshot: 6000,
        qtyBase: 1000,
        status: isCancelled ? 'CANCELLED' : 'DELIVERED',
        actualAmountPaise: isCancelled ? 0 : 6000,
      });
    }

    const assertInvariantsHealthy = async () => {
      const [authSnap, reconRes] = await Promise.all([
        computeAuthoritativeCustomerAccount(shopId, custMainId),
        ownerAgent.get('/api/shop/finance/reconciliation').expect(200),
      ]);
      const cacheDoc = stores.customerAccountBalances.find(
        (b) => String(b.shopId) === String(shopId) && String(b.customerId) === custMainId
      );
      expect(authSnap.invariantsSatisfied).toBe(true);
      expect(cacheDoc).toBeDefined();
      expect(cacheDoc!.netBalancePaise).toBe(authSnap.netBalancePaise);
      expect(reconRes.body.data.healthy).toBe(true);
      expect(reconRes.body.data.summary.errorCount).toBe(0);
      return authSnap;
    };

    // STEP A: Generate month1ThirtyDays invoice -> 26 delivered litres * ₹60 = ₹1,560 (156,000 paise); total due ₹1,760 (176,000)
    const stepAPayload = {
      customerId: custMainId,
      billingMonth: month1ThirtyDays,
      invoiceType: 'REGULAR_MONTHLY',
      issueDate: addDaysToBusinessDate(
        getMonthCalendarRange(month1ThirtyDays).endDateExclusive,
        0
      ),
      operationId: 'sec7-step-a-inv1',
    };
    const resA = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send(stepAPayload)
      .expect(201);
    // Idempotent retry of Step A
    const retryA = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send(stepAPayload)
      .expect(201);
    expect(retryA.body.data.invoice.invoiceNumber).toBe(
      resA.body.data.invoice.invoiceNumber
    );
    expect(stores.invoices.filter((i) => i.invoiceStatus === 'POSTED')).toHaveLength(1);
    expect(resA.body.data.invoice.invoiceTotalPaise).toBe(156000);
    expect(resA.body.data.invoice.sourceDeliveryItemCount).toBe(26);
    expect(resA.body.data.invoice.previousOutstandingSnapshotPaise).toBe(20000);

    const inv1Id = String(resA.body.data.invoice._id);
    const snapA = await assertInvariantsHealthy();
    expect(snapA.netBalancePaise).toBe(176000);
    expect(snapA.openingDuesRemainingPaise).toBe(20000);
    expect(snapA.outstandingInvoicesPaise).toBe(156000);
    expect(snapA.unappliedAdvancePaise).toBe(0);

    // STEP B: Record partial payment ₹500 (50,000) -> clears ₹200 opening due + ₹300 against Inv1 -> ₹1,260 (126,000) due
    const stepBPayload = {
      customerId: custMainId,
      amountPaise: 50000,
      paymentDate: todayIst,
      paymentMethod: 'CASH',
      operationId: 'sec7-step-b-pay1',
    };
    const resB = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send(stepBPayload)
      .expect(201);
    const retryB = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send(stepBPayload)
      .expect(201);
    expect(retryB.body.data.payment.paymentNumber).toBe(
      resB.body.data.payment.paymentNumber
    );
    expect(stores.customerPayments).toHaveLength(1);

    const snapB = await assertInvariantsHealthy();
    expect(snapB.openingDuesRemainingPaise).toBe(0);
    expect(snapB.outstandingInvoicesPaise).toBe(126000);
    expect(snapB.netBalancePaise).toBe(126000);
    expect(snapB.unappliedAdvancePaise).toBe(0);

    // STEP C: Record payment ₹1,500 (150,000) -> settles Inv1 ₹1,260 -> ₹240 (24,000) unapplied advance, netBalance = -24,000
    const stepCPayload = {
      customerId: custMainId,
      amountPaise: 150000,
      paymentDate: todayIst,
      paymentMethod: 'UPI',
      referenceNumber: 'UTR-SEC7-1500',
      operationId: 'sec7-step-c-pay2',
    };
    const resC = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send(stepCPayload)
      .expect(201);
    const retryC = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send(stepCPayload)
      .expect(201);
    expect(retryC.body.data.payment.paymentNumber).toBe(
      resC.body.data.payment.paymentNumber
    );
    expect(stores.customerPayments).toHaveLength(2);

    const snapC = await assertInvariantsHealthy();
    expect(snapC.outstandingInvoicesPaise).toBe(0);
    expect(snapC.unappliedAdvancePaise).toBe(24000);
    expect(snapC.netBalancePaise).toBe(-24000);
    expect(snapC.invoiceBalances.find((i) => i.invoiceId === inv1Id)?.paymentStatus).toBe(
      'PAID'
    );

    // STEP D: Refund ₹100 (10,000) -> ₹140 (14,000) unapplied advance remains, netBalance = -14,000
    const stepDPayload = {
      customerId: custMainId,
      amountPaise: 10000,
      refundDate: todayIst,
      refundMethod: 'CASH',
      reason: 'Customer advance refund',
      operationId: 'sec7-step-d-ref1',
    };
    const resD = await ownerAgent
      .post('/api/shop/customer-refunds')
      .set('X-Requested-With', 'DailyDoodh')
      .send(stepDPayload)
      .expect(201);
    const retryD = await ownerAgent
      .post('/api/shop/customer-refunds')
      .set('X-Requested-With', 'DailyDoodh')
      .send(stepDPayload)
      .expect(201);
    expect(retryD.body.data.refund.refundNumber).toBe(
      resD.body.data.refund.refundNumber
    );
    expect(stores.customerRefunds).toHaveLength(1);

    const snapD = await assertInvariantsHealthy();
    expect(snapD.unappliedAdvancePaise).toBe(14000);
    expect(snapD.netBalancePaise).toBe(-14000);

    // STEP E: Post next-period ₹600 (60,000) invoice (10 days * 1L @ ₹60) -> auto-applies ₹140 advance -> ₹460 (46,000) due
    for (let d = 1; d <= 10; d += 1) {
      addDeliveredItem({
        shopId,
        customerId: custMainId,
        productId,
        deliveryDate: `${month2Next}-${String(d).padStart(2, '0')}`,
        pricePaiseSnapshot: 6000,
        qtyBase: 1000,
        status: 'DELIVERED',
        actualAmountPaise: 6000,
      });
    }
    const stepEPayload = {
      customerId: custMainId,
      billingMonth: month2Next,
      invoiceType: 'REGULAR_MONTHLY',
      issueDate: todayIst,
      operationId: 'sec7-step-e-inv2',
    };
    const resE = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send(stepEPayload)
      .expect(201);
    const retryE = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send(stepEPayload)
      .expect(201);
    expect(retryE.body.data.invoice.invoiceNumber).toBe(
      resE.body.data.invoice.invoiceNumber
    );
    expect(stores.invoices.filter((i) => i.invoiceStatus === 'POSTED')).toHaveLength(2);
    expect(resE.body.data.invoice.invoiceTotalPaise).toBe(60000);
    expect(resE.body.data.invoice.advanceAppliedPaiseAtIssue).toBe(14000);
    expect(resE.body.data.remainingAmountPaise).toBe(46000);

    const snapE = await assertInvariantsHealthy();
    expect(snapE.unappliedAdvancePaise).toBe(0);
    expect(snapE.outstandingInvoicesPaise).toBe(46000);
    expect(snapE.netBalancePaise).toBe(46000);

    // STEP F: Final payment ₹460 (46,000) -> netBalance = 0, unappliedAdvance = 0, outstandingInvoices = 0
    const stepFPayload = {
      customerId: custMainId,
      amountPaise: 46000,
      paymentDate: todayIst,
      paymentMethod: 'BANK_TRANSFER',
      referenceNumber: 'NEFT-FINAL-460',
      operationId: 'sec7-step-f-pay3',
    };
    const resF = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send(stepFPayload)
      .expect(201);
    const retryF = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send(stepFPayload)
      .expect(201);
    expect(retryF.body.data.payment.paymentNumber).toBe(
      resF.body.data.payment.paymentNumber
    );

    const snapF = await assertInvariantsHealthy();
    expect(snapF.netBalancePaise).toBe(0);
    expect(snapF.outstandingObligationsPaise).toBe(0);
    expect(snapF.unappliedAdvancePaise).toBe(0);
    expect(snapF.openingDuesOriginalPaise).toBe(20000);
    expect(snapF.totalPostedInvoiceChargesPaise).toBe(216000); // ₹1560 + ₹600
    expect(snapF.totalValidPaymentsPaise).toBe(246000); // ₹500 + ₹1500 + ₹460
    expect(snapF.totalRefundsPaise).toBe(10000); // ₹100
    // Verify FinancialAuditEvent captured every step without duplicates
    expect(stores.financialAuditEvents.length).toBeGreaterThanOrEqual(8);

    // -----------------------------------------------------------------------
    // SECTION 8: Expense & Cash Movement Verification on top of Section 7
    // Receipts: ₹2,460 (246,000), Refund: ₹100 (10,000)
    // Expenses: Milk Purchase ₹1,000 + Delivery Fuel ₹200 + Electricity ₹100 = ₹1,300 (130,000)
    // Expected netRecordedCashMovementPaise = 246,000 - 10,000 - 130,000 = 106,000 (₹1,060)
    // -----------------------------------------------------------------------
    const catsRes = await ownerAgent
      .post('/api/shop/expense-categories/initialize-defaults')
      .set('X-Requested-With', 'DailyDoodh')
      .expect(200);
    const catByName = new Map<string, string>(
      catsRes.body.data.items.map((c: { _id: string; name: string }) => [c.name, String(c._id)])
    );

    const exp1 = await ownerAgent
      .post('/api/shop/expenses')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expenseCategoryId: catByName.get('Milk Purchase'),
        amountPaise: 100000,
        expenseDate: todayIst,
        paymentMethod: 'CASH',
        vendorName: 'Katyani Farms',
        operationId: 'sec8-exp-milk',
      })
      .expect(201);

    await ownerAgent
      .post('/api/shop/expenses')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expenseCategoryId: catByName.get('Delivery Fuel'),
        amountPaise: 20000,
        expenseDate: todayIst,
        paymentMethod: 'UPI',
        referenceNumber: 'FUEL-UTR-01',
        operationId: 'sec8-exp-fuel',
      })
      .expect(201);

    await ownerAgent
      .post('/api/shop/expenses')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expenseCategoryId: catByName.get('Electricity'),
        amountPaise: 10000,
        expenseDate: todayIst,
        paymentMethod: 'BANK_TRANSFER',
        referenceNumber: 'MSEDCL-01',
        operationId: 'sec8-exp-elec',
      })
      .expect(201);

    const [cashRep, dashRep] = await Promise.all([
      ownerAgent
        .get(`/api/shop/reports/cash-movement?fromDate=${todayIst}&toDate=${todayIst}`)
        .expect(200),
      ownerAgent
        .get(`/api/shop/finance/dashboard?month=${todayIst.slice(0, 7)}`)
        .expect(200),
    ]);

    expect(cashRep.body.data.summary.totalInflowPaise).toBe(246000);
    expect(cashRep.body.data.summary.totalRefundsOutflowPaise).toBe(10000);
    expect(cashRep.body.data.summary.totalExpensesOutflowPaise).toBe(130000);
    expect(cashRep.body.data.summary.netRecordedCashMovementPaise).toBe(106000);
    // Must explicitly clarify it is not net profit and never emit netProfit labels
    expect(cashRep.body.data.historyNote).toContain('It is not net profit.');
    expect(JSON.stringify(cashRep.body.data)).not.toMatch(/netProfit|grossProfit|profitMargin/i);
    expect(dashRep.body.data.metrics.netRecordedCashMovementPaise).toBe(106000);
    expect(dashRep.body.data.metrics.monthCollectedAmountPaise).toBe(246000);
    expect(dashRep.body.data.metrics.monthExpensesTotalPaise).toBe(130000);
    expect(dashRep.body.data.metrics.monthRefundsTotalPaise).toBe(10000);

    // Verify Expense Reversal excludes reversed expense from cash movement & expense report
    const exp1Id = String(exp1.body.data.expense._id);
    await ownerAgent
      .post(`/api/shop/expenses/${exp1Id}/reverse`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expectedVersion: 1,
        confirm: true,
        reason: 'Wrong amount entered',
        operationId: 'sec8-rev-exp1',
      })
      .expect(200);

    const cashAfterExpRev = await ownerAgent
      .get(`/api/shop/reports/cash-movement?fromDate=${todayIst}&toDate=${todayIst}`)
      .expect(200);
    expect(cashAfterExpRev.body.data.summary.totalExpensesOutflowPaise).toBe(30000); // ₹200 + ₹100
    expect(cashAfterExpRev.body.data.summary.netRecordedCashMovementPaise).toBe(206000); // 246000 - 10000 - 30000

    // Verify Payment Reversal restores customer due on Invoice 2, excludes payment from cash inflow, & stays reconciled
    const pay3Id = String(resF.body.data.payment._id);
    const revPayRes = await ownerAgent
      .post(`/api/shop/payments/${pay3Id}/reverse`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expectedVersion: 1,
        confirm: true,
        reason: 'Bank transfer bounced',
        operationId: 'sec8-rev-pay3',
      })
      .expect(200);
    expect(revPayRes.body.data.customerNetBalancePaise).toBe(46000);

    const cashAfterPayRev = await ownerAgent
      .get(`/api/shop/reports/cash-movement?fromDate=${todayIst}&toDate=${todayIst}`)
      .expect(200);
    expect(cashAfterPayRev.body.data.summary.totalInflowPaise).toBe(200000); // ₹500 + ₹1,500
    expect(cashAfterPayRev.body.data.summary.netRecordedCashMovementPaise).toBe(160000); // 200000 - 10000 - 30000

    const snapFinal = await assertInvariantsHealthy();
    expect(snapFinal.netBalancePaise).toBe(46000);
    expect(snapFinal.outstandingInvoicesPaise).toBe(46000);
  });
});
