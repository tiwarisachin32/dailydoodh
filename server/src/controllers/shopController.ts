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
import { getShopPhase5DashboardData } from '../services/operationsCalendarService.ts';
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
  const [subscription, usage, settings] = await Promise.all([
    ShopSubscriptionModel.findOne({ shopId: req.tenantShopId })
      .populate('planId')
      .lean(),
    getShopUsageSummary(req.tenantShopId!),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
  ]);

  sendSuccess(res, {
    subscription,
    subscriptionState: req.subscriptionState,
    usage,
    supportContact: {
      email: settings?.supportEmail ?? '',
      mobile: settings?.supportMobile ?? '',
    },
  });
}

export async function getShopDashboard(
  req: Request,
  res: Response
): Promise<void> {
  const shopId = req.tenantShopId!;
  const [
    shop,
    subscription,
    settings,
    activeCustomers,
    pausedCustomers,
    inactiveCustomers,
    unassignedActiveCustomers,
    activeEmployeeProfiles,
    inactiveEmployeeProfiles,
    activeDeliveryRoutes,
  ] = await Promise.all([
    ShopModel.findById(shopId).lean(),
    ShopSubscriptionModel.findOne({ shopId }).populate('planId').lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' }).lean(),
    CustomerModel.countDocuments({ shopId, status: CUSTOMER_STATUS.ACTIVE }),
    CustomerModel.countDocuments({ shopId, status: CUSTOMER_STATUS.PAUSED }),
    CustomerModel.countDocuments({ shopId, status: CUSTOMER_STATUS.INACTIVE }),
    CustomerModel.countDocuments({
      shopId,
      status: CUSTOMER_STATUS.ACTIVE,
      assignedEmployeeId: null,
    }),
    EmployeeProfileModel.countDocuments({
      shopId,
      status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
    }),
    EmployeeProfileModel.countDocuments({
      shopId,
      status: EMPLOYEE_PROFILE_STATUS.INACTIVE,
    }),
    DeliveryRouteModel.countDocuments({
      shopId,
      status: ROUTE_STATUS.ACTIVE,
    }),
  ]);

  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Shop not found.');
  }

  const countedCustomers = activeCustomers + pausedCustomers;
  const usage = await getShopUsageSummary(shopId, countedCustomers);

  const activeEmployees = Math.max(activeEmployeeProfiles, usage.activeEmployees);
  const totalEmployees = activeEmployees + inactiveEmployeeProfiles;
  const totalRegisteredCustomers = countedCustomers + inactiveCustomers;

  const todayIst = getIstBusinessDateString();
  const [
    activeProductsCount,
    inactiveProductsCount,
    activeCustomerSubscriptionsCount,
    pausedCustomerSubscriptionsCount,
    activeCustomerDocs,
    activeOrPausedSubs,
    todayForecast,
    todayDeliverySummary,
  ] = await Promise.all([
    ProductModel.countDocuments({ shopId, status: PRODUCT_STATUS.ACTIVE }),
    ProductModel.countDocuments({ shopId, status: PRODUCT_STATUS.INACTIVE }),
    CustomerSubscriptionModel.countDocuments({
      shopId,
      status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
    }),
    CustomerSubscriptionModel.countDocuments({
      shopId,
      status: CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
    }),
    CustomerModel.find({ shopId, status: CUSTOMER_STATUS.ACTIVE })
      .select('_id')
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
      .select('customerId')
      .lean(),
    getDailyRequirementsForecast(shopId, todayIst, { includePricing: false }),
    getShopDeliverySummary({ shopId, date: todayIst, shift: 'ALL' }),
  ]);

  const subscribedCustomerIdSet = new Set(
    activeOrPausedSubs.map((s) => String(s.customerId))
  );
  const customersWithoutSubscriptionsCount = activeCustomerDocs.filter(
    (c) => !subscribedCustomerIdSet.has(String(c._id))
  ).length;

  const [{ phase5Summary, operationalAlerts }, phase6FinanceSummary] =
    await Promise.all([
      getShopPhase5DashboardData(shopId, todayIst, todayForecast),
      getFinanceDashboard(shopId, todayIst.slice(0, 7)),
    ]);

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
      stops: todayDeliverySummary.stops,
      items: todayDeliverySummary.items,
      estimatedAmountPaiseTotal: todayDeliverySummary.estimatedAmountPaiseTotal,
      actualDeliveredAmountPaiseTotal:
        todayDeliverySummary.actualDeliveredAmountPaiseTotal,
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

