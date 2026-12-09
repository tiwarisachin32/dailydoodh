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
};

let mockDbConnected = true;
let mockDbPingOk = true;
let mockConnectedDbName = 'dailydoodh';
let mockSyncIndexesCalled = false;
let mockExistingIndexesByModel: Record<string, Record<string, unknown>[]> = {};
let mockCreateIndexesBehavior: Record<string, 'ok' | 'conflict'> = {};

function matchesFilter(doc: AnyDoc, filter: Record<string, unknown>): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(cond)) {
      if (!cond.some((sub) => matchesFilter(doc, sub as Record<string, unknown>))) {
        return false;
      }
      continue;
    }

    const val = doc[key];
    if (cond === null) {
      if (val !== null && val !== undefined) return false;
    } else {
      if (String(val) !== String(cond)) return false;
    }
  }
  return true;
}

function makeQuery(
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
          const av = Number(a[k] ?? 0);
          const bv = Number(b[k] ?? 0);
          if (av < bv) return -1 * dir;
          if (av > bv) return 1 * dir;
        }
        return 0;
      });
      return q;
    },
    lean() {
      return q;
    },
    then(resolve: (val: unknown) => void, reject?: (err: unknown) => void) {
      try {
        const mapped = result.map((d) => {
          const copy: AnyDoc = { ...d };
          if (!includePassword) {
            for (const f of omitFields) delete copy[f];
          }
          return copy;
        });
        resolve(single ? (mapped[0] ?? null) : mapped);
      } catch (err) {
        if (reject) reject(err);
      }
    },
  };
  return q;
}

function buildMockModel(
  modelName: string,
  getCollection: () => AnyDoc[],
  schemaIndexes: [Record<string, unknown>, Record<string, unknown>][],
  defaults: Record<string, unknown> = {},
  omitFields: string[] = [],
  uniqueKeys: string[] = []
) {
  return {
    modelName,
    schema: {
      indexes: () => schemaIndexes,
    },
    collection: {
      collectionName: `${modelName.toLowerCase()}s`,
      async indexes() {
        const configured = mockExistingIndexesByModel[modelName];
        if (!configured) {
          const err = new Error('NamespaceNotFound') as Error & { code: number };
          err.code = 26;
          throw err;
        }
        return configured.map((key) => ({ key }));
      },
    },
    async createIndexes() {
      if (mockCreateIndexesBehavior[modelName] === 'conflict') {
        const err = new Error('E11000 duplicate key error index') as Error & {
          code: number;
        };
        err.code = 11000;
        throw err;
      }
      mockExistingIndexesByModel[modelName] = [
        { _id: 1 },
        ...schemaIndexes.map(([spec]) => spec),
      ];
    },
    async syncIndexes() {
      mockSyncIndexesCalled = true;
      throw new Error('syncIndexes must NEVER be called!');
    },
    findOne(filter: Record<string, unknown> = {}) {
      const matched = getCollection().filter((d) => matchesFilter(d, filter));
      return makeQuery(matched.slice(0, 1), omitFields, true);
    },
    find(filter: Record<string, unknown> = {}) {
      const matched = getCollection().filter((d) => matchesFilter(d, filter));
      return makeQuery(matched, omitFields, false);
    },
    async create(input: Record<string, unknown> | Record<string, unknown>[]) {
      // Simulate brief async yield to exercise concurrent calls cleanly
      await new Promise((r) => setTimeout(r, 5));
      const col = getCollection();
      const items = Array.isArray(input) ? input : [input];
      const created = items.map((item) => {
        for (const key of uniqueKeys) {
          if (item[key] !== undefined && item[key] !== null) {
            const exists = col.some(
              (existing) => String(existing[key]) === String(item[key])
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
        const now = new Date();
        const doc: AnyDoc = {
          _id: new mongoose.Types.ObjectId(),
          createdAt: now,
          updatedAt: now,
          ...defaults,
          ...item,
        };
        col.push(doc);
        return doc;
      });
      return Array.isArray(input) ? created : created[0];
    },
  };
}

vi.mock('../src/config/database.ts', async () => {
  const actual = await vi.importActual<typeof import('../src/config/database.ts')>(
    '../src/config/database.ts'
  );
  return {
    ...actual,
    isDatabaseConnected: () => mockDbConnected,
    pingDatabase: async () => mockDbPingOk,
    supportsMongoTransactions: async () => true,
    getConnectedDatabaseName: () => mockConnectedDbName,
    getDatabaseStatus: () => ({
      state: mockDbConnected ? 'connected' : 'disconnected',
      configured: true,
      dbName: mockConnectedDbName,
      lastError: null,
    }),
    connectDatabase: async () => mockDbConnected,
    disconnectDatabase: async () => {},
  };
});

vi.mock('../src/models/User.ts', () => ({
  UserModel: buildMockModel(
    'User',
    () => stores.users,
    [[{ mobile: 1 }, { unique: true }], [{ email: 1 }, { unique: true }]],
    { status: 'ACTIVE', mustChangePassword: false, tokenVersion: 0 },
    ['passwordHash'],
    ['mobile', 'email']
  ),
}));
vi.mock('../src/models/Shop.ts', () => ({
  ShopModel: buildMockModel(
    'Shop',
    () => stores.shops,
    [[{ shopCode: 1 }, { unique: true }]],
    {},
    [],
    ['shopCode']
  ),
}));
vi.mock('../src/models/Plan.ts', () => ({
  PlanModel: buildMockModel(
    'Plan',
    () => stores.plans,
    [[{ planCode: 1 }, { unique: true }]],
    { isActive: true, features: [] },
    [],
    ['planCode']
  ),
}));
vi.mock('../src/models/ShopSubscription.ts', () => ({
  ShopSubscriptionModel: buildMockModel(
    'ShopSubscription',
    () => stores.subscriptions,
    [[{ shopId: 1 }, { unique: true }]],
    {},
    [],
    ['shopId']
  ),
}));
vi.mock('../src/models/PlatformSettings.ts', () => ({
  PlatformSettingsModel: buildMockModel(
    'PlatformSettings',
    () => stores.settings,
    [[{ singletonKey: 1 }, { unique: true }]],
    { singletonKey: 'GLOBAL' },
    [],
    ['singletonKey']
  ),
}));
vi.mock('../src/models/AuditLog.ts', () => ({
  AuditLogModel: buildMockModel(
    'AuditLog',
    () => stores.auditLogs,
    [[{ shopId: 1, createdAt: -1 }, {}]],
    { safeMetadata: {} }
  ),
}));
vi.mock('../src/models/index.ts', async () => {
  const { UserModel } = await import('../src/models/User.ts');
  const { ShopModel } = await import('../src/models/Shop.ts');
  const { PlanModel } = await import('../src/models/Plan.ts');
  const { ShopSubscriptionModel } = await import('../src/models/ShopSubscription.ts');
  const { PlatformSettingsModel } = await import('../src/models/PlatformSettings.ts');
  const { AuditLogModel } = await import('../src/models/AuditLog.ts');
  return {
    UserModel,
    ShopModel,
    PlanModel,
    ShopSubscriptionModel,
    PlatformSettingsModel,
    AuditLogModel,
    EmployeeProfileModel: buildMockModel('EmployeeProfile', () => [], []),
    DeliveryRouteModel: buildMockModel('DeliveryRoute', () => [], []),
    CustomerModel: buildMockModel('Customer', () => [], []),
    CustomerStatusHistoryModel: buildMockModel('CustomerStatusHistory', () => [], []),
    CustomerAssignmentHistoryModel: buildMockModel(
      'CustomerAssignmentHistory',
      () => [],
      []
    ),
    OpeningBalanceHistoryModel: buildMockModel('OpeningBalanceHistory', () => [], []),
    ShopCounterModel: buildMockModel('ShopCounter', () => [], []),
    CustomerImportBatchModel: buildMockModel('CustomerImportBatch', () => [], []),
    ProductModel: buildMockModel('Product', () => [], []),
    ProductPriceModel: buildMockModel('ProductPrice', () => [], []),
    CustomerSubscriptionModel: buildMockModel('CustomerSubscription', () => [], []),
    CustomerSubscriptionRevisionModel: buildMockModel(
      'CustomerSubscriptionRevision',
      () => [],
      []
    ),
    DeliveryStopModel: buildMockModel('DeliveryStop', () => [], []),
    DeliveryItemModel: buildMockModel('DeliveryItem', () => [], []),
    DeliveryEventModel: buildMockModel('DeliveryEvent', () => [], []),
    DeliveryOperationRequestModel: buildMockModel(
      'DeliveryOperationRequest',
      () => [],
      []
    ),
    CustomerDeliveryExceptionModel: buildMockModel(
      'CustomerDeliveryException',
      () => [],
      []
    ),
    EmployeeLeaveModel: buildMockModel('EmployeeLeave', () => [], []),
    TemporaryDeliveryAssignmentModel: buildMockModel(
      'TemporaryDeliveryAssignment',
      () => [],
      []
    ),
    ShopHolidayModel: buildMockModel('ShopHoliday', () => [], []),
    OperationalExceptionEventModel: buildMockModel(
      'OperationalExceptionEvent',
      () => [],
      []
    ),
    BillingPeriodModel: buildMockModel('BillingPeriod', () => [], []),
    InvoiceModel: buildMockModel('Invoice', () => [], []),
    InvoiceLineModel: buildMockModel('InvoiceLine', () => [], []),
    InvoiceDeliverySourceModel: buildMockModel(
      'InvoiceDeliverySource',
      () => [],
      []
    ),
    BulkBillingJobModel: buildMockModel('BulkBillingJob', () => [], []),
    CustomerLedgerEntryModel: buildMockModel(
      'CustomerLedgerEntry',
      () => [],
      []
    ),
    CustomerAccountBalanceModel: buildMockModel(
      'CustomerAccountBalance',
      () => [],
      []
    ),
    CustomerPaymentModel: buildMockModel('CustomerPayment', () => [], []),
    PaymentAllocationModel: buildMockModel('PaymentAllocation', () => [], []),
    FinancialAdjustmentModel: buildMockModel(
      'FinancialAdjustment',
      () => [],
      []
    ),
    CustomerRefundModel: buildMockModel('CustomerRefund', () => [], []),
    ExpenseCategoryModel: buildMockModel('ExpenseCategory', () => [], []),
    ExpenseModel: buildMockModel('Expense', () => [], []),
    FinancialOperationRequestModel: buildMockModel(
      'FinancialOperationRequest',
      () => [],
      []
    ),
    FinancialAuditEventModel: buildMockModel(
      'FinancialAuditEvent',
      () => [],
      []
    ),
    SaaSSubscriptionPaymentModel: buildMockModel(
      'SaaSSubscriptionPayment',
      () => [],
      []
    ),
    ShopSubscriptionHistoryModel: buildMockModel(
      'ShopSubscriptionHistory',
      () => [],
      []
    ),
  };
});

import { createApiApp } from '../src/app.ts';
import { verifyAndEnsureMissingIndexes } from '../src/config/database.ts';
import { parseBooleanFlag } from '../src/config/env.ts';
import {
  PlanModel,
  PlatformSettingsModel,
  UserModel,
} from '../src/models/index.ts';
import {
  getManagedBootstrapStatus,
  logManagedEnvironmentStatus,
  resetManagedBootstrapStatusForTesting,
  runManagedBootstrap,
  verifyLiveDatabaseFoundation,
} from '../src/services/bootstrapService.ts';
import { verifyPassword } from '../src/utils/password.ts';

const VALID_ENV = {
  MONGODB_URI: 'mongodb+srv://user:SuperSecretPass@cluster.example.net/dailydoodh',
  MONGODB_DB_NAME: 'dailydoodh',
  JWT_SECRET: 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEF',
  SUPER_ADMIN_NAME: 'Platform Owner',
  SUPER_ADMIN_EMAIL: 'owner@dailydoodh.in',
  SUPER_ADMIN_MOBILE: '9999900000',
  SUPER_ADMIN_PASSWORD: 'StrongBootstrapPassword1!',
  ENABLE_ADMIN_BOOTSTRAP: 'true',
};

function createTestLogger() {
  const lines: string[] = [];
  return {
    lines,
    log: (...args: unknown[]) => lines.push(args.map(String).join(' ')),
    warn: (...args: unknown[]) => lines.push(args.map(String).join(' ')),
    error: (...args: unknown[]) => lines.push(args.map(String).join(' ')),
  };
}

describe('Phase 1.2 Managed Runtime Bootstrap & Non-Destructive Verification', () => {
  beforeEach(() => {
    stores.users.length = 0;
    stores.shops.length = 0;
    stores.plans.length = 0;
    stores.subscriptions.length = 0;
    stores.settings.length = 0;
    stores.auditLogs.length = 0;
    mockDbConnected = true;
    mockDbPingOk = true;
    mockConnectedDbName = 'dailydoodh';
    mockSyncIndexesCalled = false;
    mockExistingIndexesByModel = {};
    mockCreateIndexesBehavior = {};
    resetManagedBootstrapStatusForTesting();
  });

  it('defaults ENABLE_ADMIN_BOOTSTRAP strictly to false and skips initialization when disabled', async () => {
    expect(parseBooleanFlag(undefined)).toBe(false);
    expect(parseBooleanFlag('')).toBe(false);
    expect(parseBooleanFlag('false')).toBe(false);
    expect(parseBooleanFlag('1')).toBe(false);
    expect(parseBooleanFlag('yes')).toBe(false);
    expect(parseBooleanFlag(' TRUE ')).toBe(true);

    const logger = createTestLogger();
    const res = await runManagedBootstrap({
      envInput: { ...VALID_ENV, ENABLE_ADMIN_BOOTSTRAP: 'false' },
      logger,
    });

    expect(res.executed).toBe(false);
    expect(res.status).toBe('SKIPPED_DISABLED');
    expect(stores.users).toHaveLength(0);
    expect(stores.plans).toHaveLength(0);
    expect(stores.settings).toHaveLength(0);
    expect(stores.auditLogs).toHaveLength(0);
    expect(getManagedBootstrapStatus().enabled).toBe(false);
  });

  it('logs ONLY safe configured/missing indicators without ever printing secrets, URIs, or lengths', () => {
    const logger = createTestLogger();
    const report = logManagedEnvironmentStatus(VALID_ENV, logger);
    const fullLog = logger.lines.join('\n');

    expect(report.variables.MONGODB_URI).toBe('CONFIGURED');
    expect(report.variables.ENABLE_ADMIN_BOOTSTRAP).toBe('CONFIGURED');
    expect(report.dbNameMatchesDailyDoodh).toBe(true);
    expect(report.jwtSecretMeetsPolicy).toBe(true);
    expect(report.enableAdminBootstrap).toBe(true);

    expect(fullLog).not.toContain('SuperSecretPass');
    expect(fullLog).not.toContain('mongodb+srv://');
    expect(fullLog).not.toContain('abcdefghijklmnopqrstuvwxyz');
    expect(fullLog).not.toContain('StrongBootstrapPassword1!');
    expect(fullLog).not.toContain('owner@dailydoodh.in');
    expect(fullLog).not.toContain('9999900000');
    expect(fullLog).not.toMatch(/length\s*[:=]\s*\d+/i);
  });

  it('bootstraps Super Admin, default plans, settings, and audit log when enabled', async () => {
    const logger = createTestLogger();
    const res = await runManagedBootstrap({ envInput: VALID_ENV, logger });

    expect(res.executed).toBe(true);
    expect(res.status).toBe('COMPLETED');
    expect(res.superAdmin?.created).toBe(true);
    expect(res.defaults?.plansCreated).toEqual([
      'BASIC',
      'PROFESSIONAL',
      'BUSINESS',
    ]);
    expect(res.defaults?.settingsCreated).toBe(true);
    expect(res.verifiedInvariants).toEqual({
      superAdminActive: true,
      superAdminHasPasswordHash: true,
      superAdminShopIdNull: true,
      planCodesPresent: ['BASIC', 'PROFESSIONAL', 'BUSINESS'],
      settingsPresent: true,
    });
    expect(mockSyncIndexesCalled).toBe(false);
    expect(stores.users).toHaveLength(1);
    expect(stores.users[0].role).toBe('SUPER_ADMIN');
    expect(stores.users[0].shopId).toBeNull();
    expect(stores.auditLogs).toHaveLength(1);
    expect(stores.auditLogs[0].action).toBe('SUPER_ADMIN_INITIALIZED');

    const status = getManagedBootstrapStatus();
    expect(status.completed).toBe(true);
    expect(status.failed).toBe(false);
  });

  it('fails safely on missing config, weak password, or wrong DB name and blocks DB routes until fixed', async () => {
    const app = createApiApp();

    // Missing password
    const missingRes = await runManagedBootstrap({
      envInput: { ...VALID_ENV, SUPER_ADMIN_PASSWORD: '' },
      logger: createTestLogger(),
    });
    expect(missingRes.status).toBe('FAILED');
    expect(missingRes.error).toContain('SUPER_ADMIN_PASSWORD');
    expect(getManagedBootstrapStatus().failed).toBe(true);

    // Health reports degraded and DB-protected route returns 503 without leaking secrets
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.data.ready).toBe(false);
    expect(healthRes.body.data.status).toBe('degraded');
    expect(JSON.stringify(healthRes.body)).not.toContain('SUPER_ADMIN');

    const apiBlocked = await request(app)
      .post('/api/auth/login')
      .set('X-Requested-With', 'DailyDoodh')
      .send({ identifier: 'owner@dailydoodh.in', password: 'test' });
    expect(apiBlocked.status).toBe(503);
    expect(apiBlocked.body.error.code).toBe('BOOTSTRAP_FAILED');

    // Wrong database name
    mockConnectedDbName = 'other_db';
    const wrongDbRes = await runManagedBootstrap({
      envInput: VALID_ENV,
      logger: createTestLogger(),
    });
    expect(wrongDbRes.status).toBe('FAILED');
    expect(wrongDbRes.error).toContain('other_db');
    expect(stores.users).toHaveLength(0);
  });

  it('preserves existing Super Admin password and customized plans/settings across repeated executions', async () => {
    const first = await runManagedBootstrap({
      envInput: VALID_ENV,
      logger: createTestLogger(),
    });
    expect(first.superAdmin?.created).toBe(true);
    const originalHash = String(stores.users[0].passwordHash);

    // Customize BASIC plan price to verify it is never overwritten
    stores.plans[0].monthlyPricePaise = 14900;

    // Second run with different password must NOT overwrite existing Super Admin or customized plan
    const second = await runManagedBootstrap({
      envInput: {
        ...VALID_ENV,
        SUPER_ADMIN_NAME: 'Different Name',
        SUPER_ADMIN_EMAIL: 'other@dailydoodh.in',
        SUPER_ADMIN_MOBILE: '8888877777',
        SUPER_ADMIN_PASSWORD: 'AnotherVeryStrongPassword9!',
      },
      logger: createTestLogger(),
    });

    expect(second.status).toBe('COMPLETED');
    expect(second.superAdmin?.created).toBe(false);
    expect(second.superAdmin?.reason).toBe('ALREADY_EXISTS');
    expect(stores.users).toHaveLength(1);
    expect(stores.users[0].passwordHash).toBe(originalHash);
    expect(
      await verifyPassword('StrongBootstrapPassword1!', originalHash)
    ).toBe(true);
    expect(stores.plans[0].monthlyPricePaise).toBe(14900);
    // No duplicate audit log emitted on idempotent skip
    expect(stores.auditLogs).toHaveLength(1);
  });

  it('fails safely if configured email or mobile conflicts with an existing non-admin account', async () => {
    stores.users.push({
      _id: new mongoose.Types.ObjectId(),
      name: 'Existing Shop Owner',
      email: 'owner@dailydoodh.in',
      mobile: '9123456789',
      passwordHash: 'existing-hash',
      role: 'SHOP_OWNER',
      shopId: new mongoose.Types.ObjectId(),
      status: 'ACTIVE',
      tokenVersion: 0,
    });

    const logger = createTestLogger();
    const res = await runManagedBootstrap({ envInput: VALID_ENV, logger });

    expect(res.status).toBe('FAILED');
    expect(res.error).toContain('an existing non-admin account');
    expect(res.error).not.toContain('owner@dailydoodh.in');
    expect(stores.users).toHaveLength(1);
    expect(stores.users[0].role).toBe('SHOP_OWNER');
  });

  it('initializes only missing plans/settings when a Super Admin already exists without overwriting existing user', async () => {
    stores.users.push({
      _id: new mongoose.Types.ObjectId(),
      name: 'Existing Super Admin',
      email: 'existing-sa@dailydoodh.in',
      mobile: '9999911111',
      passwordHash: 'existing-sa-hash',
      role: 'SUPER_ADMIN',
      shopId: null,
      status: 'ACTIVE',
      tokenVersion: 2,
    });
    stores.plans.push({
      _id: new mongoose.Types.ObjectId(),
      planCode: 'BASIC',
      name: 'Custom Basic',
      monthlyPricePaise: 12900,
      maxCustomers: 120,
      maxEmployees: 4,
      isActive: true,
      sortOrder: 1,
    });

    const res = await runManagedBootstrap({
      envInput: VALID_ENV,
      logger: createTestLogger(),
    });

    expect(res.status).toBe('COMPLETED');
    expect(res.superAdmin?.created).toBe(false);
    expect(res.defaults?.plansCreated).toEqual(['PROFESSIONAL', 'BUSINESS']);
    expect(res.defaults?.settingsCreated).toBe(true);
    expect(stores.plans.find((p) => p.planCode === 'BASIC')?.monthlyPricePaise).toBe(
      12900
    );
    expect(stores.users[0].passwordHash).toBe('existing-sa-hash');
    expect(stores.auditLogs).toHaveLength(1);
    expect(stores.auditLogs[0].action).toBe('MANAGED_BOOTSTRAP_DEFAULTS_INITIALIZED');
  });

  it('handles concurrent parallel bootstrap attempts safely without creating duplicates', async () => {
    const results = await Promise.all([
      runManagedBootstrap({ envInput: VALID_ENV, logger: createTestLogger() }),
      runManagedBootstrap({ envInput: VALID_ENV, logger: createTestLogger() }),
      runManagedBootstrap({ envInput: VALID_ENV, logger: createTestLogger() }),
    ]);

    expect(results.every((r) => r.status === 'COMPLETED')).toBe(true);
    expect(results.filter((r) => r.superAdmin?.created)).toHaveLength(1);
    expect(stores.users).toHaveLength(1);
    expect(stores.plans).toHaveLength(3);
    expect(stores.settings).toHaveLength(1);
    expect(stores.auditLogs).toHaveLength(1);
  });

  it('verifies non-destructive index inspection and preserves documents on duplicate-key index conflicts', async () => {
    mockExistingIndexesByModel = {
      Plan: [{ _id: 1 }, { planCode: 1 }],
      PlatformSettings: [{ _id: 1 }],
    };
    mockCreateIndexesBehavior = {
      User: 'conflict',
    };

    const results = await verifyAndEnsureMissingIndexes([
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      UserModel as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      PlanModel as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      PlatformSettingsModel as any,
    ]);

    expect(mockSyncIndexesCalled).toBe(false);
    expect(mongoose.get('sanitizeFilter')).not.toBe(true);
    expect(results.find((r) => r.modelName === 'User')?.status).toBe('conflict');
    expect(results.find((r) => r.modelName === 'Plan')?.status).toBe('verified');
    expect(results.find((r) => r.modelName === 'PlatformSettings')?.status).toBe(
      'created'
    );
  });

  it('logs a clean index summary without emitting model names like OperationalExceptionEvent on healthy startup', async () => {
    const logger = createTestLogger();
    await verifyLiveDatabaseFoundation({
      expectedDbName: 'dailydoodh',
      logger,
      updateRuntimeState: false,
    });
    const fullLog = logger.lines.join('\n');
    expect(fullLog).toContain('Indexes checked:');
    expect(fullLog).not.toContain('OperationalExceptionEvent');
    expect(fullLog).not.toContain('CustomerDeliveryException');
  });
});
