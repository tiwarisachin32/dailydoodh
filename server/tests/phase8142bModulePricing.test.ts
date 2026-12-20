import express, { type Request } from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  MODULE_ENTITLEMENT_SOURCES,
  MODULE_ENTITLEMENT_STATUS,
  SAAS_PAYMENT_REQUEST_TYPE,
  SAAS_PAYMENT_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_DISCOUNT_TYPES,
  SUBSCRIPTION_HISTORY_EVENT_TYPES,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
  type PlatformModule,
} from '../src/constants/domain.ts';
import {
  quoteAdminSubscriptionHandler,
  updatePlan,
} from '../src/controllers/adminController.ts';
import {
  quoteShopSubscriptionHandler,
  submitShopSubscriptionPaymentHandler,
} from '../src/controllers/shopController.ts';
import { requireRoles } from '../src/middleware/auth.ts';
import { errorHandler } from '../src/middleware/errorHandler.ts';
import { validateRequest } from '../src/middleware/validate.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { PlanModel } from '../src/models/Plan.ts';
import { PlatformSettingsModel } from '../src/models/PlatformSettings.ts';
import { SaaSSubscriptionPaymentModel } from '../src/models/SaaSSubscriptionPayment.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import { ShopSubscriptionHistoryModel } from '../src/models/ShopSubscriptionHistory.ts';
import {
  submitShopSubscriptionPayment,
  verifySaasSubscriptionPayment,
} from '../src/services/saasSubscriptionService.ts';
import {
  calculateModuleSubscriptionQuote,
  getAllSevenModuleCombinations,
  resolvePlanPricingSchedule,
  verifyQuotationTokenOrThrow,
} from '../src/services/subscriptionPricingService.ts';
import { asyncHandler } from '../src/utils/asyncHandler.ts';
import {
  quoteAdminSubscriptionSchema,
  quoteShopSubscriptionSchema,
  submitShopSubscriptionPaymentSchema,
  updatePlanSchema,
} from '../src/validators/schemas.ts';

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

function makeBasePlan(overrides: Record<string, unknown> = {}) {
  return {
    _id: new mongoose.Types.ObjectId(),
    planCode: 'PRO',
    name: 'Professional',
    description: 'Growing dairy shop',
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
        label: 'Delivery + Pickup Combo',
        isActive: true,
      },
      {
        combinationKey: 'DELIVERY+PICKUP+POS',
        modules: ['DELIVERY', 'PICKUP', 'POS'] as PlatformModule[],
        discountType: SUBSCRIPTION_DISCOUNT_TYPES.PERCENT,
        discountValue: 15,
        label: 'Full Suite 15% Off',
        isActive: true,
      },
    ],
    pricingEffectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
    pricingVersion: 2,
    pricingRevisions: [],
    isActive: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function buildPricingApiApp(injectReq: (req: Request) => void) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    injectReq(req);
    next();
  });

  app.post(
    '/api/shop/subscription/quote',
    requireRoles(USER_ROLES.SHOP_OWNER),
    validateRequest({ body: quoteShopSubscriptionSchema }),
    asyncHandler(quoteShopSubscriptionHandler)
  );
  app.post(
    '/api/shop/subscription/payments',
    requireRoles(USER_ROLES.SHOP_OWNER),
    validateRequest({ body: submitShopSubscriptionPaymentSchema }),
    asyncHandler(submitShopSubscriptionPaymentHandler)
  );
  app.post(
    '/api/admin/subscriptions/quote',
    requireRoles(USER_ROLES.SUPER_ADMIN),
    validateRequest({ body: quoteAdminSubscriptionSchema }),
    asyncHandler(quoteAdminSubscriptionHandler)
  );
  app.patch(
    '/api/admin/plans/:id',
    requireRoles(USER_ROLES.SUPER_ADMIN),
    validateRequest({ body: updatePlanSchema }),
    asyncHandler(updatePlan)
  );

  app.use(errorHandler);
  return app;
}

describe('Phase 8.14.2B — Module-Based Subscription Pricing', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('quotes all 7 non-empty module combinations in integer paise with fixed and percentage discounts', () => {
    const plan = makeBasePlan();
    const combos = getAllSevenModuleCombinations();
    expect(combos).toHaveLength(7);

    const results = new Map<string, ReturnType<typeof calculateModuleSubscriptionQuote>>();
    for (const combo of combos) {
      const q = calculateModuleSubscriptionQuote({
        plan: plan as never,
        selectedModules: combo.modules,
        billingMonths: 1,
      });
      results.set(q.combinationKey, q);
      expect(Number.isInteger(q.grossMonthlyPaise)).toBe(true);
      expect(Number.isInteger(q.discountPaise)).toBe(true);
      expect(Number.isInteger(q.netMonthlyPaise)).toBe(true);
      expect(Number.isInteger(q.totalPayablePaise)).toBe(true);
      expect(q.isSelfServePurchasable).toBe(true);
    }

    // 1. Single modules (no bundle discount)
    expect(results.get('DELIVERY')?.netMonthlyPaise).toBe(99900);
    expect(results.get('PICKUP')?.netMonthlyPaise).toBe(39900);
    expect(results.get('POS')?.netMonthlyPaise).toBe(49900);

    // 2. DELIVERY + PICKUP fixed bundle discount: 99900 + 39900 - 15000 = 124800
    const delPickup = results.get('DELIVERY+PICKUP')!;
    expect(delPickup.grossMonthlyPaise).toBe(139800);
    expect(delPickup.discountType).toBe(SUBSCRIPTION_DISCOUNT_TYPES.FIXED_PAISE);
    expect(delPickup.discountPaise).toBe(15000);
    expect(delPickup.netMonthlyPaise).toBe(124800);

    // 3. DELIVERY + POS (no discount rule configured)
    expect(results.get('DELIVERY+POS')?.grossMonthlyPaise).toBe(149800);
    expect(results.get('DELIVERY+POS')?.discountPaise).toBe(0);
    expect(results.get('DELIVERY+POS')?.netMonthlyPaise).toBe(149800);

    // 4. PICKUP + POS (no discount rule configured)
    expect(results.get('PICKUP+POS')?.netMonthlyPaise).toBe(89800);

    // 5. All 3 modules: 99900 + 39900 + 49900 = 189700, 15% = Math.round(28455) = 28455, net = 161245
    const allThree = results.get('DELIVERY+PICKUP+POS')!;
    expect(allThree.grossMonthlyPaise).toBe(189700);
    expect(allThree.discountType).toBe(SUBSCRIPTION_DISCOUNT_TYPES.PERCENT);
    expect(allThree.discountPaise).toBe(28455);
    expect(allThree.netMonthlyPaise).toBe(161245);
    expect(allThree.midCycleUpgrade.prorationDeferredToPhase8142C).toBe(true);
    expect(allThree.midCycleUpgrade.prorationSupportedInCurrentPhase).toBe(false);
  });

  it('rounds percentage discounts cleanly to integer paise, caps at gross total, and excludes ₹0 complimentary modules', () => {
    const plan = makeBasePlan({
      modulePricing: {
        DELIVERY: 33333,
        PICKUP: 33333,
        POS: 33333,
      },
      bundleDiscounts: [
        {
          combinationKey: 'DELIVERY+PICKUP',
          modules: ['DELIVERY', 'PICKUP'],
          discountType: SUBSCRIPTION_DISCOUNT_TYPES.PERCENT,
          discountValue: 13,
          label: '13% Promo',
          isActive: true,
        },
        {
          combinationKey: 'POS',
          modules: ['POS'],
          discountType: SUBSCRIPTION_DISCOUNT_TYPES.FIXED_PAISE,
          discountValue: 999999,
          label: 'Oversized Fixed Cap',
          isActive: true,
        },
      ],
    });

    // Rounding check: 66666 * 13 / 100 = 8666.58 -> 8667 paise
    const roundedQuote = calculateModuleSubscriptionQuote({
      plan: plan as never,
      selectedModules: ['DELIVERY', 'PICKUP'],
      billingMonths: 3,
    });
    expect(roundedQuote.grossMonthlyPaise).toBe(66666);
    expect(roundedQuote.discountPaise).toBe(8667);
    expect(roundedQuote.netMonthlyPaise).toBe(57999);
    expect(roundedQuote.totalPayablePaise).toBe(57999 * 3);

    // Fixed discount capped at grossMonthlyPaise (never negative)
    const cappedQuote = calculateModuleSubscriptionQuote({
      plan: plan as never,
      selectedModules: ['POS'],
    });
    expect(cappedQuote.discountPaise).toBe(33333);
    expect(cappedQuote.netMonthlyPaise).toBe(0);

    // Complimentary PICKUP module charges ₹0 while paid DELIVERY charges full rate
    const complimentaryQuote = calculateModuleSubscriptionQuote({
      plan: plan as never,
      selectedModules: ['DELIVERY', 'PICKUP'],
      complimentaryOverrides: [
        {
          module: 'PICKUP',
          isComplimentary: true,
          reason: 'Pilot store partner access',
          status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
        },
      ],
    });
    expect(complimentaryQuote.complimentaryModules).toEqual(['PICKUP']);
    const pickupLine = complimentaryQuote.moduleCharges.find(
      (m) => m.module === 'PICKUP'
    );
    expect(pickupLine?.isComplimentary).toBe(true);
    expect(pickupLine?.chargedPaise).toBe(0);
    expect(pickupLine?.reason).toBe('Pilot store partner access');
    expect(complimentaryQuote.grossMonthlyPaise).toBe(33333);
    // Discount applies on gross after complimentary zeroing: Math.round(33333 * 13 / 100) = 4333
    expect(complimentaryQuote.discountPaise).toBe(4333);
    expect(complimentaryQuote.netMonthlyPaise).toBe(29000);
  });

  it('supports effective-dated pricing revisions without altering current rates before effectiveFrom', () => {
    const plan = makeBasePlan({
      monthlyPricePaise: 79900,
      modulePricing: { DELIVERY: 79900, PICKUP: 29900, POS: 39900 },
      bundleDiscounts: [],
      pricingVersion: 2,
      pricingRevisions: [
        {
          version: 1,
          effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
          monthlyPricePaise: 79900,
          modulePricing: { DELIVERY: 79900, PICKUP: 29900, POS: 39900 },
          bundleDiscounts: [],
          notes: 'Active v1 schedule',
          updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        },
        {
          version: 2,
          effectiveFrom: new Date('2026-06-01T00:00:00.000Z'),
          monthlyPricePaise: 99900,
          modulePricing: { DELIVERY: 99900, PICKUP: 39900, POS: 49900 },
          bundleDiscounts: [],
          notes: 'Scheduled June revision',
          updatedAt: new Date('2026-05-15T00:00:00.000Z'),
        },
      ],
    });

    // Before June 1 -> v1 remains active, v2 appears as upcomingRevision
    const beforeQuote = calculateModuleSubscriptionQuote({
      plan: plan as never,
      selectedModules: ['DELIVERY', 'POS'],
      asOfDate: new Date('2026-05-20T00:00:00.000Z'),
    });
    expect(beforeQuote.pricingVersion).toBe(1);
    expect(beforeQuote.netMonthlyPaise).toBe(79900 + 39900);
    expect(beforeQuote.upcomingRevision?.version).toBe(2);
    expect(beforeQuote.upcomingRevision?.modulePricing.DELIVERY).toBe(99900);

    // On/after June 1 -> v2 takes effect automatically
    const afterSchedule = resolvePlanPricingSchedule(
      plan as never,
      new Date('2026-06-01T00:00:00.000Z')
    );
    expect(afterSchedule.pricingVersion).toBe(2);
    expect(afterSchedule.modulePricing.DELIVERY).toBe(99900);
    expect(afterSchedule.upcomingRevision).toBeNull();
  });

  it('preserves existing/legacy contracted shop pricing on same-plan renewals while adopting list rates on plan or paid-module changes', () => {
    const planBasic = makeBasePlan({
      _id: new mongoose.Types.ObjectId(),
      planCode: 'BASIC',
      name: 'Basic',
      monthlyPricePaise: 59900,
      maxCustomers: 150,
      maxEmployees: 5,
      modulePricing: { DELIVERY: 59900, PICKUP: 24900, POS: 29900 },
      bundleDiscounts: [],
    });
    const planPro = makeBasePlan({
      _id: new mongoose.Types.ObjectId(),
      maxCustomers: 500,
      maxEmployees: 20,
    });

    const grandfatheredSub = {
      planId: planBasic._id,
      status: SUBSCRIPTION_STATUS.ACTIVE,
      currentPeriodStart: new Date('2026-01-01T00:00:00.000Z'),
      currentPeriodEnd: new Date('2026-12-31T00:00:00.000Z'),
      monthlyPriceSnapshotPaise: 29900, // legacy contracted rate before plan increase to 59900
      customerLimitSnapshot: 150,
      employeeLimitSnapshot: 5,
      moduleEntitlements: undefined, // legacy shop implicitly entitled to DELIVERY only
    };

    // 1. Same plan + same paid module (DELIVERY) preserves 29900 paise
    const renewalQuote = calculateModuleSubscriptionQuote({
      plan: planBasic as never,
      selectedModules: ['DELIVERY'],
      existingSubscription: grandfatheredSub as never,
      asOfDate: new Date('2026-03-01T00:00:00.000Z'),
    });
    expect(renewalQuote.isLegacyRatePreserved).toBe(true);
    expect(renewalQuote.netMonthlyPaise).toBe(29900);
    expect(renewalQuote.contractedMonthlyPaise).toBe(29900);
    expect(renewalQuote.requestType).toBe(SAAS_PAYMENT_REQUEST_TYPE.RENEWAL);

    // 2. Adding a paid module (DELIVERY + POS) on same plan switches to prospective list pricing
    const addModuleQuote = calculateModuleSubscriptionQuote({
      plan: planBasic as never,
      selectedModules: ['DELIVERY', 'POS'],
      existingSubscription: grandfatheredSub as never,
      asOfDate: new Date('2026-03-01T00:00:00.000Z'),
    });
    expect(addModuleQuote.isLegacyRatePreserved).toBe(false);
    expect(addModuleQuote.netMonthlyPaise).toBe(59900 + 29900);
    expect(addModuleQuote.requestType).toBe(SAAS_PAYMENT_REQUEST_TYPE.UPGRADE);

    // 3. Switching to higher capacity tier adopts prospective list pricing
    const tierUpgradeQuote = calculateModuleSubscriptionQuote({
      plan: planPro as never,
      selectedModules: ['DELIVERY'],
      existingSubscription: grandfatheredSub as never,
      asOfDate: new Date('2026-03-01T00:00:00.000Z'),
    });
    expect(tierUpgradeQuote.isLegacyRatePreserved).toBe(false);
    expect(tierUpgradeQuote.netMonthlyPaise).toBe(99900);
    expect(tierUpgradeQuote.requestType).toBe(SAAS_PAYMENT_REQUEST_TYPE.UPGRADE);
  });

  it('rejects unconfigured self-serve module purchases with 400 MODULE_PRICING_NOT_CONFIGURED and rejects tampered or stale quotation tokens with 409', async () => {
    const shopId = new mongoose.Types.ObjectId();
    const userId = new mongoose.Types.ObjectId();
    const unconfiguredPlan = makeBasePlan({
      modulePricing: {
        DELIVERY: 99900,
        PICKUP: null,
        POS: null,
      },
      bundleDiscounts: [],
    });

    const existingSub = {
      _id: new mongoose.Types.ObjectId(),
      shopId,
      planId: unconfiguredPlan._id,
      status: SUBSCRIPTION_STATUS.TRIAL,
      currentPeriodStart: null,
      currentPeriodEnd: null,
      monthlyPriceSnapshotPaise: 99900,
      customerLimitSnapshot: 500,
      employeeLimitSnapshot: 20,
      moduleEntitlements: [
        {
          module: 'DELIVERY',
          status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
          source: MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED,
          effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
          expiresAt: null,
          isComplimentary: false,
          reason: null,
          grantedBy: userId,
          grantedAt: new Date('2026-01-01T00:00:00.000Z'),
        },
      ],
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
      buildChain({ _id: shopId, timezone: 'Asia/Kolkata' }) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain(existingSub) as never
    );
    vi.spyOn(PlanModel, 'findById').mockReturnValue(
      buildChain(unconfiguredPlan) as never
    );

    // Unconfigured PICKUP module cannot be purchased self-serve
    await expect(
      submitShopSubscriptionPayment({
        shopId,
        shopStatus: SHOP_STATUS.ACTIVE,
        actorUserId: userId,
        effectiveStatus: SUBSCRIPTION_STATUS.TRIAL,
        planId: String(unconfiguredPlan._id),
        selectedModules: ['DELIVERY', 'PICKUP'],
        billingMonths: 1,
        utrReference: 'UTR123456789',
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'MODULE_PRICING_NOT_CONFIGURED',
    });

    // Now configure POS and test tampered / version-mismatched / expired token rejection (409)
    const configuredPlan = makeBasePlan();
    vi.spyOn(PlanModel, 'findById').mockReturnValue(
      buildChain(configuredPlan) as never
    );

    const validQuote = calculateModuleSubscriptionQuote({
      plan: configuredPlan as never,
      selectedModules: ['DELIVERY', 'POS'],
      billingMonths: 1,
      existingSubscription: existingSub as never,
      shopId,
    });

    // Tampered token signature
    const tamperedToken = `${validQuote.quotationToken.split('.')[0]}.deadbeef00`;
    expect(() =>
      verifyQuotationTokenOrThrow({
        quotationToken: tamperedToken,
        shopId: String(shopId),
        freshQuote: validQuote,
      })
    ).toThrowError(/invalid/i);

    // Expired token
    const futureCheck = new Date(
      Date.parse(validQuote.quoteExpiresAt) + 60_000
    );
    expect(() =>
      verifyQuotationTokenOrThrow({
        quotationToken: validQuote.quotationToken,
        shopId: String(shopId),
        freshQuote: validQuote,
        now: futureCheck,
      })
    ).toThrowError(/expired/i);

    // Version mismatch via service submission throws 409 STALE_SUBSCRIPTION_QUOTATION
    await expect(
      submitShopSubscriptionPayment({
        shopId,
        shopStatus: SHOP_STATUS.ACTIVE,
        actorUserId: userId,
        effectiveStatus: SUBSCRIPTION_STATUS.TRIAL,
        planId: String(configuredPlan._id),
        selectedModules: ['DELIVERY', 'POS'],
        billingMonths: 1,
        utrReference: 'UTR987654321',
        quotationToken: validQuote.quotationToken,
        expectedPricingVersion: configuredPlan.pricingVersion + 5,
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'STALE_SUBSCRIPTION_QUOTATION',
    });
  });

  it('does not unlock paid modules on PENDING_VERIFICATION or REJECT, unlocks on APPROVE while preserving complimentary modules', async () => {
    const shopId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const adminId = new mongoose.Types.ObjectId();
    const plan = makeBasePlan();

    const subDoc = {
      _id: new mongoose.Types.ObjectId(),
      shopId,
      planId: plan._id,
      status: SUBSCRIPTION_STATUS.TRIAL,
      currentPeriodStart: null as Date | null,
      currentPeriodEnd: null as Date | null,
      gracePeriodEndsAt: null as Date | null,
      nextRenewalAt: null as Date | null,
      customerLimitSnapshot: plan.maxCustomers,
      employeeLimitSnapshot: plan.maxEmployees,
      monthlyPriceSnapshotPaise: 99900,
      moduleEntitlements: [
        {
          module: 'DELIVERY' as PlatformModule,
          status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
          source: MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED,
          effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
          expiresAt: null,
          isComplimentary: false,
          reason: null,
          grantedBy: adminId,
          grantedAt: new Date('2026-01-01T00:00:00.000Z'),
        },
        {
          module: 'PICKUP' as PlatformModule,
          status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
          source: MODULE_ENTITLEMENT_SOURCES.COMPLIMENTARY,
          effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
          expiresAt: null,
          isComplimentary: true,
          reason: 'Pilot complimentary pickup',
          grantedBy: adminId,
          grantedAt: new Date('2026-01-01T00:00:00.000Z'),
        },
      ],
      pricingSnapshot: undefined as Record<string, unknown> | undefined,
      save: vi.fn().mockResolvedValue(true),
      toJSON() {
        return this;
      },
    };

    const quote = calculateModuleSubscriptionQuote({
      plan: plan as never,
      selectedModules: ['DELIVERY', 'POS'],
      billingMonths: 2,
      existingSubscription: subDoc as never,
      shopId,
    });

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
    const historyCreateSpy = vi
      .spyOn(ShopSubscriptionHistoryModel, 'create')
      .mockResolvedValue([] as never);
    vi.spyOn(AuditLogModel, 'create').mockResolvedValue([] as never);

    // 1. Shop Owner submits UTR payment for DELIVERY + POS
    const submission = await submitShopSubscriptionPayment({
      shopId,
      shopStatus: SHOP_STATUS.ACTIVE,
      actorUserId: ownerId,
      effectiveStatus: SUBSCRIPTION_STATUS.TRIAL,
      planId: String(plan._id),
      selectedModules: ['DELIVERY', 'POS'],
      billingMonths: 2,
      utrReference: 'UTR5544332211',
      quotationToken: quote.quotationToken,
      expectedPricingVersion: quote.pricingVersion,
      expectedTotalPaise: quote.totalPayablePaise,
    });

    expect(submission.payment.status).toBe(
      SAAS_PAYMENT_STATUS.PENDING_VERIFICATION
    );
    expect(submission.payment.amountPaise).toBe((99900 + 49900) * 2);
    // Modules MUST NOT unlock while verification is pending
    expect(subDoc.moduleEntitlements.some((m) => m.module === 'POS')).toBe(
      false
    );
    expect(subDoc.pricingSnapshot).toBeUndefined();

    // 2. Super Admin REJECT leaves entitlements completely unchanged
    vi.spyOn(SaaSSubscriptionPaymentModel, 'findById').mockReturnValue(
      buildChain(persistedPayment) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findById').mockReturnValue({
      session: vi.fn().mockResolvedValue(subDoc),
    } as never);
    vi.spyOn(SaaSSubscriptionPaymentModel, 'findOneAndUpdate').mockReturnValue(
      buildChain({
        ...persistedPayment,
        status: SAAS_PAYMENT_STATUS.REJECTED,
      }) as never
    );

    const rejected = await verifySaasSubscriptionPayment({
      paymentId: String(persistedPayment._id),
      actorUserId: adminId,
      action: 'REJECT',
      rejectionReason: 'UTR mismatch in bank statement',
    });
    expect(rejected.payment?.status).toBe(SAAS_PAYMENT_STATUS.REJECTED);
    expect(subDoc.moduleEntitlements.some((m) => m.module === 'POS')).toBe(
      false
    );

    // 3. Super Admin APPROVE activates paid POS + DELIVERY, preserves complimentary PICKUP, and saves pricingSnapshot
    persistedPayment.status = SAAS_PAYMENT_STATUS.PENDING_VERIFICATION;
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

    expect(subDoc.status).toBe(SUBSCRIPTION_STATUS.ACTIVE);
    expect(subDoc.monthlyPriceSnapshotPaise).toBe(99900 + 49900);
    const posGrant = subDoc.moduleEntitlements.find((m) => m.module === 'POS');
    const pickupGrant = subDoc.moduleEntitlements.find(
      (m) => m.module === 'PICKUP'
    );
    expect(posGrant?.status).toBe(MODULE_ENTITLEMENT_STATUS.ACTIVE);
    expect(posGrant?.isComplimentary).toBe(false);
    expect(pickupGrant?.status).toBe(MODULE_ENTITLEMENT_STATUS.ACTIVE);
    expect(pickupGrant?.isComplimentary).toBe(true);
    expect(subDoc.pricingSnapshot).toMatchObject({
      pricingVersion: quote.pricingVersion,
      netMonthlyPaise: 99900 + 49900,
    });
    expect(historyCreateSpy).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          eventType: SUBSCRIPTION_HISTORY_EVENT_TYPES.PAYMENT_VERIFIED_ACTIVATED,
          affectedModules: ['DELIVERY', 'POS'],
        }),
      ],
      undefined
    );
  });

  it('enforces RBAC, rejects client-submitted price overrides on API schemas, and schedules future plan revisions without overwriting existing subscriptions', async () => {
    const shopId = new mongoose.Types.ObjectId();
    const ownerId = new mongoose.Types.ObjectId();
    const adminId = new mongoose.Types.ObjectId();
    const plan = makeBasePlan({
      save: vi.fn().mockResolvedValue(true),
      toObject() {
        return this;
      },
      toJSON() {
        return this;
      },
    });

    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      buildChain({ _id: shopId, timezone: 'Asia/Kolkata' }) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain({
        _id: new mongoose.Types.ObjectId(),
        shopId,
        planId: plan._id,
        status: SUBSCRIPTION_STATUS.ACTIVE,
        monthlyPriceSnapshotPaise: 99900,
        customerLimitSnapshot: 500,
        employeeLimitSnapshot: 20,
      }) as never
    );
    vi.spyOn(PlanModel, 'findById').mockResolvedValue(plan as never);
    vi.spyOn(AuditLogModel, 'create').mockResolvedValue([] as never);

    // 1. Shop Owner blocked from admin pricing & quote endpoints (403 FORBIDDEN)
    const ownerApp = buildPricingApiApp((req) => {
      req.auth = {
        user: { _id: ownerId, role: USER_ROLES.SHOP_OWNER, shopId } as never,
        shop: { _id: shopId, status: SHOP_STATUS.ACTIVE } as never,
      };
      req.tenantShopId = String(shopId);
    });

    const forbiddenAdminQuote = await request(ownerApp)
      .post('/api/admin/subscriptions/quote')
      .send({ planId: String(plan._id) });
    expect(forbiddenAdminQuote.status).toBe(403);

    const forbiddenPlanUpdate = await request(ownerApp)
      .patch(`/api/admin/plans/${String(plan._id)}`)
      .send({ modulePricing: { DELIVERY: 100, PICKUP: 100, POS: 100 } });
    expect(forbiddenPlanUpdate.status).toBe(403);

    // 2. Client-submitted price/total overrides rejected by strict Zod validation (400)
    const tamperedSubmit = await request(ownerApp)
      .post('/api/shop/subscription/payments')
      .send({
        planId: String(plan._id),
        selectedModules: ['DELIVERY'],
        billingMonths: 1,
        utrReference: 'UTR1122334455',
        amountPaise: 100,
      });
    expect(tamperedSubmit.status).toBe(400);

    // 3. Shop Owner quote endpoint computes authoritative server breakdown
    vi.spyOn(PlanModel, 'findById').mockReturnValue(buildChain(plan) as never);
    const quoteRes = await request(ownerApp)
      .post('/api/shop/subscription/quote')
      .send({
        planId: String(plan._id),
        selectedModules: ['DELIVERY', 'PICKUP'],
        billingMonths: 1,
      });
    expect(quoteRes.status).toBe(200);
    expect(quoteRes.body.data.quote.netMonthlyPaise).toBe(124800);
    expect(quoteRes.body.data.quote.quotationToken).toBeTruthy();

    // 4. Super Admin schedules a future-dated plan pricing revision without overwriting current active rates or existing shops
    const subUpdateManySpy = vi.spyOn(ShopSubscriptionModel, 'updateMany');
    vi.spyOn(PlanModel, 'findById').mockResolvedValue(plan as never);

    const adminApp = buildPricingApiApp((req) => {
      req.auth = {
        user: { _id: adminId, role: USER_ROLES.SUPER_ADMIN } as never,
        shop: null,
      };
    });

    const futureDate = new Date(Date.now() + 30 * 86_400_000).toISOString();
    const planUpdateRes = await request(adminApp)
      .patch(`/api/admin/plans/${String(plan._id)}`)
      .send({
        monthlyPricePaise: 119900,
        modulePricing: { DELIVERY: 119900, PICKUP: 49900, POS: 59900 },
        pricingEffectiveFrom: futureDate,
        pricingChangeNote: 'Q3 rate revision',
      });

    expect(planUpdateRes.status).toBe(200);
    expect(subUpdateManySpy).not.toHaveBeenCalled();
    // Active root pricing preserved until future effective date
    expect(planUpdateRes.body.data.plan.monthlyPricePaise).toBe(99900);
    expect(
      planUpdateRes.body.data.plan.pricingSchedule.upcomingRevision
    ).toMatchObject({
      monthlyPricePaise: 119900,
      notes: 'Q3 rate revision',
    });
  });
});
