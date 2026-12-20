import express, { type Request } from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  CUSTOMER_SUBSCRIPTION_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  FULFILMENT_MODES,
  MODULE_ENTITLEMENT_SOURCES,
  MODULE_ENTITLEMENT_STATUS,
  PLATFORM_MODULES,
  SAAS_PAYMENT_REQUEST_TYPE,
  SAAS_PAYMENT_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_DISCOUNT_TYPES,
  SUBSCRIPTION_HISTORY_EVENT_TYPES,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
  type PlatformModule,
} from '../src/constants/domain.ts';
import { env } from '../src/config/env.ts';
import { requireHomeDeliveryAccess, requirePosSalesAccess, requireStorePickupAccess } from '../src/middleware/employeePermissions.ts';
import { errorHandler } from '../src/middleware/errorHandler.ts';
import {
  attachSubscriptionState,
  requireShopModuleEntitlement,
  requireWritableSubscription,
} from '../src/middleware/subscription.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { CustomerDeliveryExceptionModel } from '../src/models/CustomerDeliveryException.ts';
import { CustomerSubscriptionModel } from '../src/models/CustomerSubscription.ts';
import { DeliveryItemModel } from '../src/models/DeliveryItem.ts';
import { EmployeeProfileModel } from '../src/models/EmployeeProfile.ts';
import { ExpenseCategoryModel } from '../src/models/ExpenseCategory.ts';
import { PlanModel } from '../src/models/Plan.ts';
import { PlatformSettingsModel } from '../src/models/PlatformSettings.ts';
import { ProductModel } from '../src/models/Product.ts';
import { SaaSSubscriptionPaymentModel } from '../src/models/SaaSSubscriptionPayment.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopCounterModel } from '../src/models/ShopCounter.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import { ShopSubscriptionHistoryModel } from '../src/models/ShopSubscriptionHistory.ts';
import { UserModel } from '../src/models/User.ts';
import { resolveShopModuleEntitlements, updateShopModuleEntitlements } from '../src/services/moduleEntitlementService.ts';
import {
  submitShopSubscriptionPayment,
  verifySaasSubscriptionPayment,
} from '../src/services/saasSubscriptionService.ts';
import { onboardNewShop } from '../src/services/shopOnboardingService.ts';
import { calculateModuleSubscriptionQuote } from '../src/services/subscriptionPricingService.ts';
import { deriveEffectiveSubscriptionState } from '../src/services/subscriptionService.ts';

function buildChain<T>(value: T) {
  const thenFn = (
    onFulfilled?: (val: T) => unknown,
    onRejected?: (err: unknown) => unknown
  ) => Promise.resolve(value).then(onFulfilled, onRejected);

  const leaf: Record<string, unknown> = {
    lean: vi.fn().mockResolvedValue(value),
    limit: vi.fn().mockReturnValue({
      lean: vi.fn().mockResolvedValue(value),
    }),
    then: thenFn,
  };
  leaf.session = vi.fn().mockReturnValue(leaf);
  leaf.sort = vi.fn().mockReturnValue(leaf);
  return {
    select: vi.fn().mockReturnValue(leaf),
    sort: vi.fn().mockReturnValue(leaf),
    session: vi.fn().mockReturnValue(leaf),
    populate: vi.fn().mockReturnValue(leaf),
    lean: vi.fn().mockResolvedValue(value),
    then: thenFn,
  };
}

function makePlan(overrides: Record<string, unknown> = {}) {
  return {
    _id: new mongoose.Types.ObjectId(),
    planCode: 'PRO',
    name: 'Professional',
    monthlyPricePaise: 99900,
    maxCustomers: 500,
    maxEmployees: 20,
    includedModules: ['DELIVERY'] as PlatformModule[],
    availableModules: ['DELIVERY', 'PICKUP', 'POS'] as PlatformModule[],
    modulePricing: {
      DELIVERY: 99900,
      PICKUP: 39900,
      POS: 49900,
    },
    bundleDiscounts: [
      {
        combinationKey: 'DELIVERY+PICKUP',
        modules: ['DELIVERY', 'PICKUP'] as PlatformModule[],
        discountType: SUBSCRIPTION_DISCOUNT_TYPES.FIXED_PAISE,
        discountValue: 15000,
        label: 'Combo Savings',
        isActive: true,
      },
    ],
    pricingEffectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
    pricingVersion: 1,
    pricingRevisions: [],
    isActive: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

describe('Phase 8.14.2C — Essential Subscription Lifecycle Acceptance', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('1. provisions new shop onboarding with selected modules, 2-calendar-month free trial, and immutable pricing snapshot', async () => {
    const adminId = new mongoose.Types.ObjectId();
    const proPlan = makePlan();

    vi.spyOn(PlanModel, 'findOne').mockReturnValue(buildChain(proPlan) as never);
    vi.spyOn(PlanModel, 'findById').mockReturnValue(buildChain(proPlan) as never);
    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      buildChain({
        singletonKey: 'GLOBAL',
        trialDurationMonths: 2,
        gracePeriodDays: 7,
        defaultTimezone: 'Asia/Kolkata',
        defaultCurrency: 'INR',
      }) as never
    );
    vi.spyOn(UserModel, 'findOne').mockReturnValue(buildChain(null) as never);
    vi.spyOn(ShopModel, 'findOne').mockReturnValue(buildChain(null) as never);
    vi.spyOn(ShopModel, 'create').mockImplementation((docs: unknown) => {
      const d = (Array.isArray(docs) ? docs[0] : docs) as Record<string, unknown>;
      const created = {
        _id: new mongoose.Types.ObjectId(),
        ...d,
        toJSON() {
          return this;
        },
      };
      return Promise.resolve([created]) as never;
    });
    vi.spyOn(UserModel, 'create').mockImplementation((docs: unknown) => {
      const d = (Array.isArray(docs) ? docs[0] : docs) as Record<string, unknown>;
      const created = {
        _id: new mongoose.Types.ObjectId(),
        ...d,
        toJSON() {
          return this;
        },
      };
      return Promise.resolve([created]) as never;
    });
    vi.spyOn(ShopSubscriptionModel, 'create').mockImplementation((docs: unknown) => {
      const d = (Array.isArray(docs) ? docs[0] : docs) as Record<string, unknown>;
      const created = {
        _id: new mongoose.Types.ObjectId(),
        ...d,
        toJSON() {
          return this;
        },
      };
      return Promise.resolve([created]) as never;
    });
    vi.spyOn(ShopSubscriptionHistoryModel, 'create').mockResolvedValue([] as never);
    vi.spyOn(ShopCounterModel, 'findOne').mockReturnValue(
      buildChain({
        countedCustomers: 0,
        activeEmployees: 0,
        customerSeq: 0,
        employeeSeq: 0,
        routeSeq: 0,
        productSeq: 0,
        subscriptionSeq: 0,
        expenseCategorySeq: 0,
      }) as never
    );
    let expenseCatSeq = 0;
    vi.spyOn(ShopCounterModel, 'findOneAndUpdate').mockImplementation(() => {
      expenseCatSeq += 1;
      return buildChain({ expenseCategorySeq: expenseCatSeq }) as never;
    });
    vi.spyOn(ExpenseCategoryModel, 'find').mockReturnValue(buildChain([]) as never);
    vi.spyOn(ExpenseCategoryModel, 'create').mockResolvedValue([] as never);
    vi.spyOn(AuditLogModel, 'create').mockResolvedValue([] as never);

    const onboarded = await onboardNewShop({
      shopName: 'Kaveri Fresh Dairy',
      ownerName: 'Ramesh Rao',
      mobile: '9876543210',
      email: 'ramesh@kaveridairy.in',
      address: '12 Milk Colony',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560001',
      planId: String(proPlan._id),
      modules: ['DELIVERY', 'POS'],
      initialPassword: 'StrongDairyPassword1!',
      actorUserId: String(adminId),
    });

    expect(onboarded.subscription.status).toBe(SUBSCRIPTION_STATUS.TRIAL);
    expect(onboarded.subscription.trialStartedAt).toBeTruthy();
    expect(onboarded.subscription.trialEndsAt).toBeTruthy();
    const trialMs =
      new Date(onboarded.subscription.trialEndsAt!).getTime() -
      new Date(onboarded.subscription.trialStartedAt!).getTime();
    // 2 calendar months ~ 58–62 days; 7-day grace period beyond trialEndsAt
    expect(trialMs).toBeGreaterThanOrEqual(58 * 86_400_000);
    expect(
      new Date(onboarded.subscription.gracePeriodEndsAt!).getTime() -
        new Date(onboarded.subscription.trialEndsAt!).getTime()
    ).toBe(7 * 86_400_000);

    expect(onboarded.moduleEntitlements.activeModules).toEqual(['DELIVERY', 'POS']);
    expect(onboarded.subscription.monthlyPriceSnapshotPaise).toBe(99900 + 49900);
    expect(onboarded.subscription.pricingSnapshot?.selectedModules).toEqual([
      'DELIVERY',
      'POS',
    ]);
  });

  it('2. schedules mid-cycle paid module upgrades and downgrades at the next renewal boundary without premature cutoff', async () => {
    const shopId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const adminId = new mongoose.Types.ObjectId();
    const plan = makePlan();

    const now = new Date();
    const periodStart = new Date(now.getTime() - 10 * 86_400_000);
    const currentBoundary = new Date(now.getTime() + 20 * 86_400_000);

    const subDoc = {
      _id: new mongoose.Types.ObjectId(),
      shopId,
      planId: plan._id,
      status: SUBSCRIPTION_STATUS.ACTIVE,
      trialStartedAt: new Date(now.getTime() - 70 * 86_400_000),
      trialEndsAt: new Date(now.getTime() - 10 * 86_400_000),
      currentPeriodStart: periodStart,
      currentPeriodEnd: currentBoundary,
      gracePeriodEndsAt: new Date(currentBoundary.getTime() + 7 * 86_400_000),
      nextRenewalAt: currentBoundary,
      customerLimitSnapshot: plan.maxCustomers,
      employeeLimitSnapshot: plan.maxEmployees,
      monthlyPriceSnapshotPaise: 99900,
      moduleEntitlements: [
        {
          module: 'DELIVERY' as PlatformModule,
          status: MODULE_ENTITLEMENT_STATUS.ACTIVE as string,
          source: MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED as (typeof MODULE_ENTITLEMENT_SOURCES)[keyof typeof MODULE_ENTITLEMENT_SOURCES],
          effectiveFrom: periodStart,
          expiresAt: null as Date | null,
          isComplimentary: false,
          reason: null as string | null,
          grantedBy: adminId,
          grantedAt: periodStart,
          revokedBy: null,
          revokedAt: null,
          revocationReason: null,
        },
      ],
      pricingSnapshot: undefined as Record<string, unknown> | undefined,
      save: vi.fn().mockResolvedValue(true),
      toJSON() {
        return this;
      },
    };

    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      buildChain({
        singletonKey: 'GLOBAL',
        platformUpiEnabled: true,
        platformUpiId: 'dailydoodh@okicici',
        gracePeriodDays: 7,
      }) as never
    );
    vi.spyOn(SaaSSubscriptionPaymentModel, 'findOne').mockReturnValue(
      buildChain(null) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      buildChain({
        _id: shopId,
        status: SHOP_STATUS.ACTIVE,
        timezone: 'Asia/Kolkata',
      }) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain(subDoc) as never
    );
    vi.spyOn(PlanModel, 'findById').mockReturnValue(buildChain(plan) as never);
    const historySpy = vi
      .spyOn(ShopSubscriptionHistoryModel, 'create')
      .mockResolvedValue([] as never);
    vi.spyOn(AuditLogModel, 'create').mockResolvedValue([] as never);

    let persistedPayment: Record<string, unknown> = {};
    vi.spyOn(SaaSSubscriptionPaymentModel, 'create').mockImplementation(
      (docs: unknown) => {
        const doc = Array.isArray(docs) ? docs[0] : docs;
        const created = {
          _id: new mongoose.Types.ObjectId(),
          ...(doc as Record<string, unknown>),
          toJSON() {
            return this;
          },
        };
        persistedPayment = created;
        return Promise.resolve([created]) as never;
      }
    );

    // Step A: Unexpired ACTIVE shop submits mid-cycle UPGRADE adding POS
    const upgradeQuote = calculateModuleSubscriptionQuote({
      plan: plan as never,
      selectedModules: ['DELIVERY', 'POS'],
      billingMonths: 1,
      existingSubscription: subDoc as never,
      shopId,
    });
    expect(upgradeQuote.midCycleUpgrade.isMidCycle).toBe(true);
    expect(upgradeQuote.midCycleUpgrade.prorationSupportedInCurrentPhase).toBe(false);
    expect(upgradeQuote.midCycleUpgrade.creditPaise).toBe(0);
    expect(new Date(upgradeQuote.effectiveDate).getTime()).toBe(
      currentBoundary.getTime()
    );

    await submitShopSubscriptionPayment({
      shopId,
      shopStatus: SHOP_STATUS.ACTIVE,
      actorUserId: ownerId,
      effectiveStatus: SUBSCRIPTION_STATUS.ACTIVE,
      planId: String(plan._id),
      selectedModules: ['DELIVERY', 'POS'],
      billingMonths: 1,
      utrReference: 'UTR-MID-UPG-01',
      quotationToken: upgradeQuote.quotationToken,
      expectedPricingVersion: upgradeQuote.pricingVersion,
      expectedTotalPaise: upgradeQuote.totalPayablePaise,
    });

    vi.spyOn(SaaSSubscriptionPaymentModel, 'findById').mockReturnValue(
      buildChain(persistedPayment) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findById').mockReturnValue({
      session: vi.fn().mockResolvedValue(subDoc),
    } as never);
    vi.spyOn(SaaSSubscriptionPaymentModel, 'findOneAndUpdate').mockReturnValue(
      buildChain({
        ...persistedPayment,
        status: SAAS_PAYMENT_STATUS.VERIFIED,
      }) as never
    );

    await verifySaasSubscriptionPayment({
      paymentId: String(persistedPayment._id),
      actorUserId: adminId,
      action: 'APPROVE',
    });

    // Immediately after approval (before currentBoundary): POS is UPCOMING, NOT prematurely unlocked
    const resolvedBeforeBoundary = resolveShopModuleEntitlements({
      subscription: subDoc as never,
      now: new Date(currentBoundary.getTime() - 60_000),
    });
    expect(resolvedBeforeBoundary.activeModules).toEqual(['DELIVERY']);
    expect(resolvedBeforeBoundary.upcomingModules).toEqual(['POS']);
    expect(resolvedBeforeBoundary.modules.POS.entitled).toBe(false);
    expect(resolvedBeforeBoundary.modules.POS.entitlementStatus).toBe('UPCOMING');

    // At the renewal boundary: POS activates automatically
    const resolvedAtBoundary = resolveShopModuleEntitlements({
      subscription: subDoc as never,
      now: new Date(currentBoundary.getTime() + 1_000),
    });
    expect(resolvedAtBoundary.activeModules).toEqual(['DELIVERY', 'POS']);
    expect(resolvedAtBoundary.modules.POS.entitled).toBe(true);
    expect(resolvedAtBoundary.modules.POS.entitlementStatus).toBe('ACTIVE');

    expect(historySpy).toHaveBeenLastCalledWith(
      [
        expect.objectContaining({
          eventType: SUBSCRIPTION_HISTORY_EVENT_TYPES.PAYMENT_VERIFIED_ACTIVATED,
          moduleChangesSummary: expect.objectContaining({
            scheduledAdditions: ['POS'],
            scheduledRemovals: [],
          }),
        }),
      ],
      undefined
    );

    // Step B: Now pretend shop is ACTIVE unexpired with DELIVERY + POS and submits a DOWNGRADE to DELIVERY only
    const boundary2 = subDoc.currentPeriodEnd!;
    subDoc.moduleEntitlements = [
      {
        module: 'DELIVERY',
        status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
        source: MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED,
        effectiveFrom: periodStart,
        expiresAt: null,
        isComplimentary: false,
        reason: null,
        grantedBy: adminId,
        grantedAt: periodStart,
        revokedBy: null,
        revokedAt: null,
        revocationReason: null,
      },
      {
        module: 'POS',
        status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
        source: MODULE_ENTITLEMENT_SOURCES.PLATFORM_GRANTED,
        effectiveFrom: periodStart,
        expiresAt: null,
        isComplimentary: false,
        reason: null,
        grantedBy: adminId,
        grantedAt: periodStart,
        revokedBy: null,
        revokedAt: null,
        revocationReason: null,
      },
    ];

    const downgradeQuote = calculateModuleSubscriptionQuote({
      plan: plan as never,
      selectedModules: ['DELIVERY'],
      billingMonths: 1,
      existingSubscription: subDoc as never,
      shopId,
    });
    expect(downgradeQuote.requestType).toBe(SAAS_PAYMENT_REQUEST_TYPE.DOWNGRADE);

    await submitShopSubscriptionPayment({
      shopId,
      shopStatus: SHOP_STATUS.ACTIVE,
      actorUserId: ownerId,
      effectiveStatus: SUBSCRIPTION_STATUS.ACTIVE,
      planId: String(plan._id),
      selectedModules: ['DELIVERY'],
      billingMonths: 1,
      utrReference: 'UTR-MID-DOWN-02',
      quotationToken: downgradeQuote.quotationToken,
    });

    vi.spyOn(SaaSSubscriptionPaymentModel, 'findById').mockReturnValue(
      buildChain(persistedPayment) as never
    );
    vi.spyOn(SaaSSubscriptionPaymentModel, 'findOneAndUpdate').mockReturnValue(
      buildChain({
        ...persistedPayment,
        status: SAAS_PAYMENT_STATUS.VERIFIED,
      }) as never
    );

    await verifySaasSubscriptionPayment({
      paymentId: String(persistedPayment._id),
      actorUserId: adminId,
      action: 'APPROVE',
    });

    // Mid-cycle before boundary2: paid POS access is preserved (NOT prematurely revoked!)
    const beforeDowngradeBoundary = resolveShopModuleEntitlements({
      subscription: subDoc as never,
      now: new Date(boundary2.getTime() - 60_000),
    });
    expect(beforeDowngradeBoundary.modules.POS.entitled).toBe(true);
    expect(beforeDowngradeBoundary.modules.POS.entitlementStatus).toBe('ACTIVE');
    expect(beforeDowngradeBoundary.modules.POS.expiresAt).toBe(
      boundary2.toISOString()
    );

    // At boundary2: POS expires cleanly while DELIVERY and historical access continue
    const atDowngradeBoundary = resolveShopModuleEntitlements({
      subscription: subDoc as never,
      now: new Date(boundary2.getTime() + 1_000),
    });
    expect(atDowngradeBoundary.activeModules).toEqual(['DELIVERY']);
    expect(atDowngradeBoundary.modules.POS.entitled).toBe(false);
    expect(atDowngradeBoundary.modules.POS.entitlementStatus).toBe('EXPIRED');
    expect(atDowngradeBoundary.modules.POS.hasHistoricalAccess).toBe(true);
  });

  it('3. handles complimentary module grant & expiry, 7-day grace writability, EXPIRED read-only enforcement, and reactivation', async () => {
    const shopId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const adminId = new mongoose.Types.ObjectId();
    const plan = makePlan();
    const now = new Date();
    const compExpires = new Date(now.getTime() + 5 * 86_400_000);

    // A. Complimentary grant expires cleanly without touching DELIVERY
    const subForLifecycle = {
      _id: new mongoose.Types.ObjectId(),
      shopId,
      planId: plan._id,
      status: SUBSCRIPTION_STATUS.TRIAL,
      trialStartedAt: new Date(now.getTime() - 65 * 86_400_000),
      trialEndsAt: new Date(now.getTime() - 2 * 86_400_000),
      currentPeriodStart: null as Date | null,
      currentPeriodEnd: null as Date | null,
      gracePeriodEndsAt: new Date(now.getTime() + 5 * 86_400_000), // Day 2 of 7-day grace
      nextRenewalAt: new Date(now.getTime() - 2 * 86_400_000),
      customerLimitSnapshot: 500,
      employeeLimitSnapshot: 20,
      monthlyPriceSnapshotPaise: 99900,
      moduleEntitlements: [
        {
          module: 'DELIVERY' as PlatformModule,
          status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
          source: MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED,
          effectiveFrom: new Date(now.getTime() - 65 * 86_400_000),
          expiresAt: null as Date | null,
          isComplimentary: false,
          reason: null,
          grantedBy: adminId,
          grantedAt: new Date(now.getTime() - 65 * 86_400_000),
        },
        {
          module: 'PICKUP' as PlatformModule,
          status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
          source: MODULE_ENTITLEMENT_SOURCES.COMPLIMENTARY,
          effectiveFrom: new Date(now.getTime() - 10 * 86_400_000),
          expiresAt: compExpires,
          isComplimentary: true,
          reason: '7-day complimentary trial promo',
          grantedBy: adminId,
          grantedAt: new Date(now.getTime() - 10 * 86_400_000),
        },
      ],
      save: vi.fn().mockResolvedValue(true),
      toJSON() {
        return this;
      },
    };

    const beforeCompExpiry = resolveShopModuleEntitlements({
      subscription: subForLifecycle as never,
      now,
    });
    expect(beforeCompExpiry.activeModules).toEqual(['DELIVERY', 'PICKUP']);

    const afterCompExpiry = resolveShopModuleEntitlements({
      subscription: subForLifecycle as never,
      now: new Date(compExpires.getTime() + 1_000),
    });
    expect(afterCompExpiry.activeModules).toEqual(['DELIVERY']);
    expect(afterCompExpiry.modules.PICKUP.entitlementStatus).toBe('EXPIRED');
    expect(afterCompExpiry.modules.PICKUP.hasHistoricalAccess).toBe(true);

    // B. Within 7-day grace period -> writable
    const graceState = deriveEffectiveSubscriptionState(
      subForLifecycle as never,
      SHOP_STATUS.ACTIVE,
      now,
      7
    );
    expect(graceState.effectiveStatus).toBe(SUBSCRIPTION_STATUS.GRACE_PERIOD);
    expect(graceState.isReadOnly).toBe(false);
    expect(graceState.canMutateBusinessData).toBe(true);
    expect(graceState.graceDaysRemaining).toBe(5);

    // C. Past 7-day grace period -> EXPIRED (read-only), middleware blocks mutations while reads & renewal stay open
    subForLifecycle.trialEndsAt = new Date(now.getTime() - 10 * 86_400_000);
    subForLifecycle.gracePeriodEndsAt = new Date(now.getTime() - 1 * 86_400_000);

    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain(subForLifecycle) as never
    );
    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      buildChain({
        singletonKey: 'GLOBAL',
        platformUpiEnabled: true,
        platformUpiId: 'dailydoodh@okicici',
        gracePeriodDays: 7,
      }) as never
    );

    const testApp = express();
    testApp.use(express.json());
    testApp.use((req: Request, _res, next) => {
      req.auth = {
        user: { _id: ownerId, role: USER_ROLES.SHOP_OWNER, shopId } as never,
        shop: { _id: shopId, status: SHOP_STATUS.ACTIVE, timezone: 'Asia/Kolkata' } as never,
      };
      req.tenantShopId = String(shopId);
      next();
    });
    testApp.use(attachSubscriptionState);
    testApp.get('/shop/historical-invoices', (_req, res) => {
      res.status(200).json({ ok: true });
    });
    testApp.post('/shop/customers', requireWritableSubscription, (_req, res) => {
      res.status(201).json({ ok: true });
    });
    testApp.use(errorHandler);

    const histReadRes = await request(testApp).get('/shop/historical-invoices');
    expect(histReadRes.status).toBe(200);

    const blockedWriteRes = await request(testApp).post('/shop/customers').send({});
    expect(blockedWriteRes.status).toBe(403);
    expect(blockedWriteRes.body.error.code).toBe('SUBSCRIPTION_READ_ONLY');

    // D. Shop submits UPI reactivation payment while EXPIRED -> Admin approves -> ACTIVE & writable again
    vi.spyOn(SaaSSubscriptionPaymentModel, 'findOne').mockReturnValue(
      buildChain(null) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      buildChain({ _id: shopId, status: SHOP_STATUS.ACTIVE, timezone: 'Asia/Kolkata' }) as never
    );
    vi.spyOn(PlanModel, 'findById').mockReturnValue(buildChain(plan) as never);
    vi.spyOn(ShopSubscriptionHistoryModel, 'create').mockResolvedValue([] as never);
    vi.spyOn(AuditLogModel, 'create').mockResolvedValue([] as never);

    let reactivationPayment: Record<string, unknown> = {};
    vi.spyOn(SaaSSubscriptionPaymentModel, 'create').mockImplementation((docs: unknown) => {
      const doc = Array.isArray(docs) ? docs[0] : docs;
      const created = {
        _id: new mongoose.Types.ObjectId(),
        ...(doc as Record<string, unknown>),
        toJSON() {
          return this;
        },
      };
      reactivationPayment = created;
      return Promise.resolve([created]) as never;
    });

    const reactivationQuote = calculateModuleSubscriptionQuote({
      plan: plan as never,
      selectedModules: ['DELIVERY'],
      billingMonths: 1,
      existingSubscription: subForLifecycle as never,
      shopId,
    });
    expect(new Date(reactivationQuote.effectiveDate).getTime()).toBeGreaterThanOrEqual(
      now.getTime() - 1_000
    );

    await submitShopSubscriptionPayment({
      shopId,
      shopStatus: SHOP_STATUS.ACTIVE,
      actorUserId: ownerId,
      effectiveStatus: SUBSCRIPTION_STATUS.EXPIRED,
      planId: String(plan._id),
      selectedModules: ['DELIVERY'],
      billingMonths: 1,
      utrReference: 'UTR-REACTIVATE-99',
      quotationToken: reactivationQuote.quotationToken,
    });

    vi.spyOn(SaaSSubscriptionPaymentModel, 'findById').mockReturnValue(
      buildChain(reactivationPayment) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findById').mockReturnValue({
      session: vi.fn().mockResolvedValue(subForLifecycle),
    } as never);
    vi.spyOn(SaaSSubscriptionPaymentModel, 'findOneAndUpdate').mockReturnValue(
      buildChain({
        ...reactivationPayment,
        status: SAAS_PAYMENT_STATUS.VERIFIED,
      }) as never
    );

    const reactivated = await verifySaasSubscriptionPayment({
      paymentId: String(reactivationPayment._id),
      actorUserId: adminId,
      action: 'APPROVE',
    });

    expect(reactivated.subscriptionState.effectiveStatus).toBe(
      SUBSCRIPTION_STATUS.ACTIVE
    );
    expect(reactivated.subscriptionState.isReadOnly).toBe(false);
    expect(reactivated.subscriptionState.canMutateBusinessData).toBe(true);

    const unlockedWriteRes = await request(testApp).post('/shop/customers').send({});
    expect(unlockedWriteRes.status).toBe(201);
  });

  it('4. enforces concurrent idempotency-key replay safety, unresolved obligation protection, global rollout gates, and employee permissions', async () => {
    const shopId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const adminId = new mongoose.Types.ObjectId();
    const employeeUserId = new mongoose.Types.ObjectId();
    const plan = makePlan();

    const subDoc = {
      _id: new mongoose.Types.ObjectId(),
      shopId,
      planId: plan._id,
      status: SUBSCRIPTION_STATUS.ACTIVE,
      currentPeriodStart: new Date(Date.now() - 5 * 86_400_000),
      currentPeriodEnd: new Date(Date.now() + 25 * 86_400_000),
      gracePeriodEndsAt: new Date(Date.now() + 32 * 86_400_000),
      customerLimitSnapshot: 500,
      employeeLimitSnapshot: 20,
      monthlyPriceSnapshotPaise: 99900,
      moduleEntitlements: [
        {
          module: 'DELIVERY' as PlatformModule,
          status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
          source: MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED,
          effectiveFrom: new Date(Date.now() - 10 * 86_400_000),
          expiresAt: null,
          isComplimentary: false,
          reason: null,
          grantedBy: adminId,
          grantedAt: new Date(Date.now() - 10 * 86_400_000),
        },
        {
          module: 'PICKUP' as PlatformModule,
          status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
          source: MODULE_ENTITLEMENT_SOURCES.PLATFORM_GRANTED,
          effectiveFrom: new Date(Date.now() - 10 * 86_400_000),
          expiresAt: null,
          isComplimentary: false,
          reason: 'Store pickup granted',
          grantedBy: adminId,
          grantedAt: new Date(Date.now() - 10 * 86_400_000),
        },
        {
          module: 'POS' as PlatformModule,
          status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
          source: MODULE_ENTITLEMENT_SOURCES.PLATFORM_GRANTED,
          effectiveFrom: new Date(Date.now() - 10 * 86_400_000),
          expiresAt: null,
          isComplimentary: false,
          reason: 'POS granted',
          grantedBy: adminId,
          grantedAt: new Date(Date.now() - 10 * 86_400_000),
        },
      ],
      save: vi.fn().mockResolvedValue(true),
      toJSON() {
        return this;
      },
    };

    // A. Concurrent E11000 race on idempotencyKey replays existing record instead of failing
    const existingRacedPayment = {
      _id: new mongoose.Types.ObjectId(),
      shopId,
      idempotencyKey: 'race-key-01',
      status: SAAS_PAYMENT_STATUS.PENDING_VERIFICATION,
      utrReference: 'UTR-RACE-001',
    };
    const e11000 = Object.assign(new Error('E11000 duplicate key'), { code: 11000 });

    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      buildChain({
        singletonKey: 'GLOBAL',
        platformUpiEnabled: true,
        platformUpiId: 'dailydoodh@okicici',
        gracePeriodDays: 7,
      }) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      buildChain({ _id: shopId, status: SHOP_STATUS.ACTIVE, timezone: 'Asia/Kolkata' }) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(buildChain(subDoc) as never);
    vi.spyOn(PlanModel, 'findById').mockReturnValue(buildChain(plan) as never);

    let findOneCall = 0;
    vi.spyOn(SaaSSubscriptionPaymentModel, 'findOne').mockImplementation(() => {
      findOneCall += 1;
      // Calls 1..3 (pre-check idempotency, pre-check UTR, in-tx UTR) return null; call 4 (catch E11000 fallback) returns raced payment
      if (findOneCall < 4) {
        return buildChain(null) as never;
      }
      return buildChain(existingRacedPayment) as never;
    });
    vi.spyOn(SaaSSubscriptionPaymentModel, 'create').mockRejectedValue(e11000);

    const racedReplay = await submitShopSubscriptionPayment({
      shopId,
      shopStatus: SHOP_STATUS.ACTIVE,
      actorUserId: ownerId,
      effectiveStatus: SUBSCRIPTION_STATUS.ACTIVE,
      planId: String(plan._id),
      selectedModules: ['DELIVERY'],
      billingMonths: 1,
      utrReference: 'UTR-RACE-001',
      idempotencyKey: 'race-key-01',
    });
    expect(racedReplay.idempotentReplay).toBe(true);
    expect(racedReplay.payment._id).toEqual(existingRacedPayment._id);

    // B. Global rollout flags kept disabled override shop entitlement operational flags
    const resolvedWithFlagsOff = resolveShopModuleEntitlements({
      shop: {
        storePickupSettings: { enabled: true },
        posSettings: { enabled: true },
      },
      subscription: subDoc as never,
    });
    expect(env.enableStorePickupSubscriptions).toBe(false);
    expect(env.enablePosSales).toBe(false);
    expect(resolvedWithFlagsOff.modules.PICKUP.entitled).toBe(true);
    expect(resolvedWithFlagsOff.modules.PICKUP.globalFlagEnabled).toBe(false);
    expect(resolvedWithFlagsOff.modules.PICKUP.operationalEnabled).toBe(false);
    expect(resolvedWithFlagsOff.modules.PICKUP.blockingLayer).toBe(
      'GLOBAL_ROLLOUT_DISABLED'
    );
    expect(resolvedWithFlagsOff.modules.POS.entitled).toBe(true);
    expect(resolvedWithFlagsOff.modules.POS.globalFlagEnabled).toBe(false);
    expect(resolvedWithFlagsOff.modules.POS.operationalEnabled).toBe(false);
    expect(resolvedWithFlagsOff.modules.POS.blockingLayer).toBe(
      'GLOBAL_ROLLOUT_DISABLED'
    );

    // C. Admin attempting to revoke PICKUP while active customer pickup subscription exists throws 409 UNRESOLVED_MODULE_OBLIGATIONS
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue({
      session: vi.fn().mockResolvedValue(subDoc),
    } as never);
    vi.spyOn(CustomerSubscriptionModel, 'find').mockReturnValue(
      buildChain([
        {
          _id: new mongoose.Types.ObjectId(),
          customerId: new mongoose.Types.ObjectId(),
          subscriptionCode: 'SUB-101',
          fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
        },
      ]) as never
    );
    vi.spyOn(DeliveryItemModel, 'countDocuments').mockReturnValue({
      session: vi.fn().mockResolvedValue(0),
    } as never);
    vi.spyOn(CustomerDeliveryExceptionModel, 'countDocuments').mockReturnValue({
      session: vi.fn().mockResolvedValue(0),
    } as never);
    vi.spyOn(ProductModel, 'countDocuments').mockReturnValue({
      session: vi.fn().mockResolvedValue(0),
    } as never);
    vi.spyOn(EmployeeProfileModel, 'find').mockReturnValue(
      buildChain([]) as never
    );

    await expect(
      updateShopModuleEntitlements({
        shopId,
        actorUserId: adminId,
        reason: 'Remove pickup without confirmation',
        moduleEntitlements: [
          {
            module: 'DELIVERY',
            status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
            source: MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED,
          },
          {
            module: 'PICKUP',
            status: MODULE_ENTITLEMENT_STATUS.REVOKED,
            source: MODULE_ENTITLEMENT_SOURCES.PLATFORM_GRANTED,
            reason: 'Downgrade requested',
          },
        ],
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'UNRESOLVED_MODULE_OBLIGATIONS',
    });

    // D. Employee permissions & shop module middlewares preserve multi-module isolation
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildChain({
        _id: new mongoose.Types.ObjectId(),
        shopId,
        employeeCode: 'EMP-01',
        fullName: 'Counter Staff',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: {
          canHandleHomeDelivery: true,
          canHandleStorePickup: false,
          canHandlePosSales: true,
          canViewPosCatalog: true,
          canCreatePosSale: true,
        },
      }) as never
    );

    const empApp = express();
    empApp.use((req: Request, _res, next) => {
      req.auth = {
        user: {
          _id: employeeUserId,
          role: USER_ROLES.DELIVERY_EMPLOYEE,
          shopId,
        } as never,
        shop: { _id: shopId, status: SHOP_STATUS.ACTIVE } as never,
      };
      req.tenantShopId = String(shopId);
      req.subscriptionRecord = subDoc as never;
      next();
    });
    empApp.get('/emp/delivery', requireHomeDeliveryAccess(), (_req, res) =>
      res.json({ ok: true })
    );
    empApp.get('/emp/pickup', requireStorePickupAccess(), (_req, res) =>
      res.json({ ok: true })
    );
    empApp.get(
      '/emp/pos',
      requirePosSalesAccess(['canViewPosCatalog']),
      (_req, res) => res.json({ ok: true })
    );
    empApp.get(
      '/shop/pos-entitled',
      requireShopModuleEntitlement(PLATFORM_MODULES.POS),
      (_req, res) => res.json({ ok: true })
    );
    empApp.use(errorHandler);

    expect((await request(empApp).get('/emp/delivery')).status).toBe(200);
    expect((await request(empApp).get('/emp/pos')).status).toBe(200);
    const blockedPickup = await request(empApp).get('/emp/pickup');
    expect(blockedPickup.status).toBe(403);
    expect(blockedPickup.body.error.code).toBe('STORE_PICKUP_PERMISSION_REQUIRED');
    expect((await request(empApp).get('/shop/pos-entitled')).status).toBe(200);
  });
});
