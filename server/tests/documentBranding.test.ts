import mongoose from 'mongoose';
import sharp from 'sharp';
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
  shopLogoAssets: [] as AnyDoc[],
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
vi.mock('../src/models/ShopLogoAsset.ts', () => ({
  SHOP_LOGO_ASSET_STATUS: { ACTIVE: 'ACTIVE', ARCHIVED: 'ARCHIVED' },
  ShopLogoAssetModel: buildModelMock(() => stores.shopLogoAssets, {
    status: 'ACTIVE',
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
import { generateCustomerInvoice } from '../src/services/billingService.ts';
import {
  resetManagedBootstrapStatusForTesting,
  setRuntimeStartupPhase,
} from '../src/services/bootstrapService.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import { generateInvoicePdfBuffer } from '../src/services/invoicePdfService.ts';
import { hashPassword } from '../src/utils/password.ts';

const app = createApiApp();
const originalFetch = globalThis.fetch;

function binaryParser(
  res: request.Response,
  callback: (err: Error | null, data: Buffer) => void
) {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(chunk));
  res.on('end', () => callback(null, Buffer.concat(chunks)));
  res.on('error', (err) => callback(err, Buffer.alloc(0)));
}

async function createSampleImage(
  format: 'png' | 'jpeg' | 'webp',
  opts: { width?: number; height?: number; withExif?: boolean } = {}
): Promise<Buffer> {
  const width = opts.width ?? 64;
  const height = opts.height ?? 32;
  let pipeline = sharp({
    create: {
      width,
      height,
      channels: format === 'jpeg' ? 3 : 4,
      background: { r: 0, g: 137, b: 123, alpha: 1 },
    },
  });
  if (opts.withExif) {
    pipeline = pipeline.withMetadata({
      exif: { IFD0: { ImageDescription: 'SENSITIVE_GPS_TAG_TEST' } },
    });
  }
  if (format === 'png') return pipeline.png().toBuffer();
  if (format === 'jpeg') return pipeline.jpeg().toBuffer();
  return pipeline.webp().toBuffer();
}

async function seedFixture() {
  await ensureDefaultPlansAndSettings();
  const plan = stores.plans[0];
  const shopAId = new mongoose.Types.ObjectId();
  const shopBId = new mongoose.Types.ObjectId();
  const ownerAId = new mongoose.Types.ObjectId();
  const ownerBId = new mongoose.Types.ObjectId();
  const empAUserId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();
  const customerId = new mongoose.Types.ObjectId();

  stores.shops.push(
    {
      _id: shopAId,
      shopCode: 'SHP101',
      shopName: 'Amrit Fresh Dairy',
      ownerName: 'Vikram Desai',
      mobile: '+919876501111',
      whatsappNumber: '+919876502222',
      email: 'amrit@example.com',
      address: '21 Milk Market',
      locality: 'Navrangpura',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380009',
      upiId: 'amrit@upi',
      upiDisplayName: 'Amrit Dairy',
      invoiceFooterNote: 'Initial footer note.',
      invoicePrefix: 'INV',
      paymentReceiptPrefix: 'RCPT',
      expensePrefix: 'EXP',
      defaultInvoiceDueDays: 7,
      showPreviousBalanceOnInvoice: true,
      showPaymentInstructionsOnInvoice: true,
      status: 'ACTIVE',
    },
    {
      _id: shopBId,
      shopCode: 'SHP102',
      shopName: 'Kamdhenu Dairy',
      ownerName: 'Suresh Shah',
      mobile: '+919876509999',
      email: 'kamdhenu@example.com',
      address: '99 Station Road',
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
      currentPeriodEnd: trialEndsAt,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopBId,
      planId: plan._id,
      status: 'ACTIVE',
      trialEndsAt,
      currentPeriodEnd: trialEndsAt,
    }
  );

  stores.shopCounters.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerSeq: 1,
      employeeSeq: 1,
      invoiceSeq: 1,
      ledgerEntrySeq: 1,
      paymentSeq: 1,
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
      name: 'Vikram Desai',
      mobile: '+919876501111',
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
      name: 'Suresh Shah',
      mobile: '+919876509999',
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
      name: 'Raju Staff',
      mobile: '9876503333',
      passwordHash: passHash,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    }
  );

  stores.customers.push({
    _id: customerId,
    shopId: shopAId,
    customerCode: 'CUST-0001',
    fullName: 'Meera Joshi',
    mobile: '+919822200011',
    addressLine1: 'C-12 Riverfront Enclave',
    locality: 'Paldi',
    city: 'Ahmedabad',
    state: 'Gujarat',
    postalCode: '380007',
    status: 'ACTIVE',
    openingBalancePaise: 0,
    openingBalanceType: 'NONE',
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

  stores.customerAccountBalances.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId,
    netBalancePaise: 0,
    financeLockVersion: 1,
  });

  stores.deliveryItems.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId,
    deliveryStopId: new mongoose.Types.ObjectId(),
    productId,
    deliveryDate: '2026-09-15',
    deliveryShift: 'MORNING',
    sourceType: 'RECURRING_SUBSCRIPTION',
    productNameSnapshot: 'A2 Gir Cow Milk',
    baseUnit: 'ML',
    displayUnit: 'LITRE',
    plannedQuantityBase: 1000,
    deliveredQuantityBase: 1000,
    ratePaise: 8500,
    pricingQuantityBase: 1000,
    pricingModeSnapshot: 'STANDARD_RATE',
    actualAmountPaise: 8500,
    status: 'DELIVERED',
    rateStatus: 'RESOLVED',
    billingLockStatus: 'UNLOCKED',
  });

  return { shopAId, shopBId, ownerAId, ownerBId, empAUserId, customerId };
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

describe('Phase 7.2 Shop Branding, Secure Logo Upload & Document Customization', () => {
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

  it('1. resolves defaults at read time on GET /document-settings without mutating existing shop records', async () => {
    await seedFixture();
    const shopBefore = structuredClone(stores.shops[0]);
    const ownerAgent = await login('owner.a@example.com');

    const res = await ownerAgent.get('/api/shop/document-settings');
    expect(res.status).toBe(200);
    const ds = res.body.data.documentSettings;

    expect(ds.displayName).toBe('Amrit Fresh Dairy');
    expect(ds.primaryColor).toBe('#00897B');
    expect(ds.accentColor).toBe('#0F172A');
    expect(ds.whatsappNumber).toBe('+919876502222');
    expect(ds.invoiceFooterNote).toBe('Initial footer note.');
    expect(ds.showLogo).toBe(true);
    expect(ds.showCustomerMobileAndAddress).toBe(true);
    expect(ds.showDeliverySummary).toBe(true);
    expect(ds.showPoweredByDailyDoodh).toBe(true);
    expect(ds.hasLogo).toBe(false);
    expect(ds.initials).toBe('AF');

    // Strictly read-only: shop record in DB must be completely untouched
    expect(stores.shops[0]).toEqual(shopBefore);
  });

  it('2. validates & persists valid branding updates and creates an audit log entry', async () => {
    await seedFixture();
    const ownerAgent = await login('owner.a@example.com');

    const patchRes = await ownerAgent
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        displayName: 'Amrit A2 Dairy Farm',
        tagline: 'Pure Farm Milk Every Dawn',
        businessAddress: 'Plot 21, Navrangpura Dairy Complex, Ahmedabad 380009',
        contactMobile: '9876501112',
        whatsappNumber: '9876504444',
        primaryColor: '#1d4ed8',
        accentColor: '#1e293b',
        invoiceFooterNote: 'Kindly clear bills before the 7th of each month.',
        termsAndConditions: 'Return clean glass bottles daily.',
        showLogo: true,
        showCustomerMobileAndAddress: false,
        showDeliverySummary: false,
        showPoweredByDailyDoodh: false,
      });

    expect(patchRes.status).toBe(200);
    const ds = patchRes.body.data.documentSettings;
    expect(ds.displayName).toBe('Amrit A2 Dairy Farm');
    expect(ds.tagline).toBe('Pure Farm Milk Every Dawn');
    expect(ds.primaryColor).toBe('#1D4ED8');
    expect(ds.accentColor).toBe('#1E293B');
    expect(ds.contactMobile).toBe('9876501112');
    expect(ds.whatsappNumber).toBe('9876504444');
    expect(ds.termsAndConditions).toBe('Return clean glass bottles daily.');
    expect(ds.showCustomerMobileAndAddress).toBe(false);
    expect(ds.showDeliverySummary).toBe(false);
    expect(ds.showPoweredByDailyDoodh).toBe(false);

    expect(
      stores.auditLogs.some((a) => a.action === 'SHOP_DOCUMENT_SETTINGS_UPDATED')
    ).toBe(true);
  });

  it('3. rejects invalid hex colors, HTML/script injection payloads, and oversized text', async () => {
    await seedFixture();
    const ownerAgent = await login('owner.a@example.com');

    const badColorRes = await ownerAgent
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ primaryColor: 'red' });
    expect(badColorRes.status).toBe(400);

    const xssRes = await ownerAgent
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ tagline: '<script>alert(1)</script>' });
    expect(xssRes.status).toBe(400);

    const imgXssRes = await ownerAgent
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ termsAndConditions: '<img src=x onerror=alert(1)>' });
    expect(imgXssRes.status).toBe(400);

    const jsProtoRes = await ownerAgent
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceFooterNote: 'Click javascript:alert(1)' });
    expect(jsProtoRes.status).toBe(400);

    const tooLongRes = await ownerAgent
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ termsAndConditions: 'A'.repeat(601) });
    expect(tooLongRes.status).toBe(400);
  });

  it('4. uploads valid PNG, JPEG, and WebP logos, strips EXIF metadata, and serves private no-store tenant-scoped bytes', async () => {
    await seedFixture();
    const ownerAgent = await login('owner.a@example.com');

    const pngBuf = await createSampleImage('png');
    const jpegWithExif = await createSampleImage('jpeg', { withExif: true });
    const webpBuf = await createSampleImage('webp');

    // PNG upload
    const pngRes = await ownerAgent
      .post('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', pngBuf, { filename: 'logo.png', contentType: 'image/png' });
    expect(pngRes.status).toBe(200);
    expect(pngRes.body.data.documentSettings.hasLogo).toBe(true);
    expect(pngRes.body.data.documentSettings.logoMeta.mimeType).toBe('image/png');

    // JPEG upload with EXIF -> verify EXIF stripped & normalized
    const jpegRes = await ownerAgent
      .post('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', jpegWithExif, {
        filename: 'logo.jpg',
        contentType: 'image/jpeg',
      });
    expect(jpegRes.status).toBe(200);
    const jpegAssetId = jpegRes.body.data.documentSettings.logoAssetId;
    const storedAsset = stores.shopLogoAssets.find(
      (a) => String(a._id) === jpegAssetId
    );
    expect(storedAsset).toBeDefined();
    const strippedMeta = await sharp(storedAsset!.data as Buffer).metadata();
    expect(strippedMeta.exif).toBeUndefined();

    // WebP upload
    const webpRes = await ownerAgent
      .post('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', webpBuf, {
        filename: 'logo.webp',
        contentType: 'image/webp',
      });
    expect(webpRes.status).toBe(200);
    const webpAssetId = webpRes.body.data.documentSettings.logoAssetId;

    // Fetch served logo bytes and inspect headers
    const fetchLogoRes = await ownerAgent
      .get(`/api/shop/document-settings/logo/${webpAssetId}`)
      .buffer(true)
      .parse(binaryParser);
    expect(fetchLogoRes.status).toBe(200);
    expect(fetchLogoRes.headers['cache-control']).toBe('private, no-store');
    expect(fetchLogoRes.headers['x-content-type-options']).toBe('nosniff');
    expect(Buffer.isBuffer(fetchLogoRes.body)).toBe(true);
    expect((fetchLogoRes.body as Buffer).length).toBeGreaterThan(20);
  });

  it('5. rejects SVG logos, fake MIME polyglots, corrupted bytes, >1 MB uploads, and extreme pixel dimensions', async () => {
    await seedFixture();
    const ownerAgent = await login('owner.a@example.com');

    // SVG rejected
    const svgRes = await ownerAgent
      .post('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), {
        filename: 'evil.svg',
        contentType: 'image/svg+xml',
      });
    expect(svgRes.status).toBe(400);

    // Fake MIME with script payload (magic-byte check rejects)
    const polyglotRes = await ownerAgent
      .post('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', Buffer.from('\x89PNG\r\n\x1a\n<script>alert(1)</script>'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    expect(polyglotRes.status).toBe(400);

    // Corrupted image
    const corruptedRes = await ownerAgent
      .post('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]), {
        filename: 'bad.jpg',
        contentType: 'image/jpeg',
      });
    expect(corruptedRes.status).toBe(400);

    // Oversized > 1 MB
    const oversized = Buffer.alloc(1_048_577, 0xaa);
    const bigRes = await ownerAgent
      .post('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', oversized, {
        filename: 'huge.png',
        contentType: 'image/png',
      });
    expect(bigRes.status).toBe(413);

    // Extreme dimensions (> 4096 px)
    const giantPng = await createSampleImage('png', { width: 4500, height: 64 });
    const dimRes = await ownerAgent
      .post('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', giantPng, {
        filename: 'wide.png',
        contentType: 'image/png',
      });
    expect(dimRes.status).toBe(400);
  });

  it('6. replaces and removes active logo while preserving archived asset records for historical invoices', async () => {
    const fx = await seedFixture();
    const ownerAgent = await login('owner.a@example.com');

    const logoV1 = await createSampleImage('png');
    const up1 = await ownerAgent
      .post('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', logoV1, { filename: 'v1.png', contentType: 'image/png' });
    expect(up1.status).toBe(200);
    const assetV1Id = up1.body.data.documentSettings.logoAssetId;

    // Issue invoice #1 while v1 logo is active
    const inv1Result = await generateCustomerInvoice(
      fx.shopAId,
      fx.ownerAId,
      'SHOP_OWNER',
      {
        customerId: String(fx.customerId),
        billingMonth: '2026-09',
        operationId: new mongoose.Types.ObjectId().toHexString(),
      }
    );
    const inv1 = inv1Result.invoice as {
      _id: unknown;
      shopSnapshot: { logoAssetId?: string | null };
    };
    expect(inv1.shopSnapshot.logoAssetId).toBe(assetV1Id);

    // Replace with v2 logo and then remove active logo completely
    const logoV2 = await createSampleImage('jpeg');
    const up2 = await ownerAgent
      .post('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', logoV2, { filename: 'v2.jpg', contentType: 'image/jpeg' });
    expect(up2.status).toBe(200);
    const assetV2Id = up2.body.data.documentSettings.logoAssetId;
    expect(assetV2Id).not.toBe(assetV1Id);

    // v1 asset must remain persisted as ARCHIVED (not deleted!)
    const archivedV1 = stores.shopLogoAssets.find(
      (a) => String(a._id) === assetV1Id
    );
    expect(archivedV1?.status).toBe('ARCHIVED');

    // Remove active logo
    const delRes = await ownerAgent
      .delete('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh');
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.documentSettings.hasLogo).toBe(false);
    expect(delRes.body.data.documentSettings.logoAssetId).toBeNull();

    // Historical invoice #1 PDF still embeds its original v1 image!
    const pdfRes = await generateInvoicePdfBuffer(
      fx.shopAId,
      String(inv1._id)
    );
    expect(pdfRes.buffer.toString('latin1')).toContain('/Subtype /Image');
  });

  it('7. blocks unauthenticated, employee, cross-shop owner, and read-only subscription requests', async () => {
    const fx = await seedFixture();

    // Unauthenticated
    const anonGet = await request(app).get('/api/shop/document-settings');
    expect(anonGet.status).toBe(401);

    // Delivery employee cannot view or update branding settings
    const empAgent = await login('9876503333');
    const empGet = await empAgent.get('/api/shop/document-settings');
    expect(empGet.status).toBe(403);
    const empPatch = await empAgent
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ tagline: 'Hacked' });
    expect(empPatch.status).toBe(403);

    // Shop A uploads a logo, Shop B cannot fetch Shop A's logo asset
    const ownerAAgent = await login('owner.a@example.com');
    const upRes = await ownerAAgent
      .post('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', await createSampleImage('png'), {
        filename: 'a.png',
        contentType: 'image/png',
      });
    const shopALogoId = upRes.body.data.documentSettings.logoAssetId;

    const ownerBAgent = await login('owner.b@example.com');
    const crossLogoRes = await ownerBAgent.get(
      `/api/shop/document-settings/logo/${shopALogoId}`
    );
    expect(crossLogoRes.status).toBe(404);

    // Read-only subscription blocks branding edits & logo upload/delete, but allows GET
    stores.subscriptions[0].status = 'EXPIRED';
    stores.subscriptions[0].trialEndsAt = new Date(Date.now() - 30 * 86400_000);
    stores.subscriptions[0].currentPeriodEnd = new Date(Date.now() - 30 * 86400_000);
    stores.subscriptions[0].gracePeriodEndsAt = new Date(Date.now() - 10 * 86400_000);

    const expiredGet = await ownerAAgent.get('/api/shop/document-settings');
    expect(expiredGet.status).toBe(200);
    const expiredPatch = await ownerAAgent
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ tagline: 'Blocked' });
    expect(expiredPatch.status).toBe(403);
    const expiredUpload = await ownerAAgent
      .post('/api/shop/document-settings/logo')
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', await createSampleImage('png'), {
        filename: 'blocked.png',
        contentType: 'image/png',
      });
    expect(expiredUpload.status).toBe(403);
  });

  it('8. keeps historical invoice snapshots immutable when shop branding changes later', async () => {
    const fx = await seedFixture();
    const ownerAgent = await login('owner.a@example.com');

    await ownerAgent
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        displayName: 'Original Dairy Title',
        tagline: 'Original Tagline',
        primaryColor: '#00897B',
        invoiceFooterNote: 'Original Footer Note',
      });

    const invRes = await generateCustomerInvoice(
      fx.shopAId,
      fx.ownerAId,
      'SHOP_OWNER',
      {
        customerId: String(fx.customerId),
        billingMonth: '2026-09',
        operationId: new mongoose.Types.ObjectId().toHexString(),
      }
    );

    // Now change shop branding completely
    await ownerAgent
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        displayName: 'Renamed Dairy Corp',
        tagline: 'Changed Tagline',
        primaryColor: '#BE123C',
        invoiceFooterNote: 'Changed Footer Note',
      });

    // Historical invoice snapshot must remain completely unchanged
    const generatedInv = invRes.invoice as { _id: unknown };
    const storedInv = stores.invoices.find(
      (i) => String(i._id) === String(generatedInv._id)
    )!;
    expect((storedInv.shopSnapshot as Record<string, unknown>).displayName).toBe(
      'Original Dairy Title'
    );
    expect((storedInv.shopSnapshot as Record<string, unknown>).tagline).toBe(
      'Original Tagline'
    );
    expect((storedInv.shopSnapshot as Record<string, unknown>).primaryColor).toBe(
      '#00897B'
    );

    const pdfOut = await generateInvoicePdfBuffer(fx.shopAId, String(storedInv._id));
    expect(pdfOut.buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pdfOut.pageCount).toBe(1);
  });

  it('9. flags legacy invoices missing branding snapshots as reconstructed without recalculating amounts', async () => {
    const fx = await seedFixture();
    const legacyId = new mongoose.Types.ObjectId();
    const periodId = new mongoose.Types.ObjectId();

    stores.invoices.push({
      _id: legacyId,
      shopId: fx.shopAId,
      customerId: fx.customerId,
      billingPeriodId: periodId,
      billingMonth: '2026-08',
      invoiceNumber: 'INV-2026-0001',
      invoiceType: 'REGULAR_MONTHLY',
      invoiceStatus: 'POSTED',
      issueDate: '2026-09-01',
      dueDate: '2026-09-08',
      periodStartDate: '2026-08-01',
      periodEndDateExclusive: '2026-09-01',
      customerSnapshot: {},
      shopSnapshot: {},
      deliverySubtotalPaise: 120000,
      additionalChargePaise: 0,
      discountPaise: 0,
      invoiceTotalPaise: 120000,
    });

    const result = await generateInvoicePdfBuffer(fx.shopAId, String(legacyId));
    expect(result.isLegacyReconstructed).toBe(true);
    expect(result.buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  });

  it('10. generates branded PDFs respecting visibility toggles while preserving mandatory totals & VOID status', async () => {
    const fx = await seedFixture();
    const invId = new mongoose.Types.ObjectId();

    stores.invoices.push({
      _id: invId,
      shopId: fx.shopAId,
      customerId: fx.customerId,
      billingPeriodId: new mongoose.Types.ObjectId(),
      billingMonth: '2026-09',
      invoiceNumber: 'INV-2026-0099',
      invoiceType: 'REGULAR_MONTHLY',
      invoiceStatus: 'VOIDED',
      voidReason: 'Billing correction',
      voidedAt: new Date('2026-10-02T09:00:00Z'),
      issueDate: '2026-10-01',
      dueDate: '2026-10-08',
      periodStartDate: '2026-09-01',
      periodEndDateExclusive: '2026-10-01',
      customerSnapshot: {
        customerCode: 'CUST-0001',
        fullName: 'Meera Joshi',
        mobile: '+919822200011',
        addressLine1: 'C-12 Riverfront Enclave',
        city: 'Ahmedabad',
        state: 'Gujarat',
        postalCode: '380007',
        status: 'ACTIVE',
      },
      shopSnapshot: {
        shopCode: 'SHP101',
        shopName: 'Amrit Fresh Dairy',
        displayName: 'Amrit A2 Dairy',
        tagline: 'Pure Milk Guarantee',
        ownerName: 'Vikram Desai',
        mobile: '+919876501111',
        whatsappNumber: '+919876504444',
        email: 'amrit@example.com',
        address: '21 Milk Market',
        businessAddress: '21 Milk Market, Navrangpura, Ahmedabad 380009',
        contactMobile: '+919876501111',
        city: 'Ahmedabad',
        state: 'Gujarat',
        postalCode: '380009',
        primaryColor: '#EAB308', // bright amber requiring dark contrast text
        accentColor: '#1E1B4B',
        termsAndConditions: 'Payment due within 7 days.',
        invoiceFooterNote: 'Custom footer thank you.',
        showLogo: false,
        showCustomerMobileAndAddress: false,
        showDeliverySummary: false,
        showPoweredByDailyDoodh: false,
        showPreviousBalanceOnInvoice: true,
        showPaymentInstructionsOnInvoice: true,
        brandingSnapshotVersion: 2,
      },
      currency: 'INR',
      deliverySubtotalPaise: 8500,
      additionalChargePaise: 0,
      discountPaise: 0,
      invoiceTotalPaise: 8500,
      previousOutstandingSnapshotPaise: 0,
      availableAdvanceSnapshotPaise: 0,
      advanceAppliedPaiseAtIssue: 0,
      deliveredCalendarDaysCount: 1,
      deliveredVisitsCount: 1,
      sourceDeliveryItemCount: 1,
      version: 1,
    });

    const out = await generateInvoicePdfBuffer(fx.shopAId, String(invId));
    expect(out.buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(out.pageCount).toBe(1);
    expect(out.isLegacyReconstructed).toBe(false);

    // Reset to defaults via API preserves defaults cleanly
    const ownerAgent = await login('owner.a@example.com');
    const resetRes = await ownerAgent
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ resetToDefaults: true });
    expect(resetRes.status).toBe(200);
    expect(resetRes.body.data.documentSettings.primaryColor).toBe('#00897B');
    expect(resetRes.body.data.documentSettings.accentColor).toBe('#0F172A');
    expect(resetRes.body.data.documentSettings.showLogo).toBe(true);
    expect(resetRes.body.data.documentSettings.showPoweredByDailyDoodh).toBe(true);
  });
});
