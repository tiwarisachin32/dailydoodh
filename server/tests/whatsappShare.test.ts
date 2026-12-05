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
  buildWhatsAppDeepLink,
  normalizeWhatsAppPhoneNumber,
  validateWhatsAppTemplate,
} from '../src/services/whatsappShareService.ts';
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

async function seedTenantFixture(options?: { expiredReadOnly?: boolean }) {
  await ensureDefaultPlansAndSettings();
  const plan = stores.plans[0];
  const passwordHash = await hashPassword('OwnerPass@123');
  const now = new Date();
  const futureDate = new Date(Date.now() + 30 * 86400_000);
  const expiredDate = new Date(Date.now() - 15 * 86400_000);

  // Shop A (primary)
  const shopAId = new mongoose.Types.ObjectId();
  stores.shops.push({
    _id: shopAId,
    shopCode: 'SHP-WA01',
    shopName: 'Kaveri Fresh Dairy',
    ownerName: 'Ramesh Rao',
    mobile: '9876543210',
    whatsappNumber: '9876543210',
    email: 'owner@kaveridairy.in',
    address: '14 Temple Street',
    city: 'Mysuru',
    state: 'Karnataka',
    postalCode: '570001',
    upiId: 'kaveridairy@okicici',
    upiDisplayName: 'Kaveri Fresh Dairy',
    showPaymentInstructionsOnInvoice: true,
    documentBranding: {
      displayName: 'Kaveri A2 Milk',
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
    name: 'Ramesh Rao',
    email: 'owner@kaveridairy.in',
    mobile: '9876543210',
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
    name: 'Suresh Rider',
    email: 'rider@kaveridairy.in',
    mobile: '9876500001',
    passwordHash,
    mustChangePassword: false,
    status: 'ACTIVE',
    tokenVersion: 0,
    createdAt: now,
    updatedAt: now,
  });

  // Customer 1: Partially paid monthly invoice (₹1,000 invoice, ₹400 paid -> ₹600 outstanding)
  const custPartialId = new mongoose.Types.ObjectId();
  stores.customers.push({
    _id: custPartialId,
    shopId: shopAId,
    customerCode: 'CUST-101',
    fullName: 'Anita Sharma',
    mobile: '9811122233',
    whatsappNumber: null,
    addressLine1: '10 MG Road',
    city: 'Mysuru',
    state: 'Karnataka',
    postalCode: '570001',
    status: 'ACTIVE',
    openingBalanceType: 'NONE',
    openingBalancePaise: 0,
    openingBalanceConsumed: false,
    createdAt: now,
    updatedAt: now,
  });

  const bpId = new mongoose.Types.ObjectId();
  const invPartialId = new mongoose.Types.ObjectId();
  stores.invoices.push({
    _id: invPartialId,
    shopId: shopAId,
    customerId: custPartialId,
    billingPeriodId: bpId,
    billingMonth: '2026-03',
    invoiceNumber: 'INV-202603-0001',
    invoiceType: 'REGULAR_MONTHLY',
    invoiceStatus: 'POSTED',
    issueDate: '2026-04-01',
    dueDate: '2026-04-08',
    periodStartDate: '2026-03-01',
    periodEndDateExclusive: '2026-04-01',
    customerSnapshot: {
      customerCode: 'CUST-101',
      fullName: 'Anita Sharma',
      mobile: '9811122233',
      addressLine1: '10 MG Road',
      city: 'Mysuru',
      state: 'Karnataka',
    },
    shopSnapshot: { shopName: 'Kaveri Fresh Dairy' },
    currency: 'INR',
    deliverySubtotalPaise: 100000,
    additionalChargePaise: 0,
    discountPaise: 0,
    invoiceTotalPaise: 100000, // ₹1,000
    previousOutstandingSnapshotPaise: 0,
    availableAdvanceSnapshotPaise: 0,
    advanceAppliedPaiseAtIssue: 0,
    deliveredCalendarDaysCount: 30,
    deliveredVisitsCount: 30,
    sourceDeliveryItemCount: 30,
    version: 1,
    createdBy: ownerAId,
    postedAt: now,
    createdAt: now,
    updatedAt: now,
  });

  const payPartialId = new mongoose.Types.ObjectId();
  stores.customerPayments.push({
    _id: payPartialId,
    shopId: shopAId,
    customerId: custPartialId,
    paymentNumber: 'RCPT-0001',
    amountPaise: 40000, // ₹400
    currency: 'INR',
    paymentDate: '2026-04-03',
    paymentMethod: 'UPI',
    referenceNumber: 'UTR9988776655',
    paymentStatus: 'POSTED',
    recordedByUserId: ownerAId,
    version: 1,
    createdAt: now,
    updatedAt: now,
  });

  stores.paymentAllocations.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId: custPartialId,
    creditSourceType: 'PAYMENT',
    creditSourceId: payPartialId,
    targetType: 'INVOICE',
    targetId: invPartialId,
    allocatedAmountPaise: 40000,
    allocationStatus: 'ACTIVE',
    createdAt: now,
    updatedAt: now,
  });

  stores.customerLedgerEntries.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custPartialId,
      entryNumber: 'LED-1001',
      entryType: 'INVOICE_POSTED',
      direction: 'DEBIT',
      amountPaise: 100000,
      sourceType: 'INVOICE',
      sourceId: invPartialId,
      businessDate: '2026-04-01',
      postedAt: now,
      createdAt: now,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custPartialId,
      entryNumber: 'LED-1002',
      entryType: 'PAYMENT_RECEIVED',
      direction: 'CREDIT',
      amountPaise: 40000,
      sourceType: 'PAYMENT',
      sourceId: payPartialId,
      businessDate: '2026-04-03',
      postedAt: new Date(now.getTime() + 1000),
      createdAt: now,
    }
  );

  // Voided Invoice & Reversed Payment for Customer 1
  const invVoidedId = new mongoose.Types.ObjectId();
  stores.invoices.push({
    _id: invVoidedId,
    shopId: shopAId,
    customerId: custPartialId,
    billingPeriodId: bpId,
    billingMonth: '2026-02',
    invoiceNumber: 'INV-202602-0001',
    invoiceType: 'REGULAR_MONTHLY',
    invoiceStatus: 'VOIDED',
    issueDate: '2026-03-01',
    dueDate: '2026-03-08',
    periodStartDate: '2026-02-01',
    periodEndDateExclusive: '2026-03-01',
    customerSnapshot: {
      customerCode: 'CUST-101',
      fullName: 'Anita Sharma',
      mobile: '9811122233',
      addressLine1: '10 MG Road',
      city: 'Mysuru',
      state: 'Karnataka',
    },
    shopSnapshot: { shopName: 'Kaveri Fresh Dairy' },
    currency: 'INR',
    deliverySubtotalPaise: 50000,
    additionalChargePaise: 0,
    discountPaise: 0,
    invoiceTotalPaise: 50000,
    previousOutstandingSnapshotPaise: 0,
    availableAdvanceSnapshotPaise: 0,
    advanceAppliedPaiseAtIssue: 0,
    deliveredCalendarDaysCount: 15,
    deliveredVisitsCount: 15,
    sourceDeliveryItemCount: 15,
    version: 2,
    createdBy: ownerAId,
    createdAt: now,
    updatedAt: now,
  });

  const payReversedId = new mongoose.Types.ObjectId();
  stores.customerPayments.push({
    _id: payReversedId,
    shopId: shopAId,
    customerId: custPartialId,
    paymentNumber: 'RCPT-0002',
    amountPaise: 20000,
    currency: 'INR',
    paymentDate: '2026-04-04',
    paymentMethod: 'CASH',
    paymentStatus: 'REVERSED',
    recordedByUserId: ownerAId,
    version: 2,
    createdAt: now,
    updatedAt: now,
  });

  // Customer 2: Settled account (₹500 invoice fully paid)
  const custSettledId = new mongoose.Types.ObjectId();
  stores.customers.push({
    _id: custSettledId,
    shopId: shopAId,
    customerCode: 'CUST-102',
    fullName: 'Vikram Patel',
    mobile: '9822233344',
    whatsappNumber: '+91 98222-33344',
    addressLine1: '22 Park View',
    city: 'Mysuru',
    state: 'Karnataka',
    status: 'ACTIVE',
    openingBalanceType: 'NONE',
    openingBalancePaise: 0,
    openingBalanceConsumed: false,
    createdAt: now,
    updatedAt: now,
  });

  const invSettledId = new mongoose.Types.ObjectId();
  stores.invoices.push({
    _id: invSettledId,
    shopId: shopAId,
    customerId: custSettledId,
    billingPeriodId: bpId,
    billingMonth: '2026-03',
    invoiceNumber: 'INV-202603-0002',
    invoiceType: 'REGULAR_MONTHLY',
    invoiceStatus: 'POSTED',
    issueDate: '2026-04-01',
    dueDate: '2026-04-08',
    periodStartDate: '2026-03-01',
    periodEndDateExclusive: '2026-04-01',
    customerSnapshot: {
      customerCode: 'CUST-102',
      fullName: 'Vikram Patel',
      mobile: '9822233344',
      addressLine1: '22 Park View',
      city: 'Mysuru',
      state: 'Karnataka',
    },
    shopSnapshot: { shopName: 'Kaveri Fresh Dairy' },
    currency: 'INR',
    deliverySubtotalPaise: 50000,
    additionalChargePaise: 0,
    discountPaise: 0,
    invoiceTotalPaise: 50000,
    previousOutstandingSnapshotPaise: 0,
    availableAdvanceSnapshotPaise: 0,
    advanceAppliedPaiseAtIssue: 0,
    deliveredCalendarDaysCount: 20,
    deliveredVisitsCount: 20,
    sourceDeliveryItemCount: 20,
    version: 1,
    createdBy: ownerAId,
    createdAt: now,
    updatedAt: now,
  });

  const paySettledId = new mongoose.Types.ObjectId();
  stores.customerPayments.push({
    _id: paySettledId,
    shopId: shopAId,
    customerId: custSettledId,
    paymentNumber: 'RCPT-0003',
    amountPaise: 50000,
    currency: 'INR',
    paymentDate: '2026-04-05',
    paymentMethod: 'CASH',
    paymentStatus: 'POSTED',
    recordedByUserId: ownerAId,
    version: 1,
    createdAt: now,
    updatedAt: now,
  });

  stores.paymentAllocations.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopAId,
    customerId: custSettledId,
    creditSourceType: 'PAYMENT',
    creditSourceId: paySettledId,
    targetType: 'INVOICE',
    targetId: invSettledId,
    allocatedAmountPaise: 50000,
    allocationStatus: 'ACTIVE',
    createdAt: now,
    updatedAt: now,
  });

  stores.customerLedgerEntries.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custSettledId,
      entryNumber: 'LED-2001',
      entryType: 'INVOICE_POSTED',
      direction: 'DEBIT',
      amountPaise: 50000,
      sourceType: 'INVOICE',
      sourceId: invSettledId,
      businessDate: '2026-04-01',
      postedAt: now,
      createdAt: now,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custSettledId,
      entryNumber: 'LED-2002',
      entryType: 'PAYMENT_RECEIVED',
      direction: 'CREDIT',
      amountPaise: 50000,
      sourceType: 'PAYMENT',
      sourceId: paySettledId,
      businessDate: '2026-04-05',
      postedAt: new Date(now.getTime() + 1000),
      createdAt: now,
    }
  );

  // Customer 3: Advance-only account (₹1,500 paid advance, ₹300 refunded -> ₹1,200 advance remaining) + international WhatsApp
  const custAdvanceId = new mongoose.Types.ObjectId();
  stores.customers.push({
    _id: custAdvanceId,
    shopId: shopAId,
    customerCode: 'CUST-103',
    fullName: 'Meera Nair',
    mobile: '9833344455',
    whatsappNumber: '+971 50 123 4567',
    addressLine1: '55 Lake Road',
    city: 'Mysuru',
    state: 'Karnataka',
    status: 'ACTIVE',
    openingBalanceType: 'NONE',
    openingBalancePaise: 0,
    openingBalanceConsumed: false,
    createdAt: now,
    updatedAt: now,
  });

  const payAdvanceId = new mongoose.Types.ObjectId();
  stores.customerPayments.push({
    _id: payAdvanceId,
    shopId: shopAId,
    customerId: custAdvanceId,
    paymentNumber: 'RCPT-0004',
    amountPaise: 150000, // ₹1,500
    currency: 'INR',
    paymentDate: '2026-04-02',
    paymentMethod: 'BANK_TRANSFER',
    referenceNumber: 'NEFT12345678',
    paymentStatus: 'POSTED',
    recordedByUserId: ownerAId,
    version: 1,
    createdAt: now,
    updatedAt: now,
  });

  const refundId = new mongoose.Types.ObjectId();
  stores.customerRefunds.push({
    _id: refundId,
    shopId: shopAId,
    customerId: custAdvanceId,
    refundNumber: 'REF-0001',
    amountPaise: 30000, // ₹300
    currency: 'INR',
    refundDate: '2026-04-06',
    refundMethod: 'UPI',
    referenceNumber: 'UPIREF9988',
    reason: 'Requested partial advance return',
    sourceCreditType: 'PAYMENT',
    sourceCreditId: payAdvanceId,
    sourceAllocations: [
      {
        sourceCreditType: 'PAYMENT',
        sourceCreditId: payAdvanceId,
        amountPaise: 30000,
      },
    ],
    refundStatus: 'POSTED',
    createdBy: ownerAId,
    createdAt: now,
    updatedAt: now,
  });

  stores.customerLedgerEntries.push(
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custAdvanceId,
      entryNumber: 'LED-3001',
      entryType: 'PAYMENT_RECEIVED',
      direction: 'CREDIT',
      amountPaise: 150000,
      sourceType: 'PAYMENT',
      sourceId: payAdvanceId,
      businessDate: '2026-04-02',
      postedAt: now,
      createdAt: now,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      shopId: shopAId,
      customerId: custAdvanceId,
      entryNumber: 'LED-3002',
      entryType: 'CUSTOMER_REFUND',
      direction: 'DEBIT',
      amountPaise: 30000,
      sourceType: 'REFUND',
      sourceId: refundId,
      businessDate: '2026-04-06',
      postedAt: new Date(now.getTime() + 1000),
      createdAt: now,
    }
  );

  // Shop B (cross-tenant isolation)
  const shopBId = new mongoose.Types.ObjectId();
  stores.shops.push({
    _id: shopBId,
    shopCode: 'SHP-WA02',
    shopName: 'Ganga Dairy',
    ownerName: 'Sita Verma',
    mobile: '9899900011',
    email: 'owner@gangadairy.in',
    address: '90 River Lane',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560001',
    status: 'ACTIVE',
    createdAt: now,
    updatedAt: now,
  });

  stores.subscriptions.push({
    _id: new mongoose.Types.ObjectId(),
    shopId: shopBId,
    planId: plan._id,
    status: 'ACTIVE',
    trialStartedAt: new Date(Date.now() - 5 * 86400_000),
    trialEndsAt: futureDate,
    currentPeriodStart: new Date(Date.now() - 5 * 86400_000),
    currentPeriodEnd: futureDate,
    gracePeriodEndsAt: futureDate,
    nextRenewalAt: futureDate,
    customerLimitSnapshot: 200,
    employeeLimitSnapshot: 10,
    monthlyPriceSnapshotPaise: 49900,
    createdAt: now,
    updatedAt: now,
  });

  stores.users.push({
    _id: new mongoose.Types.ObjectId(),
    role: 'SHOP_OWNER',
    shopId: shopBId,
    name: 'Sita Verma',
    email: 'owner@gangadairy.in',
    mobile: '9899900011',
    passwordHash,
    mustChangePassword: false,
    status: 'ACTIVE',
    tokenVersion: 0,
    createdAt: now,
    updatedAt: now,
  });

  return {
    shopAId,
    custPartialId,
    invPartialId,
    payPartialId,
    invVoidedId,
    payReversedId,
    custSettledId,
    invSettledId,
    custAdvanceId,
    refundId,
  };
}

describe('Phase 7.6: WhatsApp Sharing & Payment Reminders', () => {
  beforeEach(() => {
    clearStores();
    resetManagedBootstrapStatusForTesting();
    setRuntimeStartupPhase('READY');
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_whatsapp_share_suite_01';
    process.env.ENABLE_ADMIN_BOOTSTRAP = 'false';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes Indian & international phone numbers and rejects invalid numbers', () => {
    expect(normalizeWhatsAppPhoneNumber('9876543210')).toMatchObject({
      valid: true,
      internationalNumber: '919876543210',
      countryKind: 'INDIA',
    });
    expect(normalizeWhatsAppPhoneNumber('+91 98765-43210')).toMatchObject({
      valid: true,
      internationalNumber: '919876543210',
      countryKind: 'INDIA',
    });
    expect(normalizeWhatsAppPhoneNumber('09876543210')).toMatchObject({
      valid: true,
      internationalNumber: '919876543210',
      countryKind: 'INDIA',
    });
    expect(normalizeWhatsAppPhoneNumber('919876543210')).toMatchObject({
      valid: true,
      internationalNumber: '919876543210',
      countryKind: 'INDIA',
    });
    expect(normalizeWhatsAppPhoneNumber('+1 (415) 555-2671')).toMatchObject({
      valid: true,
      internationalNumber: '14155552671',
      countryKind: 'INTERNATIONAL',
    });
    expect(normalizeWhatsAppPhoneNumber('+971 50 123 4567')).toMatchObject({
      valid: true,
      internationalNumber: '971501234567',
      countryKind: 'INTERNATIONAL',
    });

    expect(normalizeWhatsAppPhoneNumber('1234567890').valid).toBe(false);
    expect(normalizeWhatsAppPhoneNumber('+911234567890').valid).toBe(false);
    expect(normalizeWhatsAppPhoneNumber('98765').valid).toBe(false);
    expect(normalizeWhatsAppPhoneNumber('+0123456789').valid).toBe(false);
    expect(normalizeWhatsAppPhoneNumber('9876543210<script>').valid).toBe(false);
    expect(normalizeWhatsAppPhoneNumber('').valid).toBe(false);
  });

  it('builds properly encoded wa.me deep links and rejects invalid templates', () => {
    const link = buildWhatsAppDeepLink(
      '919876543210',
      'Hello Anita,\nBill: ₹1,000 & Due: ₹600 #1'
    );
    expect(link).toBe(
      `https://wa.me/919876543210?text=${encodeURIComponent(
        'Hello Anita,\nBill: ₹1,000 & Due: ₹600 #1'
      )}`
    );
    expect(buildWhatsAppDeepLink('invalid', 'Hello')).toBeNull();
    expect(buildWhatsAppDeepLink('919876543210', '   ')).toBeNull();

    expect(
      validateWhatsAppTemplate('Hello {{customerName}}, pay {{currentOutstandingBalance}}').valid
    ).toBe(true);
    expect(validateWhatsAppTemplate('Hello {{unknownTag}}').valid).toBe(false);
    expect(validateWhatsAppTemplate('Hello {{customerName').valid).toBe(false);
    expect(validateWhatsAppTemplate('Hi <script>alert(1)</script>').valid).toBe(
      false
    );
  });

  it('resolves backward-compatible read-time WhatsApp defaults without DB writes and validates custom templates on save', async () => {
    const fixture = await seedTenantFixture();
    const ownerCookie = await loginAs('owner@kaveridairy.in', 'OwnerPass@123');

    const beforeShop = JSON.stringify(stores.shops);

    // Read-only GET returns default templates safely without DB mutations
    const getRes = await request(app)
      .get('/api/shop/document-settings')
      .set('Cookie', ownerCookie)
      .expect(200);

    expect(JSON.stringify(stores.shops)).toBe(beforeShop);
    expect(
      getRes.body.data.documentSettings.whatsappSharing.includeUpiPaymentInstructions
    ).toBe(true);
    expect(
      getRes.body.data.documentSettings.whatsappSharing.supportedPlaceholders
    ).toContain('{{currentOutstandingBalance}}');

    // Reject unknown placeholder
    await request(app)
      .patch('/api/shop/document-settings')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        whatsappTemplates: {
          outstandingReminder: 'Pay {{unknownPlaceholder}} now',
        },
      })
      .expect(400);

    // Reject XSS HTML in template
    await request(app)
      .patch('/api/shop/document-settings')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        whatsappTemplates: {
          monthlyInvoice: 'Bill <script>alert(1)</script> {{customerName}}',
        },
      })
      .expect(400);

    // Save valid customized templates
    const patchRes = await request(app)
      .patch('/api/shop/document-settings')
      .set('Cookie', ownerCookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({
        whatsappIncludeUpiInstructions: true,
        whatsappTemplates: {
          monthlyInvoice:
            'Namaste {{customerName}} from {{shopName}}! Bill {{invoiceNumber}} ({{billingMonth}}): {{invoiceAmount}}. Net Due: {{currentOutstandingBalance}}. UPI: {{upiId}}.',
          outstandingReminder:
            'Dear {{customerName}}, balance due to {{shopName}} is {{currentOutstandingBalance}} (Bill {{invoiceNumber}}, due {{dueDate}}).',
        },
      })
      .expect(200);

    expect(
      patchRes.body.data.documentSettings.whatsappSharing.templates.monthlyInvoice
    ).toContain('Namaste {{customerName}}');

    // Prepare with custom template
    const prepRes = await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=MONTHLY_INVOICE&invoiceId=${fixture.invPartialId}`
      )
      .set('Cookie', ownerCookie)
      .expect(200);

    const share = prepRes.body.data.share;
    expect(share.renderedMessage).toContain('Namaste Anita Sharma from Kaveri A2 Milk!');
    expect(share.renderedMessage).toContain('Bill INV-202603-0001 (Mar 2026): ₹1,000');
    expect(share.renderedMessage).toContain('Net Due: ₹600');
    expect(share.renderedMessage).toContain('UPI: kaveridairy@okicici.');
    // Must NOT duplicate UPI line when {{upiId}} was explicitly included in template
    expect(share.renderedMessage).not.toContain('Pay via UPI:');

    // Audit log must NOT store customer phone numbers or rendered messages
    const latestAudit = stores.auditLogs[stores.auditLogs.length - 1];
    expect(latestAudit.action).toBe('SHOP_DOCUMENT_SETTINGS_UPDATED');
    expect(latestAudit.safeMetadata).toEqual({
      updatedFields: ['whatsappIncludeUpiInstructions', 'whatsappTemplates'],
    });
  });

  it('distinguishes original invoice amount vs current balance, prepares all 5 types accurately, and leaves all financial records untouched', async () => {
    const fixture = await seedTenantFixture();
    const ownerCookie = await loginAs('owner@kaveridairy.in', 'OwnerPass@123');

    const snapshotBefore = JSON.stringify({
      invoices: stores.invoices,
      customerPayments: stores.customerPayments,
      customerRefunds: stores.customerRefunds,
      customerLedgerEntries: stores.customerLedgerEntries,
      customerAccountBalances: stores.customerAccountBalances,
      paymentAllocations: stores.paymentAllocations,
      shopCounters: stores.shopCounters,
    });

    // 1. Partially paid MONTHLY_INVOICE
    const invPrep = await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=MONTHLY_INVOICE&invoiceId=${fixture.invPartialId}`
      )
      .set('Cookie', ownerCookie)
      .expect(200);

    expect(invPrep.body.data.share.phone.internationalNumber).toBe('919811122233');
    expect(invPrep.body.data.share.amountsSummary).toMatchObject({
      originalInvoiceAmountPaise: 100000,
      invoiceRemainingAmountPaise: 60000,
      currentOutstandingBalancePaise: 60000,
      customerNetBalancePaise: 60000,
      hasDifferentInvoiceAndCurrentBalance: true,
    });
    expect(invPrep.body.data.share.renderedMessage).toContain('Bill Amount: ₹1,000');
    expect(invPrep.body.data.share.renderedMessage).toContain(
      'Current Outstanding Balance: ₹600'
    );
    expect(invPrep.body.data.share.renderedMessage).toContain(
      'Pay via UPI: kaveridairy@okicici (Kaveri Fresh Dairy)'
    );
    expect(invPrep.body.data.share.document.pdfPath).toBe(
      `/api/shop/invoices/${fixture.invPartialId}/pdf`
    );
    expect(invPrep.body.data.share.whatsappUrl).toContain(
      'https://wa.me/919811122233?text='
    );

    // 2. Settled MONTHLY_INVOICE allowed, and omits UPI payment prompt
    const settledInvPrep = await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=MONTHLY_INVOICE&invoiceId=${fixture.invSettledId}`
      )
      .set('Cookie', ownerCookie)
      .expect(200);
    expect(settledInvPrep.body.data.share.renderedMessage).toContain(
      'Bill Status: Paid in full. Thank you!'
    );
    expect(settledInvPrep.body.data.share.renderedMessage).not.toContain('Pay via UPI:');

    // 3. PAYMENT_RECEIPT
    const payPrep = await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=PAYMENT_RECEIPT&paymentId=${fixture.payPartialId}`
      )
      .set('Cookie', ownerCookie)
      .expect(200);
    expect(payPrep.body.data.share.amountsSummary.paymentAmountPaise).toBe(40000);
    expect(payPrep.body.data.share.renderedMessage).toContain('payment of ₹400');
    expect(payPrep.body.data.share.renderedMessage).toContain('RCPT-0001');
    expect(payPrep.body.data.share.renderedMessage).toContain('Current Outstanding Balance: ₹600');
    expect(payPrep.body.data.share.document.pdfPath).toBe(
      `/api/shop/payments/${fixture.payPartialId}/pdf`
    );

    // 4. REFUND_RECEIPT + international phone normalization
    const refPrep = await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=REFUND_RECEIPT&refundId=${fixture.refundId}`
      )
      .set('Cookie', ownerCookie)
      .expect(200);
    expect(refPrep.body.data.share.phone.internationalNumber).toBe('971501234567');
    expect(refPrep.body.data.share.amountsSummary.refundAmountPaise).toBe(30000);
    expect(refPrep.body.data.share.amountsSummary.unappliedAdvancePaise).toBe(120000);
    expect(refPrep.body.data.share.renderedMessage).toContain('refund of ₹300');
    expect(refPrep.body.data.share.renderedMessage).toContain(
      'Remaining Advance Balance: ₹1,200'
    );
    expect(refPrep.body.data.share.document.pdfPath).toBe(
      `/api/shop/customer-refunds/${fixture.refundId}/pdf`
    );

    // 5. OUTSTANDING_REMINDER for customer with dues
    const remPrep = await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=OUTSTANDING_REMINDER&customerId=${fixture.custPartialId}`
      )
      .set('Cookie', ownerCookie)
      .expect(200);
    expect(remPrep.body.data.share.renderedMessage).toContain(
      'Current Outstanding Balance: ₹600'
    );
    expect(remPrep.body.data.share.renderedMessage).toContain('Pay via UPI: kaveridairy@okicici');

    // 6. ADVANCE_BALANCE for advance-only customer
    const advPrep = await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=ADVANCE_BALANCE&customerId=${fixture.custAdvanceId}`
      )
      .set('Cookie', ownerCookie)
      .expect(200);
    expect(advPrep.body.data.share.renderedMessage).toContain(
      'available advance balance is ₹1,200'
    );
    expect(advPrep.body.data.share.whatsappUrl).toContain(
      'https://wa.me/971501234567?text='
    );

    // Verify ZERO financial mutations occurred
    const snapshotAfter = JSON.stringify({
      invoices: stores.invoices,
      customerPayments: stores.customerPayments,
      customerRefunds: stores.customerRefunds,
      customerLedgerEntries: stores.customerLedgerEntries,
      customerAccountBalances: stores.customerAccountBalances,
      paymentAllocations: stores.paymentAllocations,
      shopCounters: stores.shopCounters,
    });
    expect(snapshotAfter).toBe(snapshotBefore);
  });

  it('blocks payment reminders for settled or advance-only accounts, voided invoices, and reversed payments', async () => {
    const fixture = await seedTenantFixture();
    const ownerCookie = await loginAs('owner@kaveridairy.in', 'OwnerPass@123');

    // Settled customer reminder -> 400 NO_OUTSTANDING_BALANCE
    const settledRem = await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=OUTSTANDING_REMINDER&customerId=${fixture.custSettledId}`
      )
      .set('Cookie', ownerCookie)
      .expect(400);
    expect(settledRem.body.error.code).toBe('NO_OUTSTANDING_BALANCE');

    // Advance-only customer reminder -> 400 ADVANCE_ONLY_ACCOUNT
    const advRem = await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=OUTSTANDING_REMINDER&customerId=${fixture.custAdvanceId}`
      )
      .set('Cookie', ownerCookie)
      .expect(400);
    expect(advRem.body.error.code).toBe('ADVANCE_ONLY_ACCOUNT');

    // Due customer advance balance -> 400 NO_ADVANCE_BALANCE
    const dueAdv = await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=ADVANCE_BALANCE&customerId=${fixture.custPartialId}`
      )
      .set('Cookie', ownerCookie)
      .expect(400);
    expect(dueAdv.body.error.code).toBe('NO_ADVANCE_BALANCE');

    // Voided invoice -> 400 INVOICE_VOIDED
    const voidInv = await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=MONTHLY_INVOICE&invoiceId=${fixture.invVoidedId}`
      )
      .set('Cookie', ownerCookie)
      .expect(400);
    expect(voidInv.body.error.code).toBe('INVOICE_VOIDED');

    // Reversed payment -> 400 PAYMENT_REVERSED
    const revPay = await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=PAYMENT_RECEIPT&paymentId=${fixture.payReversedId}`
      )
      .set('Cookie', ownerCookie)
      .expect(400);
    expect(revPay.body.error.code).toBe('PAYMENT_REVERSED');
  });

  it('enforces tenant isolation, blocks delivery employees, and allows read-only preparation when subscription is expired', async () => {
    const fixture = await seedTenantFixture({ expiredReadOnly: true });
    const ownerACookie = await loginAs('owner@kaveridairy.in', 'OwnerPass@123');
    const ownerBCookie = await loginAs('owner@gangadairy.in', 'OwnerPass@123');
    const riderCookie = await loginAs('rider@kaveridairy.in', 'OwnerPass@123');

    // Delivery employee cannot prepare WhatsApp shares -> 403
    await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=MONTHLY_INVOICE&invoiceId=${fixture.invPartialId}`
      )
      .set('Cookie', riderCookie)
      .expect(403);

    // Shop B cannot access Shop A invoice/customer -> 404
    await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=MONTHLY_INVOICE&invoiceId=${fixture.invPartialId}`
      )
      .set('Cookie', ownerBCookie)
      .expect(404);

    await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=OUTSTANDING_REMINDER&customerId=${fixture.custPartialId}`
      )
      .set('Cookie', ownerBCookie)
      .expect(404);

    // Read-only Shop A owner CAN prepare WhatsApp share -> 200
    await request(app)
      .get(
        `/api/shop/whatsapp-share/prepare?type=OUTSTANDING_REMINDER&customerId=${fixture.custPartialId}`
      )
      .set('Cookie', ownerACookie)
      .expect(200);

    // Read-only Shop A owner CANNOT mutate document settings -> 403
    await request(app)
      .patch('/api/shop/document-settings')
      .set('Cookie', ownerACookie)
      .set('X-Requested-With', 'DailyDoodh')
      .send({ whatsappIncludeUpiInstructions: false })
      .expect(403);
  });
});
