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
  customers: [] as AnyDoc[],
  routes: [] as AnyDoc[],
  employeeProfiles: [] as AnyDoc[],
  invoices: [] as AnyDoc[],
  invoiceLines: [] as AnyDoc[],
  payments: [] as AnyDoc[],
  paymentAllocations: [] as AnyDoc[],
  refunds: [] as AnyDoc[],
  ledgerEntries: [] as AnyDoc[],
  accountBalances: [] as AnyDoc[],
  shopLogos: [] as AnyDoc[],
  shopCounters: [] as AnyDoc[],
};

function matchesCondition(val: unknown, cond: unknown): boolean {
  if (cond === null) return val === null || val === undefined;
  if (
    typeof cond === 'object' &&
    cond !== null &&
    !Array.isArray(cond) &&
    !(cond instanceof mongoose.Types.ObjectId) &&
    !(cond instanceof Date)
  ) {
    const ops = cond as Record<string, unknown>;
    if ('$in' in ops && Array.isArray(ops.$in)) {
      return ops.$in.some((item) => String(item) === String(val));
    }
    if ('$ne' in ops) {
      return String(val) !== String(ops.$ne);
    }
    if ('$exists' in ops) {
      return Boolean(ops.$exists) ? val !== undefined : val === undefined;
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
    if (!matchesCondition(doc[key], cond)) {
      return false;
    }
  }
  return true;
}

function wrapDoc(
  collection: AnyDoc[],
  raw: AnyDoc,
  omitFields: string[] = []
): AnyDoc & {
  toJSON: () => Record<string, unknown>;
  save: () => Promise<AnyDoc>;
} {
  const clone: AnyDoc & {
    toJSON: () => Record<string, unknown>;
    save: () => Promise<AnyDoc>;
  } = {
    ...raw,
    toJSON() {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(this)) {
        if (typeof v === 'function') continue;
        if (omitFields.includes(k)) continue;
        out[k] = v;
      }
      return out;
    },
    async save() {
      const idx = collection.findIndex((d) => String(d._id) === String(raw._id));
      const updated = { ...this, updatedAt: new Date() };
      delete (updated as Record<string, unknown>).toJSON;
      delete (updated as Record<string, unknown>).save;
      if (idx >= 0) collection[idx] = updated;
      Object.assign(raw, updated);
      return clone;
    },
  };
  return clone;
}

function makeQuery(
  collection: AnyDoc[],
  docs: AnyDoc[],
  omitFields: string[] = [],
  single = false
) {
  let result = [...docs];
  let includePassword = false;

  const q = {
    select(sel: string) {
      if (sel.includes('+passwordHash')) includePassword = true;
      return q;
    },
    sort(spec: Record<string, 1 | -1>) {
      const entries = Object.entries(spec);
      result.sort((a, b) => {
        for (const [k, dir] of entries) {
          const av = a[k] instanceof Date ? (a[k] as Date).getTime() : String(a[k] ?? '');
          const bv = b[k] instanceof Date ? (b[k] as Date).getTime() : String(b[k] ?? '');
          if (av < bv) return -1 * dir;
          if (av > bv) return 1 * dir;
        }
        return 0;
      });
      return q;
    },
    skip(n: number) {
      result = result.slice(n);
      return q;
    },
    limit(n: number) {
      result = result.slice(0, n);
      return q;
    },
    populate() {
      return q;
    },
    lean() {
      return q;
    },
    session() {
      return q;
    },
    then(resolve: (val: unknown) => void, reject?: (err: unknown) => void) {
      try {
        const mapped = result.map((d) => {
          const copy: AnyDoc = { ...d };
          if (!includePassword) {
            for (const f of omitFields) delete copy[f];
          }
          return wrapDoc(collection, copy, omitFields);
        });
        resolve(single ? (mapped[0] ?? null) : mapped);
      } catch (err) {
        if (reject) reject(err);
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
    async countDocuments(filter: Record<string, unknown> = {}) {
      return getCollection().filter((d) => matchesFilter(d, filter)).length;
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
          ...defaults,
          ...item,
        };
        col.push(doc);
        return wrapDoc(col, doc, omitFields);
      });
      return Array.isArray(input) ? created : created[0];
    },
    async updateMany() {
      return { modifiedCount: 0 };
    },
    async updateOne() {
      return { modifiedCount: 0 };
    },
    findOneAndUpdate(
      filter: Record<string, unknown> = {},
      update: Record<string, unknown> = {}
    ) {
      const col = getCollection();
      let doc = col.find((d) => matchesFilter(d, filter));
      if (!doc) {
        const now = new Date();
        doc = {
          _id: new mongoose.Types.ObjectId(),
          createdAt: now,
          updatedAt: now,
          ...defaults,
          ...filter,
        };
        col.push(doc);
      }
      const inc = update.$inc as Record<string, number> | undefined;
      if (inc) {
        for (const [k, v] of Object.entries(inc)) {
          doc[k] = Number(doc[k] ?? 0) + v;
        }
      }
      const set = update.$set as Record<string, unknown> | undefined;
      if (set) {
        Object.assign(doc, set);
      }
      return makeQuery(col, [doc], omitFields, true);
    },
    async aggregate() {
      return [];
    },
  };
}

vi.mock('../src/config/database.ts', () => ({
  isDatabaseConnected: () => true,
  pingDatabase: async () => true,
  supportsMongoTransactions: async () => false,
  getConnectedDatabaseName: () => 'dailydoodh_test',
  getDatabaseStatus: () => ({
    state: 'connected',
    configured: true,
    dbName: 'dailydoodh_test',
    lastError: null,
  }),
  connectDatabase: async () => true,
  disconnectDatabase: async () => {},
  runInOptionalTransaction: async (fn: (session: null) => Promise<unknown>) => fn(null),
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
vi.mock('../src/models/Customer.ts', () => ({
  CustomerModel: buildModelMock(() => stores.customers, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/DeliveryRoute.ts', () => ({
  DeliveryRouteModel: buildModelMock(() => stores.routes, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/EmployeeProfile.ts', () => ({
  EmployeeProfileModel: buildModelMock(() => stores.employeeProfiles, { status: 'ACTIVE' }),
}));
vi.mock('../src/models/Invoice.ts', () => ({
  InvoiceModel: buildModelMock(() => stores.invoices, {}),
}));
vi.mock('../src/models/InvoiceLine.ts', () => ({
  InvoiceLineModel: buildModelMock(() => stores.invoiceLines, {}),
}));
vi.mock('../src/models/InvoiceDeliverySource.ts', () => ({
  InvoiceDeliverySourceModel: buildModelMock(() => [], {}),
}));
vi.mock('../src/models/CustomerPayment.ts', () => ({
  CustomerPaymentModel: buildModelMock(() => stores.payments, {}),
}));
vi.mock('../src/models/PaymentAllocation.ts', () => ({
  PaymentAllocationModel: buildModelMock(() => stores.paymentAllocations, {}),
}));
vi.mock('../src/models/CustomerRefund.ts', () => ({
  CustomerRefundModel: buildModelMock(() => stores.refunds, {}),
}));
vi.mock('../src/models/CustomerLedgerEntry.ts', () => ({
  CustomerLedgerEntryModel: buildModelMock(() => stores.ledgerEntries, {}),
}));
vi.mock('../src/models/CustomerAccountBalance.ts', () => ({
  CustomerAccountBalanceModel: buildModelMock(() => stores.accountBalances, {}),
}));
vi.mock('../src/models/ShopLogoAsset.ts', async () => {
  const actual = await vi.importActual<typeof import('../src/models/ShopLogoAsset.ts')>(
    '../src/models/ShopLogoAsset.ts'
  );
  return {
    ...actual,
    ShopLogoAssetModel: buildModelMock(() => stores.shopLogos, { status: 'ACTIVE' }),
  };
});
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
vi.mock('../src/models/Product.ts', () => ({ ProductModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/ProductPrice.ts', () => ({ ProductPriceModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerSubscription.ts', () => ({ CustomerSubscriptionModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerSubscriptionRevision.ts', () => ({ CustomerSubscriptionRevisionModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerStatusHistory.ts', () => ({ CustomerStatusHistoryModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerAssignmentHistory.ts', () => ({ CustomerAssignmentHistoryModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/OpeningBalanceHistory.ts', () => ({ OpeningBalanceHistoryModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerImportBatch.ts', () => ({ CustomerImportBatchModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/DeliveryStop.ts', () => ({ DeliveryStopModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/DeliveryItem.ts', () => ({ DeliveryItemModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/DeliveryEvent.ts', () => ({ DeliveryEventModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/DeliveryOperationRequest.ts', () => ({ DeliveryOperationRequestModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/CustomerDeliveryException.ts', () => ({ CustomerDeliveryExceptionModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/EmployeeLeave.ts', () => ({ EmployeeLeaveModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/TemporaryDeliveryAssignment.ts', () => ({ TemporaryDeliveryAssignmentModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/ShopHoliday.ts', () => ({ ShopHolidayModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/OperationalExceptionEvent.ts', () => ({ OperationalExceptionEventModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/BillingPeriod.ts', () => ({ BillingPeriodModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/BulkBillingJob.ts', () => ({ BulkBillingJobModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/Expense.ts', () => ({ ExpenseModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/ExpenseCategory.ts', () => ({ ExpenseCategoryModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/FinancialAdjustment.ts', () => ({ FinancialAdjustmentModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/FinancialAuditEvent.ts', () => ({ FinancialAuditEventModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/FinancialOperationRequest.ts', () => ({ FinancialOperationRequestModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/SaaSSubscriptionPayment.ts', () => ({ SaaSSubscriptionPaymentModel: buildModelMock(() => [], {}) }));
vi.mock('../src/models/ShopSubscriptionHistory.ts', () => ({ ShopSubscriptionHistoryModel: buildModelMock(() => [], {}) }));

import type { Request, Response } from 'express';
import { createApiApp } from '../src/app.ts';
import { env } from '../src/config/env.ts';
import { errorHandler, redactSensitiveErrorText } from '../src/middleware/errorHandler.ts';
import { ensureDefaultPlansAndSettings } from '../src/services/initService.ts';
import { signAuthToken } from '../src/utils/jwt.ts';
import { hashPassword } from '../src/utils/password.ts';
import { sanitizeDownloadFilename } from '../src/utils/pdfShared.ts';

const app = createApiApp();

describe('Phase 8.5 Security Acceptance & Hardening Regression Suite', () => {
  let superAdminId: mongoose.Types.ObjectId;
  let shopAId: mongoose.Types.ObjectId;
  let shopBId: mongoose.Types.ObjectId;
  let ownerAId: mongoose.Types.ObjectId;
  let ownerBId: mongoose.Types.ObjectId;
  let employeeAUserId: mongoose.Types.ObjectId;
  let employeeAProfileId: mongoose.Types.ObjectId;
  let assignedCustomerId: mongoose.Types.ObjectId;
  let unassignedCustomerId: mongoose.Types.ObjectId;
  let customerBId: mongoose.Types.ObjectId;
  let invoiceBId: mongoose.Types.ObjectId;
  let paymentBId: mongoose.Types.ObjectId;
  let logoBId: mongoose.Types.ObjectId;

  function cookieFor(userId: mongoose.Types.ObjectId, role: 'SUPER_ADMIN' | 'SHOP_OWNER' | 'DELIVERY_EMPLOYEE', shopId: mongoose.Types.ObjectId | null, tokenVersion = 0): string {
    const token = signAuthToken({
      sub: String(userId),
      role,
      shopId: shopId ? String(shopId) : null,
      tokenVersion,
    });
    return `${env.cookieName}=${token}`;
  }

  beforeEach(async () => {
    Object.values(stores).forEach((arr) => {
      arr.length = 0;
    });

    await ensureDefaultPlansAndSettings();

    const now = new Date();
    const future = new Date(Date.now() + 30 * 86_400_000);
    const planId = stores.plans[0]._id;

    superAdminId = new mongoose.Types.ObjectId();
    shopAId = new mongoose.Types.ObjectId();
    shopBId = new mongoose.Types.ObjectId();
    ownerAId = new mongoose.Types.ObjectId();
    ownerBId = new mongoose.Types.ObjectId();
    employeeAUserId = new mongoose.Types.ObjectId();
    employeeAProfileId = new mongoose.Types.ObjectId();
    assignedCustomerId = new mongoose.Types.ObjectId();
    unassignedCustomerId = new mongoose.Types.ObjectId();
    customerBId = new mongoose.Types.ObjectId();
    invoiceBId = new mongoose.Types.ObjectId();
    paymentBId = new mongoose.Types.ObjectId();
    logoBId = new mongoose.Types.ObjectId();

    const pwHash = await hashPassword('SecurePass123!');

    stores.shops.push(
      {
        _id: shopAId,
        shopCode: 'DD-SHOPA',
        shopName: 'Alpha Dairy',
        ownerName: 'Alpha Owner',
        mobile: '9800000001',
        email: 'alpha@dairy.in',
        status: 'ACTIVE',
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        billingCycle: 'CALENDAR_MONTH',
      },
      {
        _id: shopBId,
        shopCode: 'DD-SHOPB',
        shopName: 'Beta Dairy',
        ownerName: 'Beta Owner',
        mobile: '9800000002',
        email: 'beta@dairy.in',
        status: 'ACTIVE',
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        billingCycle: 'CALENDAR_MONTH',
      }
    );

    stores.subscriptions.push(
      {
        _id: new mongoose.Types.ObjectId(),
        shopId: shopAId,
        planId,
        status: 'ACTIVE',
        billingInterval: 'MONTHLY',
        startDate: now,
        currentPeriodEnd: future,
        gracePeriodEndsAt: future,
      },
      {
        _id: new mongoose.Types.ObjectId(),
        shopId: shopBId,
        planId,
        status: 'ACTIVE',
        billingInterval: 'MONTHLY',
        startDate: now,
        currentPeriodEnd: future,
        gracePeriodEndsAt: future,
      }
    );

    stores.users.push(
      {
        _id: superAdminId,
        name: 'Super Admin',
        email: 'admin@dailydoodh.in',
        mobile: '9999900000',
        passwordHash: pwHash,
        role: 'SUPER_ADMIN',
        shopId: null,
        status: 'ACTIVE',
        mustChangePassword: false,
        tokenVersion: 0,
      },
      {
        _id: ownerAId,
        name: 'Alpha Owner',
        email: 'alpha@dairy.in',
        mobile: '9800000001',
        passwordHash: pwHash,
        role: 'SHOP_OWNER',
        shopId: shopAId,
        status: 'ACTIVE',
        mustChangePassword: false,
        tokenVersion: 0,
      },
      {
        _id: ownerBId,
        name: 'Beta Owner',
        email: 'beta@dairy.in',
        mobile: '9800000002',
        passwordHash: pwHash,
        role: 'SHOP_OWNER',
        shopId: shopBId,
        status: 'ACTIVE',
        mustChangePassword: false,
        tokenVersion: 0,
      },
      {
        _id: employeeAUserId,
        name: 'Raju Rider',
        email: 'raju@dairy.in',
        mobile: '9800000003',
        passwordHash: pwHash,
        role: 'DELIVERY_EMPLOYEE',
        shopId: shopAId,
        status: 'ACTIVE',
        mustChangePassword: false,
        tokenVersion: 0,
      }
    );

    stores.employeeProfiles.push({
      _id: employeeAProfileId,
      shopId: shopAId,
      userId: employeeAUserId,
      employeeCode: 'EMP-001',
      fullName: 'Raju Rider',
      mobile: '9800000003',
      status: 'ACTIVE',
      permissions: {
        canViewAssignedCustomers: true,
        canViewAssignedCustomerBalance: false,
        canCollectPayments: false,
        canDeliverScheduledItems: true,
        canAddExtraDeliveryItems: false,
      },
    });

    stores.customers.push(
      {
        _id: assignedCustomerId,
        shopId: shopAId,
        customerCode: 'CUST-A1',
        fullName: 'Assigned Customer',
        mobile: '9700000001',
        addressLine1: '12 Milk Lane',
        city: 'Pune',
        state: 'MH',
        preferredShift: 'MORNING',
        assignedEmployeeId: employeeAProfileId,
        status: 'ACTIVE',
        openingBalanceType: 'DUE',
        openingBalancePaise: 50_000,
      },
      {
        _id: unassignedCustomerId,
        shopId: shopAId,
        customerCode: 'CUST-A2',
        fullName: 'Unassigned Customer',
        mobile: '9700000002',
        addressLine1: '99 Secret St',
        city: 'Pune',
        state: 'MH',
        preferredShift: 'MORNING',
        assignedEmployeeId: new mongoose.Types.ObjectId(),
        status: 'ACTIVE',
        openingBalanceType: 'DUE',
        openingBalancePaise: 20_000,
      },
      {
        _id: customerBId,
        shopId: shopBId,
        customerCode: 'CUST-B1',
        fullName: 'Shop B Customer',
        mobile: '9700000003',
        addressLine1: '5 Beta Rd',
        city: 'Mumbai',
        state: 'MH',
        preferredShift: 'MORNING',
        status: 'ACTIVE',
      }
    );

    stores.invoices.push({
      _id: invoiceBId,
      shopId: shopBId,
      customerId: customerBId,
      invoiceNumber: 'INV-B-001',
      billingMonth: '2026-02',
      status: 'ISSUED',
      totalAmountPaise: 120_000,
    });

    stores.payments.push({
      _id: paymentBId,
      shopId: shopBId,
      customerId: customerBId,
      receiptNumber: 'RCPT-B-001',
      amountPaise: 50_000,
      status: 'RECORDED',
    });

    stores.shopLogos.push({
      _id: logoBId,
      shopId: shopBId,
      mimeType: 'image/png',
      data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      byteSize: 8,
      width: 64,
      height: 64,
      sha256: 'abc',
      status: 'ACTIVE',
      uploadedBy: ownerBId,
    });
  });

  it('revokes session server-side on POST /api/auth/logout, logs USER_LOGOUT audit, and blocks replay of old JWT cookie', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: '9800000001', password: 'SecurePass123!' });

    expect(loginRes.status).toBe(200);
    const setCookieHeader = loginRes.headers['set-cookie'][0];
    const capturedCookie = setCookieHeader.split(';')[0];

    expect((await request(app).get('/api/auth/me').set('Cookie', [capturedCookie])).status).toBe(200);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('X-Requested-With', 'DailyDoodh')
      .set('Cookie', [capturedCookie]);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.data.loggedOut).toBe(true);
    expect(logoutRes.headers['set-cookie'][0]).toContain(`${env.cookieName}=;`);

    const ownerRecord = stores.users.find((u) => String(u._id) === String(ownerAId));
    expect(ownerRecord?.tokenVersion).toBe(1);
    expect(stores.auditLogs.some((log) => log.action === 'USER_LOGOUT')).toBe(true);

    // Replaying the captured session cookie after logout must fail server-side
    const replayRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [capturedCookie]);
    expect(replayRes.status).toBe(401);
    expect(replayRes.body.error.code).toBe('SESSION_INVALIDATED');

    // Missing or malformed cookie still logs out cleanly without crashing
    const emptyLogout = await request(app)
      .post('/api/auth/logout')
      .set('X-Requested-With', 'DailyDoodh');
    expect(emptyLogout.status).toBe(200);
  });

  it('enforces cross-shop tenant isolation, RBAC, IDOR checks, and employee financial privacy', async () => {
    const ownerACookie = cookieFor(ownerAId, 'SHOP_OWNER', shopAId);
    const adminCookie = cookieFor(superAdminId, 'SUPER_ADMIN', null);
    const employeeCookie = cookieFor(employeeAUserId, 'DELIVERY_EMPLOYEE', shopAId);

    // Cross-shop IDOR attempts by Owner A against Shop B records
    expect((await request(app).get(`/api/shop/invoices/${invoiceBId}`).set('Cookie', [ownerACookie])).status).toBe(404);
    expect((await request(app).get(`/api/shop/invoices/${invoiceBId}/pdf`).set('Cookie', [ownerACookie])).status).toBe(404);
    expect((await request(app).get(`/api/shop/payments/${paymentBId}/pdf`).set('Cookie', [ownerACookie])).status).toBe(404);
    expect((await request(app).get(`/api/shop/customers/${customerBId}/account`).set('Cookie', [ownerACookie])).status).toBe(404);
    expect((await request(app).get(`/api/shop/document-settings/logo/${logoBId}`).set('Cookie', [ownerACookie])).status).toBe(404);

    // Cross-tenant shopId body tampering rejected
    const tamperRes = await request(app)
      .post('/api/shop/routes')
      .set('Cookie', [ownerACookie])
      .set('X-Requested-With', 'DailyDoodh')
      .send({ routeName: 'Evil Route', shopId: String(shopBId) });
    expect(tamperRes.status).toBe(403);
    expect(tamperRes.body.error.code).toBe('CROSS_TENANT_FORBIDDEN');

    // SUPER_ADMIN blocked from tenant shop routes
    const adminShopRes = await request(app)
      .get('/api/shop/invoices')
      .set('Cookie', [adminCookie]);
    expect(adminShopRes.status).toBe(403);
    expect(adminShopRes.body.error.code).toBe('FORBIDDEN_ROLE');

    // DELIVERY_EMPLOYEE blocked from admin & shop routes
    expect((await request(app).get('/api/admin/dashboard').set('Cookie', [employeeCookie])).status).toBe(403);
    expect((await request(app).get('/api/shop/invoices').set('Cookie', [employeeCookie])).status).toBe(403);

    // DELIVERY_EMPLOYEE cannot access unassigned customers
    const unassignedRes = await request(app)
      .get(`/api/employee/customers/${unassignedCustomerId}`)
      .set('Cookie', [employeeCookie]);
    expect(unassignedRes.status).toBe(404);

    // DELIVERY_EMPLOYEE with canViewAssignedCustomerBalance=false cannot see opening balances or balance endpoint
    const assignedDetailRes = await request(app)
      .get(`/api/employee/customers/${assignedCustomerId}`)
      .set('Cookie', [employeeCookie]);
    expect(assignedDetailRes.status).toBe(200);
    expect(assignedDetailRes.body.data.customer.openingBalancePaise).toBeUndefined();
    expect(assignedDetailRes.body.data.customer.openingBalanceType).toBeUndefined();

    const balanceRes = await request(app)
      .get(`/api/employee/customers/${assignedCustomerId}/balance`)
      .set('Cookie', [employeeCookie]);
    expect(balanceRes.status).toBe(403);
    expect(balanceRes.body.error.code).toBe('PERMISSION_DENIED');
  });

  it('blocks NoSQL operator injection, rejects SVG/HTML logo uploads, and sanitizes download filenames', async () => {
    const ownerACookie = cookieFor(ownerAId, 'SHOP_OWNER', shopAId);

    // Body operator injection blocked before reaching business logic
    const bodyInjectRes = await request(app)
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: { $gt: '' }, password: 'x' });
    expect(bodyInjectRes.status).toBe(400);
    expect(bodyInjectRes.body.error.code).toBe('INVALID_INPUT_KEYS');

    // Query operator injection blocked
    const queryInjectRes = await request(app)
      .get('/api/shop/invoices')
      .query({ billingMonth: { $ne: '2026-01' } })
      .set('Cookie', [ownerACookie]);
    expect(queryInjectRes.status).toBe(400);
    expect(queryInjectRes.body.error.code).toBe('INVALID_INPUT_KEYS');

    // Malicious SVG logo upload blocked cleanly
    const svgUploadRes = await request(app)
      .post('/api/shop/document-settings/logo')
      .set('Cookie', [ownerACookie])
      .set('X-Requested-With', 'DailyDoodh')
      .attach('logo', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), {
        filename: 'evil.svg',
        contentType: 'image/svg+xml',
      });
    expect(svgUploadRes.status).toBe(400);

    // Download filename sanitizer strips CR/LF, quotes, slashes, and dotdot
    const sanitizedCsv = sanitizeDownloadFilename('ledger"\r\n/../../etc/passwd', '.csv', 'dailydoodh-ledger');
    expect(sanitizedCsv).toBe('ledger-etc-passwd.csv');
    expect(sanitizedCsv).not.toContain('\r');
    expect(sanitizedCsv).not.toContain('\n');
    expect(sanitizedCsv).not.toContain('"');
    expect(sanitizedCsv).not.toContain('..');
    expect(sanitizedCsv).not.toContain('/');
  });

  it('enforces read-only mode on expired subscriptions & suspended shops while keeping historical GET access', async () => {
    const ownerACookie = cookieFor(ownerAId, 'SHOP_OWNER', shopAId);
    const past = new Date(Date.now() - 10 * 86_400_000);
    stores.subscriptions[0].status = 'EXPIRED';
    stores.subscriptions[0].currentPeriodEnd = past;
    stores.subscriptions[0].gracePeriodEndsAt = past;

    // Historical GET stays allowed
    expect((await request(app).get('/api/shop/invoices').set('Cookie', [ownerACookie])).status).toBe(200);

    // Mutation blocked while expired
    const expiredMutation = await request(app)
      .post('/api/shop/routes')
      .set('Cookie', [ownerACookie])
      .set('X-Requested-With', 'DailyDoodh')
      .send({ routeName: 'New Route', locality: 'Sector 1' });
    expect(expiredMutation.status).toBe(403);
    expect(expiredMutation.body.error.code).toBe('SUBSCRIPTION_READ_ONLY');

    // Suspended shop blocks mutations with SHOP_SUSPENDED
    stores.shops[0].status = 'SUSPENDED';
    const suspendedMutation = await request(app)
      .post('/api/shop/routes')
      .set('Cookie', [ownerACookie])
      .set('X-Requested-With', 'DailyDoodh')
      .send({ routeName: 'New Route', locality: 'Sector 1' });
    expect(suspendedMutation.status).toBe(403);
    expect(suspendedMutation.body.error.code).toBe('SHOP_SUSPENDED');
  });

  it('sanitizes Mongoose ValidationErrors and redacts MongoDB URIs & Bearer tokens in error logging', () => {
    const mockRes = () => {
      const out = { statusCode: 0, body: null as unknown };
      const res = {
        status(code: number) {
          out.statusCode = code;
          return res;
        },
        json(payload: unknown) {
          out.body = payload;
          return res;
        },
      } as unknown as Response;
      return { res, out };
    };

    const valRes = mockRes();
    errorHandler(
      { name: 'ValidationError', message: 'User validation failed: passwordHash: Path secret invalid' },
      {} as Request,
      valRes.res,
      vi.fn()
    );
    expect(valRes.out.statusCode).toBe(400);
    expect((valRes.out.body as { error: { code: string; message: string } }).error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Validation failed. Please verify the submitted fields.',
    });

    const errRes = mockRes();
    errorHandler(
      new Error('Failed mongodb+srv://produser:S3cr3t!@kachnarsoft.mongodb.net/dailydoodh Bearer eyJhbGciOiJIUzI1NiJ9.abc.def'),
      {} as Request,
      errRes.res,
      vi.fn()
    );
    expect(errRes.out.statusCode).toBe(500);
    expect((errRes.out.body as { error: { message: string } }).error.message).toBe(
      'An unexpected server error occurred. Please try again.'
    );

    const redacted = redactSensitiveErrorText(
      'Failed mongodb+srv://produser:S3cr3t!@kachnarsoft.mongodb.net/dailydoodh with Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.abc.def'
    );
    expect(redacted).not.toContain('S3cr3t');
    expect(redacted).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(redacted).toContain('[REDACTED_MONGODB_URI]');
    expect(redacted).toContain('Bearer [REDACTED_TOKEN]');
  });
});
