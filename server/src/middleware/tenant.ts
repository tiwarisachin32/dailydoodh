import type { NextFunction, Request, Response } from 'express';
import type { Types } from 'mongoose';
import { USER_ROLES } from '../constants/domain.ts';
import { AppError } from '../utils/errors.ts';
import './types.ts';

/**
 * Derives tenantShopId exclusively from the authenticated user context.
 * Rejects any attempt to spoof or override shopId from request body/query.
 */
export function requireTenantScope(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.auth) {
    next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required.'));
    return;
  }

  if (req.auth.user.role === USER_ROLES.SUPER_ADMIN) {
    next(
      new AppError(
        403,
        'TENANT_CONTEXT_REQUIRED',
        'Platform administrators cannot access tenant-scoped shop routes directly.'
      )
    );
    return;
  }

  if (!req.auth.user.shopId) {
    next(
      new AppError(
        403,
        'SHOP_ASSOCIATION_MISSING',
        'Authenticated user is not bound to a shop.'
      )
    );
    return;
  }

  const authenticatedShopId = String(req.auth.user.shopId);

  // Never trust client-supplied shopId; explicitly reject tampering attempts.
  if (
    req.body &&
    typeof req.body === 'object' &&
    'shopId' in req.body &&
    req.body.shopId !== undefined &&
    String(req.body.shopId) !== authenticatedShopId
  ) {
    next(
      new AppError(
        403,
        'CROSS_TENANT_FORBIDDEN',
        'Cross-shop identifier override is not permitted.'
      )
    );
    return;
  }

  req.tenantShopId = authenticatedShopId;
  next();
}

/**
 * Reusable tenant ownership guard for record lookups by guessed MongoDB IDs.
 */
export function assertTenantOwnership(
  recordShopId: Types.ObjectId | string | null | undefined,
  authenticatedShopId: string
): void {
  if (!recordShopId || String(recordShopId) !== authenticatedShopId) {
    throw new AppError(
      403,
      'CROSS_TENANT_ACCESS_DENIED',
      'You do not have access to records belonging to another shop.'
    );
  }
}

/**
 * Helper to build a strictly tenant-scoped MongoDB query filter.
 */
export function withTenantFilter<T extends Record<string, unknown>>(
  tenantShopId: string,
  filter: T
): T & { shopId: string } {
  return {
    ...filter,
    shopId: tenantShopId,
  };
}
