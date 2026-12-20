import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { env } from '../config/env.ts';
import {
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  SHOP_STATUS,
  USER_ROLES,
  USER_STATUS,
  type UserRole,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { ShopModel, type IShop } from '../models/Shop.ts';
import { UserModel, type IUser } from '../models/User.ts';
import {
  assertCustomerPortalFeatureEnabled,
  evaluateShopCustomerPortalEligibility,
  normalizePortalAccessStatus,
  serializeCustomerAsAuthUser,
} from '../services/customerPortalAuthService.ts';
import { AppError } from '../utils/errors.ts';
import { verifyAuthToken } from '../utils/jwt.ts';
import './types.ts';

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, private'
    );
    res.setHeader('Pragma', 'no-cache');

    const token = req.cookies?.[env.cookieName] as string | undefined;
    if (!token) {
      throw new AppError(
        401,
        'UNAUTHENTICATED',
        'Authentication required. Please log in.'
      );
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch {
      throw new AppError(
        401,
        'SESSION_EXPIRED',
        'Your session has expired or is invalid. Please log in again.'
      );
    }

    if (!mongoose.Types.ObjectId.isValid(decoded.sub)) {
      throw new AppError(
        401,
        'SESSION_EXPIRED',
        'Your session has expired or is invalid. Please log in again.'
      );
    }

    if (decoded.role === USER_ROLES.CUSTOMER) {
      assertCustomerPortalFeatureEnabled();

      if (!decoded.shopId || !mongoose.Types.ObjectId.isValid(decoded.shopId)) {
        throw new AppError(
          401,
          'SESSION_EXPIRED',
          'Your session has expired or is invalid. Please log in again.'
        );
      }

      const [customer, shop] = await Promise.all([
        CustomerModel.findOne({ _id: decoded.sub, shopId: decoded.shopId }),
        ShopModel.findById(decoded.shopId),
      ]);

      if (!customer) {
        throw new AppError(
          401,
          'UNAUTHENTICATED',
          'Customer account no longer exists.'
        );
      }

      const portalStatus = normalizePortalAccessStatus(
        customer.portalAccessStatus
      );
      if (
        portalStatus !== CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE &&
        portalStatus !== CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING
      ) {
        throw new AppError(
          403,
          'CUSTOMER_ACCESS_SUSPENDED',
          'Your customer portal access is suspended or disabled.'
        );
      }

      if (customer.status === CUSTOMER_STATUS.INACTIVE) {
        throw new AppError(
          403,
          'CUSTOMER_INACTIVE',
          'Your customer account is inactive. Please contact your milk shop.'
        );
      }

      const currentTokenVersion = customer.portalTokenVersion ?? 0;
      if (decoded.tokenVersion !== currentTokenVersion) {
        throw new AppError(
          401,
          'SESSION_INVALIDATED',
          'Your session is no longer valid. Please log in again.'
        );
      }

      if (!shop) {
        throw new AppError(
          403,
          'SHOP_NOT_FOUND',
          'Associated shop was not found.'
        );
      }

      if (shop.status === SHOP_STATUS.INACTIVE) {
        throw new AppError(
          403,
          'SHOP_INACTIVE',
          'This shop is currently deactivated.'
        );
      }

      if (shop.status === SHOP_STATUS.SUSPENDED) {
        throw new AppError(
          403,
          'SHOP_SUSPENDED',
          'Access restricted while shop is suspended.'
        );
      }

      const eligibility = await evaluateShopCustomerPortalEligibility(shop);
      if (!eligibility.hasHistoricalSubscriptionModule) {
        throw new AppError(
          403,
          'MODULE_NOT_ENTITLED',
          'Customer portal access is not available for this milk shop.'
        );
      }

      const principal = serializeCustomerAsAuthUser(customer);
      const userLike = {
        ...principal,
        _id: customer._id,
        shopId: customer.shopId,
        tokenVersion: currentTokenVersion,
        toJSON: () => principal,
      } as unknown as IUser;

      req.auth = { user: userLike, shop, customer };
      next();
      return;
    }

    const user = await UserModel.findById(decoded.sub);
    if (!user) {
      throw new AppError(
        401,
        'UNAUTHENTICATED',
        'User account no longer exists.'
      );
    }

    if (user.status !== USER_STATUS.ACTIVE) {
      throw new AppError(
        403,
        'ACCOUNT_INACTIVE',
        'Your account is inactive. Please contact your administrator.'
      );
    }

    const currentTokenVersion = user.tokenVersion ?? 0;
    if (decoded.tokenVersion !== currentTokenVersion) {
      throw new AppError(
        401,
        'SESSION_INVALIDATED',
        'Your session is no longer valid. Please log in again.'
      );
    }

    let shop: IShop | null = null;
    if (user.role !== USER_ROLES.SUPER_ADMIN) {
      if (!user.shopId) {
        throw new AppError(
          403,
          'SHOP_ASSOCIATION_MISSING',
          'Account is not associated with any shop.'
        );
      }

      shop = await ShopModel.findById(user.shopId);
      if (!shop) {
        throw new AppError(
          403,
          'SHOP_NOT_FOUND',
          'Associated shop was not found.'
        );
      }

      if (shop.status === SHOP_STATUS.INACTIVE) {
        throw new AppError(
          403,
          'SHOP_INACTIVE',
          'This shop is currently deactivated.'
        );
      }

      if (
        shop.status === SHOP_STATUS.SUSPENDED &&
        user.role === USER_ROLES.DELIVERY_EMPLOYEE
      ) {
        throw new AppError(
          403,
          'SHOP_SUSPENDED',
          'Access restricted while shop is suspended.'
        );
      }
    }

    req.auth = { user, shop };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required.'));
      return;
    }

    if (!allowedRoles.includes(req.auth.user.role)) {
      next(
        new AppError(
          403,
          'FORBIDDEN_ROLE',
          'You do not have permission to access this resource.'
        )
      );
      return;
    }

    next();
  };
}

export function requirePasswordChanged(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.auth) {
    next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required.'));
    return;
  }

  if (req.auth.user.mustChangePassword) {
    next(
      new AppError(
        403,
        'PASSWORD_CHANGE_REQUIRED',
        'You must change your initial password before accessing the platform.'
      )
    );
    return;
  }

  next();
}
