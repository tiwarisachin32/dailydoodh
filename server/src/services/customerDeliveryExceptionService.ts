import mongoose, { type ClientSession, type Types } from 'mongoose';
import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  EXCEPTION_SCOPE_TYPES,
  EXTRA_RECURRENCE_MODES,
  FULFILMENT_MODES,
  MAX_EXCEPTION_RANGE_DAYS,
  OPERATIONAL_EVENT_ENTITY_TYPES,
  OPERATIONAL_EVENT_TYPES,
  OPERATIONAL_EXCEPTION_STATUS,
  PLATFORM_MODULES,
  PRODUCT_PRICE_STATUS,
  PRODUCT_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_PRICING_MODES,
  USER_ROLES,
  type CustomerDeliveryExceptionType,
  type ExceptionApplicableShift,
  type ExceptionScopeType,
  type ExtraRecurrenceMode,
  type FulfilmentMode,
  type UserRole,
  type WeekdayName,
} from '../constants/domain.ts';
import { env } from '../config/env.ts';
import { isConcreteFulfilmentMode } from '../utils/fulfilmentResolver.ts';
import { isStorePickupSubscriptionActivationAllowed } from '../utils/pickupMath.ts';
import { validateHomeDeliveryReadinessForRange } from './fulfilmentSwitchService.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import { CustomerStatusHistoryModel } from '../models/CustomerStatusHistory.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { OperationalExceptionEventModel } from '../models/OperationalExceptionEvent.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopHolidayModel } from '../models/ShopHoliday.ts';
import {
  addDaysToBusinessDate,
  getIstBusinessDateString,
  getWeekdayForBusinessDate,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  calculateLineAmountPaise,
  doesRecurrenceMatchDate,
  findRevisionCoveringDate,
  resolveCustomerEligibilityOnDate,
  resolveEffectiveProductPrice,
  validateQuantityBaseForProduct,
} from '../utils/scheduleMath.ts';
import { reconcileDailyDeliveriesInSession } from './deliveryGenerationService.ts';
import {
  checkIdempotentReplay,
  saveIdempotentResponse,
} from './deliveryIdempotencyService.ts';
import { recordOperationalEvent } from './operationalAuditService.ts';
import {
  computeNextEligibleDeliveryDate,
  deriveOperationalDisplayState,
  doDateRangesOverlap,
  doShiftsOverlap,
  resolveQuantityOverrideForOccurrence,
  resolveSuppressionsForOccurrence,
  shiftMatchesApplicableShift,
  type CustomerExceptionLike,
} from './operationalExceptionResolutionService.ts';
import { assertBillingPeriodsOpenForDateRange } from './financialCoreService.ts';
import { assertShopModuleEntitlement } from './moduleEntitlementService.ts';
import { runCapacityTransaction } from './shopCounterService.ts';

async function assertNoLockedDeliveriesInExceptionRange(params: {
  shopId: Types.ObjectId | string;
  customerId: Types.ObjectId | string;
  startDate: string;
  endDateInclusive: string;
  session?: ClientSession;
}) {
  if (params.startDate > params.endDateInclusive) return;
  const lockedCount = await DeliveryItemModel.countDocuments({
    shopId: params.shopId,
    customerId: params.customerId,
    deliveryDate: { $gte: params.startDate, $lte: params.endDateInclusive },
    billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.LOCKED,
  }).session(params.session ?? null);

  if (lockedCount > 0) {
    throw new AppError(
      409,
      'DELIVERY_BILLING_LOCKED',
      'Cannot modify or cancel an operational exception affecting already billed and locked deliveries.'
    );
  }
}

function enumerateDateRange(startDate: string, endDateInclusive: string): string[] {
  const dates: string[] = [];
  let cursor = startDate;
  while (cursor <= endDateInclusive) {
    dates.push(cursor);
    if (dates.length > MAX_EXCEPTION_RANGE_DAYS) {
      throw new AppError(
        400,
        'EXCEPTION_RANGE_TOO_LONG',
        `Exception date range cannot exceed ${MAX_EXCEPTION_RANGE_DAYS} days.`
      );
    }
    cursor = addDaysToBusinessDate(cursor, 1);
  }
  return dates;
}

function validateExceptionDates(params: {
  startDate: string;
  endDateInclusive: string;
  todayIst: string;
  allowPastStart?: boolean;
}) {
  if (
    !isValidBusinessDateString(params.startDate) ||
    !isValidBusinessDateString(params.endDateInclusive)
  ) {
    throw new AppError(
      400,
      'INVALID_BUSINESS_DATE',
      'Start and end dates must be valid YYYY-MM-DD calendar dates.'
    );
  }
  if (params.endDateInclusive < params.startDate) {
    throw new AppError(
      400,
      'INVALID_DATE_RANGE',
      'End date must be on or after the start date.'
    );
  }
  if (!params.allowPastStart && params.startDate < params.todayIst) {
    throw new AppError(
      400,
      'PAST_EXCEPTION_NOT_ALLOWED',
      'New operational exceptions must start today or on a future date.'
    );
  }
  return enumerateDateRange(params.startDate, params.endDateInclusive);
}

async function lockCustomerForExceptionMutation(
  shopId: Types.ObjectId | string,
  customerId: Types.ObjectId | string,
  session?: ClientSession
) {
  const existing = await CustomerModel.findOne({
    _id: customerId,
    shopId,
  }).session(session ?? null);
  if (!existing) {
    return null;
  }
  const nextVer =
    typeof existing.exceptionLockVersion === 'number' &&
    Number.isFinite(existing.exceptionLockVersion) &&
    existing.exceptionLockVersion >= 0
      ? Math.trunc(existing.exceptionLockVersion) + 1
      : 1;

  return CustomerModel.findOneAndUpdate(
    { _id: customerId, shopId },
    { $set: { exceptionLockVersion: nextVer } },
    { new: true, session: session ?? undefined }
  );
}

function getCreationEventType(type: CustomerDeliveryExceptionType) {
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION) {
    return OPERATIONAL_EVENT_TYPES.VACATION_CREATED;
  }
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY) {
    return OPERATIONAL_EVENT_TYPES.SKIP_CREATED;
  }
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE) {
    return OPERATIONAL_EVENT_TYPES.QUANTITY_OVERRIDE_CREATED;
  }
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE) {
    return OPERATIONAL_EVENT_TYPES.FULFILMENT_OVERRIDE_CREATED;
  }
  return OPERATIONAL_EVENT_TYPES.EXTRA_REQUIREMENT_CREATED;
}

function getUpdateEventType(type: CustomerDeliveryExceptionType) {
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION) {
    return OPERATIONAL_EVENT_TYPES.VACATION_UPDATED;
  }
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY) {
    return OPERATIONAL_EVENT_TYPES.SKIP_UPDATED;
  }
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE) {
    return OPERATIONAL_EVENT_TYPES.QUANTITY_OVERRIDE_UPDATED;
  }
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE) {
    return OPERATIONAL_EVENT_TYPES.FULFILMENT_OVERRIDE_UPDATED;
  }
  return OPERATIONAL_EVENT_TYPES.EXTRA_REQUIREMENT_UPDATED;
}

function getCancelEventType(type: CustomerDeliveryExceptionType) {
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION) {
    return OPERATIONAL_EVENT_TYPES.VACATION_CANCELLED;
  }
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY) {
    return OPERATIONAL_EVENT_TYPES.SKIP_CANCELLED;
  }
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE) {
    return OPERATIONAL_EVENT_TYPES.QUANTITY_OVERRIDE_CANCELLED;
  }
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE) {
    return OPERATIONAL_EVENT_TYPES.FULFILMENT_OVERRIDE_CANCELLED;
  }
  return OPERATIONAL_EVENT_TYPES.EXTRA_REQUIREMENT_CANCELLED;
}

function getEndEarlyEventType(type: CustomerDeliveryExceptionType) {
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION) {
    return OPERATIONAL_EVENT_TYPES.VACATION_ENDED_EARLY;
  }
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE) {
    return OPERATIONAL_EVENT_TYPES.QUANTITY_OVERRIDE_ENDED_EARLY;
  }
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE) {
    return OPERATIONAL_EVENT_TYPES.FULFILMENT_OVERRIDE_ENDED_EARLY;
  }
  if (type === CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT) {
    return OPERATIONAL_EVENT_TYPES.EXTRA_REQUIREMENT_ENDED_EARLY;
  }
  return OPERATIONAL_EVENT_TYPES.SKIP_CANCELLED;
}

export interface CreateCustomerDeliveryExceptionInput {
  customerId: string;
  exceptionType: CustomerDeliveryExceptionType;
  scopeType?: ExceptionScopeType;
  customerSubscriptionId?: string | null;
  productId?: string | null;
  startDate: string;
  endDateInclusive?: string;
  applicableShift?: ExceptionApplicableShift;
  overrideQuantityBase?: number | null;
  extraQuantityBase?: number | null;
  overrideFulfilmentMode?: FulfilmentMode | null;
  recurrenceMode?: ExtraRecurrenceMode | null;
  selectedWeekdays?: WeekdayName[];
  reason: string;
  notes?: string | null;
  autoReconcileToday?: boolean;
  operationId?: string;
  idempotencyKey?: string;
}

export async function getCustomerVacationStatus(
  shopId: Types.ObjectId | string,
  customerId: Types.ObjectId | string
) {
  const todayIst = getIstBusinessDateString();
  const [customer, exceptions, subscriptions, statusHistory, holidays, products] =
    await Promise.all([
      CustomerModel.findOne({ _id: customerId, shopId })
        .select('_id status')
        .lean(),
      CustomerDeliveryExceptionModel.find({
        shopId,
        customerId,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        endDateInclusive: { $gte: todayIst },
      })
        .sort({ startDate: 1 })
        .lean(),
      CustomerSubscriptionModel.find({ shopId, customerId }).lean(),
      CustomerStatusHistoryModel.find({ shopId, customerId })
        .sort({ effectiveDate: 1, changedAt: 1 })
        .lean(),
      ShopHolidayModel.find({
        shopId,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        endDateInclusive: { $gte: todayIst },
      }).lean(),
      ProductModel.find({ shopId })
        .select('_id status deactivatedAt')
        .lean(),
    ]);

  if (!customer) {
    return {
      isOnVacationToday: false,
      activeVacation: null,
      upcomingVacations: [],
      activeExceptionsCount: 0,
      nextEligibleDeliveryDate: null,
      nextEligibleDeliveryShifts: [],
    };
  }

  const subIds = subscriptions.map((s) => s._id);
  const revisions =
    subIds.length > 0
      ? await CustomerSubscriptionRevisionModel.find({
          shopId,
          subscriptionId: { $in: subIds },
        })
          .sort({ revisionNumber: 1 })
          .lean()
      : [];
  const revisionsBySub = new Map<string, typeof revisions>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revisionsBySub.get(k) ?? [];
    list.push(r);
    revisionsBySub.set(k, list);
  }
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const vacations = exceptions.filter(
    (ex) => ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION
  );
  const activeVacation =
    vacations.find(
      (v) => v.startDate <= todayIst && v.endDateInclusive >= todayIst
    ) ?? null;
  const upcomingVacations = vacations.filter((v) => v.startDate > todayIst);

  const nextResumption = computeNextEligibleDeliveryDate({
    customer,
    statusHistory,
    subscriptions,
    revisionsBySub,
    productMap,
    holidays,
    customerExceptions: exceptions,
    startFromDate: activeVacation
      ? addDaysToBusinessDate(activeVacation.endDateInclusive, 1)
      : todayIst,
    todayIst,
  });

  return {
    isOnVacationToday: Boolean(activeVacation),
    activeVacation: activeVacation
      ? {
          _id: String(activeVacation._id),
          startDate: activeVacation.startDate,
          endDateInclusive: activeVacation.endDateInclusive,
          applicableShift: activeVacation.applicableShift,
          scopeType: activeVacation.scopeType,
          reason: activeVacation.reason,
        }
      : null,
    upcomingVacations: upcomingVacations.slice(0, 5).map((v) => ({
      _id: String(v._id),
      startDate: v.startDate,
      endDateInclusive: v.endDateInclusive,
      applicableShift: v.applicableShift,
      scopeType: v.scopeType,
      reason: v.reason,
    })),
    activeExceptionsCount: exceptions.length,
    nextEligibleDeliveryDate: nextResumption.nextEligibleDate,
    nextEligibleDeliveryShifts: nextResumption.shifts,
  };
}

export async function listCustomerExceptions(
  shopId: Types.ObjectId | string,
  customerId: string,
  query: {
    exceptionType?: 'ALL' | CustomerDeliveryExceptionType;
    status?: 'ALL' | 'SCHEDULED' | 'CANCELLED';
  }
) {
  const customer = await CustomerModel.findOne({ _id: customerId, shopId })
    .select('_id customerCode fullName status preferredShift')
    .lean();
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const filter: Record<string, unknown> = {
    shopId,
    customerId: customer._id,
  };
  if (query.exceptionType && query.exceptionType !== 'ALL') {
    filter.exceptionType = query.exceptionType;
  }
  if (query.status && query.status !== 'ALL') {
    filter.status = query.status;
  }

  const todayIst = getIstBusinessDateString();
  const [exceptions, subscriptions, products, statusHistory, holidays] =
    await Promise.all([
      CustomerDeliveryExceptionModel.find(filter)
        .sort({ startDate: -1, createdAt: -1 })
        .lean(),
      CustomerSubscriptionModel.find({
        shopId,
        customerId: customer._id,
      }).lean(),
      ProductModel.find({ shopId })
        .select('_id productCode name baseUnit displayUnit status deactivatedAt')
        .lean(),
      CustomerStatusHistoryModel.find({ shopId, customerId: customer._id })
        .sort({ effectiveDate: 1, changedAt: 1 })
        .lean(),
      ShopHolidayModel.find({
        shopId,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        endDateInclusive: { $gte: todayIst },
      }).lean(),
    ]);

  const subIds = subscriptions.map((s) => s._id);
  const revisions =
    subIds.length > 0
      ? await CustomerSubscriptionRevisionModel.find({
          shopId,
          subscriptionId: { $in: subIds },
        })
          .sort({ revisionNumber: 1 })
          .lean()
      : [];
  const revisionsBySub = new Map<string, typeof revisions>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revisionsBySub.get(k) ?? [];
    list.push(r);
    revisionsBySub.set(k, list);
  }
  const subMap = new Map(subscriptions.map((s) => [String(s._id), s]));
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const activeExceptions = exceptions.filter(
    (ex) => ex.status === OPERATIONAL_EXCEPTION_STATUS.SCHEDULED
  );

  const items = exceptions.map((ex) => {
    const displayState = deriveOperationalDisplayState(
      ex.status,
      ex.startDate,
      ex.endDateInclusive,
      todayIst
    );
    const sub = ex.customerSubscriptionId
      ? subMap.get(String(ex.customerSubscriptionId)) ?? null
      : null;
    const prod = ex.productId
      ? productMap.get(String(ex.productId)) ?? null
      : sub
      ? productMap.get(String(sub.productId)) ?? null
      : null;

    let nextResumptionDate: string | null = null;
    if (
      ex.status === OPERATIONAL_EXCEPTION_STATUS.SCHEDULED &&
      (ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION ||
        ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY) &&
      ex.endDateInclusive >= todayIst
    ) {
      nextResumptionDate = computeNextEligibleDeliveryDate({
        customer,
        statusHistory,
        subscriptions,
        revisionsBySub,
        productMap,
        holidays,
        customerExceptions: activeExceptions,
        startFromDate: addDaysToBusinessDate(ex.endDateInclusive, 1),
        todayIst,
      }).nextEligibleDate;
    }

    return {
      ...ex,
      _id: String(ex._id),
      customerId: String(ex.customerId),
      customerSubscriptionId: ex.customerSubscriptionId
        ? String(ex.customerSubscriptionId)
        : null,
      productId: ex.productId ? String(ex.productId) : null,
      displayState,
      nextResumptionDate,
      subscription: sub
        ? {
            _id: String(sub._id),
            subscriptionCode: sub.subscriptionCode,
            deliveryShift: sub.deliveryShift,
            status: sub.status,
          }
        : null,
      product: prod
        ? {
            _id: String(prod._id),
            productCode: prod.productCode,
            name: prod.name,
            baseUnit: prod.baseUnit,
            displayUnit: prod.displayUnit,
          }
        : null,
    };
  });

  const vacationStatus = await getCustomerVacationStatus(shopId, customer._id);

  return {
    customer,
    vacationStatus,
    items,
  };
}

export async function listShopDeliveryExceptions(
  shopId: Types.ObjectId | string,
  query: {
    customerId?: string;
    exceptionType?: 'ALL' | CustomerDeliveryExceptionType;
    status?: 'ALL' | 'SCHEDULED' | 'CANCELLED';
    fromDate?: string;
    toDate?: string;
    page: number;
    limit: number;
  }
) {
  const filter: Record<string, unknown> = { shopId };
  if (query.customerId) filter.customerId = query.customerId;
  if (query.exceptionType && query.exceptionType !== 'ALL') {
    filter.exceptionType = query.exceptionType;
  }
  if (query.status && query.status !== 'ALL') {
    filter.status = query.status;
  }
  if (query.fromDate) {
    filter.endDateInclusive = { $gte: query.fromDate };
  }
  if (query.toDate) {
    filter.startDate = { $lte: query.toDate };
  }

  const total = await CustomerDeliveryExceptionModel.countDocuments(filter);
  const skip = (query.page - 1) * query.limit;
  const rows = await CustomerDeliveryExceptionModel.find(filter)
    .sort({ startDate: 1, createdAt: -1 })
    .skip(skip)
    .limit(query.limit)
    .lean();

  const customerIds = Array.from(
    new Set(rows.map((r) => String(r.customerId)))
  ).map((id) => new mongoose.Types.ObjectId(id));
  const productIds = Array.from(
    new Set(
      rows
        .map((r) => (r.productId ? String(r.productId) : null))
        .filter((v): v is string => Boolean(v))
    )
  ).map((id) => new mongoose.Types.ObjectId(id));

  const [customers, products] = await Promise.all([
    customerIds.length > 0
      ? CustomerModel.find({ shopId, _id: { $in: customerIds } })
          .select('_id customerCode fullName status')
          .lean()
      : Promise.resolve([]),
    productIds.length > 0
      ? ProductModel.find({ shopId, _id: { $in: productIds } })
          .select('_id productCode name baseUnit displayUnit')
          .lean()
      : Promise.resolve([]),
  ]);

  const custMap = new Map(customers.map((c) => [String(c._id), c] as const));
  const prodMap = new Map(products.map((p) => [String(p._id), p] as const));
  const todayIst = getIstBusinessDateString();

  return {
    items: rows.map((r) => ({
      ...r,
      _id: String(r._id),
      customerId: String(r.customerId),
      displayState: deriveOperationalDisplayState(
        r.status,
        r.startDate,
        r.endDateInclusive,
        todayIst
      ),
      customer: custMap.get(String(r.customerId)) ?? null,
      product: r.productId ? prodMap.get(String(r.productId)) ?? null : null,
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getDeliveryExceptionDetail(
  shopId: Types.ObjectId | string,
  exceptionId: string
) {
  const ex = await CustomerDeliveryExceptionModel.findOne({
    _id: exceptionId,
    shopId,
  }).lean();
  if (!ex) {
    throw new AppError(
      404,
      'DELIVERY_EXCEPTION_NOT_FOUND',
      'Customer delivery exception not found.'
    );
  }

  const [customer, sub, prod, events] = await Promise.all([
    CustomerModel.findOne({ _id: ex.customerId, shopId })
      .select('_id customerCode fullName status preferredShift')
      .lean(),
    ex.customerSubscriptionId
      ? CustomerSubscriptionModel.findOne({
          _id: ex.customerSubscriptionId,
          shopId,
        }).lean()
      : Promise.resolve(null),
    ex.productId
      ? ProductModel.findOne({ _id: ex.productId, shopId })
          .select('_id productCode name baseUnit displayUnit')
          .lean()
      : Promise.resolve(null),
    OperationalExceptionEventModel.find({
      shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.CUSTOMER_EXCEPTION,
      entityId: ex._id,
    })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const todayIst = getIstBusinessDateString();
  return {
    exception: {
      ...ex,
      _id: String(ex._id),
      displayState: deriveOperationalDisplayState(
        ex.status,
        ex.startDate,
        ex.endDateInclusive,
        todayIst
      ),
      customer,
      subscription: sub,
      product: prod,
    },
    events,
  };
}

export async function previewCustomerDeliveryException(
  shopId: Types.ObjectId | string,
  input: Omit<CreateCustomerDeliveryExceptionInput, 'reason'> & {
    reason?: string;
    excludeExceptionId?: string;
  }
) {
  const todayIst = getIstBusinessDateString();
  const endDateInclusive =
    input.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY &&
    !input.endDateInclusive
      ? input.startDate
      : input.endDateInclusive || input.startDate;

  const dates = validateExceptionDates({
    startDate: input.startDate,
    endDateInclusive,
    todayIst,
    allowPastStart: true,
  });

  const customer = await CustomerModel.findOne({
    _id: input.customerId,
    shopId,
  }).lean();
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const scopeType =
    input.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE
      ? EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION
      : input.exceptionType ===
        CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT
      ? EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT
      : input.scopeType ?? EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS;

  const applicableShift =
    input.applicableShift ?? EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS;

  const [
    subscriptions,
    statusHistory,
    products,
    prices,
    holidays,
    existingExceptions,
    existingItems,
  ] = await Promise.all([
    CustomerSubscriptionModel.find({
      shopId,
      customerId: customer._id,
    }).lean(),
    CustomerStatusHistoryModel.find({ shopId, customerId: customer._id })
      .sort({ effectiveDate: 1, changedAt: 1 })
      .lean(),
    ProductModel.find({ shopId }).lean(),
    ProductPriceModel.find({
      shopId,
      status: PRODUCT_PRICE_STATUS.ACTIVE,
    })
      .sort({ effectiveFromDate: 1 })
      .lean(),
    ShopHolidayModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: addDaysToBusinessDate(endDateInclusive, 90) },
      endDateInclusive: { $gte: input.startDate },
    }).lean(),
    CustomerDeliveryExceptionModel.find({
      shopId,
      customerId: customer._id,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      endDateInclusive: { $gte: input.startDate },
    }).lean(),
    DeliveryItemModel.find({
      shopId,
      customerId: customer._id,
      deliveryDate: { $gte: input.startDate, $lte: endDateInclusive },
    }).lean(),
  ]);

  const filteredExisting = input.excludeExceptionId
    ? existingExceptions.filter(
        (ex) => String(ex._id) !== input.excludeExceptionId
      )
    : existingExceptions;

  const subIds = subscriptions.map((s) => s._id);
  const revisions =
    subIds.length > 0
      ? await CustomerSubscriptionRevisionModel.find({
          shopId,
          subscriptionId: { $in: subIds },
        })
          .sort({ revisionNumber: 1 })
          .lean()
      : [];

  const revisionsBySub = new Map<string, typeof revisions>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revisionsBySub.get(k) ?? [];
    list.push(r);
    revisionsBySub.set(k, list);
  }
  const productMap = new Map(products.map((p) => [String(p._id), p]));
  const pricesByProduct = new Map<string, typeof prices>();
  for (const pr of prices) {
    const k = String(pr.productId);
    const list = pricesByProduct.get(k) ?? [];
    list.push(pr);
    pricesByProduct.set(k, list);
  }

  let affectedOccurrencesCount = 0;
  let alreadySuppressedOccurrencesCount = 0;
  let expectedQuantityDeltaBase = 0;
  let estimatedChargeDeltaPaise = 0;
  let existingPendingItemsCount = 0;
  let existingProtectedCompletedItemsCount = 0;

  for (const item of existingItems) {
    if (!shiftMatchesApplicableShift(item.deliveryShift, applicableShift)) {
      continue;
    }
    if (
      scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION &&
      String(item.customerSubscriptionId ?? '') !==
        (input.customerSubscriptionId ?? '')
    ) {
      continue;
    }
    if (
      scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT &&
      String(item.productId) !== (input.productId ?? '')
    ) {
      continue;
    }
    if (
      item.status === DELIVERY_ITEM_STATUS.PENDING &&
      item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.UNLOCKED
    ) {
      existingPendingItemsCount += 1;
    } else if (
      item.status === DELIVERY_ITEM_STATUS.DELIVERED ||
      item.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED ||
      item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED
    ) {
      existingProtectedCompletedItemsCount += 1;
    }
  }

  const candidatePreviewEx: CustomerExceptionLike = {
    _id: new mongoose.Types.ObjectId(),
    customerId: customer._id,
    customerSubscriptionId: input.customerSubscriptionId
      ? new mongoose.Types.ObjectId(input.customerSubscriptionId)
      : null,
    productId: input.productId ? new mongoose.Types.ObjectId(input.productId) : null,
    exceptionType: input.exceptionType,
    scopeType,
    startDate: input.startDate,
    endDateInclusive,
    applicableShift,
    overrideQuantityBase: input.overrideQuantityBase ?? null,
    extraQuantityBase: input.extraQuantityBase ?? null,
    recurrenceMode: input.recurrenceMode ?? null,
    selectedWeekdays: input.selectedWeekdays ?? [],
    status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
    reason: input.reason?.trim() || 'Preview',
  };

  for (const dateStr of dates) {
    const elig = resolveCustomerEligibilityOnDate(statusHistory, dateStr);
    const effectiveCustStatus =
      dateStr >= todayIst && elig.status === 'UNKNOWN'
        ? customer.status
        : elig.status;
    if (effectiveCustStatus !== CUSTOMER_STATUS.ACTIVE) continue;

    if (
      input.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT
    ) {
      const targetShift =
        applicableShift === SUBSCRIPTION_DELIVERY_SHIFTS.EVENING
          ? SUBSCRIPTION_DELIVERY_SHIFTS.EVENING
          : SUBSCRIPTION_DELIVERY_SHIFTS.MORNING;
      const mode = input.recurrenceMode ?? EXTRA_RECURRENCE_MODES.SINGLE_DATE;
      const matchesDay =
        mode === EXTRA_RECURRENCE_MODES.SINGLE_DATE
          ? dateStr === input.startDate
          : mode === EXTRA_RECURRENCE_MODES.SELECTED_WEEKDAYS
          ? (input.selectedWeekdays ?? []).includes(getWeekdayForBusinessDate(dateStr))
          : true;
      if (!matchesDay || !input.productId || !input.extraQuantityBase) continue;

      const sup = resolveSuppressionsForOccurrence({
        dateStr,
        shift: targetShift,
        customerId: customer._id,
        subscriptionId: null,
        productId: input.productId,
        holidays,
        customerExceptions: filteredExisting,
      });
      if (sup.suppressed) {
        alreadySuppressedOccurrencesCount += 1;
        continue;
      }
      affectedOccurrencesCount += 1;
      expectedQuantityDeltaBase += input.extraQuantityBase;
      const resolved = resolveEffectiveProductPrice(
        pricesByProduct.get(input.productId) ?? [],
        dateStr
      );
      if (resolved) {
        estimatedChargeDeltaPaise += calculateLineAmountPaise(
          input.extraQuantityBase,
          resolved.pricePaise,
          resolved.pricingQuantityBase
        );
      }
      continue;
    }

    for (const sub of subscriptions) {
      if (
        scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION &&
        String(sub._id) !== (input.customerSubscriptionId ?? '')
      ) {
        continue;
      }
      if (
        scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT &&
        String(sub.productId) !== (input.productId ?? '')
      ) {
        continue;
      }

      const product = productMap.get(String(sub.productId));
      if (!product || product.status !== PRODUCT_STATUS.ACTIVE) continue;

      const rev = findRevisionCoveringDate(
        revisionsBySub.get(String(sub._id)) ?? [],
        dateStr
      );
      if (!rev || rev.lifecycleStatus !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
        continue;
      }
      if (!shiftMatchesApplicableShift(rev.deliveryShift, applicableShift)) {
        continue;
      }
      if (!doesRecurrenceMatchDate(rev, dateStr)) continue;

      const sup = resolveSuppressionsForOccurrence({
        dateStr,
        shift: rev.deliveryShift,
        customerId: customer._id,
        subscriptionId: sub._id,
        productId: product._id,
        holidays,
        customerExceptions: filteredExisting,
      });

      const currOverride = resolveQuantityOverrideForOccurrence({
        dateStr,
        shift: rev.deliveryShift,
        customerId: customer._id,
        subscriptionId: sub._id,
        customerExceptions: filteredExisting,
      });
      const currentQty = currOverride
        ? currOverride.overrideQuantityBase
        : rev.quantityBase;

      let pricePaise: number | null = null;
      let pricingQtyBase: number | null = null;
      if (rev.pricingMode === SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE) {
        pricePaise = rev.fixedPricePaise ?? null;
        pricingQtyBase = rev.fixedPricingQuantityBase ?? null;
      } else {
        const resolved = resolveEffectiveProductPrice(
          pricesByProduct.get(String(product._id)) ?? [],
          dateStr
        );
        if (resolved) {
          pricePaise = resolved.pricePaise;
          pricingQtyBase = resolved.pricingQuantityBase;
        }
      }

      if (
        input.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION ||
        input.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY
      ) {
        affectedOccurrencesCount += 1;
        if (sup.suppressed) {
          alreadySuppressedOccurrencesCount += 1;
          continue;
        }
        expectedQuantityDeltaBase -= currentQty;
        if (pricePaise && pricingQtyBase) {
          estimatedChargeDeltaPaise -= calculateLineAmountPaise(
            currentQty,
            pricePaise,
            pricingQtyBase
          );
        }
      } else if (
        input.exceptionType ===
          CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE &&
        input.overrideQuantityBase
      ) {
        if (sup.suppressed) {
          alreadySuppressedOccurrencesCount += 1;
          continue;
        }
        affectedOccurrencesCount += 1;
        const delta = input.overrideQuantityBase - rev.quantityBase;
        expectedQuantityDeltaBase += delta;
        if (pricePaise && pricingQtyBase) {
          const newAmt = calculateLineAmountPaise(
            input.overrideQuantityBase,
            pricePaise,
            pricingQtyBase
          );
          const oldAmt = calculateLineAmountPaise(
            rev.quantityBase,
            pricePaise,
            pricingQtyBase
          );
          estimatedChargeDeltaPaise += newAmt - oldAmt;
        }
      }
    }
  }

  const nextResumption = computeNextEligibleDeliveryDate({
    customer,
    statusHistory,
    subscriptions,
    revisionsBySub,
    productMap,
    holidays,
    customerExceptions: [...filteredExisting, candidatePreviewEx],
    startFromDate: addDaysToBusinessDate(endDateInclusive, 1),
    todayIst,
  });

  const overlappingExceptions = filteredExisting
    .filter(
      (ex) =>
        doDateRangesOverlap(
          ex.startDate,
          ex.endDateInclusive,
          input.startDate,
          endDateInclusive
        ) && doShiftsOverlap(ex.applicableShift, applicableShift)
    )
    .map((ex) => ({
      _id: String(ex._id),
      exceptionType: ex.exceptionType,
      startDate: ex.startDate,
      endDateInclusive: ex.endDateInclusive,
      applicableShift: ex.applicableShift,
      reason: ex.reason,
    }));

  return {
    startDate: input.startDate,
    endDateInclusive,
    applicableShift,
    affectedDaysCount: dates.length,
    affectedOccurrencesCount,
    alreadySuppressedOccurrencesCount,
    expectedQuantityDeltaBase,
    estimatedChargeDeltaPaise,
    existingPendingItemsCount,
    existingProtectedCompletedItemsCount,
    nextEligibleDeliveryDate: nextResumption.nextEligibleDate,
    nextEligibleDeliveryShifts: nextResumption.shifts,
    overlappingExceptions,
  };
}

export async function createCustomerDeliveryException(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  input: CreateCustomerDeliveryExceptionInput;
}) {
  const todayIst = getIstBusinessDateString();
  const { input } = params;
  const endDateInclusive =
    input.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY &&
    !input.endDateInclusive
      ? input.startDate
      : input.endDateInclusive || input.startDate;

  validateExceptionDates({
    startDate: input.startDate,
    endDateInclusive,
    todayIst,
    allowPastStart: false,
  });

  if (
    input.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY &&
    input.startDate !== endDateInclusive
  ) {
    throw new AppError(
      400,
      'SKIP_MUST_BE_SINGLE_DAY',
      'Single-day delivery skip must have the same start and end date. Use Vacation for multi-day ranges.'
    );
  }

  const applicableShift =
    input.applicableShift ?? EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS;

  let scopeType: ExceptionScopeType =
    input.scopeType ?? EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS;
  if (
    input.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE
  ) {
    scopeType = EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION;
  } else if (
    input.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT
  ) {
    scopeType = EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT;
  }

  const idempKey = input.idempotencyKey?.trim() || input.operationId?.trim();
  const payload = {
    customerId: input.customerId,
    exceptionType: input.exceptionType,
    scopeType,
    customerSubscriptionId: input.customerSubscriptionId ?? null,
    productId: input.productId ?? null,
    startDate: input.startDate,
    endDateInclusive,
    applicableShift,
    overrideQuantityBase: input.overrideQuantityBase ?? null,
    extraQuantityBase: input.extraQuantityBase ?? null,
    overrideFulfilmentMode: input.overrideFulfilmentMode ?? null,
    recurrenceMode: input.recurrenceMode ?? null,
    selectedWeekdays: input.selectedWeekdays ?? [],
    reason: input.reason.trim(),
    notes: input.notes?.trim() ?? null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CREATE_CUSTOMER_DELIVERY_EXCEPTION',
      idempotencyKey: idempKey,
      payload,
      session,
    });
    if (replay.replayed) return replay.response;

    const lockedCustomer = await lockCustomerForExceptionMutation(
      params.shopId,
      input.customerId,
      session
    );
    if (!lockedCustomer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }
    if (lockedCustomer.status === CUSTOMER_STATUS.INACTIVE) {
      throw new AppError(
        409,
        'CUSTOMER_INACTIVE',
        'Cannot schedule delivery exceptions for an INACTIVE customer.'
      );
    }

    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      input.startDate,
      endDateInclusive,
      session,
      'create a customer delivery exception'
    );

    let resolvedSubscriptionId: Types.ObjectId | null = null;
    let resolvedProductId: Types.ObjectId | null = null;
    let resolvedRecurrenceMode: ExtraRecurrenceMode | null = null;
    let resolvedSelectedWeekdays: WeekdayName[] = [];
    let resolvedOverrideQty: number | null = null;
    let resolvedExtraQty: number | null = null;
    let resolvedOverrideFulfilmentMode: FulfilmentMode | null = null;

    if (
      input.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE
    ) {
      if (!input.customerSubscriptionId) {
        throw new AppError(
          400,
          'SUBSCRIPTION_REQUIRED',
          'A customer subscription is required for a temporary quantity change.'
        );
      }
      if (
        applicableShift !== SUBSCRIPTION_DELIVERY_SHIFTS.MORNING &&
        applicableShift !== SUBSCRIPTION_DELIVERY_SHIFTS.EVENING
      ) {
        throw new AppError(
          400,
          'SINGLE_SHIFT_REQUIRED',
          'Temporary quantity changes must target MORNING or EVENING shift.'
        );
      }
      const sub = await CustomerSubscriptionModel.findOne({
        _id: input.customerSubscriptionId,
        shopId: params.shopId,
        customerId: lockedCustomer._id,
      }).session(session ?? null);
      if (!sub || sub.status === CUSTOMER_SUBSCRIPTION_STATUS.STOPPED) {
        throw new AppError(
          400,
          'SUBSCRIPTION_NOT_ELIGIBLE',
          'Active or paused subscription not found for this customer.'
        );
      }
      const product = await ProductModel.findOne({
        _id: sub.productId,
        shopId: params.shopId,
      })
        .session(session ?? null)
        .lean();
      if (!product || product.status !== PRODUCT_STATUS.ACTIVE) {
        throw new AppError(
          400,
          'PRODUCT_INACTIVE',
          'Subscription product must be active.'
        );
      }
      if (!input.overrideQuantityBase) {
        throw new AppError(
          400,
          'INVALID_QUANTITY',
          'Temporary override quantity must be a positive integer.'
        );
      }
      validateQuantityBaseForProduct(input.overrideQuantityBase, product);

      const overlappingOverrides = await CustomerDeliveryExceptionModel.find({
        shopId: params.shopId,
        customerId: lockedCustomer._id,
        customerSubscriptionId: sub._id,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        startDate: { $lte: endDateInclusive },
        endDateInclusive: { $gte: input.startDate },
      })
        .session(session ?? null)
        .lean();

      const conflicting = overlappingOverrides.find((o) =>
        doShiftsOverlap(o.applicableShift, applicableShift)
      );
      if (conflicting) {
        throw new AppError(
          409,
          'OVERLAPPING_QUANTITY_OVERRIDE',
          `An active temporary quantity change already exists from ${conflicting.startDate} to ${conflicting.endDateInclusive}. Edit or cancel it first.`,
          { conflictingExceptionId: String(conflicting._id) }
        );
      }

      resolvedSubscriptionId = sub._id;
      resolvedProductId = product._id;
      resolvedOverrideQty = input.overrideQuantityBase;
    } else if (
      input.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT
    ) {
      if (!input.productId) {
        throw new AppError(
          400,
          'PRODUCT_REQUIRED',
          'A product is required for a planned extra requirement.'
        );
      }
      if (
        applicableShift !== SUBSCRIPTION_DELIVERY_SHIFTS.MORNING &&
        applicableShift !== SUBSCRIPTION_DELIVERY_SHIFTS.EVENING
      ) {
        throw new AppError(
          400,
          'SINGLE_SHIFT_REQUIRED',
          'Planned extra requirements must target MORNING or EVENING shift.'
        );
      }
      const product = await ProductModel.findOne({
        _id: input.productId,
        shopId: params.shopId,
      })
        .session(session ?? null)
        .lean();
      if (!product || product.status !== PRODUCT_STATUS.ACTIVE) {
        throw new AppError(
          400,
          'PRODUCT_INACTIVE',
          'Selected product must belong to your shop and be ACTIVE.'
        );
      }
      if (!input.extraQuantityBase) {
        throw new AppError(
          400,
          'INVALID_QUANTITY',
          'Extra requirement quantity must be a positive integer.'
        );
      }
      validateQuantityBaseForProduct(input.extraQuantityBase, product);

      resolvedRecurrenceMode =
        input.recurrenceMode ?? EXTRA_RECURRENCE_MODES.SINGLE_DATE;
      if (
        resolvedRecurrenceMode === EXTRA_RECURRENCE_MODES.SINGLE_DATE &&
        input.startDate !== endDateInclusive
      ) {
        throw new AppError(
          400,
          'SINGLE_DATE_MISMATCH',
          'Single-date extra requirement must have matching start and end dates.'
        );
      }
      if (resolvedRecurrenceMode === EXTRA_RECURRENCE_MODES.SELECTED_WEEKDAYS) {
        if (!input.selectedWeekdays || input.selectedWeekdays.length === 0) {
          throw new AppError(
            400,
            'WEEKDAYS_REQUIRED',
            'Select at least one weekday for selected-weekday extra requirement.'
          );
        }
        resolvedSelectedWeekdays = Array.from(new Set(input.selectedWeekdays));
      }

      const existingExtras = await CustomerDeliveryExceptionModel.find({
        shopId: params.shopId,
        customerId: lockedCustomer._id,
        productId: product._id,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        applicableShift,
        startDate: { $lte: endDateInclusive },
        endDateInclusive: { $gte: input.startDate },
      })
        .session(session ?? null)
        .lean();

      if (existingExtras.length > 0) {
        throw new AppError(
          409,
          'DUPLICATE_PLANNED_EXTRA',
          `A planned extra requirement for ${product.name} (${applicableShift}) already overlaps these dates. Edit or cancel the existing entry instead.`
        );
      }

      resolvedProductId = product._id;
      resolvedExtraQty = input.extraQuantityBase;
    } else if (
      input.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE
    ) {
      if (!isConcreteFulfilmentMode(input.overrideFulfilmentMode)) {
        throw new AppError(
          400,
          'INVALID_FULFILMENT_MODE',
          'Select a target fulfilment mode (HOME_DELIVERY or STORE_PICKUP) for a temporary fulfilment change.'
        );
      }
      resolvedOverrideFulfilmentMode = input.overrideFulfilmentMode;

      if (scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION) {
        if (!input.customerSubscriptionId) {
          throw new AppError(
            400,
            'SUBSCRIPTION_REQUIRED',
            'Select the subscription covered by this temporary fulfilment change.'
          );
        }
        const sub = await CustomerSubscriptionModel.findOne({
          _id: input.customerSubscriptionId,
          shopId: params.shopId,
          customerId: lockedCustomer._id,
        })
          .session(session ?? null)
          .lean();
        if (!sub) {
          throw new AppError(
            404,
            'SUBSCRIPTION_NOT_FOUND',
            'Customer subscription not found.'
          );
        }
        resolvedSubscriptionId = sub._id;
        resolvedProductId = sub.productId;
      } else if (scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT) {
        if (!input.productId) {
          throw new AppError(
            400,
            'PRODUCT_REQUIRED',
            'Select the product covered by this temporary fulfilment change.'
          );
        }
        const prod = await ProductModel.findOne({
          _id: input.productId,
          shopId: params.shopId,
        })
          .session(session ?? null)
          .lean();
        if (!prod) {
          throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
        }
        resolvedProductId = prod._id;
      }

      await assertShopModuleEntitlement({
        shopId: params.shopId,
        module:
          resolvedOverrideFulfilmentMode === FULFILMENT_MODES.STORE_PICKUP
            ? PLATFORM_MODULES.PICKUP
            : PLATFORM_MODULES.DELIVERY,
        session,
      });

      if (resolvedOverrideFulfilmentMode === FULFILMENT_MODES.STORE_PICKUP) {
        const shop = await ShopModel.findById(params.shopId)
          .select('storePickupSettings')
          .session(session ?? null)
          .lean();
        if (
          !isStorePickupSubscriptionActivationAllowed(
            env.enableStorePickupSubscriptions,
            Boolean(shop?.storePickupSettings?.enabled)
          )
        ) {
          throw new AppError(
            409,
            'STORE_PICKUP_ACTIVATION_GATED',
            'Store pickup fulfilment overrides are currently disabled. Both the deployment rollout flag and shop pickup settings must be enabled.'
          );
        }
      } else if (resolvedOverrideFulfilmentMode === FULFILMENT_MODES.HOME_DELIVERY) {
        await validateHomeDeliveryReadinessForRange({
          shopId: params.shopId,
          customer: lockedCustomer,
          startDate: input.startDate,
          endDateInclusive,
          applicableShift,
          session,
        });
      }

      const existingOverrides = await CustomerDeliveryExceptionModel.find({
        shopId: params.shopId,
        customerId: lockedCustomer._id,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE,
        scopeType,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        startDate: { $lte: endDateInclusive },
        endDateInclusive: { $gte: input.startDate },
      })
        .session(session ?? null)
        .lean();

      const conflicting = existingOverrides.find((ex) => {
        if (!doShiftsOverlap(ex.applicableShift, applicableShift)) return false;
        if (scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION) {
          return (
            String(ex.customerSubscriptionId ?? '') ===
            String(resolvedSubscriptionId ?? '')
          );
        }
        if (scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT) {
          return String(ex.productId ?? '') === String(resolvedProductId ?? '');
        }
        return true;
      });

      if (conflicting) {
        throw new AppError(
          409,
          'OVERLAPPING_FULFILMENT_OVERRIDE',
          `An overlapping temporary fulfilment change already exists from ${conflicting.startDate} to ${conflicting.endDateInclusive}. Cancel it before creating another.`
        );
      }
    } else {
      // VACATION or SKIP_DELIVERY
      if (scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION) {
        if (!input.customerSubscriptionId) {
          throw new AppError(
            400,
            'SUBSCRIPTION_REQUIRED',
            'Select the subscription covered by this exception.'
          );
        }
        const sub = await CustomerSubscriptionModel.findOne({
          _id: input.customerSubscriptionId,
          shopId: params.shopId,
          customerId: lockedCustomer._id,
        })
          .session(session ?? null)
          .lean();
        if (!sub) {
          throw new AppError(
            404,
            'SUBSCRIPTION_NOT_FOUND',
            'Customer subscription not found.'
          );
        }
        resolvedSubscriptionId = sub._id;
        resolvedProductId = sub.productId;
      } else if (scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT) {
        if (!input.productId) {
          throw new AppError(
            400,
            'PRODUCT_REQUIRED',
            'Select the product covered by this exception.'
          );
        }
        const prod = await ProductModel.findOne({
          _id: input.productId,
          shopId: params.shopId,
        })
          .session(session ?? null)
          .lean();
        if (!prod) {
          throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
        }
        resolvedProductId = prod._id;
      }

      // Prevent duplicate overlapping vacation/skip on exact same customer + scope + shift
      const existingSuppressions = await CustomerDeliveryExceptionModel.find({
        shopId: params.shopId,
        customerId: lockedCustomer._id,
        exceptionType: input.exceptionType,
        scopeType,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        startDate: { $lte: endDateInclusive },
        endDateInclusive: { $gte: input.startDate },
      })
        .session(session ?? null)
        .lean();

      const conflicting = existingSuppressions.find((ex) => {
        if (!doShiftsOverlap(ex.applicableShift, applicableShift)) return false;
        if (scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION) {
          return (
            String(ex.customerSubscriptionId ?? '') ===
            String(resolvedSubscriptionId ?? '')
          );
        }
        if (scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT) {
          return String(ex.productId ?? '') === String(resolvedProductId ?? '');
        }
        return true;
      });

      if (conflicting) {
        throw new AppError(
          409,
          'OVERLAPPING_CUSTOMER_EXCEPTION',
          `An overlapping ${input.exceptionType.toLowerCase().replace(/_/g, ' ')} already exists from ${conflicting.startDate} to ${conflicting.endDateInclusive}.`
        );
      }
    }

    const createdDocs = await CustomerDeliveryExceptionModel.create(
      [
        {
          shopId: params.shopId,
          customerId: lockedCustomer._id,
          customerSubscriptionId: resolvedSubscriptionId,
          productId: resolvedProductId,
          exceptionType: input.exceptionType,
          scopeType,
          startDate: input.startDate,
          endDateInclusive,
          applicableShift,
          overrideQuantityBase: resolvedOverrideQty,
          extraQuantityBase: resolvedExtraQty,
          overrideFulfilmentMode: resolvedOverrideFulfilmentMode,
          recurrenceMode: resolvedRecurrenceMode,
          selectedWeekdays: resolvedSelectedWeekdays,
          reason: input.reason.trim(),
          notes: input.notes?.trim() || null,
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          version: 1,
          createdBy: params.actorUserId,
          updatedBy: params.actorUserId,
        },
      ],
      session ? { session } : undefined
    );
    const created = Array.isArray(createdDocs) ? createdDocs[0] : createdDocs;

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.CUSTOMER_EXCEPTION,
      entityId: created._id,
      customerId: lockedCustomer._id,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: getCreationEventType(input.exceptionType),
      effectiveStartDate: created.startDate,
      effectiveEndDateInclusive: created.endDateInclusive,
      previousValues: null,
      newValues: {
        exceptionType: created.exceptionType,
        scopeType: created.scopeType,
        applicableShift: created.applicableShift,
        overrideQuantityBase: created.overrideQuantityBase ?? null,
        extraQuantityBase: created.extraQuantityBase ?? null,
        overrideFulfilmentMode: created.overrideFulfilmentMode ?? null,
      },
      reason: created.reason,
      operationId: idempKey || null,
      session,
    });

    let reconciliation: Record<string, unknown> | null = null;
    if (
      created.exceptionType !==
        CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE &&
      input.autoReconcileToday !== false &&
      created.startDate <= todayIst &&
      created.endDateInclusive >= todayIst
    ) {
      const hasTodayRecords = await DeliveryItemModel.countDocuments({
        shopId: params.shopId,
        customerId: lockedCustomer._id,
        deliveryDate: todayIst,
      }).session(session ?? null);

      if (
        hasTodayRecords > 0 ||
        created.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT
      ) {
        const recResult = await reconcileDailyDeliveriesInSession({
          shopId: params.shopId,
          actorUserId: params.actorUserId,
          actorRole: USER_ROLES.SHOP_OWNER,
          targetDate: todayIst,
          todayIst,
          shift:
            applicableShift === EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS
              ? 'ALL'
              : applicableShift,
          syncPendingAssignments: true,
          reason: `Auto-reconciled after ${created.exceptionType.toLowerCase()} creation: ${created.reason}`,
          idempotencyKey: idempKey,
          session,
        });
        reconciliation = recResult as unknown as Record<string, unknown>;
      }
    }

    const result = {
      exception: created.toJSON(),
      reconciliation,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CREATE_CUSTOMER_DELIVERY_EXCEPTION',
      idempotencyKey: idempKey,
      payload,
      payloadHash: replay.payloadHash,
      responseStatusCode: 201,
      responseBody: result,
      session,
    });

    return result;
  });
}

export async function updateCustomerDeliveryException(params: {
  shopId: Types.ObjectId | string;
  exceptionId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  input: {
    startDate?: string;
    endDateInclusive?: string;
    applicableShift?: ExceptionApplicableShift;
    overrideQuantityBase?: number;
    extraQuantityBase?: number;
    reason?: string;
    notes?: string | null;
    expectedVersion?: number;
    autoReconcileToday?: boolean;
  };
}) {
  const todayIst = getIstBusinessDateString();

  return runCapacityTransaction(async (session) => {
    const ex = await CustomerDeliveryExceptionModel.findOne({
      _id: params.exceptionId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!ex) {
      throw new AppError(
        404,
        'DELIVERY_EXCEPTION_NOT_FOUND',
        'Customer delivery exception not found.'
      );
    }
    if (ex.status === OPERATIONAL_EXCEPTION_STATUS.CANCELLED) {
      throw new AppError(
        409,
        'EXCEPTION_ALREADY_CANCELLED',
        'Cancelled exceptions cannot be edited.'
      );
    }
    if (ex.endDateInclusive < todayIst) {
      throw new AppError(
        409,
        'PAST_EXCEPTION_IMMUTABLE',
        'Completed past exceptions cannot be modified.'
      );
    }
    if (
      params.input.expectedVersion !== undefined &&
      ex.version !== params.input.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Exception was updated by someone else. Refresh and retry.'
      );
    }

    await lockCustomerForExceptionMutation(params.shopId, ex.customerId, session);

    const prevRangeAffectedToday =
      ex.startDate <= todayIst && ex.endDateInclusive >= todayIst;

    const nextStart = params.input.startDate ?? ex.startDate;
    const nextEnd = params.input.endDateInclusive ?? ex.endDateInclusive;

    if (ex.startDate < todayIst && nextStart !== ex.startDate) {
      throw new AppError(
        409,
        'IN_EFFECT_START_DATE_LOCKED',
        'An exception that has already started cannot change its start date. End it early instead.'
      );
    }

    validateExceptionDates({
      startDate: nextStart,
      endDateInclusive: nextEnd,
      todayIst,
      allowPastStart: ex.startDate < todayIst,
    });

    const affectedStart = ex.startDate < nextStart ? ex.startDate : nextStart;
    const affectedEnd =
      ex.endDateInclusive > nextEnd ? ex.endDateInclusive : nextEnd;
    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      affectedStart,
      affectedEnd,
      session,
      'update a customer delivery exception'
    );
    await assertNoLockedDeliveriesInExceptionRange({
      shopId: params.shopId,
      customerId: ex.customerId,
      startDate: affectedStart,
      endDateInclusive: affectedEnd,
      session,
    });

    if (
      ex.startDate < todayIst &&
      nextEnd < addDaysToBusinessDate(todayIst, -1)
    ) {
      throw new AppError(
        400,
        'PAST_END_DATE_INVALID',
        'Ongoing exception end date cannot be moved to historical dates.'
      );
    }

    if (
      ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY &&
      nextStart !== nextEnd
    ) {
      throw new AppError(
        400,
        'SKIP_MUST_BE_SINGLE_DAY',
        'Single-day delivery skip must have the same start and end date. Use Vacation for multi-day ranges.'
      );
    }

    const nextShift = params.input.applicableShift ?? ex.applicableShift;
    if (
      (ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE ||
        ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT) &&
      nextShift !== SUBSCRIPTION_DELIVERY_SHIFTS.MORNING &&
      nextShift !== SUBSCRIPTION_DELIVERY_SHIFTS.EVENING
    ) {
      throw new AppError(
        400,
        'SINGLE_SHIFT_REQUIRED',
        'Quantity overrides and planned extras must target MORNING or EVENING shift.'
      );
    }

    if (ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE) {
      const overlappingOverrides = await CustomerDeliveryExceptionModel.find({
        _id: { $ne: ex._id },
        shopId: params.shopId,
        customerId: ex.customerId,
        customerSubscriptionId: ex.customerSubscriptionId,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        startDate: { $lte: nextEnd },
        endDateInclusive: { $gte: nextStart },
      })
        .session(session ?? null)
        .lean();
      const conflicting = overlappingOverrides.find((o) =>
        doShiftsOverlap(o.applicableShift, nextShift)
      );
      if (conflicting) {
        throw new AppError(
          409,
          'OVERLAPPING_QUANTITY_OVERRIDE',
          `An active temporary quantity change already exists from ${conflicting.startDate} to ${conflicting.endDateInclusive}. Edit or cancel it first.`,
          { conflictingExceptionId: String(conflicting._id) }
        );
      }
    } else if (
      ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT
    ) {
      if (
        ex.recurrenceMode === EXTRA_RECURRENCE_MODES.SINGLE_DATE &&
        nextStart !== nextEnd
      ) {
        throw new AppError(
          400,
          'SINGLE_DATE_MISMATCH',
          'Single-date extra requirement must have matching start and end dates.'
        );
      }
      const overlappingExtras = await CustomerDeliveryExceptionModel.find({
        _id: { $ne: ex._id },
        shopId: params.shopId,
        customerId: ex.customerId,
        productId: ex.productId,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        applicableShift: nextShift,
        startDate: { $lte: nextEnd },
        endDateInclusive: { $gte: nextStart },
      })
        .session(session ?? null)
        .lean();
      if (overlappingExtras.length > 0) {
        throw new AppError(
          409,
          'DUPLICATE_PLANNED_EXTRA',
          'A planned extra requirement for this product and shift already overlaps these dates.'
        );
      }
    } else {
      const overlappingSuppressions = await CustomerDeliveryExceptionModel.find({
        _id: { $ne: ex._id },
        shopId: params.shopId,
        customerId: ex.customerId,
        exceptionType: ex.exceptionType,
        scopeType: ex.scopeType,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        startDate: { $lte: nextEnd },
        endDateInclusive: { $gte: nextStart },
      })
        .session(session ?? null)
        .lean();
      const conflicting = overlappingSuppressions.find((other) => {
        if (!doShiftsOverlap(other.applicableShift, nextShift)) return false;
        if (ex.scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION) {
          return (
            String(other.customerSubscriptionId ?? '') ===
            String(ex.customerSubscriptionId ?? '')
          );
        }
        if (ex.scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT) {
          return String(other.productId ?? '') === String(ex.productId ?? '');
        }
        return true;
      });
      if (conflicting) {
        throw new AppError(
          409,
          'OVERLAPPING_CUSTOMER_EXCEPTION',
          `An overlapping ${ex.exceptionType.toLowerCase().replace(/_/g, ' ')} already exists from ${conflicting.startDate} to ${conflicting.endDateInclusive}.`
        );
      }
      if (
        ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE &&
        (params.input.startDate !== undefined ||
          params.input.endDateInclusive !== undefined ||
          params.input.applicableShift !== undefined)
      ) {
        await assertShopModuleEntitlement({
          shopId: params.shopId,
          module:
            ex.overrideFulfilmentMode === FULFILMENT_MODES.STORE_PICKUP
              ? PLATFORM_MODULES.PICKUP
              : PLATFORM_MODULES.DELIVERY,
          session,
        });
      }
      if (
        ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE &&
        ex.overrideFulfilmentMode === FULFILMENT_MODES.STORE_PICKUP &&
        (params.input.startDate !== undefined ||
          params.input.endDateInclusive !== undefined ||
          params.input.applicableShift !== undefined)
      ) {
        const shop = await ShopModel.findById(params.shopId)
          .select('storePickupSettings')
          .session(session ?? null)
          .lean();
        if (
          !isStorePickupSubscriptionActivationAllowed(
            env.enableStorePickupSubscriptions,
            Boolean(shop?.storePickupSettings?.enabled)
          )
        ) {
          throw new AppError(
            409,
            'STORE_PICKUP_ACTIVATION_GATED',
            'Store pickup fulfilment overrides are currently disabled. Both the deployment rollout flag and shop pickup settings must be enabled.'
          );
        }
      }
    }

    const previousValues = {
      startDate: ex.startDate,
      endDateInclusive: ex.endDateInclusive,
      applicableShift: ex.applicableShift,
      overrideQuantityBase: ex.overrideQuantityBase ?? null,
      extraQuantityBase: ex.extraQuantityBase ?? null,
      reason: ex.reason,
      notes: ex.notes ?? null,
    };

    if (params.input.overrideQuantityBase !== undefined) {
      if (
        ex.exceptionType !== CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE ||
        !ex.productId
      ) {
        throw new AppError(
          400,
          'INVALID_FIELD_FOR_TYPE',
          'Override quantity only applies to QUANTITY_OVERRIDE exceptions.'
        );
      }
      const product = await ProductModel.findOne({
        _id: ex.productId,
        shopId: params.shopId,
      })
        .session(session ?? null)
        .lean();
      if (!product) {
        throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
      }
      validateQuantityBaseForProduct(params.input.overrideQuantityBase, product);
      ex.overrideQuantityBase = params.input.overrideQuantityBase;
    }

    if (params.input.extraQuantityBase !== undefined) {
      if (
        ex.exceptionType !== CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT ||
        !ex.productId
      ) {
        throw new AppError(
          400,
          'INVALID_FIELD_FOR_TYPE',
          'Extra quantity only applies to EXTRA_REQUIREMENT exceptions.'
        );
      }
      const product = await ProductModel.findOne({
        _id: ex.productId,
        shopId: params.shopId,
      })
        .session(session ?? null)
        .lean();
      if (!product) {
        throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
      }
      validateQuantityBaseForProduct(params.input.extraQuantityBase, product);
      ex.extraQuantityBase = params.input.extraQuantityBase;
    }

    ex.applicableShift = nextShift;
    ex.startDate = nextStart;
    ex.endDateInclusive = nextEnd;
    if (params.input.reason !== undefined) {
      ex.reason = params.input.reason.trim();
    }
    if (params.input.notes !== undefined) {
      ex.notes = params.input.notes?.trim() || null;
    }
    ex.version += 1;
    ex.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    await ex.save(session ? { session } : undefined);

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.CUSTOMER_EXCEPTION,
      entityId: ex._id,
      customerId: ex.customerId,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: getUpdateEventType(ex.exceptionType),
      effectiveStartDate: ex.startDate,
      effectiveEndDateInclusive: ex.endDateInclusive,
      previousValues,
      newValues: {
        startDate: ex.startDate,
        endDateInclusive: ex.endDateInclusive,
        applicableShift: ex.applicableShift,
        overrideQuantityBase: ex.overrideQuantityBase ?? null,
        extraQuantityBase: ex.extraQuantityBase ?? null,
        reason: ex.reason,
      },
      reason: params.input.reason?.trim() || 'Operational exception updated',
      session,
    });

    const nextRangeAffectsToday =
      ex.startDate <= todayIst && ex.endDateInclusive >= todayIst;
    let reconciliation: Record<string, unknown> | null = null;
    if (
      params.input.autoReconcileToday !== false &&
      (prevRangeAffectedToday || nextRangeAffectsToday)
    ) {
      const recResult = await reconcileDailyDeliveriesInSession({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        targetDate: todayIst,
        todayIst,
        shift: 'ALL',
        syncPendingAssignments: true,
        reason: `Auto-reconciled after updating ${ex.exceptionType.toLowerCase()}`,
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;
    }

    return {
      exception: ex.toJSON(),
      reconciliation,
    };
  });
}

export async function cancelCustomerDeliveryException(params: {
  shopId: Types.ObjectId | string;
  exceptionId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  reason?: string;
  expectedVersion?: number;
  restorePendingToday?: boolean;
}) {
  const todayIst = getIstBusinessDateString();

  return runCapacityTransaction(async (session) => {
    const ex = await CustomerDeliveryExceptionModel.findOne({
      _id: params.exceptionId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!ex) {
      throw new AppError(
        404,
        'DELIVERY_EXCEPTION_NOT_FOUND',
        'Customer delivery exception not found.'
      );
    }
    if (ex.status === OPERATIONAL_EXCEPTION_STATUS.CANCELLED) {
      throw new AppError(
        409,
        'EXCEPTION_ALREADY_CANCELLED',
        'Exception is already cancelled.'
      );
    }
    if (ex.endDateInclusive < todayIst) {
      throw new AppError(
        409,
        'PAST_EXCEPTION_IMMUTABLE',
        'Completed past exceptions cannot be cancelled.'
      );
    }
    if (
      params.expectedVersion !== undefined &&
      ex.version !== params.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Exception was modified concurrently. Refresh and retry.'
      );
    }

    await lockCustomerForExceptionMutation(params.shopId, ex.customerId, session);

    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      ex.startDate,
      ex.endDateInclusive,
      session,
      'cancel a customer delivery exception'
    );
    await assertNoLockedDeliveriesInExceptionRange({
      shopId: params.shopId,
      customerId: ex.customerId,
      startDate: ex.startDate,
      endDateInclusive: ex.endDateInclusive,
      session,
    });

    const previousValues = {
      status: ex.status,
      startDate: ex.startDate,
      endDateInclusive: ex.endDateInclusive,
    };

    ex.status = OPERATIONAL_EXCEPTION_STATUS.CANCELLED;
    ex.cancelledBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    ex.cancelledAt = new Date();
    ex.cancellationReason =
      params.reason?.trim() || 'Cancelled by Shop Owner';
    ex.version += 1;
    ex.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    await ex.save(session ? { session } : undefined);

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.CUSTOMER_EXCEPTION,
      entityId: ex._id,
      customerId: ex.customerId,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: getCancelEventType(ex.exceptionType),
      effectiveStartDate: ex.startDate,
      effectiveEndDateInclusive: ex.endDateInclusive,
      previousValues,
      newValues: {
        status: ex.status,
        cancellationReason: ex.cancellationReason,
      },
      reason: ex.cancellationReason,
      session,
    });

    let reconciliation: Record<string, unknown> | null = null;
    if (
      params.restorePendingToday !== false &&
      ex.startDate <= todayIst &&
      ex.endDateInclusive >= todayIst
    ) {
      const recResult = await reconcileDailyDeliveriesInSession({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        targetDate: todayIst,
        todayIst,
        shift: 'ALL',
        syncPendingAssignments: true,
        reason: `Reconciled after cancelling ${ex.exceptionType.toLowerCase()}: ${ex.cancellationReason}`,
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;

      if (recResult.restoredPendingItemsCount > 0) {
        await recordOperationalEvent({
          shopId: params.shopId,
          entityType: OPERATIONAL_EVENT_ENTITY_TYPES.CUSTOMER_EXCEPTION,
          entityId: ex._id,
          customerId: ex.customerId,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          eventType: OPERATIONAL_EVENT_TYPES.PENDING_DELIVERY_RESTORED,
          effectiveStartDate: todayIst,
          effectiveEndDateInclusive: todayIst,
          previousValues: null,
          newValues: {
            restoredPendingItemsCount: recResult.restoredPendingItemsCount,
          },
          reason: ex.cancellationReason,
          session,
        });
      }
    }

    return {
      exception: ex.toJSON(),
      reconciliation,
    };
  });
}

export async function endCustomerDeliveryExceptionEarly(params: {
  shopId: Types.ObjectId | string;
  exceptionId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  endDateInclusive?: string;
  reason?: string;
  expectedVersion?: number;
}) {
  const todayIst = getIstBusinessDateString();
  const yesterdayIst = addDaysToBusinessDate(todayIst, -1);
  const targetEnd = params.endDateInclusive?.trim() || yesterdayIst;

  if (!isValidBusinessDateString(targetEnd)) {
    throw new AppError(
      400,
      'INVALID_BUSINESS_DATE',
      'Target end date must be a valid YYYY-MM-DD calendar date.'
    );
  }

  return runCapacityTransaction(async (session) => {
    const ex = await CustomerDeliveryExceptionModel.findOne({
      _id: params.exceptionId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!ex) {
      throw new AppError(
        404,
        'DELIVERY_EXCEPTION_NOT_FOUND',
        'Customer delivery exception not found.'
      );
    }
    if (ex.status !== OPERATIONAL_EXCEPTION_STATUS.SCHEDULED) {
      throw new AppError(
        409,
        'EXCEPTION_NOT_SCHEDULED',
        'Only active scheduled exceptions can be ended early.'
      );
    }
    if (
      params.expectedVersion !== undefined &&
      ex.version !== params.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Exception was modified concurrently. Refresh and retry.'
      );
    }
    if (ex.startDate > todayIst) {
      throw new AppError(
        409,
        'EXCEPTION_NOT_STARTED',
        'Upcoming exceptions should be edited or cancelled instead of ended early.'
      );
    }
    if (targetEnd < yesterdayIst) {
      throw new AppError(
        400,
        'INVALID_EARLY_END_DATE',
        'Early end date cannot be earlier than yesterday.'
      );
    }
    if (targetEnd >= ex.endDateInclusive) {
      throw new AppError(
        400,
        'EARLY_END_DATE_NOT_SHORTER',
        'Early end date must be earlier than the current end date.'
      );
    }

    await lockCustomerForExceptionMutation(params.shopId, ex.customerId, session);

    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      ex.startDate,
      ex.endDateInclusive,
      session,
      'end a customer delivery exception early'
    );
    const affectedLockStart =
      targetEnd < ex.startDate
        ? ex.startDate
        : addDaysToBusinessDate(targetEnd, 1);
    await assertNoLockedDeliveriesInExceptionRange({
      shopId: params.shopId,
      customerId: ex.customerId,
      startDate: affectedLockStart,
      endDateInclusive: ex.endDateInclusive,
      session,
    });

    const previousValues = {
      endDateInclusive: ex.endDateInclusive,
      status: ex.status,
    };

    if (targetEnd < ex.startDate) {
      ex.status = OPERATIONAL_EXCEPTION_STATUS.CANCELLED;
      ex.cancelledBy = new mongoose.Types.ObjectId(String(params.actorUserId));
      ex.cancelledAt = new Date();
      ex.cancellationReason =
        params.reason?.trim() || 'Ended early before effective completion';
    } else {
      ex.endDateInclusive = targetEnd;
    }
    ex.version += 1;
    ex.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    await ex.save(session ? { session } : undefined);

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.CUSTOMER_EXCEPTION,
      entityId: ex._id,
      customerId: ex.customerId,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: getEndEarlyEventType(ex.exceptionType),
      effectiveStartDate: ex.startDate,
      effectiveEndDateInclusive: ex.endDateInclusive,
      previousValues,
      newValues: {
        endDateInclusive: ex.endDateInclusive,
        status: ex.status,
      },
      reason: params.reason?.trim() || 'Ended operational exception early',
      session,
    });

    let reconciliation: Record<string, unknown> | null = null;
    if (targetEnd < todayIst) {
      const recResult = await reconcileDailyDeliveriesInSession({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        targetDate: todayIst,
        todayIst,
        shift: 'ALL',
        syncPendingAssignments: true,
        reason: `Reconciled after ending ${ex.exceptionType.toLowerCase()} early`,
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;
    }

    return {
      exception: ex.toJSON(),
      reconciliation,
    };
  });
}
