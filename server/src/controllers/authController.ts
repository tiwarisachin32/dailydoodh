import type { CookieOptions, Request, Response } from 'express';
import { env } from '../config/env.ts';
import {
  DEFAULT_GRACE_PERIOD_DAYS,
  USER_ROLES,
} from '../constants/domain.ts';
import { PlatformSettingsModel } from '../models/PlatformSettings.ts';
import { ShopSubscriptionModel } from '../models/ShopSubscription.ts';
import { recordAuditLog } from '../services/auditService.ts';
import {
  changeUserPassword,
  loginWithCredentials,
} from '../services/authService.ts';
import { deriveEffectiveSubscriptionState } from '../services/subscriptionService.ts';
import { parseDurationToMs } from '../utils/jwt.ts';
import { isTrustedHttpsRequest } from '../utils/requestOrigin.ts';
import { sendSuccess } from '../utils/response.ts';

type SessionCookieOptions = CookieOptions & { partitioned?: boolean };

function isHttpsOriginRequest(req: Request): boolean {
  if (isTrustedHttpsRequest(req)) return true;

  const origin = req.headers.origin;
  if (
    typeof origin === 'string' &&
    origin.startsWith('https://') &&
    env.corsOrigins.includes(origin)
  ) {
    return true;
  }

  return false;
}

export function buildSessionCookieOptions(req: Request): SessionCookieOptions {
  const isHttps = isHttpsOriginRequest(req);
  const maxAge = parseDurationToMs(env.jwtExpiresIn);

  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    ...(isHttps ? { partitioned: true } : {}),
    path: '/',
    maxAge,
  };
}

function applyNoStoreHeaders(res: Response): void {
  res.setHeader(
    'Cache-Control',
    'no-store, no-cache, must-revalidate, private'
  );
  res.setHeader('Pragma', 'no-cache');
}

export async function login(req: Request, res: Response): Promise<void> {
  const { identifier, password } = req.body as {
    identifier: string;
    password: string;
  };

  const result = await loginWithCredentials(identifier, password);
  applyNoStoreHeaders(res);
  res.cookie(
    env.cookieName,
    result.token,
    buildSessionCookieOptions(req) as CookieOptions
  );

  sendSuccess(res, {
    user: result.user,
    shop: result.shop,
  });
}

export async function logout(req: Request, res: Response): Promise<void> {
  const cookieOpts = buildSessionCookieOptions(req);
  const clearOpts: SessionCookieOptions = {
    httpOnly: cookieOpts.httpOnly,
    secure: cookieOpts.secure,
    sameSite: cookieOpts.sameSite,
    path: cookieOpts.path,
    ...(cookieOpts.partitioned ? { partitioned: true } : {}),
  };

  applyNoStoreHeaders(res);
  res.clearCookie(env.cookieName, clearOpts as CookieOptions);

  if (req.auth?.user) {
    await recordAuditLog({
      shopId: req.auth.user.shopId,
      actorUserId: req.auth.user._id,
      action: 'USER_LOGOUT',
      entityType: 'User',
      entityId: String(req.auth.user._id),
    }).catch(() => {});
  }

  sendSuccess(res, { loggedOut: true });
}

export async function getCurrentUser(
  req: Request,
  res: Response
): Promise<void> {
  applyNoStoreHeaders(res);
  const user = req.auth!.user;
  const shop = req.auth!.shop;

  let subscriptionState = null;
  if (user.role !== USER_ROLES.SUPER_ADMIN && shop) {
    const [subscription, settings] = await Promise.all([
      ShopSubscriptionModel.findOne({ shopId: shop._id }).lean(),
      PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
    ]);
    subscriptionState = deriveEffectiveSubscriptionState(
      subscription,
      shop.status,
      new Date(),
      settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS
    );
  }

  sendSuccess(res, {
    user: user.toJSON(),
    shop: shop
      ? {
          _id: String(shop._id),
          shopCode: shop.shopCode,
          shopName: shop.shopName,
          status: shop.status,
          timezone: shop.timezone,
          currency: shop.currency,
          billingCycle: shop.billingCycle,
        }
      : null,
    subscriptionState:
      user.role === USER_ROLES.SHOP_OWNER ? subscriptionState : null,
  });
}

export async function changePassword(
  req: Request,
  res: Response
): Promise<void> {
  const { currentPassword, newPassword } = req.body as {
    currentPassword: string;
    newPassword: string;
  };

  const result = await changeUserPassword(
    String(req.auth!.user._id),
    currentPassword,
    newPassword
  );

  applyNoStoreHeaders(res);
  res.cookie(
    env.cookieName,
    result.token,
    buildSessionCookieOptions(req) as CookieOptions
  );

  sendSuccess(res, {
    user: result.user,
    message: 'Password updated successfully.',
  });
}
