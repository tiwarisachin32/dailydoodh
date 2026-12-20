import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { env } from '../src/config/env.ts';
import {
  CUSTOMER_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  FULFILMENT_MODES,
  MODULE_ENTITLEMENT_SOURCES,
  MODULE_ENTITLEMENT_STATUS,
  PLATFORM_MODULES,
  PRODUCT_STATUS,
  SAAS_PAYMENT_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_FULFILMENT_MODES,
  SUBSCRIPTION_HISTORY_EVENT_TYPES,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
  type PlatformModule,
} from '../src/constants/domain.ts';
import { updateShopProfile } from '../src/controllers/shopController.ts';
import {
  requireHomeDeliveryAccess,
  requirePosSalesAccess,
  requireStorePickupAccess,
} from '../src/middleware/employeePermissions.ts';
import { requireShopModuleEntitlement } from '../src/middleware/subscription.ts';
import { validateRequest } from '../src/middleware/validate.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../src/models/CustomerDeliveryException.ts';
import { CustomerSubscriptionModel } from '../src/models/CustomerSubscription.ts';
import { DeliveryItemModel } from '../src/models/DeliveryItem.ts';
import { EmployeeProfileModel } from '../src/models/EmployeeProfile.ts';
import { PlanModel } from '../src/models/Plan.ts';
import { PlatformSettingsModel } from '../src/models/PlatformSettings.ts';
import { ProductModel } from '../src/models/Product.ts';
import { SaaSSubscriptionPaymentModel } from '../src/models/SaaSSubscriptionPayment.ts';
import { ShopCounterModel } from '../src/models/ShopCounter.ts';
import { ShopModel } from '../src/models/Shop.ts';
import {
  ShopSubscriptionModel,
  type IShopModuleEntitlement,
} from '../src/models/ShopSubscription.ts';
import { ShopSubscriptionHistoryModel } from '../src/models/ShopSubscriptionHistory.ts';
import { UserModel } from '../src/models/User.ts';
import { createCustomerSubscription } from '../src/services/customerSubscriptionService.ts';
import {
  createEmployee,
  updateEmployeePermissions,
} from '../src/services/employeeService.ts';
import {
  buildInitialShopModuleEntitlements,
  checkShopModuleObligations,
  resolveShopModuleEntitlements,
  updateShopModuleEntitlements,
} from '../src/services/moduleEntitlementService.ts';
import { verifySaasSubscriptionPayment } from '../src/services/saasSubscriptionService.ts';
import { asyncHandler } from '../src/utils/asyncHandler.ts';
import { AppError } from '../src/utils/errors.ts';
import { buildPermissionsForResponsibility } from '../src/utils/permissions.ts';
import {
  createShopSchema,
  updatePlanSchema,
  updateShopModuleEntitlementsSchema,
  updateShopProfileSchema,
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
    sort: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue(leaf),
      session: vi.fn().mockReturnValue(leaf),
      lean: vi.fn().mockResolvedValue(value),
      then: thenFn,
    }),
    session: vi.fn().mockReturnValue(leaf),
    lean: vi.fn().mockResolvedValue(value),
    then: thenFn,
  };
}

function makeSubRecord(entries: IShopModuleEntitlement[]) {
  return {
    status: SUBSCRIPTION_STATUS.ACTIVE,
    moduleEntitlements: entries,
  };
}

function buildTestExpressApp(injectReq: (req: Request) => void) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    injectReq(req);
    next();
  });

  app.get(
    '/shop/deliveries',
    requireShopModuleEntitlement(PLATFORM_MODULES.DELIVERY),
    (_req, res) => res.json({ success: true, module: 'DELIVERY' })
  );
  app.get(
    '/shop/pickups',
    requireShopModuleEntitlement(PLATFORM_MODULES.PICKUP),
    (_req, res) => res.json({ success: true, module: 'PICKUP' })
  );
  app.get(
    '/shop/pos/foundation',
    requireShopModuleEntitlement(PLATFORM_MODULES.POS),
    (_req, res) => res.json({ success: true, module: 'POS' })
  );
  app.get('/shop/billing/invoices', (_req, res) =>
    res.json({ success: true, historicalBillingReadable: true })
  );
  app.patch(
    '/shop/profile',
    validateRequest({ body: updateShopProfileSchema }),
    asyncHandler(updateShopProfile)
  );

  app.get(
    '/employee/deliveries',
    requireHomeDeliveryAccess(['canViewAssignedCustomers']),
    (_req, res) => res.json({ success: true, track: 'DELIVERY' })
  );
  app.get(
    '/employee/pickups',
    requireStorePickupAccess(['canViewPickupQueue']),
    (_req, res) => res.json({ success: true, track: 'PICKUP' })
  );
  app.get(
    '/employee/pos/catalog',
    requirePosSalesAccess(['canViewPosCatalog']),
    (_req, res) => res.json({ success: true, track: 'POS' })
  );

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        success: false,
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
        },
      });
      return;
    }
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: err instanceof Error ? err.message : 'Unexpected error',
      },
    });
  });

  return app;
}

afterEach(() => {
  env.enableStorePickupSubscriptions = false;
  env.enablePosSales = false;
  vi.restoreAllMocks();
});

describe('Phase 8.14.2A — Platform Module Entitlement Resolver & Combinations', () => {
  const allSevenCombinations: PlatformModule[][] = [
    ['DELIVERY'],
    ['PICKUP'],
    ['POS'],
    ['DELIVERY', 'PICKUP'],
    ['DELIVERY', 'POS'],
    ['PICKUP', 'POS'],
    ['DELIVERY', 'PICKUP', 'POS'],
  ];

  it('supports all 7 non-empty module combinations and rejects empty module selections', () => {
    const actorId = new mongoose.Types.ObjectId();
    const now = new Date('2026-06-01T08:00:00Z');

    for (const combo of allSevenCombinations) {
      const built = buildInitialShopModuleEntitlements({
        modules: combo,
        actorUserId: actorId,
        now,
      });
      const resolved = resolveShopModuleEntitlements({
        subscription: { moduleEntitlements: built },
        shop: {
          storePickupSettings: { enabled: true },
          posSettings: { enabled: true },
        },
        now,
      });

      expect(resolved.isLegacyDefault).toBe(false);
      expect(resolved.activeModules).toEqual(combo);
      expect(resolved.canUseHomeDelivery).toBe(combo.includes('DELIVERY'));
      expect(resolved.canUseStorePickup).toBe(combo.includes('PICKUP'));
      expect(resolved.canUsePos).toBe(combo.includes('POS'));
      expect(resolved.canUseHybrid).toBe(
        combo.includes('DELIVERY') && combo.includes('PICKUP')
      );
    }

    expect(() =>
      buildInitialShopModuleEntitlements({
        modules: [],
        plan: { includedModules: [], availableModules: [] },
        actorUserId: actorId,
        now,
      })
    ).not.toThrow(); // empty modules falls back to plan default; direct empty moduleEntitlements fails below:

    expect(() =>
      buildInitialShopModuleEntitlements({
        moduleEntitlements: [
          {
            module: 'DELIVERY',
            status: 'REVOKED',
            reason: 'Test revoke',
          },
        ],
        actorUserId: actorId,
        now,
      })
    ).toThrowError(
      expect.objectContaining({
        statusCode: 400,
        code: 'AT_LEAST_ONE_MODULE_REQUIRED',
      })
    );

    const zodEmptyModules = createShopSchema.safeParse({
      shopName: 'Test Dairy',
      ownerName: 'Test Owner',
      mobile: '9876543210',
      email: 'owner@testdairy.in',
      address: '12 Dairy Road',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      initialPassword: 'Password123',
      modules: [],
    });
    expect(zodEmptyModules.success).toBe(false);

    const zodEmptyPatch = updateShopModuleEntitlementsSchema.safeParse({
      moduleEntitlements: [],
    });
    expect(zodEmptyPatch.success).toBe(false);

    const zodEmptyPlan = updatePlanSchema.safeParse({
      includedModules: [],
    });
    expect(zodEmptyPlan.success).toBe(false);
  });

  it('defaults legacy subscriptions with undefined moduleEntitlements strictly to DELIVERY-only', () => {
    env.enableStorePickupSubscriptions = true;
    env.enablePosSales = true;

    const resolved = resolveShopModuleEntitlements({
      shop: {
        storePickupSettings: { enabled: true },
        posSettings: { enabled: true },
      },
      subscription: { moduleEntitlements: undefined },
    });

    expect(resolved.isLegacyDefault).toBe(true);
    expect(resolved.activeModules).toEqual(['DELIVERY']);
    expect(resolved.canUseHomeDelivery).toBe(true);
    expect(resolved.canUseStorePickup).toBe(false);
    expect(resolved.canUseHybrid).toBe(false);
    expect(resolved.canUsePos).toBe(false);
    expect(resolved.modules.DELIVERY.source).toBe(
      MODULE_ENTITLEMENT_SOURCES.LEGACY_DEFAULT
    );
    expect(resolved.modules.PICKUP.entitlementStatus).toBe('NOT_ENTITLED');
    expect(resolved.modules.PICKUP.blockingLayer).toBe('PLATFORM_NOT_ENTITLED');
    expect(resolved.modules.POS.entitlementStatus).toBe('NOT_ENTITLED');
    expect(resolved.modules.POS.blockingLayer).toBe('PLATFORM_NOT_ENTITLED');
  });

  it('enforces scheduled future activation, expiry boundary, revocation reasons, and complimentary reason rules', () => {
    const actorId = new mongoose.Types.ObjectId();

    // Complimentary access requires non-empty reason
    expect(() =>
      buildInitialShopModuleEntitlements({
        moduleEntitlements: [
          {
            module: 'DELIVERY',
            status: 'ACTIVE',
            source: 'PLAN_INCLUDED',
          },
          {
            module: 'POS',
            status: 'ACTIVE',
            isComplimentary: true,
            reason: '   ',
          },
        ],
        actorUserId: actorId,
      })
    ).toThrowError(
      expect.objectContaining({
        statusCode: 400,
        code: 'COMPLIMENTARY_REASON_REQUIRED',
      })
    );

    // Expiry <= effectiveFrom rejected
    expect(() =>
      buildInitialShopModuleEntitlements({
        moduleEntitlements: [
          {
            module: 'DELIVERY',
            status: 'ACTIVE',
            effectiveFrom: '2026-07-10',
            expiresAt: '2026-07-05',
          },
        ],
        actorUserId: actorId,
      })
    ).toThrowError(
      expect.objectContaining({
        statusCode: 400,
        code: 'INVALID_MODULE_DATE_RANGE',
      })
    );

    // Valid complimentary upcoming POS + expiring PICKUP + ACTIVE DELIVERY
    const built = buildInitialShopModuleEntitlements({
      moduleEntitlements: [
        {
          module: 'DELIVERY',
          status: 'ACTIVE',
          source: 'PLAN_INCLUDED',
          effectiveFrom: '2026-06-01',
        },
        {
          module: 'PICKUP',
          status: 'ACTIVE',
          source: 'PLATFORM_GRANTED',
          effectiveFrom: '2026-06-01',
          expiresAt: '2026-06-30',
        },
        {
          module: 'POS',
          status: 'ACTIVE',
          source: 'COMPLIMENTARY',
          isComplimentary: true,
          reason: 'Festival pilot bonus',
          effectiveFrom: '2026-07-01',
        },
      ],
      actorUserId: actorId,
      now: new Date('2026-06-01T10:00:00Z'),
    });

    // Mid-June: DELIVERY active, PICKUP active, POS upcoming
    const midJune = resolveShopModuleEntitlements({
      subscription: { moduleEntitlements: built },
      now: new Date('2026-06-15T10:00:00Z'),
    });
    expect(midJune.activeModules).toEqual(['DELIVERY', 'PICKUP']);
    expect(midJune.upcomingModules).toEqual(['POS']);
    expect(midJune.modules.POS.entitled).toBe(false);
    expect(midJune.modules.POS.entitlementStatus).toBe('UPCOMING');
    expect(midJune.modules.POS.blockingLayer).toBe('MODULE_UPCOMING');

    // Mid-July: DELIVERY active, PICKUP expired, POS active & complimentary
    const midJuly = resolveShopModuleEntitlements({
      subscription: { moduleEntitlements: built },
      now: new Date('2026-07-05T10:00:00Z'),
    });
    expect(midJuly.activeModules).toEqual(['DELIVERY', 'POS']);
    expect(midJuly.expiredModules).toEqual(['PICKUP']);
    expect(midJuly.modules.PICKUP.entitled).toBe(false);
    expect(midJuly.modules.PICKUP.entitlementStatus).toBe('EXPIRED');
    expect(midJuly.modules.PICKUP.blockingLayer).toBe('MODULE_EXPIRED');
    expect(midJuly.modules.POS.entitled).toBe(true);
    expect(midJuly.modules.POS.isComplimentary).toBe(true);
    expect(midJuly.modules.POS.reason).toBe('Festival pilot bonus');
  });
});

describe('Phase 8.14.2A — API Gateways, Hybrid Subscriptions, Non-Delivery Shops & Security', () => {
  const shopId = new mongoose.Types.ObjectId();
  const otherShopId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  const customerId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();

  function attachShopOwner(
    req: Request,
    entitlements?: IShopModuleEntitlement[]
  ) {
    req.auth = {
      user: {
        _id: ownerId,
        role: USER_ROLES.SHOP_OWNER,
        shopId,
      } as never,
      shop: {
        _id: shopId,
        status: SHOP_STATUS.ACTIVE,
        storePickupSettings: { enabled: true },
        posSettings: { enabled: true },
      } as never,
    };
    req.tenantShopId = String(shopId);
    req.subscriptionRecord =
      entitlements === undefined
        ? ({ status: SUBSCRIPTION_STATUS.ACTIVE, moduleEntitlements: undefined } as never)
        : (makeSubRecord(entitlements) as never);
    req.subscriptionState = {
      canMutateBusinessData: true,
      reason: null,
    } as never;
  }

  it('rejects HYBRID customer subscriptions unless BOTH DELIVERY and PICKUP are entitled', async () => {
    env.enableStorePickupSubscriptions = true;

    // Only PICKUP enabled (DELIVERY missing)
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain(
        makeSubRecord([
          {
            module: 'PICKUP',
            status: 'ACTIVE',
            source: 'PLATFORM_GRANTED',
            effectiveFrom: new Date('2026-01-01T00:00:00Z'),
            expiresAt: null,
            isComplimentary: false,
            reason: null,
            grantedBy: adminId,
            grantedAt: new Date('2026-01-01T00:00:00Z'),
          },
        ])
      ) as never
    );

    const customerCreateSpy = vi.spyOn(CustomerSubscriptionModel, 'create');

    await expect(
      createCustomerSubscription(shopId, String(customerId), String(ownerId), {
        productId: String(productId),
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.HYBRID,
        hybridFulfilmentSchedule: {
          defaultMode: FULFILMENT_MODES.HOME_DELIVERY,
          weekdayModes: {
            SUNDAY: FULFILMENT_MODES.STORE_PICKUP,
          },
        },
        pricingMode: 'STANDARD_RATE',
      })
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'HYBRID_MODULE_ENTITLEMENT_REQUIRED',
    });
    expect(customerCreateSpy).not.toHaveBeenCalled();

    // Only DELIVERY enabled (legacy default)
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain({
        status: SUBSCRIPTION_STATUS.ACTIVE,
        moduleEntitlements: undefined,
      }) as never
    );

    await expect(
      createCustomerSubscription(shopId, String(customerId), String(ownerId), {
        productId: String(productId),
        quantityBase: 1000,
        frequency: 'DAILY',
        deliveryShift: 'MORNING',
        fulfilmentMode: SUBSCRIPTION_FULFILMENT_MODES.HYBRID,
        hybridFulfilmentSchedule: {
          defaultMode: FULFILMENT_MODES.HOME_DELIVERY,
          weekdayModes: {
            SUNDAY: FULFILMENT_MODES.STORE_PICKUP,
          },
        },
        pricingMode: 'STANDARD_RATE',
      })
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'HYBRID_MODULE_ENTITLEMENT_REQUIRED',
    });
  });

  it('allows POS-only & Pickup-only shops without delivery routes and blocks home delivery endpoints', async () => {
    env.enableStorePickupSubscriptions = true;
    env.enablePosSales = true;

    const posOnlyEntitlements: IShopModuleEntitlement[] = [
      {
        module: 'POS',
        status: 'ACTIVE',
        source: 'PLATFORM_GRANTED',
        effectiveFrom: new Date('2026-01-01T00:00:00Z'),
        expiresAt: null,
        isComplimentary: false,
        reason: null,
        grantedBy: adminId,
        grantedAt: new Date('2026-01-01T00:00:00Z'),
      },
    ];

    const app = buildTestExpressApp((req) =>
      attachShopOwner(req, posOnlyEntitlements)
    );

    // Delivery & Pickup routes blocked, POS & historical billing allowed
    const delRes = await request(app).get('/shop/deliveries');
    expect(delRes.status).toBe(403);
    expect(delRes.body.error.code).toBe('MODULE_NOT_ENTITLED');

    const pickRes = await request(app).get('/shop/pickups');
    expect(pickRes.status).toBe(403);
    expect(pickRes.body.error.code).toBe('MODULE_NOT_ENTITLED');

    const posRes = await request(app).get('/shop/pos/foundation');
    expect(posRes.status).toBe(200);

    const billingRes = await request(app).get('/shop/billing/invoices');
    expect(billingRes.status).toBe(200);

    // Pickup-only shop creates STORE_PICKUP_ONLY employee cleanly with zero routes
    const pickupOnlyEntitlements = resolveShopModuleEntitlements({
      subscription: makeSubRecord([
        {
          module: 'PICKUP',
          status: 'ACTIVE',
          source: 'PLATFORM_GRANTED',
          effectiveFrom: new Date('2026-01-01T00:00:00Z'),
          expiresAt: null,
          isComplimentary: false,
          reason: null,
          grantedBy: adminId,
          grantedAt: new Date('2026-01-01T00:00:00Z'),
        },
      ]),
    });

    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain({
        status: SUBSCRIPTION_STATUS.ACTIVE,
        employeeLimitSnapshot: 10,
        moduleEntitlements: pickupOnlyEntitlements.rawEntitlements,
      }) as never
    );
    vi.spyOn(ShopCounterModel, 'findOne').mockReturnValue(
      buildChain({
        countedCustomers: 0,
        activeEmployees: 0,
        customerSeq: 0,
        employeeSeq: 0,
        routeSeq: 0,
        productSeq: 0,
        subscriptionSeq: 0,
      }) as never
    );
    vi.spyOn(ShopCounterModel, 'findOneAndUpdate').mockReturnValue(
      buildChain({ employeeSeq: 1 }) as never
    );
    vi.spyOn(UserModel, 'findOne').mockReturnValue(buildChain(null) as never);
    vi.spyOn(UserModel, 'create').mockResolvedValue([
      { _id: new mongoose.Types.ObjectId(), mobile: '9876543211' },
    ] as never);
    const empProfileCreateSpy = vi
      .spyOn(EmployeeProfileModel, 'create')
      .mockImplementation(async (docs) => [
        {
          ...(Array.isArray(docs) ? docs[0] : docs),
          _id: new mongoose.Types.ObjectId(),
          toJSON() {
            return this;
          },
        },
      ] as never);
    vi.spyOn(AuditLogModel, 'create').mockResolvedValue([] as never);

    const createdPickupEmp = await createEmployee(
      shopId,
      ownerId,
      {
        fullName: 'Counter Pickup Staff',
        mobile: '9876543211',
        preferredShift: 'MORNING',
        assignedRouteIds: [],
        initialPassword: 'DoodhCounter#942',
      },
      { moduleEntitlements: pickupOnlyEntitlements }
    );

    expect(empProfileCreateSpy).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          assignedRouteIds: [],
          permissions: expect.objectContaining({
            canHandleHomeDelivery: false,
            canHandleStorePickup: true,
            canHandlePosSales: false,
          }),
        }),
      ],
      undefined
    );
    expect(createdPickupEmp.employee.operationalResponsibility).toBe(
      'STORE_PICKUP_ONLY'
    );
  });

  it('prevents Shop Owner self-granting unentitled modules via profile settings or employee permissions', async () => {
    // Legacy shop: DELIVERY only
    const app = buildTestExpressApp((req) => attachShopOwner(req, undefined));

    vi.spyOn(ShopModel, 'findById').mockResolvedValue({
      _id: shopId,
      status: SHOP_STATUS.ACTIVE,
      posSettings: { enabled: false },
      storePickupSettings: { enabled: false },
      save: vi.fn(),
    } as never);

    const enablePosRes = await request(app)
      .patch('/shop/profile')
      .send({ posSettings: { enabled: true } });
    expect(enablePosRes.status).toBe(403);
    expect(enablePosRes.body.error.code).toBe('MODULE_NOT_ENTITLED');

    const enablePickupRes = await request(app)
      .patch('/shop/profile')
      .send({ storePickupSettings: { enabled: true } });
    expect(enablePickupRes.status).toBe(403);
    expect(enablePickupRes.body.error.code).toBe('MODULE_NOT_ENTITLED');

    // Shop Owner cannot create a POS employee when POS module is not entitled
    await expect(
      createEmployee(
        shopId,
        ownerId,
        {
          fullName: 'Unauthorized POS Staff',
          mobile: '9876543222',
          preferredShift: 'MORNING',
          operationalResponsibility: 'POS_ONLY',
          initialPassword: 'DoodhCounter#942',
        },
        {
          moduleEntitlements: resolveShopModuleEntitlements({
            subscription: { moduleEntitlements: undefined },
          }),
        }
      )
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'MODULE_NOT_ENTITLED',
    });
  });

  it('detects unresolved obligations before module restriction, enforces 409 unless confirmed, preserves employee DB permissions on revocation, and preserves entitlements across SaaS renewal', async () => {
    const subscriptionDoc = {
      _id: new mongoose.Types.ObjectId(),
      shopId,
      planId: new mongoose.Types.ObjectId(),
      status: SUBSCRIPTION_STATUS.ACTIVE,
      trialStartedAt: new Date('2026-01-01T00:00:00Z'),
      trialEndsAt: new Date('2026-03-01T00:00:00Z'),
      currentPeriodStart: new Date('2026-03-01T00:00:00Z'),
      currentPeriodEnd: new Date('2026-04-01T00:00:00Z'),
      gracePeriodEndsAt: new Date('2026-04-08T00:00:00Z'),
      monthlyPriceSnapshotPaise: 19900,
      customerLimitSnapshot: 250,
      employeeLimitSnapshot: 10,
      moduleEntitlements: [
        {
          module: 'DELIVERY',
          status: 'ACTIVE',
          source: 'PLAN_INCLUDED',
          effectiveFrom: new Date('2026-01-01T00:00:00Z'),
          expiresAt: null,
          isComplimentary: false,
          reason: null,
        },
        {
          module: 'PICKUP',
          status: 'ACTIVE',
          source: 'PLATFORM_GRANTED',
          effectiveFrom: new Date('2026-01-01T00:00:00Z'),
          expiresAt: null,
          isComplimentary: false,
          reason: null,
        },
      ] as IShopModuleEntitlement[],
      save: vi.fn().mockResolvedValue(true),
      toJSON() {
        return { ...this };
      },
    };

    vi.spyOn(ShopModel, 'findById').mockImplementation(
      () =>
        buildChain({
          _id: shopId,
          status: SHOP_STATUS.ACTIVE,
          timezone: 'Asia/Kolkata',
          posSettings: { enabled: false },
          storePickupSettings: { enabled: true },
        }) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockImplementation(
      () =>
        ({
          ...buildChain(subscriptionDoc),
          session: vi.fn().mockResolvedValue(subscriptionDoc),
        }) as never
    );
    vi.spyOn(PlanModel, 'findById').mockReturnValue(
      buildChain({
        _id: subscriptionDoc.planId,
        planCode: 'GROWTH',
        name: 'Growth',
      }) as never
    );
    vi.spyOn(CustomerSubscriptionModel, 'find').mockReturnValue(
      buildChain([
        {
          _id: new mongoose.Types.ObjectId(),
          customerId,
          subscriptionCode: 'SUB-001',
          fulfilmentMode: 'HYBRID',
        },
      ]) as never
    );
    vi.spyOn(DeliveryItemModel, 'countDocuments').mockReturnValue({
      session: vi.fn().mockResolvedValue(3),
    } as never);
    vi.spyOn(CustomerDeliveryExceptionModel, 'countDocuments').mockReturnValue({
      session: vi.fn().mockResolvedValue(1),
    } as never);

    // 1. Pre-check obligations catches active Hybrid/Pickup schedule + pending items
    const preCheck = await checkShopModuleObligations({
      shopId,
      targetModules: ['DELIVERY'],
    });
    expect(preCheck.modulesBeingRestricted).toEqual(['PICKUP']);
    expect(preCheck.obligations.hasBlockingObligations).toBe(true);
    expect(preCheck.obligations.pickup.activeOrPausedSubscriptionsCount).toBe(1);
    expect(preCheck.obligations.pickup.hybridSubscriptionsCount).toBe(1);
    expect(preCheck.obligations.pickup.pendingPickupItemsCount).toBe(3);

    // 2. PATCH without confirmUnresolvedObligations -> 409 UNRESOLVED_MODULE_OBLIGATIONS
    await expect(
      updateShopModuleEntitlements({
        shopId,
        actorUserId: adminId,
        moduleEntitlements: [
          { module: 'DELIVERY', status: 'ACTIVE', source: 'PLAN_INCLUDED' },
          {
            module: 'PICKUP',
            status: 'REVOKED',
            reason: 'Customer requested downgrade',
          },
        ],
        reason: 'Downgrade shop',
        confirmUnresolvedObligations: false,
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'UNRESOLVED_MODULE_OBLIGATIONS',
    });

    // 3. Confirmed restriction succeeds & writes ShopSubscriptionHistory + AuditLog
    const historyCreateSpy = vi
      .spyOn(ShopSubscriptionHistoryModel, 'create')
      .mockResolvedValue([] as never);
    const auditCreateSpy = vi
      .spyOn(AuditLogModel, 'create')
      .mockResolvedValue([] as never);

    const updated = await updateShopModuleEntitlements({
      shopId,
      actorUserId: adminId,
      moduleEntitlements: [
        { module: 'DELIVERY', status: 'ACTIVE', source: 'PLAN_INCLUDED' },
        {
          module: 'PICKUP',
          status: 'REVOKED',
          reason: 'Suspended pickup counter temporarily',
        },
      ],
      reason: 'Suspended pickup counter temporarily',
      confirmUnresolvedObligations: true,
    });

    expect(updated.moduleEntitlements.activeModules).toEqual(['DELIVERY']);
    expect(updated.moduleEntitlements.revokedModules).toEqual(['PICKUP']);
    expect(historyCreateSpy).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          eventType: SUBSCRIPTION_HISTORY_EVENT_TYPES.MODULE_REVOKED,
          affectedModules: ['DELIVERY', 'PICKUP'],
        }),
      ],
      undefined
    );
    expect(auditCreateSpy).toHaveBeenCalledTimes(1);

    // 4. Employee with preserved PICKUP DB permission stays stored in DB while live route fails with MODULE_REVOKED
    env.enableStorePickupSubscriptions = true;
    const empProfile = {
      _id: new mongoose.Types.ObjectId(),
      shopId,
      employeeCode: 'EMP-0002',
      fullName: 'Dual Track Employee',
      status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
      permissions: buildPermissionsForResponsibility(
        'HOME_DELIVERY_AND_STORE_PICKUP'
      ),
      save: vi.fn().mockResolvedValue(true),
      toJSON() {
        return this;
      },
    };

    vi.spyOn(EmployeeProfileModel, 'findOne').mockImplementation(
      () =>
        ({
          ...buildChain(empProfile),
        }) as never
    );

    const empApp = buildTestExpressApp((req) => {
      attachShopOwner(req, subscriptionDoc.moduleEntitlements);
      req.auth!.user = {
        _id: new mongoose.Types.ObjectId(),
        role: USER_ROLES.DELIVERY_EMPLOYEE,
        shopId,
      } as never;
    });

    const pickupAttempt = await request(empApp).get('/employee/pickups');
    expect(pickupAttempt.status).toBe(403);
    expect(pickupAttempt.body.error.code).toBe('MODULE_REVOKED');

    // Delivery track still works for the same employee
    const deliveryAttempt = await request(empApp).get('/employee/deliveries');
    expect(deliveryAttempt.status).toBe(200);

    // Owner cannot grant POS to this employee while POS is unentitled,
    // and employee DB pickup flags stay intact until explicitly unchecked
    await expect(
      updateEmployeePermissions(
        shopId,
        String(empProfile._id),
        ownerId,
        { canHandlePosSales: true },
        { moduleEntitlements: updated.moduleEntitlements }
      )
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'MODULE_NOT_ENTITLED',
    });

    // Unchecking preserved blocked track succeeds without error
    await updateEmployeePermissions(
      shopId,
      String(empProfile._id),
      ownerId,
      { canHandleStorePickup: false },
      { moduleEntitlements: updated.moduleEntitlements }
    );
    expect(empProfile.permissions.canHandleStorePickup).toBe(false);

    // 5. SaaS subscription payment verification preserves existing moduleEntitlements
    const paymentId = new mongoose.Types.ObjectId();
    vi.spyOn(SaaSSubscriptionPaymentModel, 'findById').mockReturnValue(
      buildChain({
        _id: paymentId,
        shopId,
        subscriptionId: subscriptionDoc._id,
        planId: subscriptionDoc.planId,
        planCodeSnapshot: 'GROWTH',
        planNameSnapshot: 'Growth',
        billingMonths: 1,
        monthlyPriceSnapshotPaise: 19900,
        amountPaise: 19900,
        customerLimitSnapshot: 250,
        employeeLimitSnapshot: 10,
        utrReference: '432198765432',
        status: SAAS_PAYMENT_STATUS.PENDING_VERIFICATION,
      }) as never
    );
    vi.spyOn(ShopSubscriptionModel, 'findById').mockReturnValue({
      session: vi.fn().mockResolvedValue(subscriptionDoc),
    } as never);
    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      buildChain({ singletonKey: 'GLOBAL', gracePeriodDays: 7 }) as never
    );
    vi.spyOn(SaaSSubscriptionPaymentModel, 'findOneAndUpdate').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: paymentId,
        status: SAAS_PAYMENT_STATUS.VERIFIED,
      }),
    } as never);
    vi.spyOn(ShopModel, 'findByIdAndUpdate').mockReturnValue({
      session: vi.fn().mockResolvedValue({}),
    } as never);

    await verifySaasSubscriptionPayment({
      paymentId: String(paymentId),
      actorUserId: adminId,
      action: 'APPROVE',
    });

    expect(subscriptionDoc.moduleEntitlements).toHaveLength(2);
    expect(subscriptionDoc.moduleEntitlements[0].module).toBe('DELIVERY');
    expect(subscriptionDoc.moduleEntitlements[1].status).toBe(
      MODULE_ENTITLEMENT_STATUS.REVOKED
    );

    // 6. Cross-tenant shop isolation: Shop B's request does not inherit Shop A's entitlements
    const shopBApp = buildTestExpressApp((req) => {
      req.auth = {
        user: {
          _id: ownerId,
          role: USER_ROLES.SHOP_OWNER,
          shopId: otherShopId,
        } as never,
        shop: { _id: otherShopId, status: SHOP_STATUS.ACTIVE } as never,
      };
      req.tenantShopId = String(otherShopId);
      req.subscriptionRecord = {
        status: SUBSCRIPTION_STATUS.ACTIVE,
        moduleEntitlements: undefined,
      } as never;
    });
    const shopBPosAttempt = await request(shopBApp).get('/shop/pos/foundation');
    expect(shopBPosAttempt.status).toBe(403);
    expect(shopBPosAttempt.body.error.code).toBe('MODULE_NOT_ENTITLED');
  });
});
