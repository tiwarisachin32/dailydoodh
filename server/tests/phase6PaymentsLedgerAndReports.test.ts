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
  addDaysToBusinessDate,
  getIstBusinessDateString,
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

async function seedLedgerAndPaymentFixtures() {
  await ensureDefaultPlansAndSettings();
  const plan = stores.plans.find((p) => p.planCode === 'STANDARD') ?? stores.plans[0];
  const shopId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const empUserId = new mongoose.Types.ObjectId();
  const empProfileId = new mongoose.Types.ObjectId();
  const routeId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();
  const custDueId = new mongoose.Types.ObjectId();
  const custAdvId = new mongoose.Types.ObjectId();
  const custUnassignedId = new mongoose.Types.ObjectId();

  const todayIst = getIstBusinessDateString();
  const prevMonth = shiftMonth(todayIst.slice(0, 7), -1);

  stores.shops.push({
    _id: shopId,
    shopCode: 'DD-P602',
    shopName: 'Sahyadri Dairy',
    ownerName: 'Meera Owner',
    mobile: '9822003344',
    email: 'owner@sahyadri.in',
    address: '99 Dairy Lane',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411004',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    billingCycle: 'CALENDAR_MONTH',
    status: 'ACTIVE',
    morningDeliveryEnabled: true,
    eveningDeliveryEnabled: false,
    upiId: 'sahyadri@upi',
    upiDisplayName: 'Sahyadri Dairy',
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
      name: 'Meera Owner',
      email: 'owner@sahyadri.in',
      mobile: '9822003344',
      passwordHash: await hashPassword('OwnerPass123!'),
      role: 'SHOP_OWNER',
      shopId,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    },
    {
      _id: empUserId,
      name: 'Ganesh Rider',
      email: 'ganesh@sahyadri.in',
      mobile: '9822003355',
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
    fullName: 'Ganesh Rider',
    mobile: '9822003355',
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
    routeCode: 'RT01',
    routeName: 'Deccan Route',
    status: 'ACTIVE',
  });

  stores.products.push({
    _id: productId,
    shopId,
    productCode: 'PRD001',
    name: 'Buffalo Milk',
    category: 'MILK',
    unitType: 'VOLUME_ML',
    baseUnit: 'ML',
    displayUnit: 'L',
    pricingQuantityBase: 1000,
    status: 'ACTIVE',
    version: 1,
  });

  // Note customer name includes `=CMD()` test formula prefix for CSV formula-injection verification!
  stores.customers.push(
    {
      _id: custDueId,
      shopId,
      customerCode: 'CUST001',
      fullName: '=HYPERLINK("http://bad.test","Neha")',
      mobile: '9811199001',
      addressLine1: '12 FC Road',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411004',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      routeId,
      assignedEmployeeId: empProfileId,
      openingBalancePaise: 50000, // ₹500 opening DUE
      openingBalanceType: 'DUE',
      openingBalanceConsumed: false,
      openingBalanceAsOfDate: addDaysToBusinessDate(todayIst, -65),
    },
    {
      _id: custAdvId,
      shopId,
      customerCode: 'CUST002',
      fullName: '+Prakash Rao',
      mobile: '9811199002',
      addressLine1: '18 JM Road',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411004',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      routeId,
      assignedEmployeeId: empProfileId,
      openingBalancePaise: 20000, // ₹200 opening ADVANCE
      openingBalanceType: 'ADVANCE',
      openingBalanceConsumed: false,
      openingBalanceAsOfDate: addDaysToBusinessDate(todayIst, -65),
    },
    {
      _id: custUnassignedId,
      shopId,
      customerCode: 'CUST003',
      fullName: 'Unassigned Customer',
      mobile: '9811199003',
      addressLine1: '99 Baner',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411045',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      routeId: null,
      assignedEmployeeId: null,
      openingBalancePaise: 0,
      openingBalanceType: 'NONE',
      openingBalanceConsumed: false,
    }
  );

  // Delivered item in prevMonth for custDueId (₹1000 = 100000 paise)
  const stopId = new mongoose.Types.ObjectId();
  stores.deliveryStops.push({
    _id: stopId,
    shopId,
    customerId: custDueId,
    deliveryDate: `${prevMonth}-10`,
    deliveryShift: 'MORNING',
    assignedEmployeeId: empProfileId,
    routeId,
    status: 'COMPLETED',
    version: 1,
  });
  stores.deliveryItems.push({
    _id: new mongoose.Types.ObjectId(),
    shopId,
    deliveryStopId: stopId,
    customerId: custDueId,
    productId,
    deliveryDate: `${prevMonth}-10`,
    deliveryShift: 'MORNING',
    occurrenceKey: `k-d10-${prevMonth}`,
    sourceType: 'RECURRING_SUBSCRIPTION',
    productNameSnapshot: 'Buffalo Milk',
    baseUnitSnapshot: 'ML',
    displayUnitSnapshot: 'L',
    pricingQuantityBaseSnapshot: 1000,
    pricingModeSnapshot: 'STANDARD_RATE',
    pricePaiseSnapshot: 100000,
    rateStatus: 'RESOLVED',
    plannedQuantityBase: 1000,
    deliveredQuantityBase: 1000,
    actualAmountPaise: 100000,
    status: 'DELIVERED',
    billingLockStatus: 'UNLOCKED',
    lockedInvoiceId: null,
    version: 1,
  });

  const ownerAgent = request.agent(app);
  await ownerAgent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'owner@sahyadri.in', password: 'OwnerPass123!' })
    .expect(200);

  const empAgent = request.agent(app);
  await empAgent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'ganesh@sahyadri.in', password: 'RiderPass123!' })
    .expect(200);

  return {
    shopId: String(shopId),
    custDueId: String(custDueId),
    custAdvId: String(custAdvId),
    custUnassignedId: String(custUnassignedId),
    empProfileId: String(empProfileId),
    todayIst,
    prevMonth,
    ownerAgent,
    empAgent,
  };
}

describe('Phase 6: Opening Balances, Payments, Ledger, Adjustments, Refunds, Expenses, Reports, CSV & Employee Finance Isolation', () => {
  beforeEach(() => {
    for (const key of Object.keys(stores) as Array<keyof typeof stores>) {
      stores[key].length = 0;
    }
  });

  it('migrates opening balances explicitly & idempotently, allocates payments FIFO & manual, creates unapplied advance, handles adjustments, refunds, reversals, and ledger carry-forward', async () => {
    const {
      ownerAgent,
      custDueId,
      custAdvId,
      prevMonth,
      todayIst,
    } = await seedLedgerAndPaymentFixtures();

    // 1. Opening balances migration preview + initialize (explicit confirmation required)
    const previewMig = await ownerAgent
      .get('/api/shop/opening-balances/preview')
      .expect(200);
    expect(
      previewMig.body.data.summary.pendingDuesCount +
        previewMig.body.data.summary.pendingAdvancesCount
    ).toBe(2);
    expect(previewMig.body.data.summary.pendingDuesCount).toBe(1);
    expect(previewMig.body.data.summary.pendingAdvancesCount).toBe(1);

    const migRes = await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        confirm: true,
        operationId: 'op-init-opening-1',
      })
      .expect(200);
    expect(migRes.body.data.initializedCount).toBe(2);

    // Original customer openingBalancePaise & openingBalanceType preserved; openingBalanceConsumed=true
    const dueCustDoc = stores.customers.find((c) => String(c._id) === custDueId)!;
    expect(dueCustDoc.openingBalancePaise).toBe(50000);
    expect(dueCustDoc.openingBalanceType).toBe('DUE');
    expect(dueCustDoc.openingBalanceConsumed).toBe(true);

    // Re-running migration is idempotent (0 newly migrated)
    const migRes2 = await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        confirm: true,
        operationId: 'op-init-opening-2',
      })
      .expect(200);
    expect(migRes2.body.data.initializedCount).toBe(0);

    // 2. Generate prevMonth invoice for custDue (₹1000 = 100000 paise); total net balance = ₹1500 (50000 + 100000)
    const invRes = await ownerAgent
      .post('/api/shop/invoices/generate')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custDueId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        operationId: 'op-inv-due-1',
      })
      .expect(201);
    const invId = invRes.body.data.invoice._id;
    expect(invRes.body.data.customerNetBalancePaise).toBe(150000);

    // 3. Payment of ₹800 (80000 paise) with OLDEST_DUE_FIRST settles ₹500 opening due + ₹300 of invoice
    const pay1Res = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custDueId,
        amountPaise: 80000,
        paymentMethod: 'UPI',
        referenceNumber: 'UTR800',
        allocationStrategy: 'OLDEST_DUE_FIRST',
        operationId: 'op-pay-due-1',
      })
      .expect(201);
    expect(pay1Res.body.data.allocatedAmountPaise).toBe(80000);
    expect(pay1Res.body.data.unappliedAmountPaise).toBe(0);
    expect(pay1Res.body.data.customerNetBalancePaise).toBe(70000); // ₹700 remaining due

    // 4. Overpayment of ₹1000 (100000 paise) settles remaining ₹700 invoice & keeps ₹300 unapplied advance!
    const pay2Res = await ownerAgent
      .post('/api/shop/payments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custDueId,
        amountPaise: 100000,
        paymentMethod: 'CASH',
        allocationStrategy: 'OLDEST_DUE_FIRST',
        operationId: 'op-pay-due-2',
      })
      .expect(201);
    expect(pay2Res.body.data.allocatedAmountPaise).toBe(70000);
    expect(pay2Res.body.data.unappliedAmountPaise).toBe(30000);
    expect(pay2Res.body.data.customerNetBalancePaise).toBe(-30000); // ₹300 advance

    // 5. Add a Debit Adjustment of ₹150 (15000 paise) -> then allocate unapplied credit from pay2 manually!
    const adjRes = await ownerAgent
      .post('/api/shop/financial-adjustments')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custDueId,
        adjustmentKind: 'ADDITIONAL_CHARGE',
        direction: 'DEBIT',
        amountPaise: 15000,
        reason: 'Missing bottle deposit',
        operationId: 'op-adj-debit-1',
      })
      .expect(201);
    const adjId = adjRes.body.data.adjustment._id;

    const allocRes = await ownerAgent
      .post(`/api/shop/payments/${pay2Res.body.data.payment._id}/allocate`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        allocationStrategy: 'MANUAL',
        manualAllocations: [
          {
            targetType: 'DEBIT_ADJUSTMENT',
            targetId: adjId,
            amountPaise: 15000,
          },
        ],
        operationId: 'op-alloc-manual-1',
      })
      .expect(200);
    expect(allocRes.body.data.remainingUnappliedPaise).toBe(15000);
    expect(allocRes.body.data.customerNetBalancePaise).toBe(-15000);

    // 6. Refund capped strictly to unapplied advance (₹150 available; ₹200 MUST FAIL, ₹150 succeeds)
    const overRefund = await ownerAgent
      .post('/api/shop/customer-refunds')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custDueId,
        amountPaise: 20000,
        refundMethod: 'UPI',
        reason: 'Over refund attempt',
        operationId: 'op-ref-over',
      })
      .expect(409);
    expect(overRefund.body.error.code).toBe('INSUFFICIENT_UNAPPLIED_ADVANCE');

    const okRefund = await ownerAgent
      .post('/api/shop/customer-refunds')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custDueId,
        amountPaise: 15000,
        refundMethod: 'UPI',
        reason: 'Refund leftover advance',
        operationId: 'op-ref-ok',
      })
      .expect(201);
    expect(okRefund.body.data.customerNetBalancePaise).toBe(0);

    // Reversing pay2 which has a linked refund MUST FAIL (409 PAYMENT_HAS_REFUNDS)
    const revPay2Fail = await ownerAgent
      .post(`/api/shop/payments/${pay2Res.body.data.payment._id}/reverse`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expectedVersion: pay2Res.body.data.payment.version,
        reason: 'Trying to reverse refunded payment',
        confirm: true,
      })
      .expect(409);
    expect(revPay2Fail.body.error.code).toBe('PAYMENT_HAS_REFUNDS');

    // Reversing pay1 (no refund) succeeds and restores ₹500 opening due + ₹300 invoice unpaid balance!
    const revPay1Ok = await ownerAgent
      .post(`/api/shop/payments/${pay1Res.body.data.payment._id}/reverse`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expectedVersion: pay1Res.body.data.payment.version,
        reason: 'Cheque bounced',
        confirm: true,
      })
      .expect(200);
    expect(revPay1Ok.body.data.customerNetBalancePaise).toBe(80000);

    // 7. Customer ledger date-range carry-forward check: filter from todayIst onward should carry opening due balance!
    const ledgerRes = await ownerAgent
      .get(`/api/shop/customers/${custDueId}/ledger?fromDate=${todayIst}&toDate=${todayIst}`)
      .expect(200);
    expect(ledgerRes.body.data.openingBalanceBeforeRangePaise).toBe(50000);
    expect(ledgerRes.body.data.closingBalancePaise).toBe(80000);

    // Ensure custAdvId with opening advance ₹200 has netBalance -20000
    const advOverview = await ownerAgent
      .get(`/api/shop/customers/${custAdvId}/account`)
      .expect(200);
    expect(advOverview.body.data.account.netBalancePaise).toBe(-20000);
    expect(advOverview.body.data.account.unappliedAdvancePaise).toBe(20000);

    // Verify reconciliation check is healthy=true with 0 errors!
    const reconRes = await ownerAgent
      .get('/api/shop/finance/reconciliation')
      .expect(200);
    expect(reconRes.body.data.healthy).toBe(true);
    expect(reconRes.body.data.summary.errorCount).toBe(0);
    expect(invId).toBeTruthy();
  });

  it('manages expenses & categories, serves accurate financial reports + reconciliation, escapes CSV formulas, and strictly enforces employee permission & scope isolation', async () => {
    const {
      ownerAgent,
      empAgent,
      custDueId,
      custAdvId,
      custUnassignedId,
      todayIst,
    } = await seedLedgerAndPaymentFixtures();

    // Initialize opening balances so customer dues/advances ledger reflects seeded opening balances
    await ownerAgent
      .post('/api/shop/opening-balances/initialize')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        confirm: true,
        operationId: 'op-init-test2',
      })
      .expect(200);

    // 1. Expense categories (strictly read-only GET + explicit default initialization + custom category + deactivate)
    const emptyCatList = await ownerAgent.get('/api/shop/expense-categories').expect(200);
    expect(emptyCatList.body.data.items).toHaveLength(0);

    const initCatRes = await ownerAgent
      .post('/api/shop/expense-categories/initialize-defaults')
      .set('X-Requested-With', 'DailyDoodh')
      .expect(200);
    expect(initCatRes.body.data.items.length).toBeGreaterThanOrEqual(5);

    const catList = await ownerAgent.get('/api/shop/expense-categories').expect(200);
    expect(catList.body.data.items.length).toBeGreaterThanOrEqual(5);

    const customCat = await ownerAgent
      .post('/api/shop/expense-categories')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ name: 'Ice Packs' })
      .expect(201);
    const catId = customCat.body.data.category._id;

    const expRes = await ownerAgent
      .post('/api/shop/expenses')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expenseCategoryId: catId,
        amountPaise: 25000,
        paymentMethod: 'CASH',
        vendorName: '=IceVendor',
        description: 'Cooling blocks',
        operationId: 'op-exp-1',
      })
      .expect(201);
    const expId = expRes.body.data.expense._id;

    // Deactivate category -> cannot create new expenses with inactive category
    await ownerAgent
      .patch(`/api/shop/expense-categories/${catId}`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ status: 'INACTIVE' })
      .expect(200);

    await ownerAgent
      .post('/api/shop/expenses')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expenseCategoryId: catId,
        amountPaise: 1000,
        paymentMethod: 'CASH',
        operationId: 'op-exp-inactive-try',
      })
      .expect(409);

    // Reverse expense
    await ownerAgent
      .post(`/api/shop/expenses/${expId}/reverse`)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        expectedVersion: 1,
        reason: 'Duplicate bill',
        confirm: true,
      })
      .expect(200);

    // 2. Employee balance & collection isolation:
    // Allowed: balance of assigned customer (strictly balance only, no shop revenue or rates)
    const empBalRes = await empAgent
      .get(`/api/employee/customers/${custDueId}/balance`)
      .expect(200);
    expect(empBalRes.body.data.balance.netBalancePaise).toBe(50000);
    expect(empBalRes.body.data).not.toHaveProperty('totalShopRevenue');

    // Denied: unassigned customer balance (403 CUSTOMER_NOT_ASSIGNED_TO_EMPLOYEE)
    await empAgent
      .get(`/api/employee/customers/${custUnassignedId}/balance`)
      .expect(403);

    // Allowed: collect payment for assigned customer when both toggle & permission enabled
    const empPayRes = await empAgent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custDueId,
        amountPaise: 10000,
        paymentMethod: 'CASH',
        operationId: 'op-emp-collect-1',
      })
      .expect(201);
    expect(empPayRes.body.data.payment.paymentNumber).toMatch(/^RCPT-/);

    const empOwnList = await empAgent
      .get('/api/employee/payments/collected-by-me')
      .expect(200);
    expect(empOwnList.body.data.items).toHaveLength(1);

    // Denied: shop owner disables allowEmployeePaymentCollection -> employee collect returns 403!
    await ownerAgent
      .patch('/api/shop/profile')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ allowEmployeePaymentCollection: false })
      .expect(200);

    await empAgent
      .post('/api/employee/payments/collect')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        customerId: custDueId,
        amountPaise: 5000,
        paymentMethod: 'CASH',
        operationId: 'op-emp-collect-blocked',
      })
      .expect(403);

    // Denied: employee cannot access owner finance reports, expenses, or ledger endpoints
    await empAgent.get('/api/shop/reports/outstanding-dues').expect(403);
    await empAgent.get('/api/shop/expenses').expect(403);
    await empAgent.get(`/api/shop/customers/${custDueId}/ledger`).expect(403);

    // 3. Reports & CSV formula injection protection
    const [duesRep, advRep, cashRep, unbilledRep, duesCsv, advCsv] =
      await Promise.all([
        ownerAgent.get('/api/shop/reports/outstanding-dues').expect(200),
        ownerAgent.get('/api/shop/reports/advances').expect(200),
        ownerAgent
          .get(`/api/shop/reports/cash-movement?fromDate=${todayIst}&toDate=${todayIst}`)
          .expect(200),
        ownerAgent.get('/api/shop/reports/unbilled-deliveries').expect(200),
        ownerAgent.get('/api/shop/reports/outstanding-dues/export').expect(200),
        ownerAgent.get('/api/shop/reports/advances/export').expect(200),
      ]);

    expect(duesRep.body.data.totalOutstandingPaise).toBe(40000); // 50000 - 10000 collected
    expect(duesRep.body.data.aging.openingDuesPaise).toBe(40000);
    expect(advRep.body.data.totalAdvanceBalancePaise).toBe(20000);
    expect(cashRep.body.data.summary.totalInflowPaise).toBe(10000);
    expect(unbilledRep.body.data.summary).toBeDefined();

    // Formula characters (=HYPERLINK..., +Prakash Rao) MUST be prefixed with leading ' inside CSV!
    expect(duesCsv.text).toContain("'=HYPERLINK");
    expect(advCsv.text).toContain("'+Prakash Rao");
    expect(custAdvId).toBeTruthy();
  });
});
