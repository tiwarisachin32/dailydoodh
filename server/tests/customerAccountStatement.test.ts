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
        const mapped = out.map((d) =>
          isLean ? { ...d } : wrapDoc(col, d, omitFields)
        );
        return Promise.resolve(single ? mapped[0] ?? null : mapped).then(
          resolve,
          reject
        );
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
      return makeQuery(
        col,
        col.filter((d) => matchesFilter(d, filter)).slice(0, 1),
        omitFields,
        true
      );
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
      return makeQuery(
        col,
        col.filter((d) => matchesFilter(d, filter)),
        omitFields,
        false
      );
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
import { generateCustomerAccountStatementPdfBuffer } from '../src/services/customerAccountStatementPdfService.ts';
import { resolveAndValidateStatementDateRange } from '../src/services/customerAccountStatementService.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import { getIstBusinessDateString } from '../src/utils/dateTime.ts';
import { hashPassword } from '../src/utils/password.ts';

const app = createApiApp();

function clearStores() {
  for (const list of Object.values(stores)) list.length = 0;
}

async function loginAs(identifier: string, password: string) {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ identifier, password })
    .expect(200);
  const cookies = res.headers['set-cookie'] as unknown as string[] | undefined;
  return cookies?.[0] ?? '';
}

function pdfResponseParser(
  res: { on: (ev: string, fn: (chunk?: Buffer) => void) => void },
  callback: (err: Error | null, body?: Buffer) => void
) {
  const chunks: Buffer[] = [];
  res.on('data', (chunk?: Buffer) => {
    if (chunk) chunks.push(chunk);
  });
  res.on('end', () => callback(null, Buffer.concat(chunks)));
}

async function seedStatementFixture(options?: { expiredReadOnly?: boolean }) {
  await ensureDefaultPlansAndSettings();
  const plan = stores.plans[0];
  const passwordHash = await hashPassword('OwnerPass@123');
  const now = new Date();
  const futureDate = new Date(Date.now() + 30 * 86400_000);
  const expiredDate = new Date(Date.now() - 15 * 86400_000);

  const shopAId = new mongoose.Types.ObjectId();
  stores.shops.push({
    _id: shopAId,
    shopCode: 'SHP-ST01',
    shopName: 'Nandini Heritage Dairy',
    ownerName: 'Vikram Patel',
    mobile: '9876501111',
    whatsappNumber: '9876501111',
    email: 'owner@nandinidairy.in',
    address: '21 Milk Colony Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560001',
    upiId: 'nandinidairy@okaxis',
    upiDisplayName: 'Nandini Heritage Dairy',
    showPaymentInstructionsOnInvoice: true,
    documentBranding: {
      displayName: 'Nandini Heritage A2 Dairy',
      enableUpiQr: true,
    },
    status: 'ACTIVE',
    createdAt: now,
    updatedAt: now,
  });

  stores.subscriptions.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    planId: plan._id,
    status: options?.expiredReadOnly ? 'EXPIRED' : 'ACTIVE',
    trialStartedAt: new Date(Date.now() - 40 * 86400_000),
    trialEndsAt: options?.expiredReadOnly ? expiredDate : futureDate,
    currentPeriodStart: new Date(Date.now() - 10 * 86400_000),
    currentPeriodEnd: options?.expiredReadOnly ? expiredDate : futureDate,
    gracePeriodEndsAt: options?.expiredReadOnly ? expiredDate : futureDate,
    nextRenewalAt: options?.expiredReadOnly ? expiredDate : futureDate,
    customerLimitSnapshot: 200,
    employeeLimitSnapshot: 10,
    monthlyPriceSnapshotPaise: 49900,
    createdAt: now,
    updatedAt: now,
  });

  const ownerAId = new mongoose.Types.ObjectId();
  stores.users.push({
    _id: ownerAId,
    role: 'SHOP_OWNER',
    shopId: shopAId,
    name: 'Vikram Patel',
    email: 'owner@nandinidairy.in',
    mobile: '9876501111',
    passwordHash,
    mustChangePassword: false,
    status: 'ACTIVE',
    tokenVersion: 0,
    createdAt: now,
    updatedAt: now,
  });

  const empAId = new mongoose.Types.ObjectId();
  stores.users.push({
    _id: empAId,
    role: 'DELIVERY_EMPLOYEE',
    shopId: shopAId,
    name: 'Mahesh Rider',
    email: 'mahesh@nandinidairy.in',
    mobile: '9876502222',
    passwordHash,
    mustChangePassword: false,
    status: 'ACTIVE',
    tokenVersion: 0,
    createdAt: now,
    updatedAt: now,
  });

  // Customer 1: Comprehensive ACTIVE customer with pre-period, in-period (May 2026), and post-period (June 2026) activity
  // Timeline:
  // - 2026-04-20: Opening due consumed = ₹500.00 (50000 Dr) -> pre-range balance = +50000
  // - 2026-05-01: Invoice INV-202604-0001 POSTED = ₹1,200.00 (120000 Dr) -> running +170000
  // - 2026-05-03: Invoice INV-202604-0002 VOIDED = ₹300.00 posted then voided (30000 Dr, 30000 Cr) -> running +170000
  // - 2026-05-05: Payment RCPT-0001 POSTED = ₹1,500.00 (150000 Cr) with 120000 allocated to INV-202604-0001 & 30000 to opening due -> running +20000
  // - 2026-05-10: Debit Adjustment ADJ-0001 ACTIVE = ₹100.00 (10000 Dr) -> running +30000
  // - 2026-05-12: Credit Adjustment ADJ-0002 REVERSED = ₹400.00 (40000 Cr, then 40000 Dr reversal) -> running +30000
  // - 2026-05-15: Payment RCPT-0002 REVERSED = ₹200.00 (20000 Cr, then 20000 Dr reversal) -> running +30000
  // - 2026-05-20: Payment RCPT-0003 POSTED = ₹500.00 (50000 Cr; 20000 clears remaining opening due, 30000 unapplied advance -> WAIT: opening 50000 had 30000 paid -> 20000 left; ADJ-0001 has 10000 left -> 20000 + 10000 = 30000 allocated, 20000 unapplied advance -> running -20000 ADVANCE)
  // - 2026-05-25: Refund RFND-0001 POSTED = ₹150.00 (15000 Dr) -> running -5000 ADVANCE (₹50 ADVANCE at May 31)
  // - 2026-06-01 (post-period!): Invoice INV-202605-0003 POSTED = ₹450.00 (45000 Dr) -> live balance today = +40000 (₹400 DUE)
  const custMainId = new mongoose.Types.ObjectId();
  stores.customers.push({
    _id: custMainId,
    shopId: shopAId,
    customerCode: 'CUST-201',
    fullName: 'Priya Menon',
    mobile: '9822233344',
    whatsappNumber: null,
    addressLine1: '88 Indiranagar 2nd Stage',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
    status: 'ACTIVE',
    customerSince: '2026-01-01',
    openingBalanceType: 'DUE',
    openingBalancePaise: 50000,
    openingBalanceAsOfDate: '2026-04-20',
    openingBalanceConsumed: true,
    createdAt: now,
    updatedAt: now,
  });

  const openObLedgerId = new mongoose.Types.ObjectId();
  stores.customerLedgerEntries.push({
    _id: openObLedgerId,
    shopId: shopAId,
    customerId: custMainId,
    entryNumber: 'LED-0001',
    entryType: 'OPENING_DUE',
    direction: 'DEBIT',
    amountPaise: 50000,
    businessDate: '2026-04-20',
    postedAt: new Date('2026-04-20T06:00:00Z'),
    sourceType: 'OPENING_BALANCE',
    sourceId: custMainId,
    description: 'Opening balance due imported',
    createdBy: ownerAId,
  });

  const inv1Id = new mongoose.Types.ObjectId();
  stores.invoices.push({
    _id: inv1Id,
    shopId: shopAId,
    customerId: custMainId,
    billingPeriodId: new mongoose.Types.ObjectId(),
    billingMonth: '2026-04',
    invoiceNumber: 'INV-202604-0001',
    invoiceType: 'REGULAR_MONTHLY',
    invoiceStatus: 'POSTED',
    issueDate: '2026-05-01',
    dueDate: '2026-05-08',
    periodStartDate: '2026-04-01',
    periodEndDateExclusive: '2026-05-01',
    currency: 'INR',
    deliverySubtotalPaise: 120000,
    invoiceTotalPaise: 120000,
    version: 1,
    createdBy: ownerAId,
    postedAt: new Date('2026-05-01T04:00:00Z'),
  });
  stores.invoiceLines.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    invoiceId: inv1Id,
    lineType: 'PRODUCT',
    productNameSnapshot: 'A2 Cow Milk',
    lineAmountPaise: 120000,
  });
  stores.customerLedgerEntries.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId: custMainId,
    entryNumber: 'LED-0002',
    entryType: 'INVOICE_POSTED',
    direction: 'DEBIT',
    amountPaise: 120000,
    businessDate: '2026-05-01',
    postedAt: new Date('2026-05-01T04:00:00Z'),
    sourceType: 'INVOICE',
    sourceId: inv1Id,
    relatedInvoiceId: inv1Id,
    description: 'Monthly Invoice INV-202604-0001',
    createdBy: ownerAId,
  });

  const invVoidId = new mongoose.Types.ObjectId();
  stores.invoices.push({
    _id: invVoidId,
    shopId: shopAId,
    customerId: custMainId,
    billingPeriodId: new mongoose.Types.ObjectId(),
    billingMonth: '2026-04',
    invoiceNumber: 'INV-202604-0002',
    invoiceType: 'SUPPLEMENTAL',
    invoiceStatus: 'VOIDED',
    issueDate: '2026-05-03',
    dueDate: '2026-05-10',
    periodStartDate: '2026-04-01',
    periodEndDateExclusive: '2026-05-01',
    currency: 'INR',
    deliverySubtotalPaise: 30000,
    invoiceTotalPaise: 30000,
    version: 2,
    createdBy: ownerAId,
    postedAt: new Date('2026-05-03T04:00:00Z'),
  });
  stores.customerLedgerEntries.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custMainId,
      entryNumber: 'LED-0003',
      entryType: 'INVOICE_POSTED',
      direction: 'DEBIT',
      amountPaise: 30000,
      businessDate: '2026-05-03',
      postedAt: new Date('2026-05-03T04:00:00Z'),
      sourceType: 'INVOICE',
      sourceId: invVoidId,
      relatedInvoiceId: invVoidId,
      description: 'Supplemental Invoice INV-202604-0002',
      createdBy: ownerAId,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custMainId,
      entryNumber: 'LED-0004',
      entryType: 'INVOICE_REVERSAL',
      direction: 'CREDIT',
      amountPaise: 30000,
      businessDate: '2026-05-03',
      postedAt: new Date('2026-05-03T06:00:00Z'),
      sourceType: 'INVOICE',
      sourceId: invVoidId,
      relatedInvoiceId: invVoidId,
      description: 'Voided Invoice INV-202604-0002',
      createdBy: ownerAId,
    }
  );

  // Payment 1 (POSTED) with active PaymentAllocations (ensures no double counting)
  const pay1Id = new mongoose.Types.ObjectId();
  stores.customerPayments.push({
    _id: pay1Id,
    shopId: shopAId,
    customerId: custMainId,
    paymentNumber: 'RCPT-0001',
    paymentStatus: 'POSTED',
    paymentDate: '2026-05-05',
    amountPaise: 150000,
    paymentMethod: 'UPI',
    referenceNumber: 'UPI123456',
    allocationStrategy: 'OLDEST_DUE_FIRST',
    createdBy: ownerAId,
    postedAt: new Date('2026-05-05T05:00:00Z'),
  });
  stores.customerLedgerEntries.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId: custMainId,
    entryNumber: 'LED-0005',
    entryType: 'PAYMENT_RECEIVED',
    direction: 'CREDIT',
    amountPaise: 150000,
    businessDate: '2026-05-05',
    postedAt: new Date('2026-05-05T05:00:00Z'),
    sourceType: 'PAYMENT',
    sourceId: pay1Id,
    description: 'Payment received RCPT-0001 (UPI)',
    createdBy: ownerAId,
  });
  stores.paymentAllocations.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custMainId,
      creditSourceType: 'PAYMENT',
      creditSourceId: pay1Id,
      targetType: 'OPENING_DUE',
      targetId: custMainId,
      allocatedAmountPaise: 30000,
      allocationStatus: 'ACTIVE',
      allocatedAt: new Date('2026-05-05T05:00:00Z'),
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custMainId,
      creditSourceType: 'PAYMENT',
      creditSourceId: pay1Id,
      targetType: 'INVOICE',
      targetId: inv1Id,
      allocatedAmountPaise: 120000,
      allocationStatus: 'ACTIVE',
      allocatedAt: new Date('2026-05-05T05:00:00Z'),
    }
  );

  // Debit Adjustment (POSTED) = ₹100
  const adj1Id = new mongoose.Types.ObjectId();
  stores.financialAdjustments.push({
    _id: adj1Id,
    shopId: shopAId,
    customerId: custMainId,
    adjustmentNumber: 'ADJ-0001',
    direction: 'DEBIT',
    status: 'POSTED',
    adjustmentDate: '2026-05-10',
    amountPaise: 10000,
    reason: 'Bottle breakage fee',
    createdBy: ownerAId,
    postedAt: new Date('2026-05-10T05:00:00Z'),
  });
  stores.customerLedgerEntries.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId: custMainId,
    entryNumber: 'LED-0006',
    entryType: 'DEBIT_ADJUSTMENT',
    direction: 'DEBIT',
    amountPaise: 10000,
    businessDate: '2026-05-10',
    postedAt: new Date('2026-05-10T05:00:00Z'),
    sourceType: 'ADJUSTMENT',
    sourceId: adj1Id,
    description: 'Debit adjustment ADJ-0001: Bottle breakage fee',
    createdBy: ownerAId,
  });

  // Credit Adjustment (REVERSED) = ₹400
  const adj2Id = new mongoose.Types.ObjectId();
  stores.financialAdjustments.push({
    _id: adj2Id,
    shopId: shopAId,
    customerId: custMainId,
    adjustmentNumber: 'ADJ-0002',
    direction: 'CREDIT',
    status: 'REVERSED',
    adjustmentDate: '2026-05-12',
    amountPaise: 40000,
    reason: 'Wrong customer discount',
    createdBy: ownerAId,
    postedAt: new Date('2026-05-12T05:00:00Z'),
  });
  stores.customerLedgerEntries.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custMainId,
      entryNumber: 'LED-0007',
      entryType: 'CREDIT_ADJUSTMENT',
      direction: 'CREDIT',
      amountPaise: 40000,
      businessDate: '2026-05-12',
      postedAt: new Date('2026-05-12T05:00:00Z'),
      sourceType: 'ADJUSTMENT',
      sourceId: adj2Id,
      description: 'Credit adjustment ADJ-0002',
      createdBy: ownerAId,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custMainId,
      entryNumber: 'LED-0008',
      entryType: 'ADJUSTMENT_REVERSAL',
      direction: 'DEBIT',
      amountPaise: 40000,
      businessDate: '2026-05-12',
      postedAt: new Date('2026-05-12T07:00:00Z'),
      sourceType: 'ADJUSTMENT',
      sourceId: adj2Id,
      description: 'Adjustment reversal ADJ-0002',
      createdBy: ownerAId,
    }
  );

  // Payment 2 (REVERSED) = ₹200
  const pay2Id = new mongoose.Types.ObjectId();
  stores.customerPayments.push({
    _id: pay2Id,
    shopId: shopAId,
    customerId: custMainId,
    paymentNumber: 'RCPT-0002',
    paymentStatus: 'REVERSED',
    paymentDate: '2026-05-15',
    amountPaise: 20000,
    paymentMethod: 'CHEQUE',
    createdBy: ownerAId,
    postedAt: new Date('2026-05-15T05:00:00Z'),
  });
  stores.customerLedgerEntries.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custMainId,
      entryNumber: 'LED-0009',
      entryType: 'PAYMENT_RECEIVED',
      direction: 'CREDIT',
      amountPaise: 20000,
      businessDate: '2026-05-15',
      postedAt: new Date('2026-05-15T05:00:00Z'),
      sourceType: 'PAYMENT',
      sourceId: pay2Id,
      description: 'Payment received RCPT-0002 (Cheque)',
      createdBy: ownerAId,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custMainId,
      entryNumber: 'LED-0010',
      entryType: 'PAYMENT_REVERSAL',
      direction: 'DEBIT',
      amountPaise: 20000,
      businessDate: '2026-05-15',
      postedAt: new Date('2026-05-15T08:00:00Z'),
      sourceType: 'PAYMENT',
      sourceId: pay2Id,
      description: 'Payment reversal RCPT-0002 (Cheque bounced)',
      createdBy: ownerAId,
    }
  );

  // Payment 3 (POSTED) = ₹500 -> allocates 20000 to opening due, 10000 to debit adj1, leaves 20000 advance
  const pay3Id = new mongoose.Types.ObjectId();
  stores.customerPayments.push({
    _id: pay3Id,
    shopId: shopAId,
    customerId: custMainId,
    paymentNumber: 'RCPT-0003',
    paymentStatus: 'POSTED',
    paymentDate: '2026-05-20',
    amountPaise: 50000,
    paymentMethod: 'CASH',
    createdBy: ownerAId,
    postedAt: new Date('2026-05-20T05:00:00Z'),
  });
  stores.customerLedgerEntries.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId: custMainId,
    entryNumber: 'LED-0011',
    entryType: 'PAYMENT_RECEIVED',
    direction: 'CREDIT',
    amountPaise: 50000,
    businessDate: '2026-05-20',
    postedAt: new Date('2026-05-20T05:00:00Z'),
    sourceType: 'PAYMENT',
    sourceId: pay3Id,
    description: 'Payment received RCPT-0003 (Cash)',
    createdBy: ownerAId,
  });
  stores.paymentAllocations.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custMainId,
      creditSourceType: 'PAYMENT',
      creditSourceId: pay3Id,
      targetType: 'OPENING_DUE',
      targetId: custMainId,
      allocatedAmountPaise: 20000,
      allocationStatus: 'ACTIVE',
      allocatedAt: new Date('2026-05-20T05:00:00Z'),
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custMainId,
      creditSourceType: 'PAYMENT',
      creditSourceId: pay3Id,
      targetType: 'DEBIT_ADJUSTMENT',
      targetId: adj1Id,
      allocatedAmountPaise: 10000,
      allocationStatus: 'ACTIVE',
      allocatedAt: new Date('2026-05-20T05:00:00Z'),
    }
  );

  // Refund (POSTED) = ₹150 from pay3 unapplied advance -> leaves ₹50 advance at May 31
  const refund1Id = new mongoose.Types.ObjectId();
  stores.customerRefunds.push({
    _id: refund1Id,
    shopId: shopAId,
    customerId: custMainId,
    refundNumber: 'RFND-0001',
    refundStatus: 'POSTED',
    refundDate: '2026-05-25',
    amountPaise: 15000,
    refundMethod: 'UPI',
    sourceCreditType: 'PAYMENT',
    sourceCreditId: pay3Id,
    notes: 'Excess advance refund',
    createdBy: ownerAId,
    postedAt: new Date('2026-05-25T05:00:00Z'),
  });
  stores.customerLedgerEntries.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId: custMainId,
    entryNumber: 'LED-0012',
    entryType: 'CUSTOMER_REFUND',
    direction: 'DEBIT',
    amountPaise: 15000,
    businessDate: '2026-05-25',
    postedAt: new Date('2026-05-25T05:00:00Z'),
    sourceType: 'REFUND',
    sourceId: refund1Id,
    description: 'Customer refund RFND-0001',
    createdBy: ownerAId,
  });

  // Post-period June invoice = ₹450 -> live net balance becomes +40000 (₹400 DUE)
  const invPostId = new mongoose.Types.ObjectId();
  stores.invoices.push({
    _id: invPostId,
    shopId: shopAId,
    customerId: custMainId,
    billingPeriodId: new mongoose.Types.ObjectId(),
    billingMonth: '2026-05',
    invoiceNumber: 'INV-202605-0003',
    invoiceType: 'REGULAR_MONTHLY',
    invoiceStatus: 'POSTED',
    issueDate: '2026-06-01',
    dueDate: '2026-06-08',
    periodStartDate: '2026-05-01',
    periodEndDateExclusive: '2026-06-01',
    currency: 'INR',
    deliverySubtotalPaise: 45000,
    invoiceTotalPaise: 45000,
    version: 1,
    createdBy: ownerAId,
    postedAt: new Date('2026-06-01T04:00:00Z'),
  });
  stores.invoiceLines.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    invoiceId: invPostId,
    lineType: 'PRODUCT',
    productNameSnapshot: 'A2 Cow Milk',
    lineAmountPaise: 45000,
  });
  stores.customerLedgerEntries.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId: custMainId,
    entryNumber: 'LED-0013',
    entryType: 'INVOICE_POSTED',
    direction: 'DEBIT',
    amountPaise: 45000,
    businessDate: '2026-06-01',
    postedAt: new Date('2026-06-01T04:00:00Z'),
    sourceType: 'INVOICE',
    sourceId: invPostId,
    relatedInvoiceId: invPostId,
    description: 'Monthly Invoice INV-202605-0003',
    createdBy: ownerAId,
  });

  stores.customerAccountBalances.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId: custMainId,
    netBalancePaise: 40000,
    outstandingObligationsPaise: 45000,
    unappliedAdvancePaise: 5000,
  });

  // Customer 2: PAUSED settled customer (₹0 balance) with unmigrated opening balance
  const custPausedId = new mongoose.Types.ObjectId();
  stores.customers.push({
    _id: custPausedId,
    shopId: shopAId,
    customerCode: 'CUST-202',
    fullName: 'Arjun Verma',
    mobile: '9833344455',
    addressLine1: '12 Koramangala',
    city: 'Bengaluru',
    state: 'Karnataka',
    status: 'PAUSED',
    customerSince: '2026-02-01',
    openingBalanceType: 'DUE',
    openingBalancePaise: 25000,
    openingBalanceAsOfDate: '2026-02-01',
    openingBalanceConsumed: false,
    createdAt: now,
    updatedAt: now,
  });

  // Customer 3: INACTIVE customer with historical settled invoice + payment
  const custInactiveId = new mongoose.Types.ObjectId();
  stores.customers.push({
    _id: custInactiveId,
    shopId: shopAId,
    customerCode: 'CUST-203',
    fullName: 'Meera Nair',
    mobile: '9844455566',
    addressLine1: '45 Jayanagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    status: 'INACTIVE',
    customerSince: '2025-11-01',
    openingBalanceType: 'NONE',
    openingBalancePaise: 0,
    openingBalanceConsumed: false,
    createdAt: now,
    updatedAt: now,
  });
  const invInactId = new mongoose.Types.ObjectId();
  const payInactId = new mongoose.Types.ObjectId();
  stores.invoices.push({
    _id: invInactId,
    shopId: shopAId,
    customerId: custInactiveId,
    billingPeriodId: new mongoose.Types.ObjectId(),
    billingMonth: '2026-02',
    invoiceNumber: 'INV-202602-0010',
    invoiceType: 'REGULAR_MONTHLY',
    invoiceStatus: 'POSTED',
    issueDate: '2026-03-01',
    dueDate: '2026-03-08',
    periodStartDate: '2026-02-01',
    periodEndDateExclusive: '2026-03-01',
    currency: 'INR',
    deliverySubtotalPaise: 80000,
    invoiceTotalPaise: 80000,
    version: 1,
    createdBy: ownerAId,
    postedAt: new Date('2026-03-01T04:00:00Z'),
  });
  stores.customerPayments.push({
    _id: payInactId,
    shopId: shopAId,
    customerId: custInactiveId,
    paymentNumber: 'RCPT-0010',
    paymentStatus: 'POSTED',
    paymentDate: '2026-03-05',
    amountPaise: 80000,
    paymentMethod: 'CASH',
    createdBy: ownerAId,
    postedAt: new Date('2026-03-05T05:00:00Z'),
  });
  stores.paymentAllocations.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId: custInactiveId,
    creditSourceType: 'PAYMENT',
    creditSourceId: payInactId,
    targetType: 'INVOICE',
    targetId: invInactId,
    allocatedAmountPaise: 80000,
    allocationStatus: 'ACTIVE',
    allocatedAt: new Date('2026-03-05T05:00:00Z'),
  });
  stores.customerLedgerEntries.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custInactiveId,
      entryNumber: 'LED-0020',
      entryType: 'INVOICE_POSTED',
      direction: 'DEBIT',
      amountPaise: 80000,
      businessDate: '2026-03-01',
      postedAt: new Date('2026-03-01T04:00:00Z'),
      sourceType: 'INVOICE',
      sourceId: invInactId,
      relatedInvoiceId: invInactId,
      description: 'Monthly Invoice INV-202602-0010',
      createdBy: ownerAId,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custInactiveId,
      entryNumber: 'LED-0021',
      entryType: 'PAYMENT_RECEIVED',
      direction: 'CREDIT',
      amountPaise: 80000,
      businessDate: '2026-03-05',
      postedAt: new Date('2026-03-05T05:00:00Z'),
      sourceType: 'PAYMENT',
      sourceId: payInactId,
      description: 'Payment received RCPT-0010',
      createdBy: ownerAId,
    }
  );
  stores.customerAccountBalances.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId: custInactiveId,
    netBalancePaise: 0,
    outstandingObligationsPaise: 0,
    unappliedAdvancePaise: 0,
  });

  // Customer 4: Multi-page statement customer (40 transactions in Jan 2026)
  const custManyId = new mongoose.Types.ObjectId();
  stores.customers.push({
    _id: custManyId,
    shopId: shopAId,
    customerCode: 'CUST-204',
    fullName: 'Karthik Rao',
    mobile: '9855566677',
    addressLine1: '100 Whitefield Main',
    city: 'Bengaluru',
    state: 'Karnataka',
    status: 'ACTIVE',
    customerSince: '2026-01-01',
    openingBalanceType: 'NONE',
    openingBalancePaise: 0,
    openingBalanceConsumed: false,
    createdAt: now,
    updatedAt: now,
  });
  let totalManyInvoiced = 0;
  for (let i = 1; i <= 40; i += 1) {
    const day = String(((i - 1) % 28) + 1).padStart(2, '0');
    const bizDate = `2026-01-${day}`;
    const mInvId = new mongoose.Types.ObjectId();
    const amt = 10000;
    totalManyInvoiced += amt;
    stores.invoices.push({
      _id: mInvId,
      shopId: shopAId,
      customerId: custManyId,
      billingPeriodId: new mongoose.Types.ObjectId(),
      billingMonth: '2026-01',
      invoiceNumber: `INV-M-${String(i).padStart(3, '0')}`,
      invoiceType: 'SUPPLEMENTAL',
      invoiceStatus: 'POSTED',
      issueDate: bizDate,
      dueDate: bizDate,
      periodStartDate: '2026-01-01',
      periodEndDateExclusive: '2026-02-01',
      currency: 'INR',
      deliverySubtotalPaise: amt,
      invoiceTotalPaise: amt,
      version: 1,
      createdBy: ownerAId,
      postedAt: new Date(`2026-01-${day}T06:${String(i % 59).padStart(2, '0')}:00Z`),
    });
    stores.customerLedgerEntries.push({
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custManyId,
      entryNumber: `LED-M-${String(i).padStart(3, '0')}`,
      entryType: 'INVOICE_POSTED',
      direction: 'DEBIT',
      amountPaise: amt,
      businessDate: bizDate,
      postedAt: new Date(`2026-01-${day}T06:${String(i % 59).padStart(2, '0')}:00Z`),
      sourceType: 'INVOICE',
      sourceId: mInvId,
      relatedInvoiceId: mInvId,
      description: `Charge #${i} for daily milk delivery supplement`,
      createdBy: ownerAId,
    });
  }
  stores.customerAccountBalances.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId: custManyId,
    netBalancePaise: totalManyInvoiced,
    outstandingObligationsPaise: totalManyInvoiced,
    unappliedAdvancePaise: 0,
  });

  // Shop B for cross-tenant isolation
  const shopBId = new mongoose.Types.ObjectId();
  stores.shops.push({
    _id: shopBId,
    shopCode: 'SHP-ST02',
    shopName: 'Other Dairy',
    ownerName: 'Other Owner',
    mobile: '9876599999',
    email: 'other@dairy.in',
    address: '99 Other Street',
    city: 'Pune',
    state: 'Maharashtra',
    status: 'ACTIVE',
    createdAt: now,
    updatedAt: now,
  });
  stores.subscriptions.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopBId,
    planId: plan._id,
    status: 'ACTIVE',
    trialStartedAt: now,
    trialEndsAt: futureDate,
    currentPeriodStart: now,
    currentPeriodEnd: futureDate,
    gracePeriodEndsAt: futureDate,
    nextRenewalAt: futureDate,
    customerLimitSnapshot: 200,
    employeeLimitSnapshot: 10,
    monthlyPriceSnapshotPaise: 49900,
  });
  const custShopBId = new mongoose.Types.ObjectId();
  stores.customers.push({
    _id: custShopBId,
    shopId: shopBId,
    customerCode: 'CUST-B1',
    fullName: 'Shop B Customer',
    mobile: '9812345678',
    addressLine1: '1 B Street',
    city: 'Pune',
    state: 'Maharashtra',
    status: 'ACTIVE',
  });

  return {
    shopAId: String(shopAId),
    ownerAEmail: 'owner@nandinidairy.in',
    empAEmail: 'mahesh@nandinidairy.in',
    custMainId: String(custMainId),
    custPausedId: String(custPausedId),
    custInactiveId: String(custInactiveId),
    custManyId: String(custManyId),
    custShopBId: String(custShopBId),
    inv1Id: String(inv1Id),
  };
}

describe('Phase 7.7 — Customer Account Statements & PDF/WhatsApp Sharing', () => {
  beforeEach(() => {
    clearStores();
    resetManagedBootstrapStatusForTesting();
    setRuntimeStartupPhase('READY');
    mockRuntime.dbConnected = true;
    mockRuntime.pingOk = true;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates IST date ranges and enforces the 12-month maximum window', () => {
    const def = resolveAndValidateStatementDateRange();
    const todayIst = getIstBusinessDateString();
    expect(def.fromDate).toBe(`${todayIst.slice(0, 7)}-01`);
    expect(def.toDate).toBe(todayIst);

    const exact12Months = resolveAndValidateStatementDateRange(
      '2025-04-01',
      '2026-03-31'
    );
    expect(exact12Months).toEqual({
      fromDate: '2025-04-01',
      toDate: '2026-03-31',
    });

    expect(() =>
      resolveAndValidateStatementDateRange('2025-04-01', '2026-04-01')
    ).toThrow(/12 months/i);

    expect(() =>
      resolveAndValidateStatementDateRange('2026-05-10', '2026-05-01')
    ).toThrow(/on or before/i);

    expect(() =>
      resolveAndValidateStatementDateRange('2026-02-30', '2026-03-01')
    ).toThrow(/YYYY-MM-DD/i);

    expect(() => resolveAndValidateStatementDateRange('2026-05-01', '')).toThrow(
      /Both fromDate and toDate/i
    );
  });

  it('computes accurate opening, period movements, reversals, refunds, running balances, closing balance, and avoids double counting allocations', async () => {
    const fx = await seedStatementFixture();
    const cookie = await loginAs(fx.ownerAEmail, 'OwnerPass@123');

    const res = await request(app)
      .get(`/api/shop/customers/${fx.custMainId}/statement`)
      .query({ fromDate: '2026-05-01', toDate: '2026-05-31' })
      .set('Cookie', cookie)
      .expect(200);

    const st = res.body.data;
    expect(st.reconciliationVerified).toBe(true);
    expect(st.period).toEqual({
      fromDate: '2026-05-01',
      toDate: '2026-05-31',
      timeZone: 'Asia/Kolkata',
    });

    // Opening balance before May 1 = ₹500 DUE (50000)
    expect(st.summary.openingBalanceBeforeRangePaise).toBe(50000);
    expect(st.summary.openingBalanceBeforeRangeLabel).toBe('DUE');

    // In-period breakdown:
    // Billed: 120000 + 30000 posted = 150000; 30000 voided -> net 120000
    expect(st.summary.postedInvoicesPaise).toBe(150000);
    expect(st.summary.voidedInvoiceReversalsPaise).toBe(30000);
    expect(st.summary.totalBilledPaise).toBe(120000);

    // Payments: 150000 + 20000 + 50000 = 220000; 20000 reversed -> net 200000 (NOT double-counted by allocations!)
    expect(st.summary.paymentsReceivedPaise).toBe(220000);
    expect(st.summary.paymentReversalsPaise).toBe(20000);
    expect(st.summary.totalPaymentsPaise).toBe(200000);

    // Adjustments: +10000 debit, 40000 credit, 40000 reversal debit -> net +10000
    expect(st.summary.debitAdjustmentsPaise).toBe(10000);
    expect(st.summary.creditAdjustmentsPaise).toBe(40000);
    expect(st.summary.adjustmentReversalsDebitPaise).toBe(40000);
    expect(st.summary.adjustmentReversalsCreditPaise).toBe(0);
    expect(st.summary.totalAdjustmentsNetPaise).toBe(10000);

    // Refunds: 15000
    expect(st.summary.totalRefundsPaise).toBe(15000);

    // Closing balance at 2026-05-31 = 50000 + 120000 - 200000 + 10000 + 15000 = -5000 (₹50 ADVANCE)
    expect(st.summary.closingBalanceAtEndDatePaise).toBe(-5000);
    expect(st.summary.closingBalanceAtEndDateLabel).toBe('ADVANCE');

    // Post-period June 1 invoice of ₹450 -> live current balance = +40000 (₹400 DUE)
    expect(st.summary.currentAccountBalancePaise).toBe(40000);
    expect(st.summary.currentAccountBalanceLabel).toBe('DUE');
    expect(st.summary.hasActivityAfterEndDate).toBe(true);
    expect(st.summary.hasClosingVsCurrentDifference).toBe(true);

    // Verify chronological running balances never drift
    let running = st.summary.openingBalanceBeforeRangePaise;
    for (const tx of st.transactions) {
      running += tx.debitPaise - tx.creditPaise;
      expect(tx.runningBalancePaise).toBe(running);
      expect(tx.businessDate >= '2026-05-01').toBe(true);
      expect(tx.businessDate <= '2026-05-31').toBe(true);
    }
    expect(running).toBe(st.summary.closingBalanceAtEndDatePaise);
    expect(st.transactions.length).toBe(11);
  });

  it('supports default current-month IST statements, PAUSED, INACTIVE customers, and EXPIRED read-only subscriptions without mutating any DB state', async () => {
    const fx = await seedStatementFixture({ expiredReadOnly: true });
    const cookie = await loginAs(fx.ownerAEmail, 'OwnerPass@123');

    const snapshotBefore = {
      counters: JSON.stringify(stores.shopCounters),
      ledgerCount: stores.customerLedgerEntries.length,
      balanceCount: stores.customerAccountBalances.length,
      invoiceCount: stores.invoices.length,
      paymentCount: stores.customerPayments.length,
      refundCount: stores.customerRefunds.length,
    };

    // Default current month for main customer (returns valid statement even in read-only mode)
    const defaultRes = await request(app)
      .get(`/api/shop/customers/${fx.custMainId}/statement`)
      .set('Cookie', cookie)
      .expect(200);
    const todayIst = getIstBusinessDateString();
    expect(defaultRes.body.data.period.fromDate).toBe(`${todayIst.slice(0, 7)}-01`);
    expect(defaultRes.body.data.period.toDate).toBe(todayIst);

    // PAUSED customer with unmigrated opening balance surfaces notice without blocking statement
    const pausedRes = await request(app)
      .get(`/api/shop/customers/${fx.custPausedId}/statement`)
      .query({ fromDate: '2026-03-01', toDate: '2026-03-31' })
      .set('Cookie', cookie)
      .expect(200);
    expect(pausedRes.body.data.customer.status).toBe('PAUSED');
    expect(pausedRes.body.data.unmigratedOpeningBalance).toEqual({
      present: true,
      type: 'DUE',
      amountPaise: 25000,
      asOfDate: '2026-02-01',
    });
    expect(pausedRes.body.data.summary.closingBalanceAtEndDateLabel).toBe('SETTLED');

    // INACTIVE customer settled history
    const inactiveRes = await request(app)
      .get(`/api/shop/customers/${fx.custInactiveId}/statement`)
      .query({ fromDate: '2026-03-01', toDate: '2026-03-31' })
      .set('Cookie', cookie)
      .expect(200);
    expect(inactiveRes.body.data.customer.status).toBe('INACTIVE');
    expect(inactiveRes.body.data.summary.totalBilledPaise).toBe(80000);
    expect(inactiveRes.body.data.summary.totalPaymentsPaise).toBe(80000);
    expect(inactiveRes.body.data.summary.closingBalanceAtEndDatePaise).toBe(0);
    expect(inactiveRes.body.data.summary.closingBalanceAtEndDateLabel).toBe('SETTLED');

    // Statement PDF + WhatsApp prepare also work in EXPIRED read-only mode
    const pdfRes = await request(app)
      .get(`/api/shop/customers/${fx.custMainId}/statement/pdf`)
      .query({ fromDate: '2026-05-01', toDate: '2026-05-31', download: '1' })
      .set('Cookie', cookie)
      .buffer(true)
      .parse(pdfResponseParser)
      .expect(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.headers['content-disposition']).toContain('attachment');
    expect(pdfRes.headers['cache-control']).toBe('private, no-store');
    expect(pdfRes.headers['x-content-type-options']).toBe('nosniff');
    expect(Buffer.isBuffer(pdfRes.body)).toBe(true);
    expect((pdfRes.body as Buffer).subarray(0, 5).toString('utf8')).toBe('%PDF-');

    const waRes = await request(app)
      .get('/api/shop/whatsapp-share/prepare')
      .query({
        type: 'ACCOUNT_STATEMENT',
        customerId: fx.custMainId,
        fromDate: '2026-05-01',
        toDate: '2026-05-31',
      })
      .set('Cookie', cookie)
      .expect(200);
    expect(waRes.body.data.share.shareType).toBe('ACCOUNT_STATEMENT');
    expect(waRes.body.data.share.document.pdfPath).toBe(
      `/api/shop/customers/${fx.custMainId}/statement/pdf?fromDate=2026-05-01&toDate=2026-05-31`
    );

    // Strictly read-only verification
    expect(JSON.stringify(stores.shopCounters)).toBe(snapshotBefore.counters);
    expect(stores.customerLedgerEntries.length).toBe(snapshotBefore.ledgerCount);
    expect(stores.customerAccountBalances.length).toBe(snapshotBefore.balanceCount);
    expect(stores.invoices.length).toBe(snapshotBefore.invoiceCount);
    expect(stores.customerPayments.length).toBe(snapshotBefore.paymentCount);
    expect(stores.customerRefunds.length).toBe(snapshotBefore.refundCount);
  });

  it('generates valid multi-page A4 statement PDFs with branding & headers', async () => {
    const fx = await seedStatementFixture();
    const generated = await generateCustomerAccountStatementPdfBuffer({
      shopId: fx.shopAId,
      customerId: fx.custManyId,
      fromDate: '2026-01-01',
      toDate: '2026-01-31',
    });

    expect(generated.buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    expect(generated.pageCount).toBeGreaterThanOrEqual(2);
    expect(generated.filename).toBe(
      'DailyDoodh-Statement-CUST-204-2026-01-01-to-2026-01-31.pdf'
    );
    expect(generated.statement.summary.transactionsCount).toBe(40);
    expect(generated.statement.summary.closingBalanceAtEndDatePaise).toBe(400000);
  });

  it('rejects tampered or unreconciled ledger/balance cache state with 409 STATEMENT_RECONCILIATION_ERROR', async () => {
    const fx = await seedStatementFixture();
    const cookie = await loginAs(fx.ownerAEmail, 'OwnerPass@123');

    // Corrupt cached CustomerAccountBalance for custMainId
    const bal = stores.customerAccountBalances.find(
      (b) => String(b.customerId) === fx.custMainId
    );
    bal!.netBalancePaise = 999999;

    const errRes1 = await request(app)
      .get(`/api/shop/customers/${fx.custMainId}/statement`)
      .query({ fromDate: '2026-05-01', toDate: '2026-05-31' })
      .set('Cookie', cookie)
      .expect(409);
    expect(errRes1.body.error.code).toBe('STATEMENT_RECONCILIATION_ERROR');

    // Restore cache, then remove an invoice ledger entry -> must still fail 409
    bal!.netBalancePaise = 40000;
    const idx = stores.customerLedgerEntries.findIndex(
      (le) => String(le.sourceId) === fx.inv1Id && le.entryType === 'INVOICE_POSTED'
    );
    stores.customerLedgerEntries.splice(idx, 1);

    const errRes2 = await request(app)
      .get(`/api/shop/customers/${fx.custMainId}/statement/pdf`)
      .query({ fromDate: '2026-05-01', toDate: '2026-05-31' })
      .set('Cookie', cookie)
      .expect(409);
    expect(errRes2.body.error.code).toBe('STATEMENT_RECONCILIATION_ERROR');
  });

  it('rejects >12-month requests, enforces cross-shop tenant isolation (404), and blocks delivery employees (403)', async () => {
    const fx = await seedStatementFixture();
    const ownerCookie = await loginAs(fx.ownerAEmail, 'OwnerPass@123');
    const empCookie = await loginAs(fx.empAEmail, 'OwnerPass@123');

    const tooLargeRes = await request(app)
      .get(`/api/shop/customers/${fx.custMainId}/statement`)
      .query({ fromDate: '2025-01-01', toDate: '2026-01-01' })
      .set('Cookie', ownerCookie)
      .expect(400);
    expect(tooLargeRes.body.error.code).toBe('STATEMENT_RANGE_TOO_LARGE');

    // Cross-shop isolation
    await request(app)
      .get(`/api/shop/customers/${fx.custShopBId}/statement`)
      .query({ fromDate: '2026-05-01', toDate: '2026-05-31' })
      .set('Cookie', ownerCookie)
      .expect(404);

    await request(app)
      .get(`/api/shop/customers/${fx.custShopBId}/statement/pdf`)
      .query({ fromDate: '2026-05-01', toDate: '2026-05-31' })
      .set('Cookie', ownerCookie)
      .expect(404);

    // Delivery employee RBAC block
    await request(app)
      .get(`/api/shop/customers/${fx.custMainId}/statement`)
      .set('Cookie', empCookie)
      .expect(403);

    await request(app)
      .get(`/api/shop/customers/${fx.custMainId}/statement/pdf`)
      .set('Cookie', empCookie)
      .expect(403);
  });

  it('supports updating accountStatement WhatsApp template with {{statementPeriod}} and prepares accurate ACCOUNT_STATEMENT share payloads', async () => {
    const fx = await seedStatementFixture();
    const cookie = await loginAs(fx.ownerAEmail, 'OwnerPass@123');

    await request(app)
      .patch('/api/shop/document-settings')
      .set('Cookie', cookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        whatsappTemplates: {
          accountStatement:
            'Hi {{customerName}}, statement for {{statementPeriod}} from {{shopName}}: Balance {{currentOutstandingBalance}}.',
        },
      })
      .expect(200);

    // Customer with current net balance DUE (+40000) includes UPI payment instructions automatically
    const waRes = await request(app)
      .get('/api/shop/whatsapp-share/prepare')
      .query({
        type: 'ACCOUNT_STATEMENT',
        customerId: fx.custMainId,
        fromDate: '2026-05-01',
        toDate: '2026-05-31',
      })
      .set('Cookie', cookie)
      .expect(200);

    const share = waRes.body.data.share;
    expect(share.phone.valid).toBe(true);
    expect(share.phone.internationalNumber).toBe('919822233344');
    expect(share.whatsappUrl).toMatch(/^https:\/\/wa\.me\/919822233344\?text=/);
    expect(share.renderedMessage).toContain('Priya Menon');
    expect(share.renderedMessage).toContain('Nandini Heritage A2 Dairy');
    expect(share.renderedMessage).toContain('01 May 2026 – 31 May 2026');
    expect(share.renderedMessage).toContain('nandinidairy@okaxis');
    expect(share.amountsSummary.statementOpeningBalancePaise).toBe(50000);
    expect(share.amountsSummary.statementClosingBalancePaise).toBe(-5000);
    expect(share.amountsSummary.statementBilledPaise).toBe(120000);
    expect(share.amountsSummary.statementPaymentsPaise).toBe(200000);
    expect(share.amountsSummary.statementRefundsPaise).toBe(15000);
    expect(share.document.pdfSuggestedFilename).toBe(
      'DailyDoodh-Statement-CUST-201-2026-05-01-to-2026-05-31.pdf'
    );
  });
});
