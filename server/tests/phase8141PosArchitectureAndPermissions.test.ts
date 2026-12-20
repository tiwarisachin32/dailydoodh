import express, { type NextFunction, type Request, type Response } from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/i18n', () => ({
  default: {
    t: (key: string, opts?: { defaultValue?: string }) =>
      opts?.defaultValue ?? key,
  },
}));

import {
  buildClientPermissionsForMode,
  deriveClientEmployeeResponsibility,
  hasAtLeastOneOperationalTrack,
  normalizeClientEmployeePermissions,
  toggleClientOperationalTrack,
} from '../../src/utils/employeePermissions.ts';
import {
  getMobileBottomNavItemsForRole,
  getNavItemsForRole,
} from '../../src/layouts/navConfig.ts';
import { env } from '../src/config/env.ts';
import {
  EMPLOYEE_DEFAULT_PERMISSIONS,
  EMPLOYEE_PROFILE_STATUS,
  EMPLOYEE_RESPONSIBILITY_MODES,
  POS_AUDIT_ACTIONS,
  POS_PAYMENT_METHODS,
  POS_SALE_STATUS,
  USER_ROLES,
} from '../src/constants/domain.ts';
import { getCurrentUser } from '../src/controllers/authController.ts';
import { handleListEmployeeProductOptions } from '../src/controllers/deliveryController.ts';
import {
  getEmployeeDashboard,
  getEmployeePickupCapabilitiesHandler,
} from '../src/controllers/employeeController.ts';
import {
  handleGetEmployeePosCatalog,
  handleGetEmployeePosFoundation,
  handleGetShopPosFoundation,
} from '../src/controllers/posController.ts';
import {
  getShopDashboard,
  updateShopProfile,
} from '../src/controllers/shopController.ts';
import {
  requireHomeDeliveryAccess,
  requirePosSalesAccess,
  requireStorePickupAccess,
} from '../src/middleware/employeePermissions.ts';
import { validateRequest } from '../src/middleware/validate.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { CustomerModel } from '../src/models/Customer.ts';
import { CustomerSubscriptionModel } from '../src/models/CustomerSubscription.ts';
import { DeliveryRouteModel } from '../src/models/DeliveryRoute.ts';
import { EmployeeLeaveModel } from '../src/models/EmployeeLeave.ts';
import { EmployeeProfileModel } from '../src/models/EmployeeProfile.ts';
import { PlatformSettingsModel } from '../src/models/PlatformSettings.ts';
import { ProductModel } from '../src/models/Product.ts';
import { ProductPriceModel } from '../src/models/ProductPrice.ts';
import { ShopModel } from '../src/models/Shop.ts';
import { ShopCounterModel } from '../src/models/ShopCounter.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import { UserModel } from '../src/models/User.ts';
import * as deliveryQueryService from '../src/services/deliveryQueryService.ts';
import * as employeeLeaveService from '../src/services/employeeLeaveService.ts';
import {
  createEmployee,
  updateEmployeePermissions,
} from '../src/services/employeeService.ts';
import * as entitlementService from '../src/services/entitlementService.ts';
import * as financeReportService from '../src/services/financeReportService.ts';
import * as operationsCalendarService from '../src/services/operationsCalendarService.ts';
import * as pickupService from '../src/services/pickupService.ts';
import * as subscriptionScheduleService from '../src/services/subscriptionScheduleService.ts';
import { asyncHandler } from '../src/utils/asyncHandler.ts';
import { AppError } from '../src/utils/errors.ts';
import {
  buildPermissionsForResponsibility,
  deriveEmployeeResponsibility,
  extractPosPermissions,
  mergeAndValidateEmployeePermissions,
  normalizeEmployeePermissions,
} from '../src/utils/permissions.ts';
import {
  createEmployeeSchema,
  employeeListQuerySchema,
  posCatalogQuerySchema,
  updateEmployeePermissionsSchema,
  updateShopProfileSchema,
} from '../src/validators/schemas.ts';

function buildChain<T>(value: T) {
  const leaf: Record<string, unknown> = {
    lean: vi.fn().mockResolvedValue(value),
  };
  leaf.session = vi.fn().mockReturnValue(leaf);
  leaf.sort = vi.fn().mockReturnValue(leaf);
  return {
    select: vi.fn().mockReturnValue(leaf),
    sort: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue(leaf),
      session: vi.fn().mockReturnValue(leaf),
      lean: vi.fn().mockResolvedValue(value),
    }),
    populate: vi.fn().mockReturnValue(leaf),
    session: vi.fn().mockReturnValue(leaf),
    lean: vi.fn().mockResolvedValue(value),
  };
}

function buildAllModulesSubscription(extra: Record<string, unknown> = {}) {
  return {
    status: 'ACTIVE',
    moduleEntitlements: [
      {
        module: 'DELIVERY',
        status: 'ACTIVE',
        source: 'PLATFORM_GRANTED',
        effectiveFrom: new Date('2025-01-01T00:00:00Z'),
        expiresAt: null,
        isComplimentary: false,
        reason: null,
      },
      {
        module: 'PICKUP',
        status: 'ACTIVE',
        source: 'PLATFORM_GRANTED',
        effectiveFrom: new Date('2025-01-01T00:00:00Z'),
        expiresAt: null,
        isComplimentary: false,
        reason: null,
      },
      {
        module: 'POS',
        status: 'ACTIVE',
        source: 'PLATFORM_GRANTED',
        effectiveFrom: new Date('2025-01-01T00:00:00Z'),
        expiresAt: null,
        isComplimentary: false,
        reason: null,
      },
    ],
    ...extra,
  };
}

function buildTestApp(injectReq: (req: Request) => void) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    injectReq(req);
    next();
  });

  app.get('/delivery-route', requireHomeDeliveryAccess(), (_req, res) => {
    res.json({ success: true, data: { route: 'delivery' } });
  });
  app.get(
    '/pickups/capabilities',
    requireStorePickupAccess(['canViewPickupQueue']),
    asyncHandler(getEmployeePickupCapabilitiesHandler)
  );
  app.get('/products', asyncHandler(handleListEmployeeProductOptions));
  app.get('/auth/me', asyncHandler(getCurrentUser));

  app.get('/employee/dashboard', asyncHandler(getEmployeeDashboard));
  app.get(
    '/employee/pos/foundation',
    requirePosSalesAccess(),
    asyncHandler(handleGetEmployeePosFoundation)
  );
  app.get(
    '/employee/pos/catalog',
    requirePosSalesAccess(['canViewPosCatalog']),
    validateRequest({ query: posCatalogQuerySchema }),
    asyncHandler(handleGetEmployeePosCatalog)
  );

  app.get('/shop/dashboard', asyncHandler(getShopDashboard));
  app.get('/shop/pos/foundation', asyncHandler(handleGetShopPosFoundation));
  app.patch(
    '/shop/profile',
    validateRequest({ body: updateShopProfileSchema }),
    asyncHandler(updateShopProfile)
  );

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        success: false,
        error: { code: err.code, message: err.message },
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
  env.enablePosSales = false;
  vi.restoreAllMocks();
});

describe('Phase 8.14.1 — POS Permissions, 7 Responsibility Combinations & Schemas', () => {
  it('defaults legacy/undefined permissions to HOME_DELIVERY_ONLY with POS disabled', () => {
    const normalized = normalizeEmployeePermissions(undefined);
    expect(normalized).toEqual(EMPLOYEE_DEFAULT_PERMISSIONS);
    expect(normalized.canHandleHomeDelivery).toBe(true);
    expect(normalized.canHandleStorePickup).toBe(false);
    expect(normalized.canHandlePosSales).toBe(false);
    expect(normalized.canViewPosCatalog).toBe(false);
    expect(normalized.canCreatePosSale).toBe(false);
    expect(normalized.canApplyPosDiscount).toBe(false);
    expect(normalized.canCancelPosSale).toBe(false);
    expect(normalized.canRefundPosSale).toBe(false);
    expect(normalized.canAccessPosReceipts).toBe(false);
    expect(deriveEmployeeResponsibility(undefined)).toBe(
      EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_ONLY
    );
  });

  it('clears stale POS sub-flags on disabled POS tracks as defense-in-depth', () => {
    const normalized = normalizeEmployeePermissions({
      canHandleHomeDelivery: true,
      canHandleStorePickup: false,
      canHandlePosSales: false,
      canViewPosCatalog: true,
      canCreatePosSale: true,
      canApplyPosDiscount: true,
      canCancelPosSale: true,
      canRefundPosSale: true,
      canAccessPosReceipts: true,
    });
    expect(normalized.canHandlePosSales).toBe(false);
    expect(normalized.canViewPosCatalog).toBe(false);
    expect(normalized.canCreatePosSale).toBe(false);
    expect(normalized.canApplyPosDiscount).toBe(false);
    expect(normalized.canCancelPosSale).toBe(false);
    expect(normalized.canRefundPosSale).toBe(false);
    expect(normalized.canAccessPosReceipts).toBe(false);
    expect(deriveEmployeeResponsibility(normalized)).toBe('HOME_DELIVERY_ONLY');
  });

  it('derives and builds all 7 operational responsibility modes while preserving financial flags', () => {
    const baseWithFinancials = {
      canCollectPayment: true,
      canViewAssignedCustomerBalance: true,
    };

    const expectations: Array<{
      mode: keyof typeof EMPLOYEE_RESPONSIBILITY_MODES;
      d: boolean;
      p: boolean;
      pos: boolean;
    }> = [
      { mode: 'HOME_DELIVERY_ONLY', d: true, p: false, pos: false },
      { mode: 'STORE_PICKUP_ONLY', d: false, p: true, pos: false },
      { mode: 'POS_ONLY', d: false, p: false, pos: true },
      { mode: 'HOME_DELIVERY_AND_STORE_PICKUP', d: true, p: true, pos: false },
      { mode: 'HOME_DELIVERY_AND_POS', d: true, p: false, pos: true },
      { mode: 'STORE_PICKUP_AND_POS', d: false, p: true, pos: true },
      { mode: 'ALL_OPERATIONS', d: true, p: true, pos: true },
    ];

    for (const item of expectations) {
      const built = buildPermissionsForResponsibility(
        item.mode,
        baseWithFinancials
      );
      expect(built.canHandleHomeDelivery).toBe(item.d);
      expect(built.canHandleStorePickup).toBe(item.p);
      expect(built.canHandlePosSales).toBe(item.pos);
      expect(built.canCollectPayment).toBe(true);
      expect(built.canViewAssignedCustomerBalance).toBe(true);
      expect(deriveEmployeeResponsibility(built)).toBe(item.mode);

      if (item.pos) {
        expect(built.canViewPosCatalog).toBe(true);
        expect(built.canCreatePosSale).toBe(true);
        expect(built.canAccessPosReceipts).toBe(true);
        expect(built.canApplyPosDiscount).toBe(false);
        expect(built.canCancelPosSale).toBe(false);
        expect(built.canRefundPosSale).toBe(false);
      } else {
        expect(built.canViewPosCatalog).toBe(false);
        expect(built.canCreatePosSale).toBe(false);
        expect(built.canAccessPosReceipts).toBe(false);
      }
    }

    const posExtracted = extractPosPermissions(
      buildPermissionsForResponsibility('POS_ONLY')
    );
    expect(Object.keys(posExtracted).sort()).toEqual([
      'canAccessPosReceipts',
      'canApplyPosDiscount',
      'canCancelPosSale',
      'canCreatePosSale',
      'canHandlePosSales',
      'canRefundPosSale',
      'canViewPosCatalog',
    ]);
  });

  it('rejects disabling all 3 operational tracks with 400 INVALID_OPERATIONAL_RESPONSIBILITY', () => {
    try {
      mergeAndValidateEmployeePermissions(undefined, {
        canHandleHomeDelivery: false,
        canHandleStorePickup: false,
        canHandlePosSales: false,
      });
      expect.unreachable('Expected INVALID_OPERATIONAL_RESPONSIBILITY');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(400);
      expect((err as AppError).code).toBe('INVALID_OPERATIONAL_RESPONSIBILITY');
    }
  });

  it('validates Zod schemas for POS employee creation, permission patches, shop posSettings, and catalog query', () => {
    const posOnlyCreate = createEmployeeSchema.parse({
      fullName: 'Counter Cashier',
      mobile: '9876543211',
      preferredShift: 'MORNING',
      operationalResponsibility: 'POS_ONLY',
      generateTempPassword: true,
    });
    expect(posOnlyCreate.operationalResponsibility).toBe('POS_ONLY');
    expect(posOnlyCreate.assignedRouteIds ?? []).toEqual([]);

    const allOpsCreate = createEmployeeSchema.parse({
      fullName: 'All Ops Manager',
      mobile: '9876543212',
      preferredShift: 'BOTH',
      operationalResponsibility: 'ALL_OPERATIONS',
      generateTempPassword: true,
    });
    expect(allOpsCreate.operationalResponsibility).toBe('ALL_OPERATIONS');

    expect(
      employeeListQuerySchema.parse({ responsibility: 'POS_ONLY' }).responsibility
    ).toBe('POS_ONLY');
    expect(
      employeeListQuerySchema.parse({ responsibility: 'ALL_OPERATIONS' })
        .responsibility
    ).toBe('ALL_OPERATIONS');

    const permPatch = updateEmployeePermissionsSchema.parse({
      operationalResponsibility: 'STORE_PICKUP_AND_POS',
      canApplyPosDiscount: true,
      canRefundPosSale: false,
    });
    expect(permPatch.operationalResponsibility).toBe('STORE_PICKUP_AND_POS');
    expect(permPatch.canApplyPosDiscount).toBe(true);
    expect(() =>
      updateEmployeePermissionsSchema.parse({ unknownPosFlag: true })
    ).toThrow();

    const shopPatch = updateShopProfileSchema.parse({
      posSettings: {
        enabled: true,
        allowDiscounts: true,
        maxDiscountPercent: 15,
        allowRegisteredCustomerAssociation: true,
        allowWalkInCredit: false,
        defaultReceiptPrefix: 'POS',
        posNotes: 'Counter shift rules verified',
      },
    });
    expect(shopPatch.posSettings?.defaultReceiptPrefix).toBe('POS');
    expect(() =>
      updateShopProfileSchema.parse({
        posSettings: { posNotes: '<script>alert(1)</script>' },
      })
    ).toThrow();
    expect(() =>
      updateShopProfileSchema.parse({
        posSettings: { defaultReceiptPrefix: 'POS!@#' },
      })
    ).toThrow();
    expect(() =>
      updateShopProfileSchema.parse({
        posSettings: { maxDiscountPercent: 101 },
      })
    ).toThrow();

    const catalogQuery = posCatalogQuerySchema.parse({
      search: 'Milk',
      category: 'MILK',
    });
    expect(catalogQuery.category).toBe('MILK');
    expect(() => posCatalogQuerySchema.parse({ extraParam: 'x' })).toThrow();
  });
});

describe('Phase 8.14.1 — Employee Creation & Permission Transitions with Audit Logs', () => {
  const shopAId = new mongoose.Types.ObjectId();
  const shopBId = new mongoose.Types.ObjectId();
  const actorUserId = new mongoose.Types.ObjectId();
  const newUserId = new mongoose.Types.ObjectId();
  const newProfileId = new mongoose.Types.ObjectId();

  it('creates POS_ONLY employee without route assignment and records POS audit metadata', async () => {
    vi.spyOn(UserModel, 'findOne').mockReturnValue(buildChain(null) as never);
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain(buildAllModulesSubscription({ employeeLimitSnapshot: 10 })) as never
    );
    vi.spyOn(ShopCounterModel, 'findOne').mockReturnValue(
      buildChain({
        countedCustomers: 0,
        activeEmployees: 1,
        customerSeq: 0,
        employeeSeq: 1,
        routeSeq: 0,
        productSeq: 0,
        subscriptionSeq: 0,
      }) as never
    );
    vi.spyOn(ShopCounterModel, 'findOneAndUpdate').mockReturnValue(
      buildChain({ employeeSeq: 2 }) as never
    );
    vi.spyOn(UserModel, 'create').mockResolvedValue([
      { _id: newUserId, role: USER_ROLES.DELIVERY_EMPLOYEE },
    ] as never);
    vi.spyOn(EmployeeProfileModel, 'create').mockResolvedValue([
      {
        _id: newProfileId,
        shopId: shopAId,
        userId: newUserId,
        employeeCode: 'EMP-0002',
        preferredShift: 'MORNING',
        assignedRouteIds: [],
        toJSON() {
          return {
            _id: newProfileId,
            shopId: shopAId,
            employeeCode: 'EMP-0002',
            assignedRouteIds: [],
          };
        },
      },
    ] as never);
    const auditSpy = vi
      .spyOn(AuditLogModel, 'create')
      .mockResolvedValue({} as never);

    const created = await createEmployee(shopAId, actorUserId, {
      fullName: 'Meera Counter',
      mobile: '9876543299',
      preferredShift: 'MORNING',
      operationalResponsibility: 'POS_ONLY',
      assignedRouteIds: [],
      generateTempPassword: true,
    });

    expect(created.employee.operationalResponsibility).toBe('POS_ONLY');
    expect(created.employee.permissions.canHandleHomeDelivery).toBe(false);
    expect(created.employee.permissions.canHandleStorePickup).toBe(false);
    expect(created.employee.permissions.canHandlePosSales).toBe(true);
    expect(created.employee.permissions.canViewPosCatalog).toBe(true);
    expect(auditSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'EMPLOYEE_CREATED',
        shopId: shopAId,
        actorUserId,
        safeMetadata: expect.objectContaining({
          assignedRouteCount: 0,
          operationalResponsibility: 'POS_ONLY',
          canHandleHomeDelivery: false,
          canHandleStorePickup: false,
          canHandlePosSales: true,
        }),
      })
    );
  });

  it('audits ALL_OPERATIONS permission update and enforces cross-shop 404', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain(buildAllModulesSubscription()) as never
    );
    const saveMock = vi.fn().mockResolvedValue(undefined);
    const employeeDoc = {
      _id: newProfileId,
      shopId: shopAId,
      userId: newUserId,
      employeeCode: 'EMP-0002',
      permissions: buildPermissionsForResponsibility('POS_ONLY'),
      save: saveMock,
      toJSON() {
        return {
          _id: this._id,
          shopId: this.shopId,
          employeeCode: this.employeeCode,
          permissions: this.permissions,
        };
      },
    };

    vi.spyOn(EmployeeProfileModel, 'findOne').mockImplementation(((
      query?: Record<string, unknown>
    ) => {
      if (query && String(query.shopId) === String(shopAId)) {
        return Promise.resolve(employeeDoc);
      }
      return Promise.resolve(null);
    }) as never);
    const auditSpy = vi
      .spyOn(AuditLogModel, 'create')
      .mockResolvedValue({} as never);

    await expect(
      updateEmployeePermissions(shopBId, String(newProfileId), actorUserId, {
        operationalResponsibility: 'ALL_OPERATIONS',
      })
    ).rejects.toMatchObject({ statusCode: 404 });

    const updated = await updateEmployeePermissions(
      shopAId,
      String(newProfileId),
      actorUserId,
      { operationalResponsibility: 'ALL_OPERATIONS' }
    );

    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(updated.operationalResponsibility).toBe('ALL_OPERATIONS');
    expect(updated.permissions.canHandleHomeDelivery).toBe(true);
    expect(updated.permissions.canHandleStorePickup).toBe(true);
    expect(updated.permissions.canHandlePosSales).toBe(true);
    expect(auditSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'EMPLOYEE_PERMISSIONS_UPDATED',
        safeMetadata: expect.objectContaining({
          previousResponsibility: 'POS_ONLY',
          operationalResponsibility: 'ALL_OPERATIONS',
        }),
      })
    );
  });
});

describe('Phase 8.14.1 — Route Guard Matrix, Feature/Shop Gates & Standard-Rate Isolation', () => {
  const shopAId = new mongoose.Types.ObjectId();
  const shopBId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();
  const profileId = new mongoose.Types.ObjectId();
  const productId1 = new mongoose.Types.ObjectId();
  const productId2 = new mongoose.Types.ObjectId();

  const attachEmployeeAuth = (req: Request, shopId = shopAId) => {
    req.auth = {
      user: {
        _id: userId,
        role: USER_ROLES.DELIVERY_EMPLOYEE,
        shopId,
        name: 'Counter Staff',
        mobile: '9876500010',
        status: 'ACTIVE',
        mustChangePassword: false,
        toJSON() {
          return {
            _id: String(userId),
            role: USER_ROLES.DELIVERY_EMPLOYEE,
            shopId: String(shopId),
            name: 'Counter Staff',
            mobile: '9876500010',
            status: 'ACTIVE',
            mustChangePassword: false,
          };
        },
      } as never,
      shop: { _id: shopId, shopName: 'Fresh Dairy', shopCode: 'FD-01' } as never,
    };
    req.tenantShopId = String(shopId);
    req.subscriptionState = {
      effectiveStatus: 'ACTIVE',
      canMutateBusinessData: true,
      isReadOnly: false,
    } as never;
  };

  it('blocks POS_ONLY on delivery, pickup, and /products while allowing /pos/foundation', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain(buildAllModulesSubscription()) as never
    );
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildChain({
        _id: profileId,
        shopId: shopAId,
        employeeCode: 'EMP-POS1',
        fullName: 'POS Only',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: buildPermissionsForResponsibility('POS_ONLY'),
      }) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      buildChain({ posSettings: { enabled: false } }) as never
    );

    const app = buildTestApp((req) => attachEmployeeAuth(req));

    const deliveryRes = await request(app).get('/delivery-route');
    expect(deliveryRes.status).toBe(403);
    expect(deliveryRes.body.error.code).toBe('HOME_DELIVERY_PERMISSION_REQUIRED');

    const pickupRes = await request(app).get('/pickups/capabilities');
    expect(pickupRes.status).toBe(403);
    expect(pickupRes.body.error.code).toBe('STORE_PICKUP_PERMISSION_REQUIRED');

    const prodRes = await request(app).get('/products');
    expect(prodRes.status).toBe(403);
    expect(prodRes.body.error.code).toBe('PERMISSION_DENIED');

    const foundationRes = await request(app).get('/employee/pos/foundation');
    expect(foundationRes.status).toBe(200);
    expect(foundationRes.body.data.operationalResponsibility).toBe('POS_ONLY');
    expect(foundationRes.body.data.featureEnabled).toBe(false);
    expect(foundationRes.body.data.posEnabled).toBe(false);
    expect(foundationRes.body.data.posModuleStatus).toBe('DISABLED_BY_GATE');
    expect(foundationRes.body.data.invoiceAndLedgerIsolated).toBe(true);
    expect(foundationRes.body.data.foundationOnly).toBe(true);
  });

  it('enforces dual-track permissions and blocks POS_ONLY missing canViewPosCatalog on /employee/pos/catalog', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain(buildAllModulesSubscription()) as never
    );
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildChain({
        _id: profileId,
        shopId: shopAId,
        employeeCode: 'EMP-DUAL',
        fullName: 'Dual Track',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: buildPermissionsForResponsibility('HOME_DELIVERY_AND_POS'),
      }) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      buildChain({ posSettings: { enabled: false } }) as never
    );

    const app = buildTestApp((req) => attachEmployeeAuth(req));
    expect((await request(app).get('/delivery-route')).status).toBe(200);
    expect((await request(app).get('/pickups/capabilities')).status).toBe(403);
    expect((await request(app).get('/employee/pos/foundation')).status).toBe(200);

    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildChain({
        _id: profileId,
        shopId: shopAId,
        employeeCode: 'EMP-NOCA',
        fullName: 'No Catalog',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: {
          canHandleHomeDelivery: false,
          canHandleStorePickup: false,
          canHandlePosSales: true,
          canViewPosCatalog: false,
        },
      }) as never
    );

    expect((await request(app).get('/employee/pos/foundation')).status).toBe(200);
    const catalogRes = await request(app).get('/employee/pos/catalog');
    expect(catalogRes.status).toBe(403);
    expect(catalogRes.body.error.code).toBe('PERMISSION_DENIED');
  });

  it('enforces platform gate (409 POS_SALES_DISABLED), shop gate (409 SHOP_POS_DISABLED), and exposes only standard rates when enabled', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain(buildAllModulesSubscription()) as never
    );
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildChain({
        _id: profileId,
        shopId: shopAId,
        employeeCode: 'EMP-POS2',
        fullName: 'Counter Cashier',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: buildPermissionsForResponsibility('POS_ONLY'),
      }) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      buildChain({ posSettings: { enabled: true } }) as never
    );

    const app = buildTestApp((req) => attachEmployeeAuth(req));

    // 1. Platform gate closed
    env.enablePosSales = false;
    const platformBlocked = await request(app).get('/employee/pos/catalog');
    expect(platformBlocked.status).toBe(409);
    expect(platformBlocked.body.error.code).toBe('POS_SALES_DISABLED');

    // 2. Platform open, shop disabled
    env.enablePosSales = true;
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      buildChain({ posSettings: { enabled: false } }) as never
    );
    const shopBlocked = await request(app).get('/employee/pos/catalog');
    expect(shopBlocked.status).toBe(409);
    expect(shopBlocked.body.error.code).toBe('SHOP_POS_DISABLED');

    // 3. Both gates open -> standard rates only, strict tenant scope
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      buildChain({ posSettings: { enabled: true } }) as never
    );
    const prodFindSpy = vi.spyOn(ProductModel, 'find').mockReturnValue(
      buildChain([
        {
          _id: productId1,
          productCode: 'PRD-0001',
          name: 'Buffalo Milk',
          category: 'MILK',
          baseUnit: 'ML',
          displayUnit: 'LITRE',
          pricingQuantityBase: 1000,
          minimumQuantityBase: 500,
          quantityStepBase: 250,
        },
        {
          _id: productId2,
          productCode: 'PRD-0002',
          name: 'Curd Cup',
          category: 'CURD',
          baseUnit: 'GRAM',
          displayUnit: 'KG',
          pricingQuantityBase: 500,
          minimumQuantityBase: 500,
          quantityStepBase: 500,
        },
      ]) as never
    );
    vi.spyOn(ProductPriceModel, 'find').mockReturnValue(
      buildChain([
        {
          productId: productId1,
          pricePaise: 7200,
          pricingQuantityBase: 1000,
          effectiveFromDate: '2025-01-01',
          effectiveToDateExclusive: null,
          status: 'ACTIVE',
        },
      ]) as never
    );

    const enabledRes = await request(app).get('/employee/pos/catalog');
    expect(enabledRes.status).toBe(200);
    expect(enabledRes.body.data.foundationOnly).toBe(true);
    expect(enabledRes.body.data.items).toHaveLength(2);
    expect(enabledRes.body.data.items[0].sellingPricePaise).toBe(7200);
    expect(enabledRes.body.data.items[1].sellingPricePaise).toBeNull();
    // Never expose customer fixed rates, dues, invoices, or balances
    expect(enabledRes.body.data.items[0].fixedPricePaise).toBeUndefined();
    expect(enabledRes.body.data.items[0].customerBalancePaise).toBeUndefined();
    expect(enabledRes.body.data.totalRevenuePaise).toBeUndefined();
    expect(prodFindSpy).toHaveBeenCalledWith(
      expect.objectContaining({ shopId: String(shopAId), status: 'ACTIVE' })
    );
  });

  it('blocks cross-shop employee access with 403 EMPLOYEE_INACTIVE', async () => {
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildChain(null) as never
    );

    const app = buildTestApp((req) => attachEmployeeAuth(req, shopBId));
    const res = await request(app).get('/employee/pos/foundation');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('EMPLOYEE_INACTIVE');
  });
});

describe('Phase 8.14.1 — Shop Settings Partial Merge, /auth/me, Dashboards & Foundation Responses', () => {
  const shopId = new mongoose.Types.ObjectId();
  const ownerUserId = new mongoose.Types.ObjectId();
  const empUserId = new mongoose.Types.ObjectId();
  const empProfileId = new mongoose.Types.ObjectId();

  it('partially updates posSettings without clobbering existing counter rules and records audit log', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain(buildAllModulesSubscription()) as never
    );
    const saveMock = vi.fn().mockResolvedValue(undefined);
    const shopDoc = {
      _id: shopId,
      shopCode: 'SHP-01',
      shopName: 'Sunrise Dairy',
      posSettings: {
        enabled: false,
        allowDiscounts: true,
        maxDiscountPercent: 12,
        allowRegisteredCustomerAssociation: true,
        allowWalkInCredit: false,
        defaultReceiptPrefix: 'SUNPOS',
        posNotes: 'Morning counter',
      },
      save: saveMock,
      toJSON() {
        return {
          _id: this._id,
          shopCode: this.shopCode,
          shopName: this.shopName,
          posSettings: this.posSettings,
        };
      },
    };

    vi.spyOn(ShopModel, 'findById').mockResolvedValue(shopDoc as never);
    const auditSpy = vi
      .spyOn(AuditLogModel, 'create')
      .mockResolvedValue({} as never);

    const app = buildTestApp((req) => {
      req.auth = {
        user: { _id: ownerUserId, role: USER_ROLES.SHOP_OWNER, shopId } as never,
        shop: shopDoc as never,
      };
      req.tenantShopId = String(shopId);
    });

    const res = await request(app)
      .patch('/shop/profile')
      .send({ posSettings: { enabled: true } });

    expect(res.status).toBe(200);
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(res.body.data.shop.posSettings).toEqual({
      enabled: true,
      allowDiscounts: true,
      maxDiscountPercent: 12,
      allowRegisteredCustomerAssociation: true,
      allowWalkInCredit: false,
      defaultReceiptPrefix: 'SUNPOS',
      posNotes: 'Morning counter',
    });
    expect(auditSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'SHOP_PROFILE_UPDATED',
        shopId,
        actorUserId: ownerUserId,
      })
    );
  });

  it('includes posFeatureEnabled & employeeResponsibility in /auth/me and POS fields in dashboards & shop foundation', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildChain(
        buildAllModulesSubscription({
          shopId,
          status: 'ACTIVE',
          currentPeriodEnd: new Date(Date.now() + 86_400_000 * 30),
          customerLimitSnapshot: 200,
          employeeLimitSnapshot: 10,
        })
      ) as never
    );
    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      buildChain({
        singletonKey: 'GLOBAL',
        gracePeriodDays: 7,
        supportEmail: 'help@dailydoodh.in',
        supportMobile: '9999999999',
      }) as never
    );
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildChain({
        _id: empProfileId,
        shopId,
        employeeCode: 'EMP-009',
        fullName: 'Counter Lead',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        preferredShift: 'MORNING',
        assignedRouteIds: [],
        permissions: buildPermissionsForResponsibility('ALL_OPERATIONS'),
      }) as never
    );
    vi.spyOn(ShopModel, 'findById').mockReturnValue(
      buildChain({
        _id: shopId,
        shopCode: 'SHP-01',
        shopName: 'Sunrise Dairy',
        city: 'Pune',
        state: 'MH',
        timezone: 'Asia/Kolkata',
        status: 'ACTIVE',
        allowEmployeePaymentCollection: false,
        posSettings: { enabled: true },
      }) as never
    );
    vi.spyOn(EmployeeLeaveModel, 'find').mockReturnValue(buildChain([]) as never);
    vi.spyOn(CustomerModel, 'find').mockReturnValue(buildChain([]) as never);
    vi.spyOn(CustomerModel, 'countDocuments').mockResolvedValue(0 as never);
    vi.spyOn(EmployeeProfileModel, 'find').mockReturnValue(
      buildChain([
        {
          status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
          permissions: buildPermissionsForResponsibility('POS_ONLY'),
        },
        {
          status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
          permissions: buildPermissionsForResponsibility('HOME_DELIVERY_ONLY'),
        },
      ]) as never
    );
    vi.spyOn(DeliveryRouteModel, 'countDocuments').mockResolvedValue(2 as never);
    vi.spyOn(ProductModel, 'find').mockReturnValue(
      buildChain([{ _id: new mongoose.Types.ObjectId(), status: 'ACTIVE' }]) as never
    );
    vi.spyOn(ProductPriceModel, 'find').mockReturnValue(buildChain([]) as never);
    vi.spyOn(CustomerSubscriptionModel, 'find').mockReturnValue(
      buildChain([]) as never
    );
    vi.spyOn(
      subscriptionScheduleService,
      'getDailyRequirementsForecast'
    ).mockResolvedValue({
      scheduledCustomersCount: 0,
      expectedDeliveryLinesCount: 0,
      unassignedDeliveriesCount: 0,
      morningTotalsByUnit: [],
      eveningTotalsByUnit: [],
      productTotals: [],
    } as never);
    vi.spyOn(deliveryQueryService, 'getEmployeeDeliverySummary').mockResolvedValue({
      date: '2026-12-14',
      shift: 'ALL',
      stops: { total: 0, pending: 0, completed: 0, delivered: 0, exceptions: 0 },
      items: { total: 0, pending: 0, delivered: 0, notDelivered: 0, cancelled: 0 },
      productTotals: [],
    } as never);
    vi.spyOn(
      employeeLeaveService,
      'getEmployeeTemporaryAssignments'
    ).mockResolvedValue({ items: [] } as never);
    vi.spyOn(pickupService, 'getEmployeeTodayPickupSummary').mockResolvedValue(
      null as never
    );
    vi.spyOn(deliveryQueryService, 'getShopDeliverySummary').mockResolvedValue({
      stops: { total: 0, pending: 0, delivered: 0, exceptions: 0 },
      items: { total: 0 },
      pickup: { stops: { total: 0 }, items: { total: 0 } },
      quantities: {},
      estimatedAmountPaiseTotal: 0,
      actualDeliveredAmountPaiseTotal: 0,
      storePickupEstimatedAmountPaiseTotal: 0,
      storePickupActualCollectedAmountPaiseTotal: 0,
      combinedEstimatedAmountPaiseTotal: 0,
      combinedSupplyValuePaiseTotal: 0,
      productTotals: [],
    } as never);
    vi.spyOn(financeReportService, 'getFinanceDashboard').mockResolvedValue(
      {} as never
    );
    vi.spyOn(entitlementService, 'getShopUsageSummary').mockResolvedValue({
      activeEmployees: 2,
      employeeLimit: 10,
      activeCustomers: 0,
      customerLimit: 200,
    } as never);
    vi.spyOn(
      operationsCalendarService,
      'getShopPhase5DashboardData'
    ).mockResolvedValue({ phase5Summary: {}, operationalAlerts: [] } as never);

    env.enablePosSales = true;

    const empApp = buildTestApp((req) => {
      req.auth = {
        user: {
          _id: empUserId,
          role: USER_ROLES.DELIVERY_EMPLOYEE,
          shopId,
          name: 'Counter Lead',
          mobile: '9876540000',
          toJSON() {
            return { _id: String(empUserId), role: USER_ROLES.DELIVERY_EMPLOYEE };
          },
        } as never,
        shop: { _id: shopId, shopCode: 'SHP-01', shopName: 'Sunrise Dairy', status: 'ACTIVE' } as never,
      };
      req.tenantShopId = String(shopId);
      req.subscriptionState = {
        effectiveStatus: 'ACTIVE',
        canMutateBusinessData: true,
        isReadOnly: false,
      } as never;
    });

    const meRes = await request(empApp).get('/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.posFeatureEnabled).toBe(true);
    expect(meRes.body.data.employeeResponsibility).toBe('ALL_OPERATIONS');
    expect(meRes.body.data.employeePermissions.canHandlePosSales).toBe(true);

    const empDashRes = await request(empApp).get('/employee/dashboard');
    expect(empDashRes.status).toBe(200);
    expect(empDashRes.body.data.posAccessAvailable).toBe(true);
    expect(empDashRes.body.data.posFeatureEnabled).toBe(true);
    expect(empDashRes.body.data.shopPosEnabled).toBe(true);
    expect(empDashRes.body.data.posEnabled).toBe(true);
    expect(empDashRes.body.data.posModuleStatus).toBe('ACTIVE');
    expect(empDashRes.body.data.phase6FinanceSummary).toBeUndefined();

    const shopApp = buildTestApp((req) => {
      req.auth = {
        user: { _id: ownerUserId, role: USER_ROLES.SHOP_OWNER, shopId } as never,
        shop: {
          _id: shopId,
          shopCode: 'SHP-01',
          shopName: 'Sunrise Dairy',
          posSettings: { enabled: true },
        } as never,
      };
      req.tenantShopId = String(shopId);
      req.subscriptionState = { effectiveStatus: 'ACTIVE' } as never;
    });

    const shopDashRes = await request(shopApp).get('/shop/dashboard');
    expect(shopDashRes.status).toBe(200);
    expect(shopDashRes.body.data.posSummary).toMatchObject({
      entitled: true,
      entitlementStatus: 'ACTIVE',
      blockingLayer: 'NONE',
      blockingReason: null,
      featureEnabled: true,
      shopPosEnabled: true,
      posEnabled: true,
      posStaffCount: 1,
      foundationOnly: true,
    });

    const shopPosFoundationRes = await request(shopApp).get('/shop/pos/foundation');
    expect(shopPosFoundationRes.status).toBe(200);
    expect(shopPosFoundationRes.body.data.posEnabled).toBe(true);
    expect(shopPosFoundationRes.body.data.teamReadiness).toEqual({
      totalActiveEmployees: 2,
      posEnabledEmployeesCount: 1,
    });
    expect(shopPosFoundationRes.body.data.lifecycle.saleStatuses).toEqual(
      Object.values(POS_SALE_STATUS)
    );
    expect(shopPosFoundationRes.body.data.lifecycle.paymentMethods).toEqual(
      Object.values(POS_PAYMENT_METHODS)
    );
    expect(shopPosFoundationRes.body.data.lifecycle.auditActions).toEqual(
      Object.values(POS_AUDIT_ACTIONS)
    );
    expect(shopPosFoundationRes.body.data.financialIsolation).toEqual({
      isolatedFromSubscriptions: true,
      isolatedFromMonthlyInvoices: true,
      isolatedFromCustomerLedger: true,
      isolatedFromDeliveryItems: true,
    });
  });
});

describe('Phase 8.14.1 — Client Track Helpers & Navigation Matrix', () => {
  const tr = (_key: string, opts?: { defaultValue?: string }) =>
    opts?.defaultValue ?? _key;

  it('supports toggling independent tracks and validating at least one track on client', () => {
    const base = normalizeClientEmployeePermissions(null);
    const allOps = toggleClientOperationalTrack(
      toggleClientOperationalTrack(base, 'pickup', true),
      'pos',
      true
    );
    expect(deriveClientEmployeeResponsibility(allOps)).toBe('ALL_OPERATIONS');
    expect(hasAtLeastOneOperationalTrack(allOps)).toBe(true);

    const posOnly = toggleClientOperationalTrack(
      toggleClientOperationalTrack(allOps, 'delivery', false),
      'pickup',
      false
    );
    expect(deriveClientEmployeeResponsibility(posOnly)).toBe('POS_ONLY');
    expect(hasAtLeastOneOperationalTrack(posOnly)).toBe(true);

    const none = toggleClientOperationalTrack(posOnly, 'pos', false);
    expect(hasAtLeastOneOperationalTrack(none)).toBe(false);
    expect(buildClientPermissionsForMode('STORE_PICKUP_AND_POS').canHandlePosSales).toBe(
      true
    );
  });

  it('renders accurate role navigation across POS_ONLY, dual modes, ALL_OPERATIONS, and SHOP_OWNER', () => {
    const mkSingle = (
      mod: 'DELIVERY' | 'PICKUP' | 'POS',
      entitled: boolean
    ) => ({
      module: mod,
      entitled,
      entitlementStatus: entitled
        ? ('ACTIVE' as const)
        : ('NOT_ENTITLED' as const),
      source: entitled ? ('PLATFORM_GRANTED' as const) : null,
      isComplimentary: false,
      effectiveFrom: entitled ? '2026-01-01' : null,
      expiresAt: null,
      reason: null,
      upcomingEntitlement: null,
      globalFlagEnabled: true,
      subscriptionWritable: true,
      shopEnabled: entitled,
      operationalEnabled: entitled,
      activeForOperations: entitled,
      blockingLayer: entitled ? ('NONE' as const) : ('PLATFORM_NOT_ENTITLED' as const),
      blockingReason: null,
      hasHistoricalAccess: true,
    });
    const posOnlyEntitlements = {
      isLegacyDefault: false,
      evaluatedAt: '2026-04-01T00:00:00.000Z',
      activeModules: ['POS' as const],
      upcomingModules: [],
      expiredModules: [],
      revokedModules: [],
      canUseHomeDelivery: false,
      canUseStorePickup: false,
      canUseHybrid: false,
      canUsePos: true,
      canMutateDelivery: false,
      canMutatePickup: false,
      canMutatePos: true,
      modules: {
        DELIVERY: mkSingle('DELIVERY', false),
        PICKUP: mkSingle('PICKUP', false),
        POS: mkSingle('POS', true),
      },
      rawEntitlements: [],
    };
    const shopLinks = getNavItemsForRole('SHOP_OWNER', tr, {
      moduleEntitlements: posOnlyEntitlements,
    }).map((i) => i.to);
    expect(shopLinks).toContain('/shop/pos');

    expect(
      getNavItemsForRole('DELIVERY_EMPLOYEE', tr, {
        employeePermissions: {
          canHandleHomeDelivery: false,
          canHandleStorePickup: false,
          canHandlePosSales: true,
        },
      }).map((i) => i.to)
    ).toEqual(['/employee/pos', '/employee/profile']);

    expect(
      getMobileBottomNavItemsForRole('DELIVERY_EMPLOYEE', tr, {
        employeePermissions: {
          canHandleHomeDelivery: true,
          canHandleStorePickup: false,
          canHandlePosSales: true,
        },
      }).map((i) => i.to)
    ).toEqual([
      '/employee',
      '/employee/deliveries',
      '/employee/pos',
      '/employee/profile',
    ]);

    expect(
      getNavItemsForRole('DELIVERY_EMPLOYEE', tr, {
        employeePermissions: {
          canHandleHomeDelivery: false,
          canHandleStorePickup: true,
          canHandlePosSales: true,
        },
      }).map((i) => i.to)
    ).toEqual(['/employee/pickups', '/employee/pos', '/employee/profile']);

    expect(
      getNavItemsForRole('DELIVERY_EMPLOYEE', tr, {
        employeePermissions: {
          canHandleHomeDelivery: true,
          canHandleStorePickup: true,
          canHandlePosSales: true,
        },
      }).map((i) => i.to)
    ).toEqual([
      '/employee',
      '/employee/deliveries',
      '/employee/pickups',
      '/employee/pos',
      '/employee/profile',
    ]);
  });
});
