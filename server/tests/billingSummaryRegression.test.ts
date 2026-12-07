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

let failNextInvoiceFind = false;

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
  single: boolean,
  shouldThrow?: () => boolean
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
        if (shouldThrow && shouldThrow()) {
          throw new Error('Simulated MongoDB connection error');
        }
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
  shouldThrowOnFind?: () => boolean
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
      return makeQuery(col, matched, omitFields, false, shouldThrowOnFind);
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
    async updateOne(filter: Record<string, unknown>, update: Record<string, unknown>) {
      const col = getCollection();
      const target = col.find((d) => matchesFilter(d, filter));
      if (!target) return { modifiedCount: 0 };
      applyUpdateOps(target, update);
      return { modifiedCount: 1 };
    },
    async updateMany(filter: Record<string, unknown>, update: Record<string, unknown>) {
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
  DeliveryStopModel: buildModelMock(() => stores.deliveryStops, {
    status: 'PENDING',
    version: 1,
  }),
}));
vi.mock('../src/models/DeliveryItem.ts', () => ({
  DeliveryItemModel: buildModelMock(() => stores.deliveryItems, {
    status: 'PENDING',
    deliveredQuantityBase: 0,
    actualAmountPaise: 0,
    version: 1,
    billingLockStatus: 'UNLOCKED',
    lockedInvoiceId: null,
  }),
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
  }),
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
  BillingPeriodModel: buildModelMock(() => stores.billingPeriods, {
    status: 'OPEN',
    version: 1,
  }),
}));
vi.mock('../src/models/BulkBillingJob.ts', () => ({
  BulkBillingJobModel: buildModelMock(() => stores.bulkBillingJobs, {
    status: 'QUEUED',
    items: [],
  }),
}));
vi.mock('../src/models/CustomerAccountBalance.ts', () => ({
  CustomerAccountBalanceModel: buildModelMock(() => stores.customerAccountBalances, {
    financeLockVersion: 1,
    netBalancePaise: 0,
  }),
}));
vi.mock('../src/models/CustomerLedgerEntry.ts', () => ({
  CustomerLedgerEntryModel: buildModelMock(() => stores.customerLedgerEntries, {}),
}));
vi.mock('../src/models/CustomerPayment.ts', () => ({
  CustomerPaymentModel: buildModelMock(() => stores.customerPayments, {
    paymentStatus: 'POSTED',
    version: 1,
    currency: 'INR',
  }),
}));
vi.mock('../src/models/CustomerRefund.ts', () => ({
  CustomerRefundModel: buildModelMock(() => stores.customerRefunds, {
    status: 'POSTED',
    currency: 'INR',
  }),
}));
vi.mock('../src/models/Expense.ts', () => ({
  ExpenseModel: buildModelMock(() => stores.expenses, {
    expenseStatus: 'POSTED',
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
  }),
}));
vi.mock('../src/models/FinancialAuditEvent.ts', () => ({
  FinancialAuditEventModel: buildModelMock(() => stores.financialAuditEvents, {}),
}));
vi.mock('../src/models/FinancialOperationRequest.ts', () => ({
  FinancialOperationRequestModel: buildModelMock(
    () => stores.financialOperationRequests,
    { status: 'COMPLETED', responseStatusCode: 200 }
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
    () => failNextInvoiceFind
  ),
}));
vi.mock('../src/models/InvoiceDeliverySource.ts', () => ({
  InvoiceDeliverySourceModel: buildModelMock(() => stores.invoiceDeliverySources, {
    sourceStatus: 'ACTIVE',
  }),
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
import { getIstBusinessDateString } from '../src/utils/dateTime.ts';
import { hashPassword } from '../src/utils/password.ts';

const app = createApiApp();

function shiftMonth(ym: string, deltaMonths: number): string {
  const [yStr, mStr] = ym.split('-');
  const total = Number(yStr) * 12 + (Number(mStr) - 1) + deltaMonths;
  const year = Math.floor(total / 12);
  const month = (((total % 12) + 12) % 12) + 1;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

async function seedBillingSummaryFixtures() {
  await ensureDefaultPlansAndSettings();
  const plan = stores.plans.find((p) => p.planCode === 'STANDARD') ?? stores.plans[0];
  const shopAId = new mongoose.Types.ObjectId();
  const shopBId = new mongoose.Types.ObjectId();
  const ownerAId = new mongoose.Types.ObjectId();
  const ownerBId = new mongoose.Types.ObjectId();
  const empUserId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  const empProfileId = new mongoose.Types.ObjectId();
  const routeId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();

  const custActiveId = new mongoose.Types.ObjectId();
  const custPausedId = new mongoose.Types.ObjectId();
  const custInactiveId = new mongoose.Types.ObjectId();
  const custBId = new mongoose.Types.ObjectId();

  stores.shops.push(
    {
      _id: shopAId,
      shopCode: 'DD-REG01',
      shopName: 'Kamdhenu Dairy',
      ownerName: 'Mahesh Owner',
      mobile: '9822001100',
      email: 'ownera@kamdhenu.in',
      address: '10 Dairy Lane',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      billingCycle: 'CALENDAR_MONTH',
      status: 'ACTIVE',
      invoicePrefix: 'INV',
      paymentReceiptPrefix: 'RCPT',
      expensePrefix: 'EXP',
      defaultInvoiceDueDays: 7,
      defaultPaymentAllocationStrategy: 'OLDEST_DUE_FIRST',
      showPreviousBalanceOnInvoice: true,
      showPaymentInstructionsOnInvoice: true,
    },
    {
      _id: shopBId,
      shopCode: 'DD-REG02',
      shopName: 'Other Dairy Shop',
      ownerName: 'Other Owner',
      mobile: '9822002200',
      email: 'ownerb@other.in',
      address: '20 Other Rd',
      city: 'Nashik',
      state: 'Maharashtra',
      postalCode: '422001',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      billingCycle: 'CALENDAR_MONTH',
      status: 'ACTIVE',
      invoicePrefix: 'OTH',
      paymentReceiptPrefix: 'ORCP',
      expensePrefix: 'OEXP',
      defaultInvoiceDueDays: 7,
      defaultPaymentAllocationStrategy: 'OLDEST_DUE_FIRST',
      showPreviousBalanceOnInvoice: true,
      showPaymentInstructionsOnInvoice: true,
    }
  );

  stores.users.push(
    {
      _id: ownerAId,
      name: 'Mahesh Owner',
      email: 'ownera@kamdhenu.in',
      mobile: '9822001100',
      passwordHash: await hashPassword('OwnerPass123!'),
      role: 'SHOP_OWNER',
      shopId: shopAId,
      status: 'ACTIVE',
    },
    {
      _id: ownerBId,
      name: 'Other Owner',
      email: 'ownerb@other.in',
      mobile: '9822002200',
      passwordHash: await hashPassword('OwnerPass123!'),
      role: 'SHOP_OWNER',
      shopId: shopBId,
      status: 'ACTIVE',
    },
    {
      _id: empUserId,
      name: 'Ravi Rider',
      email: 'ridera@kamdhenu.in',
      mobile: '9822001199',
      passwordHash: await hashPassword('RiderPass123!'),
      role: 'DELIVERY_EMPLOYEE',
      shopId: shopAId,
      status: 'ACTIVE',
    },
    {
      _id: adminId,
      name: 'Platform Admin',
      email: 'admin@dailydoodh.in',
      mobile: '9822009999',
      passwordHash: await hashPassword('AdminPass123!'),
      role: 'SUPER_ADMIN',
      shopId: null,
      status: 'ACTIVE',
    }
  );

  const now = Date.now();
  stores.subscriptions.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      planId: plan._id,
      status: 'ACTIVE',
      trialStartedAt: new Date(now - 60 * 86400_000),
      trialEndsAt: new Date(now + 60 * 86400_000),
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopBId,
      planId: plan._id,
      status: 'ACTIVE',
      trialStartedAt: new Date(now - 60 * 86400_000),
      trialEndsAt: new Date(now + 60 * 86400_000),
    }
  );

  stores.employees.push({
    _id: empProfileId,
    shopId: shopAId,
    userId: empUserId,
    employeeCode: 'EMP001',
    fullName: 'Ravi Rider',
    mobile: '9822001199',
    status: 'ACTIVE',
    assignedRouteIds: [routeId],
  });

  stores.routes.push({
    _id: routeId,
    shopId: shopAId,
    routeCode: 'RT01',
    routeName: 'Central',
    status: 'ACTIVE',
  });

  stores.products.push({
    _id: productId,
    shopId: shopAId,
    productCode: 'PRD001',
    name: 'Buffalo Milk',
    category: 'MILK',
    baseUnit: 'ML',
    displayUnit: 'LITRE',
    pricingQuantityBase: 1000,
    status: 'ACTIVE',
    version: 1,
  });

  const todayIst = getIstBusinessDateString();
  const currentMonth = todayIst.slice(0, 7);
  const prevMonth = shiftMonth(currentMonth, -1);
  const emptyMonth = shiftMonth(currentMonth, -4);

  stores.customers.push(
    {
      _id: custActiveId,
      shopId: shopAId,
      customerCode: 'C001',
      fullName: 'Active Customer',
      mobile: '9811000001',
      addressLine1: '1 Lane',
      city: 'Pune',
      state: 'MH',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      routeId,
      assignedEmployeeId: empProfileId,
      openingBalancePaise: 0,
      openingBalanceType: 'NONE',
      openingBalanceConsumed: false,
    },
    {
      _id: custPausedId,
      shopId: shopAId,
      customerCode: 'C002',
      fullName: 'Paused Customer',
      mobile: '9811000002',
      addressLine1: '2 Lane',
      city: 'Pune',
      state: 'MH',
      status: 'PAUSED',
      preferredShift: 'MORNING',
      routeId,
      assignedEmployeeId: empProfileId,
      openingBalancePaise: 0,
      openingBalanceType: 'NONE',
      openingBalanceConsumed: false,
    },
    {
      _id: custInactiveId,
      shopId: shopAId,
      customerCode: 'C003',
      fullName: 'Inactive Customer',
      mobile: '9811000003',
      addressLine1: '3 Lane',
      city: 'Pune',
      state: 'MH',
      status: 'INACTIVE',
      preferredShift: 'MORNING',
      routeId,
      assignedEmployeeId: empProfileId,
      openingBalancePaise: 0,
      openingBalanceType: 'NONE',
      openingBalanceConsumed: false,
    },
    {
      _id: custBId,
      shopId: shopBId,
      customerCode: 'B001',
      fullName: 'Shop B Customer',
      mobile: '9811000099',
      addressLine1: '99 Lane',
      city: 'Nashik',
      state: 'MH',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
    }
  );

  // Shop A: Active, Paused, and Inactive customers have activity in prevMonth & currentMonth
  const invActivePrevId = new mongoose.Types.ObjectId();
  const invPausedPrevId = new mongoose.Types.ObjectId();
  const invVoidedPrevId = new mongoose.Types.ObjectId();
  const invShopBPrevId = new mongoose.Types.ObjectId();

  stores.invoices.push(
    {
      _id: invActivePrevId,
      shopId: shopAId,
      customerId: custActiveId,
      billingPeriodId: new mongoose.Types.ObjectId(),
      billingMonth: prevMonth,
      invoiceNumber: 'INV-0001',
      invoiceType: 'REGULAR_MONTHLY',
      invoiceStatus: 'POSTED',
      issueDate: `${currentMonth}-01`,
      dueDate: `${prevMonth}-10`,
      periodStartDate: `${prevMonth}-01`,
      periodEndDateExclusive: `${currentMonth}-01`,
      customerSnapshot: {
        customerCode: 'C001',
        fullName: 'Active Customer',
        mobile: '9811000001',
        addressLine1: '1 Lane',
        city: 'Pune',
        state: 'MH',
        status: 'ACTIVE',
      },
      shopSnapshot: { shopName: 'Kamdhenu Dairy' },
      invoiceTotalPaise: 12000,
      deliverySubtotalPaise: 12000,
      advanceAppliedPaiseAtIssue: 0,
      version: 1,
    },
    {
      _id: invPausedPrevId,
      shopId: shopAId,
      customerId: custPausedId,
      billingPeriodId: new mongoose.Types.ObjectId(),
      billingMonth: prevMonth,
      invoiceNumber: 'INV-0002',
      invoiceType: 'REGULAR_MONTHLY',
      invoiceStatus: 'POSTED',
      issueDate: `${currentMonth}-01`,
      dueDate: `${currentMonth}-28`,
      periodStartDate: `${prevMonth}-01`,
      periodEndDateExclusive: `${currentMonth}-01`,
      customerSnapshot: {
        customerCode: 'C002',
        fullName: 'Paused Customer',
        mobile: '9811000002',
        addressLine1: '2 Lane',
        city: 'Pune',
        state: 'MH',
        status: 'PAUSED',
      },
      shopSnapshot: { shopName: 'Kamdhenu Dairy' },
      invoiceTotalPaise: 10000,
      deliverySubtotalPaise: 10000,
      advanceAppliedPaiseAtIssue: 10000,
      version: 1,
    },
    {
      _id: invVoidedPrevId,
      shopId: shopAId,
      customerId: custInactiveId,
      billingPeriodId: new mongoose.Types.ObjectId(),
      billingMonth: prevMonth,
      invoiceNumber: 'INV-0003',
      invoiceType: 'REGULAR_MONTHLY',
      invoiceStatus: 'VOIDED',
      issueDate: `${currentMonth}-01`,
      dueDate: `${currentMonth}-08`,
      periodStartDate: `${prevMonth}-01`,
      periodEndDateExclusive: `${currentMonth}-01`,
      customerSnapshot: {
        customerCode: 'C003',
        fullName: 'Inactive Customer',
        mobile: '9811000003',
        addressLine1: '3 Lane',
        city: 'Pune',
        state: 'MH',
        status: 'INACTIVE',
      },
      shopSnapshot: { shopName: 'Kamdhenu Dairy' },
      invoiceTotalPaise: 5000,
      deliverySubtotalPaise: 5000,
      advanceAppliedPaiseAtIssue: 0,
      version: 2,
    },
    {
      _id: invShopBPrevId,
      shopId: shopBId,
      customerId: custBId,
      billingPeriodId: new mongoose.Types.ObjectId(),
      billingMonth: prevMonth,
      invoiceNumber: 'OTH-0001',
      invoiceType: 'REGULAR_MONTHLY',
      invoiceStatus: 'POSTED',
      issueDate: `${currentMonth}-01`,
      dueDate: `${currentMonth}-08`,
      periodStartDate: `${prevMonth}-01`,
      periodEndDateExclusive: `${currentMonth}-01`,
      customerSnapshot: {
        customerCode: 'B001',
        fullName: 'Shop B Customer',
        mobile: '9811000099',
        addressLine1: '99 Lane',
        city: 'Nashik',
        state: 'MH',
        status: 'ACTIVE',
      },
      shopSnapshot: { shopName: 'Other Dairy Shop' },
      invoiceTotalPaise: 99900,
      deliverySubtotalPaise: 99900,
      advanceAppliedPaiseAtIssue: 0,
      version: 1,
    }
  );

  // Payment of ₹50 allocated to invActivePrevId (leaving ₹70 due)
  // Advance payment of ₹150 for invPausedPrevId (₹100 allocated -> PAID + ₹50 remaining advance)
  const payActiveId = new mongoose.Types.ObjectId();
  const payPausedId = new mongoose.Types.ObjectId();
  stores.customerPayments.push(
    {
      _id: payActiveId,
      shopId: shopAId,
      customerId: custActiveId,
      paymentNumber: 'RCPT-0001',
      amountPaise: 5000,
      paymentDate: `${currentMonth}-02`,
      paymentMethod: 'CASH',
      paymentStatus: 'POSTED',
    },
    {
      _id: payPausedId,
      shopId: shopAId,
      customerId: custPausedId,
      paymentNumber: 'RCPT-0002',
      amountPaise: 15000,
      paymentDate: `${currentMonth}-02`,
      paymentMethod: 'UPI',
      paymentStatus: 'POSTED',
    }
  );

  stores.paymentAllocations.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custActiveId,
      creditSourceType: 'PAYMENT',
      creditSourceId: payActiveId,
      targetType: 'INVOICE',
      targetId: invActivePrevId,
      allocatedAmountPaise: 5000,
      allocationDate: `${currentMonth}-02`,
      allocationStatus: 'ACTIVE',
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custPausedId,
      creditSourceType: 'PAYMENT',
      creditSourceId: payPausedId,
      targetType: 'INVOICE',
      targetId: invPausedPrevId,
      allocatedAmountPaise: 10000,
      allocationDate: `${currentMonth}-02`,
      allocationStatus: 'ACTIVE',
    }
  );

  stores.customerLedgerEntries.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custActiveId,
      entryNumber: 'LED-0001',
      entryType: 'INVOICE_ISSUE',
      direction: 'DEBIT',
      amountPaise: 12000,
      businessDate: `${currentMonth}-01`,
      sourceType: 'INVOICE',
      sourceId: invActivePrevId,
      relatedInvoiceId: invActivePrevId,
      description: 'Monthly Bill INV-0001',
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custActiveId,
      entryNumber: 'LED-0002',
      entryType: 'PAYMENT_RECEIPT',
      direction: 'CREDIT',
      amountPaise: 5000,
      businessDate: `${currentMonth}-02`,
      sourceType: 'PAYMENT',
      sourceId: payActiveId,
      description: 'Payment RCPT-0001',
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custPausedId,
      entryNumber: 'LED-0003',
      entryType: 'INVOICE_ISSUE',
      direction: 'DEBIT',
      amountPaise: 10000,
      businessDate: `${currentMonth}-01`,
      sourceType: 'INVOICE',
      sourceId: invPausedPrevId,
      relatedInvoiceId: invPausedPrevId,
      description: 'Monthly Bill INV-0002',
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custPausedId,
      entryNumber: 'LED-0004',
      entryType: 'PAYMENT_RECEIPT',
      direction: 'CREDIT',
      amountPaise: 15000,
      businessDate: `${currentMonth}-02`,
      sourceType: 'PAYMENT',
      sourceId: payPausedId,
      description: 'Payment RCPT-0002',
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custInactiveId,
      entryNumber: 'LED-0005',
      entryType: 'INVOICE_ISSUE',
      direction: 'DEBIT',
      amountPaise: 5000,
      businessDate: `${currentMonth}-01`,
      sourceType: 'INVOICE',
      sourceId: invVoidedPrevId,
      relatedInvoiceId: invVoidedPrevId,
      description: 'Monthly Bill INV-0003',
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custInactiveId,
      entryNumber: 'LED-0006',
      entryType: 'INVOICE_VOID_REVERSAL',
      direction: 'CREDIT',
      amountPaise: 5000,
      businessDate: `${currentMonth}-01`,
      sourceType: 'INVOICE',
      sourceId: invVoidedPrevId,
      relatedInvoiceId: invVoidedPrevId,
      description: 'Voided INV-0003',
    }
  );

  // Unbilled deliveries in currentMonth (for active + inactive customer) and unlocked in prevMonth for inactive customer
  stores.deliveryItems.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      deliveryStopId: new mongoose.Types.ObjectId(),
      customerId: custInactiveId,
      productId,
      deliveryDate: `${prevMonth}-15`,
      deliveryShift: 'MORNING',
      occurrenceKey: `k-inact-${prevMonth}-15`,
      sourceType: 'RECURRING_SUBSCRIPTION',
      productNameSnapshot: 'Buffalo Milk',
      baseUnitSnapshot: 'ML',
      displayUnitSnapshot: 'LITRE',
      pricingQuantityBaseSnapshot: 1000,
      pricePaiseSnapshot: 7000,
      rateStatus: 'RESOLVED',
      plannedQuantityBase: 1000,
      deliveredQuantityBase: 1000,
      actualAmountPaise: 7000,
      status: 'DELIVERED',
      billingLockStatus: 'UNLOCKED',
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      deliveryStopId: new mongoose.Types.ObjectId(),
      customerId: custActiveId,
      productId,
      deliveryDate: `${currentMonth}-01`,
      deliveryShift: 'MORNING',
      occurrenceKey: `k-act-${currentMonth}-01`,
      sourceType: 'RECURRING_SUBSCRIPTION',
      productNameSnapshot: 'Buffalo Milk',
      baseUnitSnapshot: 'ML',
      displayUnitSnapshot: 'LITRE',
      pricingQuantityBaseSnapshot: 1000,
      pricePaiseSnapshot: 7000,
      rateStatus: 'RESOLVED',
      plannedQuantityBase: 1000,
      deliveredQuantityBase: 1000,
      actualAmountPaise: 7000,
      status: 'DELIVERED',
      billingLockStatus: 'UNLOCKED',
    }
  );

  const ownerAAgent = request.agent(app);
  await ownerAAgent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'ownera@kamdhenu.in', password: 'OwnerPass123!' })
    .expect(200);

  const ownerBAgent = request.agent(app);
  await ownerBAgent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'ownerb@other.in', password: 'OwnerPass123!' })
    .expect(200);

  const employeeAgent = request.agent(app);
  await employeeAgent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'ridera@kamdhenu.in', password: 'RiderPass123!' })
    .expect(200);

  const adminAgent = request.agent(app);
  await adminAgent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier: 'admin@dailydoodh.in', password: 'AdminPass123!' })
    .expect(200);

  return {
    shopAId,
    shopBId,
    custActiveId,
    custPausedId,
    custInactiveId,
    productId,
    currentMonth,
    prevMonth,
    emptyMonth,
    ownerAAgent,
    ownerBAgent,
    employeeAgent,
    adminAgent,
  };
}

describe('Phase 8.4.1 Regression: Billing Summary & Monthly Billing Report', () => {
  beforeEach(() => {
    failNextInvoiceFind = false;
    for (const key of Object.keys(stores) as Array<keyof typeof stores>) {
      stores[key].length = 0;
    }
  });

  it('returns paymentStatus on every invoice in GET /api/shop/reports/billing (fixes Billing Summary UI TypeError) and preserves accurate totals for previous & current months', async () => {
    const { ownerAAgent, prevMonth, currentMonth } = await seedBillingSummaryFixtures();

    // Previous month billing report (has PARTIALLY_PAID, PAID, and VOIDED invoices)
    const reportRes = await ownerAAgent
      .get(`/api/shop/reports/billing?billingMonth=${prevMonth}`)
      .expect(200);

    expect(reportRes.body.data.billingMonth).toBe(prevMonth);
    expect(reportRes.body.data.summary).toEqual({
      postedCount: 2,
      voidedCount: 1,
      totalBilledPaise: 22000,
      totalAllocatedPaise: 15000,
      totalRemainingPaise: 7000,
    });

    const items = reportRes.body.data.items as Array<Record<string, unknown>>;
    expect(items).toHaveLength(3);

    const activeInv = items.find((i) => i.invoiceNumber === 'INV-0001')!;
    expect(activeInv.paymentStatus).toBe('PARTIALLY_PAID');
    expect(activeInv.allocatedAmountPaise).toBe(5000);
    expect(activeInv.remainingAmountPaise).toBe(7000);
    expect(activeInv.isOverdue).toBe(true);
    expect(typeof activeInv.daysOverdue).toBe('number');

    const pausedInv = items.find((i) => i.invoiceNumber === 'INV-0002')!;
    expect(pausedInv.paymentStatus).toBe('PAID');
    expect(pausedInv.allocatedAmountPaise).toBe(10000);
    expect(pausedInv.remainingAmountPaise).toBe(0);

    const voidedInv = items.find((i) => i.invoiceNumber === 'INV-0003')!;
    expect(voidedInv.invoiceStatus).toBe('VOIDED');
    expect(voidedInv.paymentStatus).toBe('UNPAID');
    expect(voidedInv.remainingAmountPaise).toBe(0);

    // Previous month & current month GET /api/shop/billing/summary
    const prevSummaryRes = await ownerAAgent
      .get(`/api/shop/billing/summary?billingMonth=${prevMonth}`)
      .expect(200);
    expect(prevSummaryRes.body.data.isMonthCompleted).toBe(true);
    expect(prevSummaryRes.body.data.totals.postedInvoicesCount).toBe(2);
    expect(prevSummaryRes.body.data.totals.totalPostedInvoiceAmountPaise).toBe(22000);
    expect(prevSummaryRes.body.data.totals.eligibleUninvoicedCustomersCount).toBe(1); // Inactive customer has unlocked delivered item in prevMonth
    expect(prevSummaryRes.body.data.totals.totalUnbilledDeliveredAmountPaise).toBe(7000);
    expect(prevSummaryRes.body.data.customers.map((c: { customerStatus: string }) => c.customerStatus).sort()).toEqual([
      'ACTIVE',
      'INACTIVE',
      'PAUSED',
    ]);

    const curSummaryRes = await ownerAAgent
      .get(`/api/shop/billing/summary?billingMonth=${currentMonth}`)
      .expect(200);
    expect(curSummaryRes.body.data.isMonthCompleted).toBe(false);
    expect(curSummaryRes.body.data.totals.postedInvoicesCount).toBe(0);
    expect(curSummaryRes.body.data.totals.totalUnbilledDeliveredAmountPaise).toBe(7000);
  });

  it('handles empty billing periods gracefully without errors or fake documents', async () => {
    const { ownerAAgent, emptyMonth } = await seedBillingSummaryFixtures();

    const summaryRes = await ownerAAgent
      .get(`/api/shop/billing/summary?billingMonth=${emptyMonth}`)
      .expect(200);

    expect(summaryRes.body.data.billingMonth).toBe(emptyMonth);
    expect(summaryRes.body.data.billingPeriod).toBeNull();
    expect(summaryRes.body.data.customers).toEqual([]);
    expect(summaryRes.body.data.totals).toMatchObject({
      totalCustomersWithActivity: 0,
      postedInvoicesCount: 0,
      totalPostedInvoiceAmountPaise: 0,
      totalUnbilledDeliveredAmountPaise: 0,
    });

    const reportRes = await ownerAAgent
      .get(`/api/shop/reports/billing?billingMonth=${emptyMonth}`)
      .expect(200);
    expect(reportRes.body.data.billingMonth).toBe(emptyMonth);
    expect(reportRes.body.data.items).toEqual([]);
    expect(reportRes.body.data.summary).toEqual({
      postedCount: 0,
      voidedCount: 0,
      totalBilledPaise: 0,
      totalAllocatedPaise: 0,
      totalRemainingPaise: 0,
    });
  });

  it('keeps outstanding dues and advance balances consistent alongside billing summary', async () => {
    const { ownerAAgent } = await seedBillingSummaryFixtures();

    const duesRes = await ownerAAgent
      .get('/api/shop/reports/outstanding-dues')
      .expect(200);
    expect(duesRes.body.data.totalOutstandingPaise).toBe(7000);
    expect(duesRes.body.data.customersCount).toBe(1);

    const advancesRes = await ownerAAgent
      .get('/api/shop/reports/advances')
      .expect(200);
    expect(advancesRes.body.data.totalAdvanceBalancePaise).toBe(5000);
    expect(advancesRes.body.data.customersCount).toBe(1);
    expect(advancesRes.body.data.items[0].status).toBe('PAUSED');
  });

  it('handles legacy/missing optional fields safely in billing summary, billing report, invoice list, and completeness', async () => {
    const { ownerAAgent, shopAId, productId, prevMonth } =
      await seedBillingSummaryFixtures();

    // Legacy customer missing optional customerCode/mobile/status fields
    const legacyCustId = new mongoose.Types.ObjectId();
    stores.customers.push({
      _id: legacyCustId,
      shopId: shopAId,
      fullName: 'Legacy Dairy Member',
      addressLine1: 'Old Road',
      city: 'Pune',
      state: 'MH',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
    });

    // Legacy invoice missing customerSnapshot and having blank/invalid dueDate
    stores.invoices.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: legacyCustId,
      billingPeriodId: new mongoose.Types.ObjectId(),
      billingMonth: prevMonth,
      invoiceNumber: 'INV-LEGACY-1',
      invoiceType: 'REGULAR_MONTHLY',
      invoiceStatus: 'POSTED',
      issueDate: `${prevMonth}-28`,
      dueDate: '',
      periodStartDate: `${prevMonth}-01`,
      periodEndDateExclusive: `${prevMonth}-28`,
      invoiceTotalPaise: 4500,
      version: 1,
    });

    // Legacy subscription revision missing recurrenceAnchorDate + legacy status history + extra exception missing selectedWeekdays
    const legacySubId = new mongoose.Types.ObjectId();
    stores.customerSubscriptions.push({
      _id: legacySubId,
      shopId: shopAId,
      customerId: legacyCustId,
      productId,
      status: 'ACTIVE',
      deliveryShift: 'MORNING',
    });
    stores.customerSubscriptionRevisions.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      subscriptionId: legacySubId,
      customerId: legacyCustId,
      productId,
      revisionNumber: 1,
      effectiveFromDate: `${prevMonth}-01`,
      lifecycleStatus: 'ACTIVE',
      frequency: 'ALTERNATE_DAYS',
      deliveryShift: 'MORNING',
      quantityBase: 1000,
    });
    stores.customerStatusHistory.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: legacyCustId,
      newStatus: 'ACTIVE',
    });
    stores.customerDeliveryExceptions.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: legacyCustId,
      productId,
      exceptionType: 'EXTRA_REQUIREMENT',
      scopeType: 'SPECIFIC_PRODUCT',
      startDate: `${prevMonth}-05`,
      endDateInclusive: `${prevMonth}-10`,
      applicableShift: 'MORNING',
      recurrenceMode: 'SELECTED_WEEKDAYS',
      status: 'SCHEDULED',
    });

    const summaryRes = await ownerAAgent
      .get(`/api/shop/billing/summary?billingMonth=${prevMonth}`)
      .expect(200);
    const legacyRow = summaryRes.body.data.customers.find(
      (c: { customerId: string }) => c.customerId === String(legacyCustId)
    );
    expect(legacyRow).toBeTruthy();
    expect(legacyRow.customerCode).toBe('');
    expect(legacyRow.mobile).toBe('');

    const reportRes = await ownerAAgent
      .get(`/api/shop/reports/billing?billingMonth=${prevMonth}`)
      .expect(200);
    const legacyInvReport = reportRes.body.data.items.find(
      (i: { invoiceNumber: string }) => i.invoiceNumber === 'INV-LEGACY-1'
    );
    expect(legacyInvReport.paymentStatus).toBe('UNPAID');
    expect(legacyInvReport.isOverdue).toBe(false);
    expect(legacyInvReport.daysOverdue).toBe(0);
    expect(legacyInvReport.customerSnapshot.fullName).toBe('Customer');

    await ownerAAgent
      .get(`/api/shop/invoices?billingMonth=${prevMonth}`)
      .expect(200);

    await ownerAAgent
      .get(`/api/shop/billing-periods/${prevMonth}/completeness`)
      .expect(200);
  });

  it('enforces auth, role permissions, cross-shop isolation, validation, and fails explicitly without faking zero on DB errors', async () => {
    const {
      ownerAAgent,
      ownerBAgent,
      employeeAgent,
      adminAgent,
      prevMonth,
    } = await seedBillingSummaryFixtures();

    // Unauthenticated
    await request(app).get('/api/shop/billing/summary').expect(401);
    await request(app).get('/api/shop/reports/billing').expect(401);

    // Role isolation
    await employeeAgent.get('/api/shop/billing/summary').expect(403);
    await adminAgent.get('/api/shop/billing/summary').expect(403);
    await employeeAgent.get('/api/shop/reports/billing').expect(403);

    // Invalid billing month validation
    await ownerAAgent
      .get('/api/shop/billing/summary?billingMonth=2026-13')
      .expect(400);
    await ownerAAgent
      .get('/api/shop/reports/billing?billingMonth=invalid')
      .expect(400);

    // Cross-shop isolation: Shop B owner only sees Shop B's 99900 invoice, never Shop A's 22000
    const shopBReport = await ownerBAgent
      .get(`/api/shop/reports/billing?billingMonth=${prevMonth}`)
      .expect(200);
    expect(shopBReport.body.data.summary.postedCount).toBe(1);
    expect(shopBReport.body.data.summary.totalBilledPaise).toBe(99900);
    expect(
      shopBReport.body.data.items.some(
        (i: { invoiceNumber: string }) => i.invoiceNumber === 'INV-0001'
      )
    ).toBe(false);

    const shopBSummary = await ownerBAgent
      .get(`/api/shop/billing/summary?billingMonth=${prevMonth}`)
      .expect(200);
    expect(shopBSummary.body.data.totals.totalPostedInvoiceAmountPaise).toBe(99900);

    // Simulated DB query failure -> must return 500 JSON error, never silent zero balances
    failNextInvoiceFind = true;
    const failedSummary = await ownerAAgent
      .get(`/api/shop/billing/summary?billingMonth=${prevMonth}`)
      .expect(500);
    expect(failedSummary.body.success).toBe(false);

    failNextInvoiceFind = true;
    const failedReport = await ownerAAgent
      .get(`/api/shop/reports/billing?billingMonth=${prevMonth}`)
      .expect(500);
    expect(failedReport.body.success).toBe(false);
  });
});
