import 'dotenv/config';
import mongoose from 'mongoose';
import {
  connectDatabase,
  disconnectDatabase,
  MONGO_POOL_CONFIG,
  pingDatabase,
  supportsMongoTransactions,
  verifyAndEnsureMissingIndexes,
} from '../config/database.ts';
import { env, isWeakSecret } from '../config/env.ts';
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

async function run(): Promise<void> {
  const requiredVars = [
    'MONGODB_URI',
    'MONGODB_DB_NAME',
    'JWT_SECRET',
    'SUPER_ADMIN_NAME',
    'SUPER_ADMIN_EMAIL',
    'SUPER_ADMIN_MOBILE',
    'SUPER_ADMIN_PASSWORD',
  ] as const;

  console.log('=== DailyDoodh Phase 1.2 Environment Verification ===');
  let missingAny = false;
  for (const name of requiredVars) {
    const val = (process.env[name] ?? '').trim();
    const isSet = Boolean(val);
    if (!isSet) missingAny = true;
    console.log(`- ${name}: ${isSet ? 'CONFIGURED' : 'MISSING'}`);
  }
  console.log(
    `- ENABLE_ADMIN_BOOTSTRAP: ${
      (process.env.ENABLE_ADMIN_BOOTSTRAP ?? '').trim() ? 'CONFIGURED' : 'MISSING'
    } (active=${env.enableAdminBootstrap})`
  );

  console.log(`- MONGODB_DB_NAME === "dailydoodh": ${env.mongodbDbName === 'dailydoodh'}`);
  console.log(`- JWT_SECRET strong (>= 32 chars, non-placeholder): ${Boolean(process.env.JWT_SECRET?.trim()) && !isWeakSecret(process.env.JWT_SECRET ?? '')}`);

  if (missingAny || !env.mongodbUri) {
    console.error('Stopping database verification: required environment variables are missing.');
    process.exit(1);
  }

  const connected = await connectDatabase();
  if (!connected) {
    console.error('Database connection failed.');
    process.exit(1);
  }

  try {
    const pingOk = await pingDatabase();
    const dbName = mongoose.connection.db?.databaseName ?? '(unknown)';
    const txSupported = await supportsMongoTransactions();

    console.log('\n=== MongoDB Connection & Capabilities ===');
    console.log(`- Ping ok: ${pingOk}`);
    console.log(`- Connected DB name: ${dbName}`);
    console.log(`- ReadyState: ${mongoose.connection.readyState}`);
    console.log(`- Replica set / Transactions supported: ${txSupported}`);
    console.log(`- Pool config: maxPoolSize=${MONGO_POOL_CONFIG.maxPoolSize}, minPoolSize=${MONGO_POOL_CONFIG.minPoolSize}`);

    if (dbName !== 'dailydoodh') {
      throw new Error(`Expected database "dailydoodh", connected to "${dbName}".`);
    }

    // Non-destructive index inspection & missing index creation (never calls syncIndexes)
    const indexEntries = await verifyAndEnsureMissingIndexes([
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
    ]);
    const verifiedCount = indexEntries.filter((e) => e.status === 'verified').length;
    const createdCount = indexEntries.filter((e) => e.status === 'created').length;
    const issueEntries = indexEntries.filter(
      (e) => e.status === 'conflict' || e.status === 'error'
    );
    console.log(
      `- Indexes checked: ${indexEntries.length} total (${verifiedCount} verified, ${createdCount} created, ${issueEntries.length} issue(s))`
    );
    for (const entry of issueEntries) {
      console.warn(
        `- Index issue [${entry.modelName}]: ${entry.status.toUpperCase()} (existing=${entry.existingCount}, missing=${entry.missingBeforeCreate})`
      );
    }

    // Super Admin verification (read-only)
    const superAdmins = await UserModel.find({ role: USER_ROLES.SUPER_ADMIN }).lean();
    console.log('\n=== Super Admin Verification ===');
    console.log(`- Super Admin count: ${superAdmins.length}`);
    for (const sa of superAdmins) {
      console.log(
        `  * id=${String(sa._id)} role=${sa.role} status=${sa.status} shopId=${sa.shopId} active=${sa.status === USER_STATUS.ACTIVE}`
      );
    }

    // Default Plans & Settings verification (read-only)
    const [plans, settings] = await Promise.all([
      PlanModel.find().sort({ sortOrder: 1 }).lean(),
      PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
    ]);

    console.log('\n=== Subscription Plans & Platform Settings ===');
    for (const expected of DEFAULT_PLANS) {
      const actual = plans.find((p) => p.planCode === expected.planCode);
      console.log(
        actual
          ? `- ${actual.planCode}: ₹${actual.monthlyPricePaise / 100}/mo, ${actual.maxCustomers} customers, ${actual.maxEmployees} employees, active=${actual.isActive}`
          : `- ${expected.planCode}: NOT INITIALIZED`
      );
    }

    if (settings) {
      console.log(
        `- PlatformSettings: trialMonths=${settings.trialDurationMonths}, graceDays=${settings.gracePeriodDays}, currency=${settings.defaultCurrency}, timezone=${settings.defaultTimezone}`
      );
    } else {
      console.log('- PlatformSettings: NOT INITIALIZED');
    }
  } finally {
    await disconnectDatabase();
  }
}

run().catch((err) => {
  console.error(
    'Verification failed:',
    err instanceof Error ? err.message : 'Unknown error'
  );
  process.exit(1);
});
