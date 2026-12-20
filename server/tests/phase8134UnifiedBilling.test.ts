import mongoose from 'mongoose';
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

let simulateLockConflictOnce = false;

function getPathValue(doc: Record<string, unknown>, path: string): unknown {
  if (!path.includes('.')) return doc[path];
  let cur: unknown = doc;
  for (const part of path.split('.')) {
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
      const matched = obj.$in.some((entry) =>
        entry === null
          ? val === null || val === undefined
          : val !== null && val !== undefined && String(entry) === String(val)
      );
      if (!matched) return false;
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

function wrapDoc(col: AnyDoc[], doc: AnyDoc) {
  const wrapper = Object.assign(doc, {
    toJSON() {
      return { ...doc };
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

function makeQuery(col: AnyDoc[], docs: AnyDoc[], single: boolean) {
  let result = [...docs];
  let isLean = false;
  let selectFields: string[] | null = null;
  let limitVal: number | null = null;
  let skipVal = 0;

  const q = {
    select(sel: string | Record<string, 1 | 0>) {
      if (typeof sel === 'string' && !sel.startsWith('+') && !sel.startsWith('-')) {
        selectFields = sel.split(/\s+/).filter(Boolean);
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
          if (selectFields) {
            const picked: AnyDoc = { _id: copy._id };
            for (const f of selectFields) {
              if (f in copy) picked[f] = copy[f];
            }
            return picked;
          }
          return isLean ? copy : wrapDoc(col, d);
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
  if (update.$unset && typeof update.$unset === 'object') {
    for (const k of Object.keys(update.$unset as Record<string, unknown>)) {
      delete doc[k];
    }
  }
  if (update.$inc && typeof update.$inc === 'object') {
    for (const [k, delta] of Object.entries(update.$inc as Record<string, number>)) {
      doc[k] = Number(doc[k] ?? 0) + Number(delta);
    }
  }
  doc.updatedAt = new Date();
}

function buildModelMock(
  getCollection: () => AnyDoc[],
  defaults: Record<string, unknown> = {},
  compositeUniqueKeys: Array<{
    fields: string[];
    partialFilter?: (doc: AnyDoc) => boolean;
  }> = [],
  options: { isDeliveryItem?: boolean } = {}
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
          const dupErr = new Error('E11000 duplicate key') as Error & { code: number };
          dupErr.code = 11000;
          throw dupErr;
        }
      }
    }
    col.push(doc);
    return wrapDoc(col, doc);
  }

  return {
    findOne(filter: Record<string, unknown> = {}) {
      const col = getCollection();
      return makeQuery(col, col.filter((d) => matchesFilter(d, filter)).slice(0, 1), true);
    },
    findById(id: unknown) {
      const col = getCollection();
      return makeQuery(col, col.filter((d) => String(d._id) === String(id)).slice(0, 1), true);
    },
    find(filter: Record<string, unknown> = {}) {
      const col = getCollection();
      return makeQuery(col, col.filter((d) => matchesFilter(d, filter)), false);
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
    async updateOne(filter: Record<string, unknown>, update: Record<string, unknown>) {
      const target = getCollection().find((d) => matchesFilter(d, filter));
      if (!target) return { modifiedCount: 0 };
      applyUpdateOps(target, update);
      return { modifiedCount: 1 };
    },
    async updateMany(filter: Record<string, unknown>, update: Record<string, unknown>) {
      if (
        options.isDeliveryItem &&
        simulateLockConflictOnce &&
        (update.$set as Record<string, unknown> | undefined)?.billingLockStatus === 'LOCKED'
      ) {
        simulateLockConflictOnce = false;
        return { modifiedCount: 0 };
      }
      let modifiedCount = 0;
      for (const doc of getCollection()) {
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
      opts: { upsert?: boolean; new?: boolean } = {}
    ) {
      const col = getCollection();
      let target = col.find((d) => matchesFilter(d, filter));
      if (!target && opts.upsert) {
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
      return makeQuery(col, target ? [target] : [], true);
    },
    async deleteMany(filter: Record<string, unknown> = {}) {
      const col = getCollection();
      let deletedCount = 0;
      for (let i = col.length - 1; i >= 0; i -= 1) {
        if (matchesFilter(col[i], filter)) {
          col.splice(i, 1);
          deletedCount += 1;
        }
      }
      return { deletedCount };
    },
    async distinct(field: string, filter: Record<string, unknown> = {}) {
      const seen = new Set<string>();
      const out: unknown[] = [];
      for (const doc of getCollection().filter((d) => matchesFilter(d, filter))) {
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
  UserModel: buildModelMock(() => stores.users, { status: 'ACTIVE', tokenVersion: 0 }),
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
    storePickupSettings: { enabled: false },
  }),
}));
vi.mock('../src/models/Plan.ts', () => ({
  PlanModel: buildModelMock(() => stores.plans, { isActive: true, features: [] }),
}));
vi.mock('../src/models/ShopSubscription.ts', () => ({
  ShopSubscriptionModel: buildModelMock(() => stores.subscriptions, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/PlatformSettings.ts', () => ({
  PlatformSettingsModel: buildModelMock(() => stores.settings, {
    singletonKey: 'GLOBAL',
    applicationName: 'DailyDoodh',
    defaultCurrency: 'INR',
    defaultTimezone: 'Asia/Kolkata',
  }),
}));
vi.mock('../src/models/AuditLog.ts', () => ({
  AuditLogModel: buildModelMock(() => stores.auditLogs, { safeMetadata: {} }),
}));
vi.mock('../src/models/EmployeeProfile.ts', () => ({
  EmployeeProfileModel: buildModelMock(() => stores.employees, {
    status: 'ACTIVE',
    assignedRouteIds: [],
    permissions: { canManageStorePickup: true },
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
    openingBalanceAsOfDate: '2024-01-01',
    subscriptionVersion: 0,
    exceptionLockVersion: 0,
  }),
}));
vi.mock('../src/models/CustomerStatusHistory.ts', () => ({
  CustomerStatusHistoryModel: buildModelMock(() => stores.customerStatusHistory),
}));
vi.mock('../src/models/CustomerAssignmentHistory.ts', () => ({
  CustomerAssignmentHistoryModel: buildModelMock(() => stores.customerAssignmentHistory),
}));
vi.mock('../src/models/OpeningBalanceHistory.ts', () => ({
  OpeningBalanceHistoryModel: buildModelMock(() => stores.openingBalanceHistory),
}));
vi.mock('../src/models/ShopCounter.ts', () => ({
  ShopCounterModel: buildModelMock(() => stores.shopCounters, {
    invoiceSeq: 0,
    paymentSeq: 0,
    refundSeq: 0,
    adjustmentSeq: 0,
    expenseSeq: 0,
    ledgerEntrySeq: 0,
    bulkBillingJobSeq: 0,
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
  CustomerSubscriptionRevisionModel: buildModelMock(() => stores.customerSubscriptionRevisions, {
    lifecycleStatus: 'ACTIVE',
    selectedWeekdays: [],
    pricingMode: 'STANDARD_RATE',
  }),
}));
vi.mock('../src/models/DeliveryStop.ts', () => ({
  DeliveryStopModel: buildModelMock(() => stores.deliveryStops, {
    status: 'DELIVERED',
    version: 1,
  }),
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
    [{ fields: ['shopId', 'occurrenceKey'] }],
    { isDeliveryItem: true }
  ),
}));
vi.mock('../src/models/DeliveryEvent.ts', () => ({
  DeliveryEventModel: buildModelMock(() => stores.deliveryEvents),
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
  EmployeeLeaveModel: buildModelMock(() => stores.employeeLeaves),
}));
vi.mock('../src/models/TemporaryDeliveryAssignment.ts', () => ({
  TemporaryDeliveryAssignmentModel: buildModelMock(() => stores.temporaryDeliveryAssignments),
}));
vi.mock('../src/models/ShopHoliday.ts', () => ({
  ShopHolidayModel: buildModelMock(() => stores.shopHolidays, { status: 'SCHEDULED' }),
}));
vi.mock('../src/models/OperationalExceptionEvent.ts', () => ({
  OperationalExceptionEventModel: buildModelMock(() => stores.operationalExceptionEvents),
}));
vi.mock('../src/models/BillingPeriod.ts', () => ({
  BillingPeriodModel: buildModelMock(
    () => stores.billingPeriods,
    { status: 'OPEN', version: 1, totalGeneratedInvoices: 0, totalPostedInvoices: 0 },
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
    [{ fields: ['shopId', 'customerId'] }]
  ),
}));
vi.mock('../src/models/CustomerLedgerEntry.ts', () => ({
  CustomerLedgerEntryModel: buildModelMock(() => stores.customerLedgerEntries),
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
  ExpenseModel: buildModelMock(() => stores.expenses),
}));
vi.mock('../src/models/ExpenseCategory.ts', () => ({
  ExpenseCategoryModel: buildModelMock(() => stores.expenseCategories),
}));
vi.mock('../src/models/FinancialAdjustment.ts', () => ({
  FinancialAdjustmentModel: buildModelMock(() => stores.financialAdjustments),
}));
vi.mock('../src/models/FinancialAuditEvent.ts', () => ({
  FinancialAuditEventModel: buildModelMock(() => stores.financialAuditEvents),
}));
vi.mock('../src/models/FinancialOperationRequest.ts', () => ({
  FinancialOperationRequestModel: buildModelMock(
    () => stores.financialOperationRequests,
    { status: 'COMPLETED', responseStatusCode: 200 },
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
    [
      {
        fields: ['shopId', 'deliveryItemId'],
        partialFilter: (d) => d.sourceStatus === 'ACTIVE',
      },
    ]
  ),
}));
vi.mock('../src/models/InvoiceLine.ts', () => ({
  InvoiceLineModel: buildModelMock(() => stores.invoiceLines),
}));
vi.mock('../src/models/PaymentAllocation.ts', () => ({
  PaymentAllocationModel: buildModelMock(() => stores.paymentAllocations, {
    allocationStatus: 'ACTIVE',
  }),
}));

import { env } from '../src/config/env.ts';
import {
  FULFILMENT_MODES,
  STORE_PICKUP_BILLING_INTEGRATION_READY,
} from '../src/constants/domain.ts';
import {
  closeBillingPeriod,
  generateCustomerInvoice,
  getInvoiceDetail,
  getMonthlyBillingCompleteness,
  previewCustomerMonthlyInvoice,
  reissueInvoice,
  startBulkMonthlyBillingJob,
  voidInvoice,
} from '../src/services/billingService.ts';
import { transitionCustomerSubscriptionStatus } from '../src/services/customerSubscriptionService.ts';
import { runFinancialReconciliationReport } from '../src/services/financialReconciliationService.ts';
import {
  generateInvoicePdfBuffer,
  prepareInvoicePdfPayload,
} from '../src/services/invoicePdfService.ts';
import {
  cancelPickupItem,
  confirmPickupItem,
  markPickupItemNotCollected,
  undoPickupItem,
} from '../src/services/pickupService.ts';
import {
  buildInvoiceFulfilmentSummary,
  buildLineLevelFulfilmentSummary,
  classifyDeliveryItemForBilling,
} from '../src/utils/fulfilmentBilling.ts';

describe('Phase 8.13.4 — Unified Pickup & Delivery Billing', () => {
  const shopId = new mongoose.Types.ObjectId();
  const otherShopId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const customerId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();
  const billingMonth = '2025-01';

  const actor = {
    userId: ownerId.toString(),
    role: 'SHOP_OWNER' as const,
  };

  function seedBaseShopAndCustomer(openingOverride: Record<string, unknown> = {}) {
    stores.shops.push({
      _id: shopId,
      shopCode: 'SHP01',
      shopName: 'Sunrise Dairy',
      ownerName: 'Ramesh',
      mobile: '9876543210',
      email: 'owner@sunrisedairy.test',
      address: '12 Main Road',
      city: 'Hyderabad',
      state: 'Telangana',
      postalCode: '500001',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      billingCycle: 'CALENDAR_MONTH',
      status: 'ACTIVE',
      invoicePrefix: 'INV',
      defaultInvoiceDueDays: 7,
      showPreviousBalanceOnInvoice: true,
      showPaymentInstructionsOnInvoice: true,
      upiId: 'sunrise@upi',
      storePickupSettings: { enabled: true },
    });
    stores.subscriptions.push({
      _id: new mongoose.Types.ObjectId(),
      shopId,
      status: 'ACTIVE',
      moduleEntitlements: [
        {
          module: 'DELIVERY',
          status: 'ACTIVE',
          source: 'PLATFORM_GRANTED',
          effectiveFrom: new Date('2024-01-01T00:00:00Z'),
          expiresAt: null,
          isComplimentary: false,
          reason: null,
        },
        {
          module: 'PICKUP',
          status: 'ACTIVE',
          source: 'PLATFORM_GRANTED',
          effectiveFrom: new Date('2024-01-01T00:00:00Z'),
          expiresAt: null,
          isComplimentary: false,
          reason: null,
        },
      ],
    });
    stores.shops.push({
      _id: otherShopId,
      shopCode: 'SHP02',
      shopName: 'Other Dairy',
      ownerName: 'Suresh',
      mobile: '9876500000',
      email: 'other@dairy.test',
      address: '99 Cross Road',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      billingCycle: 'CALENDAR_MONTH',
      status: 'ACTIVE',
      invoicePrefix: 'INV',
      defaultInvoiceDueDays: 7,
      storePickupSettings: { enabled: false },
    });
    stores.shopCounters.push({
      _id: new mongoose.Types.ObjectId(),
      shopId,
      invoiceSeq: 0,
      paymentSeq: 0,
      ledgerEntrySeq: 0,
      bulkBillingJobSeq: 0,
    });
    stores.products.push({
      _id: productId,
      shopId,
      name: 'Buffalo Milk',
      code: 'BM1',
      baseUnit: 'ML',
      displayUnit: 'L',
      pricingQuantityBase: 1000,
      status: 'ACTIVE',
    });
    stores.customers.push({
      _id: customerId,
      shopId,
      customerCode: 'CUST01',
      fullName: 'Asha Devi',
      mobile: '9988776655',
      addressLine1: 'Plot 5',
      locality: 'Banjara Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      postalCode: '500034',
      status: 'ACTIVE',
      preferredShift: 'MORNING',
      openingBalanceType: 'NONE',
      openingBalancePaise: 0,
      openingBalanceAsOfDate: '2024-12-01',
      openingBalanceConsumed: false,
      ...openingOverride,
    });
    stores.customerStatusHistory.push({
      _id: new mongoose.Types.ObjectId(),
      shopId,
      customerId,
      newStatus: 'ACTIVE',
      effectiveDate: '2024-12-01',
      changedAt: new Date('2024-12-01T00:00:00Z'),
    });
  }

  function addItem(overrides: Record<string, unknown>) {
    const id = new mongoose.Types.ObjectId();
    const stopId =
      (overrides.deliveryStopId as mongoose.Types.ObjectId | undefined) ??
      new mongoose.Types.ObjectId();
    const doc: AnyDoc = {
      _id: id,
      shopId,
      customerId,
      deliveryStopId: stopId,
      deliveryDate: '2025-01-10',
      deliveryShift: 'MORNING',
      sourceType: 'EXTRA_ORDER',
      occurrenceKey: `occ-${id.toString()}`,
      productId,
      productNameSnapshot: 'Buffalo Milk',
      baseUnitSnapshot: 'ML',
      displayUnitSnapshot: 'L',
      scheduledQuantityBase: 1000,
      deliveredQuantityBase: 1000,
      pricePaiseSnapshot: 8000,
      pricingQuantityBaseSnapshot: 1000,
      pricingModeSnapshot: 'STANDARD_RATE',
      actualAmountPaise: 8000,
      rateStatus: 'RESOLVED',
      status: 'DELIVERED',
      billingLockStatus: 'UNLOCKED',
      lockedInvoiceId: null,
      version: 1,
      ...overrides,
    };
    stores.deliveryItems.push(doc);
    return doc;
  }

  beforeEach(() => {
    for (const key of Object.keys(stores) as Array<keyof typeof stores>) {
      stores[key].length = 0;
    }
    simulateLockConflictOnce = false;
  });

  describe('1. Shared billing eligibility & double-count safeguards', () => {
    it('classifies legacy HOME_DELIVERY, COLLECTED, PARTIALLY_COLLECTED, and inline extra without double-counting', () => {
      const legacyHome = classifyDeliveryItemForBilling({
        status: 'DELIVERED',
        deliveredQuantityBase: 1000,
        actualAmountPaise: 8000,
        rateStatus: 'RESOLVED',
      });
      expect(legacyHome).toEqual({
        kind: 'ELIGIBLE',
        fulfilmentMode: 'HOME_DELIVERY',
        pickupStatus: null,
        billableQuantityBase: 1000,
        includedExtraQuantityBase: 0,
        billableAmountPaise: 8000,
      });

      // Scheduled 1L, picked up 1L + 0.5L extra => deliveredQuantityBase = 1500ml, amount = ₹120 (12000p)
      const pickupWithExtra = classifyDeliveryItemForBilling({
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'COLLECTED',
        scheduledQuantityBase: 1000,
        deliveredQuantityBase: 1500,
        extraQuantityBase: 500,
        pricePaiseSnapshot: 8000,
        pricingQuantityBaseSnapshot: 1000,
        actualAmountPaise: 12000,
        rateStatus: 'RESOLVED',
      });
      expect(pickupWithExtra).toEqual({
        kind: 'ELIGIBLE',
        fulfilmentMode: 'STORE_PICKUP',
        pickupStatus: 'COLLECTED',
        billableQuantityBase: 1500,
        includedExtraQuantityBase: 500,
        billableAmountPaise: 12000,
      });

      const partialPickup = classifyDeliveryItemForBilling({
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'PARTIALLY_COLLECTED',
        scheduledQuantityBase: 2000,
        deliveredQuantityBase: 1000,
        extraQuantityBase: 0,
        pricePaiseSnapshot: 8000,
        pricingQuantityBaseSnapshot: 1000,
        actualAmountPaise: 8000,
        rateStatus: 'RESOLVED',
      });
      expect(partialPickup.kind).toBe('ELIGIBLE');
      if (partialPickup.kind === 'ELIGIBLE') {
        expect(partialPickup.billableQuantityBase).toBe(1000);
        expect(partialPickup.billableAmountPaise).toBe(8000);
        expect(partialPickup.pickupStatus).toBe('PARTIALLY_COLLECTED');
      }
    });

    it('rejects double-counted snapshot amount, extra > collected, invalid HYBRID mode, and status conflicts', () => {
      const doubleCounted = classifyDeliveryItemForBilling({
        _id: 'item-1',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'COLLECTED',
        deliveredQuantityBase: 1500,
        extraQuantityBase: 500,
        pricePaiseSnapshot: 8000,
        pricingQuantityBaseSnapshot: 1000,
        actualAmountPaise: 16000, // tampered: (1500 + 500) * 80
        rateStatus: 'RESOLVED',
      });
      expect(doubleCounted.kind).toBe('CONFLICT');
      if (doubleCounted.kind === 'CONFLICT') {
        expect(doubleCounted.conflictCode).toBe('PICKUP_AMOUNT_SNAPSHOT_MISMATCH');
      }

      const extraTooBig = classifyDeliveryItemForBilling({
        _id: 'item-2',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'COLLECTED',
        deliveredQuantityBase: 1000,
        extraQuantityBase: 1500,
        pricePaiseSnapshot: 8000,
        pricingQuantityBaseSnapshot: 1000,
        actualAmountPaise: 8000,
      });
      expect(extraTooBig.kind).toBe('CONFLICT');
      if (extraTooBig.kind === 'CONFLICT') {
        expect(extraTooBig.conflictCode).toBe('EXTRA_EXCEEDS_COLLECTED_QUANTITY');
      }

      const rawHybrid = classifyDeliveryItemForBilling({
        _id: 'item-3',
        fulfilmentMode: 'HYBRID',
        status: 'DELIVERED',
        deliveredQuantityBase: 1000,
        actualAmountPaise: 8000,
      });
      expect(rawHybrid.kind).toBe('CONFLICT');
      if (rawHybrid.kind === 'CONFLICT') {
        expect(rawHybrid.conflictCode).toBe('INVALID_ITEM_FULFILMENT_MODE');
      }

      const statusConflict = classifyDeliveryItemForBilling({
        _id: 'item-4',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'PENDING',
        deliveredQuantityBase: 1000,
        actualAmountPaise: 8000,
      });
      expect(statusConflict.kind).toBe('CONFLICT');
      if (statusConflict.kind === 'CONFLICT') {
        expect(statusConflict.conflictCode).toBe('PICKUP_STATUS_CONFLICT');
      }

      expect(
        classifyDeliveryItemForBilling({
          fulfilmentMode: 'STORE_PICKUP',
          status: 'NOT_DELIVERED',
          pickupStatus: 'NOT_COLLECTED',
        }).kind
      ).toBe('EXCLUDED');
      expect(
        classifyDeliveryItemForBilling({
          fulfilmentMode: 'STORE_PICKUP',
          status: 'CANCELLED',
          pickupStatus: 'CANCELLED',
        }).kind
      ).toBe('EXCLUDED');
      expect(
        classifyDeliveryItemForBilling({
          fulfilmentMode: 'STORE_PICKUP',
          status: 'DELIVERED',
          pickupStatus: 'COLLECTED',
          rateStatus: 'RATE_UNAVAILABLE',
        }).kind
      ).toBe('RATE_UNAVAILABLE');
    });

    it('summarizes fulfilment buckets without double-counting extraQuantityBase', () => {
      const summary = buildInvoiceFulfilmentSummary([
        {
          fulfilmentMode: 'HOME_DELIVERY',
          deliveryDate: '2025-01-02',
          deliveryStopId: 's1',
          deliveredQuantityBase: 1000,
          actualAmountPaise: 8000,
          baseUnitSnapshot: 'ML',
          displayUnitSnapshot: 'L',
        },
        {
          fulfilmentMode: 'STORE_PICKUP',
          deliveryDate: '2025-01-03',
          deliveryStopId: 's2',
          deliveredQuantityBase: 1500,
          extraQuantityBase: 500,
          actualAmountPaise: 12000,
          baseUnitSnapshot: 'ML',
          displayUnitSnapshot: 'L',
        },
      ]);
      expect(summary.isMixedFulfilment).toBe(true);
      expect(summary.homeDeliverySubtotalPaise).toBe(8000);
      expect(summary.storePickupSubtotalPaise).toBe(12000);
      expect(summary.combinedSubtotalPaise).toBe(20000);
      expect(summary.storePickupQuantityByUnit[0].quantityBase).toBe(1500);
      expect(summary.storePickupIncludedExtraQuantityByUnit[0].quantityBase).toBe(500);

      const lineSummary = buildLineLevelFulfilmentSummary([
        { fulfilmentMode: undefined, deliveredOccurrenceCount: 1, lineAmountPaise: 8000, quantityBase: 1000, baseUnit: 'ML', displayUnit: 'L' },
        { fulfilmentMode: 'STORE_PICKUP', deliveredOccurrenceCount: 1, lineAmountPaise: 12000, quantityBase: 1500, baseUnit: 'ML', displayUnit: 'L' },
      ]);
      expect(lineSummary.isMixedFulfilment).toBe(true);
      expect(lineSummary.homeDeliverySubtotalPaise).toBe(8000);
      expect(lineSummary.storePickupSubtotalPaise).toBe(12000);
    });
  });

  describe('2. Pure STORE_PICKUP, HYBRID, partial/extra, mixed stop, and exclusions', () => {
    it('previews and generates a pure STORE_PICKUP monthly invoice and locks pickup items', async () => {
      seedBaseShopAndCustomer();
      const pickup1 = addItem({
        deliveryDate: '2025-01-05',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'COLLECTED',
        scheduledQuantityBase: 1000,
        deliveredQuantityBase: 1500,
        extraQuantityBase: 500,
        actualAmountPaise: 12000,
      });
      const pickupPartial = addItem({
        deliveryDate: '2025-01-06',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'PARTIALLY_COLLECTED',
        scheduledQuantityBase: 2000,
        deliveredQuantityBase: 1000,
        extraQuantityBase: 0,
        actualAmountPaise: 8000,
      });
      // Excluded records
      addItem({
        deliveryDate: '2025-01-07',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'NOT_DELIVERED',
        pickupStatus: 'NOT_COLLECTED',
        deliveredQuantityBase: 0,
        actualAmountPaise: 0,
      });
      addItem({
        deliveryDate: '2025-01-08',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'CANCELLED',
        pickupStatus: 'CANCELLED',
        deliveredQuantityBase: 0,
        actualAmountPaise: 0,
      });

      const preview = await previewCustomerMonthlyInvoice(shopId, {
        customerId: customerId.toString(),
        billingMonth,
      });
      expect(preview.canPostInvoice).toBe(true);
      expect(preview.deliverySubtotalPaise).toBe(20000);
      expect(preview.fulfilmentSummary?.hasStorePickup).toBe(true);
      expect(preview.fulfilmentSummary?.hasHomeDelivery).toBe(false);
      expect(preview.groupedLines).toHaveLength(1);
      expect(preview.groupedLines[0].description).toContain('(Store Pickup)');
      expect(preview.groupedLines[0].quantityBase).toBe(2500);
      expect(preview.groupedLines[0].includedExtraQuantityBase).toBe(500);

      const generated = await generateCustomerInvoice(
        shopId,
        ownerId,
        'SHOP_OWNER',
        {
          customerId: customerId.toString(),
          billingMonth,
          operationId: 'op-pickup-only-1',
        }
      );
      const inv = generated.invoice as unknown as AnyDoc;
      expect(inv.invoiceTotalPaise).toBe(20000);
      expect(inv.storePickupItemCount).toBe(2);
      expect(inv.storePickupSubtotalPaise).toBe(20000);
      expect(inv.homeDeliveryItemCount).toBe(0);

      // Delivery items locked atomically
      expect(
        stores.deliveryItems.find((d) => String(d._id) === String(pickup1._id))?.billingLockStatus
      ).toBe('LOCKED');
      expect(
        stores.deliveryItems.find((d) => String(d._id) === String(pickupPartial._id))
          ?.billingLockStatus
      ).toBe('LOCKED');

      // Single debit ledger entry
      const debits = stores.customerLedgerEntries.filter(
        (e) => e.entryType === 'INVOICE_POSTED'
      );
      expect(debits).toHaveLength(1);
      expect(debits[0].amountPaise).toBe(20000);

      // Source rows preserve fulfilmentMode, pickupStatusSnapshot, and positive extraQuantityBase
      expect(stores.invoiceDeliverySources).toHaveLength(2);
      const src1 = stores.invoiceDeliverySources.find(
        (s) => String(s.deliveryItemId) === String(pickup1._id)
      );
      expect(src1?.fulfilmentMode).toBe('STORE_PICKUP');
      expect(src1?.pickupStatusSnapshot).toBe('COLLECTED');
      expect(src1?.extraQuantityBase).toBe(500);
    });

    it('generates a unified HYBRID invoice (including shared DeliveryStop) with separate mode lines and single balance', async () => {
      seedBaseShopAndCustomer();
      const sharedStopId = new mongoose.Types.ObjectId();
      addItem({
        deliveryDate: '2025-01-10',
        deliveryStopId: sharedStopId,
        fulfilmentMode: 'HOME_DELIVERY',
        status: 'DELIVERED',
        deliveredQuantityBase: 1000,
        actualAmountPaise: 8000,
      });
      addItem({
        deliveryDate: '2025-01-10',
        deliveryStopId: sharedStopId,
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'COLLECTED',
        deliveredQuantityBase: 2000,
        actualAmountPaise: 16000,
      });

      const generated = await generateCustomerInvoice(
        shopId,
        ownerId,
        'SHOP_OWNER',
        {
          customerId: customerId.toString(),
          billingMonth,
          operationId: 'op-hybrid-1',
        }
      );
      const inv = generated.invoice as unknown as AnyDoc;
      expect(inv.invoiceTotalPaise).toBe(24000);
      expect(inv.homeDeliveryItemCount).toBe(1);
      expect(inv.homeDeliverySubtotalPaise).toBe(8000);
      expect(inv.storePickupItemCount).toBe(1);
      expect(inv.storePickupSubtotalPaise).toBe(16000);

      const detail = await getInvoiceDetail(shopId, String(inv._id));
      expect(detail.fulfilmentSummary?.isMixedFulfilment).toBe(true);
      expect(detail.lines).toHaveLength(2);
      // HOME_DELIVERY line first with legacy naming; STORE_PICKUP line second with suffix
      expect(detail.lines[0].fulfilmentMode).toBe('HOME_DELIVERY');
      expect(detail.lines[0].description).toBe('Buffalo Milk');
      expect(detail.lines[0].lineAmountPaise).toBe(8000);
      expect(detail.lines[1].fulfilmentMode).toBe('STORE_PICKUP');
      expect(detail.lines[1].description).toBe('Buffalo Milk (Store Pickup)');
      expect(detail.lines[1].lineAmountPaise).toBe(16000);
    });

    it('blocks invoice generation on tampered/conflicting STORE_PICKUP amount snapshot (409 CONFLICTING_DELIVERY_RECORDS)', async () => {
      seedBaseShopAndCustomer();
      addItem({
        deliveryDate: '2025-01-11',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'COLLECTED',
        deliveredQuantityBase: 1500,
        extraQuantityBase: 500,
        actualAmountPaise: 16000, // double-counted extra
      });

      const preview = await previewCustomerMonthlyInvoice(shopId, {
        customerId: customerId.toString(),
        billingMonth,
      });
      expect(preview.canPostInvoice).toBe(false);
      expect(preview.blockers.some((b) => b.code === 'CONFLICTING_DELIVERY_RECORDS')).toBe(true);

      await expect(
        generateCustomerInvoice(shopId, ownerId, 'SHOP_OWNER', {
          customerId: customerId.toString(),
          billingMonth,
          operationId: 'op-conflict-1',
        })
      ).rejects.toMatchObject({ statusCode: 409, code: 'CONFLICTING_DELIVERY_RECORDS' });
    });
  });

  describe('3. Completeness detection, period close & temporary fulfilment overrides', () => {
    it('detects missing STORE_PICKUP occurrences, pending ad-hoc pickups, and conflicting rows, while honoring FULFILMENT_OVERRIDE & holidays', async () => {
      seedBaseShopAndCustomer();
      const subId = new mongoose.Types.ObjectId();
      stores.customerSubscriptions.push({
        _id: subId,
        shopId,
        customerId,
        productId,
        deliveryShift: 'MORNING',
        status: 'ACTIVE',
        fulfilmentMode: 'STORE_PICKUP',
        version: 1,
      });
      stores.customerSubscriptionRevisions.push({
        _id: new mongoose.Types.ObjectId(),
        shopId,
        subscriptionId: subId,
        customerId,
        productId,
        revisionNumber: 1,
        effectiveFromDate: '2025-01-01',
        effectiveToDateExclusive: '2025-01-04',
        lifecycleStatus: 'ACTIVE',
        fulfilmentMode: 'STORE_PICKUP',
        deliveryShift: 'MORNING',
        frequency: 'DAILY',
        quantityBase: 1000,
        pricingMode: 'STANDARD_RATE',
        selectedWeekdays: [],
      });
      // Day 2 overridden temporarily to HOME_DELIVERY
      stores.customerDeliveryExceptions.push({
        _id: new mongoose.Types.ObjectId(),
        shopId,
        customerId,
        customerSubscriptionId: subId,
        productId,
        exceptionType: 'FULFILMENT_OVERRIDE',
        scopeType: 'SPECIFIC_SUBSCRIPTION',
        overrideFulfilmentMode: 'HOME_DELIVERY',
        startDate: '2025-01-02',
        endDateInclusive: '2025-01-02',
        applicableShift: 'MORNING',
        status: 'SCHEDULED',
      });
      // Day 3 suppressed by shop holiday
      stores.shopHolidays.push({
        _id: new mongoose.Types.ObjectId(),
        shopId,
        holidayName: 'Dairy Maintenance',
        startDate: '2025-01-03',
        endDateInclusive: '2025-01-03',
        applicableShift: 'ALL_SHIFTS',
        reason: 'Maintenance',
        status: 'SCHEDULED',
      });
      // Unmatched pending ad-hoc EXTRA_ORDER pickup + conflicting row
      const pendingExtra = addItem({
        deliveryDate: '2025-01-12',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'PENDING',
        pickupStatus: 'PENDING',
        deliveredQuantityBase: 0,
        actualAmountPaise: 0,
      });
      addItem({
        deliveryDate: '2025-01-13',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'PENDING', // conflicting
        deliveredQuantityBase: 1000,
        actualAmountPaise: 8000,
      });

      const report = await getMonthlyBillingCompleteness(
        shopId,
        billingMonth,
        customerId.toString()
      );
      expect(report.isComplete).toBe(false);
      expect(report.suppressedOccurrencesCount).toBe(1);
      expect(report.missingOccurrencesCount).toBe(2);
      expect(report.missingPickupOccurrencesCount).toBe(1);
      expect(report.missingHomeDeliveryOccurrencesCount).toBe(1);
      expect(report.pendingPickupOccurrencesCount).toBe(1);
      expect(report.conflictingOccurrencesCount).toBe(1);

      const day1 = report.missingOccurrences.find((m) => m.deliveryDate === '2025-01-01');
      const day2 = report.missingOccurrences.find((m) => m.deliveryDate === '2025-01-02');
      expect(day1?.expectedFulfilmentMode).toBe('STORE_PICKUP');
      expect(day2?.expectedFulfilmentMode).toBe('HOME_DELIVERY');

      // Remove pending item so closeBillingPeriod reaches the conflict check
      stores.deliveryItems.splice(
        stores.deliveryItems.findIndex((d) => String(d._id) === String(pendingExtra._id)),
        1
      );
      await expect(
        closeBillingPeriod(shopId, billingMonth, ownerId, 'SHOP_OWNER', {
          confirm: true,
        })
      ).rejects.toMatchObject({ statusCode: 409, code: 'CONFLICTING_DELIVERIES_BLOCK_CLOSE' });
    });
  });

  describe('4. Duplicate prevention, lock conflicts, locked pickup protection, void & reissue', () => {
    it('prevents duplicate invoice, surfaces concurrent lock conflict, blocks editing locked pickups, and supports void + reissue', async () => {
      seedBaseShopAndCustomer();
      const pickupItem = addItem({
        deliveryDate: '2025-01-14',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'COLLECTED',
        deliveredQuantityBase: 1000,
        actualAmountPaise: 8000,
      });

      // Concurrent lock conflict aborts with 409
      simulateLockConflictOnce = true;
      await expect(
        generateCustomerInvoice(shopId, ownerId, 'SHOP_OWNER', {
          customerId: customerId.toString(),
          billingMonth,
          operationId: 'op-race-1',
        })
      ).rejects.toMatchObject({ statusCode: 409, code: 'DELIVERY_BILLING_LOCK_CONFLICT' });

      // Generate succeeds cleanly
      const gen = await generateCustomerInvoice(shopId, ownerId, 'SHOP_OWNER', {
        customerId: customerId.toString(),
        billingMonth,
        operationId: 'op-gen-1',
      });
      const invId = String((gen.invoice as unknown as AnyDoc)._id);

      // Duplicate monthly invoice rejected
      await expect(
        generateCustomerInvoice(shopId, ownerId, 'SHOP_OWNER', {
          customerId: customerId.toString(),
          billingMonth,
          operationId: 'op-gen-dup',
        })
      ).rejects.toMatchObject({ statusCode: 409, code: 'DUPLICATE_MONTHLY_INVOICE' });

      // All locked pickup mutation entrypoints reject with 409 PICKUP_ITEM_LOCKED
      await expect(
        confirmPickupItem({
          shopId,
          itemId: String(pickupItem._id),
          actorUserId: ownerId,
          actorRole: 'SHOP_OWNER',
          actualQuantityBase: 1000,
          expectedVersion: 2,
          includePricing: true,
          idempotencyKey: 'op-p-confirm',
        })
      ).rejects.toMatchObject({ statusCode: 409, code: 'PICKUP_ITEM_LOCKED' });
      await expect(
        markPickupItemNotCollected({
          shopId,
          itemId: String(pickupItem._id),
          actorUserId: ownerId,
          actorRole: 'SHOP_OWNER',
          expectedVersion: 2,
          includePricing: true,
          idempotencyKey: 'op-p-nc',
        })
      ).rejects.toMatchObject({ statusCode: 409, code: 'PICKUP_ITEM_LOCKED' });
      await expect(
        cancelPickupItem({
          shopId,
          itemId: String(pickupItem._id),
          actorUserId: ownerId,
          actorRole: 'SHOP_OWNER',
          expectedVersion: 2,
          idempotencyKey: 'op-p-cancel',
        })
      ).rejects.toMatchObject({ statusCode: 409, code: 'PICKUP_ITEM_LOCKED' });
      await expect(
        undoPickupItem({
          shopId,
          itemId: String(pickupItem._id),
          actorUserId: ownerId,
          actorRole: 'SHOP_OWNER',
          expectedVersion: 2,
          includePricing: true,
          idempotencyKey: 'op-p-undo',
        })
      ).rejects.toMatchObject({ statusCode: 409, code: 'PICKUP_ITEM_LOCKED' });

      // Void unlocks the pickup item and posts INVOICE_REVERSAL
      await voidInvoice(shopId, invId, ownerId, 'SHOP_OWNER', {
        expectedVersion: 1,
        reason: 'Reissue test',
        confirm: true,
        operationId: 'op-void-1',
      });
      expect(
        stores.deliveryItems.find((d) => String(d._id) === String(pickupItem._id))
          ?.billingLockStatus
      ).toBe('UNLOCKED');
      expect(
        stores.customerLedgerEntries.some((e) => e.entryType === 'INVOICE_REVERSAL')
      ).toBe(true);

      // Reissue replacement invoice cleanly relocks pickup item
      const reissued = await reissueInvoice(shopId, invId, ownerId, 'SHOP_OWNER', {
        operationId: 'op-reissue-1',
      });
      expect((reissued.invoice as unknown as AnyDoc).invoiceTotalPaise).toBe(8000);
      expect(
        stores.deliveryItems.find((d) => String(d._id) === String(pickupItem._id))
          ?.billingLockStatus
      ).toBe('LOCKED');
    });
  });

  describe('5. Bulk billing, advance auto-allocation & reconciliation', () => {
    it('auto-applies opening advance to hybrid invoice and validates locked pickup status in reconciliation', async () => {
      seedBaseShopAndCustomer({
        openingBalanceType: 'ADVANCE',
        openingBalancePaise: 5000,
        openingBalanceAsOfDate: '2024-12-31',
        openingBalanceConsumed: true,
      });
      stores.customerLedgerEntries.push({
        _id: new mongoose.Types.ObjectId(),
        shopId,
        customerId,
        entryNumber: 'LED-OPEN-1',
        entryType: 'OPENING_ADVANCE',
        direction: 'CREDIT',
        amountPaise: 5000,
        currency: 'INR',
        businessDate: '2024-12-31',
        postedAt: new Date('2024-12-31T00:00:00Z'),
        sourceType: 'OPENING_BALANCE',
        sourceId: customerId,
        relatedInvoiceId: null,
        sequenceNumber: 1,
      });
      addItem({
        deliveryDate: '2025-01-15',
        fulfilmentMode: 'HOME_DELIVERY',
        status: 'DELIVERED',
        deliveredQuantityBase: 1000,
        actualAmountPaise: 8000,
      });
      const lockedPickup = addItem({
        deliveryDate: '2025-01-16',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'COLLECTED',
        deliveredQuantityBase: 1000,
        actualAmountPaise: 8000,
      });

      const bulk = await startBulkMonthlyBillingJob(shopId, ownerId, 'SHOP_OWNER', {
        billingMonth,
        operationId: 'op-bulk-hybrid-1',
      });
      expect((bulk.job as unknown as AnyDoc).generatedCount).toBe(1);

      const postedInv = stores.invoices.find((i) => i.invoiceStatus === 'POSTED');
      expect(postedInv?.invoiceTotalPaise).toBe(16000);
      expect(postedInv?.advanceAppliedPaiseAtIssue).toBe(5000);

      const invDetail = await getInvoiceDetail(shopId, String(postedInv!._id));
      expect(invDetail.invoice.remainingAmountPaise).toBe(11000);

      // Healthy reconciliation report
      const healthy = await runFinancialReconciliationReport(shopId);
      expect(
        healthy.anomalies.filter((a) => a.invariantCode === 'SOURCE_DELIVERY_ITEM_MISMATCH')
      ).toHaveLength(0);

      // Corrupt locked pickup item's pickupStatus to PENDING => flagged by reconciliation
      lockedPickup.pickupStatus = 'PENDING';
      const corrupted = await runFinancialReconciliationReport(shopId);
      expect(
        corrupted.anomalies.some((a) => a.invariantCode === 'SOURCE_DELIVERY_ITEM_MISMATCH')
      ).toBe(true);
    });
  });

  describe('6. Legacy compatibility, PDF generation, tenant isolation & activation gate', () => {
    it('omits pickup fields on pure HOME_DELIVERY invoices and renders valid PDF bytes for legacy, hybrid, and voided invoices', async () => {
      seedBaseShopAndCustomer();
      addItem({
        deliveryDate: '2025-01-18',
        // legacy doc with no fulfilmentMode field
        status: 'DELIVERED',
        deliveredQuantityBase: 1000,
        actualAmountPaise: 8000,
      });
      const homeGen = await generateCustomerInvoice(shopId, ownerId, 'SHOP_OWNER', {
        customerId: customerId.toString(),
        billingMonth,
        operationId: 'op-legacy-home',
      });
      const homeInv = homeGen.invoice as unknown as AnyDoc;
      const homeInvId = String(homeInv._id);
      expect(homeInv.storePickupItemCount).toBeUndefined();
      expect(homeInv.homeDeliveryItemCount).toBeUndefined();
      expect(stores.invoiceLines[0].fulfilmentMode).toBeUndefined();

      const homePdfPayload = await prepareInvoicePdfPayload(shopId, homeInvId);
      expect(homePdfPayload.fulfilmentBreakdown.hasStorePickup).toBe(false);
      expect(homePdfPayload.isLegacyReconstructed).toBe(false);
      const homePdf = await generateInvoicePdfBuffer(shopId, homeInvId);
      expect(homePdf.buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');

      // Cross-shop isolation on preview, detail, and PDF
      await expect(
        previewCustomerMonthlyInvoice(otherShopId, {
          customerId: customerId.toString(),
          billingMonth,
        })
      ).rejects.toMatchObject({ statusCode: 404 });
      await expect(getInvoiceDetail(otherShopId, homeInvId)).rejects.toMatchObject({
        statusCode: 404,
      });
      await expect(
        prepareInvoicePdfPayload(otherShopId, homeInvId)
      ).rejects.toMatchObject({ statusCode: 404 });

      // Void pure home invoice, add pickup item, reissue as hybrid & verify hybrid + voided PDFs
      await voidInvoice(shopId, homeInvId, ownerId, 'SHOP_OWNER', {
        expectedVersion: 1,
        reason: 'Add pickup',
        confirm: true,
        operationId: 'op-void-home',
      });
      addItem({
        deliveryDate: '2025-01-19',
        fulfilmentMode: 'STORE_PICKUP',
        status: 'DELIVERED',
        pickupStatus: 'COLLECTED',
        deliveredQuantityBase: 1000,
        actualAmountPaise: 8000,
      });
      const hybridGen = await reissueInvoice(shopId, homeInvId, ownerId, 'SHOP_OWNER', {
        operationId: 'op-reissue-hybrid',
      });
      const hybridInvId = String((hybridGen.invoice as unknown as AnyDoc)._id);
      const hybridPayload = await prepareInvoicePdfPayload(shopId, hybridInvId);
      expect(hybridPayload.fulfilmentBreakdown.isMixedFulfilment).toBe(true);
      const hybridPdf = await generateInvoicePdfBuffer(shopId, hybridInvId);
      expect(hybridPdf.buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');

      // Void hybrid invoice and confirm voided hybrid PDF renders cleanly
      await voidInvoice(shopId, hybridInvId, ownerId, 'SHOP_OWNER', {
        expectedVersion: 1,
        reason: 'Check voided PDF',
        confirm: true,
        operationId: 'op-void-hybrid',
      });
      const voidedHybridPdf = await generateInvoicePdfBuffer(shopId, hybridInvId);
      expect(voidedHybridPdf.buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    });

    it('sets STORE_PICKUP_BILLING_INTEGRATION_READY=true while keeping env rollout flags false and blocking paused pickup subscription resume', async () => {
      seedBaseShopAndCustomer();
      expect(STORE_PICKUP_BILLING_INTEGRATION_READY).toBe(true);
      expect(env.enableStorePickupSubscriptions).toBe(false);
      expect(env.enableAdminBootstrap).toBe(false);
      expect(Object.values(FULFILMENT_MODES)).toEqual(['HOME_DELIVERY', 'STORE_PICKUP']);

      const pausedPickupSubId = new mongoose.Types.ObjectId();
      stores.customerSubscriptions.push({
        _id: pausedPickupSubId,
        shopId,
        customerId,
        productId,
        deliveryShift: 'MORNING',
        status: 'PAUSED',
        fulfilmentMode: 'HYBRID',
        startDate: '2025-01-01',
        version: 1,
      });

      await expect(
        transitionCustomerSubscriptionStatus(
          shopId.toString(),
          pausedPickupSubId.toString(),
          ownerId.toString(),
          {
            status: 'ACTIVE',
            effectiveDate: '2099-01-01',
            expectedVersion: 1,
            reason: 'Attempt resume while env flag disabled',
          }
        )
      ).rejects.toMatchObject({ statusCode: 409, code: 'STORE_PICKUP_ACTIVATION_GATED' });
    });
  });
});
