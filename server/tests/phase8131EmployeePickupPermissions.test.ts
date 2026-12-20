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
  normalizeClientEmployeePermissions,
} from '../../src/utils/employeePermissions.ts';
import {
  getMobileBottomNavItemsForRole,
  getNavItemsForRole,
} from '../../src/layouts/navConfig.ts';
import {
  EMPLOYEE_DEFAULT_PERMISSIONS,
  EMPLOYEE_PROFILE_STATUS,
  EMPLOYEE_RESPONSIBILITY_MODES,
  PICKUP_AUDIT_ACTIONS,
  USER_ROLES,
} from '../src/constants/domain.ts';
import { getCurrentUser } from '../src/controllers/authController.ts';
import { handleListEmployeeProductOptions } from '../src/controllers/deliveryController.ts';
import { getEmployeePickupCapabilitiesHandler } from '../src/controllers/employeeController.ts';
import {
  requireHomeDeliveryAccess,
  requireStorePickupAccess,
} from '../src/middleware/employeePermissions.ts';
import { AuditLogModel } from '../src/models/AuditLog.ts';
import { EmployeeProfileModel } from '../src/models/EmployeeProfile.ts';
import { PlatformSettingsModel } from '../src/models/PlatformSettings.ts';
import { ProductModel } from '../src/models/Product.ts';
import { ShopSubscriptionModel } from '../src/models/ShopSubscription.ts';
import { updateEmployeePermissions } from '../src/services/employeeService.ts';
import { asyncHandler } from '../src/utils/asyncHandler.ts';
import { AppError } from '../src/utils/errors.ts';
import {
  buildPermissionsForResponsibility,
  deriveEmployeeResponsibility,
  extractStorePickupPermissions,
  mergeAndValidateEmployeePermissions,
  normalizeEmployeePermissions,
} from '../src/utils/permissions.ts';
import {
  createEmployeeSchema,
  employeeListQuerySchema,
  updateEmployeePermissionsSchema,
} from '../src/validators/schemas.ts';

function buildLeanChain<T>(value: T) {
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
    session: vi.fn().mockReturnValue(leaf),
    lean: vi.fn().mockResolvedValue(value),
  };
}

function buildActiveModulesSubscription(modules: Array<'DELIVERY' | 'PICKUP' | 'POS'> = ['DELIVERY', 'PICKUP']) {
  return {
    status: 'ACTIVE',
    moduleEntitlements: modules.map((mod) => ({
      module: mod,
      status: 'ACTIVE',
      source: 'PLATFORM_GRANTED',
      effectiveFrom: new Date('2025-01-01T00:00:00Z'),
      expiresAt: null,
      isComplimentary: false,
      reason: null,
    })),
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
    '/delivery-customers',
    requireHomeDeliveryAccess(['canViewAssignedCustomers']),
    (_req, res) => {
      res.json({ success: true, data: { route: 'customers' } });
    }
  );
  app.get(
    '/pickups/capabilities',
    requireStorePickupAccess(['canViewPickupQueue']),
    asyncHandler(getEmployeePickupCapabilitiesHandler)
  );
  app.get('/products', asyncHandler(handleListEmployeeProductOptions));
  app.get('/auth/me', asyncHandler(getCurrentUser));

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
  vi.restoreAllMocks();
});

describe('Phase 8.13.1 — Employee Pickup Permission Normalization & Validation', () => {
  it('defaults legacy/undefined permissions to HOME_DELIVERY_ONLY with store pickup disabled', () => {
    const normalized = normalizeEmployeePermissions(undefined);
    expect(normalized).toEqual(EMPLOYEE_DEFAULT_PERMISSIONS);
    expect(normalized.canHandleHomeDelivery).toBe(true);
    expect(normalized.canViewAssignedCustomers).toBe(true);
    expect(normalized.canMarkDelivery).toBe(true);
    expect(normalized.canHandleStorePickup).toBe(false);
    expect(normalized.canViewPickupQueue).toBe(false);
    expect(normalized.canConfirmStorePickup).toBe(false);
    expect(normalized.canAdjustPickupQuantity).toBe(false);
    expect(normalized.canAddExtraPickupItems).toBe(false);
    expect(normalized.canMarkPickupNotCollected).toBe(false);
    expect(deriveEmployeeResponsibility(undefined)).toBe(
      EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_ONLY
    );
  });

  it('clears granular sub-flags on disabled operational tracks as defense-in-depth', () => {
    const pickupOnly = normalizeEmployeePermissions({
      canHandleHomeDelivery: false,
      canViewAssignedCustomers: true,
      canMarkDelivery: true,
      canHandleStorePickup: true,
      canViewPickupQueue: true,
      canConfirmStorePickup: true,
    });
    expect(pickupOnly.canHandleHomeDelivery).toBe(false);
    expect(pickupOnly.canViewAssignedCustomers).toBe(false);
    expect(pickupOnly.canMarkDelivery).toBe(false);
    expect(pickupOnly.canHandleStorePickup).toBe(true);
    expect(pickupOnly.canViewPickupQueue).toBe(true);
    expect(pickupOnly.canConfirmStorePickup).toBe(true);
    expect(deriveEmployeeResponsibility(pickupOnly)).toBe(
      EMPLOYEE_RESPONSIBILITY_MODES.STORE_PICKUP_ONLY
    );

    const deliveryOnlyWithStalePickup = normalizeEmployeePermissions({
      canHandleHomeDelivery: true,
      canHandleStorePickup: false,
      canViewPickupQueue: true,
      canConfirmStorePickup: true,
    });
    expect(deliveryOnlyWithStalePickup.canViewPickupQueue).toBe(false);
    expect(deliveryOnlyWithStalePickup.canConfirmStorePickup).toBe(false);
  });

  it('builds permissions across responsibility modes while preserving financial flags', () => {
    const existing = {
      canCollectPayment: false,
      canViewAssignedCustomerBalance: true,
    };
    const pickupOnly = buildPermissionsForResponsibility(
      EMPLOYEE_RESPONSIBILITY_MODES.STORE_PICKUP_ONLY,
      existing
    );
    expect(pickupOnly.canHandleHomeDelivery).toBe(false);
    expect(pickupOnly.canMarkDelivery).toBe(false);
    expect(pickupOnly.canHandleStorePickup).toBe(true);
    expect(pickupOnly.canViewPickupQueue).toBe(true);
    expect(pickupOnly.canConfirmStorePickup).toBe(true);
    expect(pickupOnly.canAdjustPickupQuantity).toBe(true);
    expect(pickupOnly.canAddExtraPickupItems).toBe(true);
    expect(pickupOnly.canMarkPickupNotCollected).toBe(true);
    expect(pickupOnly.canCollectPayment).toBe(false);
    expect(pickupOnly.canViewAssignedCustomerBalance).toBe(true);

    const dual = buildPermissionsForResponsibility(
      EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_STORE_PICKUP,
      pickupOnly
    );
    expect(dual.canHandleHomeDelivery).toBe(true);
    expect(dual.canViewAssignedCustomers).toBe(true);
    expect(dual.canMarkDelivery).toBe(true);
    expect(dual.canHandleStorePickup).toBe(true);
    expect(deriveEmployeeResponsibility(dual)).toBe(
      EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_STORE_PICKUP
    );

    const extracted = extractStorePickupPermissions(dual);
    expect(Object.keys(extracted).sort()).toEqual([
      'canAddExtraPickupItems',
      'canAdjustPickupQuantity',
      'canConfirmStorePickup',
      'canHandleStorePickup',
      'canMarkPickupNotCollected',
      'canViewPickupQueue',
    ]);
  });

  it('rejects disabling both home delivery and store pickup and keeps legacy single-flag edits working', () => {
    expect(() =>
      mergeAndValidateEmployeePermissions(undefined, {
        canHandleHomeDelivery: false,
        canHandleStorePickup: false,
      })
    ).toThrowError(AppError);

    try {
      mergeAndValidateEmployeePermissions(undefined, {
        canHandleHomeDelivery: false,
      });
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(400);
      expect((err as AppError).code).toBe('INVALID_OPERATIONAL_RESPONSIBILITY');
    }

    const legacyToggle = mergeAndValidateEmployeePermissions(
      { canViewAssignedCustomers: true, canMarkDelivery: true },
      { canViewAssignedCustomers: false }
    );
    expect(legacyToggle.canHandleHomeDelivery).toBe(true);
    expect(legacyToggle.canViewAssignedCustomers).toBe(false);
    expect(legacyToggle.canMarkDelivery).toBe(true);
  });

  it('keeps client-side permission helpers aligned with server semantics', () => {
    const legacy = normalizeClientEmployeePermissions(null);
    expect(deriveClientEmployeeResponsibility(legacy)).toBe('HOME_DELIVERY_ONLY');

    const pickup = buildClientPermissionsForMode('STORE_PICKUP_ONLY', legacy);
    expect(pickup.canHandleHomeDelivery).toBe(false);
    expect(pickup.canHandleStorePickup).toBe(true);
    expect(pickup.canViewPickupQueue).toBe(true);
    expect(deriveClientEmployeeResponsibility(pickup)).toBe('STORE_PICKUP_ONLY');

    const dual = buildClientPermissionsForMode(
      'HOME_DELIVERY_AND_STORE_PICKUP',
      pickup
    );
    expect(dual.canHandleHomeDelivery).toBe(true);
    expect(dual.canHandleStorePickup).toBe(true);
    expect(deriveClientEmployeeResponsibility(dual)).toBe(
      'HOME_DELIVERY_AND_STORE_PICKUP'
    );
  });

  it('validates Zod schemas for pickup-only employee creation without routes and strict patches', () => {
    const createParsed = createEmployeeSchema.parse({
      fullName: 'Counter Staff',
      mobile: '9876543210',
      preferredShift: 'MORNING',
      operationalResponsibility: 'STORE_PICKUP_ONLY',
      generateTempPassword: true,
    });
    expect(createParsed.operationalResponsibility).toBe('STORE_PICKUP_ONLY');
    expect(createParsed.assignedRouteIds ?? []).toEqual([]);

    const patchParsed = updateEmployeePermissionsSchema.parse({
      operationalResponsibility: 'HOME_DELIVERY_AND_STORE_PICKUP',
      canAdjustPickupQuantity: false,
    });
    expect(patchParsed.operationalResponsibility).toBe(
      'HOME_DELIVERY_AND_STORE_PICKUP'
    );
    expect(patchParsed.canAdjustPickupQuantity).toBe(false);

    expect(() =>
      updateEmployeePermissionsSchema.parse({
        unknownFlag: true,
      })
    ).toThrow();

    const listParsed = employeeListQuerySchema.parse({
      responsibility: 'STORE_PICKUP_ONLY',
    });
    expect(listParsed.responsibility).toBe('STORE_PICKUP_ONLY');
  });
});

describe('Phase 8.13.1 — Conditional Employee Navigation', () => {
  const tr = (_key: string, opts?: { defaultValue?: string }) =>
    opts?.defaultValue ?? _key;

  it('preserves default delivery links when employeePermissions is absent (legacy fallback)', () => {
    const items = getNavItemsForRole('DELIVERY_EMPLOYEE', tr, {
      employeePermissions: null,
    });
    expect(items.map((i) => i.to)).toEqual([
      '/employee',
      '/employee/deliveries',
      '/employee/profile',
    ]);
  });

  it('shows only Home Delivery + Profile for HOME_DELIVERY_ONLY', () => {
    const items = getNavItemsForRole('DELIVERY_EMPLOYEE', tr, {
      employeePermissions: {
        canHandleHomeDelivery: true,
        canHandleStorePickup: false,
      },
    });
    expect(items.map((i) => i.to)).toEqual([
      '/employee',
      '/employee/deliveries',
      '/employee/profile',
    ]);
  });

  it('shows only Store Pickup + Profile for STORE_PICKUP_ONLY on desktop and mobile', () => {
    const perms = {
      canHandleHomeDelivery: false,
      canHandleStorePickup: true,
    };
    const desktop = getNavItemsForRole('DELIVERY_EMPLOYEE', tr, {
      employeePermissions: perms,
    });
    const mobile = getMobileBottomNavItemsForRole('DELIVERY_EMPLOYEE', tr, {
      employeePermissions: perms,
    });
    expect(desktop.map((i) => i.to)).toEqual([
      '/employee/pickups',
      '/employee/profile',
    ]);
    expect(mobile.map((i) => i.to)).toEqual([
      '/employee/pickups',
      '/employee/profile',
    ]);
  });

  it('shows both Home Delivery and Store Pickup links for dual-responsibility employees', () => {
    const items = getNavItemsForRole('DELIVERY_EMPLOYEE', tr, {
      employeePermissions: {
        canHandleHomeDelivery: true,
        canHandleStorePickup: true,
      },
    });
    expect(items.map((i) => i.to)).toEqual([
      '/employee',
      '/employee/deliveries',
      '/employee/pickups',
      '/employee/profile',
    ]);
  });
});

describe('Phase 8.13.1 — Backend Route Guards, Tenant Isolation, and Audit History', () => {
  const shopAId = new mongoose.Types.ObjectId();
  const shopBId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();
  const profileId = new mongoose.Types.ObjectId();

  const attachEmployeeAuth = (req: Request, shopId = shopAId) => {
    req.auth = {
      user: {
        _id: userId,
        role: USER_ROLES.DELIVERY_EMPLOYEE,
        shopId,
        name: 'Asha Counter',
        mobile: '9876500001',
        status: 'ACTIVE',
        mustChangePassword: false,
        toJSON() {
          return {
            _id: String(userId),
            role: USER_ROLES.DELIVERY_EMPLOYEE,
            shopId: String(shopId),
            name: 'Asha Counter',
            mobile: '9876500001',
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
      isReadOnly: false,
    } as never;
  };

  it('allows legacy delivery-only employee on delivery routes and blocks /pickups/capabilities', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildLeanChain(buildActiveModulesSubscription()) as never
    );
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildLeanChain({
        _id: profileId,
        shopId: shopAId,
        employeeCode: 'EMP-001',
        fullName: 'Ravi Rider',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: { canViewAssignedCustomers: true, canMarkDelivery: true },
      }) as never
    );

    const app = buildTestApp((req) => attachEmployeeAuth(req));
    const deliveryRes = await request(app).get('/delivery-route');
    expect(deliveryRes.status).toBe(200);

    const pickupRes = await request(app).get('/pickups/capabilities');
    expect(pickupRes.status).toBe(403);
    expect(pickupRes.body.error.code).toBe('STORE_PICKUP_PERMISSION_REQUIRED');
  });

  it('returns PERMISSION_DENIED (not HOME_DELIVERY_PERMISSION_REQUIRED) when legacy delivery flag is disabled', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildLeanChain(buildActiveModulesSubscription()) as never
    );
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildLeanChain({
        _id: profileId,
        shopId: shopAId,
        employeeCode: 'EMP-002',
        fullName: 'Restricted Rider',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: { canViewAssignedCustomers: false, canMarkDelivery: true },
      }) as never
    );

    const app = buildTestApp((req) => attachEmployeeAuth(req));
    const res = await request(app).get('/delivery-customers');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('PERMISSION_DENIED');
  });

  it('allows STORE_PICKUP_ONLY employee on /pickups/capabilities scoped to own shop and blocks delivery routes', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildLeanChain(buildActiveModulesSubscription()) as never
    );
    const findOneSpy = vi
      .spyOn(EmployeeProfileModel, 'findOne')
      .mockReturnValue(
        buildLeanChain({
          _id: profileId,
          shopId: shopAId,
          employeeCode: 'EMP-003',
          fullName: 'Asha Counter',
          status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
          permissions: buildPermissionsForResponsibility('STORE_PICKUP_ONLY'),
        }) as never
      );

    const app = buildTestApp((req) => attachEmployeeAuth(req, shopAId));

    const deliveryRes = await request(app).get('/delivery-route');
    expect(deliveryRes.status).toBe(403);
    expect(deliveryRes.body.error.code).toBe('HOME_DELIVERY_PERMISSION_REQUIRED');

    const pickupRes = await request(app).get('/pickups/capabilities');
    expect(pickupRes.status).toBe(200);
    expect(pickupRes.body.data.shopId).toBe(String(shopAId));
    expect(pickupRes.body.data.operationalResponsibility).toBe(
      'STORE_PICKUP_ONLY'
    );
    expect(pickupRes.body.data.invoiceLockEnforced).toBe(true);
    expect(pickupRes.body.data.pickupModuleStatus).toBe('ACTIVE');
    expect(pickupRes.body.data.auditActions).toEqual(
      Object.values(PICKUP_AUDIT_ACTIONS)
    );
    expect(pickupRes.body.data.permissions.canViewPickupQueue).toBe(true);
    expect(pickupRes.body.data.totalRevenuePaise).toBeUndefined();

    // Strict tenant scoping verified in query filter
    expect(findOneSpy).toHaveBeenCalledWith({
      userId,
      shopId: String(shopAId),
    });
  });

  it('blocks pickup-only employee without canViewPickupQueue from /pickups/capabilities', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildLeanChain(buildActiveModulesSubscription()) as never
    );
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildLeanChain({
        _id: profileId,
        shopId: shopAId,
        employeeCode: 'EMP-004',
        fullName: 'Limited Counter',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: {
          canHandleHomeDelivery: false,
          canHandleStorePickup: true,
          canViewPickupQueue: false,
        },
      }) as never
    );

    const app = buildTestApp((req) => attachEmployeeAuth(req));
    const res = await request(app).get('/pickups/capabilities');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('PERMISSION_DENIED');
  });

  it('allows dual-responsibility employee on both delivery and pickup foundation routes', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildLeanChain(buildActiveModulesSubscription()) as never
    );
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildLeanChain({
        _id: profileId,
        shopId: shopAId,
        employeeCode: 'EMP-005',
        fullName: 'Hybrid Staff',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: buildPermissionsForResponsibility(
          'HOME_DELIVERY_AND_STORE_PICKUP'
        ),
      }) as never
    );

    const app = buildTestApp((req) => attachEmployeeAuth(req));
    expect((await request(app).get('/delivery-route')).status).toBe(200);
    expect((await request(app).get('/pickups/capabilities')).status).toBe(200);
  });

  it('blocks inactive or cross-shop employee profile lookup with 403 EMPLOYEE_INACTIVE', async () => {
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildLeanChain(null) as never
    );

    const app = buildTestApp((req) => attachEmployeeAuth(req, shopBId));
    const res = await request(app).get('/pickups/capabilities');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('EMPLOYEE_INACTIVE');
  });

  it('allows authorized pickup-only employee to read non-financial product options without prices', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildLeanChain(buildActiveModulesSubscription()) as never
    );
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildLeanChain({
        _id: profileId,
        shopId: shopAId,
        employeeCode: 'EMP-006',
        fullName: 'Counter Staff',
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: buildPermissionsForResponsibility('STORE_PICKUP_ONLY'),
      }) as never
    );
    vi.spyOn(ProductModel, 'find').mockReturnValue(
      buildLeanChain([
        {
          _id: new mongoose.Types.ObjectId(),
          productCode: 'PRD-01',
          name: 'Buffalo Milk',
          category: 'MILK',
          baseUnit: 'LITRE',
          allowedUnits: ['LITRE', 'ML'],
        },
      ]) as never
    );

    const app = buildTestApp((req) => attachEmployeeAuth(req));
    const res = await request(app).get('/products');
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].name).toBe('Buffalo Milk');
    expect(res.body.data.items[0].pricePaise).toBeUndefined();
    expect(res.body.data.items[0].unitPrice).toBeUndefined();
  });

  it('includes normalized employeePermissions and employeeResponsibility in GET /api/auth/me', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildLeanChain({
        shopId: shopAId,
        status: 'ACTIVE',
        currentPeriodEnd: new Date(Date.now() + 86_400_000 * 30),
      }) as never
    );
    vi.spyOn(PlatformSettingsModel, 'findOne').mockReturnValue(
      buildLeanChain({ singletonKey: 'GLOBAL', gracePeriodDays: 7 }) as never
    );
    vi.spyOn(EmployeeProfileModel, 'findOne').mockReturnValue(
      buildLeanChain({
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
        permissions: buildPermissionsForResponsibility('STORE_PICKUP_ONLY'),
      }) as never
    );

    const app = buildTestApp((req) => attachEmployeeAuth(req));
    const res = await request(app).get('/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.data.employeeResponsibility).toBe('STORE_PICKUP_ONLY');
    expect(res.body.data.employeePermissions.canHandleHomeDelivery).toBe(false);
    expect(res.body.data.employeePermissions.canHandleStorePickup).toBe(true);
  });

  it('audits responsibility transitions on updateEmployeePermissions and enforces cross-shop 404', async () => {
    vi.spyOn(ShopSubscriptionModel, 'findOne').mockReturnValue(
      buildLeanChain(buildActiveModulesSubscription()) as never
    );
    const actorUserId = new mongoose.Types.ObjectId();
    const saveMock = vi.fn().mockResolvedValue(undefined);
    const employeeDoc = {
      _id: profileId,
      shopId: shopAId,
      userId,
      employeeCode: 'EMP-007',
      permissions: normalizeEmployeePermissions(undefined),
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

    const findOneSpy = vi
      .spyOn(EmployeeProfileModel, 'findOne')
      .mockImplementation(((query?: Record<string, unknown>) => {
        if (query && String(query.shopId) === String(shopAId)) {
          return Promise.resolve(employeeDoc);
        }
        return Promise.resolve(null);
      }) as never);
    const auditSpy = vi
      .spyOn(AuditLogModel, 'create')
      .mockResolvedValue({} as never);

    // Cross-shop owner update blocked with 404
    await expect(
      updateEmployeePermissions(shopBId, String(profileId), actorUserId, {
        operationalResponsibility: 'STORE_PICKUP_ONLY',
      })
    ).rejects.toMatchObject({ statusCode: 404 });

    // Same-shop owner update persists normalized flags and emits audit log
    const updated = await updateEmployeePermissions(
      shopAId,
      String(profileId),
      actorUserId,
      { operationalResponsibility: 'STORE_PICKUP_ONLY' }
    );

    expect(findOneSpy).toHaveBeenCalled();
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(updated.operationalResponsibility).toBe('STORE_PICKUP_ONLY');
    expect(updated.permissions.canHandleHomeDelivery).toBe(false);
    expect(updated.permissions.canHandleStorePickup).toBe(true);
    expect(auditSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'EMPLOYEE_PERMISSIONS_UPDATED',
        shopId: shopAId,
        actorUserId,
        safeMetadata: expect.objectContaining({
          previousResponsibility: 'HOME_DELIVERY_ONLY',
          operationalResponsibility: 'STORE_PICKUP_ONLY',
        }),
      })
    );
  });
});
