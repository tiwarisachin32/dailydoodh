import type { Request, Response } from 'express';
import {
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  PRODUCT_STATUS,
  ROUTE_STATUS,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { PlatformSettingsModel } from '../models/PlatformSettings.ts';
import { ProductModel } from '../models/Product.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopSubscriptionModel } from '../models/ShopSubscription.ts';
import { recordAuditLog } from '../services/auditService.ts';
import { getShopDeliverySummary } from '../services/deliveryQueryService.ts';
import { getShopUsageSummary } from '../services/entitlementService.ts';
import { getFinanceDashboard } from '../services/financeReportService.ts';
import {
  getShopSubscriptionBundle,
  submitShopSubscriptionPayment,
} from '../services/saasSubscriptionService.ts';
import { getShopPhase5DashboardData } from '../services/operationsCalendarService.ts';
import {
  getShopOnboardingState,
  updateShopOnboardingState,
  type UpdateShopOnboardingInput,
} from '../services/guidedSetupService.ts';
import { getDailyRequirementsForecast } from '../services/subscriptionScheduleService.ts';
import { getIstBusinessDateString } from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { sendSuccess } from '../utils/response.ts';
import { isValidIndianMobile, normalizeMobile } from '../utils/sanitize.ts';
import { validateUpiId } from '../services/upiQrService.ts';

export async function getShopProfile(
  req: Request,
  res: Response
): Promise<void> {
  const shop = await ShopModel.findById(req.tenantShopId).lean();
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop record not found.');
  }

  sendSuccess(res, {
    shop,
    owner: req.auth!.user.toJSON(),
  });
}

export async function updateShopProfile(
  req: Request,
  res: Response
): Promise<void> {
  const shop = await ShopModel.findById(req.tenantShopId);
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop record not found.');
  }

  const updates = { ...(req.body as Record<string, unknown>) };
  if (typeof updates.mobile === 'string') {
    const norm = normalizeMobile(updates.mobile);
    if (!isValidIndianMobile(norm)) {
      throw new AppError(
        400,
        'INVALID_INDIAN_MOBILE',
        'Please enter a valid 10-digit Indian mobile number.'
      );
    }
    updates.mobile = norm;
  }
  if (updates.whatsappNumber === '') {
    updates.whatsappNumber = null;
  } else if (typeof updates.whatsappNumber === 'string') {
    const normWa = normalizeMobile(updates.whatsappNumber);
    if (!isValidIndianMobile(normWa)) {
      throw new AppError(
        400,
        'INVALID_INDIAN_MOBILE',
        'Please enter a valid 10-digit Indian WhatsApp number.'
      );
    }
    updates.whatsappNumber = normWa;
  }
  if (typeof updates.email === 'string') {
    updates.email = updates.email.trim().toLowerCase();
  }
  for (const nullableStr of [
    'upiId',
    'upiDisplayName',
    'logoUrl',
    'locality',
    'businessOpeningTime',
    'businessClosingTime',
    'morningDeliveryStartTime',
    'eveningDeliveryStartTime',
    'defaultDeliveryInstructions',
    'bankPaymentInstructions',
    'invoiceFooterNote',
  ]) {
    if (updates[nullableStr] === '') {
      updates[nullableStr] = null;
    }
  }

  if (typeof updates.upiId === 'string') {
    const check = validateUpiId(updates.upiId);
    if (!check.valid || !check.normalized) {
      throw new AppError(
        400,
        'INVALID_UPI_ID',
        check.reason ?? 'Please enter a valid UPI ID.'
      );
    }
    updates.upiId = check.normalized;
  }

  Object.assign(shop, updates);
  await shop.save();

  await recordAuditLog({
    shopId: shop._id,
    actorUserId: req.auth!.user._id,
    action: 'SHOP_PROFILE_UPDATED',
    entityType: 'Shop',
    entityId: String(shop._id),
    metadata: { updatedFields: Object.keys(updates) },
  });

  sendSuccess(res, { shop: shop.toJSON() });
}

export async function getShopSubscription(
  req: Request,
  res: Response
): Promise<void> {
  const usage = await getShopUsageSummary(
    req.tenantShopId!,
    undefined,
    req.subscriptionRecord !== undefined ? req.subscriptionRecord : undefined
  );

  const bundle = await getShopSubscriptionBundle({
    shopId: req.tenantShopId!,
    subscriptionState: req.subscriptionState,
    usage,
  });

  sendSuccess(res, bundle);
}

export async function submitShopSubscriptionPaymentHandler(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    planId?: string;
    billingMonths: number;
    utrReference: string;
    paidDate?: string;
    notes?: string;
    idempotencyKey?: string;
  };

  const result = await submitShopSubscriptionPayment({
    shopId: req.tenantShopId!,
    shopStatus: req.auth!.shop!.status,
    actorUserId: req.auth!.user._id,
    effectiveStatus: req.subscriptionState?.effectiveStatus,
    planId: body.planId,
    billingMonths: body.billingMonths,
    utrReference: body.utrReference,
    paidDate: body.paidDate,
    notes: body.notes,
    idempotencyKey: body.idempotencyKey,
  });

  sendSuccess(res, result, result.idempotentReplay ? 200 : 201);
}

export async function getShopDashboard(
  req: Request,
  res: Response
): Promise<void> {
  const shopId = req.tenantShopId!;
  const todayIst = getIstBusinessDateString();

  const [
    shop,
    subscription,
    settings,
    customerRows,
    employeeRows,
    activeDeliveryRoutes,
    productRows,
    subscriptionRows,
    todayForecast,
    todayDeliverySummary,
    phase6FinanceSummary,
  ] = await Promise.all([
    req.auth?.shop
      ? Promise.resolve(
          typeof req.auth.shop.toJSON === 'function'
            ? req.auth.shop.toJSON()
            : req.auth.shop
        )
      : ShopModel.findById(shopId).lean(),
    ShopSubscriptionModel.findOne({ shopId }).populate('planId').lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' })
      .select('supportEmail supportMobile')
      .lean(),
    CustomerModel.find({ shopId })
      .select('_id status assignedEmployeeId')
      .lean(),
    EmployeeProfileModel.find({ shopId }).select('status').lean(),
    DeliveryRouteModel.countDocuments({
      shopId,
      status: ROUTE_STATUS.ACTIVE,
    }),
    ProductModel.find({ shopId }).select('status').lean(),
    CustomerSubscriptionModel.find({ shopId })
      .select('customerId status')
      .lean(),
    getDailyRequirementsForecast(shopId, todayIst, { includePricing: false }),
    getShopDeliverySummary({ shopId, date: todayIst, shift: 'ALL' }),
    getFinanceDashboard(shopId, todayIst.slice(0, 7)),
  ]);

  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found.');
  }

  let activeCustomers = 0;
  let pausedCustomers = 0;
  let inactiveCustomers = 0;
  let unassignedActiveCustomers = 0;
  const activeCustomerIds: string[] = [];

  for (const cust of customerRows) {
    if (cust.status === CUSTOMER_STATUS.ACTIVE) {
      activeCustomers += 1;
      activeCustomerIds.push(String(cust._id));
      if (!cust.assignedEmployeeId) {
        unassignedActiveCustomers += 1;
      }
    } else if (cust.status === CUSTOMER_STATUS.PAUSED) {
      pausedCustomers += 1;
    } else if (cust.status === CUSTOMER_STATUS.INACTIVE) {
      inactiveCustomers += 1;
    }
  }

  let activeEmployeeProfiles = 0;
  let inactiveEmployeeProfiles = 0;
  for (const emp of employeeRows) {
    if (emp.status === EMPLOYEE_PROFILE_STATUS.ACTIVE) {
      activeEmployeeProfiles += 1;
    } else if (emp.status === EMPLOYEE_PROFILE_STATUS.INACTIVE) {
      inactiveEmployeeProfiles += 1;
    }
  }

  let activeProductsCount = 0;
  let inactiveProductsCount = 0;
  for (const prod of productRows) {
    if (prod.status === PRODUCT_STATUS.ACTIVE) {
      activeProductsCount += 1;
    } else if (prod.status === PRODUCT_STATUS.INACTIVE) {
      inactiveProductsCount += 1;
    }
  }

  let activeCustomerSubscriptionsCount = 0;
  let pausedCustomerSubscriptionsCount = 0;
  const subscribedCustomerIdSet = new Set<string>();
  for (const sub of subscriptionRows) {
    if (sub.status === CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
      activeCustomerSubscriptionsCount += 1;
      subscribedCustomerIdSet.add(String(sub.customerId));
    } else if (sub.status === CUSTOMER_SUBSCRIPTION_STATUS.PAUSED) {
      pausedCustomerSubscriptionsCount += 1;
      subscribedCustomerIdSet.add(String(sub.customerId));
    }
  }

  const customersWithoutSubscriptionsCount = activeCustomerIds.filter(
    (cid) => !subscribedCustomerIdSet.has(cid)
  ).length;

  const countedCustomers = activeCustomers + pausedCustomers;
  const [usage, { phase5Summary, operationalAlerts }] = await Promise.all([
    getShopUsageSummary(shopId, countedCustomers, subscription),
    getShopPhase5DashboardData(shopId, todayIst, todayForecast),
  ]);

  const activeEmployees = Math.max(activeEmployeeProfiles, usage.activeEmployees);
  const totalEmployees = activeEmployees + inactiveEmployeeProfiles;
  const totalRegisteredCustomers = countedCustomers + inactiveCustomers;

  sendSuccess(res, {
    shop,
    subscription,
    subscriptionState: req.subscriptionState,
    usage: {
      ...usage,
      activeEmployees,
      remainingEmployeeSlots: Math.max(0, usage.employeeLimit - activeEmployees),
    },
    stats: {
      totalRegisteredCustomers,
      activeCustomers,
      pausedCustomers,
      inactiveCustomers,
      unassignedActiveCustomers,
      totalEmployees,
      activeEmployees,
      inactiveEmployees: inactiveEmployeeProfiles,
      activeDeliveryRoutes,
    },
    phase3Summary: {
      todayDate: todayIst,
      activeProductsCount,
      inactiveProductsCount,
      activeCustomerSubscriptionsCount,
      pausedCustomerSubscriptionsCount,
      customersWithoutSubscriptionsCount,
      todayScheduledCustomersCount: todayForecast.scheduledCustomersCount,
      todayExpectedDeliveryLinesCount: todayForecast.expectedDeliveryLinesCount,
      todayUnassignedDeliveriesCount: todayForecast.unassignedDeliveriesCount,
      todayExpectedMorningByUnit: todayForecast.morningTotalsByUnit,
      todayExpectedEveningByUnit: todayForecast.eveningTotalsByUnit,
      todayProductWiseRequirements: todayForecast.productTotals,
    },
    phase4Summary: {
      todayDate: todayIst,
      pickupEnabled: Boolean(
        (shop as { storePickupSettings?: { enabled?: boolean } }).storePickupSettings
          ?.enabled
      ),
      hasPickupActivity:
        todayDeliverySummary.pickup.stops.total > 0 ||
        todayDeliverySummary.pickup.items.total > 0,
      stops: todayDeliverySummary.stops,
      items: todayDeliverySummary.items,
      pickup: todayDeliverySummary.pickup,
      quantities: todayDeliverySummary.quantities,
      estimatedAmountPaiseTotal: todayDeliverySummary.estimatedAmountPaiseTotal,
      actualDeliveredAmountPaiseTotal:
        todayDeliverySummary.actualDeliveredAmountPaiseTotal,
      storePickupEstimatedAmountPaiseTotal:
        todayDeliverySummary.storePickupEstimatedAmountPaiseTotal,
      storePickupActualCollectedAmountPaiseTotal:
        todayDeliverySummary.storePickupActualCollectedAmountPaiseTotal,
      combinedEstimatedAmountPaiseTotal:
        todayDeliverySummary.combinedEstimatedAmountPaiseTotal,
      combinedSupplyValuePaiseTotal:
        todayDeliverySummary.combinedSupplyValuePaiseTotal,
      productTotals: todayDeliverySummary.productTotals,
    },
    phase5Summary,
    phase6FinanceSummary,
    operationalAlerts,
    supportContact: {
      email: settings?.supportEmail ?? '',
      mobile: settings?.supportMobile ?? '',
    },
    upcomingModules: [
      {
        key: 'whatsapp-receipts',
        title: 'WhatsApp Receipt Sharing & PDF Downloads',
        phase: 'Phase 7',
      },
      {
        key: 'online-payments',
        title: 'Customer Self-Service & Online Payment Links',
        phase: 'Phase 7',
      },
    ],
  });
}

export async function handleGetShopOnboarding(
  req: Request,
  res: Response
): Promise<void> {
  const onboarding = await getShopOnboardingState(
    req.tenantShopId!,
    req.subscriptionState
  );
  sendSuccess(res, { onboarding });
}

export async function handleUpdateShopOnboarding(
  req: Request,
  res: Response
): Promise<void> {
  const payload = req.body as UpdateShopOnboardingInput;
  const isChecklistPreferenceOnly =
    Boolean(payload.dismissChecklist || payload.resumeChecklist) &&
    !payload.confirmProfile &&
    !payload.completeOnboarding;

  if (req.subscriptionState?.isReadOnly && !isChecklistPreferenceOnly) {
    throw new AppError(
      403,
      'SUBSCRIPTION_READ_ONLY',
      req.subscriptionState.reason ||
        'Your subscription is in read-only mode. Renew your subscription to modify shop setup.'
    );
  }

  const onboarding = await updateShopOnboardingState(
    req.tenantShopId!,
    req.auth!.user._id,
    payload,
    req.subscriptionState
  );
  sendSuccess(res, { onboarding });
}


