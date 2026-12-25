import crypto from 'node:crypto';
import mongoose, { type Types } from 'mongoose';
import { env } from '../config/env.ts';
import {
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  NOTIFICATION_DEVICE_REVOCATION_REASONS,
  SHOP_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import {
  NativeAuthSessionModel,
  type NativeAllowedRole,
  type NativeAuthSubjectType,
} from '../models/NativeAuthSession.ts';
import { ShopModel } from '../models/Shop.ts';
import { UserModel } from '../models/User.ts';
import { AppError } from '../utils/errors.ts';
import { signNativeAccessToken } from '../utils/jwt.ts';
import { recordAuditLog } from './auditService.ts';
import { loginWithCredentials } from './authService.ts';
import {
  assertCustomerPortalFeatureEnabled,
  evaluateShopCustomerPortalEligibility,
  loginCustomerWithCredentials,
  normalizePortalAccessStatus,
  serializeCustomerAsAuthUser,
} from './customerPortalAuthService.ts';
import {
  revokeAllDeviceTokensForSubject,
  revokeDeviceTokensByNativeSessionId,
} from './notificationDeviceService.ts';

export interface NativeTokenPair {
  accessToken: string;
  accessTokenExpiresAt: string;
  accessTokenExpiresInSeconds: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  sessionId: string;
}

export function assertNativeMobileAuthEnabled(): void {
  if (!env.enableNativeMobileAuth) {
    throw new AppError(
      403,
      'NATIVE_AUTH_DISABLED',
      'Native mobile token authentication is currently disabled.'
    );
  }
}

export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function generateOpaqueRefreshToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

function getRefreshTokenExpiry(now = new Date()): Date {
  return new Date(
    now.getTime() + env.nativeRefreshTokenTtlDays * 24 * 60 * 60 * 1000
  );
}

function sanitizeDeviceLabel(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.replace(/[\r\n\t\0]/g, ' ').trim();
  if (!trimmed) return null;
  return trimmed.slice(0, 80);
}

function assertAllowedNativeRole(role: string): asserts role is NativeAllowedRole {
  if (role === USER_ROLES.SUPER_ADMIN) {
    throw new AppError(
      403,
      'PLATFORM_ADMIN_WEB_ONLY',
      'Platform Admin access is only available on the web portal.'
    );
  }
  if (
    role !== USER_ROLES.SHOP_OWNER &&
    role !== USER_ROLES.DELIVERY_EMPLOYEE &&
    role !== USER_ROLES.CUSTOMER
  ) {
    throw new AppError(
      403,
      'FORBIDDEN_ROLE',
      'This account role is not permitted for native mobile authentication.'
    );
  }
}

export async function issueNativeSessionForSubject(params: {
  subjectType: NativeAuthSubjectType;
  subjectId: string | Types.ObjectId;
  role: string;
  shopId: string | Types.ObjectId | null | undefined;
  tokenVersion: number;
  deviceLabel?: string | null;
}): Promise<NativeTokenPair> {
  assertNativeMobileAuthEnabled();
  assertAllowedNativeRole(params.role);

  if (!params.shopId || !mongoose.Types.ObjectId.isValid(String(params.shopId))) {
    throw new AppError(
      403,
      'SHOP_ASSOCIATION_MISSING',
      'Account is not linked to a valid shop.'
    );
  }

  const now = new Date();
  const rawRefreshToken = generateOpaqueRefreshToken();
  const refreshTokenHash = hashRefreshToken(rawRefreshToken);
  const expiresAt = getRefreshTokenExpiry(now);
  const familyId = crypto.randomUUID();

  const session = await NativeAuthSessionModel.create({
    familyId,
    subjectType: params.subjectType,
    subjectId: new mongoose.Types.ObjectId(String(params.subjectId)),
    role: params.role,
    shopId: new mongoose.Types.ObjectId(String(params.shopId)),
    tokenVersionSnapshot: params.tokenVersion,
    refreshTokenHash,
    previousRefreshTokenHash: null,
    rotationCount: 0,
    deviceLabel: sanitizeDeviceLabel(params.deviceLabel),
    issuedAt: now,
    lastRotatedAt: now,
    expiresAt,
    revokedAt: null,
    revokedReason: null,
  });

  const access = signNativeAccessToken({
    sub: String(params.subjectId),
    role: params.role,
    shopId: String(params.shopId),
    tokenVersion: params.tokenVersion,
    sid: String(session._id),
  });

  return {
    accessToken: access.token,
    accessTokenExpiresAt: access.expiresAt,
    accessTokenExpiresInSeconds: access.expiresInSeconds,
    refreshToken: rawRefreshToken,
    refreshTokenExpiresAt: expiresAt.toISOString(),
    sessionId: String(session._id),
  };
}

export async function loginNativeStaff(params: {
  identifier: string;
  password: string;
  deviceLabel?: string | null;
}) {
  assertNativeMobileAuthEnabled();

  const result = await loginWithCredentials(params.identifier, params.password);
  const role = String(result.user.role ?? '');
  assertAllowedNativeRole(role);

  const tokens = await issueNativeSessionForSubject({
    subjectType: 'USER',
    subjectId: String(result.user._id),
    role,
    shopId: result.shop?._id ? String(result.shop._id) : null,
    tokenVersion:
      typeof result.user.tokenVersion === 'number' ? result.user.tokenVersion : 0,
    deviceLabel: params.deviceLabel,
  });

  await recordAuditLog({
    shopId: result.shop?._id ? String(result.shop._id) : null,
    actorUserId: String(result.user._id),
    action: 'NATIVE_AUTH_LOGIN',
    entityType: 'NativeAuthSession',
    entityId: tokens.sessionId,
    metadata: { role, authMode: 'NATIVE_BEARER' },
  }).catch(() => {});

  return {
    user: result.user,
    shop: result.shop,
    auth: tokens,
  };
}

export async function loginNativeCustomer(params: {
  shopCode: string;
  mobile: string;
  password: string;
  deviceLabel?: string | null;
}) {
  assertNativeMobileAuthEnabled();
  assertCustomerPortalFeatureEnabled();

  const result = await loginCustomerWithCredentials(
    params.shopCode,
    params.mobile,
    params.password
  );

  const customerDoc = await CustomerModel.findOne({
    _id: result.user._id,
    shopId: result.shop._id,
  }).select('portalTokenVersion');

  const tokens = await issueNativeSessionForSubject({
    subjectType: 'CUSTOMER',
    subjectId: result.user._id,
    role: USER_ROLES.CUSTOMER,
    shopId: result.shop._id,
    tokenVersion: customerDoc?.portalTokenVersion ?? 0,
    deviceLabel: params.deviceLabel,
  });

  await recordAuditLog({
    shopId: result.shop._id,
    actorUserId: result.user._id,
    action: 'NATIVE_CUSTOMER_LOGIN',
    entityType: 'NativeAuthSession',
    entityId: tokens.sessionId,
    metadata: { role: USER_ROLES.CUSTOMER, authMode: 'NATIVE_BEARER' },
  }).catch(() => {});

  return {
    user: result.user,
    shop: result.shop,
    subscriptionState: result.subscriptionState,
    moduleEntitlements: result.moduleEntitlements,
    auth: tokens,
  };
}

export async function revokeNativeSessionFamily(
  familyId: string,
  reason: string
): Promise<void> {
  const familySessions =
    mongoose.connection.readyState === 1
      ? await NativeAuthSessionModel.find({
          familyId,
          revokedAt: null,
        })
          .select('_id')
          .lean()
      : [];
  await NativeAuthSessionModel.updateMany(
    { familyId, revokedAt: null },
    {
      $set: {
        revokedAt: new Date(),
        revokedReason: reason.slice(0, 64),
      },
    }
  );
  for (const s of familySessions) {
    await revokeDeviceTokensByNativeSessionId(
      s._id,
      NOTIFICATION_DEVICE_REVOCATION_REASONS.SESSION_REVOKED
    ).catch(() => {});
  }
}

export async function revokeNativeSessionById(
  sessionId: string,
  reason: string
): Promise<void> {
  if (!mongoose.Types.ObjectId.isValid(sessionId)) return;
  await NativeAuthSessionModel.updateOne(
    { _id: sessionId, revokedAt: null },
    {
      $set: {
        revokedAt: new Date(),
        revokedReason: reason.slice(0, 64),
      },
    }
  );
  await revokeDeviceTokensByNativeSessionId(
    sessionId,
    NOTIFICATION_DEVICE_REVOCATION_REASONS.SESSION_REVOKED
  ).catch(() => {});
}

export async function revokeNativeSessionByRefreshToken(
  rawRefreshToken: string,
  reason: string
): Promise<void> {
  const tokenHash = hashRefreshToken(rawRefreshToken);
  const session = await NativeAuthSessionModel.findOne({
    $or: [{ refreshTokenHash: tokenHash }, { previousRefreshTokenHash: tokenHash }],
  }).select('_id familyId');
  if (!session) return;
  await revokeNativeSessionFamily(session.familyId, reason);
}

export async function revokeAllNativeSessionsForSubject(
  subjectType: NativeAuthSubjectType,
  subjectId: string | Types.ObjectId,
  reason: string
): Promise<void> {
  if (!mongoose.Types.ObjectId.isValid(String(subjectId))) return;
  await NativeAuthSessionModel.updateMany(
    {
      subjectType,
      subjectId: new mongoose.Types.ObjectId(String(subjectId)),
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
        revokedReason: reason.slice(0, 64),
      },
    }
  );
  await revokeAllDeviceTokensForSubject(
    subjectType,
    subjectId,
    NOTIFICATION_DEVICE_REVOCATION_REASONS.SESSION_REVOKED
  ).catch(() => {});
}

/**
 * Atomically rotates a refresh token, detects replay/reuse across the entire token family,
 * and re-verifies account status, tokenVersion, shop status, rollout flags, and entitlements.
 */
export async function rotateNativeRefreshToken(rawRefreshToken: string) {
  assertNativeMobileAuthEnabled();

  const presentedHash = hashRefreshToken(rawRefreshToken);
  const nextRawRefreshToken = generateOpaqueRefreshToken();
  const nextRefreshHash = hashRefreshToken(nextRawRefreshToken);
  const now = new Date();
  const nextExpiresAt = getRefreshTokenExpiry(now);

  // Atomic compare-and-swap rotation prevents concurrent double-rotation races.
  const rotatedSession = await NativeAuthSessionModel.findOneAndUpdate(
    {
      refreshTokenHash: presentedHash,
      revokedAt: null,
      expiresAt: { $gt: now },
    },
    {
      $set: {
        previousRefreshTokenHash: presentedHash,
        refreshTokenHash: nextRefreshHash,
        lastRotatedAt: now,
        expiresAt: nextExpiresAt,
      },
      $inc: {
        rotationCount: 1,
      },
    },
    { new: true }
  );

  if (!rotatedSession) {
    const existing = await NativeAuthSessionModel.findOne({
      $or: [
        { refreshTokenHash: presentedHash },
        { previousRefreshTokenHash: presentedHash },
      ],
    }).select('+refreshTokenHash +previousRefreshTokenHash');

    if (existing) {
      const isReplay =
        existing.previousRefreshTokenHash === presentedHash ||
        existing.revokedAt !== null;
      if (isReplay) {
        await revokeNativeSessionFamily(
          existing.familyId,
          'REFRESH_REUSE_DETECTED'
        );
        await recordAuditLog({
          shopId: existing.shopId,
          actorUserId: existing.subjectId,
          action: 'NATIVE_REFRESH_REUSE_DETECTED',
          entityType: 'NativeAuthSession',
          entityId: String(existing._id),
          metadata: {
            role: existing.role,
            familyId: existing.familyId,
          },
        }).catch(() => {});
        throw new AppError(
          401,
          'REFRESH_TOKEN_REUSED',
          'Your session could not be verified and has been revoked for security. Please sign in again.'
        );
      }
    }

    throw new AppError(
      401,
      'SESSION_EXPIRED',
      'Your session has expired. Please sign in again.'
    );
  }

  assertAllowedNativeRole(rotatedSession.role);

  if (rotatedSession.subjectType === 'CUSTOMER') {
    try {
      assertCustomerPortalFeatureEnabled();
    } catch (err) {
      await revokeNativeSessionFamily(
        rotatedSession.familyId,
        'CUSTOMER_PORTAL_DISABLED'
      );
      throw err;
    }

    const [customer, shop] = await Promise.all([
      CustomerModel.findOne({
        _id: rotatedSession.subjectId,
        shopId: rotatedSession.shopId,
      }),
      ShopModel.findById(rotatedSession.shopId),
    ]);

    if (!customer) {
      await revokeNativeSessionFamily(rotatedSession.familyId, 'CUSTOMER_DELETED');
      throw new AppError(401, 'UNAUTHENTICATED', 'Customer account no longer exists.');
    }

    const portalStatus = normalizePortalAccessStatus(customer.portalAccessStatus);
    if (
      portalStatus !== CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE &&
      portalStatus !== CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING
    ) {
      await revokeNativeSessionFamily(
        rotatedSession.familyId,
        'CUSTOMER_ACCESS_SUSPENDED'
      );
      throw new AppError(
        403,
        'CUSTOMER_ACCESS_SUSPENDED',
        'Your customer portal access is suspended or disabled.'
      );
    }

    if (customer.status === CUSTOMER_STATUS.INACTIVE) {
      await revokeNativeSessionFamily(rotatedSession.familyId, 'CUSTOMER_INACTIVE');
      throw new AppError(
        403,
        'CUSTOMER_INACTIVE',
        'Your customer account is inactive. Please contact your milk shop.'
      );
    }

    const currentTokenVersion = customer.portalTokenVersion ?? 0;
    if (rotatedSession.tokenVersionSnapshot !== currentTokenVersion) {
      await revokeNativeSessionFamily(
        rotatedSession.familyId,
        'TOKEN_VERSION_CHANGED'
      );
      throw new AppError(
        401,
        'SESSION_INVALIDATED',
        'Your session is no longer valid. Please sign in again.'
      );
    }

    if (!shop || shop.status === SHOP_STATUS.INACTIVE) {
      await revokeNativeSessionFamily(rotatedSession.familyId, 'SHOP_INACTIVE');
      throw new AppError(
        403,
        'SHOP_INACTIVE',
        'This shop is currently deactivated.'
      );
    }

    if (shop.status === SHOP_STATUS.SUSPENDED) {
      await revokeNativeSessionFamily(rotatedSession.familyId, 'SHOP_SUSPENDED');
      throw new AppError(
        403,
        'SHOP_SUSPENDED',
        'Access restricted while shop is suspended.'
      );
    }

    const eligibility = await evaluateShopCustomerPortalEligibility(shop);
    if (!eligibility.hasHistoricalSubscriptionModule) {
      await revokeNativeSessionFamily(
        rotatedSession.familyId,
        'MODULE_NOT_ENTITLED'
      );
      throw new AppError(
        403,
        'MODULE_NOT_ENTITLED',
        'Customer portal access is not available for this milk shop.'
      );
    }

    const access = signNativeAccessToken({
      sub: String(customer._id),
      role: USER_ROLES.CUSTOMER,
      shopId: String(shop._id),
      tokenVersion: currentTokenVersion,
      sid: String(rotatedSession._id),
    });

    return {
      user: serializeCustomerAsAuthUser(customer),
      shop: {
        _id: String(shop._id),
        shopCode: shop.shopCode,
        shopName: shop.shopName,
        status: shop.status,
        timezone: shop.timezone,
        currency: shop.currency,
        billingCycle: shop.billingCycle,
      },
      subscriptionState: eligibility.subscriptionState,
      moduleEntitlements: eligibility.moduleEntitlements,
      auth: {
        accessToken: access.token,
        accessTokenExpiresAt: access.expiresAt,
        accessTokenExpiresInSeconds: access.expiresInSeconds,
        refreshToken: nextRawRefreshToken,
        refreshTokenExpiresAt: nextExpiresAt.toISOString(),
        sessionId: String(rotatedSession._id),
      } satisfies NativeTokenPair,
    };
  }

  const [user, shop] = await Promise.all([
    UserModel.findById(rotatedSession.subjectId),
    ShopModel.findById(rotatedSession.shopId),
  ]);

  if (!user) {
    await revokeNativeSessionFamily(rotatedSession.familyId, 'USER_DELETED');
    throw new AppError(401, 'UNAUTHENTICATED', 'User account no longer exists.');
  }

  assertAllowedNativeRole(user.role);

  if (user.status !== USER_STATUS.ACTIVE) {
    await revokeNativeSessionFamily(rotatedSession.familyId, 'ACCOUNT_INACTIVE');
    throw new AppError(
      403,
      'ACCOUNT_INACTIVE',
      'Your account is inactive. Please contact your administrator.'
    );
  }

  const currentTokenVersion = user.tokenVersion ?? 0;
  if (rotatedSession.tokenVersionSnapshot !== currentTokenVersion) {
    await revokeNativeSessionFamily(
      rotatedSession.familyId,
      'TOKEN_VERSION_CHANGED'
    );
    throw new AppError(
      401,
      'SESSION_INVALIDATED',
      'Your session is no longer valid. Please sign in again.'
    );
  }

  if (!shop || shop.status === SHOP_STATUS.INACTIVE) {
    await revokeNativeSessionFamily(rotatedSession.familyId, 'SHOP_INACTIVE');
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
    await revokeNativeSessionFamily(rotatedSession.familyId, 'SHOP_SUSPENDED');
    throw new AppError(
      403,
      'SHOP_SUSPENDED',
      'Access restricted while shop is suspended.'
    );
  }

  const access = signNativeAccessToken({
    sub: String(user._id),
    role: user.role,
    shopId: String(shop._id),
    tokenVersion: currentTokenVersion,
    sid: String(rotatedSession._id),
  });

  const safeUser = { ...(user.toJSON() as unknown as Record<string, unknown>) };
  delete safeUser.passwordHash;

  return {
    user: safeUser,
    shop: {
      _id: String(shop._id),
      shopCode: shop.shopCode,
      shopName: shop.shopName,
      status: shop.status,
      timezone: shop.timezone,
      currency: shop.currency,
      billingCycle: shop.billingCycle,
    },
    auth: {
      accessToken: access.token,
      accessTokenExpiresAt: access.expiresAt,
      accessTokenExpiresInSeconds: access.expiresInSeconds,
      refreshToken: nextRawRefreshToken,
      refreshTokenExpiresAt: nextExpiresAt.toISOString(),
      sessionId: String(rotatedSession._id),
    } satisfies NativeTokenPair,
  };
}
