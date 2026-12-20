import type { NextFunction, Request, Response } from 'express';
import {
  EMPLOYEE_PROFILE_STATUS,
  PLATFORM_MODULES,
  USER_ROLES,
} from '../constants/domain.ts';
import {
  EmployeeProfileModel,
  type IEmployeePermissions,
} from '../models/EmployeeProfile.ts';
import { assertShopModuleEntitlement } from '../services/moduleEntitlementService.ts';
import { AppError } from '../utils/errors.ts';
import {
  deriveEmployeeResponsibility,
  normalizeEmployeePermissions,
} from '../utils/permissions.ts';
import type { EmployeeRequestContext } from './types.ts';

/**
 * Loads the authenticated employee's active profile scoped strictly to req.tenantShopId.
 * Memoizes onto req.employeeContext for the current request lifecycle only.
 */
export async function resolveActiveEmployeeContext(
  req: Request
): Promise<EmployeeRequestContext> {
  if (
    req.employeeContext &&
    req.tenantShopId &&
    String(req.employeeContext.shopId) === String(req.tenantShopId)
  ) {
    return req.employeeContext;
  }

  if (!req.auth || req.auth.user.role !== USER_ROLES.DELIVERY_EMPLOYEE) {
    throw new AppError(
      403,
      'FORBIDDEN_ROLE',
      'You do not have permission to access this employee resource.'
    );
  }

  if (!req.tenantShopId) {
    throw new AppError(
      403,
      'TENANT_SCOPE_REQUIRED',
      'Shop context is required for employee access.'
    );
  }

  const profile = await EmployeeProfileModel.findOne({
    userId: req.auth.user._id,
    shopId: req.tenantShopId,
  })
    .select('_id shopId employeeCode fullName status permissions')
    .lean();

  if (!profile || profile.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE) {
    throw new AppError(
      403,
      'EMPLOYEE_INACTIVE',
      'An active employee profile is required to perform this action.'
    );
  }

  const permissions = normalizeEmployeePermissions(profile.permissions);
  const responsibility = deriveEmployeeResponsibility(permissions);
  const context: EmployeeRequestContext = {
    profileId: profile._id,
    shopId: profile.shopId,
    employeeCode: profile.employeeCode,
    fullName: profile.fullName,
    permissions,
    responsibility,
  };
  req.employeeContext = context;
  return context;
}

/**
 * Blocks pickup-only employees (canHandleHomeDelivery === false) and shops without
 * active DELIVERY module entitlement from accessing home-delivery endpoints.
 */
export function requireHomeDeliveryAccess(
  requiredKeys: Array<keyof IEmployeePermissions> = []
) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const ctx = await resolveActiveEmployeeContext(req);
      if (!ctx.permissions.canHandleHomeDelivery) {
        throw new AppError(
          403,
          'HOME_DELIVERY_PERMISSION_REQUIRED',
          'Your account is configured for store pickup only and cannot access home delivery routes.'
        );
      }

      req.moduleEntitlements = await assertShopModuleEntitlement({
        shopId: ctx.shopId,
        module: PLATFORM_MODULES.DELIVERY,
        subscriptionRecord: req.subscriptionRecord,
        subscriptionState: req.subscriptionState,
        shop: req.auth?.shop,
      });

      for (const key of requiredKeys) {
        if (!ctx.permissions[key]) {
          throw new AppError(
            403,
            'PERMISSION_DENIED',
            'You do not have permission to perform this delivery action.'
          );
        }
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Blocks delivery-only employees (canHandleStorePickup === false), shops without
 * active PICKUP module entitlement, and employees missing granular pickup capabilities.
 */
export function requireStorePickupAccess(
  requiredKeys: Array<keyof IEmployeePermissions> = []
) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const ctx = await resolveActiveEmployeeContext(req);
      if (!ctx.permissions.canHandleStorePickup) {
        throw new AppError(
          403,
          'STORE_PICKUP_PERMISSION_REQUIRED',
          'Your account does not have permission to manage store pickups.'
        );
      }

      req.moduleEntitlements = await assertShopModuleEntitlement({
        shopId: ctx.shopId,
        module: PLATFORM_MODULES.PICKUP,
        subscriptionRecord: req.subscriptionRecord,
        subscriptionState: req.subscriptionState,
        shop: req.auth?.shop,
      });

      for (const key of requiredKeys) {
        if (!ctx.permissions[key]) {
          throw new AppError(
            403,
            'PERMISSION_DENIED',
            'You do not have permission to perform this store pickup action.'
          );
        }
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Blocks employees without POS responsibility (canHandlePosSales === false),
 * shops without active POS module entitlement, and employees missing granular POS capabilities.
 */
export function requirePosSalesAccess(
  requiredKeys: Array<keyof IEmployeePermissions> = []
) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const ctx = await resolveActiveEmployeeContext(req);
      if (!ctx.permissions.canHandlePosSales) {
        throw new AppError(
          403,
          'POS_SALES_PERMISSION_REQUIRED',
          'Your account does not have permission to access walk-in POS operations.'
        );
      }

      req.moduleEntitlements = await assertShopModuleEntitlement({
        shopId: ctx.shopId,
        module: PLATFORM_MODULES.POS,
        subscriptionRecord: req.subscriptionRecord,
        subscriptionState: req.subscriptionState,
        shop: req.auth?.shop,
      });

      for (const key of requiredKeys) {
        if (!ctx.permissions[key]) {
          throw new AppError(
            403,
            'PERMISSION_DENIED',
            'You do not have permission to perform this POS action.'
          );
        }
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
