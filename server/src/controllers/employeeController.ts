import type { Request, Response } from 'express';
import { env } from '../config/env.ts';
import {
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  EMPLOYEE_PROFILE_STATUS,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import { EmployeeLeaveModel } from '../models/EmployeeLeave.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { ProductModel } from '../models/Product.ts';
import { ShopModel } from '../models/Shop.ts';
import { getEmployeeDeliverySummary } from '../services/deliveryQueryService.ts';
import { loadResolvedShopModuleEntitlements } from '../services/moduleEntitlementService.ts';
import { getEmployeeTodayPickupSummary } from '../services/pickupService.ts';
import {
  getEmployeeOwnLeaves,
  getEmployeeTemporaryAssignments,
} from '../services/employeeLeaveService.ts';
import { getDailyRequirementsForecast } from '../services/subscriptionScheduleService.ts';
import { getIstBusinessDateString } from '../utils/dateTime.ts';
import {
  OPERATIONAL_EXCEPTION_STATUS,
  PICKUP_AUDIT_ACTIONS,
} from '../constants/domain.ts';
import { AppError } from '../utils/errors.ts';
import {
  deriveEmployeeResponsibility,
  extractStorePickupPermissions,
  normalizeEmployeePermissions,
} from '../utils/permissions.ts';
import { sendSuccess } from '../utils/response.ts';
import { escapeRegex, normalizeMobile } from '../utils/sanitize.ts';
import { findRevisionCoveringDate } from '../utils/scheduleMath.ts';

type ReqWithValidatedQuery = Request & { validatedQuery?: Record<string, unknown> };

export async function getEmployeeProfile(
  req: Request,
  res: Response
): Promise<void> {
  const [shop, profile] = await Promise.all([
    ShopModel.findById(req.tenantShopId)
      .select('shopCode shopName city state timezone status')
      .lean(),
    EmployeeProfileModel.findOne({
      userId: req.auth!.user._id,
      shopId: req.tenantShopId,
    }).lean(),
  ]);

  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Associated shop not found.');
  }

  const assignedRoutes =
    profile && profile.assignedRouteIds.length > 0
      ? await DeliveryRouteModel.find({
          _id: { $in: profile.assignedRouteIds },
          shopId: req.tenantShopId,
        })
          .select('routeCode routeName locality status')
          .lean()
      : [];

  const normalizedPermissions = profile
    ? normalizeEmployeePermissions(profile.permissions)
    : null;
  const operationalResponsibility = normalizedPermissions
    ? deriveEmployeeResponsibility(normalizedPermissions)
    : null;

  const normalizedProfile = profile && normalizedPermissions
    ? {
        ...profile,
        permissions: normalizedPermissions,
        operationalResponsibility,
      }
    : null;

  sendSuccess(res, {
    employee: req.auth!.user.toJSON(),
    employeeProfile: normalizedProfile,
    operationalResponsibility,
    assignedRoutes,
    shop,
  });
}

export async function getEmployeeDashboard(
  req: Request,
  res: Response
): Promise<void> {
  const [shopDoc, profile] = await Promise.all([
    ShopModel.findById(req.tenantShopId)
      .select(
        'shopCode shopName city state timezone status allowEmployeePaymentCollection storePickupSettings.enabled posSettings.enabled'
      )
      .lean(),
    EmployeeProfileModel.findOne({
      userId: req.auth!.user._id,
      shopId: req.tenantShopId,
    }).lean(),
  ]);

  if (!shopDoc) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Associated shop not found.');
  }

  const moduleEntitlements =
    req.moduleEntitlements ??
    (await loadResolvedShopModuleEntitlements({
      shopId: req.tenantShopId!,
      subscriptionRecord: req.subscriptionRecord,
      subscriptionState: req.subscriptionState,
      shop: shopDoc,
    }));

  const { allowEmployeePaymentCollection, posSettings, storePickupSettings, ...shop } = shopDoc;
  const shopPosEnabled = Boolean(posSettings?.enabled);
  const posFeatureEnabled = env.enablePosSales;
  const posEnabled = moduleEntitlements.modules.POS.operationalEnabled;
  void storePickupSettings;

  const normalizedPermissions = profile
    ? normalizeEmployeePermissions(profile.permissions)
    : null;
  const operationalResponsibility = normalizedPermissions
    ? deriveEmployeeResponsibility(normalizedPermissions)
    : null;
  const canHandleHomeDelivery = Boolean(
    normalizedPermissions?.canHandleHomeDelivery
  );
  const canHandleStorePickup = Boolean(
    normalizedPermissions?.canHandleStorePickup
  );
  const canHandlePosSales = Boolean(
    normalizedPermissions?.canHandlePosSales
  );
  const deliveryEntitled = moduleEntitlements.modules.DELIVERY.entitled;
  const pickupEntitled = moduleEntitlements.modules.PICKUP.entitled;
  const posEntitled = moduleEntitlements.modules.POS.entitled;
  const deliveryAccessAvailable = canHandleHomeDelivery && deliveryEntitled;
  const pickupAccessAvailable = canHandleStorePickup && pickupEntitled;
  const posAccessAvailable = canHandlePosSales && posEntitled;

  const emptyDeliverySummary = {
    date: getIstBusinessDateString(),
    shift: 'ALL' as const,
    stops: { total: 0, pending: 0, completed: 0, delivered: 0, exceptions: 0 },
    items: { total: 0, pending: 0, delivered: 0, notDelivered: 0, cancelled: 0 },
    productTotals: [],
  };

  const [
    assignedRoutes,
    assignedActiveCustomerCount,
    assignedPausedCustomerCount,
    todayDeliverySummary,
  ] =
    profile && deliveryAccessAvailable
      ? await Promise.all([
          profile.assignedRouteIds.length > 0
            ? DeliveryRouteModel.find({
                _id: { $in: profile.assignedRouteIds },
                shopId: req.tenantShopId,
              })
                .select('routeCode routeName locality status')
                .lean()
            : Promise.resolve([]),
          CustomerModel.countDocuments({
            shopId: req.tenantShopId,
            assignedEmployeeId: profile._id,
            status: CUSTOMER_STATUS.ACTIVE,
          }),
          CustomerModel.countDocuments({
            shopId: req.tenantShopId,
            assignedEmployeeId: profile._id,
            status: CUSTOMER_STATUS.PAUSED,
          }),
          getEmployeeDeliverySummary({
            shopId: req.tenantShopId!,
            actorUserId: req.auth!.user._id,
            shift: 'ALL',
          }),
        ])
      : [[], 0, 0, emptyDeliverySummary];

  const normalizedProfile =
    profile && normalizedPermissions
      ? {
          ...profile,
          permissions: normalizedPermissions,
          operationalResponsibility,
        }
      : null;

  const todayIst = getIstBusinessDateString();
  const [ownUpcomingLeaves, tempCoverageResult, todayPickupSummary] = profile
    ? await Promise.all([
        EmployeeLeaveModel.find({
          shopId: req.tenantShopId,
          employeeId: profile._id,
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          endDateInclusive: { $gte: todayIst },
        })
          .sort({ startDate: 1 })
          .select('startDate endDateInclusive applicableShift leaveType reason status')
          .lean(),
        deliveryAccessAvailable
          ? getEmployeeTemporaryAssignments({
              shopId: req.tenantShopId!,
              actorUserId: req.auth!.user._id,
            })
          : Promise.resolve({ items: [] }),
        pickupAccessAvailable
          ? getEmployeeTodayPickupSummary({
              shopId: req.tenantShopId!,
              actorUserId: req.auth!.user._id,
              date: todayIst,
            })
          : Promise.resolve(null),
      ])
    : [[], { items: [] }, null];

  const temporaryAssignmentsUpcoming = tempCoverageResult.items;
  const temporaryAssignmentsTodayCount = temporaryAssignmentsUpcoming.filter(
    (a) => a.startDate <= todayIst && a.endDateInclusive >= todayIst
  ).length;

  // Never expose shop financial data, UPI IDs, or SaaS pricing to delivery employees.
  sendSuccess(res, {
    employee: req.auth!.user.toJSON(),
    employeeProfile: normalizedProfile,
    operationalResponsibility,
    assignedRoutes,
    assignedActiveCustomerCount,
    assignedPausedCustomerCount,
    todayDeliverySummary,
    todayPickupSummary,
    ownUpcomingLeaves: ownUpcomingLeaves.map((l) => ({
      _id: String(l._id),
      startDate: l.startDate,
      endDateInclusive: l.endDateInclusive,
      applicableShift: l.applicableShift,
      leaveType: l.leaveType,
      status: l.status,
      reason: l.reason,
    })),
    temporaryAssignmentsTodayCount,
    temporaryAssignmentsUpcoming,
    shop,
    moduleEntitlements,
    operationsAvailable: Boolean(req.subscriptionState?.canMutateBusinessData),
    deliveryAccessAvailable,
    pickupAccessAvailable,
    posAccessAvailable,
    posFeatureEnabled,
    shopPosEnabled,
    posEnabled,
    paymentCollectionAvailable: Boolean(
      allowEmployeePaymentCollection &&
        normalizedProfile?.permissions.canCollectPayment &&
        req.subscriptionState?.canMutateBusinessData
    ),
    deliveryModuleStatus: !deliveryEntitled
      ? moduleEntitlements.modules.DELIVERY.entitlementStatus
      : canHandleHomeDelivery
        ? 'ACTIVE'
        : 'RESTRICTED',
    pickupModuleStatus: !pickupEntitled
      ? moduleEntitlements.modules.PICKUP.entitlementStatus
      : canHandleStorePickup
        ? 'ACTIVE'
        : 'RESTRICTED',
    posModuleStatus: !posEntitled
      ? moduleEntitlements.modules.POS.entitlementStatus
      : !canHandlePosSales
        ? 'RESTRICTED'
        : posEnabled
          ? 'ACTIVE'
          : 'DISABLED_BY_GATE',
  });
}

function projectCustomerForEmployee(
  customer: Record<string, unknown>,
  canViewBalance: boolean,
  routeMap: Map<string, { _id: unknown; routeCode: string; routeName: string; locality: string }>
) {
  const base: Record<string, unknown> = {
    _id: customer._id,
    customerCode: customer.customerCode,
    fullName: customer.fullName,
    mobile: customer.mobile,
    whatsappNumber: customer.whatsappNumber ?? customer.mobile,
    addressLine1: customer.addressLine1,
    addressLine2: customer.addressLine2 ?? null,
    flatNumber: customer.flatNumber ?? null,
    buildingName: customer.buildingName ?? null,
    locality: customer.locality ?? null,
    landmark: customer.landmark ?? null,
    city: customer.city,
    state: customer.state,
    postalCode: customer.postalCode ?? null,
    latitude: customer.latitude ?? null,
    longitude: customer.longitude ?? null,
    deliverySequence: customer.deliverySequence ?? null,
    preferredShift: customer.preferredShift,
    deliveryInstructions: customer.deliveryInstructions ?? null,
    status: customer.status,
    route: customer.routeId
      ? routeMap.get(String(customer.routeId)) ?? null
      : null,
  };

  if (canViewBalance) {
    base.openingBalanceType = customer.openingBalanceType;
    base.openingBalancePaise = customer.openingBalancePaise;
    base.openingBalanceAsOfDate = customer.openingBalanceAsOfDate ?? null;
  }

  return base;
}

export async function listEmployeeAssignedCustomers(
  req: Request,
  res: Response
): Promise<void> {
  const profile = await EmployeeProfileModel.findOne({
    userId: req.auth!.user._id,
    shopId: req.tenantShopId,
  }).lean();

  const permissions = profile ? normalizeEmployeePermissions(profile.permissions) : null;

  if (
    !profile ||
    profile.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE
  ) {
    sendSuccess(res, {
      items: [],
      pagination: { page: 1, limit: 50, total: 0, totalPages: 1 },
    });
    return;
  }

  if (!permissions?.canViewAssignedCustomers) {
    throw new AppError(
      403,
      'PERMISSION_DENIED',
      'You do not have permission to view assigned customers.'
    );
  }

  const rawQuery = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as Record<string, unknown>;

  const filter: Record<string, unknown> = {
    shopId: req.tenantShopId,
    assignedEmployeeId: profile._id,
    status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
  };

  if (typeof rawQuery.routeId === 'string' && rawQuery.routeId) {
    filter.routeId = rawQuery.routeId;
  }
  if (
    typeof rawQuery.shift === 'string' &&
    rawQuery.shift &&
    rawQuery.shift !== 'ALL'
  ) {
    filter.preferredShift = rawQuery.shift;
  }
  if (typeof rawQuery.search === 'string' && rawQuery.search.trim()) {
    const term = rawQuery.search.trim();
    const safeRegex = new RegExp(escapeRegex(term), 'i');
    const digits = normalizeMobile(term);
    const orList: Record<string, unknown>[] = [
      { fullName: safeRegex },
      { customerCode: safeRegex },
      { locality: safeRegex },
      { addressLine1: safeRegex },
      { flatNumber: safeRegex },
      { buildingName: safeRegex },
      { mobile: safeRegex },
    ];
    if (digits.length >= 4) {
      orList.push({ mobile: new RegExp(escapeRegex(digits), 'i') });
    }
    filter.$or = orList;
  }

  const page = rawQuery.page ? Math.max(1, Number(rawQuery.page)) : 1;
  const limit = rawQuery.limit
    ? Math.min(100, Math.max(1, Number(rawQuery.limit)))
    : 50;
  const skip = (page - 1) * limit;

  const [customers, total, routes] = await Promise.all([
    CustomerModel.find(filter)
      .sort({ deliverySequence: 1, customerCode: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    CustomerModel.countDocuments(filter),
    DeliveryRouteModel.find({ shopId: req.tenantShopId })
      .select('_id routeCode routeName locality')
      .lean(),
  ]);

  const routeMap = new Map(routes.map((r) => [String(r._id), r]));
  const canViewBalance = Boolean(
    permissions.canViewAssignedCustomerBalance
  );

  // Attach non-financial recurring subscription summaries for each customer card
  const customerIds = customers.map((c) => c._id);
  const subs =
    customerIds.length > 0
      ? await CustomerSubscriptionModel.find({
          shopId: req.tenantShopId,
          customerId: { $in: customerIds },
          status: {
            $in: [
              CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
              CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
            ],
          },
        })
          .sort({ subscriptionCode: 1 })
          .lean()
      : [];

  const subIds = subs.map((s) => s._id);
  const [subRevisions, products] =
    subIds.length > 0
      ? await Promise.all([
          CustomerSubscriptionRevisionModel.find({
            shopId: req.tenantShopId,
            subscriptionId: { $in: subIds },
          })
            .sort({ revisionNumber: 1 })
            .lean(),
          ProductModel.find({
            shopId: req.tenantShopId,
            _id: { $in: subs.map((s) => s.productId) },
          })
            .select('_id productCode name baseUnit displayUnit category')
            .lean(),
        ])
      : [[], []];

  const todayIst = getIstBusinessDateString();
  const productMap = new Map(products.map((p) => [String(p._id), p]));
  const revsBySub = new Map<string, typeof subRevisions>();
  for (const r of subRevisions) {
    const k = String(r.subscriptionId);
    const list = revsBySub.get(k) ?? [];
    list.push(r);
    revsBySub.set(k, list);
  }
  const subsByCust = new Map<string, Array<Record<string, unknown>>>();
  for (const s of subs) {
    const subRevs = revsBySub.get(String(s._id)) ?? [];
    const currentRev =
      findRevisionCoveringDate(subRevs, todayIst) ??
      subRevs[subRevs.length - 1] ??
      null;
    const prod = productMap.get(String(s.productId));
    if (!prod || !currentRev) continue;

    // Strictly omit all pricing fields for employees
    const summary = {
      _id: s._id,
      subscriptionCode: s.subscriptionCode,
      status: s.status,
      deliveryShift: currentRev.deliveryShift,
      quantityBase: currentRev.quantityBase,
      frequency: currentRev.frequency,
      selectedWeekdays: currentRev.selectedWeekdays,
      intervalDays: currentRev.intervalDays ?? null,
      product: {
        _id: prod._id,
        productCode: prod.productCode,
        name: prod.name,
        category: prod.category,
        baseUnit: prod.baseUnit,
        displayUnit: prod.displayUnit,
      },
    };
    const ck = String(s.customerId);
    const list = subsByCust.get(ck) ?? [];
    list.push(summary);
    subsByCust.set(ck, list);
  }

  sendSuccess(res, {
    items: customers.map((c) => ({
      ...projectCustomerForEmployee(
        c as unknown as Record<string, unknown>,
        canViewBalance,
        routeMap
      ),
      subscriptions: subsByCust.get(String(c._id)) ?? [],
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function getEmployeeAssignedCustomerDetail(
  req: Request,
  res: Response
): Promise<void> {
  const profile = await EmployeeProfileModel.findOne({
    userId: req.auth!.user._id,
    shopId: req.tenantShopId,
  }).lean();

  const permissions = profile ? normalizeEmployeePermissions(profile.permissions) : null;

  if (
    !profile ||
    profile.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE ||
    !permissions?.canViewAssignedCustomers
  ) {
    throw new AppError(
      403,
      'PERMISSION_DENIED',
      'You do not have permission to view assigned customer details.'
    );
  }

  const customer = await CustomerModel.findOne({
    _id: req.params.id,
    shopId: req.tenantShopId,
    assignedEmployeeId: profile._id,
    status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
  }).lean();

  if (!customer) {
    throw new AppError(
      404,
      'ASSIGNED_CUSTOMER_NOT_FOUND',
      'Assigned customer not found.'
    );
  }

  const routes = customer.routeId
    ? await DeliveryRouteModel.find({
        _id: customer.routeId,
        shopId: req.tenantShopId,
      })
        .select('_id routeCode routeName locality')
        .lean()
    : [];
  const routeMap = new Map(routes.map((r) => [String(r._id), r]));

  sendSuccess(res, {
    customer: projectCustomerForEmployee(
      customer as unknown as Record<string, unknown>,
      Boolean(permissions.canViewAssignedCustomerBalance),
      routeMap
    ),
  });
}

export async function getEmployeeCustomerSubscriptions(
  req: Request,
  res: Response
): Promise<void> {
  const profile = await EmployeeProfileModel.findOne({
    userId: req.auth!.user._id,
    shopId: req.tenantShopId,
  }).lean();

  const permissions = profile ? normalizeEmployeePermissions(profile.permissions) : null;

  if (
    !profile ||
    profile.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE ||
    !permissions?.canViewAssignedCustomers
  ) {
    throw new AppError(
      403,
      'PERMISSION_DENIED',
      'You do not have permission to view assigned customer subscriptions.'
    );
  }

  const customer = await CustomerModel.findOne({
    _id: req.params.id,
    shopId: req.tenantShopId,
    assignedEmployeeId: profile._id,
    status: { $in: [CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.PAUSED] },
  })
    .select('_id customerCode fullName status preferredShift addressLine1 locality')
    .lean();

  if (!customer) {
    throw new AppError(
      404,
      'ASSIGNED_CUSTOMER_NOT_FOUND',
      'Assigned customer not found.'
    );
  }

  const subscriptions = await CustomerSubscriptionModel.find({
    shopId: req.tenantShopId,
    customerId: customer._id,
  })
    .sort({ status: 1, subscriptionCode: 1 })
    .lean();

  if (subscriptions.length === 0) {
    sendSuccess(res, { customer, items: [] });
    return;
  }

  const [revisions, products] = await Promise.all([
    CustomerSubscriptionRevisionModel.find({
      shopId: req.tenantShopId,
      subscriptionId: { $in: subscriptions.map((s) => s._id) },
    })
      .sort({ revisionNumber: 1 })
      .lean(),
    ProductModel.find({
      shopId: req.tenantShopId,
      _id: { $in: subscriptions.map((s) => s.productId) },
    })
      .select('_id productCode name category baseUnit displayUnit status')
      .lean(),
  ]);

  const todayIst = getIstBusinessDateString();
  const productMap = new Map(products.map((p) => [String(p._id), p]));
  const revsBySub = new Map<string, typeof revisions>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revsBySub.get(k) ?? [];
    list.push(r);
    revsBySub.set(k, list);
  }

  // Strictly omit pricingMode, fixedPricePaise, standard rate, and estimated charges.
  const items = subscriptions.map((sub) => {
    const subRevs = revsBySub.get(String(sub._id)) ?? [];
    const currentRev =
      findRevisionCoveringDate(subRevs, todayIst) ??
      subRevs[subRevs.length - 1] ??
      null;
    const product = productMap.get(String(sub.productId)) ?? null;
    return {
      _id: sub._id,
      subscriptionCode: sub.subscriptionCode,
      status: sub.status,
      deliveryShift: currentRev?.deliveryShift ?? sub.deliveryShift,
      quantityBase: currentRev?.quantityBase ?? null,
      frequency: currentRev?.frequency ?? null,
      selectedWeekdays: currentRev?.selectedWeekdays ?? [],
      intervalDays: currentRev?.intervalDays ?? null,
      effectiveFromDate: currentRev?.effectiveFromDate ?? null,
      effectiveToDateExclusive: currentRev?.effectiveToDateExclusive ?? null,
      product,
    };
  });

  sendSuccess(res, { customer, items });
}

export async function getEmployeeDailyRequirements(
  req: Request,
  res: Response
): Promise<void> {
  const profile = await EmployeeProfileModel.findOne({
    userId: req.auth!.user._id,
    shopId: req.tenantShopId,
  }).lean();

  const permissions = profile ? normalizeEmployeePermissions(profile.permissions) : null;

  if (
    !profile ||
    profile.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE ||
    !permissions?.canViewAssignedCustomers
  ) {
    throw new AppError(
      403,
      'PERMISSION_DENIED',
      'You do not have permission to view daily delivery requirements.'
    );
  }

  const rawQuery = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as { date?: string };

  // includePricing is always false for employees
  const forecast = await getDailyRequirementsForecast(
    req.tenantShopId!,
    rawQuery.date,
    {
      employeeProfileId: profile._id,
      includePricing: false,
    }
  );

  sendSuccess(res, forecast);
}

export async function getEmployeeOwnLeavesHandler(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getEmployeeOwnLeaves({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
  });
  sendSuccess(res, result);
}

export async function getEmployeeTemporaryAssignmentsHandler(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getEmployeeTemporaryAssignments({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
  });
  sendSuccess(res, result);
}

/**
 * Phase 8.13.1 foundation endpoint guarded by requireStorePickupAccess().
 * Returns only the authenticated employee's tenant-scoped pickup capabilities
 * with zero pricing, invoice, or financial data. Actual pickup queue and
 * confirmation workflows will be mounted alongside this route in Phase 8.13.2.
 */
export async function getEmployeePickupCapabilitiesHandler(
  req: Request,
  res: Response
): Promise<void> {
  const ctx = req.employeeContext!;
  sendSuccess(res, {
    shopId: String(ctx.shopId),
    employeeProfileId: String(ctx.profileId),
    employeeCode: ctx.employeeCode,
    employeeName: ctx.fullName,
    operationalResponsibility: ctx.responsibility,
    permissions: extractStorePickupPermissions(ctx.permissions),
    operationsAvailable: Boolean(req.subscriptionState?.canMutateBusinessData),
    invoiceLockEnforced: true,
    auditActions: Object.values(PICKUP_AUDIT_ACTIONS),
    pickupModuleStatus: 'ACTIVE',
  });
}



