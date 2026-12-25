import bcrypt from 'bcryptjs';
import type { Types } from 'mongoose';
import { env } from '../config/env.ts';
import {
  CUSTOMER_PORTAL_ACCESS_STATUS,
  CUSTOMER_STATUS,
  DEFAULT_GRACE_PERIOD_DAYS,
  NOTIFICATION_DEVICE_REVOCATION_REASONS,
  SHOP_STATUS,
  USER_ROLES,
  USER_STATUS,
  type CustomerPortalAccessStatus,
  type SupportedLocale,
} from '../constants/domain.ts';
import { CustomerModel, type ICustomer } from '../models/Customer.ts';
import { PlatformSettingsModel } from '../models/PlatformSettings.ts';
import { ShopModel, type IShop } from '../models/Shop.ts';
import { ShopSubscriptionModel } from '../models/ShopSubscription.ts';
import { AppError } from '../utils/errors.ts';
import { signAuthToken } from '../utils/jwt.ts';
import {
  hashPassword,
  validatePasswordStrength,
  verifyPassword,
} from '../utils/password.ts';
import { isValidIndianMobile, normalizeMobile } from '../utils/sanitize.ts';
import { recordAuditLog } from './auditService.ts';
import { revokeAllDeviceTokensForCustomer } from './notificationDeviceService.ts';
import { generateTemporaryPassword } from './employeeService.ts';
import { resolveShopModuleEntitlements } from './moduleEntitlementService.ts';
import { deriveEffectiveSubscriptionState } from './subscriptionService.ts';

// Precomputed lazy bcrypt hash for constant-time rejection when account/shop does not exist.
let dummyHashPromise: Promise<string> | null = null;
function getDummyPasswordHash(): Promise<string> {
  if (!dummyHashPromise) {
    dummyHashPromise = bcrypt.hash(
      'dd-dummy-non-matching-secret-value-8151',
      env.bcryptSaltRounds
    );
  }
  return dummyHashPromise;
}

export interface SafeCustomerPortalPrincipal {
  _id: string;
  name: string;
  email: string | null;
  mobile: string;
  role: typeof USER_ROLES.CUSTOMER;
  shopId: string;
  customerId: string;
  customerCode: string;
  status: typeof USER_STATUS.ACTIVE | typeof USER_STATUS.INACTIVE;
  portalAccessStatus: CustomerPortalAccessStatus;
  preferredLocale: SupportedLocale;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerPortalAccessSummary {
  customerId: string;
  customerCode: string;
  customerStatus: string;
  mobile: string;
  shopCode: string;
  shopName: string;
  portalFeatureEnabled: boolean;
  portalEligibleByModule: boolean;
  portalAccessStatus: CustomerPortalAccessStatus;
  mustChangePassword: boolean;
  enabledAt: string | null;
  activatedAt: string | null;
  lastLoginAt: string | null;
  suspendedAt: string | null;
  suspendedReason: string | null;
}

export function normalizePortalAccessStatus(
  raw?: string | null
): CustomerPortalAccessStatus {
  if (
    raw === CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING ||
    raw === CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE ||
    raw === CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED
  ) {
    return raw;
  }
  return CUSTOMER_PORTAL_ACCESS_STATUS.NOT_ENABLED;
}

export function serializeCustomerAsAuthUser(
  customer: ICustomer
): SafeCustomerPortalPrincipal {
  const portalStatus = normalizePortalAccessStatus(customer.portalAccessStatus);
  const createdAt = customer.createdAt
    ? new Date(customer.createdAt).toISOString()
    : new Date().toISOString();
  const updatedAt = customer.updatedAt
    ? new Date(customer.updatedAt).toISOString()
    : createdAt;

  return {
    _id: String(customer._id),
    name: customer.fullName,
    email: customer.email ?? null,
    mobile: customer.mobile,
    role: USER_ROLES.CUSTOMER,
    shopId: String(customer.shopId),
    customerId: String(customer._id),
    customerCode: customer.customerCode,
    status:
      portalStatus === CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED
        ? USER_STATUS.INACTIVE
        : USER_STATUS.ACTIVE,
    portalAccessStatus: portalStatus,
    preferredLocale: (customer.portalPreferredLocale ?? 'en-IN') as SupportedLocale,
    mustChangePassword: Boolean(customer.portalMustChangePassword),
    lastLoginAt: customer.portalLastLoginAt
      ? new Date(customer.portalLastLoginAt).toISOString()
      : null,
    createdAt,
    updatedAt,
  };
}

export function assertCustomerPortalFeatureEnabled(): void {
  if (!env.enableCustomerPortal) {
    throw new AppError(
      403,
      'CUSTOMER_PORTAL_DISABLED',
      'Customer portal access is currently disabled.'
    );
  }
}

export async function evaluateShopCustomerPortalEligibility(
  shop: IShop,
  now = new Date()
) {
  const [subscription, settings] = await Promise.all([
    ShopSubscriptionModel.findOne({ shopId: shop._id }).lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
  ]);

  const subscriptionState = deriveEffectiveSubscriptionState(
    subscription,
    shop.status,
    now,
    settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS
  );
  const moduleEntitlements = resolveShopModuleEntitlements({
    shop,
    subscription,
    subscriptionState,
    now,
  });

  // Delivery or Store Pickup entitlement (or historical record access when expired/revoked)
  const hasActiveSubscriptionModule =
    moduleEntitlements.canUseHomeDelivery ||
    moduleEntitlements.canUseStorePickup;
  const hasHistoricalSubscriptionModule =
    hasActiveSubscriptionModule ||
    moduleEntitlements.expiredModules.includes('DELIVERY') ||
    moduleEntitlements.expiredModules.includes('PICKUP') ||
    moduleEntitlements.revokedModules.includes('DELIVERY') ||
    moduleEntitlements.revokedModules.includes('PICKUP');

  return {
    subscriptionState,
    moduleEntitlements,
    hasActiveSubscriptionModule,
    hasHistoricalSubscriptionModule,
  };
}

function buildGenericInvalidCredentialsError(): AppError {
  return new AppError(
    401,
    'INVALID_CREDENTIALS',
    'Invalid shop code, mobile number, or password.'
  );
}

export function normalizeShopCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function buildCustomerPortalAccessSummary(params: {
  customer: ICustomer;
  shop: IShop;
  portalEligibleByModule: boolean;
}): CustomerPortalAccessSummary {
  const { customer, shop, portalEligibleByModule } = params;
  return {
    customerId: String(customer._id),
    customerCode: customer.customerCode,
    customerStatus: customer.status,
    mobile: customer.mobile,
    shopCode: shop.shopCode,
    shopName: shop.shopName,
    portalFeatureEnabled: env.enableCustomerPortal,
    portalEligibleByModule,
    portalAccessStatus: normalizePortalAccessStatus(customer.portalAccessStatus),
    mustChangePassword: Boolean(customer.portalMustChangePassword),
    enabledAt: customer.portalEnabledAt
      ? new Date(customer.portalEnabledAt).toISOString()
      : null,
    activatedAt: customer.portalActivatedAt
      ? new Date(customer.portalActivatedAt).toISOString()
      : null,
    lastLoginAt: customer.portalLastLoginAt
      ? new Date(customer.portalLastLoginAt).toISOString()
      : null,
    suspendedAt: customer.portalSuspendedAt
      ? new Date(customer.portalSuspendedAt).toISOString()
      : null,
    suspendedReason: customer.portalSuspendedReason ?? null,
  };
}

export async function getCustomerPortalAccessSummary(
  shopId: string,
  customerId: string
): Promise<CustomerPortalAccessSummary> {
  const [shop, customer] = await Promise.all([
    ShopModel.findById(shopId),
    CustomerModel.findOne({ _id: customerId, shopId }),
  ]);

  if (!shop || !customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer record not found.');
  }

  const eligibility = await evaluateShopCustomerPortalEligibility(shop);

  return buildCustomerPortalAccessSummary({
    customer,
    shop,
    portalEligibleByModule: eligibility.hasActiveSubscriptionModule,
  });
}

export async function enableCustomerPortalAccess(
  shopId: string,
  customerId: string,
  actorUserId: Types.ObjectId | string
): Promise<{
  access: CustomerPortalAccessSummary;
  temporaryPassword: string;
}> {
  assertCustomerPortalFeatureEnabled();

  const [shop, customer] = await Promise.all([
    ShopModel.findById(shopId),
    CustomerModel.findOne({ _id: customerId, shopId }),
  ]);

  if (!shop || !customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer record not found.');
  }

  if (customer.status === CUSTOMER_STATUS.INACTIVE) {
    throw new AppError(
      400,
      'CUSTOMER_INACTIVE',
      'Cannot enable customer login for an inactive customer. Reactivate the customer first.'
    );
  }

  if (!isValidIndianMobile(normalizeMobile(customer.mobile))) {
    throw new AppError(
      400,
      'INVALID_CUSTOMER_MOBILE',
      'A valid 10-digit Indian mobile number is required before enabling customer login.'
    );
  }

  const currentStatus = normalizePortalAccessStatus(customer.portalAccessStatus);
  if (currentStatus !== CUSTOMER_PORTAL_ACCESS_STATUS.NOT_ENABLED) {
    throw new AppError(
      409,
      'PORTAL_ALREADY_ENABLED',
      'Customer portal access is already enabled for this account. Use Reset Password or Reactivate instead.'
    );
  }

  const normalizedMobile = normalizeMobile(customer.mobile);
  const existingPortalSibling = await CustomerModel.findOne({
    shopId: shop._id,
    _id: { $ne: customer._id },
    mobile: normalizedMobile,
    portalAccessStatus: {
      $in: [
        CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING,
        CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
        CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED,
      ],
    },
  })
    .select('_id customerCode')
    .lean();

  if (existingPortalSibling) {
    throw new AppError(
      409,
      'PORTAL_MOBILE_ALREADY_LINKED',
      `Another customer account (${existingPortalSibling.customerCode}) in this shop already uses this mobile number for portal login.`
    );
  }

  const eligibility = await evaluateShopCustomerPortalEligibility(shop);
  if (!eligibility.hasActiveSubscriptionModule) {
    throw new AppError(
      403,
      'MODULE_NOT_ENTITLED',
      'Customer portal login requires an active Delivery or Store Pickup module entitlement for this shop.'
    );
  }

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);
  const now = new Date();

  let updatedCustomer: ICustomer | null;
  try {
    updatedCustomer = await CustomerModel.findOneAndUpdate(
      {
        _id: customer._id,
        shopId: shop._id,
        status: { $ne: CUSTOMER_STATUS.INACTIVE },
        $or: [
          { portalAccessStatus: { $exists: false } },
          { portalAccessStatus: null },
          { portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.NOT_ENABLED },
        ],
      },
      {
        $set: {
          portalAccessStatus: CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING,
          portalPasswordHash: passwordHash,
          portalMustChangePassword: true,
          portalEnabledAt: now,
          portalEnabledBy: actorUserId as Types.ObjectId,
          portalActivatedAt: null,
          portalSuspendedAt: null,
          portalSuspendedBy: null,
          portalSuspendedReason: null,
        },
        $inc: { portalTokenVersion: 1 },
      },
      { new: true }
    );
  } catch (err: any) {
    if (err?.code === 11000) {
      throw new AppError(
        409,
        'PORTAL_MOBILE_ALREADY_LINKED',
        'Another customer account in this shop already uses this mobile number for portal login.'
      );
    }
    throw err;
  }

  if (!updatedCustomer) {
    throw new AppError(
      409,
      'PORTAL_ALREADY_ENABLED',
      'Customer portal access is already enabled for this account. Use Reset Password or Reactivate instead.'
    );
  }

  await recordAuditLog({
    shopId: shop._id,
    actorUserId,
    action: 'CUSTOMER_PORTAL_ACCESS_ENABLED',
    entityType: 'Customer',
    entityId: String(updatedCustomer._id),
    metadata: {
      customerCode: updatedCustomer.customerCode,
      portalAccessStatus: updatedCustomer.portalAccessStatus,
    },
  });

  return {
    access: buildCustomerPortalAccessSummary({
      customer: updatedCustomer,
      shop,
      portalEligibleByModule: eligibility.hasActiveSubscriptionModule,
    }),
    temporaryPassword,
  };
}

export async function resetCustomerPortalPassword(
  shopId: string,
  customerId: string,
  actorUserId: Types.ObjectId | string
): Promise<{
  access: CustomerPortalAccessSummary;
  temporaryPassword: string;
}> {
  assertCustomerPortalFeatureEnabled();

  const [shop, customer] = await Promise.all([
    ShopModel.findById(shopId),
    CustomerModel.findOne({ _id: customerId, shopId }),
  ]);

  if (!shop || !customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer record not found.');
  }

  const currentStatus = normalizePortalAccessStatus(customer.portalAccessStatus);
  if (currentStatus === CUSTOMER_PORTAL_ACCESS_STATUS.NOT_ENABLED) {
    throw new AppError(
      400,
      'PORTAL_NOT_ENABLED',
      'Customer portal access is not enabled yet. Enable access first.'
    );
  }

  if (customer.status === CUSTOMER_STATUS.INACTIVE) {
    throw new AppError(
      400,
      'CUSTOMER_INACTIVE',
      'Cannot reset portal password for an inactive customer. Reactivate the customer first.'
    );
  }

  const eligibility = await evaluateShopCustomerPortalEligibility(shop);
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);

  customer.portalPasswordHash = passwordHash;
  customer.portalMustChangePassword = true;
  customer.portalTokenVersion = (customer.portalTokenVersion ?? 0) + 1;

  if (currentStatus !== CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED) {
    customer.portalAccessStatus =
      CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING;
  }

  await customer.save();

  await revokeAllDeviceTokensForCustomer(
    customer._id,
    NOTIFICATION_DEVICE_REVOCATION_REASONS.PASSWORD_RESET
  ).catch(() => {});

  await recordAuditLog({
    shopId: shop._id,
    actorUserId,
    action: 'CUSTOMER_PORTAL_PASSWORD_RESET',
    entityType: 'Customer',
    entityId: String(customer._id),
    metadata: {
      customerCode: customer.customerCode,
      portalAccessStatus: customer.portalAccessStatus,
    },
  });

  return {
    access: buildCustomerPortalAccessSummary({
      customer,
      shop,
      portalEligibleByModule: eligibility.hasActiveSubscriptionModule,
    }),
    temporaryPassword,
  };
}

export async function suspendCustomerPortalAccess(
  shopId: string,
  customerId: string,
  actorUserId: Types.ObjectId | string,
  reason?: string | null
): Promise<CustomerPortalAccessSummary> {
  const [shop, customer] = await Promise.all([
    ShopModel.findById(shopId),
    CustomerModel.findOne({ _id: customerId, shopId }),
  ]);

  if (!shop || !customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer record not found.');
  }

  const currentStatus = normalizePortalAccessStatus(customer.portalAccessStatus);
  if (currentStatus === CUSTOMER_PORTAL_ACCESS_STATUS.NOT_ENABLED) {
    throw new AppError(
      400,
      'PORTAL_NOT_ENABLED',
      'Customer portal access is not enabled for this customer.'
    );
  }

  if (currentStatus === CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED) {
    throw new AppError(
      409,
      'PORTAL_ALREADY_SUSPENDED',
      'Customer portal access is already suspended.'
    );
  }

  const trimmedReason = reason?.trim() || null;
  customer.portalAccessStatus = CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED;
  customer.portalTokenVersion = (customer.portalTokenVersion ?? 0) + 1;
  customer.portalSuspendedAt = new Date();
  customer.portalSuspendedBy = actorUserId as Types.ObjectId;
  customer.portalSuspendedReason = trimmedReason;
  await customer.save();

  await revokeAllDeviceTokensForCustomer(
    customer._id,
    NOTIFICATION_DEVICE_REVOCATION_REASONS.ACCOUNT_SUSPENDED
  ).catch(() => {});

  await recordAuditLog({
    shopId: shop._id,
    actorUserId,
    action: 'CUSTOMER_PORTAL_ACCESS_SUSPENDED',
    entityType: 'Customer',
    entityId: String(customer._id),
    metadata: {
      customerCode: customer.customerCode,
      reason: trimmedReason,
    },
  });

  const eligibility = await evaluateShopCustomerPortalEligibility(shop);
  return buildCustomerPortalAccessSummary({
    customer,
    shop,
    portalEligibleByModule: eligibility.hasActiveSubscriptionModule,
  });
}

export async function reactivateCustomerPortalAccess(
  shopId: string,
  customerId: string,
  actorUserId: Types.ObjectId | string
): Promise<CustomerPortalAccessSummary> {
  assertCustomerPortalFeatureEnabled();

  const [shop, customer] = await Promise.all([
    ShopModel.findById(shopId),
    CustomerModel.findOne({ _id: customerId, shopId }).select(
      '+portalPasswordHash'
    ),
  ]);

  if (!shop || !customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer record not found.');
  }

  const currentStatus = normalizePortalAccessStatus(customer.portalAccessStatus);
  if (currentStatus !== CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED) {
    throw new AppError(
      400,
      'PORTAL_NOT_SUSPENDED',
      'Only suspended customer portal accounts can be reactivated.'
    );
  }

  if (customer.status === CUSTOMER_STATUS.INACTIVE) {
    throw new AppError(
      400,
      'CUSTOMER_INACTIVE',
      'Cannot reactivate customer login for an inactive customer. Reactivate the customer first.'
    );
  }

  if (!customer.portalPasswordHash) {
    throw new AppError(
      400,
      'PORTAL_CREDENTIALS_MISSING',
      'Credentials are missing. Use Reset Password to issue a new temporary password.'
    );
  }

  const eligibility = await evaluateShopCustomerPortalEligibility(shop);
  if (!eligibility.hasActiveSubscriptionModule) {
    throw new AppError(
      403,
      'MODULE_NOT_ENTITLED',
      'Customer portal reactivation requires an active Delivery or Store Pickup module entitlement for this shop.'
    );
  }

  customer.portalAccessStatus = customer.portalMustChangePassword
    ? CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING
    : CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE;
  customer.portalSuspendedAt = null;
  customer.portalSuspendedBy = null;
  customer.portalSuspendedReason = null;
  customer.portalTokenVersion = (customer.portalTokenVersion ?? 0) + 1;
  await customer.save();

  await recordAuditLog({
    shopId: shop._id,
    actorUserId,
    action: 'CUSTOMER_PORTAL_ACCESS_REACTIVATED',
    entityType: 'Customer',
    entityId: String(customer._id),
    metadata: {
      customerCode: customer.customerCode,
      portalAccessStatus: customer.portalAccessStatus,
    },
  });

  return buildCustomerPortalAccessSummary({
    customer,
    shop,
    portalEligibleByModule: eligibility.hasActiveSubscriptionModule,
  });
}

export async function loginCustomerWithCredentials(
  shopCodeRaw: string,
  mobileRaw: string,
  password: string
) {
  assertCustomerPortalFeatureEnabled();

  const shopCode = normalizeShopCode(shopCodeRaw);
  const mobile = normalizeMobile(mobileRaw);

  if (!shopCode || !mobile) {
    await verifyPassword(password, await getDummyPasswordHash());
    throw buildGenericInvalidCredentialsError();
  }

  const shop = await ShopModel.findOne({ shopCode });
  if (!shop) {
    await verifyPassword(password, await getDummyPasswordHash());
    throw buildGenericInvalidCredentialsError();
  }

  const customer = await CustomerModel.findOne({
    shopId: shop._id,
    mobile,
    portalAccessStatus: {
      $in: [
        CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING,
        CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE,
        CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED,
      ],
    },
  }).select('+portalPasswordHash');

  if (!customer || !customer.portalPasswordHash) {
    await verifyPassword(password, await getDummyPasswordHash());
    throw buildGenericInvalidCredentialsError();
  }

  const passwordValid = await verifyPassword(
    password,
    customer.portalPasswordHash
  );
  if (!passwordValid) {
    throw buildGenericInvalidCredentialsError();
  }

  const portalStatus = normalizePortalAccessStatus(customer.portalAccessStatus);
  if (portalStatus === CUSTOMER_PORTAL_ACCESS_STATUS.SUSPENDED) {
    throw new AppError(
      403,
      'CUSTOMER_ACCESS_SUSPENDED',
      'Your customer portal access is suspended. Please contact your milk shop.'
    );
  }

  if (customer.status === CUSTOMER_STATUS.INACTIVE) {
    throw new AppError(
      403,
      'CUSTOMER_INACTIVE',
      'Your customer account is inactive. Please contact your milk shop.'
    );
  }

  if (shop.status === SHOP_STATUS.INACTIVE) {
    throw new AppError(
      403,
      'SHOP_INACTIVE',
      'This milk shop is currently inactive. Please contact your milk shop.'
    );
  }

  if (shop.status === SHOP_STATUS.SUSPENDED) {
    throw new AppError(
      403,
      'SHOP_SUSPENDED',
      'Access is temporarily restricted for this milk shop.'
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

  customer.portalLastLoginAt = new Date();
  await customer.save();

  const token = signAuthToken({
    sub: String(customer._id),
    role: USER_ROLES.CUSTOMER,
    shopId: String(shop._id),
    tokenVersion: customer.portalTokenVersion ?? 0,
  });

  await recordAuditLog({
    shopId: shop._id,
    actorUserId: customer._id,
    action: 'CUSTOMER_PORTAL_LOGIN',
    entityType: 'Customer',
    entityId: String(customer._id),
    metadata: {
      role: USER_ROLES.CUSTOMER,
      customerCode: customer.customerCode,
    },
  });

  return {
    token,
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
  };
}

export async function changeCustomerPassword(
  customerId: string,
  shopId: string,
  currentPassword: string,
  newPassword: string
) {
  assertCustomerPortalFeatureEnabled();

  const customer = await CustomerModel.findOne({
    _id: customerId,
    shopId,
  }).select('+portalPasswordHash');

  if (!customer || !customer.portalPasswordHash) {
    throw new AppError(
      404,
      'CUSTOMER_NOT_FOUND',
      'Customer account not found.'
    );
  }

  const portalStatus = normalizePortalAccessStatus(customer.portalAccessStatus);
  if (
    portalStatus !== CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE &&
    portalStatus !== CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING
  ) {
    throw new AppError(
      403,
      'CUSTOMER_ACCESS_SUSPENDED',
      'Customer portal access is not active.'
    );
  }

  const currentMatches = await verifyPassword(
    currentPassword,
    customer.portalPasswordHash
  );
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

  customer.portalPasswordHash = await hashPassword(newPassword);
  customer.portalMustChangePassword = false;
  if (portalStatus === CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVATION_PENDING) {
    customer.portalAccessStatus = CUSTOMER_PORTAL_ACCESS_STATUS.ACTIVE;
    customer.portalActivatedAt = new Date();
  }
  customer.portalTokenVersion = (customer.portalTokenVersion ?? 0) + 1;
  await customer.save();

  const newToken = signAuthToken({
    sub: String(customer._id),
    role: USER_ROLES.CUSTOMER,
    shopId: String(customer.shopId),
    tokenVersion: customer.portalTokenVersion,
  });

  await recordAuditLog({
    shopId: customer.shopId,
    actorUserId: customer._id,
    action: 'CUSTOMER_PORTAL_PASSWORD_CHANGED',
    entityType: 'Customer',
    entityId: String(customer._id),
    metadata: {
      role: USER_ROLES.CUSTOMER,
      customerCode: customer.customerCode,
    },
  });

  return {
    user: serializeCustomerAsAuthUser(customer),
    token: newToken,
  };
}

export async function getCustomerPortalProfile(
  customerId: string,
  shopId: string
) {
  assertCustomerPortalFeatureEnabled();

  const [customer, shop] = await Promise.all([
    CustomerModel.findOne({ _id: customerId, shopId }),
    ShopModel.findById(shopId),
  ]);

  if (!customer || !shop) {
    throw new AppError(
      404,
      'CUSTOMER_NOT_FOUND',
      'Customer profile not found.'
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

  return {
    customer: {
      _id: String(customer._id),
      customerCode: customer.customerCode,
      fullName: customer.fullName,
      mobile: customer.mobile,
      whatsappNumber: customer.whatsappNumber ?? null,
      email: customer.email ?? null,
      addressLine1: customer.addressLine1,
      addressLine2: customer.addressLine2 ?? null,
      flatNumber: customer.flatNumber ?? null,
      buildingName: customer.buildingName ?? null,
      locality: customer.locality ?? null,
      landmark: customer.landmark ?? null,
      city: customer.city,
      state: customer.state,
      postalCode: customer.postalCode ?? null,
      preferredShift: customer.preferredShift,
      customerSince: customer.customerSince,
      status: customer.status,
      portalAccessStatus: normalizePortalAccessStatus(
        customer.portalAccessStatus
      ),
      portalActivatedAt: customer.portalActivatedAt
        ? new Date(customer.portalActivatedAt).toISOString()
        : null,
      portalLastLoginAt: customer.portalLastLoginAt
        ? new Date(customer.portalLastLoginAt).toISOString()
        : null,
      preferredLocale: (customer.portalPreferredLocale ?? 'en-IN') as SupportedLocale,
    },
    shop: {
      _id: String(shop._id),
      shopCode: shop.shopCode,
      shopName: shop.shopName,
      mobile: shop.mobile,
      whatsappNumber: shop.whatsappNumber ?? null,
      email: shop.email,
      address: shop.address,
      locality: shop.locality ?? null,
      city: shop.city,
      state: shop.state,
      postalCode: shop.postalCode,
      businessOpeningTime: shop.businessOpeningTime ?? null,
      businessClosingTime: shop.businessClosingTime ?? null,
      status: shop.status,
    },
    subscriptionState: {
      effectiveStatus: eligibility.subscriptionState.effectiveStatus,
      isReadOnly: eligibility.subscriptionState.isReadOnly,
    },
    permissions: {
      canModifyOrders: false,
      canSubmitPayments: false,
      readOnlyHistoricalAccess: eligibility.subscriptionState.isReadOnly,
    },
  };
}
