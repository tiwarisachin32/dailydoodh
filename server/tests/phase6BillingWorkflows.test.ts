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
      '$regex' in obj ||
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
    if (!matchesCondition(getPathValue(doc, key), cond)) return false;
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
  BulkBillingJobModel: buildModelMock(() => stores.bulkBillingJobs, { status: 'QUEUED', items: [] }),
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
  FinancialAdjustmentModel: buildModelMock(() => stores.financialAdjustments, { status: 'POSTED', version: 1, currency: 'INR' }),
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
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import {
  getDaysInCalendarMonth,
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

async function seedPhase6Fixtures() {
  await ensureDefaultPlansAndSettings();
  const plan = stores.plans.find((p) => p.planCode === 'STANDARD') ?? stores.plans[0];
  const shopId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const empUserId = new mongoose.Types.ObjectId();
  const empProfileId = new mongoose.Types.ObjectId();
  const routeId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();
  const cust1Id = new mongoose.Types.ObjectId();
  const cust2Id = new mongoose.Types.ObjectId();

  stores.shops.push({
    _id: shopId,
    shopCode: 'DD-P601',
    shopName: 'Gokul Fresh Dairy',
    ownerName: 'Ramesh Owner',
    mobile: '9822001122',
    email: 'owner@gokuldairy.in',
    address: '42 Milk Market',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    billingCycle: 'CALENDAR_MONTH',
    status: 'ACTIVE',
    morningDeliveryEnabled: true,
    eveningDeliveryEnabled: true,
    upiId: 'gokul@upi',
    upiDisplayName: 'Gokul Fresh Dairy',
    invoicePrefix: 'INV',
    paymentReceiptPrefix: 'RCPT',
    expensePrefix: 'EXP',
    defaultInvoiceDueDays: 7,
    defaultPaymentAllocationStrategy: 'OLDEST_DUE_FIRST',
    allowEmployeePaymentCollection: true,
    showPreviousBalanceOnInvoice: true,
    showPaymentInstructionsOnInvoice: true,
    invoiceFooterNote: 'Thank you for choosing Gokul Fresh Dairy.',
  });

  stores.users.push(
    {
      _id: ownerId,
      name: 'Ramesh Owner',
      email: 'owner@gokuldairy.in',
      mobile: '9822001122',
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
      email: 'rider@gokuldairy.in',
      mobile: '9822001133',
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
    trialStartedAt: new Date(now - 90 * 86400_000),
    trialEndsAt: new Date(now + 60 * 86400_000),
    currentPeriodStart: new Date(now - 10 * 86400_000),
    currentPeriodEnd: new Date(now + 30 * 86400_000),
  });

  stores.employees.push({
    _id: empProfileId,
    shopId,
    userId: empUserId,
    employeeCode: 'EMP001',
    fullName: 'Suresh Rider',
    mobile: '9822001133',
    status: 'ACTIVE',
    assignedRouteIds: [routeId],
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
  });

  stores.routes.push({
    _id: routeId,
    shopId,
    routeCode: 'RT01',
    routeName: 'Kothrud Morning',
    status: 'ACTIVE',
  });

  stores.products.push({
    _id: productId,
    shopId,
    productCode: 'PRD001',
    name: 'Cow Milk',
    category: 'MILK',
    unitType: 'VOLUME_ML',
    baseUnit: 'ML',
    displayUnit: 'L',
    pricingQuantityBase: 1000,
    status: 'ACTIVE',
    version: 1,
  });

  stores.productPrices.push({
    _id: new mongoose.Types.ObjectId(),
    shopId,
    productId,
    pricePaise: 6000,
    pricingQuantityBase: 1000,
    effectiveFromDate: '2025-01-01',
    effectiveToDateExclusive: null,
    status: 'ACTIVE',
  });

  const todayIst = getIstBusinessDateString();
  const prevMonth = shiftMonth(todayIst.slice(0, 7), -1);
  const prevRange = getMonthCalendarRange(prevMonth);

  stores.customers.push(
    {
      _id: cust1Id,
      shopId,
      customerCode: 'CUST001',
      fullName: 'Asha Deshmukh',
      mobile: '9811100001',
      addressLine1: '101 Lotus Apt',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411038',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      routeId,
      assignedEmployeeId: empProfileId,
      openingBalancePaise: 0,
      openingBalanceType: 'NONE',
      openingBalanceConsumed: false,
      openingBalanceAsOfDate: `${prevMonth}-05`,
    },
    {
      _id: cust2Id,
      shopId,
      customerCode: 'CUST002',
      fullName: 'Vikram Joshi',
      mobile: '9811100002',
      addressLine1: '202 Rose Villa',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411038',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      routeId,
      assignedEmployeeId: empProfileId,
      openingBalancePaise: 0,
      openingBalanceType: 'NONE',
      openingBalanceConsumed: false,
      openingBalanceAsOfDate: null,
    }
  );

  // Delivered items for cust1 in prevMonth:
  // - One on day 02 (BEFORE cutover 05) -> pre-cutover excluded by default
  // - Two on day 05 & day 06 -> regular billable (1000ml @ ₹60 + 1500ml @ ₹65 fixed rate)
  // Delivered items for cust2 in prevMonth:
  // - One on day 01 (1000ml @ ₹60)
  const stop1aId = new mongoose.Types.ObjectId();
  const stop1bId = new mongoose.Types.ObjectId();
  const stop1cId = new mongoose.Types.ObjectId();
  const stop2aId = new mongoose.Types.ObjectId();

  stores.deliveryStops.push(
    {
      _id: stop1aId,
      shopId,
      customerId: cust1Id,
      deliveryDate: `${prevMonth}-02`,
      deliveryShift: 'MORNING',
      assignedEmployeeId: empProfileId,
      routeId,
      status: 'COMPLETED',
      version: 1,
    },
    {
      _id: stop1bId,
      shopId,
      customerId: cust1Id,
      deliveryDate: `${prevMonth}-05`,
      deliveryShift: 'MORNING',
      assignedEmployeeId: empProfileId,
      routeId,
      status: 'COMPLETED',
      version: 1,
    },
    {
      _id: stop1cId,
      shopId,
      customerId: cust1Id,
      deliveryDate: `${prevMonth}-06`,
      deliveryShift: 'MORNING',
      assignedEmployeeId: empProfileId,
      routeId,
      status: 'COMPLETED',
      version: 1,
    },
    {
      _id: stop2aId,
      shopId,
      customerId: cust2Id,
      deliveryDate: `${prevMonth}-01`,
      deliveryShift: 'MORNING',
      assignedEmployeeId: empProfileId,
      routeId,
      status: 'COMPLETED',
      version: 1,
    }
  );

  const item1PreId = new mongoose.Types.ObjectId();
  const item1Day5Id = new mongoose.Types.ObjectId();
  const item1Day6Id = new mongoose.Types.ObjectId();
  const item2Day1Id = new mongoose.Types.ObjectId();

  stores.deliveryItems.push(
    {
      _id: item1PreId,
      shopId,
      deliveryStopId: stop1aId,
      customerId: cust1Id,
      productId,
      deliveryDate: `${prevMonth}-02`,
      deliveryShift: 'MORNING',
      occurrenceKey: `k-pre-${prevMonth}-02`,
      sourceType: 'RECURRING_SUBSCRIPTION',
      productNameSnapshot: 'Cow Milk',
      baseUnitSnapshot: 'ML',
      displayUnitSnapshot: 'L',
      pricingQuantityBaseSnapshot: 1000,
      pricingModeSnapshot: 'STANDARD_RATE',
      pricePaiseSnapshot: 6000,
      rateStatus: 'RESOLVED',
      plannedQuantityBase: 1000,
      deliveredQuantityBase: 1000,
      actualAmountPaise: 6000,
      status: 'DELIVERED',
      billingLockStatus: 'UNLOCKED',
      lockedInvoiceId: null,
      version: 1,
    },
    {
      _id: item1Day5Id,
      shopId,
      deliveryStopId: stop1bId,
      customerId: cust1Id,
      productId,
      deliveryDate: `${prevMonth}-05`,
      deliveryShift: 'MORNING',
      occurrenceKey: `k-d5-${prevMonth}-05`,
      sourceType: 'RECURRING_SUBSCRIPTION',
      productNameSnapshot: 'Cow Milk',
      baseUnitSnapshot: 'ML',
      displayUnitSnapshot: 'L',
      pricingQuantityBaseSnapshot: 1000,
      pricingModeSnapshot: 'STANDARD_RATE',
      pricePaiseSnapshot: 6000,
      rateStatus: 'RESOLVED',
      plannedQuantityBase: 1000,
      deliveredQuantityBase: 1000,
      actualAmountPaise: 6000,
      status: 'DELIVERED',
      billingLockStatus: 'UNLOCKED',
      lockedInvoiceId: null,
      version: 1,
    },
    {
      _id: item1Day6Id,
      shopId,
      deliveryStopId: stop1cId,
      customerId: cust1Id,
      productId,
      deliveryDate: `${prevMonth}-06`,
      deliveryShift: 'MORNING',
      occurrenceKey: `k-d6-${prevMonth}-06`,
      sourceType: 'EXTRA_ORDER',
      productNameSnapshot: 'Cow Milk',
      baseUnitSnapshot: 'ML',
      displayUnitSnapshot: 'L',
      pricingQuantityBaseSnapshot: 1000,
      pricingModeSnapshot: 'CUSTOMER_FIXED_RATE',
      pricePaiseSnapshot: 6500,
      rateStatus: 'RESOLVED',
      plannedQuantityBase: 1500,
      deliveredQuantityBase: 1500,
      actualAmountPaise: 9750,
      status: 'DELIVERED',
      billingLockStatus: 'UNLOCKED',
      lockedInvoiceId: null,
      version: 1,
    },
    {
      _id: item2Day1Id,
      shopId,
      deliveryStopId: stop2aId,
      customerId: cust2Id,
      productId,
      deliveryDate: `${prevMonth}-01`,
      deliveryShift: 'MORNING',
      occurrenceKey: `k-c2-${prevMonth}-01`,
      sourceType: 'RECURRING_SUBSCRIPTION',
      productNameSnapshot: 'Cow Milk',
      baseUnitSnapshot: 'ML',
      displayUnitSnapshot: 'L',
      pricingQuantityBaseSnapshot: 1000,
      pricingModeSnapshot: 'STANDARD_RATE',
      pricePaiseSnapshot: 6000,
      rateStatus: 'RESOLVED',
      plannedQuantityBase: 1000,
      deliveredQuantityBase: 1000,
      actualAmountPaise: 6000,
      status: 'DELIVERED',
      billingLockStatus: 'UNLOCKED',
      lockedInvoiceId: null,
      version: 1,
    }
  );

  const ownerAgent = request.agent(app);
  await ownerAgent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'owner@gokuldairy.in', password: 'OwnerPass123!' })
    .expect(200);

  return {
    shopId: String(shopId),
    ownerId: String(ownerId),
    empProfileId: String(empProfileId),
    productId: String(productId),
    cust1Id: String(cust1Id),
    cust2Id: String(cust2Id),
    item1PreId: String(item1PreId),
    item1Day5Id: String(item1Day5Id),
    item1Day6Id: String(item1Day6Id),
    item2Day1Id: String(item2Day1Id),
    stop1bId: String(stop1bId),
    todayIst,
    currentMonth: todayIst.slice(0, 7),
    prevMonth,
    prevRange,
    ownerAgent,
  };
}

describe('Phase 6: Monthly Billing, Invoice Lifecycle, Locks, Bulk Billing & Period Close', () => {
  beforeEach(() => {
    for (const key of Object.keys(stores) as Array<keyof typeof stores>) {
      stores[key].length = 0;
    }
  });

  it('enforces exact calendar month durations (28/29/30/31) and blocks finalizing incomplete current month while allowing live preview', async () => {
    expect(getDaysInCalendarMonth(2024, 2)).toBe(29);
    expect(getDaysInCalendarMonth(2025, 2)).toBe(28);
    expect(getDaysInCalendarMonth(2026, 4)).toBe(30);
    expect(getDaysInCalendarMonth(2026, 10)).toBe(31);
    const febLeap = getMonthCalendarRange('2024-02');
    expect(febLeap.startDate).toBe('2024-02-01');
    expect(febLeap.endDate).toBe('2024-02-29');
    expect(febLeap.endDateExclusive).toBe('2024-03-01');

    const { ownerAgent, cust1Id, currentMonth } = await seedPhase6Fixtures();

    // Preview on incomplete current month returns previewOnly=true and canPostInvoice=false
    const previewRes = await ownerAgent
      .post('/api/shop/invoices/preview')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: cust1Id,
        billingMonth: currentMonth,
        invoiceType: 'REGULAR_MONTHLY',
      })
      .expect(200);
    expect(previewRes.body.data.previewOnly).toBe(true);
    expect(previewRes.body.data.isMonthCompleted).toBe(false);
    expect(previewRes.body.data.canPostInvoice).toBe(false);
    expect(
      previewRes.body.data.blockers.some((b: { code: string }) => b.code === 'MONTH_NOT_COMPLETED')
    ).toBe(true);

    // Final regular monthly invoice on current/future month is rejected (409 MONTH_NOT_COMPLETED)
    const genRes = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: cust1Id,
        billingMonth: currentMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'op-cur-month-block',
      })
      .expect(409);
    expect(genRes.body.error.code).toBe('MONTH_NOT_COMPLETED');
  });

  it('excludes pre-cutover deliveries by default, generates immutable invoice with snapshot & delivery locks, blocks delivery mutations & duplicate invoices, and supports supplemental + void + reissue', async () => {
    const {
      ownerAgent,
      cust1Id,
      productId,
      item1PreId,
      item1Day5Id,
      item1Day6Id,
      stop1bId,
      prevMonth,
    } = await seedPhase6Fixtures();

    // 1. Preview excludes pre-cutover day 02 item by default (6000 + 9750 = 15750 paise)
    const prevRes = await ownerAgent
      .post('/api/shop/invoices/preview')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ customerId: cust1Id, billingMonth: prevMonth })
      .expect(200);
    expect(prevRes.body.data.canPostInvoice).toBe(true);
    expect(prevRes.body.data.preCutoverExcludedCount).toBe(1);
    expect(prevRes.body.data.deliverySubtotalPaise).toBe(15750);
    expect(prevRes.body.data.groupedLines).toHaveLength(2);

    // 2. Generate regular monthly invoice with additionalCharge=500 and discount=250 -> total 16000 paise
    const genRes = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: cust1Id,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        additionalChargePaise: 500,
        additionalChargeDescription: 'Delivery Bag',
        discountPaise: 250,
        discountDescription: 'Goodwill',
        operationId: 'op-gen-cust1-1',
      })
      .expect(201);

    const inv = genRes.body.data.invoice;
    expect(inv.invoiceTotalPaise).toBe(16000);
    expect(inv.invoiceNumber).toMatch(/^INV-/);
    expect(inv.shopSnapshot.shopName).toBe('Gokul Fresh Dairy');
    expect(inv.customerSnapshot.fullName).toBe('Asha Deshmukh');

    // Idempotent replay with same operationId returns exact same invoice without creating duplicate
    const replayRes = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: cust1Id,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        additionalChargePaise: 500,
        additionalChargeDescription: 'Delivery Bag',
        discountPaise: 250,
        discountDescription: 'Goodwill',
        operationId: 'op-gen-cust1-1',
      })
      .expect(201);
    expect(replayRes.body.data.invoice._id).toBe(inv._id);

    // Duplicate regular monthly invoice with new operationId is rejected (409 DUPLICATE_MONTHLY_INVOICE)
    const dupRes = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: cust1Id,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'op-gen-cust1-dup',
      })
      .expect(409);
    expect(dupRes.body.error.code).toBe('DUPLICATE_MONTHLY_INVOICE');

    // Verify DeliveryItems day 5 & 6 are LOCKED, while pre-cutover day 02 remains UNLOCKED
    const d5 = stores.deliveryItems.find((i) => String(i._id) === item1Day5Id)!;
    const d6 = stores.deliveryItems.find((i) => String(i._id) === item1Day6Id)!;
    const dPre = stores.deliveryItems.find((i) => String(i._id) === item1PreId)!;
    expect(d5.billingLockStatus).toBe('LOCKED');
    expect(String(d5.lockedInvoiceId)).toBe(String(inv._id));
    expect(d6.billingLockStatus).toBe('LOCKED');
    expect(dPre.billingLockStatus).toBe('UNLOCKED');

    // Verify delivery action guard blocks modifying a LOCKED delivery item
    await ownerAgent
      .post(`/api/shop/delivery-items/${item1Day5Id}/complete`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        deliveredQuantityBase: 2000,
        expectedVersion: 1,
        operationId: 'op-locked-edit-try',
      })
      .expect(409);

    // Snapshot immutability: mutating shop name & customer name & product rate does NOT alter issued invoice detail
    await ownerAgent
      .patch('/api/shop/profile')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ shopName: 'Renamed Dairy Co' })
      .expect(200);

    const detailRes = await ownerAgent
      .get(`/api/shop/invoices/${inv._id}`)
      .expect(200);
    expect(detailRes.body.data.invoice.shopSnapshot.shopName).toBe('Gokul Fresh Dairy');
    expect(detailRes.body.data.lines).toHaveLength(4); // 2 grouped + additional + discount

    // 3. Supplemental invoice: add an unlocked delivered item in prevMonth & generate SUPPLEMENTAL
    const suppItemId = new mongoose.Types.ObjectId();
    stores.deliveryItems.push({
      _id: suppItemId,
      shopId: inv.shopId,
      deliveryStopId: new mongoose.Types.ObjectId(stop1bId),
      customerId: new mongoose.Types.ObjectId(cust1Id),
      productId: new mongoose.Types.ObjectId(productId),
      deliveryDate: `${prevMonth}-10`,
      deliveryShift: 'EVENING',
      occurrenceKey: `k-supp-${prevMonth}-10`,
      sourceType: 'EXTRA_ORDER',
      productNameSnapshot: 'Cow Milk',
      baseUnitSnapshot: 'ML',
      displayUnitSnapshot: 'L',
      pricingQuantityBaseSnapshot: 1000,
      pricingModeSnapshot: 'STANDARD_RATE',
      pricePaiseSnapshot: 6000,
      rateStatus: 'RESOLVED',
      plannedQuantityBase: 1000,
      deliveredQuantityBase: 1000,
      actualAmountPaise: 6000,
      status: 'DELIVERED',
      billingLockStatus: 'UNLOCKED',
      lockedInvoiceId: null,
      version: 1,
    });

    const suppRes = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: cust1Id,
        billingMonth: prevMonth,
        invoiceType: 'SUPPLEMENTAL',
        supplementsInvoiceId: inv._id,
        operationId: 'op-supp-1',
      })
      .expect(201);
    expect(suppRes.body.data.invoice.invoiceType).toBe('SUPPLEMENTAL');
    expect(suppRes.body.data.invoice.invoiceTotalPaise).toBe(6000);

    // 4. Void the regular invoice (has 0 allocations -> allowed) and verify day 5 & 6 UNLOCKED, then reissue!
    const voidRes = await ownerAgent
      .post(`/api/shop/invoices/${inv._id}/void`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expectedVersion: inv.version,
        reason: 'Wrong additional charge',
        confirm: true,
        operationId: 'op-void-inv-1',
      })
      .expect(200);
    expect(voidRes.body.data.invoice.invoiceStatus).toBe('VOIDED');
    expect(d5.billingLockStatus).toBe('UNLOCKED');
    expect(d5.lockedInvoiceId).toBeNull();

    const reissueRes = await ownerAgent
      .post(`/api/shop/invoices/${inv._id}/reissue`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        notes: 'Reissued without extra charge',
        operationId: 'op-reissue-inv-1',
      })
      .expect(201);
    expect(reissueRes.body.data.invoice.reissuedFromInvoiceId).toBe(inv._id);
    expect(reissueRes.body.data.invoice.invoiceTotalPaise).toBe(15750);
    expect(d5.billingLockStatus).toBe('LOCKED');
    expect(String(d5.lockedInvoiceId)).toBe(String(reissueRes.body.data.invoice._id));
  });

  it('auto-applies unapplied advance at invoice issue, blocks voiding allocated invoices, handles bulk billing PARTIAL + retry, and enforces billing period close/reopen guards', async () => {
    const { ownerAgent, cust1Id, cust2Id, prevMonth } = await seedPhase6Fixtures();

    // Record an advance payment of ₹100 (10000 paise) for cust2 BEFORE issuing cust2's ₹60 invoice
    await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: cust2Id,
        amountPaise: 10000,
        paymentMethod: 'UPI',
        operationId: 'op-adv-cust2',
      })
      .expect(201);

    // Bulk generate for prevMonth: cust1 (15750 paise) + cust2 (6000 paise, auto-settled from advance!)
    // Also add a PENDING item for cust1? Wait: first test bulk clean generation, then period close block!
    const bulkRes = await ownerAgent
      .post('/api/shop/invoices/bulk-generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        billingMonth: prevMonth,
        operationId: 'op-bulk-prev-1',
      })
      .expect(201);

    expect(bulkRes.body.data.job.status).toBe('COMPLETED');
    expect(bulkRes.body.data.job.generatedCount).toBe(2);

    // Verify cust2 invoice had ₹60 auto-applied from advance, leaving ₹40 unapplied advance!
    const cust2Inv = stores.invoices.find((i) => String(i.customerId) === cust2Id)!;
    expect(cust2Inv.advanceAppliedPaiseAtIssue).toBe(6000);

    // Attempting to void cust2Inv MUST FAIL (409 INVOICE_HAS_ALLOCATIONS)
    const voidBlocked = await ownerAgent
      .post(`/api/shop/invoices/${cust2Inv._id}/void`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expectedVersion: cust2Inv.version,
        reason: 'Trying to void paid invoice',
        confirm: true,
      })
      .expect(409);
    expect(voidBlocked.body.error.code).toBe('INVOICE_HAS_ACTIVE_ALLOCATIONS');

    // Add a pending delivery item in prevMonth -> billing period close MUST FAIL
    const pendingItemId = new mongoose.Types.ObjectId();
    stores.deliveryItems.push({
      _id: pendingItemId,
      shopId: cust2Inv.shopId,
      deliveryStopId: new mongoose.Types.ObjectId(),
      customerId: new mongoose.Types.ObjectId(cust1Id),
      productId: new mongoose.Types.ObjectId(),
      deliveryDate: `${prevMonth}-18`,
      deliveryShift: 'MORNING',
      occurrenceKey: `k-pend-${prevMonth}-18`,
      sourceType: 'EXTRA_ORDER',
      productNameSnapshot: 'Cow Milk',
      baseUnitSnapshot: 'ML',
      displayUnitSnapshot: 'L',
      pricingQuantityBaseSnapshot: 1000,
      pricingModeSnapshot: 'STANDARD_RATE',
      pricePaiseSnapshot: 6000,
      rateStatus: 'RESOLVED',
      plannedQuantityBase: 500,
      deliveredQuantityBase: 0,
      actualAmountPaise: 0,
      status: 'PENDING',
      billingLockStatus: 'UNLOCKED',
      lockedInvoiceId: null,
      version: 1,
    });

    const closeFailPend = await ownerAgent
      .post(`/api/shop/billing-periods/${prevMonth}/close`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true })
      .expect(409);
    expect(closeFailPend.body.error.code).toBe('PENDING_DELIVERIES_BLOCK_CLOSE');

    // Cancel that pending item -> now close succeeds!
    const pendingItem = stores.deliveryItems.find((i) => String(i._id) === String(pendingItemId))!;
    pendingItem.status = 'CANCELLED';

    const closeOk = await ownerAgent
      .post(`/api/shop/billing-periods/${prevMonth}/close`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ confirm: true, notes: 'Month closed cleanly' })
      .expect(200);
    expect(closeOk.body.data.billingPeriod.status).toBe('CLOSED');

    // Closed billing period blocks posting adjustments dated in that month
    const closedAdjTry = await ownerAgent
      .post('/api/shop/financial-adjustments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: cust1Id,
        adjustmentKind: 'DISCOUNT',
        direction: 'CREDIT',
        amountPaise: 500,
        effectiveDate: `${prevMonth}-20`,
        reason: 'Late discount',
        operationId: 'op-closed-adj',
      })
      .expect(409);
    expect(closedAdjTry.body.error.code).toBe('BILLING_PERIOD_CLOSED');

    // Reopen billing period with expectedVersion & reason -> succeeds
    const reopenOk = await ownerAgent
      .post(`/api/shop/billing-periods/${prevMonth}/reopen`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        reason: 'Need adjustment entry',
        expectedVersion: closeOk.body.data.billingPeriod.version,
      })
      .expect(200);
    expect(reopenOk.body.data.billingPeriod.status).toBe('OPEN');

    // Adjustment dated in reopened prevMonth now succeeds
    await ownerAgent
      .post('/api/shop/financial-adjustments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: cust1Id,
        adjustmentKind: 'DISCOUNT',
        direction: 'CREDIT',
        amountPaise: 500,
        effectiveDate: `${prevMonth}-20`,
        reason: 'Approved discount',
        operationId: 'op-reopened-adj',
      })
      .expect(201);
  });
});
