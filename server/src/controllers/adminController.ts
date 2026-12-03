import type { Request, Response } from 'express';
import {
  DEFAULT_GRACE_PERIOD_DAYS,
  DEFAULT_TIMEZONE,
  DEFAULT_TRIAL_MONTHS,
  SHOP_STATUS,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
} from '../constants/domain.ts';
import { AuditLogModel } from '../models/AuditLog.ts';
import { PlanModel } from '../models/Plan.ts';
import { PlatformSettingsModel } from '../models/PlatformSettings.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopSubscriptionModel } from '../models/ShopSubscription.ts';
import { UserModel } from '../models/User.ts';
import { recordAuditLog } from '../services/auditService.ts';
import { ensureDefaultPlansAndSettings } from '../services/initService.ts';
import { inspectShopCounterIntegrity } from '../services/shopCounterService.ts';
import { onboardNewShop } from '../services/shopOnboardingService.ts';
import {
  calculateTrialSchedule,
  deriveEffectiveSubscriptionState,
} from '../services/subscriptionService.ts';
import { addCalendarMonths, addDays } from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { hashPassword, validatePasswordStrength } from '../utils/password.ts';
import { sendSuccess } from '../utils/response.ts';
import { escapeRegex, normalizeMobile } from '../utils/sanitize.ts';

export async function getAdminDashboard(
  _req: Request,
  res: Response
): Promise<void> {
  await ensureDefaultPlansAndSettings();

  const [shops, subscriptions, plans, settings] = await Promise.all([
    ShopModel.find().sort({ createdAt: -1 }).lean(),
    ShopSubscriptionModel.find().lean(),
    PlanModel.find().sort({ sortOrder: 1, createdAt: 1 }).lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
  ]);

  const graceDays = settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS;
  const subByShop = new Map(
    subscriptions.map((sub) => [String(sub.shopId), sub])
  );
  const planById = new Map(plans.map((p) => [String(p._id), p]));
  const planSubscriberCounts = new Map<string, number>();

  let activeShops = 0;
  let inactiveShops = 0;
  let suspendedShops = 0;
  let trialShops = 0;
  let paidShops = 0;
  let gracePeriodShops = 0;
  let expiredShops = 0;

  const upcomingRenewals: Array<Record<string, unknown>> = [];
  const now = new Date();

  for (const shop of shops) {
    if (shop.status === SHOP_STATUS.ACTIVE) activeShops += 1;
    else if (shop.status === SHOP_STATUS.INACTIVE) inactiveShops += 1;
    else if (shop.status === SHOP_STATUS.SUSPENDED) suspendedShops += 1;

    const sub = subByShop.get(String(shop._id)) ?? null;
    if (sub) {
      const key = String(sub.planId);
      planSubscriberCounts.set(key, (planSubscriberCounts.get(key) ?? 0) + 1);
    }

    const derived = deriveEffectiveSubscriptionState(
      sub,
      shop.status,
      now,
      graceDays
    );

    if (derived.effectiveStatus === SUBSCRIPTION_STATUS.TRIAL) {
      trialShops += 1;
    } else if (derived.effectiveStatus === SUBSCRIPTION_STATUS.ACTIVE) {
      paidShops += 1;
    } else if (derived.effectiveStatus === SUBSCRIPTION_STATUS.GRACE_PERIOD) {
      gracePeriodShops += 1;
    } else if (derived.effectiveStatus === SUBSCRIPTION_STATUS.EXPIRED) {
      expiredShops += 1;
    }

    if (
      shop.status === SHOP_STATUS.ACTIVE &&
      derived.activeEndDate &&
      (derived.effectiveStatus === SUBSCRIPTION_STATUS.TRIAL ||
        derived.effectiveStatus === SUBSCRIPTION_STATUS.ACTIVE ||
        derived.effectiveStatus === SUBSCRIPTION_STATUS.GRACE_PERIOD) &&
      derived.daysRemaining <= 14
    ) {
      const plan = sub ? planById.get(String(sub.planId)) : null;
      upcomingRenewals.push({
        shopId: String(shop._id),
        shopCode: shop.shopCode,
        shopName: shop.shopName,
        ownerName: shop.ownerName,
        planName: plan?.name ?? 'Basic',
        effectiveStatus: derived.effectiveStatus,
        activeEndDate: derived.activeEndDate,
        daysRemaining: derived.daysRemaining,
      });
    }
  }

  upcomingRenewals.sort(
    (a, b) => Number(a.daysRemaining) - Number(b.daysRemaining)
  );

  sendSuccess(res, {
    stats: {
      totalShops: shops.length,
      activeShops,
      inactiveShops,
      suspendedShops,
      trialShops,
      paidShops,
      gracePeriodShops,
      expiredShops,
    },
    upcomingRenewals: upcomingRenewals.slice(0, 10),
    plans: plans.map((plan) => ({
      ...plan,
      subscriberCount: planSubscriberCounts.get(String(plan._id)) ?? 0,
    })),
  });
}

export async function listShops(req: Request, res: Response): Promise<void> {
  const validatedQuery = (
    req as Request & {
      validatedQuery?: {
        search?: string;
        status?: string;
        page: number;
        limit: number;
      };
    }
  ).validatedQuery ?? { page: 1, limit: 20 };

  const filter: Record<string, unknown> = {};
  if (validatedQuery.status && validatedQuery.status !== 'ALL') {
    filter.status = validatedQuery.status;
  }

  if (validatedQuery.search) {
    const safeRegex = new RegExp(escapeRegex(validatedQuery.search), 'i');
    filter.$or = [
      { shopName: safeRegex },
      { shopCode: safeRegex },
      { ownerName: safeRegex },
      { mobile: safeRegex },
      { city: safeRegex },
    ];
  }

  const skip = (validatedQuery.page - 1) * validatedQuery.limit;
  const [total, shops, settings] = await Promise.all([
    ShopModel.countDocuments(filter),
    ShopModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(validatedQuery.limit)
      .lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
  ]);

  const shopIds = shops.map((s) => s._id);
  const subscriptions =
    shopIds.length > 0
      ? await ShopSubscriptionModel.find({
          shopId: { $in: shopIds },
        })
          .populate('planId')
          .lean()
      : [];

  const subByShopId = new Map(
    subscriptions.map((sub) => [String(sub.shopId), sub])
  );
  const graceDays = settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS;
  const now = new Date();

  const items = shops.map((shop) => {
    const sub = subByShopId.get(String(shop._id)) ?? null;
    const derived = deriveEffectiveSubscriptionState(
      sub,
      shop.status,
      now,
      graceDays
    );
    return {
      ...shop,
      subscription: sub,
      subscriptionState: derived,
    };
  });

  sendSuccess(
    res,
    { shops: items },
    200,
    {
      page: validatedQuery.page,
      limit: validatedQuery.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / validatedQuery.limit)),
    }
  );
}

export async function createShop(req: Request, res: Response): Promise<void> {
  const result = await onboardNewShop({
    ...(req.body as {
      shopName: string;
      ownerName: string;
      mobile: string;
      email: string;
      address: string;
      city: string;
      state: string;
      postalCode: string;
      upiId?: string;
      initialPassword: string;
    }),
    actorUserId: String(req.auth!.user._id),
  });

  sendSuccess(res, result, 201);
}

export async function getShopDetail(
  req: Request,
  res: Response
): Promise<void> {
  const { id } = req.params;
  const [shop, owner, subscription, settings, auditLogs] = await Promise.all([
    ShopModel.findById(id).lean(),
    UserModel.findOne({ shopId: id, role: USER_ROLES.SHOP_OWNER })
      .select('-passwordHash')
      .lean(),
    ShopSubscriptionModel.findOne({ shopId: id }).populate('planId').lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
    AuditLogModel.find({ shopId: id }).sort({ createdAt: -1 }).limit(15).lean(),
  ]);

  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Milk shop not found.');
  }

  const employeeCount = await UserModel.countDocuments({
    shopId: id,
    role: USER_ROLES.DELIVERY_EMPLOYEE,
  });

  const subscriptionState = deriveEffectiveSubscriptionState(
    subscription,
    shop.status,
    new Date(),
    settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS
  );

  sendSuccess(res, {
    shop,
    owner,
    subscription,
    subscriptionState,
    employeeCount,
    auditLogs,
  });
}

export async function updateShop(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const updates = req.body as Record<string, unknown>;

  const shop = await ShopModel.findById(id);
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Milk shop not found.');
  }

  if (typeof updates.mobile === 'string') {
    updates.mobile = normalizeMobile(updates.mobile);
  }
  if (typeof updates.email === 'string') {
    updates.email = updates.email.trim().toLowerCase();
  }
  if (updates.upiId === '') {
    updates.upiId = null;
  }

  Object.assign(shop, updates);
  await shop.save();

  await recordAuditLog({
    shopId: shop._id,
    actorUserId: req.auth!.user._id,
    action: 'SHOP_UPDATED',
    entityType: 'Shop',
    entityId: String(shop._id),
    metadata: { updatedFields: Object.keys(updates) },
  });

  sendSuccess(res, { shop: shop.toJSON() });
}

export async function updateShopStatus(
  req: Request,
  res: Response
): Promise<void> {
  const { id } = req.params;
  const { status, reason } = req.body as {
    status: (typeof SHOP_STATUS)[keyof typeof SHOP_STATUS];
    reason?: string;
  };

  const shop = await ShopModel.findById(id);
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Milk shop not found.');
  }

  const previousStatus = shop.status;
  shop.status = status;

  if (status === SHOP_STATUS.ACTIVE && !shop.activatedAt) {
    const now = new Date();
    shop.activatedAt = now;

    const [settings, subscription] = await Promise.all([
      PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
      ShopSubscriptionModel.findOne({ shopId: shop._id }),
    ]);

    if (subscription && !subscription.trialStartedAt) {
      const schedule = calculateTrialSchedule(
        now,
        settings?.trialDurationMonths ?? DEFAULT_TRIAL_MONTHS,
        settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS,
        shop.timezone || DEFAULT_TIMEZONE
      );
      subscription.trialStartedAt = schedule.trialStartedAt;
      subscription.trialEndsAt = schedule.trialEndsAt;
      subscription.gracePeriodEndsAt = schedule.gracePeriodEndsAt;
      subscription.nextRenewalAt = schedule.nextRenewalAt;
      await subscription.save();
    }
  }

  await shop.save();

  await recordAuditLog({
    shopId: shop._id,
    actorUserId: req.auth!.user._id,
    action: 'SHOP_STATUS_UPDATED',
    entityType: 'Shop',
    entityId: String(shop._id),
    metadata: {
      previousStatus,
      newStatus: status,
      ...(reason ? { reason } : {}),
    },
  });

  sendSuccess(res, { shop: shop.toJSON() });
}

export async function resetShopOwnerAccess(
  req: Request,
  res: Response
): Promise<void> {
  const { id } = req.params;
  const { temporaryPassword } = req.body as { temporaryPassword: string };

  const strength = validatePasswordStrength(temporaryPassword);
  if (!strength.valid) {
    throw new AppError(
      400,
      'WEAK_PASSWORD',
      strength.reason ?? 'Temporary password does not meet security policy.'
    );
  }

  const owner = await UserModel.findOne({
    shopId: id,
    role: USER_ROLES.SHOP_OWNER,
  });

  if (!owner) {
    throw new AppError(
      404,
      'SHOP_OWNER_NOT_FOUND',
      'Shop owner account not found for this shop.'
    );
  }

  owner.passwordHash = await hashPassword(temporaryPassword);
  owner.mustChangePassword = true;
  owner.tokenVersion = (owner.tokenVersion ?? 0) + 1;
  await owner.save();

  await recordAuditLog({
    shopId: owner.shopId,
    actorUserId: req.auth!.user._id,
    action: 'SHOP_OWNER_ACCESS_RESET',
    entityType: 'User',
    entityId: String(owner._id),
    metadata: { ownerMobile: owner.mobile },
  });

  sendSuccess(res, {
    reset: true,
    ownerId: String(owner._id),
    mustChangePassword: true,
  });
}

export async function listPlans(_req: Request, res: Response): Promise<void> {
  await ensureDefaultPlansAndSettings();
  const plans = await PlanModel.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
  sendSuccess(res, { plans });
}

export async function createPlan(req: Request, res: Response): Promise<void> {
  const payload = req.body as {
    planCode: string;
    name: string;
    monthlyPricePaise: number;
    maxCustomers: number;
    maxEmployees: number;
    features: string[];
    isActive: boolean;
    sortOrder: number;
  };

  const normalizedCode = payload.planCode.trim().toUpperCase();
  const existing = await PlanModel.findOne({ planCode: normalizedCode }).lean();
  if (existing) {
    throw new AppError(
      409,
      'DUPLICATE_PLAN_CODE',
      `A plan with code ${normalizedCode} already exists.`
    );
  }

  const plan = await PlanModel.create({
    ...payload,
    planCode: normalizedCode,
  });

  await recordAuditLog({
    shopId: null,
    actorUserId: req.auth!.user._id,
    action: 'PLAN_CREATED',
    entityType: 'Plan',
    entityId: String(plan._id),
    metadata: {
      planCode: plan.planCode,
      monthlyPricePaise: plan.monthlyPricePaise,
      maxCustomers: plan.maxCustomers,
      maxEmployees: plan.maxEmployees,
    },
  });

  sendSuccess(res, { plan: plan.toJSON() }, 201);
}

export async function updatePlan(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const updates = req.body as Record<string, unknown>;

  const plan = await PlanModel.findById(id);
  if (!plan) {
    throw new AppError(404, 'PLAN_NOT_FOUND', 'Subscription plan not found.');
  }

  Object.assign(plan, updates);
  await plan.save();

  // Existing ShopSubscription snapshots are intentionally NOT overwritten.
  await recordAuditLog({
    shopId: null,
    actorUserId: req.auth!.user._id,
    action: 'PLAN_UPDATED',
    entityType: 'Plan',
    entityId: String(plan._id),
    metadata: {
      planCode: plan.planCode,
      updatedFields: Object.keys(updates),
    },
  });

  sendSuccess(res, { plan: plan.toJSON() });
}

export async function listSubscriptions(
  _req: Request,
  res: Response
): Promise<void> {
  const [subscriptions, settings] = await Promise.all([
    ShopSubscriptionModel.find()
      .populate('shopId')
      .populate('planId')
      .sort({ updatedAt: -1 })
      .lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
  ]);

  const graceDays = settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS;
  const now = new Date();

  const items = subscriptions.map((sub) => {
    const shop = sub.shopId as unknown as {
      _id: unknown;
      shopCode: string;
      shopName: string;
      ownerName: string;
      status: (typeof SHOP_STATUS)[keyof typeof SHOP_STATUS];
      timezone?: string;
    } | null;

    const derived = deriveEffectiveSubscriptionState(
      sub,
      shop?.status ?? SHOP_STATUS.INACTIVE,
      now,
      graceDays
    );

    return {
      ...sub,
      subscriptionState: derived,
    };
  });

  sendSuccess(res, { subscriptions: items });
}

export async function updateShopSubscription(
  req: Request,
  res: Response
): Promise<void> {
  const { shopId } = req.params;
  const body = req.body as {
    planId?: string;
    status?: (typeof SUBSCRIPTION_STATUS)[keyof typeof SUBSCRIPTION_STATUS];
    extendTrialMonths?: number;
    activateMonths?: number;
  };

  const [shop, subscription, settings] = await Promise.all([
    ShopModel.findById(shopId),
    ShopSubscriptionModel.findOne({ shopId }),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
  ]);

  if (!shop || !subscription) {
    throw new AppError(
      404,
      'SUBSCRIPTION_NOT_FOUND',
      'Shop or subscription record not found.'
    );
  }

  const graceDays = settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS;
  const tz = shop.timezone || DEFAULT_TIMEZONE;

  if (body.planId) {
    const plan = await PlanModel.findById(body.planId);
    if (!plan) {
      throw new AppError(404, 'PLAN_NOT_FOUND', 'Selected plan not found.');
    }
    subscription.planId = plan._id;
    subscription.customerLimitSnapshot = plan.maxCustomers;
    subscription.employeeLimitSnapshot = plan.maxEmployees;
    subscription.monthlyPriceSnapshotPaise = plan.monthlyPricePaise;
  }

  if (body.extendTrialMonths) {
    const anchor =
      subscription.trialEndsAt &&
      subscription.trialEndsAt.getTime() > Date.now()
        ? subscription.trialEndsAt
        : new Date();
    const newTrialEnd = addCalendarMonths(anchor, body.extendTrialMonths, tz);
    subscription.status = SUBSCRIPTION_STATUS.TRIAL;
    subscription.trialEndsAt = newTrialEnd;
    subscription.gracePeriodEndsAt = addDays(newTrialEnd, graceDays);
    subscription.nextRenewalAt = newTrialEnd;
  }

  if (body.activateMonths) {
    const start = new Date();
    const periodEnd = addCalendarMonths(start, body.activateMonths, tz);
    subscription.status = SUBSCRIPTION_STATUS.ACTIVE;
    subscription.currentPeriodStart = start;
    subscription.currentPeriodEnd = periodEnd;
    subscription.gracePeriodEndsAt = addDays(periodEnd, graceDays);
    subscription.nextRenewalAt = periodEnd;
  }

  if (body.status) {
    subscription.status = body.status;
  }

  await subscription.save();

  await recordAuditLog({
    shopId: shop._id,
    actorUserId: req.auth!.user._id,
    action: 'SUBSCRIPTION_UPDATED_BY_ADMIN',
    entityType: 'ShopSubscription',
    entityId: String(subscription._id),
    metadata: {
      status: subscription.status,
      planId: String(subscription.planId),
    },
  });

  const populated = await ShopSubscriptionModel.findById(subscription._id)
    .populate('planId')
    .lean();

  sendSuccess(res, {
    subscription: populated,
    subscriptionState: deriveEffectiveSubscriptionState(
      subscription,
      shop.status,
      new Date(),
      graceDays
    ),
  });
}

export async function getPlatformSettings(
  _req: Request,
  res: Response
): Promise<void> {
  await ensureDefaultPlansAndSettings();
  const settings = await PlatformSettingsModel.findOne({
    singletonKey: 'GLOBAL',
  });
  sendSuccess(res, { settings: settings?.toJSON() ?? null });
}

export async function updatePlatformSettings(
  req: Request,
  res: Response
): Promise<void> {
  await ensureDefaultPlansAndSettings();
  const updates = req.body as Record<string, unknown>;

  const settings = await PlatformSettingsModel.findOne({
    singletonKey: 'GLOBAL',
  });
  if (!settings) {
    throw new AppError(
      500,
      'SETTINGS_MISSING',
      'Platform settings record could not be initialized.'
    );
  }

  Object.assign(settings, updates);
  await settings.save();

  await recordAuditLog({
    shopId: null,
    actorUserId: req.auth!.user._id,
    action: 'PLATFORM_SETTINGS_UPDATED',
    entityType: 'PlatformSettings',
    entityId: String(settings._id),
    metadata: { updatedFields: Object.keys(updates) },
  });

  sendSuccess(res, { settings: settings.toJSON() });
}

export async function getCounterIntegrityReport(
  _req: Request,
  res: Response
): Promise<void> {
  const report = await inspectShopCounterIntegrity();
  sendSuccess(res, report);
}
