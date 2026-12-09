import type { NextFunction, Request, Response } from 'express';
import {
  DEFAULT_GRACE_PERIOD_DAYS,
  SHOP_STATUS,
} from '../constants/domain.ts';
import { PlatformSettingsModel } from '../models/PlatformSettings.ts';
import { ShopSubscriptionModel } from '../models/ShopSubscription.ts';
import { deriveEffectiveSubscriptionState } from '../services/subscriptionService.ts';
import { AppError } from '../utils/errors.ts';
import './types.ts';

export async function attachSubscriptionState(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.auth || !req.auth.shop || !req.tenantShopId) {
      throw new AppError(
        403,
        'TENANT_CONTEXT_REQUIRED',
        'Tenant shop context is required.'
      );
    }

    const [subscription, settings] = await Promise.all([
      ShopSubscriptionModel.findOne({ shopId: req.tenantShopId }),
      PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' })
        .select('gracePeriodDays')
        .lean(),
    ]);

    const graceDays = settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS;
    const derived = deriveEffectiveSubscriptionState(
      subscription,
      req.auth.shop.status,
      new Date(),
      graceDays
    );

    req.subscriptionRecord = subscription;
    req.subscriptionState = derived;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireWritableSubscription(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.auth?.shop || !req.subscriptionState) {
    next(
      new AppError(
        403,
        'SUBSCRIPTION_CONTEXT_MISSING',
        'Unable to verify shop subscription status.'
      )
    );
    return;
  }

  if (req.auth.shop.status === SHOP_STATUS.SUSPENDED) {
    next(
      new AppError(
        403,
        'SHOP_SUSPENDED',
        'Shop is suspended. Only read-only viewing and support contact are allowed.'
      )
    );
    return;
  }

  if (!req.subscriptionState.canMutateBusinessData) {
    next(
      new AppError(
        403,
        'SUBSCRIPTION_READ_ONLY',
        req.subscriptionState.reason ||
          'Subscription has expired. Historical records are read-only until renewed.'
      )
    );
    return;
  }

  next();
}
