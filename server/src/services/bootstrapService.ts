import {
  connectDatabase,
  getConnectedDatabaseName,
  isDatabaseConnected,
  pingDatabase,
  supportsMongoTransactions,
  verifyAndEnsureMissingIndexes,
  type IndexVerificationEntry,
} from '../config/database.ts';
import { isWeakSecret, parseBooleanFlag } from '../config/env.ts';
import { DEFAULT_PLANS, USER_ROLES, USER_STATUS } from '../constants/domain.ts';
import {
  AuditLogModel,
  BillingPeriodModel,
  BulkBillingJobModel,
  CustomerAccountBalanceModel,
  CustomerAssignmentHistoryModel,
  CustomerDeliveryExceptionModel,
  CustomerImportBatchModel,
  CustomerLedgerEntryModel,
  CustomerModel,
  CustomerPaymentModel,
  CustomerRefundModel,
  CustomerStatusHistoryModel,
  CustomerSubscriptionModel,
  CustomerSubscriptionRevisionModel,
  DeliveryEventModel,
  DeliveryItemModel,
  DeliveryOperationRequestModel,
  DeliveryRouteModel,
  DeliveryStopModel,
  EmployeeLeaveModel,
  EmployeeProfileModel,
  ExpenseCategoryModel,
  ExpenseModel,
  FinancialAdjustmentModel,
  FinancialAuditEventModel,
  FinancialOperationRequestModel,
  InvoiceDeliverySourceModel,
  InvoiceLineModel,
  InvoiceModel,
  OpeningBalanceHistoryModel,
  OperationalExceptionEventModel,
  PaymentAllocationModel,
  PlanModel,
  PlatformSettingsModel,
  ProductModel,
  ProductPriceModel,
  SaaSSubscriptionPaymentModel,
  ShopCounterModel,
  ShopHolidayModel,
  ShopModel,
  ShopSubscriptionHistoryModel,
  ShopSubscriptionModel,
  TemporaryDeliveryAssignmentModel,
  UserModel,
} from '../models/index.ts';
import { recordAuditLog } from './auditService.ts';
import {
  initializeSuperAdminFromEnv,
  type InitDefaultsResult,
  type InitSuperAdminResult,
} from './initService.ts';

export const MANAGED_ENV_KEYS = [
  'MONGODB_URI',
  'MONGODB_DB_NAME',
  'JWT_SECRET',
  'SUPER_ADMIN_NAME',
  'SUPER_ADMIN_EMAIL',
  'SUPER_ADMIN_MOBILE',
  'SUPER_ADMIN_PASSWORD',
  'ENABLE_ADMIN_BOOTSTRAP',
] as const;

export type ManagedEnvKey = (typeof MANAGED_ENV_KEYS)[number];

export interface ManagedEnvironmentReport {
  variables: Record<ManagedEnvKey, 'CONFIGURED' | 'MISSING'>;
  dbNameMatchesDailyDoodh: boolean;
  jwtSecretMeetsPolicy: boolean;
  enableAdminBootstrap: boolean;
}

export interface BootstrapLogger {
  log: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
}

export interface LiveFoundationReport {
  pingOk: boolean;
  connectedDbName: string;
  expectedDbName: string;
  dbNameValid: boolean;
  transactionsSupported: boolean;
  indexes: IndexVerificationEntry[];
}

export interface ManagedBootstrapStatus {
  enabled: boolean;
  attempted: boolean;
  completed: boolean;
  failed: boolean;
  inProgress: boolean;
  failureReason: string | null;
}

export interface ManagedBootstrapResult {
  executed: boolean;
  status: 'SKIPPED_DISABLED' | 'COMPLETED' | 'FAILED';
  superAdmin?: InitSuperAdminResult;
  defaults?: InitDefaultsResult;
  foundation?: LiveFoundationReport;
  verifiedInvariants?: {
    superAdminActive: boolean;
    superAdminHasPasswordHash: boolean;
    superAdminShopIdNull: boolean;
    planCodesPresent: string[];
    settingsPresent: boolean;
  };
  error?: string;
}

export interface ManagedBootstrapOptions {
  envInput?: NodeJS.ProcessEnv | Record<string, string | undefined>;
  expectedDbName?: string;
  logger?: BootstrapLogger;
  skipConnectAttempt?: boolean;
  skipIndexVerification?: boolean;
  updateRuntimeState?: boolean;
}

export type StartupPhase =
  | 'IDLE'
  | 'CONNECTING'
  | 'VERIFYING_FOUNDATION'
  | 'READY'
  | 'DEGRADED';

export interface RuntimeFoundationStatus {
  startupPhase: StartupPhase;
  checked: boolean;
  inProgress: boolean;
  pingOk: boolean;
  dbNameValid: boolean;
  transactionsSupported: boolean;
  indexIssuesCount: number;
  failed: boolean;
  failureReason: string | null;
}

let runtimeBootstrapStatus: ManagedBootstrapStatus = {
  enabled: false,
  attempted: false,
  completed: false,
  failed: false,
  inProgress: false,
  failureReason: null,
};

let runtimeFoundationStatus: RuntimeFoundationStatus = {
  startupPhase: 'IDLE',
  checked: false,
  inProgress: false,
  pingOk: false,
  dbNameValid: false,
  transactionsSupported: false,
  indexIssuesCount: 0,
  failed: false,
  failureReason: null,
};

let bootstrapQueue: Promise<unknown> = Promise.resolve();

export function getManagedBootstrapStatus(): ManagedBootstrapStatus {
  return { ...runtimeBootstrapStatus };
}

export function getRuntimeFoundationStatus(): RuntimeFoundationStatus {
  return { ...runtimeFoundationStatus };
}

export function setRuntimeStartupPhase(
  startupPhase: StartupPhase,
  failureReason: string | null = null
): void {
  runtimeFoundationStatus = {
    ...runtimeFoundationStatus,
    startupPhase,
    inProgress:
      startupPhase === 'CONNECTING' || startupPhase === 'VERIFYING_FOUNDATION',
    failed: startupPhase === 'DEGRADED' ? true : runtimeFoundationStatus.failed,
    failureReason:
      failureReason !== null
        ? sanitizeBootstrapErrorMessage(failureReason)
        : runtimeFoundationStatus.failureReason,
  };
}

export function resetManagedBootstrapStatusForTesting(): void {
  runtimeBootstrapStatus = {
    enabled: false,
    attempted: false,
    completed: false,
    failed: false,
    inProgress: false,
    failureReason: null,
  };
  runtimeFoundationStatus = {
    startupPhase: 'IDLE',
    checked: false,
    inProgress: false,
    pingOk: false,
    dbNameValid: false,
    transactionsSupported: false,
    indexIssuesCount: 0,
    failed: false,
    failureReason: null,
  };
}

function sanitizeBootstrapErrorMessage(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
      ? error
      : 'Managed bootstrap failed unexpectedly.';
  // Strip any accidental MongoDB URI or credential-like substrings
  return raw.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_MONGODB_URI]');
}

/**
 * Evaluates presence of managed runtime environment variables without ever reading or printing secret values or lengths.
 */
export function getManagedEnvironmentReport(
  envInput: Record<string, string | undefined> = process.env
): ManagedEnvironmentReport {
  const variables = {} as Record<ManagedEnvKey, 'CONFIGURED' | 'MISSING'>;
  for (const key of MANAGED_ENV_KEYS) {
    const raw = (envInput[key] ?? '').trim();
    variables[key] = raw.length > 0 ? 'CONFIGURED' : 'MISSING';
  }

  const configuredDbName = (envInput.MONGODB_DB_NAME ?? 'dailydoodh').trim();
  const jwtSecret = (envInput.JWT_SECRET ?? '').trim();

  return {
    variables,
    dbNameMatchesDailyDoodh: configuredDbName === 'dailydoodh',
    jwtSecretMeetsPolicy: Boolean(jwtSecret) && !isWeakSecret(jwtSecret),
    enableAdminBootstrap: parseBooleanFlag(envInput.ENABLE_ADMIN_BOOTSTRAP),
  };
}

/**
 * Logs only safe CONFIGURED / MISSING indicators for the managed runtime environment.
 * Never logs secret values, passwords, connection strings, tokens, or credential lengths.
 */
export function logManagedEnvironmentStatus(
  envInput: Record<string, string | undefined> = process.env,
  logger: BootstrapLogger = console
): ManagedEnvironmentReport {
  const report = getManagedEnvironmentReport(envInput);
  logger.log('[DailyDoodh] Managed Runtime Environment Check:');
  for (const key of MANAGED_ENV_KEYS) {
    logger.log(`  - ${key}: ${report.variables[key]}`);
  }
  logger.log(
    `  - MONGODB_DB_NAME === "dailydoodh": ${report.dbNameMatchesDailyDoodh ? 'YES' : 'NO'}`
  );
  logger.log(
    `  - JWT_SECRET meets strength policy: ${report.jwtSecretMeetsPolicy ? 'YES' : 'NO'}`
  );
  logger.log(
    `  - ENABLE_ADMIN_BOOTSTRAP active: ${report.enableAdminBootstrap ? 'TRUE' : 'FALSE'}`
  );
  return report;
}

/**
 * Runs non-destructive live database checks (ping, DB name, replica-set support, and missing index creation).
 */
export async function verifyLiveDatabaseFoundation(options?: {
  expectedDbName?: string;
  logger?: BootstrapLogger;
  skipIndexVerification?: boolean;
  updateRuntimeState?: boolean;
}): Promise<LiveFoundationReport> {
  const expectedDbName = options?.expectedDbName ?? 'dailydoodh';
  const logger = options?.logger ?? console;
  const trackRuntime = options?.updateRuntimeState !== false;

  if (trackRuntime) {
    runtimeFoundationStatus = {
      ...runtimeFoundationStatus,
      startupPhase: 'VERIFYING_FOUNDATION',
      inProgress: true,
      failed: false,
      failureReason: null,
    };
  }

  try {
    const pingOk = await pingDatabase();
    const connectedDbName = getConnectedDatabaseName();
    const dbNameValid = connectedDbName === expectedDbName;
    const transactionsSupported = await supportsMongoTransactions();

    let indexes: IndexVerificationEntry[] = [];
    if (!options?.skipIndexVerification && pingOk && dbNameValid) {
      indexes = await verifyAndEnsureMissingIndexes([
        UserModel,
        ShopModel,
        PlanModel,
        ShopSubscriptionModel,
        PlatformSettingsModel,
        AuditLogModel,
        EmployeeProfileModel,
        DeliveryRouteModel,
        CustomerModel,
        CustomerStatusHistoryModel,
        CustomerAssignmentHistoryModel,
        OpeningBalanceHistoryModel,
        ShopCounterModel,
        CustomerImportBatchModel,
        ProductModel,
        ProductPriceModel,
        CustomerSubscriptionModel,
        CustomerSubscriptionRevisionModel,
        DeliveryStopModel,
        DeliveryItemModel,
        DeliveryEventModel,
        DeliveryOperationRequestModel,
        CustomerDeliveryExceptionModel,
        EmployeeLeaveModel,
        TemporaryDeliveryAssignmentModel,
        ShopHolidayModel,
        OperationalExceptionEventModel,
        BillingPeriodModel,
        InvoiceModel,
        InvoiceLineModel,
        InvoiceDeliverySourceModel,
        BulkBillingJobModel,
        CustomerLedgerEntryModel,
        CustomerAccountBalanceModel,
        CustomerPaymentModel,
        PaymentAllocationModel,
        FinancialAdjustmentModel,
        CustomerRefundModel,
        ExpenseCategoryModel,
        ExpenseModel,
        FinancialOperationRequestModel,
        FinancialAuditEventModel,
        SaaSSubscriptionPaymentModel,
        ShopSubscriptionHistoryModel,
      ].filter(Boolean));
    }

    const indexIssues = indexes.filter(
      (entry) => entry.status === 'conflict' || entry.status === 'error'
    );
    const foundationFailureReason = !pingOk
      ? 'Database ping failed.'
      : !dbNameValid
      ? `Connected database "${connectedDbName || 'unknown'}" does not match expected "${expectedDbName}".`
      : indexIssues.length > 0
      ? `Index verification encountered ${indexIssues.length} issue(s).`
      : null;

    if (trackRuntime) {
      runtimeFoundationStatus = {
        startupPhase: foundationFailureReason ? 'DEGRADED' : 'READY',
        checked: true,
        inProgress: false,
        pingOk,
        dbNameValid,
        transactionsSupported,
        indexIssuesCount: indexIssues.length,
        failed: Boolean(foundationFailureReason),
        failureReason: foundationFailureReason,
      };
    }

    logger.log('[DailyDoodh] Live Database Foundation Verification:');
    logger.log(`  - MongoDB ping: ${pingOk ? 'OK' : 'FAILED'}`);
    logger.log(`  - Connected DB name: ${connectedDbName || '(unknown)'}`);
    logger.log(`  - Expected DB match (${expectedDbName}): ${dbNameValid ? 'YES' : 'NO'}`);
    logger.log(
      `  - Replica set / transactions supported: ${transactionsSupported ? 'YES' : 'NO'}`
    );
    const verifiedCount = indexes.filter((idx) => idx.status === 'verified').length;
    const createdCount = indexes.filter((idx) => idx.status === 'created').length;
    logger.log(
      `  - Indexes checked: ${indexes.length} total (${verifiedCount} verified, ${createdCount} created, ${indexIssues.length} issue(s))`
    );
    for (const idx of indexIssues) {
      logger.warn(
        `  - Index issue [${idx.modelName}]: ${idx.status.toUpperCase()} (existing=${idx.existingCount}, missing=${idx.missingBeforeCreate})`
      );
    }

    return {
      pingOk,
      connectedDbName,
      expectedDbName,
      dbNameValid,
      transactionsSupported,
      indexes,
    };
  } catch (error) {
    const safeReason = sanitizeBootstrapErrorMessage(error);
    if (trackRuntime) {
      runtimeFoundationStatus = {
        ...runtimeFoundationStatus,
        startupPhase: 'DEGRADED',
        checked: true,
        inProgress: false,
        failed: true,
        failureReason: safeReason,
      };
    }
    throw error;
  }
}

async function executeManagedBootstrapInternal(
  options: ManagedBootstrapOptions = {}
): Promise<ManagedBootstrapResult> {
  const envInput = options.envInput ?? process.env;
  const expectedDbName = options.expectedDbName ?? 'dailydoodh';
  const logger = options.logger ?? console;
  const trackRuntime = options.updateRuntimeState !== false;

  const isEnabled = parseBooleanFlag(envInput.ENABLE_ADMIN_BOOTSTRAP);

  if (!isEnabled) {
    if (trackRuntime) {
      runtimeBootstrapStatus = {
        enabled: false,
        attempted: false,
        completed: false,
        failed: false,
        inProgress: false,
        failureReason: null,
      };
    }
    logger.log(
      '[DailyDoodh] Managed admin bootstrap is disabled (ENABLE_ADMIN_BOOTSTRAP=false). Skipping Super Admin initialization.'
    );
    return {
      executed: false,
      status: 'SKIPPED_DISABLED',
    };
  }

  if (trackRuntime) {
    runtimeBootstrapStatus = {
      enabled: true,
      attempted: true,
      completed: false,
      failed: false,
      inProgress: true,
      failureReason: null,
    };
  }

  try {
    // 1. Validate required managed bootstrap env vars cleanly (no values/lengths logged)
    const missingRequired: string[] = [];
    const requiredForBootstrap = [
      'MONGODB_URI',
      'SUPER_ADMIN_NAME',
      'SUPER_ADMIN_EMAIL',
      'SUPER_ADMIN_MOBILE',
      'SUPER_ADMIN_PASSWORD',
    ] as const;

    for (const key of requiredForBootstrap) {
      if (!(envInput[key] ?? '').trim()) {
        missingRequired.push(key);
      }
    }

    if (missingRequired.length > 0) {
      throw new Error(
        `Managed bootstrap aborted: missing required environment variable(s): ${missingRequired.join(', ')}.`
      );
    }

    const configuredDbName = (envInput.MONGODB_DB_NAME ?? 'dailydoodh').trim();
    if (configuredDbName !== expectedDbName) {
      throw new Error(
        `Managed bootstrap aborted: MONGODB_DB_NAME must be "${expectedDbName}", got "${configuredDbName}".`
      );
    }

    // 2. Ensure active MongoDB connection
    if (!isDatabaseConnected() && !options.skipConnectAttempt) {
      await connectDatabase();
    }

    if (!isDatabaseConnected()) {
      throw new Error(
        'Managed bootstrap aborted: MongoDB database is not connected.'
      );
    }

    // 3. Verify database ping, exact target database, and non-destructive schema indexes
    const foundation = await verifyLiveDatabaseFoundation({
      expectedDbName,
      logger,
      skipIndexVerification: options.skipIndexVerification,
    });

    if (!foundation.pingOk) {
      throw new Error('Managed bootstrap aborted: MongoDB ping failed.');
    }

    if (!foundation.dbNameValid) {
      throw new Error(
        `Managed bootstrap aborted: connected database "${foundation.connectedDbName}" does not match required "${expectedDbName}".`
      );
    }

    const indexIssues = foundation.indexes.filter(
      (entry) => entry.status === 'conflict' || entry.status === 'error'
    );
    if (indexIssues.length > 0) {
      const summary = indexIssues
        .map((i) => `${i.modelName}: ${i.message ?? i.status}`)
        .join('; ');
      throw new Error(
        `Managed bootstrap aborted: index verification failed (${summary}).`
      );
    }

    // 4. Execute reusable idempotent initialization (plans, settings, Super Admin)
    const initResult = await initializeSuperAdminFromEnv(envInput, {
      source: 'MANAGED_BOOTSTRAP',
    });

    // If a Super Admin already existed AND bootstrap created missing plans/settings, record a safe audit event
    if (
      !initResult.superAdmin.created &&
      initResult.superAdmin.userId &&
      (initResult.defaults.plansCreated.length > 0 ||
        initResult.defaults.settingsCreated)
    ) {
      await recordAuditLog({
        shopId: null,
        actorUserId: initResult.superAdmin.userId,
        action: 'MANAGED_BOOTSTRAP_DEFAULTS_INITIALIZED',
        entityType: 'PlatformSettings',
        entityId: 'GLOBAL',
        metadata: {
          source: 'MANAGED_BOOTSTRAP',
          plansCreated: initResult.defaults.plansCreated,
          settingsCreated: initResult.defaults.settingsCreated,
        },
      });
    }

    // 5. Post-initialization invariant verification (read-only)
    const [superAdminDoc, plans, settingsDoc] = await Promise.all([
      UserModel.findOne({ role: USER_ROLES.SUPER_ADMIN })
        .select('+passwordHash')
        .lean(),
      PlanModel.find().sort({ sortOrder: 1 }).lean(),
      PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
    ]);

    const superAdminActive =
      Boolean(superAdminDoc) && superAdminDoc?.status === USER_STATUS.ACTIVE;
    const superAdminHasPasswordHash = Boolean(superAdminDoc?.passwordHash);
    const superAdminShopIdNull = superAdminDoc?.shopId === null;
    const planCodesPresent = plans.map((p) => p.planCode);
    const allDefaultPlansPresent = DEFAULT_PLANS.every((dp) =>
      planCodesPresent.includes(dp.planCode)
    );
    const settingsPresent = Boolean(settingsDoc);

    if (
      !superAdminActive ||
      !superAdminHasPasswordHash ||
      !superAdminShopIdNull ||
      !allDefaultPlansPresent ||
      !settingsPresent
    ) {
      throw new Error(
        'Managed bootstrap post-check failed: expected Super Admin, default plans, or platform settings invariants were not satisfied.'
      );
    }

    if (trackRuntime) {
      runtimeBootstrapStatus = {
        enabled: true,
        attempted: true,
        completed: true,
        failed: false,
        inProgress: false,
        failureReason: null,
      };
    }

    logger.log('[DailyDoodh] Managed Bootstrap Summary:');
    logger.log(
      `  - Super Admin: ${
        initResult.superAdmin.created
          ? 'CREATED'
          : 'ALREADY_EXISTS (preserved without overwriting)'
      }`
    );
    logger.log(
      `  - Default Plans Created: ${
        initResult.defaults.plansCreated.length > 0
          ? initResult.defaults.plansCreated.join(', ')
          : 'none (existing plans preserved)'
      }`
    );
    logger.log(
      `  - Platform Settings Created: ${
        initResult.defaults.settingsCreated
          ? 'YES'
          : 'no (existing settings preserved)'
      }`
    );
    logger.log(
      `  - Verified Plans (${planCodesPresent.join(', ')}), Settings (trial=${settingsDoc?.trialDurationMonths}mo, grace=${settingsDoc?.gracePeriodDays}d, currency=${settingsDoc?.defaultCurrency}, tz=${settingsDoc?.defaultTimezone})`
    );
    logger.warn(
      '[DailyDoodh] IMPORTANT: Set ENABLE_ADMIN_BOOTSTRAP=false in environment secrets and restart the server after verifying Super Admin login.'
    );

    return {
      executed: true,
      status: 'COMPLETED',
      superAdmin: initResult.superAdmin,
      defaults: initResult.defaults,
      foundation,
      verifiedInvariants: {
        superAdminActive,
        superAdminHasPasswordHash,
        superAdminShopIdNull,
        planCodesPresent,
        settingsPresent,
      },
    };
  } catch (error) {
    const safeMessage = sanitizeBootstrapErrorMessage(error);
    if (trackRuntime) {
      runtimeBootstrapStatus = {
        enabled: true,
        attempted: true,
        completed: false,
        failed: true,
        inProgress: false,
        failureReason: safeMessage,
      };
    }
    logger.error(`[DailyDoodh] Managed bootstrap failed: ${safeMessage}`);
    return {
      executed: true,
      status: 'FAILED',
      error: safeMessage,
    };
  }
}

/**
 * Serialized, concurrency-safe managed bootstrap entrypoint.
 * Concurrent calls wait safely in sequence so no duplicate users, plans, or settings are created.
 */
export function runManagedBootstrap(
  options: ManagedBootstrapOptions = {}
): Promise<ManagedBootstrapResult> {
  const next = bootstrapQueue.then(
    () => executeManagedBootstrapInternal(options),
    () => executeManagedBootstrapInternal(options)
  );
  bootstrapQueue = next.catch(() => undefined);
  return next;
}
