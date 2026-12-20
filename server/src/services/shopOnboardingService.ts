import crypto from 'node:crypto';
import type { ClientSession } from 'mongoose';
import {
  BILLING_CYCLES,
  DEFAULT_CURRENCY,
  DEFAULT_GRACE_PERIOD_DAYS,
  DEFAULT_TIMEZONE,
  DEFAULT_TRIAL_MONTHS,
  SHOP_STATUS,
  SUBSCRIPTION_HISTORY_EVENT_TYPES,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
  USER_STATUS,
  type PlatformModule,
} from '../constants/domain.ts';
import { PlanModel } from '../models/Plan.ts';
import { PlatformSettingsModel } from '../models/PlatformSettings.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopSubscriptionHistoryModel } from '../models/ShopSubscriptionHistory.ts';
import { ShopSubscriptionModel } from '../models/ShopSubscription.ts';
import { UserModel } from '../models/User.ts';
import { AppError } from '../utils/errors.ts';
import { hashPassword, validatePasswordStrength } from '../utils/password.ts';
import { normalizeMobile } from '../utils/sanitize.ts';
import { recordAuditLog } from './auditService.ts';
import { ensureDefaultExpenseCategories } from './expenseService.ts';
import { ensureDefaultPlansAndSettings } from './initService.ts';
import {
  buildInitialShopModuleEntitlements,
  resolveShopModuleEntitlements,
  type ShopModuleGrantInput,
} from './moduleEntitlementService.ts';
import { runCapacityTransaction } from './shopCounterService.ts';
import {
  buildShopSubscriptionPricingSnapshot,
  calculateModuleSubscriptionQuote,
} from './subscriptionPricingService.ts';
import { calculateTrialSchedule } from './subscriptionService.ts';
import { invalidatePlatformAnalyticsCache } from './platformAnalyticsService.ts';
import { validateUpiId } from './upiQrService.ts';

export interface OnboardShopInput {
  shopName: string;
  ownerName: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  upiId?: string;
  planId?: string;
  modules?: PlatformModule[];
  moduleEntitlements?: ShopModuleGrantInput[];
  initialPassword: string;
  actorUserId: string;
}

async function generateUniqueShopCode(session?: ClientSession): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const candidate = `DD-${suffix}`;
    const exists = await ShopModel.findOne({ shopCode: candidate })
      .session(session ?? null)
      .lean();
    if (!exists) {
      return candidate;
    }
  }
  throw new AppError(
    500,
    'SHOP_CODE_GENERATION_FAILED',
    'Unable to generate a unique shop code. Please try again.'
  );
}

export async function onboardNewShop(input: OnboardShopInput) {
  const normalizedMobile = normalizeMobile(input.mobile);
  const normalizedEmail = input.email.trim().toLowerCase();

  const passwordCheck = validatePasswordStrength(input.initialPassword);
  if (!passwordCheck.valid) {
    throw new AppError(
      400,
      'WEAK_INITIAL_PASSWORD',
      passwordCheck.reason ?? 'Initial password does not meet security policy.'
    );
  }

  let normalizedUpiId: string | null = null;
  if (input.upiId && input.upiId.trim()) {
    const upiCheck = validateUpiId(input.upiId);
    if (!upiCheck.valid || !upiCheck.normalized) {
      throw new AppError(
        400,
        'INVALID_UPI_ID',
        upiCheck.reason ?? 'Enter a valid UPI ID.'
      );
    }
    normalizedUpiId = upiCheck.normalized;
  }

  await ensureDefaultPlansAndSettings();

  const [selectedPlan, settings, existingOwner, existingShop] = await Promise.all([
    input.planId
      ? PlanModel.findById(input.planId).lean()
      : PlanModel.findOne({ planCode: 'BASIC' }).lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
    UserModel.findOne({
      $or: [{ mobile: normalizedMobile }, { email: normalizedEmail }],
    }).lean(),
    ShopModel.findOne({
      $or: [{ mobile: normalizedMobile }, { email: normalizedEmail }],
    }).lean(),
  ]);

  if (!selectedPlan) {
    throw new AppError(
      input.planId ? 404 : 500,
      input.planId ? 'PLAN_NOT_FOUND' : 'BASIC_PLAN_MISSING',
      input.planId
        ? 'Selected subscription plan was not found.'
        : 'Basic subscription plan is not configured.'
    );
  }

  if (input.planId && !selectedPlan.isActive) {
    throw new AppError(
      400,
      'PLAN_INACTIVE',
      'Selected subscription plan is currently inactive. Please select an active plan.'
    );
  }

  if (existingOwner) {
    throw new AppError(
      409,
      'DUPLICATE_SHOP_OWNER',
      'A user account with this mobile number or email address already exists.'
    );
  }

  if (existingShop) {
    throw new AppError(
      409,
      'DUPLICATE_SHOP_CONTACT',
      'A milk shop with this mobile number or email address already exists.'
    );
  }

  const trialMonths = settings?.trialDurationMonths ?? DEFAULT_TRIAL_MONTHS;
  const graceDays = settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS;
  const defaultTimezone = settings?.defaultTimezone ?? DEFAULT_TIMEZONE;
  const defaultCurrency = settings?.defaultCurrency ?? DEFAULT_CURRENCY;

  const passwordHash = await hashPassword(input.initialPassword);
  const activatedAt = new Date();
  const initialModuleEntitlements = buildInitialShopModuleEntitlements({
    modules: input.modules,
    moduleEntitlements: input.moduleEntitlements,
    plan: selectedPlan,
    actorUserId: input.actorUserId,
    now: activatedAt,
  });
  const initialSelectedModules = initialModuleEntitlements
    .filter((entry) => entry.status === 'ACTIVE')
    .map((entry) => entry.module);
  const onboardingQuote = calculateModuleSubscriptionQuote({
    plan: selectedPlan,
    selectedModules: initialSelectedModules,
    billingMonths: 1,
    complimentaryOverrides: initialModuleEntitlements,
    timezone: defaultTimezone,
    asOfDate: activatedAt,
    enforcePlanAvailability: false,
  });
  const initialPricingSnapshot = buildShopSubscriptionPricingSnapshot(
    onboardingQuote,
    activatedAt
  );
  const schedule = calculateTrialSchedule(
    activatedAt,
    trialMonths,
    graceDays,
    defaultTimezone
  );

  const onboarded = await runCapacityTransaction(async (session) => {
    const shopCode = await generateUniqueShopCode(session);

    const [shop] = await ShopModel.create(
      [
        {
          shopCode,
          shopName: input.shopName.trim(),
          ownerName: input.ownerName.trim(),
          mobile: normalizedMobile,
          email: normalizedEmail,
          address: input.address.trim(),
          city: input.city.trim(),
          state: input.state.trim(),
          postalCode: input.postalCode.trim(),
          upiId: normalizedUpiId,
          currency: defaultCurrency,
          timezone: defaultTimezone,
          billingCycle: BILLING_CYCLES.CALENDAR_MONTH,
          onboarding: {
            currentStep: 1,
            profileConfirmedAt: null,
            subscriptionReviewedAt: null,
            skippedSteps: [],
            dismissedAt: null,
            completedAt: null,
            lastSavedAt: activatedAt,
          },
          status: SHOP_STATUS.ACTIVE,
          activatedAt,
        },
      ],
      session ? { session } : undefined
    );

    const [owner] = await UserModel.create(
      [
        {
          name: input.ownerName.trim(),
          email: normalizedEmail,
          mobile: normalizedMobile,
          passwordHash,
          role: USER_ROLES.SHOP_OWNER,
          shopId: shop._id,
          status: USER_STATUS.ACTIVE,
          mustChangePassword: true,
        },
      ],
      session ? { session } : undefined
    );

    const [subscription] = await ShopSubscriptionModel.create(
      [
        {
          shopId: shop._id,
          planId: selectedPlan._id,
          status: SUBSCRIPTION_STATUS.TRIAL,
          trialStartedAt: schedule.trialStartedAt,
          trialEndsAt: schedule.trialEndsAt,
          currentPeriodStart: null,
          currentPeriodEnd: null,
          gracePeriodEndsAt: schedule.gracePeriodEndsAt,
          nextRenewalAt: schedule.nextRenewalAt,
          customerLimitSnapshot: selectedPlan.maxCustomers,
          employeeLimitSnapshot: selectedPlan.maxEmployees,
          monthlyPriceSnapshotPaise: onboardingQuote.netMonthlyPaise,
          moduleEntitlements: initialModuleEntitlements,
          pricingSnapshot: initialPricingSnapshot,
        },
      ],
      session ? { session } : undefined
    );

    const resolvedEntitlements = resolveShopModuleEntitlements({
      shop,
      subscription,
      now: activatedAt,
    });

    await ShopSubscriptionHistoryModel.create(
      [
        {
          shopId: shop._id,
          subscriptionId: subscription._id,
          eventType: SUBSCRIPTION_HISTORY_EVENT_TYPES.TRIAL_STARTED,
          actorUserId: input.actorUserId,
          actorRole: USER_ROLES.SUPER_ADMIN,
          previousStatus: null,
          newStatus: SUBSCRIPTION_STATUS.TRIAL,
          previousPlanId: null,
          newPlanId: selectedPlan._id,
          planCodeSnapshot: selectedPlan.planCode,
          planNameSnapshot: selectedPlan.name,
          monthlyPriceSnapshotPaise: onboardingQuote.netMonthlyPaise,
          customerLimitSnapshot: selectedPlan.maxCustomers,
          employeeLimitSnapshot: selectedPlan.maxEmployees,
          periodStart: schedule.trialStartedAt,
          periodEnd: schedule.trialEndsAt,
          gracePeriodEndsAt: schedule.gracePeriodEndsAt,
          affectedModules: resolvedEntitlements.activeModules,
          moduleChangesSummary: {
            initialActiveModules: resolvedEntitlements.activeModules,
            upcomingModules: resolvedEntitlements.upcomingModules,
          },
          pricingSnapshotSummary: {
            pricingVersion: onboardingQuote.pricingVersion,
            grossMonthlyPaise: onboardingQuote.grossMonthlyPaise,
            discountPaise: onboardingQuote.discountPaise,
            discountType: onboardingQuote.discountType,
            discountValue: onboardingQuote.discountValue,
            netMonthlyPaise: onboardingQuote.netMonthlyPaise,
            complimentaryModules: onboardingQuote.complimentaryModules,
          },
          reason: `Initial ${trialMonths}-month free trial started on ${selectedPlan.name} plan (${resolvedEntitlements.activeModules.join(', ')})`,
        },
      ],
      session ? { session } : undefined
    );

    await ensureDefaultExpenseCategories(shop._id, owner._id, session);

    await recordAuditLog({
      shopId: shop._id,
      actorUserId: input.actorUserId,
      action: 'SHOP_CREATED',
      entityType: 'Shop',
      entityId: String(shop._id),
      metadata: {
        shopCode: shop.shopCode,
        shopName: shop.shopName,
        ownerUserId: String(owner._id),
        planId: String(selectedPlan._id),
        planCode: selectedPlan.planCode,
        planName: selectedPlan.name,
        activeModules: resolvedEntitlements.activeModules,
        upcomingModules: resolvedEntitlements.upcomingModules,
        trialEndsAt: schedule.trialEndsAt.toISOString(),
      },
      session,
    });

    return {
      shop: shop.toJSON(),
      owner: owner.toJSON(),
      subscription: subscription.toJSON(),
      moduleEntitlements: resolvedEntitlements,
    };
  });

  invalidatePlatformAnalyticsCache();
  return onboarded;
}
