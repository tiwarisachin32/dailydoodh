import type { Types } from 'mongoose';
import {
  ALL_PLATFORM_MODULES,
  DEFAULT_GRACE_PERIOD_DAYS,
  DEFAULT_TIMEZONE,
  MODULE_ENTITLEMENT_SOURCES,
  MODULE_ENTITLEMENT_STATUS,
  SAAS_PAYMENT_REQUEST_TYPE,
  SAAS_PAYMENT_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_HISTORY_EVENT_TYPES,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
  type PlatformModule,
  type SaasPaymentRequestType,
  type ShopStatus,
} from '../constants/domain.ts';
import { PlanModel, type IPlan } from '../models/Plan.ts';
import {
  PlatformSettingsModel,
  type IPlatformSettings,
} from '../models/PlatformSettings.ts';
import {
  SaaSSubscriptionPaymentModel,
  type ISaasPaymentPricingQuoteSnapshot,
} from '../models/SaaSSubscriptionPayment.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopSubscriptionHistoryModel } from '../models/ShopSubscriptionHistory.ts';
import {
  ShopSubscriptionModel,
  type IShopModuleEntitlement,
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
import {
  BUSINESS_NOTIFICATION_EVENTS,
  emitCommittedBusinessEvent,
} from './notificationEventService.ts';
import {
  resolvePlanModules,
  resolveShopModuleEntitlements,
} from './moduleEntitlementService.ts';
import { runCapacityTransaction } from './shopCounterService.ts';
import {
  buildShopSubscriptionPricingSnapshot,
  calculateModuleSubscriptionQuote,
  canonicalizeModules,
  resolvePlanPricingSchedule,
  verifyQuotationTokenOrThrow,
  type ComplimentaryModulePreviewInput,
} from './subscriptionPricingService.ts';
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
    shop,
    subscription,
    activePlans,
    settings,
    paymentHistory,
    subscriptionHistory,
  ] = await Promise.all([
    ShopModel.findById(input.shopId)
      .select('timezone storePickupSettings posSettings')
      .lean(),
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

  const moduleEntitlements = resolveShopModuleEntitlements({
    shop,
    subscription: normalizedSubscription,
    subscriptionState: input.subscriptionState,
  });

  const shopTimezone = shop?.timezone || DEFAULT_TIMEZONE;
  const activeModulesForShop =
    moduleEntitlements.activeModules.length > 0
      ? moduleEntitlements.activeModules
      : (['DELIVERY'] as PlatformModule[]);

  const currentPricingBreakdown = currentPlanDoc
    ? calculateModuleSubscriptionQuote({
        plan: currentPlanDoc,
        selectedModules: activeModulesForShop,
        billingMonths: 1,
        existingSubscription: normalizedSubscription,
        shopId: input.shopId,
        timezone: shopTimezone,
        enforcePlanAvailability: false,
      })
    : null;

  const availablePlans = planList.map((plan) => {
    const planModules = resolvePlanModules(plan);
    const pricingSchedule = resolvePlanPricingSchedule(plan);

    // Pick valid selection on this target plan for card estimate
    const compatibleActiveModules = activeModulesForShop.filter(
      (mod) =>
        planModules.availableModules.includes(mod) ||
        moduleEntitlements.modules[mod]?.isComplimentary
    );
    const targetSelection =
      compatibleActiveModules.length > 0
        ? compatibleActiveModules
        : planModules.includedModules;

    const previewQuote = calculateModuleSubscriptionQuote({
      plan,
      selectedModules: targetSelection,
      billingMonths: 1,
      existingSubscription: normalizedSubscription,
      shopId: input.shopId,
      timezone: shopTimezone,
      enforcePlanAvailability: false,
    });

    return {
      ...plan,
      includedModules: planModules.includedModules,
      availableModules: planModules.availableModules,
      pricingSchedule: {
        pricingVersion: pricingSchedule.pricingVersion,
        effectiveFrom: pricingSchedule.effectiveFrom
          ? pricingSchedule.effectiveFrom.toISOString()
          : null,
        monthlyPricePaise: pricingSchedule.monthlyPricePaise,
        modulePricing: pricingSchedule.modulePricing,
        bundleDiscounts: pricingSchedule.bundleDiscounts,
        upcomingRevision: pricingSchedule.upcomingRevision,
      },
      effectiveMonthlyPricePaise: previewQuote.netMonthlyPaise,
      isLegacyRatePreserved: previewQuote.isLegacyRatePreserved,
      requestType: previewQuote.requestType,
      isCurrentPlan:
        Boolean(normalizedSubscription) &&
        String(normalizedSubscription!.planId) === String(plan._id),
      wouldExceedCustomers:
        input.usage.activeOrPausedCustomers > plan.maxCustomers,
      wouldExceedEmployees: input.usage.activeEmployees > plan.maxEmployees,
    };
  });

  const platformUpi = await buildPlatformUpiPaymentInfo(settings);

  return {
    subscription,
    subscriptionState: input.subscriptionState,
    moduleEntitlements,
    currentPricingBreakdown,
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

export async function quoteShopSubscription(input: {
  shopId: Types.ObjectId | string;
  planId?: string;
  selectedModules?: PlatformModule[];
  billingMonths?: number;
}) {
  const [shop, subscription] = await Promise.all([
    ShopModel.findById(input.shopId)
      .select('timezone storePickupSettings posSettings')
      .lean(),
    ShopSubscriptionModel.findOne({ shopId: input.shopId }).lean(),
  ]);

  if (!subscription) {
    throw new AppError(
      404,
      'SUBSCRIPTION_NOT_FOUND',
      'Shop subscription record not found.'
    );
  }

  const targetPlanId = input.planId ?? String(subscription.planId);
  const targetPlan = await PlanModel.findById(targetPlanId).lean();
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

  const quote = calculateModuleSubscriptionQuote({
    plan: targetPlan,
    selectedModules: input.selectedModules,
    billingMonths: input.billingMonths ?? 1,
    existingSubscription: subscription,
    shopId: input.shopId,
    timezone: shop?.timezone || DEFAULT_TIMEZONE,
    enforcePlanAvailability: true,
  });

  return { quote };
}

export async function quoteAdminSubscription(input: {
  planId: string;
  shopId?: string;
  selectedModules?: PlatformModule[];
  billingMonths?: number;
  complimentaryModules?: ComplimentaryModulePreviewInput[];
  asOfDate?: string;
}) {
  const [plan, shop, subscription] = await Promise.all([
    PlanModel.findById(input.planId).lean(),
    input.shopId
      ? ShopModel.findById(input.shopId).select('timezone').lean()
      : Promise.resolve(null),
    input.shopId
      ? ShopSubscriptionModel.findOne({ shopId: input.shopId }).lean()
      : Promise.resolve(null),
  ]);

  if (!plan) {
    throw new AppError(404, 'PLAN_NOT_FOUND', 'Selected plan not found.');
  }

  if (input.shopId && !subscription) {
    throw new AppError(
      404,
      'SUBSCRIPTION_NOT_FOUND',
      'Shop subscription record not found.'
    );
  }

  const parsedAsOf = input.asOfDate ? new Date(input.asOfDate) : new Date();
  const asOfDate = Number.isNaN(parsedAsOf.getTime()) ? new Date() : parsedAsOf;

  const quote = calculateModuleSubscriptionQuote({
    plan,
    selectedModules: input.selectedModules,
    billingMonths: input.billingMonths ?? 1,
    existingSubscription: subscription,
    complimentaryOverrides: input.complimentaryModules,
    shopId: input.shopId ?? null,
    timezone: shop?.timezone || DEFAULT_TIMEZONE,
    asOfDate,
    enforcePlanAvailability: false,
  });

  return { quote };
}

export async function submitShopSubscriptionPayment(input: {
  shopId: Types.ObjectId | string;
  shopStatus: ShopStatus;
  actorUserId: Types.ObjectId | string;
  effectiveStatus: string | undefined;
  planId?: string;
  selectedModules?: PlatformModule[];
  billingMonths: number;
  utrReference: string;
  paidDate?: string;
  notes?: string;
  idempotencyKey?: string;
  quotationToken?: string;
  expectedPricingVersion?: number;
  expectedTotalPaise?: number;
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

  let submittedShopName = 'Shop';
  const result = await runCapacityTransaction(async (session) => {
    const [shop, subscription] = await Promise.all([
      ShopModel.findById(input.shopId)
        .select('timezone shopName')
        .session(session ?? null)
        .lean(),
      ShopSubscriptionModel.findOne({
        shopId: input.shopId,
      })
        .session(session ?? null)
        .lean(),
    ]);
    if (!subscription) {
      throw new AppError(
        404,
        'SUBSCRIPTION_NOT_FOUND',
        'Shop subscription record not found.'
      );
    }
    if (shop?.shopName) {
      submittedShopName = shop.shopName;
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

    const now = new Date();
    const freshQuote = calculateModuleSubscriptionQuote({
      plan: targetPlan,
      selectedModules: input.selectedModules,
      billingMonths: input.billingMonths,
      existingSubscription: subscription,
      shopId: input.shopId,
      timezone: shop?.timezone || DEFAULT_TIMEZONE,
      asOfDate: now,
      enforcePlanAvailability: true,
    });

    if (!freshQuote.isSelfServePurchasable) {
      throw new AppError(
        400,
        'MODULE_PRICING_NOT_CONFIGURED',
        `Pricing for selected module(s) (${freshQuote.unconfiguredModules.join(', ')}) has not been configured on this plan yet. Please contact DailyDoodh support.`
      );
    }

    if (input.quotationToken) {
      verifyQuotationTokenOrThrow({
        quotationToken: input.quotationToken,
        shopId: String(input.shopId),
        freshQuote,
        now,
      });
    }

    if (
      input.expectedPricingVersion !== undefined &&
      input.expectedPricingVersion !== freshQuote.pricingVersion
    ) {
      throw new AppError(
        409,
        'STALE_SUBSCRIPTION_QUOTATION',
        'Subscription pricing version changed after your quotation was loaded. Please refresh the quotation and try again.'
      );
    }

    if (
      input.expectedTotalPaise !== undefined &&
      input.expectedTotalPaise !== freshQuote.totalPayablePaise
    ) {
      throw new AppError(
        409,
        'STALE_SUBSCRIPTION_QUOTATION',
        'Subscription payable total changed after your quotation was loaded. Please review the refreshed total and resubmit.'
      );
    }

    const amountPaise = freshQuote.totalPayablePaise;
    const pricingQuoteSnapshot: ISaasPaymentPricingQuoteSnapshot = {
      quotationSignature: freshQuote.quotationSignature,
      pricingVersion: freshQuote.pricingVersion,
      quotedAt: new Date(freshQuote.quotedAt),
      quoteExpiresAt: new Date(freshQuote.quoteExpiresAt),
      effectiveDate: new Date(freshQuote.effectiveDate),
      nextRenewalDate: new Date(freshQuote.nextRenewalDate),
      isLegacyRatePreserved: freshQuote.isLegacyRatePreserved,
      complimentaryModules: freshQuote.complimentaryModules,
      moduleCharges: freshQuote.moduleCharges.map((m) => ({
        module: m.module,
        basePricePaise: m.basePricePaise,
        chargedPaise: m.chargedPaise,
        isComplimentary: m.isComplimentary,
        reason: m.reason,
      })),
      grossMonthlyPaise: freshQuote.grossMonthlyPaise,
      discountType: freshQuote.discountType,
      discountValue: freshQuote.discountValue,
      discountPaise: freshQuote.discountPaise,
      discountLabel: freshQuote.discountLabel,
      netMonthlyPaise: freshQuote.netMonthlyPaise,
      billingMonths: freshQuote.billingMonths,
      totalPayablePaise: freshQuote.totalPayablePaise,
    };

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
            monthlyPriceSnapshotPaise: freshQuote.netMonthlyPaise,
            amountPaise,
            customerLimitSnapshot: targetPlan.maxCustomers,
            employeeLimitSnapshot: targetPlan.maxEmployees,
            selectedModules: freshQuote.selectedModules,
            pricingQuoteSnapshot,
            requestType: freshQuote.requestType,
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
        if (input.idempotencyKey) {
          const racedByIdempotency = await SaaSSubscriptionPaymentModel.findOne({
            shopId: input.shopId,
            idempotencyKey: input.idempotencyKey,
          })
            .session(session ?? null)
            .lean();
          if (racedByIdempotency) {
            return {
              payment: racedByIdempotency,
              quote: freshQuote,
              idempotentReplay: true,
            };
          }
        }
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
          monthlyPriceSnapshotPaise: freshQuote.netMonthlyPaise,
          customerLimitSnapshot: targetPlan.maxCustomers,
          employeeLimitSnapshot: targetPlan.maxEmployees,
          periodStart: subscription.currentPeriodStart,
          periodEnd: subscription.currentPeriodEnd,
          gracePeriodEndsAt: subscription.gracePeriodEndsAt,
          paymentId: createdPayment._id,
          amountPaise,
          affectedModules: freshQuote.selectedModules,
          pricingSnapshotSummary: {
            pricingVersion: freshQuote.pricingVersion,
            grossMonthlyPaise: freshQuote.grossMonthlyPaise,
            discountPaise: freshQuote.discountPaise,
            discountType: freshQuote.discountType,
            discountValue: freshQuote.discountValue,
            netMonthlyPaise: freshQuote.netMonthlyPaise,
            totalPayablePaise: freshQuote.totalPayablePaise,
            isLegacyRatePreserved: freshQuote.isLegacyRatePreserved,
            complimentaryModules: freshQuote.complimentaryModules,
          },
          reason: `UPI payment submitted (${utrDisplay}, ${input.billingMonths} month(s), modules: ${freshQuote.selectedModules.join(', ')}) awaiting Super Admin verification`,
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
        selectedModules: freshQuote.selectedModules,
        billingMonths: input.billingMonths,
        amountPaise,
        discountPaise: freshQuote.discountPaise,
        pricingVersion: freshQuote.pricingVersion,
        requestType: freshQuote.requestType,
      },
      session,
    });

    return {
      payment:
        typeof createdPayment.toJSON === 'function'
          ? createdPayment.toJSON()
          : createdPayment,
      quote: freshQuote,
      idempotentReplay: false,
    };
  });

  if (!result.idempotentReplay) {
    invalidatePlatformAnalyticsCache();
    const submittedPayment = result.payment as {
      _id?: unknown;
      amountPaise?: number;
    };
    if (submittedPayment?._id) {
      void emitCommittedBusinessEvent({
        eventId: `saas_pay_sub:${String(submittedPayment._id)}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.SAAS_PAYMENT_SUBMITTED,
        shopId: null,
        payload: {
          paymentId: String(submittedPayment._id),
          shopId: String(input.shopId),
          shopName: submittedShopName,
          amountPaise: submittedPayment.amountPaise ?? 0,
        },
      });
    }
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

    let appliedSelectedModules: PlatformModule[] | undefined;
    const scheduledAdditions: PlatformModule[] = [];
    const scheduledRemovals: PlatformModule[] = [];

    if (
      Array.isArray(payment.selectedModules) &&
      payment.selectedModules.length > 0
    ) {
      const paymentPlan = await PlanModel.findById(payment.planId)
        .session(session ?? null)
        .lean();
      const planIncluded = paymentPlan
        ? resolvePlanModules(paymentPlan).includedModules
        : (['DELIVERY'] as PlatformModule[]);
      const existingResolved = resolveShopModuleEntitlements({
        subscription,
        now,
      });

      const rawList: IShopModuleEntitlement[] = Array.isArray(
        subscription.moduleEntitlements
      )
        ? subscription.moduleEntitlements
        : existingResolved.rawEntitlements.map((entry) => ({
            module: entry.module,
            status: entry.status,
            source:
              entry.source === 'LEGACY_DEFAULT'
                ? MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED
                : entry.source,
            effectiveFrom: new Date(entry.effectiveFrom),
            expiresAt: entry.expiresAt ? new Date(entry.expiresAt) : null,
            isComplimentary: entry.isComplimentary,
            reason: entry.reason,
            grantedBy: null,
            grantedAt: entry.grantedAt ? new Date(entry.grantedAt) : now,
          }));

      const targetModules = canonicalizeModules(payment.selectedModules);
      const nextEntitlements: IShopModuleEntitlement[] = [];
      const nowMs = now.getTime();
      const boundaryMs = appliedPeriodStart.getTime();

      for (const mod of ALL_PLATFORM_MODULES) {
        const modEntries = rawList.filter((e) => e.module === mod);

        const activeComplimentary = modEntries.filter(
          (e) =>
            e.status === MODULE_ENTITLEMENT_STATUS.ACTIVE &&
            e.isComplimentary &&
            (!e.expiresAt || new Date(e.expiresAt).getTime() > nowMs)
        );
        const hasComplimentaryPastBoundary = activeComplimentary.some(
          (e) => !e.expiresAt || new Date(e.expiresAt).getTime() > boundaryMs
        );

        for (const comp of activeComplimentary) {
          nextEntitlements.push(comp);
        }

        const activePaid = modEntries
          .filter((e) => {
            if (e.status !== MODULE_ENTITLEMENT_STATUS.ACTIVE) return false;
            if (e.isComplimentary) return false;
            const startMs = new Date(e.effectiveFrom).getTime();
            const endMs = e.expiresAt ? new Date(e.expiresAt).getTime() : null;
            return startMs <= nowMs && (endMs === null || nowMs < endMs);
          })
          .sort(
            (a, b) =>
              new Date(b.effectiveFrom).getTime() -
              new Date(a.effectiveFrom).getTime()
          )[0];

        const upcomingPaid = modEntries
          .filter((e) => {
            if (e.status !== MODULE_ENTITLEMENT_STATUS.ACTIVE) return false;
            if (e.isComplimentary) return false;
            return new Date(e.effectiveFrom).getTime() > nowMs;
          })
          .sort(
            (a, b) =>
              new Date(a.effectiveFrom).getTime() -
              new Date(b.effectiveFrom).getTime()
          )[0];

        const fallbackNonComp = modEntries.find((e) => !e.isComplimentary);

        if (targetModules.includes(mod)) {
          if (hasComplimentaryPastBoundary) {
            // Active complimentary benefit covers past renewal boundary; keep intact.
          } else if (activePaid) {
            nextEntitlements.push({
              module: mod,
              status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
              source: planIncluded.includes(mod)
                ? MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED
                : MODULE_ENTITLEMENT_SOURCES.PLATFORM_GRANTED,
              effectiveFrom: new Date(activePaid.effectiveFrom),
              expiresAt: null,
              isComplimentary: false,
              reason: activePaid.reason ?? null,
              grantedBy: input.actorUserId as Types.ObjectId,
              grantedAt: activePaid.grantedAt
                ? new Date(activePaid.grantedAt)
                : now,
              revokedBy: null,
              revokedAt: null,
              revocationReason: null,
            });
          } else if (isUnexpiredActive) {
            // Ordinary paid module addition during an unexpired active period takes effect at next renewal boundary.
            const scheduledFrom =
              upcomingPaid &&
              new Date(upcomingPaid.effectiveFrom).getTime() <= boundaryMs
                ? new Date(upcomingPaid.effectiveFrom)
                : appliedPeriodStart;
            scheduledAdditions.push(mod);
            nextEntitlements.push({
              module: mod,
              status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
              source: planIncluded.includes(mod)
                ? MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED
                : MODULE_ENTITLEMENT_SOURCES.PLATFORM_GRANTED,
              effectiveFrom: scheduledFrom,
              expiresAt: null,
              isComplimentary: false,
              reason: `Scheduled at renewal boundary via verified payment (${payment.utrReference})`,
              grantedBy: input.actorUserId as Types.ObjectId,
              grantedAt: now,
              revokedBy: null,
              revokedAt: null,
              revocationReason: null,
            });
          } else {
            // Trial conversion, grace renewal, or expired reactivation activates immediately.
            nextEntitlements.push({
              module: mod,
              status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
              source: planIncluded.includes(mod)
                ? MODULE_ENTITLEMENT_SOURCES.PLAN_INCLUDED
                : MODULE_ENTITLEMENT_SOURCES.PLATFORM_GRANTED,
              effectiveFrom: now,
              expiresAt: null,
              isComplimentary: false,
              reason: null,
              grantedBy: input.actorUserId as Types.ObjectId,
              grantedAt: now,
              revokedBy: null,
              revokedAt: null,
              revocationReason: null,
            });
          }
        } else if (activeComplimentary.length > 0) {
          // Preserve active complimentary access; wind down any concurrent paid grant at renewal boundary.
          if (activePaid && isUnexpiredActive) {
            const existingEndMs = activePaid.expiresAt
              ? new Date(activePaid.expiresAt).getTime()
              : null;
            const boundedExpiry =
              existingEndMs !== null && existingEndMs < boundaryMs
                ? new Date(existingEndMs)
                : appliedPeriodStart;
            nextEntitlements.push({
              ...activePaid,
              status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
              expiresAt: boundedExpiry,
            });
          }
        } else if (activePaid && isUnexpiredActive) {
          // Mid-cycle paid module downgrade keeps already-paid access active until next renewal boundary.
          const existingEndMs = activePaid.expiresAt
            ? new Date(activePaid.expiresAt).getTime()
            : null;
          const boundedExpiry =
            existingEndMs !== null && existingEndMs < boundaryMs
              ? new Date(existingEndMs)
              : appliedPeriodStart;
          scheduledRemovals.push(mod);
          nextEntitlements.push({
            ...activePaid,
            status: MODULE_ENTITLEMENT_STATUS.ACTIVE,
            expiresAt: boundedExpiry,
            revokedBy: null,
            revokedAt: null,
            revocationReason: null,
          });
        } else if (fallbackNonComp) {
          nextEntitlements.push({
            ...fallbackNonComp,
            status: MODULE_ENTITLEMENT_STATUS.REVOKED,
            revokedBy:
              fallbackNonComp.status === MODULE_ENTITLEMENT_STATUS.REVOKED
                ? fallbackNonComp.revokedBy
                : (input.actorUserId as Types.ObjectId),
            revokedAt:
              fallbackNonComp.status === MODULE_ENTITLEMENT_STATUS.REVOKED
                ? fallbackNonComp.revokedAt
                : now,
            revocationReason:
              fallbackNonComp.revocationReason ||
              'Updated to match verified subscription module selection',
          });
        }
      }

      subscription.moduleEntitlements = nextEntitlements;
      appliedSelectedModules = targetModules;
    }

    if (payment.pricingQuoteSnapshot) {
      subscription.pricingSnapshot = {
        pricingVersion: payment.pricingQuoteSnapshot.pricingVersion,
        pricingEffectiveFrom: payment.pricingQuoteSnapshot.effectiveDate
          ? new Date(payment.pricingQuoteSnapshot.effectiveDate)
          : null,
        selectedModules:
          appliedSelectedModules ??
          canonicalizeModules(
            payment.pricingQuoteSnapshot.moduleCharges.map((m) => m.module)
          ),
        complimentaryModules: [
          ...(payment.pricingQuoteSnapshot.complimentaryModules ?? []),
        ],
        moduleCharges: payment.pricingQuoteSnapshot.moduleCharges.map((m) => ({
          module: m.module,
          basePricePaise: m.basePricePaise,
          chargedPaise: m.chargedPaise,
          isComplimentary: m.isComplimentary,
          reason: m.reason,
        })),
        grossMonthlyPaise: payment.pricingQuoteSnapshot.grossMonthlyPaise,
        discountType: payment.pricingQuoteSnapshot.discountType,
        discountValue: payment.pricingQuoteSnapshot.discountValue,
        discountPaise: payment.pricingQuoteSnapshot.discountPaise,
        discountLabel: payment.pricingQuoteSnapshot.discountLabel,
        netMonthlyPaise: payment.pricingQuoteSnapshot.netMonthlyPaise,
        isLegacyRatePreserved:
          payment.pricingQuoteSnapshot.isLegacyRatePreserved,
        contractedAt: now,
      };
    }

    await subscription.save(session ? { session } : undefined);

    const hasScheduledBoundaryChanges =
      isUnexpiredActive &&
      (scheduledAdditions.length > 0 || scheduledRemovals.length > 0);
    const historyReason =
      payment.requestType === SAAS_PAYMENT_REQUEST_TYPE.UPGRADE
        ? `UPI payment ${payment.utrReference} verified; ${
            hasScheduledBoundaryChanges
              ? 'scheduled upgrade on'
              : 'upgraded to'
          } ${payment.planNameSnapshot} for ${payment.billingMonths} month(s)`
        : payment.requestType === SAAS_PAYMENT_REQUEST_TYPE.DOWNGRADE
        ? `UPI payment ${payment.utrReference} verified; ${
            hasScheduledBoundaryChanges
              ? 'scheduled switch to'
              : 'switched to'
          } ${payment.planNameSnapshot} for ${payment.billingMonths} month(s)`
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
          ...(appliedSelectedModules
            ? { affectedModules: appliedSelectedModules }
            : {}),
          ...(hasScheduledBoundaryChanges
            ? {
                moduleChangesSummary: {
                  effectiveAt: appliedPeriodStart.toISOString(),
                  scheduledAdditions,
                  scheduledRemovals,
                },
              }
            : {}),
          ...(payment.pricingQuoteSnapshot
            ? {
                pricingSnapshotSummary: {
                  pricingVersion: payment.pricingQuoteSnapshot.pricingVersion,
                  grossMonthlyPaise:
                    payment.pricingQuoteSnapshot.grossMonthlyPaise,
                  discountPaise: payment.pricingQuoteSnapshot.discountPaise,
                  discountType: payment.pricingQuoteSnapshot.discountType,
                  discountValue: payment.pricingQuoteSnapshot.discountValue,
                  netMonthlyPaise: payment.pricingQuoteSnapshot.netMonthlyPaise,
                  totalPayablePaise:
                    payment.pricingQuoteSnapshot.totalPayablePaise,
                  isLegacyRatePreserved:
                    payment.pricingQuoteSnapshot.isLegacyRatePreserved,
                  complimentaryModules:
                    payment.pricingQuoteSnapshot.complimentaryModules,
                },
              }
            : {}),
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
        ...(appliedSelectedModules
          ? { selectedModules: appliedSelectedModules }
          : {}),
        ...(scheduledAdditions.length > 0 ? { scheduledAdditions } : {}),
        ...(scheduledRemovals.length > 0 ? { scheduledRemovals } : {}),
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
  const decidedPayment = result.payment as {
    _id?: unknown;
    shopId?: unknown;
    status?: string;
    amountPaise?: number;
  };
  if (decidedPayment?._id && decidedPayment?.shopId) {
    const decision =
      decidedPayment.status === SAAS_PAYMENT_STATUS.VERIFIED
        ? 'VERIFIED'
        : 'REJECTED';
    void emitCommittedBusinessEvent({
      eventId: `saas_pay_dec:${String(decidedPayment._id)}:${decision}`,
      eventType: BUSINESS_NOTIFICATION_EVENTS.SAAS_PAYMENT_DECIDED,
      shopId: String(decidedPayment.shopId),
      payload: {
        paymentId: String(decidedPayment._id),
        decision,
        amountPaise: decidedPayment.amountPaise ?? 0,
      },
    });
  }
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
