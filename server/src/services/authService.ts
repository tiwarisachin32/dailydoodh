import {
  SHOP_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../constants/domain.ts';
import { ShopModel } from '../models/Shop.ts';
import { UserModel } from '../models/User.ts';
import { AppError } from '../utils/errors.ts';
import { signAuthToken } from '../utils/jwt.ts';
import {
  hashPassword,
  validatePasswordStrength,
  verifyPassword,
} from '../utils/password.ts';
import { normalizeMobile } from '../utils/sanitize.ts';
import { recordAuditLog } from './auditService.ts';

export async function loginWithCredentials(
  identifierRaw: string,
  password: string
) {
  const trimmed = identifierRaw.trim();
  const isEmail = trimmed.includes('@');
  const query = isEmail
    ? { email: trimmed.toLowerCase() }
    : { mobile: normalizeMobile(trimmed) };

  const user = await UserModel.findOne(query).select('+passwordHash');

  if (!user) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid mobile/email or password.'
    );
  }

  const passwordValid = await verifyPassword(password, user.passwordHash);
  if (!passwordValid) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid mobile/email or password.'
    );
  }

  if (user.status !== USER_STATUS.ACTIVE) {
    throw new AppError(
      403,
      'ACCOUNT_INACTIVE',
      'Your account is inactive. Please contact your administrator.'
    );
  }

  let shopSummary: Record<string, unknown> | null = null;
  if (user.role !== USER_ROLES.SUPER_ADMIN) {
    if (!user.shopId) {
      throw new AppError(
        403,
        'SHOP_ASSOCIATION_MISSING',
        'Account is not linked to a valid shop.'
      );
    }

    const shop = await ShopModel.findById(user.shopId).lean();
    if (!shop) {
      throw new AppError(
        403,
        'SHOP_NOT_FOUND',
        'Associated shop could not be found.'
      );
    }

    if (shop.status === SHOP_STATUS.INACTIVE) {
      throw new AppError(
        403,
        'SHOP_INACTIVE',
        'This milk shop is currently inactive. Contact platform support.'
      );
    }

    if (
      shop.status === SHOP_STATUS.SUSPENDED &&
      user.role === USER_ROLES.DELIVERY_EMPLOYEE
    ) {
      throw new AppError(
        403,
        'SHOP_SUSPENDED',
        'Access is restricted because this shop is currently suspended.'
      );
    }

    shopSummary = {
      _id: String(shop._id),
      shopCode: shop.shopCode,
      shopName: shop.shopName,
      status: shop.status,
      timezone: shop.timezone,
      currency: shop.currency,
      billingCycle: shop.billingCycle,
    };
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAuthToken({
    sub: String(user._id),
    role: user.role,
    shopId: user.shopId ? String(user.shopId) : null,
    tokenVersion: user.tokenVersion ?? 0,
  });

  await recordAuditLog({
    shopId: user.shopId,
    actorUserId: user._id,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: String(user._id),
    metadata: { role: user.role },
  });

  const safeUser = { ...(user.toJSON() as unknown as Record<string, unknown>) };
  delete safeUser.passwordHash;

  return {
    token,
    user: safeUser,
    shop: shopSummary,
  };
}

export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
) {
  const user = await UserModel.findById(userId).select('+passwordHash');
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User account not found.');
  }

  if (user.status !== USER_STATUS.ACTIVE) {
    throw new AppError(403, 'ACCOUNT_INACTIVE', 'Account is inactive.');
  }

  const currentMatches = await verifyPassword(currentPassword, user.passwordHash);
  if (!currentMatches) {
    throw new AppError(
      400,
      'INVALID_CURRENT_PASSWORD',
      'Current password is incorrect.'
    );
  }

  if (currentPassword === newPassword) {
    throw new AppError(
      400,
      'SAME_PASSWORD',
      'New password must be different from your current password.'
    );
  }

  const strength = validatePasswordStrength(newPassword);
  if (!strength.valid) {
    throw new AppError(
      400,
      'WEAK_PASSWORD',
      strength.reason ?? 'Password does not meet requirements.'
    );
  }

  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  const newToken = signAuthToken({
    sub: String(user._id),
    role: user.role,
    shopId: user.shopId ? String(user.shopId) : null,
    tokenVersion: user.tokenVersion,
  });

  await recordAuditLog({
    shopId: user.shopId,
    actorUserId: user._id,
    action: 'PASSWORD_CHANGED',
    entityType: 'User',
    entityId: String(user._id),
    metadata: { role: user.role },
  });

  const safeUser = { ...(user.toJSON() as unknown as Record<string, unknown>) };
  delete safeUser.passwordHash;

  return {
    user: safeUser,
    token: newToken,
  };
}
