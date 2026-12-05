import zlib from 'node:zlib';
import jsQR from 'jsqr';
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

function setPathValue(doc: Record<string, unknown>, path: string, value: unknown): void {
  if (!path.includes('.')) {
    doc[path] = value;
    return;
  }
  const parts = path.split('.');
  let cur: Record<string, unknown> = doc;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const k = parts[i];
    if (!cur[k] || typeof cur[k] !== 'object') cur[k] = {};
    cur = cur[k] as Record<string, unknown>;
  }
  cur[parts[parts.length - 1]] = value;
}

function compareScalar(a: unknown, b: unknown): number {
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function matchesCondition(val: unknown, cond: unknown): boolean {
  if (cond instanceof RegExp) return typeof val === 'string' && cond.test(val);
  if (cond === null) return val === null || val === undefined;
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

function applyUpdateOps(doc: AnyDoc, update: Record<string, unknown>) {
  const hasOperators = Object.keys(update).some((k) => k.startsWith('$'));
  if (!hasOperators) {
    Object.assign(doc, update);
  } else {
    if (update.$set && typeof update.$set === 'object') {
      for (const [k, v] of Object.entries(update.$set as Record<string, unknown>)) {
        setPathValue(doc, k, v);
      }
    }
    if (update.$inc && typeof update.$inc === 'object') {
      for (const [k, v] of Object.entries(update.$inc as Record<string, unknown>)) {
        const cur = Number(getPathValue(doc, k) ?? 0);
        setPathValue(doc, k, cur + Number(v));
      }
    }
  }
  doc.updatedAt = new Date();
}

function wrapDoc(col: AnyDoc[], raw: AnyDoc, omitFields: string[] = []): AnyDoc {
  const wrapped = Object.create(null);
  Object.assign(wrapped, raw);
  Object.defineProperty(wrapped, 'save', {
    enumerable: false,
    value: async () => {
      for (const key of Object.keys(wrapped)) raw[key] = wrapped[key];
      raw.updatedAt = new Date();
      wrapped.updatedAt = raw.updatedAt;
      return wrapped;
    },
  });
  Object.defineProperty(wrapped, 'toJSON', {
    enumerable: false,
    value: () => {
      const obj: Record<string, unknown> = { ...raw };
      for (const field of omitFields) delete obj[field];
      return obj;
    },
  });
  Object.defineProperty(wrapped, '_col', { enumerable: false, value: col });
  return wrapped;
}

function makeQuery(
  col: AnyDoc[],
  matched: AnyDoc[],
  omitFields: string[],
  single: boolean
) {
  let rows = [...matched];
  let skipCount = 0;
  let limitCount: number | null = null;
  let isLean = false;

  const q: Record<string, unknown> = {
    select: () => q,
    session: () => q,
    sort(sortSpec: Record<string, 1 | -1>) {
      const entries = Object.entries(sortSpec);
      rows.sort((a, b) => {
        for (const [k, dir] of entries) {
          const cmp = compareScalar(getPathValue(a, k), getPathValue(b, k));
          if (cmp !== 0) return cmp * dir;
        }
        return 0;
      });
      return q;
    },
    skip(n: number) {
      skipCount = n;
      return q;
    },
    limit(n: number) {
      limitCount = n;
      return q;
    },
    populate(field: string) {
      const targetCol =
        field === 'planId'
          ? stores.plans
          : field === 'shopId'
          ? stores.shops
          : field === 'customerId'
          ? stores.customers
          : [];
      rows = rows.map((row) => {
        const refVal = row[field];
        const populated = targetCol.find((x) => String(x._id) === String(refVal));
        return { ...row, [field]: populated ?? refVal };
      });
      return q;
    },
    lean() {
      isLean = true;
      return q;
    },
    then(
      resolve: (val: unknown) => unknown,
      reject?: (err: unknown) => unknown
    ) {
      try {
        let out = rows.slice(skipCount);
        if (limitCount !== null) out = out.slice(0, limitCount);
        const mapped = out.map((d) => (isLean ? { ...d } : wrapDoc(col, d, omitFields)));
        return Promise.resolve(single ? mapped[0] ?? null : mapped).then(resolve, reject);
      } catch (err) {
        return Promise.reject(err).then(resolve, reject);
      }
    },
  };
  return q;
}

function buildModelMock(
  getCollection: () => AnyDoc[],
  defaults: Record<string, unknown> = {},
  omitFields: string[] = []
) {
  function insertItem(col: AnyDoc[], input: Record<string, unknown>) {
    const now = new Date();
    const doc: AnyDoc = {
      ...defaults,
      ...input,
      _id: (input._id as mongoose.Types.ObjectId) ?? new mongoose.Types.ObjectId(),
      createdAt: (input.createdAt as Date) ?? now,
      updatedAt: (input.updatedAt as Date) ?? now,
    };
    col.push(doc);
    return wrapDoc(col, doc, omitFields);
  }

  return {
    findOne(filter: Record<string, unknown> = {}) {
      const col = getCollection();
      return makeQuery(col, col.filter((d) => matchesFilter(d, filter)).slice(0, 1), omitFields, true);
    },
    findById(id: unknown) {
      const col = getCollection();
      return makeQuery(
        col,
        col.filter((d) => String(d._id) === String(id)).slice(0, 1),
        omitFields,
        true
      );
    },
    find(filter: Record<string, unknown> = {}) {
      const col = getCollection();
      return makeQuery(col, col.filter((d) => matchesFilter(d, filter)), omitFields, false);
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
    async updateOne(filter: Record<string, unknown>, update: Record<string, unknown>) {
      const col = getCollection();
      const target = col.find((d) => matchesFilter(d, filter));
      if (!target) return { modifiedCount: 0 };
      applyUpdateOps(target, update);
      return { modifiedCount: 1 };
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
          ...defaults,
          ...filter,
          _id: new mongoose.Types.ObjectId(),
          createdAt: now,
          updatedAt: now,
        };
        col.push(target);
      }
      if (target) applyUpdateOps(target, update);
      return makeQuery(col, target ? [target] : [], omitFields, true);
    },
    async distinct(field: string, filter: Record<string, unknown> = {}) {
      const matched = getCollection().filter((d) => matchesFilter(d, filter));
      const seen = new Set<string>();
      const out: unknown[] = [];
      for (const doc of matched) {
        const val = getPathValue(doc, field);
        if (val === undefined || val === null) continue;
        if (!seen.has(String(val))) {
          seen.add(String(val));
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
  ShopLogoAssetModel: buildModelMock(() => stores.shopLogoAssets, { status: 'ACTIVE' }),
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
    invoiceSeq: 0,
    paymentSeq: 0,
    refundSeq: 0,
    ledgerEntrySeq: 0,
  }),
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
  CustomerSubscriptionModel: buildModelMock(() => stores.customerSubscriptions, {
    status: 'ACTIVE',
  }),
}));
vi.mock('../src/models/CustomerSubscriptionRevision.ts', () => ({
  CustomerSubscriptionRevisionModel: buildModelMock(
    () => stores.customerSubscriptionRevisions,
    { lifecycleStatus: 'ACTIVE', selectedWeekdays: [] }
  ),
}));
vi.mock('../src/models/DeliveryStop.ts', () => ({
  DeliveryStopModel: buildModelMock(() => stores.deliveryStops, { status: 'PENDING' }),
}));
vi.mock('../src/models/DeliveryItem.ts', () => ({
  DeliveryItemModel: buildModelMock(() => stores.deliveryItems, { status: 'PENDING' }),
}));
vi.mock('../src/models/DeliveryEvent.ts', () => ({
  DeliveryEventModel: buildModelMock(() => stores.deliveryEvents, {}),
}));
vi.mock('../src/models/DeliveryOperationRequest.ts', () => ({
  DeliveryOperationRequestModel: buildModelMock(() => stores.deliveryOperationRequests, {}),
}));
vi.mock('../src/models/CustomerDeliveryException.ts', () => ({
  CustomerDeliveryExceptionModel: buildModelMock(
    () => stores.customerDeliveryExceptions,
    {}
  ),
}));
vi.mock('../src/models/EmployeeLeave.ts', () => ({
  EmployeeLeaveModel: buildModelMock(() => stores.employeeLeaves, {}),
}));
vi.mock('../src/models/TemporaryDeliveryAssignment.ts', () => ({
  TemporaryDeliveryAssignmentModel: buildModelMock(
    () => stores.temporaryDeliveryAssignments,
    {}
  ),
}));
vi.mock('../src/models/ShopHoliday.ts', () => ({
  ShopHolidayModel: buildModelMock(() => stores.shopHolidays, {}),
}));
vi.mock('../src/models/OperationalExceptionEvent.ts', () => ({
  OperationalExceptionEventModel: buildModelMock(
    () => stores.operationalExceptionEvents,
    {}
  ),
}));
vi.mock('../src/models/BillingPeriod.ts', () => ({
  BillingPeriodModel: buildModelMock(() => stores.billingPeriods, { status: 'OPEN' }),
}));
vi.mock('../src/models/BulkBillingJob.ts', () => ({
  BulkBillingJobModel: buildModelMock(() => stores.bulkBillingJobs, {}),
}));
vi.mock('../src/models/CustomerAccountBalance.ts', () => ({
  CustomerAccountBalanceModel: buildModelMock(() => stores.customerAccountBalances, {
    netBalancePaise: 0,
  }),
}));
vi.mock('../src/models/CustomerLedgerEntry.ts', () => ({
  CustomerLedgerEntryModel: buildModelMock(() => stores.customerLedgerEntries, {}),
}));
vi.mock('../src/models/CustomerPayment.ts', () => ({
  CustomerPaymentModel: buildModelMock(() => stores.customerPayments, {
    paymentStatus: 'POSTED',
    currency: 'INR',
  }),
}));
vi.mock('../src/models/CustomerRefund.ts', () => ({
  CustomerRefundModel: buildModelMock(() => stores.customerRefunds, {
    refundStatus: 'POSTED',
    currency: 'INR',
  }),
}));
vi.mock('../src/models/Expense.ts', () => ({
  ExpenseModel: buildModelMock(() => stores.expenses, {}),
}));
vi.mock('../src/models/ExpenseCategory.ts', () => ({
  ExpenseCategoryModel: buildModelMock(() => stores.expenseCategories, {}),
}));
vi.mock('../src/models/FinancialAdjustment.ts', () => ({
  FinancialAdjustmentModel: buildModelMock(() => stores.financialAdjustments, {}),
}));
vi.mock('../src/models/FinancialAuditEvent.ts', () => ({
  FinancialAuditEventModel: buildModelMock(() => stores.financialAuditEvents, {}),
}));
vi.mock('../src/models/FinancialOperationRequest.ts', () => ({
  FinancialOperationRequestModel: buildModelMock(
    () => stores.financialOperationRequests,
    {}
  ),
}));
vi.mock('../src/models/Invoice.ts', () => ({
  InvoiceModel: buildModelMock(() => stores.invoices, {
    invoiceStatus: 'POSTED',
    invoiceType: 'REGULAR_MONTHLY',
    additionalChargePaise: 0,
    discountPaise: 0,
    advanceAppliedPaiseAtIssue: 0,
    version: 1,
    currency: 'INR',
  }),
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
import {
  resetManagedBootstrapStatusForTesting,
  setRuntimeStartupPhase,
} from '../src/services/bootstrapService.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import {
  buildFixedUpiPaymentUri,
  generateFixedUpiQrPngBuffer,
  isValidUpiId,
  resolveShopUpiSettings,
  validateUpiId,
} from '../src/services/upiQrService.ts';
import { hashPassword } from '../src/utils/password.ts';

const app = createApiApp();

function binaryParser(
  res: request.Response,
  callback: (err: Error | null, data: Buffer) => void
) {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(chunk));
  res.on('end', () => callback(null, Buffer.concat(chunks)));
  res.on('error', (err) => callback(err, Buffer.alloc(0)));
}

async function decodeQrFromPngBuffer(pngBuffer: Buffer): Promise<string> {
  const { data, info } = await sharp(pngBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const decoded = jsQR(new Uint8ClampedArray(data), info.width, info.height);
  if (!decoded?.data) {
    throw new Error('Failed to decode QR code from PNG buffer');
  }
  return decoded.data;
}

function decodeQrImagesEmbeddedInPdf(pdfBuffer: Buffer): string[] {
  const results: string[] = [];
  let cursor = 0;
  while (cursor < pdfBuffer.length) {
    const streamIdx = pdfBuffer.indexOf('stream', cursor);
    if (streamIdx === -1) break;
    const headerSlice = pdfBuffer
      .subarray(Math.max(0, streamIdx - 220), streamIdx)
      .toString('latin1');

    let dataStart = streamIdx + 6;
    if (pdfBuffer[dataStart] === 0x0d && pdfBuffer[dataStart + 1] === 0x0a) {
      dataStart += 2;
    } else if (pdfBuffer[dataStart] === 0x0a) {
      dataStart += 1;
    }
    const endIdx = pdfBuffer.indexOf('endstream', dataStart);
    if (endIdx === -1) break;
    const rawStream = pdfBuffer.subarray(dataStart, endIdx);

    if (
      headerSlice.includes('/Subtype /Image') &&
      headerSlice.includes('/ColorSpace /DeviceRGB')
    ) {
      const widthMatch = /\/Width\s+(\d+)/.exec(headerSlice);
      const heightMatch = /\/Height\s+(\d+)/.exec(headerSlice);
      if (widthMatch && heightMatch) {
        const width = Number(widthMatch[1]);
        const height = Number(heightMatch[1]);
        try {
          const rgb = zlib.inflateSync(rawStream);
          if (rgb.length === width * height * 3) {
            const rgba = new Uint8ClampedArray(width * height * 4);
            for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) {
              rgba[j] = rgb[i];
              rgba[j + 1] = rgb[i + 1];
              rgba[j + 2] = rgb[i + 2];
              rgba[j + 3] = 255;
            }
            const qr = jsQR(rgba, width, height);
            if (qr?.data) results.push(qr.data);
          }
        } catch {
          // Non-Flate or masked image stream; ignore
        }
      }
    }
    cursor = endIdx + 9;
  }
  return results;
}

function parseToUnicodeCmap(cmapText: string): Map<string, string> {
  const map = new Map<string, string>();
  const hexToString = (uniHexRaw: string): string => {
    const uniHex = uniHexRaw.replace(/\s+/g, '');
    const codeUnits: number[] = [];
    for (let i = 0; i < uniHex.length; i += 4) {
      codeUnits.push(parseInt(uniHex.slice(i, i + 4), 16));
    }
    return String.fromCharCode(...codeUnits);
  };
  for (const section of cmapText.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const pair of section[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f\s]+)>/g)) {
      map.set(pair[1].toUpperCase(), hexToString(pair[2]));
    }
  }
  for (const section of cmapText.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    let remaining = section[1];
    remaining = remaining.replace(
      /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[([^\]]+)\]/g,
      (_full, startHex: string, _endHex: string, listStr: string) => {
        const start = parseInt(startHex, 16);
        const padLen = startHex.length;
        const targets = Array.from(listStr.matchAll(/<([0-9A-Fa-f\s]+)>/g)).map(
          (m) => m[1]
        );
        for (let offset = 0; offset < targets.length; offset += 1) {
          const gid = (start + offset).toString(16).toUpperCase().padStart(padLen, '0');
          map.set(gid, hexToString(targets[offset]));
        }
        return '';
      }
    );
    for (const range of remaining.matchAll(
      /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f\s]+)>/g
    )) {
      const start = parseInt(range[1], 16);
      const end = parseInt(range[2], 16);
      const destStart = parseInt(range[3].replace(/\s+/g, ''), 16);
      const padLen = range[1].length;
      for (let offset = 0; offset <= end - start; offset += 1) {
        const gid = (start + offset).toString(16).toUpperCase().padStart(padLen, '0');
        map.set(gid, String.fromCharCode(destStart + offset));
      }
    }
  }
  return map;
}

function extractReadablePdfText(pdfBuffer: Buffer): string {
  const latin1 = pdfBuffer.toString('latin1');
  const objRegex = /(\d+)\s+0\s+obj([\s\S]*?)endobj/g;
  const objects = new Map<number, { raw: string; inflatedStream: string | null }>();
  for (const m of latin1.matchAll(objRegex)) {
    const objId = Number(m[1]);
    const raw = m[2];
    let inflatedStream: string | null = null;
    const streamMatch = raw.match(/<<([\s\S]*?)>>\s*stream\r?\n([\s\S]*?)\r?\n?endstream/);
    if (
      streamMatch &&
      !streamMatch[1].includes('/Subtype /Image') &&
      !streamMatch[1].includes('/Length1')
    ) {
      const buf = Buffer.from(streamMatch[2], 'latin1');
      if (streamMatch[1].includes('/FlateDecode')) {
        try {
          inflatedStream = zlib.inflateSync(buf).toString('latin1');
        } catch {
          inflatedStream = null;
        }
      } else {
        inflatedStream = streamMatch[2];
      }
    }
    objects.set(objId, { raw, inflatedStream });
  }
  const fontCmapByObjId = new Map<number, Map<string, string>>();
  for (const [objId, obj] of objects.entries()) {
    const toUniMatch = obj.raw.match(/\/ToUnicode\s+(\d+)\s+0\s+R/);
    if (toUniMatch) {
      const cmapObj = objects.get(Number(toUniMatch[1]));
      if (cmapObj?.inflatedStream?.includes('begincmap')) {
        fontCmapByObjId.set(objId, parseToUnicodeCmap(cmapObj.inflatedStream));
      }
    }
  }
  const fontKeyToCmap = new Map<string, Map<string, string>>();
  for (const obj of objects.values()) {
    for (const fm of obj.raw.matchAll(/\/(F\d+)\s+(\d+)\s+0\s+R/g)) {
      const cmap = fontCmapByObjId.get(Number(fm[2]));
      if (cmap) {
        fontKeyToCmap.set(fm[1], cmap);
      }
    }
  }

  const decodeHex = (hexRaw: string, activeCmap: Map<string, string> | undefined) => {
    if (!activeCmap) return '';
    const hex = hexRaw.toUpperCase();
    let decoded = '';
    for (let i = 0; i < hex.length; i += 4) {
      decoded += activeCmap.get(hex.slice(i, i + 4)) ?? '';
    }
    return decoded;
  };

  const out: string[] = [];
  for (const obj of objects.values()) {
    const s = obj.inflatedStream;
    if (!s || s.includes('begincmap')) continue;
    let activeFont = 'F1';
    const opRegex =
      /\/(F\d+)\s+[0-9.]+\s+Tf|<([0-9A-Fa-f]+)>\s*Tj|\[([^\]]+)\]\s*TJ|\(([^()]*)\)\s*Tj/g;
    for (const op of s.matchAll(opRegex)) {
      if (op[1]) {
        activeFont = op[1];
      } else if (op[2]) {
        const str = decodeHex(op[2], fontKeyToCmap.get(activeFont));
        if (str) out.push(str);
      } else if (op[3]) {
        let arrOut = '';
        const cmap = fontKeyToCmap.get(activeFont);
        for (const inner of op[3].matchAll(/<([0-9A-Fa-f]+)>|\(([^()]*)\)/g)) {
          if (inner[1]) arrOut += decodeHex(inner[1], cmap);
          else if (inner[2]) arrOut += inner[2];
        }
        if (arrOut) out.push(arrOut);
      } else if (op[4]) {
        out.push(op[4]);
      }
    }
  }
  return out.join(' ');
}

async function seedFixture() {
  await ensureDefaultPlansAndSettings();
  const plan = stores.plans[0];
  const shopAId = new mongoose.Types.ObjectId();
  const shopBId = new mongoose.Types.ObjectId();
  const ownerAId = new mongoose.Types.ObjectId();
  const ownerBId = new mongoose.Types.ObjectId();
  const empAUserId = new mongoose.Types.ObjectId();
  const customerId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();

  stores.shops.push(
    {
      _id: shopAId,
      shopCode: 'SHP750',
      shopName: 'Kaveri Fresh Dairy',
      ownerName: 'Ramesh Patel',
      mobile: '+919876501111',
      whatsappNumber: '+919876502222',
      email: 'kaveri750@example.com',
      address: '14 Dairy Lane',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      upiId: null,
      upiDisplayName: null,
      status: 'ACTIVE',
    },
    {
      _id: shopBId,
      shopCode: 'SHP751',
      shopName: 'Gokul Dairy Store',
      ownerName: 'Mahesh Yadav',
      mobile: '+919876509999',
      email: 'gokul751@example.com',
      address: '88 Market Road',
      city: 'Surat',
      state: 'Gujarat',
      postalCode: '395001',
      upiId: 'gokul.store@ybl',
      upiDisplayName: 'Gokul Dairy Store',
      documentBranding: {
        enableUpiQr: true,
        showUpiQrOnInvoices: true,
      },
      status: 'ACTIVE',
    }
  );

  const trialEndsAt = new Date(Date.now() + 30 * 86400_000);
  stores.subscriptions.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      planId: plan._id,
      status: 'TRIAL',
      trialStartedAt: new Date(),
      trialEndsAt,
      customerLimitSnapshot: 200,
      employeeLimitSnapshot: 10,
      monthlyPriceSnapshotPaise: 49900,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopBId,
      planId: plan._id,
      status: 'TRIAL',
      trialStartedAt: new Date(),
      trialEndsAt,
      customerLimitSnapshot: 200,
      employeeLimitSnapshot: 10,
      monthlyPriceSnapshotPaise: 49900,
    }
  );

  const pwHash = await hashPassword('OwnerPass123!');
  stores.users.push(
    {
      _id: ownerAId,
      name: 'Ramesh Patel',
      mobile: '+919876501111',
      email: 'owner750@example.com',
      passwordHash: pwHash,
      role: 'SHOP_OWNER',
      shopId: shopAId,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    },
    {
      _id: ownerBId,
      name: 'Mahesh Yadav',
      mobile: '+919876509999',
      email: 'owner751@example.com',
      passwordHash: pwHash,
      role: 'SHOP_OWNER',
      shopId: shopBId,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    },
    {
      _id: empAUserId,
      name: 'Vikram Rider',
      mobile: '+919876544444',
      email: 'emp750@example.com',
      passwordHash: pwHash,
      role: 'DELIVERY_EMPLOYEE',
      shopId: shopAId,
      status: 'ACTIVE',
      mustChangePassword: false,
      tokenVersion: 0,
    }
  );

  stores.employees.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    userId: empAUserId,
    employeeCode: 'EMP001',
    fullName: 'Vikram Rider',
    mobile: '+919876544444',
    status: 'ACTIVE',
  });

  stores.customers.push({
    _id: customerId,
    shopId: shopAId,
    customerCode: 'CUST750',
    fullName: 'Sneha Kulkarni',
    mobile: '+919822233344',
    addressLine1: 'B-12 Harmony Heights',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    status: 'ACTIVE',
  });

  stores.products.push({
    _id: productId,
    shopId: shopAId,
    name: 'A2 Cow Milk',
    category: 'MILK',
    baseUnit: 'ML',
    displayUnit: 'LITER',
    pricingQuantityBase: 1000,
    status: 'ACTIVE',
  });

  // Historical unpaid invoice with old shopSnapshot upiId (must NOT be mutated!)
  const unpaidInvoiceId = new mongoose.Types.ObjectId();
  const paidInvoiceId = new mongoose.Types.ObjectId();
  const voidInvoiceId = new mongoose.Types.ObjectId();
  const paymentId = new mongoose.Types.ObjectId();
  const refundId = new mongoose.Types.ObjectId();

  const historicalShopSnap = {
    shopCode: 'SHP750',
    shopName: 'Kaveri Fresh Dairy',
    ownerName: 'Ramesh Patel',
    mobile: '+919876501111',
    email: 'kaveri750@example.com',
    address: '14 Dairy Lane',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    upiId: 'legacy.old@upi',
    upiDisplayName: 'Legacy Historical Name',
    displayName: 'Kaveri Fresh Dairy',
    brandingSnapshotVersion: 3,
    platformBrandingVersion: 2,
    platformTagline: 'Fresh Milk to Your Doorstep',
  };

  const custSnap = {
    customerCode: 'CUST750',
    fullName: 'Sneha Kulkarni',
    mobile: '+919822233344',
    addressLine1: 'B-12 Harmony Heights',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    status: 'ACTIVE',
  };

  stores.invoices.push(
    {
      _id: unpaidInvoiceId,
      shopId: shopAId,
      customerId,
      invoiceNumber: 'INV-2026-0750',
      billingMonth: '2026-10',
      periodStartDate: '2026-10-01',
      periodEndDate: '2026-10-31',
      issueDate: '2026-11-01',
      dueDate: '2026-11-08',
      invoiceStatus: 'POSTED',
      invoiceType: 'REGULAR_MONTHLY',
      deliveredCalendarDaysCount: 30,
      deliveredVisitsCount: 30,
      deliverySubtotalPaise: 240000,
      additionalChargePaise: 0,
      discountPaise: 0,
      invoiceTotalPaise: 240000,
      previousOutstandingSnapshotPaise: 0,
      advanceAppliedPaiseAtIssue: 0,
      shopSnapshot: { ...historicalShopSnap },
      customerSnapshot: { ...custSnap },
    },
    {
      _id: paidInvoiceId,
      shopId: shopAId,
      customerId,
      invoiceNumber: 'INV-2026-0751',
      billingMonth: '2026-09',
      periodStartDate: '2026-09-01',
      periodEndDate: '2026-09-30',
      issueDate: '2026-10-01',
      dueDate: '2026-10-08',
      invoiceStatus: 'POSTED',
      invoiceType: 'REGULAR_MONTHLY',
      deliveredCalendarDaysCount: 30,
      deliveredVisitsCount: 30,
      deliverySubtotalPaise: 150000,
      additionalChargePaise: 0,
      discountPaise: 0,
      invoiceTotalPaise: 150000,
      previousOutstandingSnapshotPaise: 0,
      advanceAppliedPaiseAtIssue: 0,
      shopSnapshot: { ...historicalShopSnap },
      customerSnapshot: { ...custSnap },
    },
    {
      _id: voidInvoiceId,
      shopId: shopAId,
      customerId,
      invoiceNumber: 'INV-2026-0752',
      billingMonth: '2026-08',
      periodStartDate: '2026-08-01',
      periodEndDate: '2026-08-31',
      issueDate: '2026-09-01',
      dueDate: '2026-09-08',
      invoiceStatus: 'VOIDED',
      voidReason: 'Entered duplicate cycle',
      invoiceType: 'REGULAR_MONTHLY',
      deliveredCalendarDaysCount: 15,
      deliveredVisitsCount: 15,
      deliverySubtotalPaise: 120000,
      additionalChargePaise: 0,
      discountPaise: 0,
      invoiceTotalPaise: 120000,
      previousOutstandingSnapshotPaise: 0,
      advanceAppliedPaiseAtIssue: 0,
      shopSnapshot: { ...historicalShopSnap },
      customerSnapshot: { ...custSnap },
    }
  );

  for (const [invId, qty, amt] of [
    [unpaidInvoiceId, 30000, 240000],
    [paidInvoiceId, 20000, 150000],
    [voidInvoiceId, 15000, 120000],
  ] as const) {
    stores.invoiceLines.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      invoiceId: invId,
      lineType: 'DELIVERY',
      productId,
      productNameSnapshot: 'A2 Cow Milk',
      unitSnapshot: 'LITER',
      pricingQuantityBaseSnapshot: 1000,
      quantityBase: qty,
      unitRatePaise: 8000,
      lineAmountPaise: amt,
    });
  }

  stores.customerPayments.push({
    _id: paymentId,
    shopId: shopAId,
    customerId,
    paymentNumber: 'RCPT-2026-0750',
    paymentDate: '2026-10-05',
    amountPaise: 150000,
    allocatedAmountPaise: 150000,
    unallocatedAdvancePaise: 0,
    paymentMethod: 'UPI',
    allocationStrategy: 'OLDEST_DUE_FIRST',
    referenceNumber: 'UTR75000123456',
    paymentStatus: 'POSTED',
    shopSnapshot: { ...historicalShopSnap },
    customerSnapshot: { ...custSnap },
  });

  stores.paymentAllocations.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId,
    creditSourceType: 'PAYMENT',
    creditSourceId: paymentId,
    targetType: 'INVOICE',
    targetId: paidInvoiceId,
    allocatedAmountPaise: 150000,
    allocationStatus: 'ACTIVE',
  });

  stores.customerRefunds.push({
    _id: refundId,
    shopId: shopAId,
    customerId,
    refundNumber: 'RFND-2026-0750',
    refundDate: '2026-10-07',
    amountPaise: 25000,
    refundMethod: 'UPI',
    referenceNumber: 'RFNDUTR998877',
    refundReason: 'Excess credit returned',
    refundStatus: 'POSTED',
    shopSnapshot: { ...historicalShopSnap },
    customerSnapshot: { ...custSnap },
    sourceAllocations: [
      {
        sourceCreditType: 'PAYMENT',
        sourceCreditId: String(paymentId),
        sourceReferenceNumber: 'RCPT-2026-0750',
        amountPaise: 25000,
      },
    ],
  });

  return {
    shopAId,
    shopBId,
    ownerAId,
    ownerBId,
    customerId,
    unpaidInvoiceId,
    paidInvoiceId,
    voidInvoiceId,
    paymentId,
    refundId,
  };
}

async function loginAgent(identifier: string) {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/login')
    .set('X-Requested-With', 'DailyDoodh')
    .send({ identifier, password: 'OwnerPass123!' });
  expect(res.status).toBe(200);
  return agent;
}

describe('Phase 7.5: Fixed Shop UPI QR Code & Invoice Integration', () => {
  beforeEach(() => {
    for (const key of Object.keys(stores) as Array<keyof typeof stores>) {
      stores[key].length = 0;
    }
    mockRuntime.dbConnected = true;
    mockRuntime.pingOk = true;
    resetManagedBootstrapStatusForTesting();
    setRuntimeStartupPhase('READY');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates UPI IDs strictly and builds properly encoded fixed UPI URIs without amount parameter', () => {
    expect(isValidUpiId('kaveri.dairy-01@okicici')).toBe(true);
    expect(isValidUpiId('GokulMilk@OKHDFCBANK')).toBe(true);
    expect(isValidUpiId('9876543210@ybl')).toBe(true);
    expect(isValidUpiId('amrit@upi')).toBe(true);

    for (const invalid of [
      '',
      '   ',
      'invalid-upi',
      'shop@',
      '@upi',
      'a@upi',
      'shop@u',
      'shop@1234',
      'shop..milk@upi',
      '.shop@upi',
      'shop.@upi',
      'shop milk@ybl',
      'shop@@upi',
      '<script>@upi',
      'shop@upi?am=100',
      'shop@upi&cu=INR',
    ]) {
      expect(validateUpiId(invalid).valid).toBe(false);
    }

    const uri = buildFixedUpiPaymentUri({
      upiId: '  Kaveri.Milk@OKICICI ',
      payeeName: 'Kaveri Fresh & Pure Dairy',
    });
    expect(uri).toBe(
      'upi://pay?pa=kaveri.milk%40okicici&pn=Kaveri%20Fresh%20%26%20Pure%20Dairy&cu=INR'
    );
    const parsed = new URL(uri!.replace('upi://', 'https://'));
    expect(parsed.searchParams.get('pa')).toBe('kaveri.milk@okicici');
    expect(parsed.searchParams.get('pn')).toBe('Kaveri Fresh & Pure Dairy');
    expect(parsed.searchParams.get('cu')).toBe('INR');
    expect(parsed.searchParams.has('am')).toBe(false);

    expect(
      buildFixedUpiPaymentUri({ upiId: 'bad-upi', payeeName: 'Shop' })
    ).toBeNull();
    expect(
      buildFixedUpiPaymentUri({ upiId: 'shop@okicici', payeeName: '   ' })
    ).toBeNull();
  });

  it('resolves missing shop UPI settings safely without DB writes and blocks QR when disabled or missing', async () => {
    const resolvedMissing = resolveShopUpiSettings({
      shopName: 'Legacy Dairy',
      upiId: undefined,
      documentBranding: undefined,
    });
    expect(resolvedMissing.enableUpiQr).toBe(false);
    expect(resolvedMissing.isUpiConfigValid).toBe(false);
    expect(resolvedMissing.upiPaymentUri).toBeNull();
    expect(resolvedMissing.showUpiQrOnInvoices).toBe(true);

    const resolvedDisabled = resolveShopUpiSettings({
      shopName: 'Disabled QR Dairy',
      upiId: 'disabled@okicici',
      documentBranding: { enableUpiQr: false },
    });
    expect(resolvedDisabled.isUpiConfigValid).toBe(true);
    expect(resolvedDisabled.enableUpiQr).toBe(false);
    expect(resolvedDisabled.upiPaymentUri).toBeNull();

    // Direct PNG generator rejects dynamic amount or invalid URIs
    await expect(
      generateFixedUpiQrPngBuffer('upi://pay?pa=shop@upi&pn=Shop&cu=INR&am=500')
    ).rejects.toThrow();
  });

  it('enforces validation, tenant-scoped persistence, PNG download, pixel QR decoding & per-shop isolation', async () => {
    const fx = await seedFixture();
    const ownerA = await loginAgent('owner750@example.com');
    const ownerB = await loginAgent('owner751@example.com');

    // Before configuring UPI QR on Shop A, download returns 400 and GET has null QR
    const initialGet = await ownerA.get('/api/shop/document-settings');
    expect(initialGet.status).toBe(200);
    expect(initialGet.body.data.documentSettings.enableUpiQr).toBe(false);
    expect(initialGet.body.data.documentSettings.upiQrDataUrl).toBeNull();

    const preDownload = await ownerA.get('/api/shop/document-settings/upi-qr/download');
    expect(preDownload.status).toBe(400);
    expect(preDownload.body.error.code).toBe('UPI_QR_NOT_CONFIGURED');

    // Reject enabling UPI QR when UPI ID is missing
    const missingIdRes = await ownerA
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ enableUpiQr: true });
    expect(missingIdRes.status).toBe(400);

    // Reject invalid UPI ID and XSS payloads
    const badUpiRes = await ownerA
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ enableUpiQr: true, upiId: 'bad upi@123' });
    expect(badUpiRes.status).toBe(400);

    const xssPayeeRes = await ownerA
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        enableUpiQr: true,
        upiId: 'kaveri.dairy@okicici',
        upiDisplayName: '<script>alert(1)</script>',
      });
    expect(xssPayeeRes.status).toBe(400);

    // Save valid fixed Shop A UPI settings
    const saveRes = await ownerA
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        enableUpiQr: true,
        upiId: 'Kaveri.Dairy@OKICICI',
        upiDisplayName: 'Kaveri Fresh Dairy',
        showUpiQrOnInvoices: true,
        bankPaymentInstructions: 'Mention customer code in remarks.',
      });
    expect(saveRes.status).toBe(200);
    const savedSettings = saveRes.body.data.documentSettings;
    expect(savedSettings.upiId).toBe('kaveri.dairy@okicici');
    expect(savedSettings.upiPaymentUri).toBe(
      'upi://pay?pa=kaveri.dairy%40okicici&pn=Kaveri%20Fresh%20Dairy&cu=INR'
    );
    expect(savedSettings.upiQrDataUrl).toMatch(/^data:image\/png;base64,/);

    // Decode QR from data URL preview and verify NO amount param
    const previewPng = Buffer.from(
      savedSettings.upiQrDataUrl.replace(/^data:image\/png;base64,/, ''),
      'base64'
    );
    const decodedPreview = await decodeQrFromPngBuffer(previewPng);
    expect(decodedPreview).toBe(
      'upi://pay?pa=kaveri.dairy%40okicici&pn=Kaveri%20Fresh%20Dairy&cu=INR'
    );

    // Download Shop A QR PNG & decode pixel data
    const downloadA = await ownerA
      .get('/api/shop/document-settings/upi-qr/download')
      .buffer(true)
      .parse(binaryParser);
    expect(downloadA.status).toBe(200);
    expect(downloadA.headers['content-type']).toBe('image/png');
    expect(downloadA.headers['content-disposition']).toContain('DailyDoodh-SHP750-UPI-QR.png');
    const decodedDownloadA = await decodeQrFromPngBuffer(downloadA.body as Buffer);
    expect(decodedDownloadA).toBe(
      'upi://pay?pa=kaveri.dairy%40okicici&pn=Kaveri%20Fresh%20Dairy&cu=INR'
    );
    expect(new URL(decodedDownloadA.replace('upi://', 'https://')).searchParams.has('am')).toBe(
      false
    );

    // Per-shop QR isolation: Shop B receives ONLY Shop B's QR
    const downloadB = await ownerB
      .get('/api/shop/document-settings/upi-qr/download')
      .buffer(true)
      .parse(binaryParser);
    expect(downloadB.status).toBe(200);
    const decodedDownloadB = await decodeQrFromPngBuffer(downloadB.body as Buffer);
    expect(decodedDownloadB).toBe(
      'upi://pay?pa=gokul.store%40ybl&pn=Gokul%20Dairy%20Store&cu=INR'
    );
    expect(decodedDownloadB).not.toContain('kaveri.dairy');

    // Shop B cannot access Shop A's invoice PDF
    const crossTenantInv = await ownerB.get(
      `/api/shop/invoices/${fx.unpaidInvoiceId}/pdf`
    );
    expect(crossTenantInv.status).toBe(404);
  });

  it('embeds fixed QR on unpaid non-void invoice PDF using current settings, preserves historical snapshot, and suppresses on paid/void/receipt PDFs', async () => {
    const fx = await seedFixture();
    const ownerA = await loginAgent('owner750@example.com');

    // Enable Shop A UPI QR with NEW current UPI ID (different from legacy.old@upi in invoice.shopSnapshot)
    const saveRes = await ownerA
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        enableUpiQr: true,
        upiId: 'kaveri.new@okaxis',
        upiDisplayName: 'Kaveri New Payee',
        showUpiQrOnInvoices: true,
        bankPaymentInstructions: 'Pay via any UPI app.',
      });
    expect(saveRes.status).toBe(200);

    // Snapshot financial records before PDF generation
    const invoiceSnapshotBefore = JSON.stringify(stores.invoices);
    const ledgerSnapshotBefore = JSON.stringify(stores.customerLedgerEntries);
    const paymentsSnapshotBefore = JSON.stringify(stores.customerPayments);
    const allocationsSnapshotBefore = JSON.stringify(stores.paymentAllocations);

    // 1. Unpaid Invoice PDF -> MUST include decoded current Shop UPI QR & preserve snapshot
    const unpaidPdfRes = await ownerA
      .get(`/api/shop/invoices/${fx.unpaidInvoiceId}/pdf`)
      .buffer(true)
      .parse(binaryParser);
    expect(unpaidPdfRes.status).toBe(200);
    const unpaidBuf = unpaidPdfRes.body as Buffer;
    const unpaidQrs = decodeQrImagesEmbeddedInPdf(unpaidBuf);
    expect(unpaidQrs).toHaveLength(1);
    expect(unpaidQrs[0]).toBe(
      'upi://pay?pa=kaveri.new%40okaxis&pn=Kaveri%20New%20Payee&cu=INR'
    );
    const unpaidStreamText = extractReadablePdfText(unpaidBuf);
    expect(unpaidStreamText).toContain('Current shop UPI info');

    // Historical shopSnapshot in DB remains 100% untouched!
    expect(JSON.stringify(stores.invoices)).toBe(invoiceSnapshotBefore);
    const persistedUnpaid = stores.invoices.find(
      (i) => String(i._id) === String(fx.unpaidInvoiceId)
    );
    expect((persistedUnpaid?.shopSnapshot as Record<string, unknown>).upiId).toBe(
      'legacy.old@upi'
    );

    // 2. Paid Invoice PDF -> MUST NOT embed any payment-request QR code
    const paidPdfRes = await ownerA
      .get(`/api/shop/invoices/${fx.paidInvoiceId}/pdf`)
      .buffer(true)
      .parse(binaryParser);
    expect(paidPdfRes.status).toBe(200);
    expect(decodeQrImagesEmbeddedInPdf(paidPdfRes.body as Buffer)).toHaveLength(0);

    // 3. Void Invoice PDF -> MUST NOT embed any payment-request QR code
    const voidPdfRes = await ownerA
      .get(`/api/shop/invoices/${fx.voidInvoiceId}/pdf`)
      .buffer(true)
      .parse(binaryParser);
    expect(voidPdfRes.status).toBe(200);
    expect(decodeQrImagesEmbeddedInPdf(voidPdfRes.body as Buffer)).toHaveLength(0);

    // 4. Payment Receipt PDF & Refund Receipt PDF -> MUST NEVER embed payment-request QR codes
    const payReceiptRes = await ownerA
      .get(`/api/shop/payments/${fx.paymentId}/pdf`)
      .buffer(true)
      .parse(binaryParser);
    expect(payReceiptRes.status).toBe(200);
    expect(decodeQrImagesEmbeddedInPdf(payReceiptRes.body as Buffer)).toHaveLength(0);

    const refReceiptRes = await ownerA
      .get(`/api/shop/customer-refunds/${fx.refundId}/pdf`)
      .buffer(true)
      .parse(binaryParser);
    expect(refReceiptRes.status).toBe(200);
    expect(decodeQrImagesEmbeddedInPdf(refReceiptRes.body as Buffer)).toHaveLength(0);

    // 5. Toggle showUpiQrOnInvoices: false -> unpaid invoice PDF hides QR, while direct PNG download still works
    await ownerA
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ showUpiQrOnInvoices: false });

    const hiddenOnInvRes = await ownerA
      .get(`/api/shop/invoices/${fx.unpaidInvoiceId}/pdf`)
      .buffer(true)
      .parse(binaryParser);
    expect(hiddenOnInvRes.status).toBe(200);
    expect(decodeQrImagesEmbeddedInPdf(hiddenOnInvRes.body as Buffer)).toHaveLength(0);

    const stillDownloadable = await ownerA
      .get('/api/shop/document-settings/upi-qr/download')
      .buffer(true)
      .parse(binaryParser);
    expect(stillDownloadable.status).toBe(200);

    // Zero financial mutations verified
    expect(JSON.stringify(stores.invoices)).toBe(invoiceSnapshotBefore);
    expect(JSON.stringify(stores.customerLedgerEntries)).toBe(ledgerSnapshotBefore);
    expect(JSON.stringify(stores.customerPayments)).toBe(paymentsSnapshotBefore);
    expect(JSON.stringify(stores.paymentAllocations)).toBe(allocationsSnapshotBefore);
  });

  it('rejects delivery employees and unauthenticated callers, and enforces read-only subscription mode', async () => {
    const fx = await seedFixture();
    const empAgent = await loginAgent('emp750@example.com');
    const ownerA = await loginAgent('owner750@example.com');

    // Unauthenticated rejected
    const unauth = await request(app).get('/api/shop/document-settings/upi-qr/download');
    expect(unauth.status).toBe(401);

    // Delivery employee rejected from UPI settings & QR download
    const empGet = await empAgent.get('/api/shop/document-settings');
    expect(empGet.status).toBe(403);
    const empPatch = await empAgent
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ enableUpiQr: true, upiId: 'emp@okicici' });
    expect(empPatch.status).toBe(403);
    const empDownload = await empAgent.get('/api/shop/document-settings/upi-qr/download');
    expect(empDownload.status).toBe(403);

    // Configure Shop A UPI first, then move Shop A subscription to EXPIRED (read-only)
    await ownerA
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        enableUpiQr: true,
        upiId: 'kaveri.readonly@okicici',
        upiDisplayName: 'Kaveri ReadOnly',
      });

    const sub = stores.subscriptions.find(
      (s) => String(s.shopId) === String(fx.shopAId)
    )!;
    sub.status = 'EXPIRED';
    sub.trialEndsAt = new Date(Date.now() - 10 * 86400_000);
    sub.gracePeriodEndsAt = new Date(Date.now() - 2 * 86400_000);

    // Mutations blocked in read-only mode, reads & QR download allowed
    const roPatch = await ownerA
      .patch('/api/shop/document-settings')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ upiId: 'blocked@okicici' });
    expect([402, 403]).toContain(roPatch.status);

    const roGet = await ownerA.get('/api/shop/document-settings');
    expect(roGet.status).toBe(200);
    const roDownload = await ownerA
      .get('/api/shop/document-settings/upi-qr/download')
      .buffer(true)
      .parse(binaryParser);
    expect(roDownload.status).toBe(200);
  });
});
