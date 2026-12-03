import crypto from 'node:crypto';
import type mongoose from 'mongoose';
import type { ClientSession } from 'mongoose';
import { runCapacityTransaction } from './shopCounterService.ts';
import {
  BILLING_CYCLES,
  DEFAULT_CURRENCY,
  DEFAULT_GRACE_PERIOD_DAYS,
  DEFAULT_TIMEZONE,
  DEFAULT_TRIAL_MONTHS,
  SHOP_STATUS,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../constants/domain.ts';
import { PlanModel } from '../models/Plan.ts';
import { PlatformSettingsModel } from '../models/PlatformSettings.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopSubscriptionModel } from '../models/ShopSubscription.ts';
import { UserModel } from '../models/User.ts';
import { AppError } from '../utils/errors.ts';
import { hashPassword, validatePasswordStrength } from '../utils/password.ts';
import { normalizeMobile } from '../utils/sanitize.ts';
import { recordAuditLog } from './auditService.ts';
import { ensureDefaultExpenseCategories } from './expenseService.ts';
import { ensureDefaultPlansAndSettings } from './initService.ts';
import { calculateTrialSchedule } from './subscriptionService.ts';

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

  await ensureDefaultPlansAndSettings();

  const [basicPlan, settings, existingOwner] = await Promise.all([
    PlanModel.findOne({ planCode: 'BASIC' }).lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
    UserModel.findOne({
      $or: [{ mobile: normalizedMobile }, { email: normalizedEmail }],
    }).lean(),
  ]);

  if (!basicPlan) {
    throw new AppError(
      500,
      'BASIC_PLAN_MISSING',
      'Basic subscription plan is not configured.'
    );
  }

  if (existingOwner) {
    throw new AppError(
      409,
      'DUPLICATE_SHOP_OWNER',
      'A user account with this mobile number or email address already exists.'
    );
  }

  const trialMonths = settings?.trialDurationMonths ?? DEFAULT_TRIAL_MONTHS;
  const graceDays = settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS;
  const defaultTimezone = settings?.defaultTimezone ?? DEFAULT_TIMEZONE;
  const defaultCurrency = settings?.defaultCurrency ?? DEFAULT_CURRENCY;

  const passwordHash = await hashPassword(input.initialPassword);
  const activatedAt = new Date();
  const schedule = calculateTrialSchedule(
    activatedAt,
    trialMonths,
    graceDays,
    defaultTimezone
  );

  return runCapacityTransaction(async (session) => {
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
          upiId: input.upiId?.trim() || null,
          currency: defaultCurrency,
          timezone: defaultTimezone,
          billingCycle: BILLING_CYCLES.CALENDAR_MONTH,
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
          planId: basicPlan._id,
          status: SUBSCRIPTION_STATUS.TRIAL,
          trialStartedAt: schedule.trialStartedAt,
          trialEndsAt: schedule.trialEndsAt,
          currentPeriodStart: null,
          currentPeriodEnd: null,
          gracePeriodEndsAt: schedule.gracePeriodEndsAt,
          nextRenewalAt: schedule.nextRenewalAt,
          customerLimitSnapshot: basicPlan.maxCustomers,
          employeeLimitSnapshot: basicPlan.maxEmployees,
          monthlyPriceSnapshotPaise: basicPlan.monthlyPricePaise,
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
        planCode: basicPlan.planCode,
        trialEndsAt: schedule.trialEndsAt.toISOString(),
      },
      session,
    });

    return {
      shop: shop.toJSON(),
      owner: owner.toJSON(),
      subscription: subscription.toJSON(),
    };
  });
}
