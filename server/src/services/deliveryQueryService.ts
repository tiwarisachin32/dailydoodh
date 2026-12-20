import mongoose, { type Types } from 'mongoose';
import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_STATUS,
  DELIVERY_RATE_STATUS,
  DELIVERY_STOP_STATUS,
  DELIVERY_UNDO_WINDOW_MINUTES,
  EMPLOYEE_PROFILE_STATUS,
  FULFILMENT_MODES,
  OPERATIONAL_EXCEPTION_STATUS,
  PICKUP_ITEM_STATUS,
  PICKUP_STOP_STATUS,
  PRODUCT_DISPLAY_UNITS,
  PRODUCT_STATUS,
  TEMPORARY_ASSIGNMENT_STATUS,
  type ProductBaseUnit,
  type ProductDisplayUnit,
  type SubscriptionDeliveryShift,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryEventModel } from '../models/DeliveryEvent.ts';
import { DeliveryItemModel, type IDeliveryItem } from '../models/DeliveryItem.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import { DeliveryStopModel } from '../models/DeliveryStop.ts';
import { EmployeeLeaveModel } from '../models/EmployeeLeave.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { ProductModel } from '../models/Product.ts';
import { ShopHolidayModel } from '../models/ShopHoliday.ts';
import { TemporaryDeliveryAssignmentModel } from '../models/TemporaryDeliveryAssignment.ts';
import { UserModel } from '../models/User.ts';
import {
  getIstBusinessDateString,
  getMonthCalendarRange,
} from '../utils/dateTime.ts';
import { isTerminalStopStatus } from '../utils/deliveryMath.ts';
import { AppError } from '../utils/errors.ts';
import { normalizeEmployeePermissions } from '../utils/permissions.ts';
import { escapeRegex, normalizeMobile } from '../utils/sanitize.ts';
import {
  doesRecurrenceMatchDate,
  findRevisionCoveringDate,
} from '../utils/scheduleMath.ts';
import {
  resolveEmployeeAssignmentForDate,
  resolvePlannedExtrasForCustomerDate,
  resolveSuppressionsForOccurrence,
} from './operationalExceptionResolutionService.ts';

function sanitizeDeliveryItemForShop(item: Record<string, unknown>) {
  return {
    _id: String(item._id),
    deliveryStopId: String(item.deliveryStopId),
    customerId: String(item.customerId),
    deliveryDate: item.deliveryDate,
    deliveryShift: item.deliveryShift,
    productId: String(item.productId),
    customerSubscriptionId: item.customerSubscriptionId
      ? String(item.customerSubscriptionId)
      : null,
    plannedExceptionId: item.plannedExceptionId
      ? String(item.plannedExceptionId)
      : null,
    quantityOverrideExceptionId: item.quantityOverrideExceptionId
      ? String(item.quantityOverrideExceptionId)
      : null,
    regularScheduledQuantityBase:
      typeof item.regularScheduledQuantityBase === 'number'
        ? item.regularScheduledQuantityBase
        : null,
    isQuantityOverride: Boolean(item.quantityOverrideExceptionId),
    isPlannedExtra: Boolean(item.plannedExceptionId),
    sourceType: item.sourceType,
    productNameSnapshot: item.productNameSnapshot,
    baseUnitSnapshot: item.baseUnitSnapshot,
    displayUnitSnapshot: item.displayUnitSnapshot,
    scheduledQuantityBase: item.scheduledQuantityBase,
    deliveredQuantityBase: item.deliveredQuantityBase,
    pricingModeSnapshot: item.pricingModeSnapshot,
    pricePaiseSnapshot: item.pricePaiseSnapshot ?? null,
    pricingQuantityBaseSnapshot: item.pricingQuantityBaseSnapshot,
    rateStatus: item.rateStatus,
    estimatedAmountPaise: item.estimatedAmountPaise ?? null,
    actualAmountPaise: item.actualAmountPaise,
    status: item.status,
    exceptionCode: item.exceptionCode ?? null,
    completionReason: item.completionReason ?? null,
    cancellationSource: item.cancellationSource ?? null,
    cancelledByExceptionId: item.cancelledByExceptionId
      ? String(item.cancelledByExceptionId)
      : null,
    cancelledByExceptionType: item.cancelledByExceptionType ?? null,
    notes: item.notes ?? null,
    version: item.version,
    deliveredAt: item.deliveredAt ?? null,
    deliveredBy: item.deliveredBy ? String(item.deliveredBy) : null,
    billingLockStatus: item.billingLockStatus,
    lockedInvoiceId: item.lockedInvoiceId ? String(item.lockedInvoiceId) : null,
    lockedAt: item.lockedAt ?? null,
  };
}

/**
 * STRICT NON-FINANCIAL PROJECTION FOR DELIVERY EMPLOYEES.
 * Never expose pricePaiseSnapshot, pricingModeSnapshot, estimatedAmountPaise,
 * actualAmountPaise, productPriceId, or any billing/monetary field.
 */
function sanitizeDeliveryItemForEmployee(
  item: Record<string, unknown>,
  opts: { actorUserId: string; canUndoOwnDelivery: boolean; nowMs: number }
) {
  const deliveredAt = item.deliveredAt
    ? new Date(String(item.deliveredAt))
    : null;
  const withinUndoWindow =
    deliveredAt !== null &&
    opts.nowMs - deliveredAt.getTime() <=
      DELIVERY_UNDO_WINDOW_MINUTES * 60 * 1000;

  const canUndo =
    opts.canUndoOwnDelivery &&
    item.status !== DELIVERY_ITEM_STATUS.PENDING &&
    item.billingLockStatus !== DELIVERY_BILLING_LOCK_STATUS.LOCKED &&
    String(item.deliveredBy ?? '') === opts.actorUserId &&
    withinUndoWindow;

  return {
    _id: String(item._id),
    deliveryStopId: String(item.deliveryStopId),
    customerId: String(item.customerId),
    deliveryDate: item.deliveryDate,
    deliveryShift: item.deliveryShift,
    productId: String(item.productId),
    sourceType: item.sourceType,
    isQuantityOverride: Boolean(item.quantityOverrideExceptionId),
    isPlannedExtra: Boolean(item.plannedExceptionId),
    regularScheduledQuantityBase:
      typeof item.regularScheduledQuantityBase === 'number'
        ? item.regularScheduledQuantityBase
        : null,
    productNameSnapshot: item.productNameSnapshot,
    baseUnitSnapshot: item.baseUnitSnapshot,
    displayUnitSnapshot: item.displayUnitSnapshot,
    scheduledQuantityBase: item.scheduledQuantityBase,
    deliveredQuantityBase: item.deliveredQuantityBase,
    rateUnavailable: item.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE,
    status: item.status,
    exceptionCode: item.exceptionCode ?? null,
    completionReason: item.completionReason ?? null,
    notes: item.notes ?? null,
    version: item.version,
    deliveredAt: item.deliveredAt ?? null,
    canUndo,
  };
}

function sortStopsByRouteAndSequence<
  T extends {
    deliverySequence?: number | null;
    customerNameSnapshot: string;
    deliveryShift: string;
  },
>(stops: T[]): T[] {
  return [...stops].sort((a, b) => {
    const seqA = a.deliverySequence ?? Number.MAX_SAFE_INTEGER;
    const seqB = b.deliverySequence ?? Number.MAX_SAFE_INTEGER;
    if (seqA !== seqB) return seqA - seqB;
    const nameCmp = a.customerNameSnapshot.localeCompare(b.customerNameSnapshot);
    if (nameCmp !== 0) return nameCmp;
    return a.deliveryShift.localeCompare(b.deliveryShift);
  });
}

async function loadStopLookups(params: {
  shopId: Types.ObjectId | string;
  stops: Array<Record<string, unknown>>;
}) {
  const empIds = Array.from(
    new Set(
      params.stops
        .map((s) => (s.assignedEmployeeId ? String(s.assignedEmployeeId) : null))
        .filter((v): v is string => Boolean(v))
    )
  ).map((id) => new mongoose.Types.ObjectId(id));

  const routeIds = Array.from(
    new Set(
      params.stops
        .map((s) => (s.routeId ? String(s.routeId) : null))
        .filter((v): v is string => Boolean(v))
    )
  ).map((id) => new mongoose.Types.ObjectId(id));

  const customerIds = Array.from(
    new Set(params.stops.map((s) => String(s.customerId)))
  ).map((id) => new mongoose.Types.ObjectId(id));

  const [employees, routes, customers] = await Promise.all([
    empIds.length > 0
      ? EmployeeProfileModel.find({ shopId: params.shopId, _id: { $in: empIds } })
          .select('_id employeeCode userId status')
          .populate('userId', 'fullName mobile')
          .lean()
      : Promise.resolve([]),
    routeIds.length > 0
      ? DeliveryRouteModel.find({ shopId: params.shopId, _id: { $in: routeIds } })
          .select('_id routeCode routeName locality')
          .lean()
      : Promise.resolve([]),
    customerIds.length > 0
      ? CustomerModel.find({ shopId: params.shopId, _id: { $in: customerIds } })
          .select('_id customerCode latitude longitude status')
          .lean()
      : Promise.resolve([]),
  ]);

  const employeeMap = new Map(
    employees.map((e) => {
      const userObj = e.userId as unknown as {
        fullName?: string;
        mobile?: string;
      } | null;
      return [
        String(e._id),
        {
          _id: String(e._id),
          employeeCode: e.employeeCode,
          fullName: userObj?.fullName ?? e.employeeCode,
          mobile: userObj?.mobile ?? null,
          status: e.status,
        },
      ] as const;
    })
  );

  const routeMap = new Map(
    routes.map((r) => [
      String(r._id),
      {
        _id: String(r._id),
        routeCode: r.routeCode,
        routeName: r.routeName,
        locality: r.locality,
      },
    ] as const)
  );

  const customerMap = new Map(
    customers.map((c) => [
      String(c._id),
      {
        _id: String(c._id),
        customerCode: c.customerCode,
        latitude: c.latitude ?? null,
        longitude: c.longitude ?? null,
        status: c.status,
      },
    ] as const)
  );

  return { employeeMap, routeMap, customerMap };
}

export async function listShopDeliveries(params: {
  shopId: Types.ObjectId | string;
  date?: string;
  shift?: 'ALL' | SubscriptionDeliveryShift;
  employeeId?: string;
  routeId?: string;
  status?: string;
  search?: string;
  page: number;
  limit: number;
}) {
  const date = params.date?.trim() || getIstBusinessDateString();
  const filter: Record<string, unknown> = {
    shopId: params.shopId,
    deliveryDate: date,
    $and: [
      {
        $or: [
          { fulfilmentMode: { $ne: FULFILMENT_MODES.STORE_PICKUP } },
          { hasMixedFulfilment: true },
        ],
      },
    ],
  };

  if (params.shift && params.shift !== 'ALL') {
    filter.deliveryShift = params.shift;
  }
  if (params.employeeId === 'UNASSIGNED') {
    filter.assignedEmployeeId = null;
  } else if (params.employeeId && params.employeeId !== 'ALL') {
    filter.assignedEmployeeId = params.employeeId;
  }

  if (params.routeId === 'UNASSIGNED') {
    filter.routeId = null;
  } else if (params.routeId && params.routeId !== 'ALL') {
    filter.routeId = params.routeId;
  }

  if (params.status === 'PENDING') {
    filter.status = {
      $in: [
        DELIVERY_STOP_STATUS.PENDING,
        DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED,
      ],
    };
  } else if (params.status === 'COMPLETED') {
    filter.status = {
      $in: [
        DELIVERY_STOP_STATUS.DELIVERED,
        DELIVERY_STOP_STATUS.NOT_DELIVERED,
        DELIVERY_STOP_STATUS.CANCELLED,
        DELIVERY_STOP_STATUS.COMPLETED_WITH_EXCEPTIONS,
      ],
    };
  } else if (params.status && params.status !== 'ALL') {
    filter.status = params.status;
  }

  if (params.search && params.search.trim()) {
    const term = params.search.trim();
    const safeRegex = new RegExp(escapeRegex(term), 'i');
    const digits = normalizeMobile(term);
    const matchingCustomers = await CustomerModel.find({
      shopId: params.shopId,
      customerCode: safeRegex,
    })
      .select('_id')
      .lean();

    const orClauses: Record<string, unknown>[] = [
      { customerNameSnapshot: safeRegex },
      { customerMobileSnapshot: safeRegex },
      { deliveryAddressSnapshot: safeRegex },
    ];
    if (digits.length >= 4) {
      orClauses.push({
        customerMobileSnapshot: new RegExp(escapeRegex(digits), 'i'),
      });
    }
    if (matchingCustomers.length > 0) {
      orClauses.push({
        customerId: { $in: matchingCustomers.map((c) => c._id) },
      });
    }
    filter.$or = orClauses;
  }

  const allMatchingStops = await DeliveryStopModel.find(filter).lean();
  const sorted = sortStopsByRouteAndSequence(allMatchingStops);
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / params.limit));
  const skip = (params.page - 1) * params.limit;
  const pageStops = sorted.slice(skip, skip + params.limit);

  const stopIds = pageStops.map((s) => s._id);
  const [items, lookups] = await Promise.all([
    stopIds.length > 0
      ? DeliveryItemModel.find({
          shopId: params.shopId,
          deliveryStopId: { $in: stopIds },
          fulfilmentMode: { $ne: FULFILMENT_MODES.STORE_PICKUP },
        })
          .sort({ sourceType: 1, productNameSnapshot: 1, createdAt: 1 })
          .lean()
      : Promise.resolve([]),
    loadStopLookups({
      shopId: params.shopId,
      stops: pageStops as unknown as Array<Record<string, unknown>>,
    }),
  ]);

  const itemsByStop = new Map<string, ReturnType<typeof sanitizeDeliveryItemForShop>[]>();
  for (const item of items) {
    const k = String(item.deliveryStopId);
    const list = itemsByStop.get(k) ?? [];
    list.push(
      sanitizeDeliveryItemForShop(item as unknown as Record<string, unknown>)
    );
    itemsByStop.set(k, list);
  }

  const serializedStops = pageStops.map((stop) => {
    const stopItems = itemsByStop.get(String(stop._id)) ?? [];
    const hasUnresolvedRate = stopItems.some(
      (i) => i.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE
    );
    const customerMeta = lookups.customerMap.get(String(stop.customerId));

    return {
      _id: String(stop._id),
      customerId: String(stop.customerId),
      customerCode: customerMeta?.customerCode ?? null,
      customerStatus: customerMeta?.status ?? null,
      latitude: customerMeta?.latitude ?? null,
      longitude: customerMeta?.longitude ?? null,
      deliveryDate: stop.deliveryDate,
      deliveryShift: stop.deliveryShift,
      assignedEmployeeId: stop.assignedEmployeeId
        ? String(stop.assignedEmployeeId)
        : null,
      assignedEmployee: stop.assignedEmployeeId
        ? lookups.employeeMap.get(String(stop.assignedEmployeeId)) ?? null
        : null,
      temporaryAssignmentId: stop.temporaryAssignmentId
        ? String(stop.temporaryAssignmentId)
        : null,
      originalAssignedEmployeeId: stop.originalAssignedEmployeeId
        ? String(stop.originalAssignedEmployeeId)
        : null,
      isTemporaryCoverage: Boolean(stop.isTemporaryCoverage),
      routeId: stop.routeId ? String(stop.routeId) : null,
      route: stop.routeId
        ? lookups.routeMap.get(String(stop.routeId)) ?? null
        : null,
      deliverySequence: stop.deliverySequence ?? null,
      customerNameSnapshot: stop.customerNameSnapshot,
      customerMobileSnapshot: stop.customerMobileSnapshot,
      deliveryAddressSnapshot: stop.deliveryAddressSnapshot,
      deliveryInstructionsSnapshot: stop.deliveryInstructionsSnapshot ?? null,
      status: stop.status,
      version: stop.version,
      generatedAt: stop.generatedAt,
      completedAt: stop.completedAt ?? null,
      hasUnresolvedRate,
      items: stopItems,
    };
  });

  return {
    date,
    items: serializedStops,
    pagination: {
      page: params.page,
      limit: params.limit,
      total,
      totalPages,
    },
  };
}

export async function getShopDeliveryDetail(params: {
  shopId: Types.ObjectId | string;
  stopId: string;
}) {
  const stop = await DeliveryStopModel.findOne({
    _id: params.stopId,
    shopId: params.shopId,
  }).lean();
  if (!stop) {
    throw new AppError(404, 'DELIVERY_STOP_NOT_FOUND', 'Delivery stop not found.');
  }

  const [items, lookups] = await Promise.all([
    DeliveryItemModel.find({
      shopId: params.shopId,
      deliveryStopId: stop._id,
      fulfilmentMode: { $ne: FULFILMENT_MODES.STORE_PICKUP },
    })
      .sort({ sourceType: 1, productNameSnapshot: 1, createdAt: 1 })
      .lean(),
    loadStopLookups({
      shopId: params.shopId,
      stops: [stop as unknown as Record<string, unknown>],
    }),
  ]);

  const customerMeta = lookups.customerMap.get(String(stop.customerId));

  return {
    _id: String(stop._id),
    customerId: String(stop.customerId),
    customerCode: customerMeta?.customerCode ?? null,
    customerStatus: customerMeta?.status ?? null,
    latitude: customerMeta?.latitude ?? null,
    longitude: customerMeta?.longitude ?? null,
    deliveryDate: stop.deliveryDate,
    deliveryShift: stop.deliveryShift,
    assignedEmployeeId: stop.assignedEmployeeId
      ? String(stop.assignedEmployeeId)
      : null,
    assignedEmployee: stop.assignedEmployeeId
      ? lookups.employeeMap.get(String(stop.assignedEmployeeId)) ?? null
      : null,
    temporaryAssignmentId: stop.temporaryAssignmentId
      ? String(stop.temporaryAssignmentId)
      : null,
    originalAssignedEmployeeId: stop.originalAssignedEmployeeId
      ? String(stop.originalAssignedEmployeeId)
      : null,
    isTemporaryCoverage: Boolean(stop.isTemporaryCoverage),
    routeId: stop.routeId ? String(stop.routeId) : null,
    route: stop.routeId
      ? lookups.routeMap.get(String(stop.routeId)) ?? null
      : null,
    deliverySequence: stop.deliverySequence ?? null,
    customerNameSnapshot: stop.customerNameSnapshot,
    customerMobileSnapshot: stop.customerMobileSnapshot,
    deliveryAddressSnapshot: stop.deliveryAddressSnapshot,
    deliveryInstructionsSnapshot: stop.deliveryInstructionsSnapshot ?? null,
    status: stop.status,
    version: stop.version,
    generatedAt: stop.generatedAt,
    completedAt: stop.completedAt ?? null,
    items: items.map((item) =>
      sanitizeDeliveryItemForShop(item as unknown as Record<string, unknown>)
    ),
  };
}

export async function getShopDeliverySummary(params: {
  shopId: Types.ObjectId | string;
  date?: string;
  shift?: 'ALL' | SubscriptionDeliveryShift;
}) {
  const date = params.date?.trim() || getIstBusinessDateString();
  const shift = params.shift ?? 'ALL';

  const stopFilter: Record<string, unknown> = {
    shopId: params.shopId,
    deliveryDate: date,
  };
  const itemFilter: Record<string, unknown> = {
    shopId: params.shopId,
    deliveryDate: date,
  };
  if (shift !== 'ALL') {
    stopFilter.deliveryShift = shift;
    itemFilter.deliveryShift = shift;
  }

  const [stops, items] = await Promise.all([
    DeliveryStopModel.find(stopFilter)
      .select(
        'status fulfilmentMode hasMixedFulfilment pickupStatus assignedEmployeeId'
      )
      .lean(),
    DeliveryItemModel.find(itemFilter)
      .select(
        'productId productNameSnapshot baseUnitSnapshot displayUnitSnapshot fulfilmentMode sourceType status pickupStatus rateStatus scheduledQuantityBase deliveredQuantityBase extraQuantityBase estimatedAmountPaise actualAmountPaise'
      )
      .lean(),
  ]);

  const stopCounts = {
    total: 0,
    pending: 0,
    partiallyCompleted: 0,
    delivered: 0,
    notDelivered: 0,
    cancelled: 0,
    completedWithExceptions: 0,
    unassignedPending: 0,
  };

  const pickupStopCounts = {
    total: 0,
    pending: 0,
    partiallyCollected: 0,
    collected: 0,
    notCollected: 0,
    cancelled: 0,
  };

  for (const stop of stops) {
    const isHomeStop =
      stop.fulfilmentMode !== FULFILMENT_MODES.STORE_PICKUP ||
      Boolean(stop.hasMixedFulfilment);
    const isPickupStop =
      stop.fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP ||
      Boolean(stop.hasMixedFulfilment);

    if (isHomeStop) {
      stopCounts.total += 1;
      if (stop.status === DELIVERY_STOP_STATUS.PENDING) stopCounts.pending += 1;
      else if (stop.status === DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED)
        stopCounts.partiallyCompleted += 1;
      else if (stop.status === DELIVERY_STOP_STATUS.DELIVERED)
        stopCounts.delivered += 1;
      else if (stop.status === DELIVERY_STOP_STATUS.NOT_DELIVERED)
        stopCounts.notDelivered += 1;
      else if (stop.status === DELIVERY_STOP_STATUS.CANCELLED)
        stopCounts.cancelled += 1;
      else if (stop.status === DELIVERY_STOP_STATUS.COMPLETED_WITH_EXCEPTIONS)
        stopCounts.completedWithExceptions += 1;

      if (!stop.assignedEmployeeId && !isTerminalStopStatus(stop.status)) {
        stopCounts.unassignedPending += 1;
      }
    }

    if (isPickupStop) {
      pickupStopCounts.total += 1;
      const pStatus =
        stop.pickupStatus ??
        (stop.status === DELIVERY_STOP_STATUS.DELIVERED
          ? PICKUP_STOP_STATUS.COLLECTED
          : stop.status === DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED ||
              stop.status === DELIVERY_STOP_STATUS.COMPLETED_WITH_EXCEPTIONS
            ? PICKUP_STOP_STATUS.PARTIALLY_COLLECTED
            : stop.status === DELIVERY_STOP_STATUS.NOT_DELIVERED
              ? PICKUP_STOP_STATUS.NOT_COLLECTED
              : stop.status === DELIVERY_STOP_STATUS.CANCELLED
                ? PICKUP_STOP_STATUS.CANCELLED
                : PICKUP_STOP_STATUS.PENDING);
      if (pStatus === PICKUP_STOP_STATUS.PENDING) pickupStopCounts.pending += 1;
      else if (pStatus === PICKUP_STOP_STATUS.PARTIALLY_COLLECTED)
        pickupStopCounts.partiallyCollected += 1;
      else if (pStatus === PICKUP_STOP_STATUS.COLLECTED)
        pickupStopCounts.collected += 1;
      else if (pStatus === PICKUP_STOP_STATUS.NOT_COLLECTED)
        pickupStopCounts.notCollected += 1;
      else if (pStatus === PICKUP_STOP_STATUS.CANCELLED)
        pickupStopCounts.cancelled += 1;
    }
  }

  const itemCounts = {
    total: 0,
    pending: 0,
    delivered: 0,
    notDelivered: 0,
    cancelled: 0,
    extraOrders: 0,
    unresolvedRates: 0,
  };

  const pickupItemCounts = {
    total: 0,
    pending: 0,
    collected: 0,
    partiallyCollected: 0,
    notCollected: 0,
    cancelled: 0,
    extraOrders: 0,
    unresolvedRates: 0,
  };

  const quantities = {
    homeDeliveryScheduledBase: 0,
    homeDeliveryActualBase: 0,
    homeDeliveryExtraBase: 0,
    homeDeliveryNotDeliveredBase: 0,
    homeDeliveryCancelledBase: 0,
    pickupScheduledBase: 0,
    pickupActualBase: 0,
    pickupExtraIncludedBase: 0,
    pickupPartialShortfallBase: 0,
    pickupNotCollectedBase: 0,
    pickupCancelledBase: 0,
    combinedScheduledBase: 0,
    combinedActualBase: 0,
    combinedExtraIncludedBase: 0,
    combinedCancelledBase: 0,
    combinedNotCollectedOrDeliveredBase: 0,
  };

  let estimatedAmountPaiseTotal = 0;
  let actualDeliveredAmountPaiseTotal = 0;
  let storePickupEstimatedAmountPaiseTotal = 0;
  let storePickupActualCollectedAmountPaiseTotal = 0;

  const productAgg = new Map<
    string,
    {
      productId: string;
      productName: string;
      baseUnit: ProductBaseUnit;
      displayUnit: ProductDisplayUnit;
      scheduledQuantityBase: number;
      deliveredQuantityBase: number;
      pickupScheduledQuantityBase: number;
      pickupCollectedQuantityBase: number;
      combinedScheduledQuantityBase: number;
      combinedActualQuantityBase: number;
      extraQuantityBase: number;
      notDeliveredQuantityBase: number;
      notCollectedQuantityBase: number;
      cancelledQuantityBase: number;
      estimatedAmountPaise: number;
      actualAmountPaise: number;
      combinedSupplyValuePaise: number;
    }
  >();

  for (const item of items) {
    const pk = String(item.productId);
    const existing = productAgg.get(pk) ?? {
      productId: pk,
      productName: item.productNameSnapshot,
      baseUnit: item.baseUnitSnapshot,
      displayUnit: item.displayUnitSnapshot ?? PRODUCT_DISPLAY_UNITS.LITRE,
      scheduledQuantityBase: 0,
      deliveredQuantityBase: 0,
      pickupScheduledQuantityBase: 0,
      pickupCollectedQuantityBase: 0,
      combinedScheduledQuantityBase: 0,
      combinedActualQuantityBase: 0,
      extraQuantityBase: 0,
      notDeliveredQuantityBase: 0,
      notCollectedQuantityBase: 0,
      cancelledQuantityBase: 0,
      estimatedAmountPaise: 0,
      actualAmountPaise: 0,
      combinedSupplyValuePaise: 0,
    };

    const isPickupItem = item.fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP;
    const est = item.estimatedAmountPaise ?? 0;
    const isCompletedDelivered = item.status === DELIVERY_ITEM_STATUS.DELIVERED;
    const actAmt = isCompletedDelivered ? item.actualAmountPaise : 0;
    const scheduledQty = Number(item.scheduledQuantityBase ?? 0);
    const deliveredQty = isCompletedDelivered
      ? Number(item.deliveredQuantityBase ?? 0)
      : 0;

    // Extra quantities already live inside `deliveredQuantityBase` on pickup and
    // standalone EXTRA_ORDER items; never add `deliveredQty + extraQty`.
    const extraIncludedQty = isCompletedDelivered
      ? item.sourceType === 'EXTRA_ORDER'
        ? deliveredQty
        : Math.min(deliveredQty, Math.max(0, Number(item.extraQuantityBase ?? 0)))
      : 0;

    if (!isPickupItem) {
      itemCounts.total += 1;
      if (item.status === DELIVERY_ITEM_STATUS.PENDING) itemCounts.pending += 1;
      else if (item.status === DELIVERY_ITEM_STATUS.DELIVERED)
        itemCounts.delivered += 1;
      else if (item.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED)
        itemCounts.notDelivered += 1;
      else if (item.status === DELIVERY_ITEM_STATUS.CANCELLED)
        itemCounts.cancelled += 1;

      if (item.sourceType === 'EXTRA_ORDER') itemCounts.extraOrders += 1;
      if (item.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE)
        itemCounts.unresolvedRates += 1;

      if (item.status !== DELIVERY_ITEM_STATUS.CANCELLED) {
        estimatedAmountPaiseTotal += est;
        quantities.homeDeliveryScheduledBase += scheduledQty;
        quantities.combinedScheduledBase += scheduledQty;
        existing.scheduledQuantityBase += scheduledQty;
        existing.combinedScheduledQuantityBase += scheduledQty;
        existing.estimatedAmountPaise += est;
      } else {
        quantities.homeDeliveryCancelledBase += scheduledQty;
        quantities.combinedCancelledBase += scheduledQty;
        existing.cancelledQuantityBase += scheduledQty;
      }

      if (item.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED) {
        quantities.homeDeliveryNotDeliveredBase += scheduledQty;
        quantities.combinedNotCollectedOrDeliveredBase += scheduledQty;
        existing.notDeliveredQuantityBase += scheduledQty;
      }

      actualDeliveredAmountPaiseTotal += actAmt;
      if (isCompletedDelivered) {
        quantities.homeDeliveryActualBase += deliveredQty;
        quantities.combinedActualBase += deliveredQty;
        quantities.homeDeliveryExtraBase += extraIncludedQty;
        quantities.combinedExtraIncludedBase += extraIncludedQty;
        existing.deliveredQuantityBase += deliveredQty;
        existing.combinedActualQuantityBase += deliveredQty;
        existing.extraQuantityBase += extraIncludedQty;
        existing.actualAmountPaise += actAmt;
        existing.combinedSupplyValuePaise += actAmt;
      }
    } else {
      pickupItemCounts.total += 1;
      const resolvedPickupStatus =
        item.pickupStatus ??
        (item.status === DELIVERY_ITEM_STATUS.DELIVERED
          ? scheduledQty > 0 && deliveredQty > 0 && deliveredQty < scheduledQty
            ? PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED
            : PICKUP_ITEM_STATUS.COLLECTED
          : item.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED
            ? PICKUP_ITEM_STATUS.NOT_COLLECTED
            : item.status === DELIVERY_ITEM_STATUS.CANCELLED
              ? PICKUP_ITEM_STATUS.CANCELLED
              : PICKUP_ITEM_STATUS.PENDING);

      if (resolvedPickupStatus === PICKUP_ITEM_STATUS.PENDING)
        pickupItemCounts.pending += 1;
      else if (resolvedPickupStatus === PICKUP_ITEM_STATUS.COLLECTED)
        pickupItemCounts.collected += 1;
      else if (
        resolvedPickupStatus === PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED
      )
        pickupItemCounts.partiallyCollected += 1;
      else if (resolvedPickupStatus === PICKUP_ITEM_STATUS.NOT_COLLECTED)
        pickupItemCounts.notCollected += 1;
      else if (resolvedPickupStatus === PICKUP_ITEM_STATUS.CANCELLED)
        pickupItemCounts.cancelled += 1;

      if (item.sourceType === 'EXTRA_ORDER') pickupItemCounts.extraOrders += 1;
      if (item.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE)
        pickupItemCounts.unresolvedRates += 1;

      if (resolvedPickupStatus !== PICKUP_ITEM_STATUS.CANCELLED) {
        storePickupEstimatedAmountPaiseTotal += est;
        quantities.pickupScheduledBase += scheduledQty;
        quantities.combinedScheduledBase += scheduledQty;
        existing.pickupScheduledQuantityBase += scheduledQty;
        existing.combinedScheduledQuantityBase += scheduledQty;
        existing.estimatedAmountPaise += est;
      } else {
        quantities.pickupCancelledBase += scheduledQty;
        quantities.combinedCancelledBase += scheduledQty;
        existing.cancelledQuantityBase += scheduledQty;
      }

      if (resolvedPickupStatus === PICKUP_ITEM_STATUS.NOT_COLLECTED) {
        quantities.pickupNotCollectedBase += scheduledQty;
        quantities.combinedNotCollectedOrDeliveredBase += scheduledQty;
        existing.notCollectedQuantityBase += scheduledQty;
      } else if (
        resolvedPickupStatus === PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED
      ) {
        const shortfall = Math.max(0, scheduledQty - deliveredQty);
        quantities.pickupPartialShortfallBase += shortfall;
      }

      storePickupActualCollectedAmountPaiseTotal += actAmt;
      if (isCompletedDelivered) {
        quantities.pickupActualBase += deliveredQty;
        quantities.combinedActualBase += deliveredQty;
        quantities.pickupExtraIncludedBase += extraIncludedQty;
        quantities.combinedExtraIncludedBase += extraIncludedQty;
        existing.pickupCollectedQuantityBase += deliveredQty;
        existing.combinedActualQuantityBase += deliveredQty;
        existing.extraQuantityBase += extraIncludedQty;
        existing.combinedSupplyValuePaise += actAmt;
      }
    }

    productAgg.set(pk, existing);
  }

  return {
    date,
    shift,
    stops: stopCounts,
    items: itemCounts,
    pickup: {
      stops: pickupStopCounts,
      items: pickupItemCounts,
    },
    quantities,
    estimatedAmountPaiseTotal,
    actualDeliveredAmountPaiseTotal,
    storePickupEstimatedAmountPaiseTotal,
    storePickupActualCollectedAmountPaiseTotal,
    combinedEstimatedAmountPaiseTotal:
      estimatedAmountPaiseTotal + storePickupEstimatedAmountPaiseTotal,
    combinedSupplyValuePaiseTotal:
      actualDeliveredAmountPaiseTotal + storePickupActualCollectedAmountPaiseTotal,
    productTotals: Array.from(productAgg.values()).sort((a, b) =>
      a.productName.localeCompare(b.productName)
    ),
  };
}

export async function getDeliveryStopHistory(params: {
  shopId: Types.ObjectId | string;
  stopId: string;
}) {
  const stop = await DeliveryStopModel.findOne({
    _id: params.stopId,
    shopId: params.shopId,
  })
    .select('_id customerId deliveryDate deliveryShift customerNameSnapshot')
    .lean();
  if (!stop) {
    throw new AppError(404, 'DELIVERY_STOP_NOT_FOUND', 'Delivery stop not found.');
  }

  const events = await DeliveryEventModel.find({
    shopId: params.shopId,
    deliveryStopId: stop._id,
  })
    .sort({ createdAt: -1 })
    .lean();

  const actorIds = Array.from(
    new Set(events.map((e) => String(e.actorUserId)))
  ).map((id) => new mongoose.Types.ObjectId(id));

  const users =
    actorIds.length > 0
      ? await UserModel.find({ _id: { $in: actorIds } })
          .select('_id name role')
          .lean()
      : [];
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  return {
    stopId: String(stop._id),
    deliveryDate: stop.deliveryDate,
    deliveryShift: stop.deliveryShift,
    customerName: stop.customerNameSnapshot,
    events: events.map((ev) => {
      const actor = userMap.get(String(ev.actorUserId));
      return {
        _id: String(ev._id),
        deliveryItemId: ev.deliveryItemId ? String(ev.deliveryItemId) : null,
        eventType: ev.eventType,
        businessDate: ev.businessDate,
        actorName: actor?.name ?? 'Shop User',
        actorRole: ev.actorRole,
        previousValues: ev.previousValues ?? null,
        newValues: ev.newValues ?? null,
        reason: ev.reason ?? null,
        createdAt: ev.createdAt,
      };
    }),
  };
}

export async function getCustomerDeliveryHistory(params: {
  shopId: Types.ObjectId | string;
  customerId: string;
  month?: string;
  shift?: 'ALL' | SubscriptionDeliveryShift;
  status?: string;
}) {
  const customer = await CustomerModel.findOne({
    _id: params.customerId,
    shopId: params.shopId,
  })
    .select('_id customerCode fullName status preferredShift')
    .lean();
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const todayIst = getIstBusinessDateString();
  const month = params.month?.trim() || todayIst.slice(0, 7);
  const range = getMonthCalendarRange(month);

  const baseDateFilter = {
    $gte: range.startDate,
    $lte: range.endDate,
  };

  const summaryItemFilter: Record<string, unknown> = {
    shopId: params.shopId,
    customerId: customer._id,
    deliveryDate: baseDateFilter,
  };
  if (params.shift && params.shift !== 'ALL') {
    summaryItemFilter.deliveryShift = params.shift;
  }

  const [allMonthItems, monthEvents] = await Promise.all([
    DeliveryItemModel.find(summaryItemFilter)
      .sort({ deliveryDate: -1, deliveryShift: 1, productNameSnapshot: 1 })
      .lean(),
    DeliveryEventModel.find({
      shopId: params.shopId,
      customerId: customer._id,
      businessDate: baseDateFilter,
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  ]);

  const scheduledDates = new Set<string>();
  const deliveredDates = new Set<string>();
  const deliveredVisits = new Set<string>();

  let pendingItemsCount = 0;
  let deliveredItemsCount = 0;
  let notDeliveredItemsCount = 0;
  let cancelledItemsCount = 0;
  let totalActualAmountPaise = 0;

  const productAgg = new Map<
    string,
    {
      productId: string;
      productName: string;
      baseUnit: ProductBaseUnit;
      displayUnit: ProductDisplayUnit;
      deliveredQuantityBase: number;
      deliveredItemsCount: number;
      actualAmountPaise: number;
    }
  >();

  for (const item of allMonthItems) {
    scheduledDates.add(item.deliveryDate);
    if (item.status === DELIVERY_ITEM_STATUS.PENDING) pendingItemsCount += 1;
    else if (item.status === DELIVERY_ITEM_STATUS.DELIVERED) {
      deliveredItemsCount += 1;
      deliveredDates.add(item.deliveryDate);
      deliveredVisits.add(`${item.deliveryDate}:${item.deliveryShift}`);
      totalActualAmountPaise += item.actualAmountPaise;

      const pk = String(item.productId);
      const curr = productAgg.get(pk) ?? {
        productId: pk,
        productName: item.productNameSnapshot,
        baseUnit: item.baseUnitSnapshot,
        displayUnit: item.displayUnitSnapshot ?? PRODUCT_DISPLAY_UNITS.LITRE,
        deliveredQuantityBase: 0,
        deliveredItemsCount: 0,
        actualAmountPaise: 0,
      };
      curr.deliveredQuantityBase += item.deliveredQuantityBase;
      curr.deliveredItemsCount += 1;
      curr.actualAmountPaise += item.actualAmountPaise;
      productAgg.set(pk, curr);
    } else if (item.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED) {
      notDeliveredItemsCount += 1;
    } else if (item.status === DELIVERY_ITEM_STATUS.CANCELLED) {
      cancelledItemsCount += 1;
    }
  }

  const filteredItems =
    params.status && params.status !== 'ALL'
      ? allMonthItems.filter((i) => i.status === params.status)
      : allMonthItems;

  const actorIds = Array.from(
    new Set(monthEvents.map((e) => String(e.actorUserId)))
  ).map((id) => new mongoose.Types.ObjectId(id));
  const actors =
    actorIds.length > 0
      ? await UserModel.find({ _id: { $in: actorIds } })
          .select('_id name')
          .lean()
      : [];
  const actorMap = new Map(actors.map((u) => [String(u._id), u.name]));

  return {
    customer: {
      _id: String(customer._id),
      customerCode: customer.customerCode,
      fullName: customer.fullName,
      status: customer.status,
      preferredShift: customer.preferredShift,
    },
    month,
    daysInMonth: range.daysInMonth,
    summary: {
      scheduledCalendarDaysCount: scheduledDates.size,
      deliveredCalendarDaysCount: deliveredDates.size,
      deliveredVisitsCount: deliveredVisits.size,
      totalItemsCount: allMonthItems.length,
      pendingItemsCount,
      deliveredItemsCount,
      notDeliveredItemsCount,
      cancelledItemsCount,
      totalActualAmountPaise,
      productTotals: Array.from(productAgg.values()).sort((a, b) =>
        a.productName.localeCompare(b.productName)
      ),
    },
    items: filteredItems.map((i) =>
      sanitizeDeliveryItemForShop(i as unknown as Record<string, unknown>)
    ),
    events: monthEvents.map((ev) => ({
      _id: String(ev._id),
      deliveryStopId: String(ev.deliveryStopId),
      deliveryItemId: ev.deliveryItemId ? String(ev.deliveryItemId) : null,
      eventType: ev.eventType,
      businessDate: ev.businessDate,
      actorName: actorMap.get(String(ev.actorUserId)) ?? 'Shop User',
      actorRole: ev.actorRole,
      previousValues: ev.previousValues ?? null,
      newValues: ev.newValues ?? null,
      reason: ev.reason ?? null,
      createdAt: ev.createdAt,
    })),
  };
}

// ---------------------------------------------------------------------------
// Employee Delivery Queries (Strictly Non-Financial)
// ---------------------------------------------------------------------------

async function getActiveEmployeeProfileOrNull(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
}) {
  const profile = await EmployeeProfileModel.findOne({
    shopId: params.shopId,
    userId: params.actorUserId,
  }).lean();
  if (!profile || profile.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE) {
    return null;
  }
  return {
    profile,
    permissions: normalizeEmployeePermissions(profile.permissions),
  };
}

export async function listEmployeeDeliveries(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  shift?: 'ALL' | SubscriptionDeliveryShift;
  status?: string;
  routeId?: string;
  search?: string;
  page: number;
  limit: number;
}) {
  const todayIst = getIstBusinessDateString();
  const emp = await getActiveEmployeeProfileOrNull({
    shopId: params.shopId,
    actorUserId: params.actorUserId,
  });
  if (!emp) {
    return {
      date: todayIst,
      items: [],
      pagination: { page: params.page, limit: params.limit, total: 0, totalPages: 1 },
    };
  }

  const filter: Record<string, unknown> = {
    shopId: params.shopId,
    assignedEmployeeId: emp.profile._id,
    deliveryDate: todayIst,
    $and: [
      {
        $or: [
          { fulfilmentMode: { $ne: FULFILMENT_MODES.STORE_PICKUP } },
          { hasMixedFulfilment: true },
        ],
      },
    ],
  };

  if (params.shift && params.shift !== 'ALL') {
    filter.deliveryShift = params.shift;
  }
  if (params.routeId && params.routeId !== 'ALL') {
    filter.routeId = params.routeId;
  }

  if (params.status === 'PENDING') {
    filter.status = {
      $in: [
        DELIVERY_STOP_STATUS.PENDING,
        DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED,
      ],
    };
  } else if (params.status === 'COMPLETED') {
    filter.status = {
      $in: [
        DELIVERY_STOP_STATUS.DELIVERED,
        DELIVERY_STOP_STATUS.NOT_DELIVERED,
        DELIVERY_STOP_STATUS.CANCELLED,
        DELIVERY_STOP_STATUS.COMPLETED_WITH_EXCEPTIONS,
      ],
    };
  } else if (params.status && params.status !== 'ALL') {
    filter.status = params.status;
  }

  if (params.search && params.search.trim()) {
    const term = params.search.trim();
    const safeRegex = new RegExp(escapeRegex(term), 'i');
    const digits = normalizeMobile(term);
    const orClauses: Record<string, unknown>[] = [
      { customerNameSnapshot: safeRegex },
      { customerMobileSnapshot: safeRegex },
      { deliveryAddressSnapshot: safeRegex },
    ];
    if (digits.length >= 4) {
      orClauses.push({
        customerMobileSnapshot: new RegExp(escapeRegex(digits), 'i'),
      });
    }
    filter.$or = orClauses;
  }

  const allStops = await DeliveryStopModel.find(filter).lean();
  const sorted = sortStopsByRouteAndSequence(allStops);
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / params.limit));
  const skip = (params.page - 1) * params.limit;
  const pageStops = sorted.slice(skip, skip + params.limit);

  const stopIds = pageStops.map((s) => s._id);
  const [items, lookups] = await Promise.all([
    stopIds.length > 0
      ? DeliveryItemModel.find({
          shopId: params.shopId,
          deliveryStopId: { $in: stopIds },
          fulfilmentMode: { $ne: FULFILMENT_MODES.STORE_PICKUP },
        })
          .sort({ sourceType: 1, productNameSnapshot: 1, createdAt: 1 })
          .lean()
      : Promise.resolve([]),
    loadStopLookups({
      shopId: params.shopId,
      stops: pageStops as unknown as Array<Record<string, unknown>>,
    }),
  ]);

  const nowMs = Date.now();
  const actorUserIdStr = String(params.actorUserId);
  const itemsByStop = new Map<
    string,
    ReturnType<typeof sanitizeDeliveryItemForEmployee>[]
  >();

  for (const item of items) {
    const k = String(item.deliveryStopId);
    const list = itemsByStop.get(k) ?? [];
    list.push(
      sanitizeDeliveryItemForEmployee(
        item as unknown as Record<string, unknown>,
        {
          actorUserId: actorUserIdStr,
          canUndoOwnDelivery: emp.permissions.canUndoOwnDelivery,
          nowMs,
        }
      )
    );
    itemsByStop.set(k, list);
  }

  const serializedStops = pageStops.map((stop) => {
    const stopItems = itemsByStop.get(String(stop._id)) ?? [];
    const customerMeta = lookups.customerMap.get(String(stop.customerId));

    return {
      _id: String(stop._id),
      customerId: String(stop.customerId),
      customerCode: customerMeta?.customerCode ?? null,
      latitude: customerMeta?.latitude ?? null,
      longitude: customerMeta?.longitude ?? null,
      deliveryDate: stop.deliveryDate,
      deliveryShift: stop.deliveryShift,
      routeId: stop.routeId ? String(stop.routeId) : null,
      route: stop.routeId
        ? lookups.routeMap.get(String(stop.routeId)) ?? null
        : null,
      isTemporaryCoverage: Boolean(stop.isTemporaryCoverage),
      deliverySequence: stop.deliverySequence ?? null,
      customerNameSnapshot: stop.customerNameSnapshot,
      customerMobileSnapshot: stop.customerMobileSnapshot,
      deliveryAddressSnapshot: stop.deliveryAddressSnapshot,
      deliveryInstructionsSnapshot: stop.deliveryInstructionsSnapshot ?? null,
      status: stop.status,
      version: stop.version,
      completedAt: stop.completedAt ?? null,
      hasUnresolvedRate: stopItems.some((i) => i.rateUnavailable),
      items: stopItems,
    };
  });

  const skippedSummary = await buildEmployeeSkippedSummary({
    shopId: params.shopId,
    employeeProfileId: emp.profile._id,
    dateStr: todayIst,
    shift: params.shift ?? 'ALL',
  });

  return {
    date: todayIst,
    items: serializedStops,
    skippedSummary,
    pagination: {
      page: params.page,
      limit: params.limit,
      total,
      totalPages,
    },
  };
}

export async function getEmployeeDeliveryDetail(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  stopId: string;
}) {
  const todayIst = getIstBusinessDateString();
  const emp = await getActiveEmployeeProfileOrNull({
    shopId: params.shopId,
    actorUserId: params.actorUserId,
  });
  if (!emp) {
    throw new AppError(
      403,
      'EMPLOYEE_INACTIVE',
      'Active employee profile is required.'
    );
  }

  const stop = await DeliveryStopModel.findOne({
    _id: params.stopId,
    shopId: params.shopId,
    assignedEmployeeId: emp.profile._id,
    deliveryDate: todayIst,
  }).lean();

  if (!stop) {
    throw new AppError(
      404,
      'DELIVERY_STOP_NOT_FOUND',
      'Assigned delivery stop for today not found.'
    );
  }

  const [items, lookups] = await Promise.all([
    DeliveryItemModel.find({
      shopId: params.shopId,
      deliveryStopId: stop._id,
      fulfilmentMode: { $ne: FULFILMENT_MODES.STORE_PICKUP },
    })
      .sort({ sourceType: 1, productNameSnapshot: 1, createdAt: 1 })
      .lean(),
    loadStopLookups({
      shopId: params.shopId,
      stops: [stop as unknown as Record<string, unknown>],
    }),
  ]);

  const nowMs = Date.now();
  const actorUserIdStr = String(params.actorUserId);
  const customerMeta = lookups.customerMap.get(String(stop.customerId));

  return {
    _id: String(stop._id),
    customerId: String(stop.customerId),
    customerCode: customerMeta?.customerCode ?? null,
    latitude: customerMeta?.latitude ?? null,
    longitude: customerMeta?.longitude ?? null,
    deliveryDate: stop.deliveryDate,
    deliveryShift: stop.deliveryShift,
    routeId: stop.routeId ? String(stop.routeId) : null,
    route: stop.routeId
      ? lookups.routeMap.get(String(stop.routeId)) ?? null
      : null,
    isTemporaryCoverage: Boolean(stop.isTemporaryCoverage),
    deliverySequence: stop.deliverySequence ?? null,
    customerNameSnapshot: stop.customerNameSnapshot,
    customerMobileSnapshot: stop.customerMobileSnapshot,
    deliveryAddressSnapshot: stop.deliveryAddressSnapshot,
    deliveryInstructionsSnapshot: stop.deliveryInstructionsSnapshot ?? null,
    status: stop.status,
    version: stop.version,
    completedAt: stop.completedAt ?? null,
    items: items.map((item) =>
      sanitizeDeliveryItemForEmployee(
        item as unknown as Record<string, unknown>,
        {
          actorUserId: actorUserIdStr,
          canUndoOwnDelivery: emp.permissions.canUndoOwnDelivery,
          nowMs,
        }
      )
    ),
  };
}

async function buildEmployeeSkippedSummary(params: {
  shopId: Types.ObjectId | string;
  employeeProfileId: Types.ObjectId | string;
  dateStr: string;
  shift: 'ALL' | SubscriptionDeliveryShift;
}) {
  const [customers, holidays, leaves, tempAssignments, activeEmployees] =
    await Promise.all([
      CustomerModel.find({
        shopId: params.shopId,
        status: CUSTOMER_STATUS.ACTIVE,
      })
        .select('_id customerCode fullName assignedEmployeeId routeId')
        .lean(),
      ShopHolidayModel.find({
        shopId: params.shopId,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        startDate: { $lte: params.dateStr },
        endDateInclusive: { $gte: params.dateStr },
      })
        .select('_id holidayName startDate endDateInclusive applicableShift status reason')
        .lean(),
      EmployeeLeaveModel.find({
        shopId: params.shopId,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        startDate: { $lte: params.dateStr },
        endDateInclusive: { $gte: params.dateStr },
      })
        .select('_id employeeId startDate endDateInclusive applicableShift leaveType status reason')
        .lean(),
      TemporaryDeliveryAssignmentModel.find({
        shopId: params.shopId,
        status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
        startDate: { $lte: params.dateStr },
        endDateInclusive: { $gte: params.dateStr },
      })
        .select(
          '_id employeeLeaveId originalEmployeeId replacementEmployeeId customerId routeId startDate endDateInclusive applicableShift assignmentScope status reason'
        )
        .lean(),
      EmployeeProfileModel.find({
        shopId: params.shopId,
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
      })
        .select('_id')
        .lean(),
    ]);

  if (customers.length === 0) return [];
  const activeEmpSet = new Set(activeEmployees.map((e) => String(e._id)));
  const empIdStr = String(params.employeeProfileId);

  const custIds = customers.map((c) => c._id);
  const [subs, exceptions, products] = await Promise.all([
    CustomerSubscriptionModel.find({
      shopId: params.shopId,
      customerId: { $in: custIds },
      status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
    }).lean(),
    CustomerDeliveryExceptionModel.find({
      shopId: params.shopId,
      customerId: { $in: custIds },
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: params.dateStr },
      endDateInclusive: { $gte: params.dateStr },
    })
      .select(
        '_id customerId customerSubscriptionId productId exceptionType scopeType startDate endDateInclusive applicableShift overrideQuantityBase extraQuantityBase recurrenceMode selectedWeekdays status reason'
      )
      .lean(),
    ProductModel.find({ shopId: params.shopId, status: PRODUCT_STATUS.ACTIVE })
      .select('_id name')
      .lean(),
  ]);

  const hasPlannedExtraExceptions = exceptions.some(
    (e) => e.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT
  );
  if (subs.length === 0 && !hasPlannedExtraExceptions) return [];

  const revisions =
    subs.length > 0
      ? await CustomerSubscriptionRevisionModel.find({
          shopId: params.shopId,
          subscriptionId: { $in: subs.map((s) => s._id) },
        })
          .sort({ revisionNumber: 1 })
          .lean()
      : [];

  const custMap = new Map(customers.map((c) => [String(c._id), c]));
  const prodMap = new Map(products.map((p) => [String(p._id), p]));
  const revsBySub = new Map<string, typeof revisions>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revsBySub.get(k) ?? [];
    list.push(r);
    revsBySub.set(k, list);
  }

  const skippedRows: Array<{
    customerId: string;
    customerCode: string;
    customerName: string;
    productName: string;
    deliveryShift: SubscriptionDeliveryShift;
    operationalReason: string;
  }> = [];

  for (const sub of subs) {
    const cust = custMap.get(String(sub.customerId));
    const prod = prodMap.get(String(sub.productId));
    if (!cust || !prod) continue;
    const rev = findRevisionCoveringDate(
      revsBySub.get(String(sub._id)) ?? [],
      params.dateStr
    );
    if (!rev || rev.lifecycleStatus !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
      continue;
    }
    if (params.shift !== 'ALL' && rev.deliveryShift !== params.shift) continue;
    if (!doesRecurrenceMatchDate(rev, params.dateStr)) continue;

    const cov = resolveEmployeeAssignmentForDate({
      customer: cust,
      dateStr: params.dateStr,
      shift: rev.deliveryShift,
      leaves,
      temporaryAssignments: tempAssignments,
      activeEmployeeIdSet: activeEmpSet,
    });
    if (String(cov.effectiveEmployeeId ?? '') !== empIdStr) continue;

    const sup = resolveSuppressionsForOccurrence({
      dateStr: params.dateStr,
      shift: rev.deliveryShift,
      customerId: cust._id,
      subscriptionId: sub._id,
      productId: prod._id,
      holidays,
      customerExceptions: exceptions,
    });
    if (!sup.suppressed) continue;

    const operationalReason =
      sup.primaryReasonType === 'SHOP_HOLIDAY'
        ? `Shop Holiday (${sup.primaryReasonLabel?.replace('Shop Holiday: ', '') || 'Closed'})`
        : sup.primaryReasonType === 'VACATION'
        ? 'Customer on Vacation'
        : 'Customer Delivery Skip';

    skippedRows.push({
      customerId: String(cust._id),
      customerCode: cust.customerCode,
      customerName: cust.fullName,
      productName: prod.name,
      deliveryShift: rev.deliveryShift,
      operationalReason,
    });
  }

  if (hasPlannedExtraExceptions) {
    for (const cust of customers) {
      const extras = resolvePlannedExtrasForCustomerDate({
        dateStr: params.dateStr,
        shift: params.shift,
        customerId: cust._id,
        holidays,
        customerExceptions: exceptions,
      });
      for (const extra of extras) {
        if (!extra.suppression.suppressed) continue;
        const prod = prodMap.get(String(extra.exception.productId ?? ''));
        if (!prod) continue;

        const cov = resolveEmployeeAssignmentForDate({
          customer: cust,
          dateStr: params.dateStr,
          shift: extra.deliveryShift,
          leaves,
          temporaryAssignments: tempAssignments,
          activeEmployeeIdSet: activeEmpSet,
        });
        if (String(cov.effectiveEmployeeId ?? '') !== empIdStr) continue;

        const operationalReason =
          extra.suppression.primaryReasonType === 'SHOP_HOLIDAY'
            ? `Shop Holiday (${extra.suppression.primaryReasonLabel?.replace('Shop Holiday: ', '') || 'Closed'})`
            : extra.suppression.primaryReasonType === 'VACATION'
            ? 'Customer on Vacation'
            : 'Customer Delivery Skip';

        skippedRows.push({
          customerId: String(cust._id),
          customerCode: cust.customerCode,
          customerName: cust.fullName,
          productName: `${prod.name} (Planned Extra)`,
          deliveryShift: extra.deliveryShift,
          operationalReason,
        });
      }
    }
  }

  return skippedRows;
}

export async function getEmployeeDeliverySummary(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  shift?: 'ALL' | SubscriptionDeliveryShift;
}) {
  const todayIst = getIstBusinessDateString();
  const shift = params.shift ?? 'ALL';
  const emp = await getActiveEmployeeProfileOrNull({
    shopId: params.shopId,
    actorUserId: params.actorUserId,
  });

  if (!emp) {
    return {
      date: todayIst,
      shift,
      stops: {
        total: 0,
        pending: 0,
        completed: 0,
        delivered: 0,
        exceptions: 0,
      },
      items: {
        total: 0,
        pending: 0,
        delivered: 0,
        notDelivered: 0,
        cancelled: 0,
      },
      productTotals: [],
    };
  }

  const stopFilter: Record<string, unknown> = {
    shopId: params.shopId,
    assignedEmployeeId: emp.profile._id,
    deliveryDate: todayIst,
    $or: [
      { fulfilmentMode: { $ne: FULFILMENT_MODES.STORE_PICKUP } },
      { hasMixedFulfilment: true },
    ],
  };
  if (shift !== 'ALL') {
    stopFilter.deliveryShift = shift;
  }

  const stops = await DeliveryStopModel.find(stopFilter).lean();
  const stopIds = stops.map((s) => s._id);
  const items: IDeliveryItem[] =
    stopIds.length > 0
      ? ((await DeliveryItemModel.find({
          shopId: params.shopId,
          deliveryStopId: { $in: stopIds },
          fulfilmentMode: { $ne: FULFILMENT_MODES.STORE_PICKUP },
        }).lean()) as unknown as IDeliveryItem[])
      : [];

  let pendingStops = 0;
  let completedStops = 0;
  let deliveredStops = 0;
  let exceptionStops = 0;

  for (const s of stops) {
    if (!isTerminalStopStatus(s.status)) {
      pendingStops += 1;
    } else {
      completedStops += 1;
      if (s.status === DELIVERY_STOP_STATUS.DELIVERED) deliveredStops += 1;
      else exceptionStops += 1;
    }
  }

  let pendingItems = 0;
  let deliveredItems = 0;
  let notDeliveredItems = 0;
  let cancelledItems = 0;

  const productAgg = new Map<
    string,
    {
      productId: string;
      productName: string;
      baseUnit: ProductBaseUnit;
      displayUnit: ProductDisplayUnit;
      scheduledQuantityBase: number;
      deliveredQuantityBase: number;
    }
  >();

  for (const item of items) {
    if (item.status === DELIVERY_ITEM_STATUS.PENDING) pendingItems += 1;
    else if (item.status === DELIVERY_ITEM_STATUS.DELIVERED)
      deliveredItems += 1;
    else if (item.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED)
      notDeliveredItems += 1;
    else if (item.status === DELIVERY_ITEM_STATUS.CANCELLED)
      cancelledItems += 1;

    const pk = String(item.productId);
    const curr = productAgg.get(pk) ?? {
      productId: pk,
      productName: item.productNameSnapshot,
      baseUnit: item.baseUnitSnapshot,
      displayUnit: item.displayUnitSnapshot ?? PRODUCT_DISPLAY_UNITS.LITRE,
      scheduledQuantityBase: 0,
      deliveredQuantityBase: 0,
    };
    if (item.status !== DELIVERY_ITEM_STATUS.CANCELLED) {
      curr.scheduledQuantityBase += item.scheduledQuantityBase;
    }
    if (item.status === DELIVERY_ITEM_STATUS.DELIVERED) {
      curr.deliveredQuantityBase += item.deliveredQuantityBase;
    }
    productAgg.set(pk, curr);
  }

  // Strictly NO financial totals or prices
  return {
    date: todayIst,
    shift,
    stops: {
      total: stops.length,
      pending: pendingStops,
      completed: completedStops,
      delivered: deliveredStops,
      exceptions: exceptionStops,
    },
    items: {
      total: items.length,
      pending: pendingItems,
      delivered: deliveredItems,
      notDelivered: notDeliveredItems,
      cancelled: cancelledItems,
    },
    productTotals: Array.from(productAgg.values()).sort((a, b) =>
      a.productName.localeCompare(b.productName)
    ),
  };
}
