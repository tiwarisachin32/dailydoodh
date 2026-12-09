import { PassThrough } from 'node:stream';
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
  omitFields: string[] = []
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
  }),
}));
vi.mock('../src/models/DeliveryRoute.ts', () => ({
  DeliveryRouteModel: buildModelMock(() => stores.routes, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/Customer.ts', () => ({
  CustomerModel: buildModelMock(() => stores.customers, {
    status: 'ACTIVE',
    preferredShift: 'MORNING',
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
  ShopCounterModel: buildModelMock(() => stores.shopCounters),
}));
vi.mock('../src/models/CustomerImportBatch.ts', () => ({
  CustomerImportBatchModel: buildModelMock(() => stores.importBatches),
}));
vi.mock('../src/models/Product.ts', () => ({
  ProductModel: buildModelMock(() => stores.products, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/ProductPrice.ts', () => ({
  ProductPriceModel: buildModelMock(() => stores.productPrices, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/CustomerSubscription.ts', () => ({
  CustomerSubscriptionModel: buildModelMock(() => stores.customerSubscriptions),
}));
vi.mock('../src/models/CustomerSubscriptionRevision.ts', () => ({
  CustomerSubscriptionRevisionModel: buildModelMock(() => stores.customerSubscriptionRevisions),
}));
vi.mock('../src/models/DeliveryStop.ts', () => ({
  DeliveryStopModel: buildModelMock(() => stores.deliveryStops),
}));
vi.mock('../src/models/DeliveryItem.ts', () => ({
  DeliveryItemModel: buildModelMock(() => stores.deliveryItems),
}));
vi.mock('../src/models/DeliveryEvent.ts', () => ({
  DeliveryEventModel: buildModelMock(() => stores.deliveryEvents),
}));
vi.mock('../src/models/DeliveryOperationRequest.ts', () => ({
  DeliveryOperationRequestModel: buildModelMock(() => stores.deliveryOperationRequests),
}));
vi.mock('../src/models/CustomerDeliveryException.ts', () => ({
  CustomerDeliveryExceptionModel: buildModelMock(() => stores.customerDeliveryExceptions),
}));
vi.mock('../src/models/EmployeeLeave.ts', () => ({
  EmployeeLeaveModel: buildModelMock(() => stores.employeeLeaves),
}));
vi.mock('../src/models/TemporaryDeliveryAssignment.ts', () => ({
  TemporaryDeliveryAssignmentModel: buildModelMock(() => stores.temporaryDeliveryAssignments),
}));
vi.mock('../src/models/ShopHoliday.ts', () => ({
  ShopHolidayModel: buildModelMock(() => stores.shopHolidays),
}));
vi.mock('../src/models/OperationalExceptionEvent.ts', () => ({
  OperationalExceptionEventModel: buildModelMock(() => stores.operationalExceptionEvents),
}));
vi.mock('../src/models/BillingPeriod.ts', () => ({
  BillingPeriodModel: buildModelMock(() => stores.billingPeriods, { status: 'OPEN' }),
}));
vi.mock('../src/models/BulkBillingJob.ts', () => ({
  BulkBillingJobModel: buildModelMock(() => stores.bulkBillingJobs),
}));
vi.mock('../src/models/CustomerAccountBalance.ts', () => ({
  CustomerAccountBalanceModel: buildModelMock(() => stores.customerAccountBalances),
}));
vi.mock('../src/models/CustomerLedgerEntry.ts', () => ({
  CustomerLedgerEntryModel: buildModelMock(() => stores.customerLedgerEntries),
}));
vi.mock('../src/models/CustomerPayment.ts', () => ({
  CustomerPaymentModel: buildModelMock(() => stores.customerPayments),
}));
vi.mock('../src/models/CustomerRefund.ts', () => ({
  CustomerRefundModel: buildModelMock(() => stores.customerRefunds),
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
  FinancialOperationRequestModel: buildModelMock(() => stores.financialOperationRequests),
}));
vi.mock('../src/models/Invoice.ts', () => ({
  InvoiceModel: buildModelMock(() => stores.invoices, {
    invoiceStatus: 'POSTED',
    invoiceType: 'REGULAR_MONTHLY',
    currency: 'INR',
  }),
}));
vi.mock('../src/models/InvoiceDeliverySource.ts', () => ({
  InvoiceDeliverySourceModel: buildModelMock(() => stores.invoiceDeliverySources),
}));
vi.mock('../src/models/InvoiceLine.ts', () => ({
  InvoiceLineModel: buildModelMock(() => stores.invoiceLines),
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
  acquireShopBulkExportSlot,
  buildIndividualZipInvoiceFilename,
  prepareInvoicePdfPayload,
  resetBulkExportConcurrencyForTesting,
  streamBulkCombinedInvoicesPdf,
  streamBulkInvoicesZip,
  validateBulkInvoiceExportSelection,
} from '../src/services/invoicePdfService.ts';
import { hashPassword } from '../src/utils/password.ts';
import {
  allocateUniqueZipEntryName,
  parseZipBuffer,
  sanitizeZipEntryFilename,
} from '../src/utils/streamingZip.ts';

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

function addSampleInvoiceWithLines(params: {
  shopId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  periodId: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  billingMonth: string;
  invoiceNumber: string | null;
  customerCode: string;
  customerName: string;
  invoiceStatus?: 'POSTED' | 'VOIDED';
  allocatedPaise?: number;
  totalPaise?: number;
  linesCount?: number;
}) {
  const invoiceId = new mongoose.Types.ObjectId();
  const linesCount = params.linesCount ?? 2;
  const deliverySubtotal = params.totalPaise ?? 240000;
  const allocated = params.allocatedPaise ?? 0;

  stores.invoices.push({
    _id: invoiceId,
    shopId: params.shopId,
    customerId: params.customerId,
    billingPeriodId: params.periodId,
    billingMonth: params.billingMonth,
    invoiceNumber: params.invoiceNumber,
    invoiceType: 'REGULAR_MONTHLY',
    invoiceStatus: params.invoiceStatus ?? 'POSTED',
    voidReason:
      params.invoiceStatus === 'VOIDED' ? 'Duplicate test bill voided' : null,
    voidedAt:
      params.invoiceStatus === 'VOIDED'
        ? new Date('2026-10-03T09:00:00Z')
        : null,
    issueDate: '2026-10-02',
    dueDate: '2026-10-09',
    periodStartDate: '2026-09-01',
    periodEndDateExclusive: '2026-10-01',
    postedAt: new Date('2026-10-02T06:00:00Z'),
    customerSnapshot: {
      customerCode: params.customerCode,
      fullName: params.customerName,
      mobile: '+919811122233',
      addressLine1: '10 Dairy Society',
      locality: 'Satellite',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380015',
      status: 'ACTIVE',
    },
    shopSnapshot: {
      shopCode: 'SHP001',
      shopName: 'Gokul Historical Dairy',
      ownerName: 'Ramesh Patel',
      mobile: '+919876543210',
      email: 'gokul@example.com',
      address: '14 Old Market Road',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380015',
      upiId: 'gokul@upi',
      upiDisplayName: 'Gokul Dairy',
      bankPaymentInstructions: 'NEFT HDFC0001234',
      invoiceFooterNote: 'Historical Snapshot Footer',
      showLogo: false,
      showPreviousBalanceOnInvoice: true,
      showPaymentInstructionsOnInvoice: true,
      logoUrl: 'https://evil.example.com/blocked.png',
    },
    currency: 'INR',
    deliverySubtotalPaise: deliverySubtotal,
    additionalChargePaise: 0,
    discountPaise: 0,
    invoiceTotalPaise: deliverySubtotal,
    previousOutstandingSnapshotPaise: 10000,
    availableAdvanceSnapshotPaise: 0,
    advanceAppliedPaiseAtIssue: 0,
    deliveredCalendarDaysCount: 30,
    deliveredVisitsCount: 30,
    sourceDeliveryItemCount: 30 * linesCount,
    version: 1,
  });

  const perLineAmount = Math.floor(deliverySubtotal / linesCount);
  for (let i = 0; i < linesCount; i += 1) {
    const isLast = i === linesCount - 1;
    const amt = isLast
      ? deliverySubtotal - perLineAmount * (linesCount - 1)
      : perLineAmount;
    stores.invoiceLines.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: params.shopId,
      invoiceId,
      lineType: 'DELIVERY',
      productId: params.productId,
      productNameSnapshot: `A2 Cow Milk Variant #${i + 1}`,
      baseUnit: 'ML',
      displayUnit: 'LITRE',
      quantityBase: 30000,
      ratePaise: 8000,
      pricingQuantityBase: 1000,
      pricingModeSnapshot: 'STANDARD_RATE',
      deliveredOccurrenceCount: 30,
      description: `Product ${i + 1}`,
      lineAmountPaise: amt,
    });
  }

  if (allocated > 0) {
    stores.paymentAllocations.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: params.shopId,
      customerId: params.customerId,
      creditSourceType: 'PAYMENT',
      creditSourceId: new mongoose.Types.ObjectId(),
      targetType: 'INVOICE',
      targetId: invoiceId,
      allocatedAmountPaise: allocated,
      allocationDate: '2026-10-04',
      allocationStatus: 'ACTIVE',
    });
  }

  return invoiceId;
}

async function seedBulkFixture() {
  await ensureDefaultPlansAndSettings();
  const plan =
    stores.plans.find((p) => p.planCode === 'STANDARD') ?? stores.plans[0];
  const shopAId = new mongoose.Types.ObjectId();
  const shopBId = new mongoose.Types.ObjectId();
  const shopExpiredId = new mongoose.Types.ObjectId();

  const ownerAId = new mongoose.Types.ObjectId();
  const ownerBId = new mongoose.Types.ObjectId();
  const ownerExpiredId = new mongoose.Types.ObjectId();
  const empAId = new mongoose.Types.ObjectId();
  const superAdminId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();

  stores.shops.push(
    {
      _id: shopAId,
      shopCode: 'SHP001',
      shopName: 'Gokul Fresh Dairy',
      ownerName: 'Ramesh Patel',
      mobile: '+919876543210',
      email: 'gokul@example.com',
      address: '14 Dairy Lane',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380015',
      upiId: 'gokul@upi',
      upiDisplayName: 'Gokul Dairy',
      showPaymentInstructionsOnInvoice: true,
      documentBranding: {
        showLogo: false,
        enableUpiQr: true,
        showUpiQrOnInvoices: true,
        upiId: 'gokul@upi',
        upiDisplayName: 'Gokul Dairy',
      },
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
      documentBranding: { showLogo: false },
      status: 'ACTIVE',
    },
    {
      _id: shopExpiredId,
      shopCode: 'SHP003',
      shopName: 'Expired Trial Dairy',
      ownerName: 'Mahesh Jadeja',
      mobile: '+919876543277',
      email: 'expired@example.com',
      address: '21 Station Road',
      city: 'Rajkot',
      state: 'Gujarat',
      postalCode: '360001',
      documentBranding: { showLogo: false },
      status: 'ACTIVE',
    }
  );

  const future = new Date(Date.now() + 30 * 86400_000);
  const past = new Date(Date.now() - 20 * 86400_000);
  stores.subscriptions.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      planId: plan._id,
      status: 'ACTIVE',
      trialEndsAt: future,
      currentPeriodEndAt: future,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopBId,
      planId: plan._id,
      status: 'ACTIVE',
      trialEndsAt: future,
      currentPeriodEndAt: future,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopExpiredId,
      planId: plan._id,
      status: 'EXPIRED',
      trialEndsAt: past,
      gracePeriodEndsAt: past,
      currentPeriodEndAt: past,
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
    },
    {
      _id: ownerExpiredId,
      role: 'SHOP_OWNER',
      shopId: shopExpiredId,
      fullName: 'Mahesh Jadeja',
      mobile: '+919876543277',
      email: 'owner.expired@example.com',
      passwordHash: passHash,
      status: 'ACTIVE',
    },
    {
      _id: empAId,
      role: 'DELIVERY_EMPLOYEE',
      shopId: shopAId,
      fullName: 'Mohan Delivery',
      mobile: '9876500001',
      passwordHash: passHash,
      status: 'ACTIVE',
    },
    {
      _id: superAdminId,
      role: 'SUPER_ADMIN',
      shopId: null,
      fullName: 'Platform Admin',
      mobile: '+919800000001',
      email: 'admin@example.com',
      passwordHash: passHash,
      status: 'ACTIVE',
    }
  );

  const periodAId = new mongoose.Types.ObjectId();
  const periodBId = new mongoose.Types.ObjectId();
  const periodExpiredId = new mongoose.Types.ObjectId();
  stores.billingPeriods.push(
    {
      _id: periodAId,
      shopId: shopAId,
      billingMonth: '2026-09',
      periodStartDate: '2026-09-01',
      periodEndDateExclusive: '2026-10-01',
      status: 'OPEN',
    },
    {
      _id: periodBId,
      shopId: shopBId,
      billingMonth: '2026-09',
      periodStartDate: '2026-09-01',
      periodEndDateExclusive: '2026-10-01',
      status: 'OPEN',
    },
    {
      _id: periodExpiredId,
      shopId: shopExpiredId,
      billingMonth: '2026-09',
      periodStartDate: '2026-09-01',
      periodEndDateExclusive: '2026-10-01',
      status: 'OPEN',
    }
  );

  const customers = [
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerCode: 'CUST-0001',
      fullName: 'Anita Sharma',
      mobile: '+919811111101',
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerCode: 'CUST-0002',
      fullName: '../../evil/path\\Vikram',
      mobile: '+919811111102',
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerCode: 'CUST-0003',
      fullName: 'Meera Joshi',
      mobile: '+919811111103',
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerCode: 'CUST-0004',
      fullName: 'Kiran Desai',
      mobile: '+919811111104',
    },
  ];
  stores.customers.push(...customers);

  // Shop A mixed invoices: Unpaid, Partial, Paid, Voided
  const invUnpaid = addSampleInvoiceWithLines({
    shopId: shopAId,
    customerId: customers[0]._id,
    periodId: periodAId,
    productId,
    billingMonth: '2026-09',
    invoiceNumber: 'INV-2026-0001',
    customerCode: 'CUST-0001',
    customerName: 'Anita Sharma',
    invoiceStatus: 'POSTED',
    allocatedPaise: 0,
    totalPaise: 240000,
    linesCount: 2,
  });

  const invPartial = addSampleInvoiceWithLines({
    shopId: shopAId,
    customerId: customers[1]._id,
    periodId: periodAId,
    productId,
    billingMonth: '2026-09',
    invoiceNumber: 'INV-2026-0002',
    customerCode: 'CUST-0002',
    customerName: '../../evil/path\\Vikram',
    invoiceStatus: 'POSTED',
    allocatedPaise: 100000,
    totalPaise: 240000,
    linesCount: 2,
  });

  const invPaid = addSampleInvoiceWithLines({
    shopId: shopAId,
    customerId: customers[2]._id,
    periodId: periodAId,
    productId,
    billingMonth: '2026-09',
    invoiceNumber: 'INV-2026-0003',
    customerCode: 'CUST-0003',
    customerName: 'Meera Joshi',
    invoiceStatus: 'POSTED',
    allocatedPaise: 240000,
    totalPaise: 240000,
    linesCount: 2,
  });

  const invVoided = addSampleInvoiceWithLines({
    shopId: shopAId,
    customerId: customers[3]._id,
    periodId: periodAId,
    productId,
    billingMonth: '2026-09',
    invoiceNumber: 'INV-2026-0004',
    customerCode: 'CUST-0004',
    customerName: 'Kiran Desai',
    invoiceStatus: 'VOIDED',
    allocatedPaise: 0,
    totalPaise: 240000,
    linesCount: 2,
  });

  const custBId = new mongoose.Types.ObjectId();
  stores.customers.push({
    _id: custBId,
    shopId: shopBId,
    customerCode: 'CUST-B01',
    fullName: 'Shop B Customer',
    mobile: '+919822222201',
  });
  const invShopB = addSampleInvoiceWithLines({
    shopId: shopBId,
    customerId: custBId,
    periodId: periodBId,
    productId,
    billingMonth: '2026-09',
    invoiceNumber: 'KMD-2026-0001',
    customerCode: 'CUST-B01',
    customerName: 'Shop B Customer',
  });

  const custExpiredId = new mongoose.Types.ObjectId();
  stores.customers.push({
    _id: custExpiredId,
    shopId: shopExpiredId,
    customerCode: 'CUST-E01',
    fullName: 'Expired Shop Customer',
    mobile: '+919833333301',
  });
  const invExpiredShop = addSampleInvoiceWithLines({
    shopId: shopExpiredId,
    customerId: custExpiredId,
    periodId: periodExpiredId,
    productId,
    billingMonth: '2026-09',
    invoiceNumber: 'EXP-2026-0001',
    customerCode: 'CUST-E01',
    customerName: 'Expired Shop Customer',
  });

  return {
    shopAId,
    shopBId,
    shopExpiredId,
    periodAId,
    productId,
    customers,
    invUnpaid,
    invPartial,
    invPaid,
    invVoided,
    invShopB,
    invExpiredShop,
  };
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

describe('Phase 8.10 Bulk Invoice PDF & ZIP Downloads', () => {
  beforeEach(() => {
    for (const key of Object.keys(stores) as Array<keyof typeof stores>) {
      stores[key].length = 0;
    }
    mockRuntime.dbConnected = true;
    mockRuntime.pingOk = true;
    mockRuntime.txSupported = false;
    setRuntimeStartupPhase('READY');
    resetManagedBootstrapStatusForTesting();
    resetBulkExportConcurrencyForTesting();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    resetBulkExportConcurrencyForTesting();
    vi.restoreAllMocks();
  });

  it('sanitizes traversal ZIP filenames and resolves case-insensitive collisions deterministically', () => {
    expect(sanitizeZipEntryFilename('../../../etc/passwd')).toBe('passwd.pdf');
    expect(sanitizeZipEntryFilename('folder\\sub\\..\\INV 01/bill')).toBe(
      'bill.pdf'
    );
    expect(sanitizeZipEntryFilename('INV 01_Vikram')).toBe(
      'INV-01_Vikram.pdf'
    );
    expect(sanitizeZipEntryFilename('')).toBe('document.pdf');

    const used = new Set<string>();
    const n1 = allocateUniqueZipEntryName('INV-001_Anita_2026-09.pdf', used);
    const n2 = allocateUniqueZipEntryName('inv-001_anita_2026-09.pdf', used);
    const n3 = allocateUniqueZipEntryName('INV-001_Anita_2026-09.pdf', used);
    expect(n1).toBe('INV-001_Anita_2026-09.pdf');
    expect(n2).toBe('inv-001_anita_2026-09-2.pdf');
    expect(n3).toBe('INV-001_Anita_2026-09-3.pdf');

    const built = buildIndividualZipInvoiceFilename({
      invoiceId: '507f1f77bcf86cd799439011',
      invoiceNumber: null,
      customerCode: 'CUST-99',
      customerName: '../Bad/Name\\Test',
      billingMonth: '2026-09',
    });
    expect(built).not.toContain('..');
    expect(built).not.toContain('/');
    expect(built).not.toContain('\\');
    expect(built).toMatch(/\.pdf$/);
  });

  it('streams a combined multi-page A4 PDF preserving historical snapshots, security headers, and zero DB mutations', async () => {
    const fx = await seedBulkFixture();
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    // Mutate live Shop & Customer records AFTER invoice creation; snapshots must win
    stores.shops[0].shopName = 'MUTATED CURRENT SHOP NAME';
    stores.shops[0].address = '999 Mutated Current Road';
    stores.customers[0].fullName = 'Mutated Current Customer Name';

    // Verify historical snapshot preservation directly (live shop/customer edits ignored)
    const preparedSnapshot = await prepareInvoicePdfPayload(
      fx.shopAId,
      String(fx.invUnpaid)
    );
    expect(preparedSnapshot.shopInfo.displayName).toBe('Gokul Historical Dairy');
    expect(preparedSnapshot.shopInfo.businessAddress).toContain(
      '14 Old Market Road'
    );
    expect(preparedSnapshot.shopInfo.businessAddress).not.toContain(
      '999 Mutated Current Road'
    );
    expect(preparedSnapshot.customerInfo.fullName).toBe('Anita Sharma');
    expect(preparedSnapshot.invoiceTotalPaise).toBe(240000);

    // Add a multi-page invoice (28 items -> 2 pages) to confirm mixed page count isolation
    const multiPageId = addSampleInvoiceWithLines({
      shopId: fx.shopAId,
      customerId: fx.customers[0]._id,
      periodId: fx.periodAId,
      productId: fx.productId,
      billingMonth: '2026-09',
      invoiceNumber: 'INV-2026-0099',
      customerCode: 'CUST-0001',
      customerName: 'Anita Sharma',
      invoiceStatus: 'POSTED',
      allocatedPaise: 0,
      totalPaise: 560000,
      linesCount: 28,
    });

    const beforeInvoices = structuredClone(stores.invoices);
    const beforeLines = structuredClone(stores.invoiceLines);
    const beforeAllocations = structuredClone(stores.paymentAllocations);
    const beforeCounters = structuredClone(stores.shopCounters);

    const ownerAgent = await login('owner.a@example.com');
    const selectedIds = [
      String(fx.invUnpaid),
      String(fx.invPartial),
      String(fx.invPaid),
      String(fx.invVoided),
      String(multiPageId),
    ];

    const res = await ownerAgent
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceIds: selectedIds, format: 'COMBINED_PDF' })
      .buffer(true)
      .parse(binaryParser);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.headers['content-disposition']).toMatch(
      /^attachment; filename="DailyDoodh-Invoices-2026-09-5bills\.pdf"$/
    );
    expect(res.headers['cache-control']).toContain('no-store');
    expect(res.headers['x-content-type-options']).toBe('nosniff');

    const pdfBuf = res.body as Buffer;
    expect(pdfBuf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pdfBuf.subarray(pdfBuf.length - 16).toString('latin1')).toContain(
      '%%EOF'
    );

    const rawLatin1 = pdfBuf.toString('latin1');
    expect(rawLatin1).toContain('NotoSans');
    expect(rawLatin1).toContain('[0 0 595.28 841.89]');
    // 4 single-page invoices + 1 two-page invoice -> 6 pages in combined document
    expect(rawLatin1).toContain('/Count 6');

    // Never fetches external logo URLs or mutates financial data
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(stores.invoices).toEqual(beforeInvoices);
    expect(stores.invoiceLines).toEqual(beforeLines);
    expect(stores.paymentAllocations).toEqual(beforeAllocations);
    expect(stores.shopCounters).toEqual(beforeCounters);
  });

  it('streams a valid ZIP archive with individual invoice PDFs, sanitized unique filenames, and proper UPI QR eligibility', async () => {
    const fx = await seedBulkFixture();
    // Create a 5th invoice with duplicate customer name & missing invoiceNumber to verify collision suffix
    const custDupId = new mongoose.Types.ObjectId();
    stores.customers.push({
      _id: custDupId,
      shopId: fx.shopAId,
      customerCode: 'CUST-0001',
      fullName: 'Anita Sharma',
      mobile: '+919811111199',
    });
    const invLegacyDup = addSampleInvoiceWithLines({
      shopId: fx.shopAId,
      customerId: custDupId,
      periodId: fx.periodAId,
      productId: fx.productId,
      billingMonth: '2026-09',
      invoiceNumber: null,
      customerCode: 'CUST-0001',
      customerName: 'Anita Sharma',
      invoiceStatus: 'POSTED',
      allocatedPaise: 0,
      totalPaise: 120000,
    });
    // Also add exact duplicate invoiceNumber on another legacy invoice to force collision resolution
    const invExactCollision = addSampleInvoiceWithLines({
      shopId: fx.shopAId,
      customerId: fx.customers[0]._id,
      periodId: fx.periodAId,
      productId: fx.productId,
      billingMonth: '2026-09',
      invoiceNumber: 'INV-2026-0001',
      customerCode: 'CUST-0001',
      customerName: 'Anita Sharma',
      invoiceStatus: 'POSTED',
      allocatedPaise: 0,
      totalPaise: 120000,
    });

    const ownerAgent = await login('owner.a@example.com');
    const selectedIds = [
      String(fx.invUnpaid),
      String(fx.invPartial),
      String(fx.invPaid),
      String(fx.invVoided),
      String(invLegacyDup),
      String(invExactCollision),
    ];

    const res = await ownerAgent
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceIds: selectedIds, format: 'ZIP' })
      .buffer(true)
      .parse(binaryParser);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/zip');
    expect(res.headers['content-disposition']).toMatch(
      /^attachment; filename="DailyDoodh-Invoices-2026-09-6bills\.zip"$/
    );
    expect(res.headers['cache-control']).toContain('no-store');

    const entries = parseZipBuffer(res.body as Buffer);
    expect(entries).toHaveLength(6);

    const uniqueNames = new Set(entries.map((e) => e.filename));
    expect(uniqueNames.size).toBe(6);

    for (const entry of entries) {
      expect(entry.filename).toMatch(/^[A-Za-z0-9._-]+\.pdf$/);
      expect(entry.filename).not.toContain('..');
      expect(entry.filename).not.toContain('/');
      expect(entry.filename).not.toContain('\\');
      expect(entry.data.subarray(0, 5).toString('latin1')).toBe('%PDF-');
      expect(
        entry.data.subarray(entry.data.length - 16).toString('latin1')
      ).toContain('%%EOF');
    }

    // Entry 0 (Unpaid) includes UPI QR PNG image; Entry 2 (Paid) & Entry 3 (Voided) do NOT embed UPI QR
    const unpaidRaw = entries[0].data.toString('latin1');
    const paidRaw = entries[2].data.toString('latin1');
    const voidedRaw = entries[3].data.toString('latin1');
    expect(unpaidRaw).toContain('/Subtype /Image');
    expect(paidRaw).not.toContain('/Subtype /Image');
    expect(voidedRaw).not.toContain('/Subtype /Image');
    // Only Voided invoice has the 0.12 opacity fill extgstate for diagonal VOID watermark
    expect(voidedRaw).toContain('/ca 0.12');
    expect(unpaidRaw).not.toContain('/ca 0.12');
    expect(paidRaw).not.toContain('/ca 0.12');
  });

  it('enforces RBAC, strict shop isolation, list endpoint bulkDownloadLimit, and read-only access on expired subscriptions', async () => {
    const fx = await seedBulkFixture();

    // 1. Unauthenticated rejected
    const anonRes = await request(app)
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceIds: [String(fx.invUnpaid)], format: 'COMBINED_PDF' });
    expect(anonRes.status).toBe(401);

    // 2. Delivery employee rejected
    const empAgent = await login('+919876500001');
    const empRes = await empAgent
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceIds: [String(fx.invUnpaid)], format: 'COMBINED_PDF' });
    expect(empRes.status).toBe(403);

    // 3. Super admin without tenant scope rejected
    const adminAgent = await login('admin@example.com');
    const adminRes = await adminAgent
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceIds: [String(fx.invUnpaid)], format: 'ZIP' });
    expect(adminRes.status).toBe(403);

    // 4. Cross-shop ID injection blocked (both pure cross-shop and mixed own + cross-shop)
    const ownerAAgent = await login('owner.a@example.com');
    const crossPure = await ownerAAgent
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceIds: [String(fx.invShopB)], format: 'COMBINED_PDF' });
    expect(crossPure.status).toBe(404);

    const crossMixed = await ownerAAgent
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        invoiceIds: [String(fx.invUnpaid), String(fx.invShopB)],
        format: 'ZIP',
      });
    expect(crossMixed.status).toBe(404);

    // 5. Invalid payload & bad format rejected cleanly
    const badFormat = await ownerAAgent
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceIds: [String(fx.invUnpaid)], format: 'DOCX' });
    expect(badFormat.status).toBe(400);

    // 6. List invoices returns bulkDownloadLimit: 25
    const listRes = await ownerAAgent.get('/api/shop/invoices?billingMonth=2026-09');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.bulkDownloadLimit).toBe(25);

    // 7. Expired subscription Shop Owner preserves read-only historical bulk download access
    const expiredAgent = await login('owner.expired@example.com');
    const expiredPdf = await expiredAgent
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceIds: [String(fx.invExpiredShop)], format: 'COMBINED_PDF' })
      .buffer(true)
      .parse(binaryParser);
    expect(expiredPdf.status).toBe(200);
    expect((expiredPdf.body as Buffer).subarray(0, 5).toString('latin1')).toBe(
      '%PDF-'
    );

    const expiredZip = await expiredAgent
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceIds: [String(fx.invExpiredShop)], format: 'ZIP' })
      .buffer(true)
      .parse(binaryParser);
    expect(expiredZip.status).toBe(200);
    expect(parseZipBuffer(expiredZip.body as Buffer)).toHaveLength(1);
  });

  it('enforces the 25-invoice batch cap, per-shop concurrency lock, and graceful stream cancellation', async () => {
    const fx = await seedBulkFixture();
    const ownerAgent = await login('owner.a@example.com');

    // Create 26 invoices for Shop A
    const ids26: string[] = [];
    for (let i = 1; i <= 26; i += 1) {
      const id = addSampleInvoiceWithLines({
        shopId: fx.shopAId,
        customerId: fx.customers[i % fx.customers.length]._id,
        periodId: fx.periodAId,
        productId: fx.productId,
        billingMonth: '2026-09',
        invoiceNumber: `INV-CAP-${String(i).padStart(4, '0')}`,
        customerCode: `CUST-${String(i).padStart(4, '0')}`,
        customerName: `Customer Batch ${i}`,
      });
      ids26.push(String(id));
    }

    // 26 IDs rejected with clear batch guidance
    const overLimitRes = await ownerAgent
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceIds: ids26, format: 'COMBINED_PDF' });
    expect(overLimitRes.status).toBe(400);
    expect(overLimitRes.body.error.code).toBe('BULK_DOWNLOAD_LIMIT_EXCEEDED');
    expect(overLimitRes.body.error.message).toContain('25');

    // Per-shop concurrency lock rejects overlapping exports with 429 and recovers after release
    const release = acquireShopBulkExportSlot(fx.shopAId);
    const busyRes = await ownerAgent
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceIds: [String(fx.invUnpaid)], format: 'ZIP' });
    expect(busyRes.status).toBe(429);
    expect(busyRes.body.error.code).toBe('BULK_EXPORT_CONCURRENCY_LIMIT');
    release();

    const recoveredRes = await ownerAgent
      .post('/api/shop/invoices/bulk-download')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ invoiceIds: [String(fx.invUnpaid)], format: 'COMBINED_PDF' })
      .buffer(true)
      .parse(binaryParser);
    expect(recoveredRes.status).toBe(200);

    // Pre-aborted or mid-stream abort halts immediately without hanging
    const abortCtrl = new AbortController();
    const pdfChunks: Buffer[] = [];
    const passPdf = new PassThrough();
    passPdf.on('data', (chunk: Buffer) => {
      pdfChunks.push(chunk);
      if (!abortCtrl.signal.aborted) {
        abortCtrl.abort();
      }
    });
    const abortedPdfRes = await streamBulkCombinedInvoicesPdf({
      shopId: fx.shopAId,
      orderedInvoiceIds: ids26.slice(0, 10),
      billingMonthTag: '2026-09',
      outputStream: passPdf,
      signal: abortCtrl.signal,
    });
    expect(abortedPdfRes.aborted).toBe(true);
    expect(abortedPdfRes.processedInvoices).toBeLessThan(10);

    const zipAbortCtrl = new AbortController();
    const passZip = new PassThrough();
    passZip.on('data', () => {
      if (!zipAbortCtrl.signal.aborted) {
        zipAbortCtrl.abort();
      }
    });
    const abortedZipRes = await streamBulkInvoicesZip({
      shopId: fx.shopAId,
      orderedInvoiceIds: ids26.slice(0, 10),
      outputStream: passZip,
      signal: zipAbortCtrl.signal,
    });
    expect(abortedZipRes.aborted).toBe(true);
    expect(abortedZipRes.processedInvoices).toBeLessThan(10);
  });

  it('benchmarks 25-invoice Combined PDF and ZIP generation within bounded memory and latency', async () => {
    const fx = await seedBulkFixture();
    const batch25Ids: string[] = [];

    for (let i = 1; i <= 25; i += 1) {
      const custId = new mongoose.Types.ObjectId();
      stores.customers.push({
        _id: custId,
        shopId: fx.shopAId,
        customerCode: `BENCH-${String(i).padStart(3, '0')}`,
        fullName: `Benchmark Customer ${i}`,
        mobile: `+91984444${String(i).padStart(4, '0')}`,
      });
      const id = addSampleInvoiceWithLines({
        shopId: fx.shopAId,
        customerId: custId,
        periodId: fx.periodAId,
        productId: fx.productId,
        billingMonth: '2026-09',
        invoiceNumber: `INV-2026-${String(i + 100).padStart(4, '0')}`,
        customerCode: `BENCH-${String(i).padStart(3, '0')}`,
        customerName: `Benchmark Customer ${i}`,
        invoiceStatus: i === 25 ? 'VOIDED' : 'POSTED',
        allocatedPaise: i % 3 === 0 ? 240000 : i % 2 === 0 ? 100000 : 0,
        totalPaise: 240000,
        linesCount: 4,
      });
      batch25Ids.push(String(id));
    }

    // Measure Combined PDF
    const beforePdfMem = process.memoryUsage();
    const pdfStartMs = performance.now();
    const validatedPdf = await validateBulkInvoiceExportSelection(
      fx.shopAId,
      batch25Ids,
      'COMBINED_PDF'
    );
    const pdfChunks: Buffer[] = [];
    const pdfPass = new PassThrough();
    pdfPass.on('data', (c: Buffer) => pdfChunks.push(c));
    const pdfResult = await streamBulkCombinedInvoicesPdf({
      shopId: fx.shopAId,
      orderedInvoiceIds: validatedPdf.orderedInvoiceIds,
      billingMonthTag: validatedPdf.billingMonthTag,
      outputStream: pdfPass,
    });
    const combinedPdfBuf = Buffer.concat(pdfChunks);
    const pdfElapsedMs = performance.now() - pdfStartMs;
    const afterPdfMem = process.memoryUsage();

    expect(pdfResult.processedInvoices).toBe(25);
    expect(pdfResult.totalPages).toBe(25);
    expect(pdfResult.aborted).toBe(false);
    expect(combinedPdfBuf.subarray(0, 5).toString('latin1')).toBe('%PDF-');

    // Measure ZIP of 25 individual PDFs
    const beforeZipMem = process.memoryUsage();
    const zipStartMs = performance.now();
    const validatedZip = await validateBulkInvoiceExportSelection(
      fx.shopAId,
      batch25Ids,
      'ZIP'
    );
    const zipChunks: Buffer[] = [];
    const zipPass = new PassThrough();
    zipPass.on('data', (c: Buffer) => zipChunks.push(c));
    const zipResult = await streamBulkInvoicesZip({
      shopId: fx.shopAId,
      orderedInvoiceIds: validatedZip.orderedInvoiceIds,
      outputStream: zipPass,
    });
    const zipBuf = Buffer.concat(zipChunks);
    const zipElapsedMs = performance.now() - zipStartMs;
    const afterZipMem = process.memoryUsage();

    expect(zipResult.processedInvoices).toBe(25);
    expect(zipResult.aborted).toBe(false);
    const parsedEntries = parseZipBuffer(zipBuf);
    expect(parsedEntries).toHaveLength(25);

    const pdfHeapDeltaMb = Number(
      ((afterPdfMem.heapUsed - beforePdfMem.heapUsed) / (1024 * 1024)).toFixed(2)
    );
    const zipHeapDeltaMb = Number(
      ((afterZipMem.heapUsed - beforeZipMem.heapUsed) / (1024 * 1024)).toFixed(2)
    );
    const pdfRssDeltaBytes = Math.max(0, afterPdfMem.rss - beforePdfMem.rss);
    const zipRssDeltaBytes = Math.max(0, afterZipMem.rss - beforeZipMem.rss);

    console.info(
      `[Phase 8.10 Benchmark] 25 invoices Combined PDF: ${(combinedPdfBuf.length / 1024).toFixed(1)} KB, ${pdfElapsedMs.toFixed(0)} ms, heapDelta=${pdfHeapDeltaMb} MB, rssDelta=${(pdfRssDeltaBytes / (1024 * 1024)).toFixed(1)} MB`
    );
    console.info(
      `[Phase 8.10 Benchmark] 25 invoices ZIP Archive: ${(zipBuf.length / 1024).toFixed(1)} KB, ${zipElapsedMs.toFixed(0)} ms, heapDelta=${zipHeapDeltaMb} MB, rssDelta=${(zipRssDeltaBytes / (1024 * 1024)).toFixed(1)} MB`
    );

    // Stay comfortably bounded for Render Free 512 MB RAM ceiling
    expect(pdfRssDeltaBytes).toBeLessThan(120 * 1024 * 1024);
    expect(zipRssDeltaBytes).toBeLessThan(200 * 1024 * 1024);
    expect(pdfElapsedMs).toBeLessThan(15_000);
    expect(zipElapsedMs).toBeLessThan(20_000);
  }, 20_000);
});
