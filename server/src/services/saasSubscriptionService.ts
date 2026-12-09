import type { Types } from 'mongoose';
import {
  DEFAULT_GRACE_PERIOD_DAYS,
  DEFAULT_TIMEZONE,
  SAAS_PAYMENT_REQUEST_TYPE,
  SAAS_PAYMENT_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_HISTORY_EVENT_TYPES,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
  type SaasPaymentRequestType,
  type ShopStatus,
} from '../constants/domain.ts';
import { PlanModel, type IPlan } from '../models/Plan.ts';
import {
  PlatformSettingsModel,
  type IPlatformSettings,
} from '../models/PlatformSettings.ts';
import { SaaSSubscriptionPaymentModel } from '../models/SaaSSubscriptionPayment.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopSubscriptionHistoryModel } from '../models/ShopSubscriptionHistory.ts';
import {
  ShopSubscriptionModel,
  type IShopSubscription,
} from '../models/ShopSubscription.ts';
import {
  addCalendarMonths,
  addDays,
  fromIstDateParts,
  getIstDateParts,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { recordAuditLog } from './auditService.ts';
import type { ShopEntitlementSummary } from './entitlementService.ts';
import { runCapacityTransaction } from './shopCounterService.ts';
import {
  deriveEffectiveSubscriptionState,
  type DerivedSubscriptionState,
} from './subscriptionService.ts';
import {
  buildFixedUpiPaymentUri,
  generateFixedUpiQrDataUrl,
  validateUpiId,
} from './upiQrService.ts';
import { invalidatePlatformAnalyticsCache } from './platformAnalyticsService.ts';

export interface PlatformUpiDetails {
  enabled: boolean;
  isConfigured: boolean;
  upiId: string | null;
  payeeName: string;
  instructions: string;
  upiPaymentUri: string | null;
  qrDataUrl: string | null;
}

export function normalizeUtrReference(raw: string): {
  display: string;
  normalized: string;
} {
  const display = raw.trim().replace(/\s+/g, ' ').toUpperCase();
  const normalized = display.replace(/[^A-Z0-9]/g, '');
  if (normalized.length < 8 || normalized.length > 40) {
    throw new AppError(
      400,
      'INVALID_UTR_REFERENCE',
      'UTR / transaction reference must contain 8 to 40 letters or digits.'
    );
  }
  return { display, normalized };
}

export async function buildPlatformUpiPaymentInfo(
  settings: Partial<IPlatformSettings> | null | undefined
): Promise<PlatformUpiDetails> {
  const enabled = settings?.platformUpiEnabled === true;
  const payeeName =
    typeof settings?.platformUpiPayeeName === 'string' &&
    settings.platformUpiPayeeName.trim()
      ? settings.platformUpiPayeeName.trim()
      : settings?.applicationName?.trim() || 'DailyDoodh';
  const instructions =
    typeof settings?.platformPaymentInstructions === 'string'
      ? settings.platformPaymentInstructions.trim()
      : '';

  const upiCheck = validateUpiId(settings?.platformUpiId ?? null);
  const upiId = upiCheck.valid ? upiCheck.normalized : null;
  const upiPaymentUri =
    enabled && upiId
      ? buildFixedUpiPaymentUri({ upiId, payeeName })
      : null;

  let qrDataUrl: string | null = null;
  if (upiPaymentUri) {
    qrDataUrl = await generateFixedUpiQrDataUrl(upiPaymentUri, 260);
  }

  return {
    enabled,
    isConfigured: Boolean(enabled && upiId && upiPaymentUri),
    upiId,
    payeeName,
    instructions,
    upiPaymentUri,
    qrDataUrl,
  };
}

export function computePlanOptionForShop(input: {
  subscription: Pick<
    IShopSubscription,
    | 'planId'
    | 'monthlyPriceSnapshotPaise'
    | 'customerLimitSnapshot'
    | 'employeeLimitSnapshot'
    | 'currentPeriodStart'
  > | null;
  targetPlan: Pick<
    IPlan,
    | '_id'
    | 'planCode'
    | 'name'
    | 'monthlyPricePaise'
    | 'maxCustomers'
    | 'maxEmployees'
  >;
}): {
  effectiveMonthlyPricePaise: number;
  requestType: SaasPaymentRequestType;
  isCurrentPlan: boolean;
} {
  const { subscription, targetPlan } = input;
  const isCurrentPlan =
    Boolean(subscription) &&
    String(subscription!.planId) === String(targetPlan._id);

  // Preserve existing negotiated/grandfathered price on same-plan renewals;
  // plan changes adopt the target plan's configured pricing.
  const effectiveMonthlyPricePaise = isCurrentPlan
    ? subscription!.monthlyPriceSnapshotPaise
    : targetPlan.monthlyPricePaise;

  const hasPaidPeriodBefore = Boolean(subscription?.currentPeriodStart);

  let requestType: SaasPaymentRequestType;
  if (isCurrentPlan || !subscription) {
    requestType = hasPaidPeriodBefore
      ? SAAS_PAYMENT_REQUEST_TYPE.RENEWAL
      : SAAS_PAYMENT_REQUEST_TYPE.NEW_PAID;
  } else if (
    targetPlan.monthlyPricePaise > subscription.monthlyPriceSnapshotPaise ||
    targetPlan.maxCustomers > subscription.customerLimitSnapshot
  ) {
    requestType = SAAS_PAYMENT_REQUEST_TYPE.UPGRADE;
  } else if (
    targetPlan.monthlyPricePaise < subscription.monthlyPriceSnapshotPaise ||
    targetPlan.maxCustomers < subscription.customerLimitSnapshot
  ) {
    requestType = SAAS_PAYMENT_REQUEST_TYPE.DOWNGRADE;
  } else {
    requestType = hasPaidPeriodBefore
      ? SAAS_PAYMENT_REQUEST_TYPE.RENEWAL
      : SAAS_PAYMENT_REQUEST_TYPE.NEW_PAID;
  }

  return {
    effectiveMonthlyPricePaise,
    requestType,
    isCurrentPlan,
  };
}

export async function getShopSubscriptionBundle(input: {
  shopId: Types.ObjectId | string;
  subscriptionState: DerivedSubscriptionState | undefined;
  usage: ShopEntitlementSummary;
}) {
  const [
    subscription,
    activePlans,
    settings,
    paymentHistory,
    subscriptionHistory,
  ] = await Promise.all([
    ShopSubscriptionModel.findOne({ shopId: input.shopId })
      .populate('planId')
      .lean(),
    PlanModel.find({ isActive: true }).sort({ sortOrder: 1, createdAt: 1 }).lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
    SaaSSubscriptionPaymentModel.find({ shopId: input.shopId })
      .sort({ submittedAt: -1, createdAt: -1 })
      .limit(30)
      .lean(),
    ShopSubscriptionHistoryModel.find({ shopId: input.shopId })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean(),
  ]);

  const currentPlanDoc =
    subscription &&
    typeof subscription.planId === 'object' &&
    subscription.planId !== null &&
    'planCode' in subscription.planId
      ? (subscription.planId as unknown as (typeof activePlans)[number])
      : null;

  const planList = [...activePlans];
  if (
    currentPlanDoc &&
    !planList.some((p) => String(p._id) === String(currentPlanDoc._id))
  ) {
    planList.unshift(currentPlanDoc);
  }

  const normalizedSubscription = subscription
    ? {
        ...subscription,
        planId: currentPlanDoc ? currentPlanDoc._id : subscription.planId,
      }
    : null;

  const availablePlans = planList.map((plan) => {
    const computed = computePlanOptionForShop({
      subscription: normalizedSubscription,
      targetPlan: plan,
    });
    return {
      ...plan,
      effectiveMonthlyPricePaise: computed.effectiveMonthlyPricePaise,
      requestType: computed.requestType,
      isCurrentPlan: computed.isCurrentPlan,
      wouldExceedCustomers:
        input.usage.activeOrPausedCustomers > plan.maxCustomers,
      wouldExceedEmployees: input.usage.activeEmployees > plan.maxEmployees,
    };
  });

  const platformUpi = await buildPlatformUpiPaymentInfo(settings);

  return {
    subscription,
    subscriptionState: input.subscriptionState,
    usage: input.usage,
    availablePlans,
    platformUpi,
    paymentHistory,
    subscriptionHistory,
    supportContact: {
      email: settings?.supportEmail ?? '',
      mobile: settings?.supportMobile ?? '',
    },
  };
}

export async function submitShopSubscriptionPayment(input: {
  shopId: Types.ObjectId | string;
  shopStatus: ShopStatus;
  actorUserId: Types.ObjectId | string;
  effectiveStatus: string | undefined;
  planId?: string;
  billingMonths: number;
  utrReference: string;
  paidDate?: string;
  notes?: string;
  idempotencyKey?: string;
}) {
  if (
    input.shopStatus === SHOP_STATUS.SUSPENDED ||
    input.shopStatus === SHOP_STATUS.INACTIVE ||
    input.effectiveStatus === SUBSCRIPTION_STATUS.SUSPENDED
  ) {
    throw new AppError(
      403,
      'SUBSCRIPTION_PAYMENT_NOT_ALLOWED',
      'Suspended or inactive shops cannot submit self-serve renewal payments. Please contact DailyDoodh support.'
    );
  }

  const { display: utrDisplay, normalized: utrNormalized } =
    normalizeUtrReference(input.utrReference);

  const settings = await PlatformSettingsModel.findOne({
    singletonKey: 'GLOBAL',
  }).lean();
  const upiCheck = validateUpiId(settings?.platformUpiId ?? null);
  if (
    settings?.platformUpiEnabled !== true ||
    !upiCheck.valid ||
    !upiCheck.normalized
  ) {
    throw new AppError(
      400,
      'PLATFORM_UPI_UNAVAILABLE',
      'Platform UPI payment collection is not configured right now. Please contact DailyDoodh support.'
    );
  }

  if (input.idempotencyKey) {
    const existingByIdempotency = await SaaSSubscriptionPaymentModel.findOne({
      shopId: input.shopId,
      idempotencyKey: input.idempotencyKey,
    }).lean();
    if (existingByIdempotency) {
      return { payment: existingByIdempotency, idempotentReplay: true };
    }
  }

  const existingByUtr = await SaaSSubscriptionPaymentModel.findOne({
    utrNormalized,
  }).lean();
  if (existingByUtr) {
    throw new AppError(
      409,
      'DUPLICATE_UTR_REFERENCE',
      'This UTR / transaction reference has already been submitted. Please verify your payment reference.'
    );
  }

  const result = await runCapacityTransaction(async (session) => {
    const subscription = await ShopSubscriptionModel.findOne({
      shopId: input.shopId,
    })
      .session(session ?? null)
      .lean();
    if (!subscription) {
      throw new AppError(
        404,
        'SUBSCRIPTION_NOT_FOUND',
        'Shop subscription record not found.'
      );
    }

    const targetPlanId = input.planId ?? String(subscription.planId);
    const targetPlan = await PlanModel.findById(targetPlanId)
      .session(session ?? null)
      .lean();
    if (!targetPlan) {
      throw new AppError(404, 'PLAN_NOT_FOUND', 'Selected plan not found.');
    }

    const isSamePlan = String(targetPlan._id) === String(subscription.planId);
    if (!isSamePlan && !targetPlan.isActive) {
      throw new AppError(
        400,
        'PLAN_INACTIVE',
        'The selected plan is currently unavailable for switching.'
      );
    }

    const duplicateUtrInTx = await SaaSSubscriptionPaymentModel.findOne({
      utrNormalized,
    })
      .session(session ?? null)
      .lean();
    if (duplicateUtrInTx) {
      throw new AppError(
        409,
        'DUPLICATE_UTR_REFERENCE',
        'This UTR / transaction reference has already been submitted.'
      );
    }

    const pricing = computePlanOptionForShop({
      subscription,
      targetPlan,
    });
    const amountPaise = pricing.effectiveMonthlyPricePaise * input.billingMonths;
    const now = new Date();

    let createdPayment;
    try {
      const created = await SaaSSubscriptionPaymentModel.create(
        [
          {
            shopId: input.shopId,
            subscriptionId: subscription._id,
            planId: targetPlan._id,
            planCodeSnapshot: targetPlan.planCode,
            planNameSnapshot: targetPlan.name,
            billingMonths: input.billingMonths,
            monthlyPriceSnapshotPaise: pricing.effectiveMonthlyPricePaise,
            amountPaise,
            customerLimitSnapshot: targetPlan.maxCustomers,
            employeeLimitSnapshot: targetPlan.maxEmployees,
            requestType: pricing.requestType,
            paymentMethod: 'UPI',
            utrReference: utrDisplay,
            utrNormalized,
            paidDate: input.paidDate?.trim() ? input.paidDate.trim() : null,
            notes: input.notes?.trim() ? input.notes.trim() : null,
            status: SAAS_PAYMENT_STATUS.PENDING_VERIFICATION,
            submittedByUserId: input.actorUserId,
            submittedAt: now,
            platformUpiIdSnapshot: upiCheck.normalized,
            idempotencyKey: input.idempotencyKey ?? null,
          },
        ],
        session ? { session } : undefined
      );
      createdPayment = created[0];
    } catch (err) {
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: number }).code === 11000
      ) {
        throw new AppError(
          409,
          'DUPLICATE_UTR_REFERENCE',
          'This UTR / transaction reference has already been submitted.'
        );
      }
      throw err;
    }

    await ShopSubscriptionHistoryModel.create(
      [
        {
          shopId: input.shopId,
          subscriptionId: subscription._id,
          eventType: SUBSCRIPTION_HISTORY_EVENT_TYPES.PAYMENT_SUBMITTED,
          actorUserId: input.actorUserId,
          actorRole: USER_ROLES.SHOP_OWNER,
          previousStatus: subscription.status,
          newStatus: subscription.status,
          previousPlanId: subscription.planId,
          newPlanId: targetPlan._id,
          planCodeSnapshot: targetPlan.planCode,
          planNameSnapshot: targetPlan.name,
          monthlyPriceSnapshotPaise: pricing.effectiveMonthlyPricePaise,
          customerLimitSnapshot: targetPlan.maxCustomers,
          employeeLimitSnapshot: targetPlan.maxEmployees,
          periodStart: subscription.currentPeriodStart,
          periodEnd: subscription.currentPeriodEnd,
          gracePeriodEndsAt: subscription.gracePeriodEndsAt,
          paymentId: createdPayment._id,
          amountPaise,
          reason: `UPI payment submitted (${utrDisplay}, ${input.billingMonths} month(s)) awaiting Super Admin verification`,
        },
      ],
      session ? { session } : undefined
    );

    await recordAuditLog({
      shopId: input.shopId,
      actorUserId: input.actorUserId,
      action: 'SAAS_SUBSCRIPTION_PAYMENT_SUBMITTED',
      entityType: 'SaaSSubscriptionPayment',
      entityId: String(createdPayment._id),
      metadata: {
        planCode: targetPlan.planCode,
        billingMonths: input.billingMonths,
        amountPaise,
        requestType: pricing.requestType,
      },
      session,
    });

    return {
      payment:
        typeof createdPayment.toJSON === 'function'
          ? createdPayment.toJSON()
          : createdPayment,
      idempotentReplay: false,
    };
  });

  if (!result.idempotentReplay) {
    invalidatePlatformAnalyticsCache();
  }
  return result;
}

export async function verifySaasSubscriptionPayment(input: {
  paymentId: string;
  actorUserId: Types.ObjectId | string;
  action: 'APPROVE' | 'REJECT';
  verificationNotes?: string;
  rejectionReason?: string;
}) {
  const result = await runCapacityTransaction(async (session) => {
    const payment = await SaaSSubscriptionPaymentModel.findById(input.paymentId)
      .session(session ?? null)
      .lean();
    if (!payment) {
      throw new AppError(
        404,
        'SAAS_PAYMENT_NOT_FOUND',
        'Subscription payment submission not found.'
      );
    }

    if (payment.status !== SAAS_PAYMENT_STATUS.PENDING_VERIFICATION) {
      throw new AppError(
        409,
        'PAYMENT_ALREADY_PROCESSED',
        'This subscription payment has already been verified or rejected.'
      );
    }

    const shop = await ShopModel.findById(payment.shopId)
      .session(session ?? null)
      .lean();
    const subscription = await ShopSubscriptionModel.findById(
      payment.subscriptionId
    ).session(session ?? null);
    const settings = await PlatformSettingsModel.findOne({
      singletonKey: 'GLOBAL',
    })
      .session(session ?? null)
      .lean();

    if (!shop || !subscription) {
      throw new AppError(
        404,
        'SUBSCRIPTION_NOT_FOUND',
        'Shop or subscription record not found.'
      );
    }

    const now = new Date();
    const graceDays = settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS;
    const tz = shop.timezone || DEFAULT_TIMEZONE;

    if (input.action === 'REJECT') {
      const reason = input.rejectionReason?.trim();
      if (!reason) {
        throw new AppError(
          400,
          'REJECTION_REASON_REQUIRED',
          'Provide a clear rejection reason.'
        );
      }

      const updatedPayment = await SaaSSubscriptionPaymentModel.findOneAndUpdate(
        {
          _id: payment._id,
          status: SAAS_PAYMENT_STATUS.PENDING_VERIFICATION,
        },
        {
          $set: {
            status: SAAS_PAYMENT_STATUS.REJECTED,
            verifiedByUserId: input.actorUserId,
            verifiedAt: now,
            verificationNotes: input.verificationNotes?.trim() || null,
            rejectionReason: reason,
          },
        },
        { new: true, session: session ?? undefined }
      ).lean();

      if (!updatedPayment) {
        throw new AppError(
          409,
          'PAYMENT_ALREADY_PROCESSED',
          'This subscription payment has already been verified or rejected.'
        );
      }

      await ShopSubscriptionHistoryModel.create(
        [
          {
            shopId: shop._id,
            subscriptionId: subscription._id,
            eventType: SUBSCRIPTION_HISTORY_EVENT_TYPES.PAYMENT_REJECTED,
            actorUserId: input.actorUserId,
            actorRole: USER_ROLES.SUPER_ADMIN,
            previousStatus: subscription.status,
            newStatus: subscription.status,
            previousPlanId: subscription.planId,
            newPlanId: payment.planId,
            planCodeSnapshot: payment.planCodeSnapshot,
            planNameSnapshot: payment.planNameSnapshot,
            monthlyPriceSnapshotPaise: payment.monthlyPriceSnapshotPaise,
            customerLimitSnapshot: payment.customerLimitSnapshot,
            employeeLimitSnapshot: payment.employeeLimitSnapshot,
            periodStart: subscription.currentPeriodStart,
            periodEnd: subscription.currentPeriodEnd,
            gracePeriodEndsAt: subscription.gracePeriodEndsAt,
            paymentId: payment._id,
            amountPaise: payment.amountPaise,
            reason: `Payment ${payment.utrReference} rejected: ${reason}`,
          },
        ],
        session ? { session } : undefined
      );

      await recordAuditLog({
        shopId: shop._id,
        actorUserId: input.actorUserId,
        action: 'SAAS_SUBSCRIPTION_PAYMENT_REJECTED',
        entityType: 'SaaSSubscriptionPayment',
        entityId: String(payment._id),
        metadata: {
          utrReference: payment.utrReference,
          amountPaise: payment.amountPaise,
          rejectionReason: reason,
        },
        session,
      });

      return {
        payment: updatedPayment,
        subscription: subscription.toJSON(),
        subscriptionState: deriveEffectiveSubscriptionState(
          subscription,
          shop.status,
          now,
          graceDays
        ),
      };
    }

    const isUnexpiredActive =
      subscription.status === SUBSCRIPTION_STATUS.ACTIVE &&
      subscription.currentPeriodEnd !== null &&
      subscription.currentPeriodEnd.getTime() > now.getTime();

    const appliedPeriodStart = isUnexpiredActive
      ? subscription.currentPeriodEnd!
      : now;
    const periodStart = isUnexpiredActive
      ? subscription.currentPeriodStart ?? now
      : now;
    const periodEnd = addCalendarMonths(
      appliedPeriodStart,
      payment.billingMonths,
      tz
    );
    const gracePeriodEndsAt = addDays(periodEnd, graceDays);

    const updatedPayment = await SaaSSubscriptionPaymentModel.findOneAndUpdate(
      {
        _id: payment._id,
        status: SAAS_PAYMENT_STATUS.PENDING_VERIFICATION,
      },
      {
        $set: {
          status: SAAS_PAYMENT_STATUS.VERIFIED,
          verifiedByUserId: input.actorUserId,
          verifiedAt: now,
          verificationNotes: input.verificationNotes?.trim() || null,
          rejectionReason: null,
          appliedPeriodStart,
          appliedPeriodEnd: periodEnd,
        },
      },
      { new: true, session: session ?? undefined }
    ).lean();

    if (!updatedPayment) {
      throw new AppError(
        409,
        'PAYMENT_ALREADY_PROCESSED',
        'This subscription payment has already been verified or rejected.'
      );
    }

    const previousStatus = subscription.status;
    const previousPlanId = subscription.planId;

    subscription.planId = payment.planId;
    subscription.status = SUBSCRIPTION_STATUS.ACTIVE;
    subscription.currentPeriodStart = periodStart;
    subscription.currentPeriodEnd = periodEnd;
    subscription.gracePeriodEndsAt = gracePeriodEndsAt;
    subscription.nextRenewalAt = periodEnd;
    subscription.customerLimitSnapshot = payment.customerLimitSnapshot;
    subscription.employeeLimitSnapshot = payment.employeeLimitSnapshot;
    subscription.monthlyPriceSnapshotPaise = payment.monthlyPriceSnapshotPaise;
    await subscription.save(session ? { session } : undefined);

    const historyReason =
      payment.requestType === SAAS_PAYMENT_REQUEST_TYPE.UPGRADE
        ? `UPI payment ${payment.utrReference} verified; upgraded to ${payment.planNameSnapshot} for ${payment.billingMonths} month(s)`
        : payment.requestType === SAAS_PAYMENT_REQUEST_TYPE.DOWNGRADE
        ? `UPI payment ${payment.utrReference} verified; switched to ${payment.planNameSnapshot} for ${payment.billingMonths} month(s)`
        : `UPI payment ${payment.utrReference} verified; activated ${payment.planNameSnapshot} for ${payment.billingMonths} month(s)`;

    await ShopSubscriptionHistoryModel.create(
      [
        {
          shopId: shop._id,
          subscriptionId: subscription._id,
          eventType:
            SUBSCRIPTION_HISTORY_EVENT_TYPES.PAYMENT_VERIFIED_ACTIVATED,
          actorUserId: input.actorUserId,
          actorRole: USER_ROLES.SUPER_ADMIN,
          previousStatus,
          newStatus: SUBSCRIPTION_STATUS.ACTIVE,
          previousPlanId,
          newPlanId: payment.planId,
          planCodeSnapshot: payment.planCodeSnapshot,
          planNameSnapshot: payment.planNameSnapshot,
          monthlyPriceSnapshotPaise: payment.monthlyPriceSnapshotPaise,
          customerLimitSnapshot: payment.customerLimitSnapshot,
          employeeLimitSnapshot: payment.employeeLimitSnapshot,
          periodStart: appliedPeriodStart,
          periodEnd,
          gracePeriodEndsAt,
          paymentId: payment._id,
          amountPaise: payment.amountPaise,
          reason: historyReason,
        },
      ],
      session ? { session } : undefined
    );

    await recordAuditLog({
      shopId: shop._id,
      actorUserId: input.actorUserId,
      action: 'SAAS_SUBSCRIPTION_PAYMENT_APPROVED',
      entityType: 'SaaSSubscriptionPayment',
      entityId: String(payment._id),
      metadata: {
        utrReference: payment.utrReference,
        planCode: payment.planCodeSnapshot,
        billingMonths: payment.billingMonths,
        amountPaise: payment.amountPaise,
        appliedPeriodStart: appliedPeriodStart.toISOString(),
        appliedPeriodEnd: periodEnd.toISOString(),
      },
      session,
    });

    return {
      payment: updatedPayment,
      subscription: subscription.toJSON(),
      subscriptionState: deriveEffectiveSubscriptionState(
        subscription,
        shop.status,
        now,
        graceDays
      ),
    };
  });

  invalidatePlatformAnalyticsCache();
  return result;
}

export async function getAdminSubscriptionRevenueSummary(
  preloadedSubscriptions?: Array<{
    status: string;
    currentPeriodEnd: Date | null;
    monthlyPriceSnapshotPaise: number;
    shopId?: unknown;
  }>
) {
  const now = new Date();
  const istParts = getIstDateParts(now);
  const istMonthStart = fromIstDateParts({
    year: istParts.year,
    month: istParts.month,
    day: 1,
    hour: 0,
    minute: 0,
    second: 0,
    millisecond: 0,
  });

  const [verifiedPayments, pendingPayments, subscriptions] = await Promise.all([
    SaaSSubscriptionPaymentModel.find({
      status: SAAS_PAYMENT_STATUS.VERIFIED,
    })
      .select('amountPaise verifiedAt')
      .lean(),
    SaaSSubscriptionPaymentModel.find({
      status: SAAS_PAYMENT_STATUS.PENDING_VERIFICATION,
    })
      .select('amountPaise')
      .lean(),
    preloadedSubscriptions
      ? Promise.resolve(preloadedSubscriptions)
      : ShopSubscriptionModel.find()
          .select('status currentPeriodEnd monthlyPriceSnapshotPaise shopId')
          .lean(),
  ]);

  let verifiedRevenueTotalPaise = 0;
  let verifiedRevenueThisMonthPaise = 0;
  for (const p of verifiedPayments) {
    verifiedRevenueTotalPaise += p.amountPaise;
    if (
      p.verifiedAt &&
      new Date(p.verifiedAt).getTime() >= istMonthStart.getTime()
    ) {
      verifiedRevenueThisMonthPaise += p.amountPaise;
    }
  }

  let pendingVerificationAmountPaise = 0;
  for (const p of pendingPayments) {
    pendingVerificationAmountPaise += p.amountPaise;
  }

  let projectedActiveMonthlyRevenuePaise = 0;
  for (const sub of subscriptions) {
    if (
      sub.status === SUBSCRIPTION_STATUS.ACTIVE &&
      sub.currentPeriodEnd &&
      new Date(sub.currentPeriodEnd).getTime() > now.getTime()
    ) {
      projectedActiveMonthlyRevenuePaise += sub.monthlyPriceSnapshotPaise ?? 0;
    }
  }

  return {
    verifiedRevenueTotalPaise,
    verifiedRevenueThisMonthPaise,
    verifiedPaymentCount: verifiedPayments.length,
    pendingVerificationCount: pendingPayments.length,
    pendingVerificationAmountPaise,
    projectedActiveMonthlyRevenuePaise,
  };
}
