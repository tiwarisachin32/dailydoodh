import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApiApp } from '../src/app.ts';
import {
  connectIsolatedTestDatabase,
  disconnectIsolatedTestDatabase,
  isIsolatedTestDbConfigured,
} from '../src/config/testDatabase.ts';
import { SHOP_STATUS, SUBSCRIPTION_STATUS } from '../src/constants/domain.ts';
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
  ShopCounterModel,
  ShopHolidayModel,
  ShopModel,
  ShopSubscriptionModel,
  TemporaryDeliveryAssignmentModel,
  UserModel,
} from '../src/models/index.ts';
import {
  ensureDefaultPlansAndSettings,
  initializeSuperAdminFromEnv,
} from '../src/services/initService.ts';
import { runManagedBootstrap } from '../src/services/bootstrapService.ts';
import { deriveEffectiveSubscriptionState } from '../src/services/subscriptionService.ts';
import {
  addCalendarMonths,
  addDaysToBusinessDate,
  fromIstDateParts,
  getIstBusinessDateString,
  getIstDateParts,
  getWeekdayForBusinessDate,
} from '../src/utils/dateTime.ts';

const hasIsolatedTestDb = isIsolatedTestDbConfigured(process.env);
const app = createApiApp();

/**
 * Live MongoDB integration suite.
 * Runs ONLY when MONGODB_TEST_URI and MONGODB_TEST_DB_NAME=dailydoodh_test are explicitly configured.
 * Never falls back to MONGODB_URI or drops collections.
 */
describe.skipIf(!hasIsolatedTestDb)(
  'DailyDoodh Live Isolated MongoDB Integration Suite (dailydoodh_test)',
  () => {
    const createdUserIds: mongoose.Types.ObjectId[] = [];
    const createdShopIds: mongoose.Types.ObjectId[] = [];
    const createdSubscriptionIds: mongoose.Types.ObjectId[] = [];
    const createdAuditIds: mongoose.Types.ObjectId[] = [];

    const uniqueSuffix = Date.now().toString().slice(-6);
    const superAdminEmail = `live.sa.${uniqueSuffix}@dailydoodh.test`;
    const superAdminMobile = `9000${uniqueSuffix}`;
    const superAdminPassword = `LiveAdminPass!${uniqueSuffix}`;

    beforeAll(async () => {
      await connectIsolatedTestDatabase();
      await ensureDefaultPlansAndSettings();
      const res = await initializeSuperAdminFromEnv({
        SUPER_ADMIN_NAME: 'Live Test Super Admin',
        SUPER_ADMIN_EMAIL: superAdminEmail,
        SUPER_ADMIN_MOBILE: superAdminMobile,
        SUPER_ADMIN_PASSWORD: superAdminPassword,
      });
      if (res.superAdmin.userId) {
        createdUserIds.push(new mongoose.Types.ObjectId(res.superAdmin.userId));
      }
    });

    afterEach(async () => {
      // Only remove fixtures created during individual test cases if tracked
    });

    afterAll(async () => {
      if (createdShopIds.length > 0) {
        await Promise.all([
          FinancialOperationRequestModel.deleteMany({ shopId: { $in: createdShopIds } }),
          FinancialAuditEventModel.deleteMany({ shopId: { $in: createdShopIds } }),
          ExpenseModel.deleteMany({ shopId: { $in: createdShopIds } }),
          ExpenseCategoryModel.deleteMany({ shopId: { $in: createdShopIds } }),
          CustomerRefundModel.deleteMany({ shopId: { $in: createdShopIds } }),
          FinancialAdjustmentModel.deleteMany({ shopId: { $in: createdShopIds } }),
          PaymentAllocationModel.deleteMany({ shopId: { $in: createdShopIds } }),
          CustomerPaymentModel.deleteMany({ shopId: { $in: createdShopIds } }),
          CustomerLedgerEntryModel.deleteMany({ shopId: { $in: createdShopIds } }),
          CustomerAccountBalanceModel.deleteMany({ shopId: { $in: createdShopIds } }),
          BulkBillingJobModel.deleteMany({ shopId: { $in: createdShopIds } }),
          InvoiceDeliverySourceModel.deleteMany({ shopId: { $in: createdShopIds } }),
          InvoiceLineModel.deleteMany({ shopId: { $in: createdShopIds } }),
          InvoiceModel.deleteMany({ shopId: { $in: createdShopIds } }),
          BillingPeriodModel.deleteMany({ shopId: { $in: createdShopIds } }),
          OperationalExceptionEventModel.deleteMany({ shopId: { $in: createdShopIds } }),
          ShopHolidayModel.deleteMany({ shopId: { $in: createdShopIds } }),
          TemporaryDeliveryAssignmentModel.deleteMany({ shopId: { $in: createdShopIds } }),
          EmployeeLeaveModel.deleteMany({ shopId: { $in: createdShopIds } }),
          CustomerDeliveryExceptionModel.deleteMany({ shopId: { $in: createdShopIds } }),
          DeliveryOperationRequestModel.deleteMany({
            shopId: { $in: createdShopIds },
          }),
          DeliveryEventModel.deleteMany({ shopId: { $in: createdShopIds } }),
          DeliveryItemModel.deleteMany({ shopId: { $in: createdShopIds } }),
          DeliveryStopModel.deleteMany({ shopId: { $in: createdShopIds } }),
          CustomerImportBatchModel.deleteMany({ shopId: { $in: createdShopIds } }),
          CustomerSubscriptionRevisionModel.deleteMany({ shopId: { $in: createdShopIds } }),
          CustomerSubscriptionModel.deleteMany({ shopId: { $in: createdShopIds } }),
          ProductPriceModel.deleteMany({ shopId: { $in: createdShopIds } }),
          ProductModel.deleteMany({ shopId: { $in: createdShopIds } }),
          OpeningBalanceHistoryModel.deleteMany({ shopId: { $in: createdShopIds } }),
          CustomerAssignmentHistoryModel.deleteMany({ shopId: { $in: createdShopIds } }),
          CustomerStatusHistoryModel.deleteMany({ shopId: { $in: createdShopIds } }),
          CustomerModel.deleteMany({ shopId: { $in: createdShopIds } }),
          DeliveryRouteModel.deleteMany({ shopId: { $in: createdShopIds } }),
          EmployeeProfileModel.deleteMany({ shopId: { $in: createdShopIds } }),
          ShopCounterModel.deleteMany({ shopId: { $in: createdShopIds } }),
          AuditLogModel.deleteMany({ shopId: { $in: createdShopIds } }),
          UserModel.deleteMany({ shopId: { $in: createdShopIds } }),
        ]);
      }
      if (createdAuditIds.length > 0) {
        await AuditLogModel.deleteMany({ _id: { $in: createdAuditIds } });
      }
      if (createdSubscriptionIds.length > 0) {
        await ShopSubscriptionModel.deleteMany({
          _id: { $in: createdSubscriptionIds },
        });
      }
      if (createdUserIds.length > 0) {
        await UserModel.deleteMany({ _id: { $in: createdUserIds } });
      }
      if (createdShopIds.length > 0) {
        await ShopModel.deleteMany({ _id: { $in: createdShopIds } });
      }
      await disconnectIsolatedTestDatabase();
    });

    it('verifies idempotent Super Admin initialization, login, invalid password rejection, and shop onboarding transaction', async () => {
      const secondInit = await initializeSuperAdminFromEnv({
        SUPER_ADMIN_NAME: 'Overwrite Attempt',
        SUPER_ADMIN_EMAIL: superAdminEmail,
        SUPER_ADMIN_MOBILE: superAdminMobile,
        SUPER_ADMIN_PASSWORD: 'AnotherStrongPassword9!',
      });
      expect(secondInit.superAdmin.created).toBe(false);

      // Concurrent managed bootstrap attempts on isolated dailydoodh_test stay idempotent
      const concurrentBootstrap = await Promise.all([
        runManagedBootstrap({
          expectedDbName: 'dailydoodh_test',
          updateRuntimeState: false,
          envInput: {
            MONGODB_URI: process.env.MONGODB_TEST_URI,
            MONGODB_DB_NAME: 'dailydoodh_test',
            SUPER_ADMIN_NAME: 'Live Test Super Admin',
            SUPER_ADMIN_EMAIL: superAdminEmail,
            SUPER_ADMIN_MOBILE: superAdminMobile,
            SUPER_ADMIN_PASSWORD: 'AnotherStrongPassword9!',
            ENABLE_ADMIN_BOOTSTRAP: 'true',
          },
        }),
        runManagedBootstrap({
          expectedDbName: 'dailydoodh_test',
          updateRuntimeState: false,
          envInput: {
            MONGODB_URI: process.env.MONGODB_TEST_URI,
            MONGODB_DB_NAME: 'dailydoodh_test',
            SUPER_ADMIN_NAME: 'Live Test Super Admin',
            SUPER_ADMIN_EMAIL: superAdminEmail,
            SUPER_ADMIN_MOBILE: superAdminMobile,
            SUPER_ADMIN_PASSWORD: 'AnotherStrongPassword9!',
            ENABLE_ADMIN_BOOTSTRAP: 'true',
          },
        }),
      ]);
      expect(concurrentBootstrap.every((r) => r.status === 'COMPLETED')).toBe(true);
      expect(concurrentBootstrap.every((r) => r.superAdmin?.created === false)).toBe(true);

      const invalidRes = await request(app)
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: superAdminEmail, password: 'WrongPassword123' });
      expect(invalidRes.status).toBe(401);

      const adminAgent = request.agent(app);
      const loginRes = await adminAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: superAdminEmail, password: superAdminPassword });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data.user.passwordHash).toBeUndefined();

      const ownerMobile = `9111${uniqueSuffix}`;
      const ownerEmail = `owner.${uniqueSuffix}@dairy.test`;
      const onboardRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: `Live Dairy ${uniqueSuffix}`,
          ownerName: 'Live Owner',
          mobile: ownerMobile,
          email: ownerEmail,
          address: '10 Dairy Lane',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: 'TempLivePassword1!',
        });

      expect(onboardRes.status).toBe(201);
      const shopId = new mongoose.Types.ObjectId(onboardRes.body.data.shop._id);
      const ownerId = new mongoose.Types.ObjectId(onboardRes.body.data.owner._id);
      const subId = new mongoose.Types.ObjectId(
        onboardRes.body.data.subscription._id
      );
      createdShopIds.push(shopId);
      createdUserIds.push(ownerId);
      createdSubscriptionIds.push(subId);

      // Duplicate owner rejected
      const dupRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: `Dup Dairy ${uniqueSuffix}`,
          ownerName: 'Dup Owner',
          mobile: ownerMobile,
          email: ownerEmail,
          address: '11 Dairy Lane',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: 'TempLivePassword1!',
        });
      expect(dupRes.status).toBe(409);

      // Owner forced password change & session invalidation on reset
      const ownerAgent1 = request.agent(app);
      const ownerAgent2 = request.agent(app);
      await ownerAgent1
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: ownerMobile, password: 'TempLivePassword1!' });
      await ownerAgent2
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: ownerMobile, password: 'TempLivePassword1!' });

      const blockedRes = await ownerAgent1.get('/api/shop/dashboard');
      expect(blockedRes.status).toBe(403);
      expect(blockedRes.body.error.code).toBe('PASSWORD_CHANGE_REQUIRED');

      const pwRes = await ownerAgent1
        .post('/api/auth/change-password')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          currentPassword: 'TempLivePassword1!',
          newPassword: 'OwnerLivePassword2!',
        });
      expect(pwRes.status).toBe(200);

      // Old session (ownerAgent2) must be invalidated after password change
      const staleSessionRes = await ownerAgent2.get('/api/shop/dashboard');
      expect(staleSessionRes.status).toBe(401);
      expect(staleSessionRes.body.error.code).toBe('SESSION_INVALIDATED');

      // Active rotated session works and rejects cross-shop tampering & admin escalation
      const okDash = await ownerAgent1.get('/api/shop/dashboard');
      expect(okDash.status).toBe(200);

      // Phase 2 live MongoDB transaction capacity & employee/customer smoke test
      const empRes = await ownerAgent1
        .post('/api/shop/employees')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live Employee',
          mobile: `9222${uniqueSuffix}`,
          preferredShift: 'MORNING',
          generateTempPassword: true,
        });
      expect(empRes.status).toBe(201);

      const custRes = await ownerAgent1
        .post('/api/shop/customers')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live Customer',
          mobile: `9333${uniqueSuffix}`,
          addressLine1: '101 Live Colony',
          assignedEmployeeId: empRes.body.data.employee._id,
        });
      expect(custRes.status).toBe(201);

      const tamperRes = await ownerAgent1
        .patch('/api/shop/profile')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopId: new mongoose.Types.ObjectId().toString(),
          shopName: 'Tampered',
        });
      expect(tamperRes.status).toBe(403);

      const escalationRes = await ownerAgent1.get('/api/admin/dashboard');
      expect(escalationRes.status).toBe(403);

      // Super Admin password reset invalidates ownerAgent1 session
      const resetRes = await adminAgent
        .post(`/api/admin/shops/${String(shopId)}/reset-owner-access`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({ temporaryPassword: 'ResetTempPassword3!' });
      expect(resetRes.status).toBe(200);

      const afterResetRes = await ownerAgent1.get('/api/shop/dashboard');
      expect(afterResetRes.status).toBe(401);
      expect(afterResetRes.body.error.code).toBe('SESSION_INVALIDATED');
    });

    it('verifies calendar-month, leap-year, grace-period, and expired read-only rules on persisted records', async () => {
      const dec31Leap = fromIstDateParts({
        year: 2023,
        month: 12,
        day: 31,
        hour: 9,
        minute: 0,
        second: 0,
        millisecond: 0,
      });
      const trialEnd = addCalendarMonths(dec31Leap, 2, 'Asia/Kolkata');
      expect(getIstDateParts(trialEnd)).toMatchObject({
        year: 2024,
        month: 2,
        day: 29,
      });

      const subDoc = {
        status: SUBSCRIPTION_STATUS.TRIAL,
        trialStartedAt: dec31Leap,
        trialEndsAt: trialEnd,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        gracePeriodEndsAt: new Date(trialEnd.getTime() + 7 * 86400_000),
        nextRenewalAt: trialEnd,
        customerLimitSnapshot: 100,
        employeeLimitSnapshot: 3,
        monthlyPriceSnapshotPaise: 9900,
      };
      const grace = deriveEffectiveSubscriptionState(
        subDoc,
        SHOP_STATUS.ACTIVE,
        new Date(trialEnd.getTime() + 1000),
        7
      );
      expect(grace.effectiveStatus).toBe(SUBSCRIPTION_STATUS.GRACE_PERIOD);

      const expired = deriveEffectiveSubscriptionState(
        subDoc,
        SHOP_STATUS.ACTIVE,
        new Date(trialEnd.getTime() + 8 * 86400_000),
        7
      );
      expect(expired.effectiveStatus).toBe(SUBSCRIPTION_STATUS.EXPIRED);
      expect(expired.isReadOnly).toBe(true);
    });

    it('verifies live MongoDB transactions, concurrent 100-customer & 3-employee boundaries, counter init race, rollback, unique codes, and CSV idempotency conflicts', async () => {
      const { supportsMongoTransactions } = await import('../src/config/database.ts');
      const { inspectShopCounterIntegrity } = await import(
        '../src/services/shopCounterService.ts'
      );

      expect(await supportsMongoTransactions()).toBe(true);

      const adminAgent = request.agent(app);
      await adminAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: superAdminEmail, password: superAdminPassword });

      const shopRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: `Concurrency Dairy ${uniqueSuffix}`,
          ownerName: 'Concurrency Owner',
          mobile: `9444${uniqueSuffix}`,
          email: `conc.${uniqueSuffix}@dairy.test`,
          address: '99 Transaction Road',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: 'TempConcPassword1!',
        });
      expect(shopRes.status).toBe(201);
      const shopId = new mongoose.Types.ObjectId(shopRes.body.data.shop._id);
      createdShopIds.push(shopId);
      createdUserIds.push(new mongoose.Types.ObjectId(shopRes.body.data.owner._id));
      createdSubscriptionIds.push(
        new mongoose.Types.ObjectId(shopRes.body.data.subscription._id)
      );

      const ownerAgent = request.agent(app);
      await ownerAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: `9444${uniqueSuffix}`, password: 'TempConcPassword1!' });
      await ownerAgent
        .post('/api/auth/change-password')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          currentPassword: 'TempConcPassword1!',
          newPassword: 'ConcOwnerPassword2!',
        });

      // Concurrent 3-employee boundary test (5 requests -> 3 succeed, 2 rejected)
      const empCreates = await Promise.all(
        [1, 2, 3, 4, 5].map((n) =>
          ownerAgent
            .post('/api/shop/employees')
            .set('X-Requested-With', 'DailyDoodh')
            .send({
              fullName: `Conc Emp ${n}`,
              mobile: `95${n}${n}${uniqueSuffix}`,
              preferredShift: 'MORNING',
              generateTempPassword: true,
            })
        )
      );
      expect(empCreates.filter((r) => r.status === 201)).toHaveLength(3);
      expect(empCreates.filter((r) => r.status === 403)).toHaveLength(2);
      const empCodes = empCreates
        .filter((r) => r.status === 201)
        .map((r) => r.body.data.employee.employeeCode);
      expect(new Set(empCodes).size).toBe(3);

      // Seed 97 customers cleanly so 3 slots remain out of 100
      const seedRows = ['customer_name,mobile,address'];
      for (let i = 1; i <= 97; i += 1) {
        seedRows.push(
          `Seed Cust ${i},97${String(i).padStart(2, '0')}${uniqueSuffix},Addr ${i}`
        );
      }
      const csvSeed = seedRows.join('\n');
      const importRes = await ownerAgent
        .post('/api/shop/customers/import/commit')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ csvContent: csvSeed, idempotencyKey: `seed-${uniqueSuffix}` });
      expect(importRes.status).toBe(201);
      expect(importRes.body.data.importedCount).toBe(97);

      // Replay with same key & different CSV -> 409 conflict
      const conflictRes = await ownerAgent
        .post('/api/shop/customers/import/commit')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          csvContent: 'customer_name,mobile,address\nOther,9999888877,Addr',
          idempotencyKey: `seed-${uniqueSuffix}`,
        });
      expect(conflictRes.status).toBe(409);

      // Concurrent 100-customer boundary test (6 requests for 3 remaining slots -> 3 succeed, 3 rejected)
      const custCreates = await Promise.all(
        [1, 2, 3, 4, 5, 6].map((n) =>
          ownerAgent
            .post('/api/shop/customers')
            .set('X-Requested-With', 'DailyDoodh')
            .send({
              fullName: `Boundary Cust ${n}`,
              mobile: `96${n}${n}${uniqueSuffix}`,
              addressLine1: `Lane ${n}`,
            })
        )
      );
      expect(custCreates.filter((r) => r.status === 201)).toHaveLength(3);
      expect(custCreates.filter((r) => r.status === 403)).toHaveLength(3);

      const allCustomers = await CustomerModel.find({ shopId }).lean();
      expect(allCustomers).toHaveLength(100);
      expect(new Set(allCustomers.map((c) => c.customerCode)).size).toBe(100);

      // Rollback verification on invalid assignment after freeing 1 slot
      await ownerAgent
        .patch(`/api/shop/customers/${String(allCustomers[0]._id)}/status`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({ status: 'INACTIVE', reason: 'Test rollback' });

      const failedCust = await ownerAgent
        .post('/api/shop/customers')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Rollback Cust',
          mobile: `9899${uniqueSuffix}`,
          addressLine1: 'Rollback Lane',
          routeId: new mongoose.Types.ObjectId().toString(),
        });
      expect(failedCust.status).toBe(400);

      const integrity = await inspectShopCounterIntegrity(shopId);
      expect(integrity.healthyShops).toBe(1);
      expect(integrity.driftedShops).toBe(0);
    });

    it('verifies Phase 3 live MongoDB product, rate card, subscription revision, atomic deactivation, and daily forecast transactions', async () => {
      const { getIstBusinessDateString, addDaysToBusinessDate } = await import(
        '../src/utils/dateTime.ts'
      );
      const adminAgent = request.agent(app);
      await adminAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: superAdminEmail, password: superAdminPassword });

      const shopRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: `Phase3 Live ${uniqueSuffix}`,
          ownerName: 'Phase3 Owner',
          mobile: `9911${uniqueSuffix}`,
          email: `p3.${uniqueSuffix}@dairy.test`,
          address: '45 Milk Market',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: 'TempP3Password1!',
        });
      expect(shopRes.status).toBe(201);
      const shopId = new mongoose.Types.ObjectId(shopRes.body.data.shop._id);
      createdShopIds.push(shopId);
      createdUserIds.push(new mongoose.Types.ObjectId(shopRes.body.data.owner._id));
      createdSubscriptionIds.push(
        new mongoose.Types.ObjectId(shopRes.body.data.subscription._id)
      );

      const ownerAgent = request.agent(app);
      await ownerAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: `9911${uniqueSuffix}`, password: 'TempP3Password1!' });
      await ownerAgent
        .post('/api/auth/change-password')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          currentPassword: 'TempP3Password1!',
          newPassword: 'P3OwnerPassword2!',
        });

      const today = getIstBusinessDateString();
      const tomorrow = addDaysToBusinessDate(today, 1);

      const prodRes = await ownerAgent
        .post('/api/shop/products')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          name: 'A2 Gir Cow Milk',
          category: 'MILK',
          baseUnit: 'ML',
          displayUnit: 'LITRE',
          minimumQuantityBase: 500,
          quantityStepBase: 500,
          initialPricePaise: 9000,
        });
      expect(prodRes.status).toBe(201);
      const productId = prodRes.body.data.product._id;

      const custRes = await ownerAgent
        .post('/api/shop/customers')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live Sub Customer',
          mobile: `9922${uniqueSuffix}`,
          addressLine1: '120 Live Street',
        });
      expect(custRes.status).toBe(201);
      const customerId = custRes.body.data.customer._id;

      // Concurrent duplicate active subscription for same customer+product+shift -> only 1 succeeds
      const subAttempts = await Promise.all([
        ownerAgent
          .post(`/api/shop/customers/${customerId}/subscriptions`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            productId,
            quantityBase: 1000,
            frequency: 'DAILY',
            deliveryShift: 'MORNING',
            pricingMode: 'STANDARD_RATE',
            startDate: today,
          }),
        ownerAgent
          .post(`/api/shop/customers/${customerId}/subscriptions`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            productId,
            quantityBase: 1500,
            frequency: 'DAILY',
            deliveryShift: 'MORNING',
            pricingMode: 'STANDARD_RATE',
            startDate: today,
          }),
      ]);
      expect(subAttempts.filter((r) => r.status === 201)).toHaveLength(1);
      const createdSub = subAttempts.find((r) => r.status === 201)!;
      const subId = createdSub.body.data.subscription._id;

      // Update rate & subscription revision transactionally
      const rateRes = await ownerAgent
        .post(`/api/shop/products/${productId}/prices`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({ pricePaise: 9500, effectiveFromDate: tomorrow });
      expect(rateRes.status).toBe(201);

      const revRes = await ownerAgent
        .patch(`/api/shop/customer-subscriptions/${subId}`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({ effectiveFromDate: tomorrow, quantityBase: 1500 });
      expect(revRes.status).toBe(200);

      const forecastRes = await ownerAgent.get(
        `/api/shop/requirements/daily?date=${tomorrow}`
      );
      expect(forecastRes.status).toBe(200);
      expect(forecastRes.body.data.totalsByUnit).toEqual([
        expect.objectContaining({ baseUnit: 'ML', totalQuantityBase: 1500 }),
      ]);
    });

    it('verifies Phase 4 live MongoDB delivery generation, idempotency conflict race, optimistic version check, and transactional completion', async () => {
      const { getIstBusinessDateString } = await import('../src/utils/dateTime.ts');
      const adminAgent = request.agent(app);
      await adminAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: superAdminEmail, password: superAdminPassword });

      const shopRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: `Phase4 Live ${uniqueSuffix}`,
          ownerName: 'Phase4 Owner',
          mobile: `9955${uniqueSuffix}`,
          email: `p4.${uniqueSuffix}@dairy.test`,
          address: '88 Delivery Marg',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: 'TempP4Password1!',
        });
      expect(shopRes.status).toBe(201);
      const shopId = new mongoose.Types.ObjectId(shopRes.body.data.shop._id);
      createdShopIds.push(shopId);
      createdUserIds.push(new mongoose.Types.ObjectId(shopRes.body.data.owner._id));
      createdSubscriptionIds.push(
        new mongoose.Types.ObjectId(shopRes.body.data.subscription._id)
      );

      const ownerAgent = request.agent(app);
      await ownerAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: `9955${uniqueSuffix}`, password: 'TempP4Password1!' });
      await ownerAgent
        .post('/api/auth/change-password')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          currentPassword: 'TempP4Password1!',
          newPassword: 'P4OwnerPassword2!',
        });

      const today = getIstBusinessDateString();

      const prodRes = await ownerAgent
        .post('/api/shop/products')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          name: 'Buffalo Milk Live',
          category: 'MILK',
          baseUnit: 'ML',
          displayUnit: 'LITRE',
          minimumQuantityBase: 500,
          quantityStepBase: 500,
          initialPricePaise: 7000,
        });
      const productId = prodRes.body.data.product._id;

      const custRes = await ownerAgent
        .post('/api/shop/customers')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live Delivery Cust',
          mobile: `9966${uniqueSuffix}`,
          addressLine1: '10 Live Delivery Colony',
        });
      const customerId = custRes.body.data.customer._id;

      await ownerAgent
        .post(`/api/shop/customers/${customerId}/subscriptions`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          productId,
          quantityBase: 1000,
          frequency: 'DAILY',
          deliveryShift: 'MORNING',
          pricingMode: 'STANDARD_RATE',
          startDate: today,
        });

      const genRes = await ownerAgent
        .post('/api/shop/deliveries/generate')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          date: today,
          shift: 'ALL',
          operationId: `live-gen-${uniqueSuffix}`,
        });
      expect(genRes.status).toBe(200);
      expect(genRes.body.data.createdStopsCount).toBe(1);

      // Idempotency key conflict check
      const conflictRes = await ownerAgent
        .post('/api/shop/deliveries/generate')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          date: today,
          shift: 'MORNING',
          operationId: `live-gen-${uniqueSuffix}`,
        });
      expect(conflictRes.status).toBe(409);

      const listRes = await ownerAgent.get(`/api/shop/deliveries?date=${today}`);
      const stop = listRes.body.data.items[0];
      const completeRes = await ownerAgent
        .post(`/api/shop/deliveries/${stop._id}/complete`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          expectedVersion: stop.version,
          operationId: `live-complete-${uniqueSuffix}`,
        });
      expect(completeRes.status).toBe(200);
      expect(completeRes.body.data.stopStatus).toBe('DELIVERED');
    });

    it('verifies Phase 4.1 legacy ShopCounter/Customer recovery and full ₹60/L subscription-to-delivery workflow on real MongoDB transactions', async () => {
      const { getIstBusinessDateString } = await import('../src/utils/dateTime.ts');
      const adminAgent = request.agent(app);
      await adminAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: superAdminEmail, password: superAdminPassword });

      const shopRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: `Phase41 Live ${uniqueSuffix}`,
          ownerName: 'Phase41 Owner',
          mobile: `9977${uniqueSuffix}`,
          email: `p41.${uniqueSuffix}@dairy.test`,
          address: '41 Milk Marg',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: 'TempP41Password1!',
        });
      expect(shopRes.status).toBe(201);
      const shopId = new mongoose.Types.ObjectId(shopRes.body.data.shop._id);
      createdShopIds.push(shopId);
      createdUserIds.push(new mongoose.Types.ObjectId(shopRes.body.data.owner._id));
      createdSubscriptionIds.push(
        new mongoose.Types.ObjectId(shopRes.body.data.subscription._id)
      );

      const ownerAgent = request.agent(app);
      await ownerAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: `9977${uniqueSuffix}`, password: 'TempP41Password1!' });
      await ownerAgent
        .post('/api/auth/change-password')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          currentPassword: 'TempP41Password1!',
          newPassword: 'P41OwnerPassword2!',
        });

      const today = getIstBusinessDateString();

      const prodRes = await ownerAgent
        .post('/api/shop/products')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          name: 'Cow Milk 60',
          category: 'MILK',
          baseUnit: 'ML',
          displayUnit: 'LITRE',
          minimumQuantityBase: 500,
          quantityStepBase: 500,
          initialPricePaise: 6000,
        });
      expect(prodRes.status).toBe(201);
      const productId = prodRes.body.data.product._id;

      const custRes = await ownerAgent
        .post('/api/shop/customers')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live P41 Customer',
          mobile: `9988${uniqueSuffix}`,
          addressLine1: '41 Live Lane',
        });
      expect(custRes.status).toBe(201);
      const customerId = custRes.body.data.customer._id;

      // Simulate legacy Phase 2 MongoDB documents (null subscriptionVersion & missing subscriptionSeq)
      await CustomerModel.collection.updateOne(
        { _id: new mongoose.Types.ObjectId(customerId) },
        { $set: { subscriptionVersion: null } }
      );
      await ShopCounterModel.collection.updateOne(
        { shopId },
        { $unset: { subscriptionSeq: '' } }
      );

      const subMorn = await ownerAgent
        .post(`/api/shop/customers/${customerId}/subscriptions`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          productId,
          quantityBase: 500,
          frequency: 'DAILY',
          deliveryShift: 'MORNING',
          pricingMode: 'STANDARD_RATE',
          startDate: today,
          notes: 'N'.repeat(400),
        });
      expect(subMorn.status).toBe(201);
      expect(subMorn.body.data.subscription.subscriptionCode).toBe('SUB-0001');

      const subEve = await ownerAgent
        .post(`/api/shop/customers/${customerId}/subscriptions`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          productId,
          quantityBase: 1500,
          frequency: 'DAILY',
          deliveryShift: 'EVENING',
          pricingMode: 'STANDARD_RATE',
          startDate: today,
        });
      expect(subEve.status).toBe(201);
      expect(subEve.body.data.subscription.subscriptionCode).toBe('SUB-0002');

      const genRes = await ownerAgent
        .post('/api/shop/deliveries/generate')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          date: today,
          shift: 'ALL',
          operationId: `live-p41-gen-${uniqueSuffix}`,
        });
      expect(genRes.status).toBe(200);
      expect(genRes.body.data.createdStopsCount).toBe(2);

      const listRes = await ownerAgent.get(`/api/shop/deliveries?date=${today}`);
      expect(listRes.status).toBe(200);
      for (const stop of listRes.body.data.items) {
        const comp = await ownerAgent
          .post(`/api/shop/deliveries/${stop._id}/complete`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            expectedVersion: stop.version,
            operationId: `live-p41-comp-${stop._id}`,
          });
        expect(comp.status).toBe(200);
      }

      const histRes = await ownerAgent.get(
        `/api/shop/customers/${customerId}/deliveries?month=${today.slice(0, 7)}`
      );
      expect(histRes.status).toBe(200);
      expect(histRes.body.data.summary.totalActualAmountPaise).toBe(12000);
    });

    it('verifies Phase 5 live MongoDB vacation, quantity override concurrency, leave coverage, holiday reconciliation, and restoration transactions', async () => {
      const { addDaysToBusinessDate, getIstBusinessDateString } = await import(
        '../src/utils/dateTime.ts'
      );
      const adminAgent = request.agent(app);
      await adminAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: superAdminEmail, password: superAdminPassword });

      const shopRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: `Phase5 Live ${uniqueSuffix}`,
          ownerName: 'Phase5 Owner',
          mobile: `9991${uniqueSuffix}`,
          email: `p5.${uniqueSuffix}@dairy.test`,
          address: '55 Exception Marg',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: 'TempP5Password1!',
        });
      expect(shopRes.status).toBe(201);
      const shopId = new mongoose.Types.ObjectId(shopRes.body.data.shop._id);
      createdShopIds.push(shopId);
      createdUserIds.push(new mongoose.Types.ObjectId(shopRes.body.data.owner._id));
      createdSubscriptionIds.push(
        new mongoose.Types.ObjectId(shopRes.body.data.subscription._id)
      );

      const ownerAgent = request.agent(app);
      await ownerAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: `9991${uniqueSuffix}`, password: 'TempP5Password1!' });
      await ownerAgent
        .post('/api/auth/change-password')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          currentPassword: 'TempP5Password1!',
          newPassword: 'P5OwnerPassword2!',
        });

      const today = getIstBusinessDateString();
      const tomorrow = addDaysToBusinessDate(today, 1);
      const dayAfter = addDaysToBusinessDate(today, 2);

      const emp1Res = await ownerAgent
        .post('/api/shop/employees')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live Emp 1',
          mobile: `9992${uniqueSuffix}`,
          preferredShift: 'MORNING',
          generateTempPassword: true,
        });
      const emp2Res = await ownerAgent
        .post('/api/shop/employees')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live Emp 2',
          mobile: `9993${uniqueSuffix}`,
          preferredShift: 'MORNING',
          generateTempPassword: true,
        });
      const emp1Id = emp1Res.body.data.employee._id;
      const emp2Id = emp2Res.body.data.employee._id;

      const prodRes = await ownerAgent
        .post('/api/shop/products')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          name: 'Cow Milk Live P5',
          category: 'MILK',
          baseUnit: 'ML',
          displayUnit: 'LITRE',
          minimumQuantityBase: 500,
          quantityStepBase: 500,
          initialPricePaise: 6000,
        });
      const productId = prodRes.body.data.product._id;

      const custRes = await ownerAgent
        .post('/api/shop/customers')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live P5 Customer',
          mobile: `9994${uniqueSuffix}`,
          addressLine1: '55 Live Lane',
          assignedEmployeeId: emp1Id,
        });
      const customerId = custRes.body.data.customer._id;

      const subRes = await ownerAgent
        .post(`/api/shop/customers/${customerId}/subscriptions`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          productId,
          quantityBase: 1000,
          frequency: 'DAILY',
          deliveryShift: 'MORNING',
          pricingMode: 'STANDARD_RATE',
          startDate: today,
        });
      const subId = subRes.body.data.subscription._id;

      // Generate today's sheet
      await ownerAgent
        .post('/api/shop/deliveries/generate')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ date: today, shift: 'MORNING', operationId: `p5-gen-${uniqueSuffix}` });

      // Concurrent overlapping quantity overrides -> only 1 succeeds
      const ovAttempts = await Promise.all([
        ownerAgent
          .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            exceptionType: 'QUANTITY_OVERRIDE',
            customerSubscriptionId: subId,
            startDate: tomorrow,
            endDateInclusive: dayAfter,
            applicableShift: 'MORNING',
            overrideQuantityBase: 2000,
            reason: 'Guest visit A',
          }),
        ownerAgent
          .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            exceptionType: 'QUANTITY_OVERRIDE',
            customerSubscriptionId: subId,
            startDate: tomorrow,
            endDateInclusive: dayAfter,
            applicableShift: 'MORNING',
            overrideQuantityBase: 1500,
            reason: 'Guest visit B',
          }),
      ]);
      expect(ovAttempts.filter((r) => r.status === 201)).toHaveLength(1);
      expect(ovAttempts.filter((r) => r.status === 409)).toHaveLength(1);

      // Schedule today leave + single replacement & verify pending stop reassigned
      const leaveRes = await ownerAgent
        .post(`/api/shop/employees/${emp1Id}/leaves`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          startDate: today,
          endDateInclusive: today,
          applicableShift: 'MORNING',
          leaveType: 'EMERGENCY',
          replacementStrategy: 'SINGLE_EMPLOYEE',
          replacementEmployeeId: emp2Id,
          reason: 'Live integration leave',
        });
      expect(leaveRes.status).toBe(201);

      const deliveriesAfterLeave = await ownerAgent.get(`/api/shop/deliveries?date=${today}`);
      expect(deliveriesAfterLeave.body.data.items[0].assignedEmployeeId).toBe(emp2Id);

      // Schedule today holiday -> cancels pending item, then cancel holiday -> restores pending item without duplicates
      const holRes = await ownerAgent
        .post('/api/shop/holidays')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          holidayName: 'Live Closure',
          startDate: today,
          endDateInclusive: today,
          applicableShift: 'MORNING',
          reason: 'Live test',
        });
      expect(holRes.status).toBe(201);
      const holId = holRes.body.data.holiday._id;

      const itemsAfterHol = await DeliveryItemModel.find({ shopId, deliveryDate: today }).lean();
      expect(itemsAfterHol).toHaveLength(1);
      expect(itemsAfterHol[0].status).toBe('CANCELLED');

      const cancelHolRes = await ownerAgent
        .post(`/api/shop/holidays/${holId}/cancel`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({ reason: 'Opened again' });
      expect(cancelHolRes.status).toBe(200);

      const itemsAfterRestore = await DeliveryItemModel.find({ shopId, deliveryDate: today }).lean();
      expect(itemsAfterRestore).toHaveLength(1);
      expect(itemsAfterRestore[0].status).toBe('PENDING');
    });

    it('verifies Phase 5.1 live MongoDB concurrency locks for duplicate extras, overlapping holidays/leaves, mutual circular leaves, and completion-vs-vacation races', async () => {
      const { addDaysToBusinessDate, getIstBusinessDateString } = await import(
        '../src/utils/dateTime.ts'
      );
      const { CustomerDeliveryExceptionModel } = await import(
        '../src/models/CustomerDeliveryException.ts'
      );
      const { EmployeeLeaveModel } = await import('../src/models/EmployeeLeave.ts');
      const { ShopHolidayModel } = await import('../src/models/ShopHoliday.ts');

      const adminAgent = request.agent(app);
      await adminAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: superAdminEmail, password: superAdminPassword });

      const suffix2 = `${uniqueSuffix}B`;
      const shopRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: `Phase51 Live ${suffix2}`,
          ownerName: 'Phase51 Owner',
          mobile: `9995${uniqueSuffix}`,
          email: `p51.${uniqueSuffix}@dairy.test`,
          address: '51 Concurrency Rd',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: 'TempP51Password1!',
        });
      expect(shopRes.status).toBe(201);
      const shopId = new mongoose.Types.ObjectId(shopRes.body.data.shop._id);
      createdShopIds.push(shopId);
      createdUserIds.push(new mongoose.Types.ObjectId(shopRes.body.data.owner._id));
      createdSubscriptionIds.push(
        new mongoose.Types.ObjectId(shopRes.body.data.subscription._id)
      );

      const ownerAgent = request.agent(app);
      await ownerAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: `9995${uniqueSuffix}`, password: 'TempP51Password1!' });
      await ownerAgent
        .post('/api/auth/change-password')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          currentPassword: 'TempP51Password1!',
          newPassword: 'P51OwnerPassword2!',
        });

      const today = getIstBusinessDateString();
      const tomorrow = addDaysToBusinessDate(today, 1);

      const e1Res = await ownerAgent
        .post('/api/shop/employees')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live Race Emp 1',
          mobile: `9996${uniqueSuffix}`,
          preferredShift: 'MORNING',
          generateTempPassword: true,
        });
      const e2Res = await ownerAgent
        .post('/api/shop/employees')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live Race Emp 2',
          mobile: `9997${uniqueSuffix}`,
          preferredShift: 'MORNING',
          generateTempPassword: true,
        });
      const emp1Id = e1Res.body.data.employee._id;
      const emp2Id = e2Res.body.data.employee._id;

      const prodRes = await ownerAgent
        .post('/api/shop/products')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          name: 'Race Milk',
          category: 'MILK',
          baseUnit: 'ML',
          displayUnit: 'LITRE',
          minimumQuantityBase: 500,
          quantityStepBase: 500,
          initialPricePaise: 6000,
        });
      const productId = prodRes.body.data.product._id;

      const custRes = await ownerAgent
        .post('/api/shop/customers')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live Race Customer',
          mobile: `9998${uniqueSuffix}`,
          addressLine1: '51 Concurrency Lane',
          assignedEmployeeId: emp1Id,
        });
      const customerId = custRes.body.data.customer._id;

      await ownerAgent
        .post(`/api/shop/customers/${customerId}/subscriptions`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          productId,
          quantityBase: 1000,
          frequency: 'DAILY',
          deliveryShift: 'MORNING',
          pricingMode: 'STANDARD_RATE',
          startDate: today,
        });

      // 1. Concurrent Planned Extras (different operationIds) -> only 1 succeeds
      const extraAttempts = await Promise.all([
        ownerAgent
          .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            exceptionType: 'EXTRA_REQUIREMENT',
            productId,
            startDate: tomorrow,
            endDateInclusive: tomorrow,
            applicableShift: 'MORNING',
            extraQuantityBase: 500,
            recurrenceMode: 'SINGLE_DATE',
            reason: 'Extra A',
            operationId: `race-ex-a-${uniqueSuffix}`,
          }),
        ownerAgent
          .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            exceptionType: 'EXTRA_REQUIREMENT',
            productId,
            startDate: tomorrow,
            endDateInclusive: tomorrow,
            applicableShift: 'MORNING',
            extraQuantityBase: 1000,
            recurrenceMode: 'SINGLE_DATE',
            reason: 'Extra B',
            operationId: `race-ex-b-${uniqueSuffix}`,
          }),
      ]);
      expect(extraAttempts.filter((r) => r.status === 201)).toHaveLength(1);
      expect(extraAttempts.filter((r) => r.status === 409)).toHaveLength(1);
      expect(
        await CustomerDeliveryExceptionModel.countDocuments({
          shopId,
          exceptionType: 'EXTRA_REQUIREMENT',
          status: 'SCHEDULED',
        })
      ).toBe(1);

      // 2. Concurrent mutual circular employee leaves (emp1 -> emp2 AND emp2 -> emp1) -> ShopCounter leaveLockVersion ensures only 1 commits!
      const mutualLeaves = await Promise.all([
        ownerAgent
          .post(`/api/shop/employees/${emp1Id}/leaves`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            startDate: tomorrow,
            endDateInclusive: tomorrow,
            applicableShift: 'MORNING',
            replacementStrategy: 'SINGLE_EMPLOYEE',
            replacementEmployeeId: emp2Id,
            reason: 'Emp 1 off',
          }),
        ownerAgent
          .post(`/api/shop/employees/${emp2Id}/leaves`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            startDate: tomorrow,
            endDateInclusive: tomorrow,
            applicableShift: 'MORNING',
            replacementStrategy: 'SINGLE_EMPLOYEE',
            replacementEmployeeId: emp1Id,
            reason: 'Emp 2 off',
          }),
      ]);
      expect(mutualLeaves.filter((r) => r.status === 201)).toHaveLength(1);
      expect(mutualLeaves.filter((r) => r.status === 409)).toHaveLength(1);
      expect(
        await EmployeeLeaveModel.countDocuments({ shopId, status: 'SCHEDULED' })
      ).toBe(1);

      // 3. Concurrent overlapping Shop Holidays -> only 1 commits
      const holAttempts = await Promise.all([
        ownerAgent
          .post('/api/shop/holidays')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            holidayName: 'Holiday A',
            startDate: tomorrow,
            endDateInclusive: tomorrow,
            applicableShift: 'ALL_SHIFTS',
            reason: 'Race A',
          }),
        ownerAgent
          .post('/api/shop/holidays')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            holidayName: 'Holiday B',
            startDate: tomorrow,
            endDateInclusive: tomorrow,
            applicableShift: 'MORNING',
            reason: 'Race B',
          }),
      ]);
      expect(holAttempts.filter((r) => r.status === 201)).toHaveLength(1);
      expect(holAttempts.filter((r) => r.status === 409)).toHaveLength(1);
      expect(
        await ShopHolidayModel.countDocuments({ shopId, status: 'SCHEDULED' })
      ).toBe(1);

      // 4. Concurrent delivery completion vs same-day Vacation creation on today's stop
      await ownerAgent
        .post('/api/shop/deliveries/generate')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ date: today, shift: 'MORNING', operationId: `race-gen-${uniqueSuffix}` });

      const stopsToday = await ownerAgent.get(`/api/shop/deliveries?date=${today}`);
      const raceStop = stopsToday.body.data.items[0];

      const [compRace, vacRace] = await Promise.all([
        ownerAgent
          .post(`/api/shop/deliveries/${raceStop._id}/complete`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({ expectedVersion: raceStop.version }),
        ownerAgent
          .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            exceptionType: 'VACATION',
            startDate: today,
            endDateInclusive: today,
            applicableShift: 'MORNING',
            reason: 'Same-day vacation race',
          }),
      ]);

      // Both may succeed if completion won first (vacation still records, protected completed item untouched), OR completion gets 409 if vacation won first.
      expect([200, 409]).toContain(compRace.status);
      expect([201, 409]).toContain(vacRace.status);

      const finalItems = await DeliveryItemModel.find({
        shopId,
        deliveryDate: today,
      }).lean();
      expect(finalItems).toHaveLength(1);
      if (compRace.status === 200) {
        expect(finalItems[0].status).toBe('DELIVERED');
        expect(finalItems[0].actualAmountPaise).toBe(6000);
      } else {
        expect(finalItems[0].status).toBe('CANCELLED');
        expect(finalItems[0].actualAmountPaise).toBe(0);
      }
    });

    it('verifies Phase 6 live MongoDB replica-set billing atomicity, concurrent duplicate invoice & refund race safety, period close, and reconciliation', async () => {
      const adminAgent = request.agent(app);
      await adminAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: superAdminEmail, password: superAdminPassword })
        .expect(200);

      const ownerMobile = `9780${uniqueSuffix}`;
      const ownerPassword = `LiveP6Owner!${uniqueSuffix}`;
      const createShopRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: 'Live Phase6 Billing Dairy',
          ownerName: 'Live P6 Owner',
          mobile: ownerMobile,
          email: `p6owner.${uniqueSuffix}@dailydoodh.test`,
          address: '88 Financial Ave',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: ownerPassword,
        })
        .expect(201);

      const shopId = new mongoose.Types.ObjectId(createShopRes.body.data.shop._id);
      const ownerId = new mongoose.Types.ObjectId(createShopRes.body.data.owner._id);
      createdShopIds.push(shopId);
      createdUserIds.push(ownerId);
      createdSubscriptionIds.push(
        new mongoose.Types.ObjectId(createShopRes.body.data.subscription._id)
      );

      const ownerAgent = request.agent(app);
      await ownerAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: ownerMobile, password: ownerPassword })
        .expect(200);

      await ownerAgent
        .post('/api/auth/change-password')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          currentPassword: ownerPassword,
          newPassword: `LiveP6Strong!${uniqueSuffix}`,
        })
        .expect(200);

      const custRes = await ownerAgent
        .post('/api/shop/customers')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live Billing Customer',
          mobile: `9781${uniqueSuffix}`,
          addressLine1: '101 Ledger Street',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          preferredShift: 'MORNING',
        })
        .expect(201);
      const customerId = custRes.body.data.customer._id;

      const prodRes = await ownerAgent
        .post('/api/shop/products')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          name: 'Live Cow Milk',
          category: 'MILK',
          baseUnit: 'ML',
          displayUnit: 'LITRE',
          minimumQuantityBase: 500,
          quantityStepBase: 500,
          initialPricePaise: 6000,
        })
        .expect(201);
      const productId = prodRes.body.data.product._id;

      const todayIst = getIstBusinessDateString();
      const [curY, curM] = todayIst.slice(0, 7).split('-').map(Number);
      const prevTotal = curY * 12 + (curM - 1) - 1;
      const prevMonth = `${String(Math.floor(prevTotal / 12)).padStart(4, '0')}-${String(
        (((prevTotal % 12) + 12) % 12) + 1
      ).padStart(2, '0')}`;

      // Seed a completed previous-month delivery item directly inside isolated test DB
      const stop = await DeliveryStopModel.create({
        shopId,
        customerId,
        deliveryDate: `${prevMonth}-15`,
        deliveryShift: 'MORNING',
        customerNameSnapshot: 'Live Billing Customer',
        customerMobileSnapshot: `9781${uniqueSuffix}`,
        deliveryAddressSnapshot: '101 Ledger Street, Pune',
        status: 'DELIVERED',
        version: 1,
      });
      const deliveryItem = await DeliveryItemModel.create({
        shopId,
        deliveryStopId: stop._id,
        customerId,
        productId,
        deliveryDate: `${prevMonth}-15`,
        deliveryShift: 'MORNING',
        occurrenceKey: `live-p6-${prevMonth}-15`,
        sourceType: 'RECURRING_SUBSCRIPTION',
        productNameSnapshot: 'Live Cow Milk',
        baseUnitSnapshot: 'ML',
        displayUnitSnapshot: 'LITRE',
        pricingQuantityBaseSnapshot: 1000,
        pricingModeSnapshot: 'STANDARD_RATE',
        pricePaiseSnapshot: 6000,
        rateStatus: 'RESOLVED',
        scheduledQuantityBase: 2000,
        deliveredQuantityBase: 2000,
        actualAmountPaise: 12000,
        status: 'DELIVERED',
        billingLockStatus: 'UNLOCKED',
        version: 1,
        createdBy: ownerId,
        updatedBy: ownerId,
      });

      // 1. Concurrent duplicate REGULAR_MONTHLY invoice race -> strictly 1 succeeds, 1 fails with 409!
      const raceInv = await Promise.all([
        ownerAgent
          .post('/api/shop/invoices/generate')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            billingMonth: prevMonth,
            invoiceType: 'REGULAR_MONTHLY',
            operationId: `live-inv-a-${uniqueSuffix}`,
          }),
        ownerAgent
          .post('/api/shop/invoices/generate')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            billingMonth: prevMonth,
            invoiceType: 'REGULAR_MONTHLY',
            operationId: `live-inv-b-${uniqueSuffix}`,
          }),
      ]);
      expect(raceInv.filter((r) => r.status === 201)).toHaveLength(1);
      expect(raceInv.filter((r) => r.status === 409)).toHaveLength(1);

      const lockedItem = await DeliveryItemModel.findById(deliveryItem._id).lean();
      expect(lockedItem?.billingLockStatus).toBe('LOCKED');

      // 2. Overpayment ₹200 settles ₹120 invoice & creates ₹80 unapplied advance -> concurrent ₹80 refund race allows strictly 1 refund!
      await ownerAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId,
          amountPaise: 20000,
          paymentMethod: 'UPI',
          operationId: `live-pay-${uniqueSuffix}`,
        })
        .expect(201);

      const raceRefunds = await Promise.all([
        ownerAgent
          .post('/api/shop/customer-refunds')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            amountPaise: 8000,
            refundMethod: 'UPI',
            reason: 'Concurrent refund A',
            operationId: `live-ref-a-${uniqueSuffix}`,
          }),
        ownerAgent
          .post('/api/shop/customer-refunds')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            amountPaise: 8000,
            refundMethod: 'UPI',
            reason: 'Concurrent refund B',
            operationId: `live-ref-b-${uniqueSuffix}`,
          }),
      ]);
      expect(raceRefunds.filter((r) => r.status === 201)).toHaveLength(1);
      expect(raceRefunds.filter((r) => r.status === 409)).toHaveLength(1);

      // 3. Billing period close & reopen + reconciliation check (healthy === true)
      const closedPeriod = await ownerAgent
        .post(`/api/shop/billing-periods/${prevMonth}/close`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({ confirm: true, notes: 'Live close test' })
        .expect(200);
      expect(closedPeriod.body.data.billingPeriod.status).toBe('CLOSED');

      const reconRes = await ownerAgent
        .get('/api/shop/finance/reconciliation')
        .expect(200);
      expect(reconRes.body.data.healthy).toBe(true);
      expect(reconRes.body.data.summary.errorCount).toBe(0);
    });

    it('verifies Phase 6.1 live MongoDB replica-set concurrency safety across opening balances, individual vs bulk invoices, concurrent payments/advances/refunds/voids, period close vs posting, duplicate operationId, rollback, and reconciliation', async () => {
      const adminAgent = request.agent(app);
      await adminAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: superAdminEmail, password: superAdminPassword })
        .expect(200);

      const ownerMobile = `9790${uniqueSuffix}`;
      const ownerPassword = `LiveP61Owner!${uniqueSuffix}`;
      const shopRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: `Live Phase61 Dairy ${uniqueSuffix}`,
          ownerName: 'Live P61 Owner',
          mobile: ownerMobile,
          email: `p61owner.${uniqueSuffix}@dailydoodh.test`,
          address: '61 Transaction Ave',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: ownerPassword,
        })
        .expect(201);

      const shopId = new mongoose.Types.ObjectId(shopRes.body.data.shop._id);
      const ownerId = new mongoose.Types.ObjectId(shopRes.body.data.owner._id);
      createdShopIds.push(shopId);
      createdUserIds.push(ownerId);
      createdSubscriptionIds.push(
        new mongoose.Types.ObjectId(shopRes.body.data.subscription._id)
      );

      const ownerAgent = request.agent(app);
      await ownerAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: ownerMobile, password: ownerPassword })
        .expect(200);
      await ownerAgent
        .post('/api/auth/change-password')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          currentPassword: ownerPassword,
          newPassword: `LiveP61Strong!${uniqueSuffix}`,
        })
        .expect(200);

      const custRes = await ownerAgent
        .post('/api/shop/customers')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live P61 Customer',
          mobile: `9791${uniqueSuffix}`,
          addressLine1: '61 Concurrency Row',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          preferredShift: 'MORNING',
          openingBalanceType: 'ADVANCE',
          openingBalancePaise: 5000,
        })
        .expect(201);
      const customerId = custRes.body.data.customer._id;

      const prodRes = await ownerAgent
        .post('/api/shop/products')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          name: 'P61 Buffalo Milk',
          category: 'MILK',
          baseUnit: 'ML',
          displayUnit: 'LITRE',
          minimumQuantityBase: 500,
          quantityStepBase: 500,
          initialPricePaise: 7000,
        })
        .expect(201);
      const productId = prodRes.body.data.product._id;

      // 1. Concurrent opening balance initialization -> never duplicates ledger entries
      const initRaces = await Promise.all([
        ownerAgent
          .post('/api/shop/opening-balances/initialize')
          .set('X-Requested-With', 'DailyDoodh')
          .send({ confirm: true, operationId: `live-ob-1-${uniqueSuffix}` }),
        ownerAgent
          .post('/api/shop/opening-balances/initialize')
          .set('X-Requested-With', 'DailyDoodh')
          .send({ confirm: true, operationId: `live-ob-2-${uniqueSuffix}` }),
      ]);
      expect(initRaces.every((r) => [200, 409].includes(r.status))).toBe(true);
      const openingLedgerCount = await CustomerLedgerEntryModel.countDocuments({
        shopId,
        customerId,
        sourceType: 'OPENING_BALANCE',
      });
      expect(openingLedgerCount).toBe(1);

      const todayIst = getIstBusinessDateString();
      const [curY, curM] = todayIst.slice(0, 7).split('-').map(Number);
      const prevTotal = curY * 12 + (curM - 1) - 1;
      const prevMonth = `${String(Math.floor(prevTotal / 12)).padStart(4, '0')}-${String(
        (((prevTotal % 12) + 12) % 12) + 1
      ).padStart(2, '0')}`;

      const stop = await DeliveryStopModel.create({
        shopId,
        customerId,
        deliveryDate: `${prevMonth}-15`,
        deliveryShift: 'MORNING',
        customerNameSnapshot: 'Live P61 Customer',
        customerMobileSnapshot: `9791${uniqueSuffix}`,
        deliveryAddressSnapshot: '61 Concurrency Row, Pune',
        status: 'DELIVERED',
        version: 1,
      });
      await DeliveryItemModel.create({
        shopId,
        deliveryStopId: stop._id,
        customerId,
        productId,
        deliveryDate: `${prevMonth}-15`,
        deliveryShift: 'MORNING',
        occurrenceKey: `live-p61-${prevMonth}-15`,
        sourceType: 'RECURRING_SUBSCRIPTION',
        productNameSnapshot: 'P61 Buffalo Milk',
        baseUnitSnapshot: 'ML',
        displayUnitSnapshot: 'LITRE',
        pricingQuantityBaseSnapshot: 1000,
        pricingModeSnapshot: 'STANDARD_RATE',
        pricePaiseSnapshot: 7000,
        rateStatus: 'RESOLVED',
        scheduledQuantityBase: 2000,
        deliveredQuantityBase: 2000,
        actualAmountPaise: 14000,
        status: 'DELIVERED',
        billingLockStatus: 'UNLOCKED',
        lockedInvoiceId: null,
        version: 1,
        createdBy: ownerId,
        updatedBy: ownerId,
      });

      // 2. Concurrent individual vs bulk invoice generation -> strictly 1 invoice generated for the month
      await Promise.all([
        ownerAgent
          .post('/api/shop/invoices/generate')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            billingMonth: prevMonth,
            invoiceType: 'REGULAR_MONTHLY',
            operationId: `live-p61-ind-${uniqueSuffix}`,
          }),
        ownerAgent
          .post('/api/shop/invoices/bulk-generate')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            billingMonth: prevMonth,
            operationId: `live-p61-bulk-${uniqueSuffix}`,
          }),
      ]);
      const postedInvoices = await InvoiceModel.find({
        shopId,
        customerId,
        billingMonth: prevMonth,
        invoiceStatus: 'POSTED',
      }).lean();
      expect(postedInvoices).toHaveLength(1);
      const invId = String(postedInvoices[0]._id);

      // ₹50 opening advance applied automatically leaving ₹90 balance due on ₹140 invoice
      // 3. Concurrent payment recording with duplicate operationId + concurrent separate payment
      const dupPayOp = `live-p61-dup-pay-${uniqueSuffix}`;
      const [dupA, dupB] = await Promise.all([
        ownerAgent
          .post('/api/shop/payments')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            amountPaise: 9000,
            paymentMethod: 'UPI',
            referenceNumber: 'UTR-LIVE-61',
            operationId: dupPayOp,
          }),
        ownerAgent
          .post('/api/shop/payments')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            amountPaise: 9000,
            paymentMethod: 'UPI',
            referenceNumber: 'UTR-LIVE-61',
            operationId: dupPayOp,
          }),
      ]);
      expect(dupA.status === 201 || dupB.status === 201).toBe(true);
      expect(
        await CustomerPaymentModel.countDocuments({
          shopId,
          customerId,
          operationId: dupPayOp,
        })
      ).toBe(1);

      // 4. Concurrent invoice void vs payment allocation/reversal race -> reconciliation stays healthy
      const payDocs = await CustomerPaymentModel.find({ shopId, customerId }).lean();
      const payId = String(payDocs[0]._id);
      await Promise.all([
        ownerAgent
          .post(`/api/shop/invoices/${invId}/void`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({ expectedVersion: 1, reason: 'Race void check', confirm: true }),
        ownerAgent
          .post(`/api/shop/payments/${payId}/unallocate`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            expectedVersion: 1,
            confirm: true,
            reason: 'Race unallocate check',
            operationId: `live-unalloc-${uniqueSuffix}`,
          }),
      ]);

      // 5. Final read-only financial reconciliation after concurrent mutations must report zero errors
      const reconRes = await ownerAgent
        .get('/api/shop/finance/reconciliation')
        .expect(200);
      expect(reconRes.body.data.healthy).toBe(true);
      expect(reconRes.body.data.summary.errorCount).toBe(0);
    });

    it('verifies Phase 6.2 all remaining live MongoDB concurrency, lock serialization, rollback, audit atomicity, and reconciliation scenarios', async () => {
      const { runFinancialTransaction } = await import(
        '../src/services/financialCoreService.ts'
      );
      const adminAgent = request.agent(app);
      await adminAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: superAdminEmail, password: superAdminPassword })
        .expect(200);

      const ownerMobile = `9795${uniqueSuffix}`;
      const ownerPassword = `LiveP62Owner!${uniqueSuffix}`;
      const shopRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: `Live Phase62 Dairy ${uniqueSuffix}`,
          ownerName: 'Live P62 Owner',
          mobile: ownerMobile,
          email: `p62owner.${uniqueSuffix}@dailydoodh.test`,
          address: '62 Verification Marg',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: ownerPassword,
        })
        .expect(201);

      const shopId = new mongoose.Types.ObjectId(shopRes.body.data.shop._id);
      const ownerId = new mongoose.Types.ObjectId(shopRes.body.data.owner._id);
      createdShopIds.push(shopId);
      createdUserIds.push(ownerId);
      createdSubscriptionIds.push(
        new mongoose.Types.ObjectId(shopRes.body.data.subscription._id)
      );

      const ownerAgent = request.agent(app);
      await ownerAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: ownerMobile, password: ownerPassword })
        .expect(200);
      await ownerAgent
        .post('/api/auth/change-password')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          currentPassword: ownerPassword,
          newPassword: `LiveP62Strong!${uniqueSuffix}`,
        })
        .expect(200);

      const empRes = await ownerAgent
        .post('/api/shop/employees')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live P62 Rider',
          mobile: `9796${uniqueSuffix}`,
          preferredShift: 'MORNING',
          generateTempPassword: true,
        })
        .expect(201);
      const empId = empRes.body.data.employee._id;

      const custRes = await ownerAgent
        .post('/api/shop/customers')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live P62 Customer',
          mobile: `9797${uniqueSuffix}`,
          addressLine1: '62 Audit Row',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          preferredShift: 'MORNING',
          assignedEmployeeId: empId,
        })
        .expect(201);
      const customerId = custRes.body.data.customer._id;

      const prodRes = await ownerAgent
        .post('/api/shop/products')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          name: 'P62 Cow Milk',
          category: 'MILK',
          baseUnit: 'ML',
          displayUnit: 'LITRE',
          minimumQuantityBase: 500,
          quantityStepBase: 500,
          initialPricePaise: 6000,
        })
        .expect(201);
      const productId = prodRes.body.data.product._id;

      const todayIst = getIstBusinessDateString();
      const [curY, curM] = todayIst.slice(0, 7).split('-').map(Number);
      const prevTotal = curY * 12 + (curM - 1) - 1;
      const prevMonth = `${String(Math.floor(prevTotal / 12)).padStart(4, '0')}-${String(
        (((prevTotal % 12) + 12) % 12) + 1
      ).padStart(2, '0')}`;
      const twoPrevTotal = prevTotal - 1;
      const twoPrevMonth = `${String(Math.floor(twoPrevTotal / 12)).padStart(4, '0')}-${String(
        (((twoPrevTotal % 12) + 12) % 12) + 1
      ).padStart(2, '0')}`;

      const mkDeliveredItem = async (date: string, suffix: string, amt = 6000) => {
        const s = await DeliveryStopModel.create({
          shopId,
          customerId,
          deliveryDate: date,
          deliveryShift: 'MORNING',
          assignedEmployeeId: empId,
          customerNameSnapshot: 'Live P62 Customer',
          customerMobileSnapshot: `9797${uniqueSuffix}`,
          deliveryAddressSnapshot: '62 Audit Row, Pune',
          status: 'DELIVERED',
          version: 1,
        });
        const it = await DeliveryItemModel.create({
          shopId,
          deliveryStopId: s._id,
          customerId,
          productId,
          deliveryDate: date,
          deliveryShift: 'MORNING',
          occurrenceKey: `p62-${suffix}-${date}`,
          sourceType: 'RECURRING_SUBSCRIPTION',
          productNameSnapshot: 'P62 Cow Milk',
          baseUnitSnapshot: 'ML',
          displayUnitSnapshot: 'LITRE',
          pricingQuantityBaseSnapshot: 1000,
          pricingModeSnapshot: 'STANDARD_RATE',
          pricePaiseSnapshot: 6000,
          rateStatus: 'RESOLVED',
          scheduledQuantityBase: 1000,
          deliveredQuantityBase: 1000,
          actualAmountPaise: amt,
          status: 'DELIVERED',
          billingLockStatus: 'UNLOCKED',
          lockedInvoiceId: null,
          version: 1,
          createdBy: ownerId,
          updatedBy: ownerId,
        });
        return { stop: s, item: it };
      };

      const { item: prevItem1 } = await mkDeliveredItem(`${prevMonth}-05`, 'm1-a', 10000);
      await mkDeliveredItem(`${prevMonth}-10`, 'm1-b', 10000);
      await mkDeliveredItem(`${twoPrevMonth}-05`, 'm2-a', 10000);

      // Post regular monthly invoice for twoPrevMonth first (₹100)
      const invTwoPrev = await ownerAgent
        .post('/api/shop/invoices/generate')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId,
          billingMonth: twoPrevMonth,
          invoiceType: 'REGULAR_MONTHLY',
          operationId: `p62-inv-2m-${uniqueSuffix}`,
        })
        .expect(201);
      const invTwoPrevId = invTwoPrev.body.data.invoice._id;

      // Concurrent payments allocating to the same ₹100 invoice -> total active allocations strictly == ₹100
      const [payRace1, payRace2] = await Promise.all([
        ownerAgent
          .post('/api/shop/payments')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            amountPaise: 10000,
            paymentMethod: 'UPI',
            operationId: `p62-pay-race1-${uniqueSuffix}`,
          }),
        ownerAgent
          .post('/api/shop/payments')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            amountPaise: 10000,
            paymentMethod: 'CASH',
            operationId: `p62-pay-race2-${uniqueSuffix}`,
          }),
      ]);
      expect(payRace1.status).toBe(201);
      expect(payRace2.status).toBe(201);
      const allocsOnInvTwoPrev = await PaymentAllocationModel.find({
        shopId,
        targetType: 'INVOICE',
        targetId: invTwoPrevId,
        allocationStatus: 'ACTIVE',
      }).lean();
      expect(
        allocsOnInvTwoPrev.reduce(
          (s, a) => s + Number(a.allocatedAmountPaise ?? 0),
          0
        )
      ).toBe(10000);

      // Add a 2nd ₹60 advance so we have two credit sources (₹100 + ₹60 = ₹160) -> concurrent multi-source refund race
      await ownerAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId,
          amountPaise: 6000,
          paymentMethod: 'CASH',
          operationId: `p62-pay-src2-${uniqueSuffix}`,
        })
        .expect(201);

      const multiRefundRace = await Promise.all([
        ownerAgent
          .post('/api/shop/customer-refunds')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            amountPaise: 14000,
            refundMethod: 'UPI',
            reason: 'Multi-source refund race A',
            operationId: `p62-mref-a-${uniqueSuffix}`,
          }),
        ownerAgent
          .post('/api/shop/customer-refunds')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            amountPaise: 14000,
            refundMethod: 'UPI',
            reason: 'Multi-source refund race B',
            operationId: `p62-mref-b-${uniqueSuffix}`,
          }),
      ]);
      expect(multiRefundRace.filter((r) => r.status === 201)).toHaveLength(1);
      expect(multiRefundRace.filter((r) => r.status === 409)).toHaveLength(1);

      // Concurrent payment reversal vs refund race on a dedicated advance payment
      const advPayForRevRace = await ownerAgent
        .post('/api/shop/payments')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          customerId,
          amountPaise: 5000,
          paymentMethod: 'CASH',
          operationId: `p62-adv-rev-seed-${uniqueSuffix}`,
        })
        .expect(201);
      const advPayId = advPayForRevRace.body.data.payment._id;

      await Promise.all([
        ownerAgent
          .post(`/api/shop/payments/${advPayId}/reverse`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            expectedVersion: 1,
            confirm: true,
            reason: 'Reverse vs refund race',
            operationId: `p62-rev-race-${uniqueSuffix}`,
          }),
        ownerAgent
          .post('/api/shop/customer-refunds')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            amountPaise: 5000,
            sourceCreditType: 'PAYMENT',
            sourceCreditId: advPayId,
            refundMethod: 'CASH',
            reason: 'Refund vs reverse race',
            operationId: `p62-ref-vs-rev-${uniqueSuffix}`,
          }),
      ]);

      // Concurrent invoice posting & delivery correction (plus competing advance application)
      const [invPrevRace, corrRace] = await Promise.all([
        ownerAgent
          .post('/api/shop/invoices/generate')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            billingMonth: prevMonth,
            invoiceType: 'REGULAR_MONTHLY',
            operationId: `p62-inv-corr-race-${uniqueSuffix}`,
          }),
        ownerAgent
          .post(`/api/shop/delivery-items/${String(prevItem1._id)}/correct`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            status: 'DELIVERED',
            deliveredQuantityBase: 2000,
            expectedVersion: prevItem1.version,
            reason: 'Correction vs invoice race',
            operationId: `p62-corr-race-${uniqueSuffix}`,
          }),
      ]);
      expect([201, 409]).toContain(invPrevRace.status);
      expect([200, 409]).toContain(corrRace.status);

      const prevRegular = await InvoiceModel.findOne({
        shopId,
        customerId,
        billingMonth: prevMonth,
        invoiceType: 'REGULAR_MONTHLY',
        invoiceStatus: 'POSTED',
      }).lean();
      if (!prevRegular) {
        await ownerAgent
          .post('/api/shop/invoices/generate')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            billingMonth: prevMonth,
            invoiceType: 'REGULAR_MONTHLY',
            operationId: `p62-inv-ensure-${uniqueSuffix}`,
          })
          .expect(201);
      }

      // Concurrent duplicate delivery-source supplemental billing, delivery reset/undo, & holiday exception reconciliation
      const { item: suppItem } = await mkDeliveredItem(`${prevMonth}-20`, 'm1-supp', 6000);
      const suppRace = await Promise.all([
        ownerAgent
          .post('/api/shop/invoices/generate')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            billingMonth: prevMonth,
            invoiceType: 'SUPPLEMENTAL',
            operationId: `p62-supp-a-${uniqueSuffix}`,
          }),
        ownerAgent
          .post('/api/shop/invoices/generate')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            billingMonth: prevMonth,
            invoiceType: 'SUPPLEMENTAL',
            operationId: `p62-supp-b-${uniqueSuffix}`,
          }),
        ownerAgent
          .post(`/api/shop/delivery-items/${String(suppItem._id)}/correct`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            status: 'PENDING',
            expectedVersion: 1,
            reason: 'Undo/reset to pending vs supplemental race',
            operationId: `p62-undo-race-${uniqueSuffix}`,
          }),
        ownerAgent
          .post('/api/shop/holidays')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            holidayName: 'Backdated holiday race',
            startDate: `${prevMonth}-20`,
            endDateInclusive: `${prevMonth}-20`,
            applicableShift: 'MORNING',
            reason: 'Operational exception reconciliation race',
          }),
      ]);
      expect(suppRace.slice(0, 2).filter((r) => r.status === 201).length).toBeLessThanOrEqual(1);
      expect(
        await InvoiceDeliverySourceModel.countDocuments({
          shopId,
          deliveryItemId: suppItem._id,
          sourceStatus: 'ACTIVE',
        })
      ).toBeLessThanOrEqual(1);

      // Concurrent billing period close vs supplemental invoice posting
      await mkDeliveredItem(`${prevMonth}-22`, 'm1-close', 6000);
      await Promise.all([
        ownerAgent
          .post(`/api/shop/billing-periods/${prevMonth}/close`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({ confirm: true, notes: 'Close race' }),
        ownerAgent
          .post('/api/shop/invoices/generate')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            customerId,
            billingMonth: prevMonth,
            invoiceType: 'SUPPLEMENTAL',
            operationId: `p62-close-vs-inv-${uniqueSuffix}`,
          }),
      ]);

      // Concurrent duplicate operationId on expense creation
      const catInit = await ownerAgent
        .post('/api/shop/expense-categories/initialize-defaults')
        .set('X-Requested-With', 'DailyDoodh')
        .expect(200);
      const catId = String(catInit.body.data.items[0]._id);

      const dupExpOp = `p62-dup-exp-${uniqueSuffix}`;
      await Promise.all([
        ownerAgent
          .post('/api/shop/expenses')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            expenseCategoryId: catId,
            amountPaise: 50000,
            paymentMethod: 'CASH',
            vendorName: 'Dairy Co',
            operationId: dupExpOp,
          }),
        ownerAgent
          .post('/api/shop/expenses')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            expenseCategoryId: catId,
            amountPaise: 50000,
            paymentMethod: 'CASH',
            vendorName: 'Dairy Co',
            operationId: dupExpOp,
          }),
      ]);
      expect(
        await ExpenseModel.countDocuments({ shopId, operationId: dupExpOp })
      ).toBe(1);

      // Transaction rollback on failure after partial writes inside runFinancialTransaction
      const beforeLedgerCount = await CustomerLedgerEntryModel.countDocuments({ shopId });
      await expect(
        runFinancialTransaction(async (session) => {
          await CustomerLedgerEntryModel.create(
            [
              {
                shopId,
                customerId,
                entryNumber: `ROLLBACK-${uniqueSuffix}`,
                entryType: 'DEBIT_ADJUSTMENT',
                direction: 'DEBIT',
                amountPaise: 12345,
                currency: 'INR',
                businessDate: todayIst,
                postedAt: new Date(),
                sourceType: 'ADJUSTMENT',
                sourceId: new mongoose.Types.ObjectId(),
                description: 'Should roll back',
                createdBy: ownerId,
              },
            ],
            { session }
          );
          throw new Error('INJECTED_MID_TX_ABORT');
        })
      ).rejects.toThrow('INJECTED_MID_TX_ABORT');
      expect(
        await CustomerLedgerEntryModel.countDocuments({ shopId })
      ).toBe(beforeLedgerCount);

      // Final read-only financial reconciliation after all concurrent tests & rollback -> 0 errors!
      const finalRecon = await ownerAgent
        .get('/api/shop/finance/reconciliation')
        .expect(200);
      expect(finalRecon.body.data.healthy).toBe(true);
      expect(finalRecon.body.data.summary.errorCount).toBe(0);
    });

    it('verifies Phase 8.13 live MongoDB pickup confirmation concurrency, hybrid occurrence generation, invoice locking, duplicate billing prevention, and transaction rollback', async () => {
      const { env } = await import('../src/config/env.ts');
      const { runCapacityTransaction } = await import(
        '../src/services/shopCounterService.ts'
      );

      const adminAgent = request.agent(app);
      await adminAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: superAdminEmail, password: superAdminPassword })
        .expect(200);

      const ownerMobile = `9780${uniqueSuffix}`;
      const ownerPassword = `LiveP813Owner!${uniqueSuffix}`;
      const shopRes = await adminAgent
        .post('/api/admin/shops')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          shopName: `Live Phase813 Dairy ${uniqueSuffix}`,
          ownerName: 'Live P813 Owner',
          mobile: ownerMobile,
          email: `p813owner.${uniqueSuffix}@dailydoodh.test`,
          address: '813 Store Pickup Plaza',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          initialPassword: ownerPassword,
        })
        .expect(201);

      const shopId = new mongoose.Types.ObjectId(shopRes.body.data.shop._id);
      const ownerId = new mongoose.Types.ObjectId(shopRes.body.data.owner._id);
      createdShopIds.push(shopId);
      createdUserIds.push(ownerId);
      createdSubscriptionIds.push(
        new mongoose.Types.ObjectId(shopRes.body.data.subscription._id)
      );

      const ownerAgent = request.agent(app);
      await ownerAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: ownerMobile, password: ownerPassword })
        .expect(200);
      await ownerAgent
        .post('/api/auth/change-password')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          currentPassword: ownerPassword,
          newPassword: `LiveP813Strong!${uniqueSuffix}`,
        })
        .expect(200);

      const todayIst = getIstBusinessDateString();
      const [curY, curM] = todayIst.slice(0, 7).split('-').map(Number);
      const prevTotal = curY * 12 + (curM - 1) - 1;
      const prevMonth = `${String(Math.floor(prevTotal / 12)).padStart(4, '0')}-${String(
        (((prevTotal % 12) + 12) % 12) + 1
      ).padStart(2, '0')}`;
      const monthStart = `${prevMonth}-01`;

      // Choose 2 deterministic dates in prevMonth with distinct weekdays
      const pickupWeekday = getWeekdayForBusinessDate(`${prevMonth}-05`);
      const prevPickupDate = `${prevMonth}-05`;
      let prevHomeDate = `${prevMonth}-06`;
      for (let day = 6; day <= 15; day += 1) {
        const candidate = `${prevMonth}-${String(day).padStart(2, '0')}`;
        if (getWeekdayForBusinessDate(candidate) !== pickupWeekday) {
          prevHomeDate = candidate;
          break;
        }
      }

      // Create Route, Home Rider, and Pickup Counter Staff
      const routeRes = await ownerAgent
        .post('/api/shop/routes')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          routeName: `Route 813-${uniqueSuffix}`,
          locality: 'Pickup Sector',
        })
        .expect(201);
      const routeId = routeRes.body.data.route._id;

      const riderRes = await ownerAgent
        .post('/api/shop/employees')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live P813 Rider',
          mobile: `9781${uniqueSuffix}`,
          preferredShift: 'MORNING',
          assignedRouteIds: [routeId],
          generateTempPassword: true,
        })
        .expect(201);
      const riderId = riderRes.body.data.employee._id;

      const counterMobile = `9782${uniqueSuffix}`;
      const counterTempPass = `CounterInit!${uniqueSuffix}`;
      const counterRes = await ownerAgent
        .post('/api/shop/employees')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live P813 Counter',
          mobile: counterMobile,
          preferredShift: 'MORNING',
          temporaryPassword: counterTempPass,
        })
        .expect(201);
      const counterId = counterRes.body.data.employee._id;

      // Grant store-pickup-only permissions to counter employee
      await ownerAgent
        .patch(`/api/shop/employees/${counterId}/permissions`)
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          canHandleHomeDelivery: false,
          canHandleStorePickup: true,
          canViewPickupQueue: true,
          canConfirmStorePickup: true,
          canAdjustPickupQuantity: true,
          canAddExtraPickupItems: true,
          canMarkPickupNotCollected: true,
        })
        .expect(200);

      const counterAgent = request.agent(app);
      await counterAgent
        .post('/api/auth/login')
        .set('X-Requested-With', 'DailyDoodh')
        .send({ identifier: counterMobile, password: counterTempPass })
        .expect(200);
      await counterAgent
        .post('/api/auth/change-password')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          currentPassword: counterTempPass,
          newPassword: `LiveP813Counter!${uniqueSuffix}`,
        })
        .expect(200);

      const custRes = await ownerAgent
        .post('/api/shop/customers')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          fullName: 'Live P813 Hybrid Customer',
          mobile: `9783${uniqueSuffix}`,
          addressLine1: '813 Counter Road',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          preferredShift: 'MORNING',
          routeId,
          assignedEmployeeId: riderId,
          customerSince: monthStart,
        })
        .expect(201);
      const customerId = custRes.body.data.customer._id;

      const prodRes = await ownerAgent
        .post('/api/shop/products')
        .set('X-Requested-With', 'DailyDoodh')
        .send({
          name: 'P813 Buffalo Milk',
          category: 'MILK',
          baseUnit: 'ML',
          displayUnit: 'LITRE',
          minimumQuantityBase: 500,
          quantityStepBase: 500,
          initialPricePaise: 6000,
          initialPriceEffectiveFromDate: monthStart,
        })
        .expect(201);
      const productId = prodRes.body.data.product._id;

      const prevEnvFlag = env.enableStorePickupSubscriptions;
      try {
        // Confirm default activation gating rejects HYBRID / STORE_PICKUP when flags are false
        await ownerAgent
          .post(`/api/shop/customers/${customerId}/subscriptions`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            productId,
            quantityBase: 1000,
            frequency: 'DAILY',
            deliveryShift: 'MORNING',
            fulfilmentMode: 'HYBRID',
            hybridFulfilmentSchedule: {
              defaultMode: 'HOME_DELIVERY',
              weekdayModes: { [pickupWeekday]: 'STORE_PICKUP' },
            },
            pricingMode: 'STANDARD_RATE',
            startDate: monthStart,
          })
          .expect(409);

        // Temporarily opt-in isolated test shop only inside try/finally
        (env as { enableStorePickupSubscriptions: boolean }).enableStorePickupSubscriptions =
          true;
        await ShopModel.updateOne(
          { _id: shopId },
          {
            $set: {
              storePickupSettings: {
                enabled: true,
                morningPickupEnabled: true,
                eveningPickupEnabled: true,
                morningPickupWindow: '06:00-09:00',
              },
            },
          }
        );

        // 1. Hybrid occurrence generation: concrete HOME_DELIVERY / STORE_PICKUP resolution + temporary override
        const subRes = await ownerAgent
          .post(`/api/shop/customers/${customerId}/subscriptions`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            productId,
            quantityBase: 1000,
            frequency: 'DAILY',
            deliveryShift: 'MORNING',
            fulfilmentMode: 'HYBRID',
            hybridFulfilmentSchedule: {
              defaultMode: 'HOME_DELIVERY',
              weekdayModes: { [pickupWeekday]: 'STORE_PICKUP' },
            },
            pricingMode: 'STANDARD_RATE',
            startDate: monthStart,
          })
          .expect(201);
        const subId = subRes.body.data.subscription._id;
        expect(subRes.body.data.subscription.fulfilmentMode).toBe('HYBRID');

        // Generate occurrences on prevPickupDate & prevHomeDate
        await ownerAgent
          .post('/api/shop/pickups/generate')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            date: prevPickupDate,
            shift: 'MORNING',
            operationId: `p813-gen-pu-${uniqueSuffix}`,
          })
          .expect(200);

        await ownerAgent
          .post('/api/shop/deliveries/generate')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            date: prevHomeDate,
            shift: 'MORNING',
            allowHistoricalBackfill: true,
            operationId: `p813-gen-hd-${uniqueSuffix}`,
          })
          .expect(200);

        // Add temporary FULFILMENT_OVERRIDE on todayIst -> STORE_PICKUP so we also test today's concurrent pickup confirmation
        const tomorrowIst = addDaysToBusinessDate(todayIst, 1);
        await ownerAgent
          .post(`/api/shop/customers/${customerId}/delivery-exceptions`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            exceptionType: 'FULFILMENT_OVERRIDE',
            scopeType: 'SPECIFIC_SUBSCRIPTION',
            customerSubscriptionId: subId,
            startDate: todayIst,
            endDateInclusive: tomorrowIst,
            applicableShift: 'MORNING',
            overrideFulfilmentMode: 'STORE_PICKUP',
            reason: 'Live hybrid temporary override verification',
          })
          .expect(201);

        const previewRes = await ownerAgent
          .post(`/api/shop/customers/${customerId}/fulfilment-preview`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            subscriptionId: subId,
            productId,
            frequency: 'DAILY',
            deliveryShift: 'MORNING',
            fulfilmentMode: 'HYBRID',
            hybridFulfilmentSchedule: {
              defaultMode: 'HOME_DELIVERY',
              weekdayModes: { [pickupWeekday]: 'STORE_PICKUP' },
            },
            startDate: todayIst,
            days: 2,
          })
          .expect(200);
        expect(previewRes.body.data.entries[0].fulfilmentMode).toBe('STORE_PICKUP');
        expect(previewRes.body.data.entries[0].source).toBe('TEMPORARY_OVERRIDE');

        await counterAgent
          .post('/api/employee/pickups/prepare-today')
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            date: todayIst,
            shift: 'MORNING',
            operationId: `p813-emp-prep-${uniqueSuffix}`,
          })
          .expect(200);

        const allGeneratedItems = await DeliveryItemModel.find({
          shopId,
          customerId,
        }).lean();
        expect(allGeneratedItems.length).toBe(3);
        for (const it of allGeneratedItems) {
          expect(['HOME_DELIVERY', 'STORE_PICKUP']).toContain(it.fulfilmentMode);
        }

        const prevPickupItem = allGeneratedItems.find(
          (i) => i.deliveryDate === prevPickupDate
        )!;
        const prevHomeItem = allGeneratedItems.find(
          (i) => i.deliveryDate === prevHomeDate
        )!;
        const todayPickupItem = allGeneratedItems.find(
          (i) => i.deliveryDate === todayIst
        )!;
        expect(prevPickupItem.fulfilmentMode).toBe('STORE_PICKUP');
        expect(prevHomeItem.fulfilmentMode).toBe('HOME_DELIVERY');
        expect(todayPickupItem.fulfilmentMode).toBe('STORE_PICKUP');

        // Verify DeliveryStop uniqueness per (shopId, customerId, deliveryDate, deliveryShift)
        expect(
          await DeliveryStopModel.countDocuments({
            shopId,
            customerId,
            deliveryDate: todayIst,
            deliveryShift: 'MORNING',
          })
        ).toBe(1);

        // 2. Pickup confirmation concurrency + idempotent replay on todayPickupItem
        const confirmWinOp = `p813-confirm-win-${uniqueSuffix}`;
        const [confirmRaceA, confirmRaceB] = await Promise.all([
          counterAgent
            .post(`/api/employee/pickups/items/${String(todayPickupItem._id)}/confirm`)
            .set('X-Requested-With', 'DailyDoodh')
            .send({
              actualQuantityBase: 1000,
              extraQuantityBase: 500,
              expectedVersion: todayPickupItem.version,
              operationId: confirmWinOp,
            }),
          counterAgent
            .post(`/api/employee/pickups/items/${String(todayPickupItem._id)}/confirm`)
            .set('X-Requested-With', 'DailyDoodh')
            .send({
              actualQuantityBase: 500,
              expectedVersion: todayPickupItem.version,
              operationId: `p813-confirm-lose-${uniqueSuffix}`,
            }),
        ]);
        const confirmStatuses = [confirmRaceA.status, confirmRaceB.status].sort();
        expect(confirmStatuses).toEqual([200, 409]);

        // Replaying the winning confirmation operationId returns idempotent response without double counting
        if (confirmRaceA.status === 200) {
          const replayRes = await counterAgent
            .post(`/api/employee/pickups/items/${String(todayPickupItem._id)}/confirm`)
            .set('X-Requested-With', 'DailyDoodh')
            .send({
              actualQuantityBase: 1000,
              extraQuantityBase: 500,
              expectedVersion: todayPickupItem.version,
              operationId: confirmWinOp,
            })
            .expect(200);
          expect(replayRes.body.data.item.deliveredQuantityBase).toBe(1500);
        }

        // Confirm prevPickupItem (1000ml + 500ml extra = 1500ml -> ₹90) and prevHomeItem (1000ml -> ₹60)
        await ownerAgent
          .post(`/api/shop/pickups/items/${String(prevPickupItem._id)}/confirm`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            actualQuantityBase: 1000,
            extraQuantityBase: 500,
            expectedVersion: prevPickupItem.version,
            operationId: `p813-prev-pu-confirm-${uniqueSuffix}`,
          })
          .expect(200);

        await ownerAgent
          .post(`/api/shop/delivery-items/${String(prevHomeItem._id)}/complete`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            deliveredQuantityBase: 1000,
            expectedVersion: prevHomeItem.version,
            operationId: `p813-prev-hd-complete-${uniqueSuffix}`,
          })
          .expect(200);

        // 3. Duplicate billing prevention: concurrent regular monthly invoice generation over home + pickup items
        const [invRaceA, invRaceB] = await Promise.all([
          ownerAgent
            .post('/api/shop/invoices/generate')
            .set('X-Requested-With', 'DailyDoodh')
            .send({
              customerId,
              billingMonth: prevMonth,
              invoiceType: 'REGULAR_MONTHLY',
              operationId: `p813-inv-a-${uniqueSuffix}`,
            }),
          ownerAgent
            .post('/api/shop/invoices/generate')
            .set('X-Requested-With', 'DailyDoodh')
            .send({
              customerId,
              billingMonth: prevMonth,
              invoiceType: 'REGULAR_MONTHLY',
              operationId: `p813-inv-b-${uniqueSuffix}`,
            }),
        ]);
        expect([invRaceA.status, invRaceB.status].sort()).toEqual([201, 409]);
        const winningInvRes = invRaceA.status === 201 ? invRaceA : invRaceB;
        const invoiceId = winningInvRes.body.data.invoice._id;
        expect(winningInvRes.body.data.invoice.homeDeliverySubtotalPaise).toBe(6000);
        expect(winningInvRes.body.data.invoice.storePickupSubtotalPaise).toBe(9000);
        expect(winningInvRes.body.data.invoice.invoiceTotalPaise).toBe(15000);

        // Strictly 1 active InvoiceDeliverySource per item
        expect(
          await InvoiceDeliverySourceModel.countDocuments({
            shopId,
            deliveryItemId: { $in: [prevHomeItem._id, prevPickupItem._id] },
            sourceStatus: 'ACTIVE',
          })
        ).toBe(2);

        // 4. Invoice locking & void/reissue lock restoration
        const lockedPickup = await DeliveryItemModel.findById(prevPickupItem._id).lean();
        const lockedHome = await DeliveryItemModel.findById(prevHomeItem._id).lean();
        expect(lockedPickup?.billingLockStatus).toBe('LOCKED');
        expect(String(lockedPickup?.lockedInvoiceId)).toBe(invoiceId);
        expect(lockedHome?.billingLockStatus).toBe('LOCKED');

        // Locked pickup item rejects undo & fulfilment switch with 409
        await ownerAgent
          .post(`/api/shop/pickups/items/${String(prevPickupItem._id)}/undo`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            reason: 'Blocked while locked',
            expectedVersion: lockedPickup!.version,
            operationId: `p813-locked-undo-${uniqueSuffix}`,
          })
          .expect(409);

        await ownerAgent
          .post(`/api/shop/delivery-items/${String(prevPickupItem._id)}/switch-fulfilment`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            targetFulfilmentMode: 'HOME_DELIVERY',
            reason: 'Blocked while locked',
            operationId: `p813-locked-switch-${uniqueSuffix}`,
          })
          .expect(409);

        // Voiding invoice restores UNLOCKED state; reissuing re-locks items cleanly
        await ownerAgent
          .post(`/api/shop/invoices/${invoiceId}/void`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            expectedVersion: 1,
            reason: 'Verify Phase 8.13 lock restoration',
            confirm: true,
          })
          .expect(200);

        const unlockedPickup = await DeliveryItemModel.findById(prevPickupItem._id).lean();
        expect(unlockedPickup?.billingLockStatus).toBe('UNLOCKED');
        expect(unlockedPickup?.lockedInvoiceId).toBeNull();

        const reissueRes = await ownerAgent
          .post(`/api/shop/invoices/${invoiceId}/reissue`)
          .set('X-Requested-With', 'DailyDoodh')
          .send({
            operationId: `p813-reissue-${uniqueSuffix}`,
          })
          .expect(201);
        const relockedPickup = await DeliveryItemModel.findById(prevPickupItem._id).lean();
        expect(relockedPickup?.billingLockStatus).toBe('LOCKED');
        expect(String(relockedPickup?.lockedInvoiceId)).toBe(
          reissueRes.body.data.invoice._id
        );

        // 5. Transaction rollback on failure inside runCapacityTransaction
        const beforeEvents = await DeliveryEventModel.countDocuments({ shopId });
        const beforeStop = await DeliveryStopModel.findById(
          todayPickupItem.deliveryStopId
        ).lean();
        await expect(
          runCapacityTransaction(async (session) => {
            await DeliveryStopModel.updateOne(
              { _id: todayPickupItem.deliveryStopId, shopId },
              { $inc: { version: 1 } },
              { session }
            );
            await DeliveryEventModel.create(
              [
                {
                  shopId,
                  deliveryStopId: todayPickupItem.deliveryStopId,
                  deliveryItemId: todayPickupItem._id,
                  customerId,
                  actorUserId: ownerId,
                  actorRole: 'SHOP_OWNER',
                  eventType: 'PICKUP_CONFIRMED',
                  businessDate: todayIst,
                  newValues: { simulated: true },
                },
              ],
              { session }
            );
            throw new Error('INJECTED_PICKUP_TX_ABORT');
          })
        ).rejects.toThrow('INJECTED_PICKUP_TX_ABORT');

        const afterStop = await DeliveryStopModel.findById(
          todayPickupItem.deliveryStopId
        ).lean();
        expect(afterStop?.version).toBe(beforeStop?.version);
        expect(await DeliveryEventModel.countDocuments({ shopId })).toBe(beforeEvents);

        // 6. Final reconciliation across unified home + pickup billing reports zero errors
        const reconRes = await ownerAgent
          .get('/api/shop/finance/reconciliation')
          .expect(200);
        expect(reconRes.body.data.healthy).toBe(true);
        expect(reconRes.body.data.summary.errorCount).toBe(0);
      } finally {
        (env as { enableStorePickupSubscriptions: boolean }).enableStorePickupSubscriptions =
          prevEnvFlag;
      }
    });
  }
);



