import type { CookieOptions, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isDatabaseConnected } from '../config/database.ts';
import { env } from '../config/env.ts';
import {
  DEFAULT_GRACE_PERIOD_DAYS,
  EMPLOYEE_PROFILE_STATUS,
  USER_ROLES,
  type EmployeeResponsibilityMode,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import {
  EmployeeProfileModel,
  type IEmployeePermissions,
} from '../models/EmployeeProfile.ts';
import { PlatformSettingsModel } from '../models/PlatformSettings.ts';
import { ShopSubscriptionModel } from '../models/ShopSubscription.ts';
import { UserModel } from '../models/User.ts';
import { recordAuditLog } from '../services/auditService.ts';
import {
  changeUserPassword,
  loginWithCredentials,
} from '../services/authService.ts';
import {
  changeCustomerPassword,
  loginCustomerWithCredentials,
  serializeCustomerAsAuthUser,
} from '../services/customerPortalAuthService.ts';
import {
  resolveShopModuleEntitlements,
  type ResolvedShopModuleEntitlements,
} from '../services/moduleEntitlementService.ts';
import {
  issueNativeSessionForSubject,
  loginNativeCustomer,
  loginNativeStaff,
  revokeAllNativeSessionsForSubject,
  revokeNativeSessionById,
  revokeNativeSessionByRefreshToken,
  rotateNativeRefreshToken,
} from '../services/nativeAuthService.ts';
import { isFcmConfigured } from '../services/fcmClientService.ts';
import {
  revokeAllDeviceTokensForCustomer,
  revokeAllDeviceTokensForUser,
  revokeDeviceTokensByNativeSessionId,
} from '../services/notificationDeviceService.ts';
import { NOTIFICATION_DEVICE_REVOCATION_REASONS } from '../constants/domain.ts';
import {
  deriveEffectiveSubscriptionState,
  type DerivedSubscriptionState,
} from '../services/subscriptionService.ts';
import {
  parseDurationToMs,
  verifyAuthToken,
  verifyNativeAccessToken,
} from '../utils/jwt.ts';
import {
  deriveEmployeeResponsibility,
  normalizeEmployeePermissions,
} from '../utils/permissions.ts';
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

export async function customerLogin(req: Request, res: Response): Promise<void> {
  const { shopCode, mobile, password } = req.body as {
    shopCode: string;
    mobile: string;
    password: string;
  };

  const result = await loginCustomerWithCredentials(shopCode, mobile, password);
  applyNoStoreHeaders(res);
  res.cookie(
    env.cookieName,
    result.token,
    buildSessionCookieOptions(req) as CookieOptions
  );

  sendSuccess(res, {
    user: result.user,
    shop: result.shop,
    subscriptionState: result.subscriptionState,
    moduleEntitlements: result.moduleEntitlements,
  });
}

export async function nativeLogin(req: Request, res: Response): Promise<void> {
  const { identifier, password, deviceLabel } = req.body as {
    identifier: string;
    password: string;
    deviceLabel?: string | null;
  };

  const result = await loginNativeStaff({ identifier, password, deviceLabel });
  applyNoStoreHeaders(res);
  sendSuccess(res, {
    user: result.user,
    shop: result.shop,
    auth: result.auth,
  });
}

export async function nativeCustomerLogin(
  req: Request,
  res: Response
): Promise<void> {
  const { shopCode, mobile, password, deviceLabel } = req.body as {
    shopCode: string;
    mobile: string;
    password: string;
    deviceLabel?: string | null;
  };

  const result = await loginNativeCustomer({
    shopCode,
    mobile,
    password,
    deviceLabel,
  });
  applyNoStoreHeaders(res);
  sendSuccess(res, {
    user: result.user,
    shop: result.shop,
    subscriptionState: result.subscriptionState,
    moduleEntitlements: result.moduleEntitlements,
    auth: result.auth,
  });
}

export async function nativeRefresh(req: Request, res: Response): Promise<void> {
  const { refreshToken } = req.body as { refreshToken: string };
  const result = await rotateNativeRefreshToken(refreshToken);
  applyNoStoreHeaders(res);
  sendSuccess(res, {
    user: result.user,
    shop: result.shop,
    ...(result.subscriptionState
      ? { subscriptionState: result.subscriptionState }
      : {}),
    ...(result.moduleEntitlements
      ? { moduleEntitlements: result.moduleEntitlements }
      : {}),
    auth: result.auth,
  });
}

export async function nativeLogout(req: Request, res: Response): Promise<void> {
  applyNoStoreHeaders(res);
  const body = (req.body ?? {}) as { refreshToken?: unknown };
  const rawRefresh =
    typeof body.refreshToken === 'string' && body.refreshToken.trim()
      ? body.refreshToken.trim()
      : null;

  if (isDatabaseConnected()) {
    try {
      if (rawRefresh) {
        await revokeNativeSessionByRefreshToken(rawRefresh, 'LOGOUT');
      }
      const authHeader = req.headers.authorization;
      if (typeof authHeader === 'string') {
        const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
        if (match?.[1]) {
          const decoded = verifyNativeAccessToken(match[1]);
          await revokeNativeSessionById(decoded.sid, 'LOGOUT');
          await revokeDeviceTokensByNativeSessionId(
            decoded.sid,
            NOTIFICATION_DEVICE_REVOCATION_REASONS.USER_LOGOUT
          ).catch(() => {});
        }
      }
    } catch {
      // Malformed/expired tokens or transient DB errors must not block client credential cleanup.
    }
  }

  sendSuccess(res, { loggedOut: true });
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

  const token = req.cookies?.[env.cookieName] as string | undefined;
  if (token && isDatabaseConnected()) {
    try {
      const decoded = verifyAuthToken(token);
      if (mongoose.Types.ObjectId.isValid(decoded.sub)) {
        if (decoded.role === USER_ROLES.CUSTOMER) {
          const customer = await CustomerModel.findById(decoded.sub);
          if (
            customer &&
            (customer.portalTokenVersion ?? 0) === decoded.tokenVersion
          ) {
            customer.portalTokenVersion = (customer.portalTokenVersion ?? 0) + 1;
            await customer.save();
            await revokeAllDeviceTokensForCustomer(
              customer._id,
              NOTIFICATION_DEVICE_REVOCATION_REASONS.USER_LOGOUT
            ).catch(() => {});
            await recordAuditLog({
              shopId: customer.shopId,
              actorUserId: customer._id,
              action: 'CUSTOMER_PORTAL_LOGOUT',
              entityType: 'Customer',
              entityId: String(customer._id),
            }).catch(() => {});
          }
        } else {
          const user = await UserModel.findById(decoded.sub);
          if (user && (user.tokenVersion ?? 0) === decoded.tokenVersion) {
            user.tokenVersion = (user.tokenVersion ?? 0) + 1;
            await user.save();
            await revokeAllDeviceTokensForUser(
              user._id,
              NOTIFICATION_DEVICE_REVOCATION_REASONS.USER_LOGOUT
            ).catch(() => {});
            await recordAuditLog({
              shopId: user.shopId,
              actorUserId: user._id,
              action: 'USER_LOGOUT',
              entityType: 'User',
              entityId: String(user._id),
            }).catch(() => {});
          }
        }
      }
    } catch {
      // Expired/malformed cookie or unavailable DB must not prevent logout cookie clearing
    }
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

  let subscriptionState: DerivedSubscriptionState | null = null;
  let moduleEntitlements: ResolvedShopModuleEntitlements | null = null;
  let employeePermissions: IEmployeePermissions | null = null;
  let employeeResponsibility: EmployeeResponsibilityMode | null = null;

  if (user.role !== USER_ROLES.SUPER_ADMIN && shop) {
    const [subscription, settings, employeeProfile] = await Promise.all([
      ShopSubscriptionModel.findOne({ shopId: shop._id }).lean(),
      PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
      user.role === USER_ROLES.DELIVERY_EMPLOYEE
        ? EmployeeProfileModel.findOne({
            userId: user._id,
            shopId: shop._id,
          })
            .select('status permissions')
            .lean()
        : Promise.resolve(null),
    ]);
    subscriptionState = deriveEffectiveSubscriptionState(
      subscription,
      shop.status,
      new Date(),
      settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS
    );
    moduleEntitlements = resolveShopModuleEntitlements({
      shop,
      subscription,
      subscriptionState,
    });
    if (
      employeeProfile &&
      employeeProfile.status === EMPLOYEE_PROFILE_STATUS.ACTIVE
    ) {
      employeePermissions = normalizeEmployeePermissions(
        employeeProfile.permissions
      );
      employeeResponsibility =
        deriveEmployeeResponsibility(employeePermissions);
    }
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
      user.role === USER_ROLES.SHOP_OWNER || user.role === USER_ROLES.CUSTOMER
        ? subscriptionState
        : null,
    moduleEntitlements,
    employeePermissions,
    employeeResponsibility,
    posFeatureEnabled: env.enablePosSales,
    customerPortalEnabled: env.enableCustomerPortal,
    nativeMobileAuthEnabled: env.enableNativeMobileAuth,
    inAppNotificationsEnabled: env.enableInAppNotifications,
    pushNotificationsEnabled:
      env.enableInAppNotifications && env.enablePushNotifications,
    pushConfigured: isFcmConfigured(),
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
  const isCustomer = req.auth!.user.role === USER_ROLES.CUSTOMER;
  const isNativeBearer = req.auth!.authMode === 'native_bearer';

  const result = isCustomer
    ? await changeCustomerPassword(
        String(req.auth!.user._id),
        String(req.auth!.user.shopId),
        currentPassword,
        newPassword
      )
    : await changeUserPassword(
        String(req.auth!.user._id),
        currentPassword,
        newPassword
      );

  // Proactively revoke active native mobile sessions when native auth is enabled.
  // tokenVersion / portalTokenVersion is already incremented above, invalidating all prior tokens regardless.
  if (isNativeBearer || (env.enableNativeMobileAuth && isDatabaseConnected())) {
    await revokeAllNativeSessionsForSubject(
      isCustomer ? 'CUSTOMER' : 'USER',
      String(req.auth!.user._id),
      'PASSWORD_CHANGED'
    ).catch(() => {});
  }

  if (isDatabaseConnected()) {
    await (isCustomer
      ? revokeAllDeviceTokensForCustomer(
          String(req.auth!.user._id),
          NOTIFICATION_DEVICE_REVOCATION_REASONS.PASSWORD_CHANGED
        )
      : revokeAllDeviceTokensForUser(
          String(req.auth!.user._id),
          NOTIFICATION_DEVICE_REVOCATION_REASONS.PASSWORD_CHANGED
        )
    ).catch(() => {});
  }

  applyNoStoreHeaders(res);

  if (isNativeBearer) {
    const newVersion = verifyAuthToken(result.token).tokenVersion;
    const auth = await issueNativeSessionForSubject({
      subjectType: isCustomer ? 'CUSTOMER' : 'USER',
      subjectId: String(req.auth!.user._id),
      role: req.auth!.user.role,
      shopId: req.auth!.user.shopId ? String(req.auth!.user.shopId) : null,
      tokenVersion: newVersion,
    });
    sendSuccess(res, {
      user: result.user,
      auth,
      message: 'Password updated successfully.',
    });
    return;
  }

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

export async function updateUserPreferences(
  req: Request,
  res: Response
): Promise<void> {
  const { preferredLocale } = req.body as {
    preferredLocale: 'en-IN' | 'hi-IN' | 'te-IN';
  };
  const user = req.auth!.user;

  if (user.role === USER_ROLES.CUSTOMER && req.auth!.customer) {
    const customer = req.auth!.customer;
    const previousLocale = customer.portalPreferredLocale ?? 'en-IN';
    customer.portalPreferredLocale = preferredLocale;
    await customer.save();

    await recordAuditLog({
      shopId: customer.shopId,
      actorUserId: customer._id,
      action: 'CUSTOMER_PREFERENCES_UPDATED',
      entityType: 'Customer',
      entityId: String(customer._id),
      metadata: {
        role: USER_ROLES.CUSTOMER,
        previousLocale,
        preferredLocale,
      },
    }).catch(() => {});

    applyNoStoreHeaders(res);
    sendSuccess(res, {
      user: serializeCustomerAsAuthUser(customer),
    });
    return;
  }

  const previousLocale = user.preferredLocale ?? 'en-IN';
  user.preferredLocale = preferredLocale;
  await user.save();

  await recordAuditLog({
    shopId: user.shopId,
    actorUserId: user._id,
    action: 'USER_PREFERENCES_UPDATED',
    entityType: 'User',
    entityId: String(user._id),
    metadata: {
      role: user.role,
      previousLocale,
      preferredLocale,
    },
  }).catch(() => {});

  applyNoStoreHeaders(res);
  sendSuccess(res, {
    user: user.toJSON(),
  });
}

