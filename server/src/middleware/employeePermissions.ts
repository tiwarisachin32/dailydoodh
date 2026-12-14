import type { NextFunction, Request, Response } from 'express';
import {
  EMPLOYEE_PROFILE_STATUS,
  USER_ROLES,
} from '../constants/domain.ts';
import {
  EmployeeProfileModel,
  type IEmployeePermissions,
} from '../models/EmployeeProfile.ts';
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
 * Blocks pickup-only employees (canHandleHomeDelivery === false) from accessing
 * home-delivery endpoints on the backend, regardless of frontend routing state.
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
 * Blocks delivery-only employees (canHandleStorePickup === false) and employees
 * missing required granular pickup capabilities from accessing store pickup routes.
 * Shared foundation guard for Phase 8.13.2 pickup queue and confirmation workflows.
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
