import type { Types } from 'mongoose';
import {
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DEFAULT_GRACE_PERIOD_DAYS,
  EMPLOYEE_PROFILE_STATUS,
  OPERATIONAL_EXCEPTION_STATUS,
  PRODUCT_PRICE_STATUS,
  PRODUCT_STATUS,
  ROUTE_STATUS,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import { DeliveryStopModel } from '../models/DeliveryStop.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { PlatformSettingsModel } from '../models/PlatformSettings.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import { SaaSSubscriptionPaymentModel } from '../models/SaaSSubscriptionPayment.ts';
import { ShopHolidayModel } from '../models/ShopHoliday.ts';
import { ShopModel, type IShopOnboardingState } from '../models/Shop.ts';
import { ShopSubscriptionModel } from '../models/ShopSubscription.ts';
import { getIstBusinessDateString } from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { recordAuditLog } from './auditService.ts';
import { resolveShopModuleEntitlements } from './moduleEntitlementService.ts';
import {
  deriveEffectiveSubscriptionState,
  type DerivedSubscriptionState,
} from './subscriptionService.ts';

export type OnboardingStepKey =
  | 'SHOP_PROFILE'
  | 'SUBSCRIPTION_REVIEW'
  | 'MILK_PRODUCTS'
  | 'TEAM_AND_ROUTES'
  | 'CUSTOMERS'
  | 'MILK_SUBSCRIPTIONS'
  | 'BRANDING_AND_LAUNCH';

export type OnboardingStepStatus =
  | 'COMPLETED'
  | 'IN_PROGRESS'
  | 'SKIPPED'
  | 'PENDING';

const OPTIONAL_STEP_KEYS = new Set<OnboardingStepKey>([
  'SUBSCRIPTION_REVIEW',
  'TEAM_AND_ROUTES',
  'CUSTOMERS',
  'MILK_SUBSCRIPTIONS',
  'BRANDING_AND_LAUNCH',
]);

export interface OnboardingStepState {
  stepNumber: number;
  key: OnboardingStepKey;
  title: string;
  description: string;
  required: boolean;
  canSkip: boolean;
  status: OnboardingStepStatus;
  completedCount?: number;
  detailText: string;
  actionPath: string;
}

export interface UpdateShopOnboardingInput {
  currentStep?: number;
  confirmProfile?: boolean;
  markSubscriptionReviewed?: boolean;
  skipStep?: OnboardingStepKey;
  unskipStep?: OnboardingStepKey;
  dismissChecklist?: boolean;
  resumeChecklist?: boolean;
  completeOnboarding?: boolean;
}

function normalizeSkippedSteps(raw: unknown): OnboardingStepKey[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<OnboardingStepKey>();
  for (const item of raw) {
    if (
      typeof item === 'string' &&
      OPTIONAL_STEP_KEYS.has(item as OnboardingStepKey)
    ) {
      valid.add(item as OnboardingStepKey);
    }
  }
  return Array.from(valid);
}

export async function getShopOnboardingState(
  shopId: Types.ObjectId | string,
  preloadedSubscriptionState?: DerivedSubscriptionState
) {
  const todayIst = getIstBusinessDateString();

  const [
    shop,
    subscription,
    settings,
    products,
    activePrices,
    employees,
    routes,
    totalCustomersCount,
    activeCustomersCount,
    pausedCustomersCount,
    customersWithOpeningBalanceCount,
    recentCustomers,
    subscriptions,
    scheduledHolidaysCount,
    hasAnyDeliveryStop,
    pendingSaasPaymentsCount,
  ] = await Promise.all([
    ShopModel.findById(shopId).lean(),
    ShopSubscriptionModel.findOne({ shopId }).populate('planId').lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' })
      .select('gracePeriodDays')
      .lean(),
    ProductModel.find({ shopId })
      .select(
        '_id productCode name category baseUnit displayUnit minimumQuantityBase quantityStepBase status'
      )
      .sort({ status: 1, productCode: 1 })
      .limit(50)
      .lean(),
    ProductPriceModel.find({
      shopId,
      status: PRODUCT_PRICE_STATUS.ACTIVE,
      effectiveFromDate: { $lte: todayIst },
      $or: [
        { effectiveToDateExclusive: null },
        { effectiveToDateExclusive: { $gt: todayIst } },
      ],
    })
      .select('productId pricePaise pricingQuantityBase effectiveFromDate')
      .lean(),
    EmployeeProfileModel.find({ shopId, status: EMPLOYEE_PROFILE_STATUS.ACTIVE })
      .select('_id employeeCode fullName mobile preferredShift')
      .sort({ employeeCode: 1 })
      .limit(30)
      .lean(),
    DeliveryRouteModel.find({ shopId, status: ROUTE_STATUS.ACTIVE })
      .select('_id routeCode routeName locality assignedEmployeeId')
      .sort({ routeCode: 1 })
      .limit(30)
      .lean(),
    CustomerModel.countDocuments({ shopId }),
    CustomerModel.countDocuments({ shopId, status: CUSTOMER_STATUS.ACTIVE }),
    CustomerModel.countDocuments({ shopId, status: CUSTOMER_STATUS.PAUSED }),
    CustomerModel.countDocuments({
      shopId,
      openingBalancePaise: { $gt: 0 },
    }),
    CustomerModel.find({
      shopId,
      status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
    })
      .select(
        '_id customerCode fullName mobile locality status preferredShift openingBalancePaise openingBalanceType'
      )
      .sort({ createdAt: -1 })
      .limit(30)
      .lean(),
    CustomerSubscriptionModel.find({
      shopId,
      status: {
        $in: [
          CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
          CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
        ],
      },
    })
      .select('customerId productId status')
      .lean(),
    ShopHolidayModel.countDocuments({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
    }),
    DeliveryStopModel.exists({ shopId }),
    SaaSSubscriptionPaymentModel.countDocuments({
      shopId,
      status: 'PENDING_VERIFICATION',
    }),
  ]);

  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Milk shop not found.');
  }

  const derivedSubState =
    preloadedSubscriptionState ??
    deriveEffectiveSubscriptionState(
      subscription,
      shop.status,
      new Date(),
      settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS
    );

  const moduleEntitlements = resolveShopModuleEntitlements({
    shop,
    subscription,
    subscriptionState: derivedSubState,
  });
  const isDeliveryEntitled = moduleEntitlements.canUseHomeDelivery;
  const isPickupEntitled = moduleEntitlements.canUseStorePickup;
  const isPosOnlyShop =
    !isDeliveryEntitled && !isPickupEntitled && moduleEntitlements.canUsePos;
  const isPickupOnlyShop =
    !isDeliveryEntitled && isPickupEntitled && !moduleEntitlements.canUsePos;

  const activeProducts = products.filter((p) => p.status === PRODUCT_STATUS.ACTIVE);
  const activePriceByProduct = new Map<
    string,
    { pricePaise: number; pricingQuantityBase: number }
  >();
  for (const price of activePrices) {
    const pid = String(price.productId);
    if (!activePriceByProduct.has(pid)) {
      activePriceByProduct.set(pid, {
        pricePaise: price.pricePaise,
        pricingQuantityBase: price.pricingQuantityBase,
      });
    }
  }

  const productsWithRateCount = activeProducts.filter((p) =>
    activePriceByProduct.has(String(p._id))
  ).length;
  const productsWithoutRateCount = Math.max(
    0,
    activeProducts.length - productsWithRateCount
  );

  const activeOrPausedCustomersCount = activeCustomersCount + pausedCustomersCount;
  const activeOrPausedSubscriptionsCount = subscriptions.length;
  const subscribedCustomersCount = new Set(
    subscriptions.map((s) => String(s.customerId))
  ).size;

  const hasDeliveryStops = Boolean(hasAnyDeliveryStop);
  const isOperationalShop =
    hasDeliveryStops ||
    (activeProducts.length > 0 &&
      totalCustomersCount > 0 &&
      activeOrPausedSubscriptionsCount > 0);
  const isLegacyShopWithoutOnboarding =
    shop.onboarding === undefined || shop.onboarding === null;

  const onboardingRecord: IShopOnboardingState = shop.onboarding ?? {};
  const skippedSet = new Set(normalizeSkippedSteps(onboardingRecord.skippedSteps));

  const hasConfirmedProfileFields = Boolean(
    shop.shopName?.trim() &&
      shop.address?.trim() &&
      shop.city?.trim() &&
      shop.state?.trim() &&
      shop.postalCode?.trim() &&
      shop.mobile?.trim()
  );
  const profileConfirmed =
    Boolean(onboardingRecord.profileConfirmedAt) ||
    (isLegacyShopWithoutOnboarding &&
      isOperationalShop &&
      hasConfirmedProfileFields);

  const subscriptionReviewed =
    Boolean(onboardingRecord.subscriptionReviewedAt) ||
    (isLegacyShopWithoutOnboarding && isOperationalShop);

  const hasLogo = Boolean(shop.documentBranding?.logoAssetId || shop.logoUrl);
  const hasShopUpiQrConfigured = Boolean(shop.upiId);
  const templates = shop.documentBranding?.whatsappTemplates;
  const hasCustomWhatsappTemplates = Boolean(
    templates &&
      Object.values(templates).some(
        (val) => typeof val === 'string' && val.trim().length > 0
      )
  );
  const brandingConfigured =
    hasLogo || hasShopUpiQrConfigured || hasCustomWhatsappTemplates;

  const explicitCompleted = Boolean(onboardingRecord.completedAt);
  const effectiveCompleted =
    explicitCompleted || (isLegacyShopWithoutOnboarding && isOperationalShop);

  const step1Status: OnboardingStepStatus = profileConfirmed
    ? 'COMPLETED'
    : 'PENDING';

  const step2Status: OnboardingStepStatus = subscriptionReviewed
    ? 'COMPLETED'
    : skippedSet.has('SUBSCRIPTION_REVIEW')
    ? 'SKIPPED'
    : 'PENDING';

  const step3Status: OnboardingStepStatus =
    activeProducts.length > 0 && productsWithRateCount > 0
      ? 'COMPLETED'
      : activeProducts.length > 0
      ? 'IN_PROGRESS'
      : 'PENDING';

  const step4Status: OnboardingStepStatus =
    employees.length > 0 || routes.length > 0
      ? 'COMPLETED'
      : skippedSet.has('TEAM_AND_ROUTES')
      ? 'SKIPPED'
      : 'PENDING';

  const step5Status: OnboardingStepStatus =
    totalCustomersCount > 0
      ? 'COMPLETED'
      : skippedSet.has('CUSTOMERS')
      ? 'SKIPPED'
      : 'PENDING';

  const step6Status: OnboardingStepStatus =
    activeOrPausedSubscriptionsCount > 0
      ? 'COMPLETED'
      : skippedSet.has('MILK_SUBSCRIPTIONS')
      ? 'SKIPPED'
      : 'PENDING';

  const step7Status: OnboardingStepStatus = effectiveCompleted
    ? 'COMPLETED'
    : skippedSet.has('BRANDING_AND_LAUNCH')
    ? 'SKIPPED'
    : brandingConfigured
    ? 'IN_PROGRESS'
    : 'PENDING';

  const steps: OnboardingStepState[] = [
    {
      stepNumber: 1,
      key: 'SHOP_PROFILE',
      title: isPosOnlyShop
        ? 'Confirm Shop Profile & Counter Hours'
        : isPickupOnlyShop
        ? 'Confirm Shop Profile & Pickup Timings'
        : 'Confirm Shop Profile & Delivery Shifts',
      description: isPosOnlyShop
        ? 'Verify your shop address, contact mobile, opening hours, and counter checkout details.'
        : isPickupOnlyShop
        ? 'Verify your shop address, contact mobile, opening hours, and morning/evening pickup timings.'
        : 'Verify your shop address, contact mobile, opening hours, and morning/evening delivery shifts.',
      required: true,
      canSkip: false,
      status: step1Status,
      detailText: profileConfirmed
        ? isPosOnlyShop
          ? `${shop.city}, ${shop.state} · Walk-in counter enabled`
          : `${shop.city}, ${shop.state} · Shifts: ${
              shop.morningDeliveryEnabled ? 'Morning' : ''
            }${
              shop.morningDeliveryEnabled && shop.eveningDeliveryEnabled
                ? ' & '
                : ''
            }${shop.eveningDeliveryEnabled ? 'Evening' : ''}`
        : isPosOnlyShop
        ? 'Confirm shop address, WhatsApp number, and counter opening hours.'
        : 'Confirm shop address, WhatsApp number, and shift timings.',
      actionPath: '/shop/setup?step=1',
    },
    {
      stepNumber: 2,
      key: 'SUBSCRIPTION_REVIEW',
      title: 'Review Subscription Plan & Active Modules',
      description:
        'Check your DailyDoodh plan limits, active business modules, trial end date, and optional SaaS renewal details.',
      required: false,
      canSkip: true,
      status: step2Status,
      detailText: `${
        typeof subscription?.planId === 'object' && subscription?.planId
          ? (subscription.planId as { name?: string }).name ?? 'Basic'
          : 'Basic'
      } · ${derivedSubState.effectiveStatus} (${derivedSubState.daysRemaining}d remaining)`,
      actionPath: '/shop/setup?step=2',
    },
    {
      stepNumber: 3,
      key: 'MILK_PRODUCTS',
      title: isPosOnlyShop
        ? 'Configure Dairy & Counter Products'
        : 'Configure Milk Products & Selling Rates',
      description: isPosOnlyShop
        ? 'Add milk, curd, paneer, ghee, or other retail items with units and effective-dated counter prices.'
        : 'Add milk, curd, paneer, or ghee products with exact units and effective-dated selling rates.',
      required: true,
      canSkip: false,
      status: step3Status,
      completedCount: productsWithRateCount,
      detailText:
        productsWithRateCount > 0
          ? `${productsWithRateCount} priced product${
              productsWithRateCount === 1 ? '' : 's'
            } ready`
          : activeProducts.length > 0
          ? `${activeProducts.length} product(s) awaiting active rate card`
          : 'Add your first product and selling rate.',
      actionPath: '/shop/setup?step=3',
    },
    {
      stepNumber: 4,
      key: 'TEAM_AND_ROUTES',
      title: isDeliveryEntitled
        ? 'Add Delivery Employees, Routes & Holidays'
        : 'Add Staff Members & Shop Holidays',
      description: isDeliveryEntitled
        ? 'Add delivery riders, colony delivery routes, or planned shop holidays (optional if owner delivers).'
        : isPosOnlyShop
        ? 'Add counter staff permissions or planned shop holidays (optional for solo shop owners).'
        : 'Add counter pickup staff permissions or planned shop holidays (optional for solo shop owners).',
      required: false,
      canSkip: true,
      status: step4Status,
      completedCount: isDeliveryEntitled ? employees.length + routes.length : employees.length,
      detailText: isDeliveryEntitled
        ? employees.length > 0 || routes.length > 0
          ? `${employees.length} staff · ${routes.length} route${
              routes.length === 1 ? '' : 's'
            }${
              scheduledHolidaysCount > 0
                ? ` · ${scheduledHolidaysCount} holiday(s)`
                : ''
            }`
          : 'Optional for solo shops — add staff logins or colony routes.'
        : employees.length > 0
        ? `${employees.length} staff${
            scheduledHolidaysCount > 0
              ? ` · ${scheduledHolidaysCount} holiday(s)`
              : ''
          }`
        : 'Optional for solo shops — add staff logins or holidays.',
      actionPath: '/shop/setup?step=4',
    },
    {
      stepNumber: 5,
      key: 'CUSTOMERS',
      title: 'Add Customers (Manual or CSV Import)',
      description: isPosOnlyShop
        ? 'Optionally register regular households for linked counter sales, receipts, and balance tracking.'
        : 'Register households with opening balances if migrating from paper registers, or import via CSV.',
      required: false,
      canSkip: true,
      status: step5Status,
      completedCount: activeOrPausedCustomersCount,
      detailText:
        totalCustomersCount > 0
          ? `${activeOrPausedCustomersCount} active/paused customer${
              activeOrPausedCustomersCount === 1 ? '' : 's'
            }`
          : 'Add customers manually or import an existing spreadsheet.',
      actionPath: '/shop/setup?step=5',
    },
    {
      stepNumber: 6,
      key: 'MILK_SUBSCRIPTIONS',
      title: isPosOnlyShop
        ? 'Subscription Setup (Not Required for POS-only)'
        : isPickupOnlyShop
        ? 'Configure Customer Store Pickup Schedules'
        : 'Configure Customer Milk Subscriptions',
      description: isPosOnlyShop
        ? 'Your shop operates on Walk-in POS only. You can skip recurring subscriptions and launch directly.'
        : isPickupOnlyShop
        ? 'Assign recurring morning or evening store pickup quantities and frequency for each household.'
        : 'Assign recurring morning or evening milk quantities and delivery frequency for each household.',
      required: false,
      canSkip: true,
      status: isPosOnlyShop && step6Status === 'PENDING' ? 'SKIPPED' : step6Status,
      completedCount: activeOrPausedSubscriptionsCount,
      detailText: isPosOnlyShop
        ? 'Walk-in POS shops do not require recurring milk subscriptions.'
        : activeOrPausedSubscriptionsCount > 0
        ? `${activeOrPausedSubscriptionsCount} subscription line${
            activeOrPausedSubscriptionsCount === 1 ? '' : 's'
          } across ${subscribedCustomersCount} customer${
            subscribedCustomersCount === 1 ? '' : 's'
          }`
        : 'Set daily or alternate-day schedules for your customers.',
      actionPath: '/shop/setup?step=6',
    },
    {
      stepNumber: 7,
      key: 'BRANDING_AND_LAUNCH',
      title: 'Invoice Branding, Shop UPI QR & Launch',
      description:
        'Optional logo, customer bill UPI QR, WhatsApp receipt templates, and final launch check.',
      required: false,
      canSkip: true,
      status: step7Status,
      detailText: effectiveCompleted
        ? 'Setup completed — daily operations active'
        : brandingConfigured
        ? 'Branding configured — ready to launch daily operations'
        : 'Add optional invoice logo/UPI QR and start daily operations.',
      actionPath: '/shop/setup?step=7',
    },
  ];

  const completedOrSkippedCount = steps.filter(
    (s) => s.status === 'COMPLETED' || s.status === 'SKIPPED'
  ).length;
  const completedStepsCount = steps.filter(
    (s) => s.status === 'COMPLETED'
  ).length;
  const progressPercent = Math.round(
    (completedOrSkippedCount / steps.length) * 100
  );

  const nextStepObj = steps.find(
    (s) => s.status === 'PENDING' || s.status === 'IN_PROGRESS'
  );
  const nextIncompleteStep = nextStepObj ? nextStepObj.stepNumber : null;

  const isDismissed = Boolean(onboardingRecord.dismissedAt);
  const checklistVisible =
    !effectiveCompleted &&
    !isDismissed &&
    !(isLegacyShopWithoutOnboarding && isOperationalShop);

  const planDoc =
    subscription?.planId && typeof subscription.planId === 'object'
      ? (subscription.planId as { planCode?: string; name?: string })
      : null;

  return {
    shopId: String(shop._id),
    shopName: shop.shopName,
    shopCode: shop.shopCode,
    moduleEntitlements,
    isOperationalShop,
    isLegacyShopWithoutOnboarding,
    checklistVisible,
    isCompleted: effectiveCompleted,
    isDismissed,
    currentStep: Math.min(
      7,
      Math.max(1, onboardingRecord.currentStep ?? nextIncompleteStep ?? 1)
    ),
    nextIncompleteStep,
    completedStepsCount,
    totalStepsCount: steps.length,
    progressPercent,
    onboarding: {
      currentStep: onboardingRecord.currentStep ?? 1,
      profileConfirmedAt: onboardingRecord.profileConfirmedAt
        ? new Date(onboardingRecord.profileConfirmedAt).toISOString()
        : null,
      subscriptionReviewedAt: onboardingRecord.subscriptionReviewedAt
        ? new Date(onboardingRecord.subscriptionReviewedAt).toISOString()
        : null,
      skippedSteps: Array.from(skippedSet),
      dismissedAt: onboardingRecord.dismissedAt
        ? new Date(onboardingRecord.dismissedAt).toISOString()
        : null,
      completedAt: onboardingRecord.completedAt
        ? new Date(onboardingRecord.completedAt).toISOString()
        : null,
      lastSavedAt: onboardingRecord.lastSavedAt
        ? new Date(onboardingRecord.lastSavedAt).toISOString()
        : null,
    },
    subscriptionSummary: {
      planCode: planDoc?.planCode ?? 'BASIC',
      planName: planDoc?.name ?? 'Basic',
      monthlyPricePaise: subscription?.monthlyPriceSnapshotPaise ?? 9900,
      effectiveStatus: derivedSubState.effectiveStatus,
      isTrial: derivedSubState.effectiveStatus === 'TRIAL',
      trialEndsAt: subscription?.trialEndsAt
        ? new Date(subscription.trialEndsAt).toISOString()
        : null,
      activeEndDate: derivedSubState.activeEndDate,
      daysRemaining: derivedSubState.daysRemaining,
      customerLimit: subscription?.customerLimitSnapshot ?? 100,
      employeeLimit: subscription?.employeeLimitSnapshot ?? 3,
      pendingPaymentsCount: pendingSaasPaymentsCount,
    },
    summary: {
      activeProductsCount: activeProducts.length,
      productsWithRateCount,
      productsWithoutRateCount,
      activeEmployeesCount: employees.length,
      activeRoutesCount: routes.length,
      scheduledHolidaysCount,
      totalCustomersCount,
      activeOrPausedCustomersCount,
      customersWithOpeningBalanceCount,
      activeOrPausedSubscriptionsCount,
      subscribedCustomersCount,
      hasLogo,
      hasShopUpiQrConfigured,
      hasCustomWhatsappTemplates,
      morningDeliveryEnabled: shop.morningDeliveryEnabled ?? true,
      eveningDeliveryEnabled: shop.eveningDeliveryEnabled ?? true,
    },
    steps,
    recentProducts: activeProducts.slice(0, 20).map((p) => {
      const rate = activePriceByProduct.get(String(p._id));
      return {
        _id: String(p._id),
        productCode: p.productCode,
        name: p.name,
        category: p.category,
        baseUnit: p.baseUnit,
        displayUnit: p.displayUnit,
        minimumQuantityBase: p.minimumQuantityBase,
        quantityStepBase: p.quantityStepBase,
        currentRatePaise: rate?.pricePaise ?? null,
        pricingQuantityBase: rate?.pricingQuantityBase ?? null,
      };
    }),
    recentEmployees: employees.slice(0, 20).map((e) => ({
      _id: String(e._id),
      employeeCode: e.employeeCode,
      fullName: e.fullName,
      mobile: e.mobile,
      preferredShift: e.preferredShift,
    })),
    recentRoutes: routes.slice(0, 20).map((r) => ({
      _id: String(r._id),
      routeCode: r.routeCode,
      routeName: r.routeName,
      locality: r.locality,
    })),
    recentCustomers: recentCustomers.slice(0, 25).map((c) => ({
      _id: String(c._id),
      customerCode: c.customerCode,
      fullName: c.fullName,
      mobile: c.mobile,
      locality: c.locality ?? null,
      status: c.status,
      preferredShift: c.preferredShift,
      openingBalancePaise: c.openingBalancePaise ?? 0,
      openingBalanceType: c.openingBalanceType ?? 'NONE',
    })),
  };
}

export async function updateShopOnboardingState(
  shopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  input: UpdateShopOnboardingInput,
  preloadedSubscriptionState?: DerivedSubscriptionState
) {
  const shop = await ShopModel.findById(shopId);
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Milk shop not found.');
  }

  const now = new Date();
  const existing: IShopOnboardingState = shop.onboarding
    ? {
        currentStep: shop.onboarding.currentStep ?? 1,
        profileConfirmedAt: shop.onboarding.profileConfirmedAt ?? null,
        subscriptionReviewedAt: shop.onboarding.subscriptionReviewedAt ?? null,
        skippedSteps: normalizeSkippedSteps(shop.onboarding.skippedSteps),
        dismissedAt: shop.onboarding.dismissedAt ?? null,
        completedAt: shop.onboarding.completedAt ?? null,
        lastSavedAt: shop.onboarding.lastSavedAt ?? null,
      }
    : {
        currentStep: 1,
        profileConfirmedAt: null,
        subscriptionReviewedAt: null,
        skippedSteps: [],
        dismissedAt: null,
        completedAt: null,
        lastSavedAt: null,
      };

  const skipped = new Set(normalizeSkippedSteps(existing.skippedSteps));

  if (input.skipStep) {
    if (!OPTIONAL_STEP_KEYS.has(input.skipStep)) {
      throw new AppError(
        400,
        'REQUIRED_STEP_CANNOT_BE_SKIPPED',
        'This core setup step is required. You can still click Save & Resume Later to return anytime.'
      );
    }
    skipped.add(input.skipStep);
  }

  if (input.unskipStep) {
    skipped.delete(input.unskipStep);
  }

  if (input.confirmProfile) {
    existing.profileConfirmedAt = existing.profileConfirmedAt ?? now;
    if ((existing.currentStep ?? 1) < 2 && !input.currentStep) {
      existing.currentStep = 2;
    }
  }

  if (input.markSubscriptionReviewed) {
    existing.subscriptionReviewedAt = existing.subscriptionReviewedAt ?? now;
    skipped.delete('SUBSCRIPTION_REVIEW');
    if ((existing.currentStep ?? 1) < 3 && !input.currentStep) {
      existing.currentStep = 3;
    }
  }

  if (input.dismissChecklist) {
    existing.dismissedAt = now;
  }

  if (input.resumeChecklist) {
    existing.dismissedAt = null;
  }

  if (typeof input.currentStep === 'number') {
    existing.currentStep = input.currentStep;
  }

  if (input.completeOnboarding) {
    const todayIst = getIstBusinessDateString();
    const activeProducts = await ProductModel.find({
      shopId,
      status: PRODUCT_STATUS.ACTIVE,
    })
      .select('_id')
      .lean();
    const activeProductIds = activeProducts.map((p) => p._id);
    const activePriceCount =
      activeProductIds.length > 0
        ? await ProductPriceModel.countDocuments({
            shopId,
            productId: { $in: activeProductIds },
            status: PRODUCT_PRICE_STATUS.ACTIVE,
            effectiveFromDate: { $lte: todayIst },
            $or: [
              { effectiveToDateExclusive: null },
              { effectiveToDateExclusive: { $gt: todayIst } },
            ],
          })
        : 0;

    if (activeProducts.length === 0 || activePriceCount === 0) {
      throw new AppError(
        400,
        'ONBOARDING_CORE_INCOMPLETE',
        'Please configure at least one active milk or dairy product with an active selling rate before launching daily operations.'
      );
    }

    existing.profileConfirmedAt = existing.profileConfirmedAt ?? now;
    existing.completedAt = existing.completedAt ?? now;
    existing.dismissedAt = null;
    existing.currentStep = 7;
    skipped.delete('BRANDING_AND_LAUNCH');
  }

  existing.skippedSteps = Array.from(skipped);
  existing.lastSavedAt = now;

  shop.onboarding = existing;
  await shop.save();

  if (
    input.completeOnboarding ||
    input.dismissChecklist ||
    input.resumeChecklist
  ) {
    const action = input.completeOnboarding
      ? 'SHOP_ONBOARDING_COMPLETED'
      : input.dismissChecklist
      ? 'SHOP_ONBOARDING_DISMISSED'
      : 'SHOP_ONBOARDING_RESUMED';

    await recordAuditLog({
      shopId: shop._id,
      actorUserId,
      action,
      entityType: 'Shop',
      entityId: String(shop._id),
      metadata: {
        currentStep: existing.currentStep,
        skippedSteps: existing.skippedSteps,
      },
    });
  }

  return getShopOnboardingState(shopId, preloadedSubscriptionState);
}
