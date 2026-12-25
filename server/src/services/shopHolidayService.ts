import mongoose, { type ClientSession, type Types } from 'mongoose';
import {
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_ITEM_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  MAX_EXCEPTION_RANGE_DAYS,
  OPERATIONAL_EVENT_ENTITY_TYPES,
  OPERATIONAL_EVENT_TYPES,
  OPERATIONAL_EXCEPTION_STATUS,
  PRODUCT_PRICE_STATUS,
  PRODUCT_STATUS,
  SUBSCRIPTION_PRICING_MODES,
  USER_ROLES,
  type ExceptionApplicableShift,
  type ProductBaseUnit,
  type UserRole,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import { CustomerStatusHistoryModel } from '../models/CustomerStatusHistory.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { OperationalExceptionEventModel } from '../models/OperationalExceptionEvent.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import { ShopCounterModel } from '../models/ShopCounter.ts';
import { ShopHolidayModel } from '../models/ShopHoliday.ts';
import {
  addDaysToBusinessDate,
  getIstBusinessDateString,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  calculateLineAmountPaise,
  doesRecurrenceMatchDate,
  findRevisionCoveringDate,
  resolveCustomerEligibilityOnDate,
  resolveEffectiveProductPrice,
} from '../utils/scheduleMath.ts';
import { reconcileDailyDeliveriesInSession } from './deliveryGenerationService.ts';
import {
  BUSINESS_NOTIFICATION_EVENTS,
  emitCommittedBusinessEvent,
} from './notificationEventService.ts';
import {
  checkIdempotentReplay,
  saveIdempotentResponse,
} from './deliveryIdempotencyService.ts';
import { recordOperationalEvent } from './operationalAuditService.ts';
import {
  deriveOperationalDisplayState,
  doShiftsOverlap,
  resolvePlannedExtrasForCustomerDate,
  resolveQuantityOverrideForOccurrence,
  resolveSuppressionsForOccurrence,
  shiftMatchesApplicableShift,
} from './operationalExceptionResolutionService.ts';
import { assertBillingPeriodsOpenForDateRange } from './financialCoreService.ts';
import { ensureShopCounter, runCapacityTransaction } from './shopCounterService.ts';

async function assertNoLockedDeliveriesInHolidayRange(params: {
  shopId: Types.ObjectId | string;
  startDate: string;
  endDateInclusive: string;
  session?: ClientSession;
}) {
  if (params.startDate > params.endDateInclusive) return;
  const lockedCount = await DeliveryItemModel.countDocuments({
    shopId: params.shopId,
    deliveryDate: { $gte: params.startDate, $lte: params.endDateInclusive },
    billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.LOCKED,
  }).session(params.session ?? null);

  if (lockedCount > 0) {
    throw new AppError(
      409,
      'DELIVERY_BILLING_LOCKED',
      'Cannot modify or cancel a shop holiday affecting already billed and locked deliveries.'
    );
  }
}

function validateHolidayDates(params: {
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
      'Holiday start and end dates must be valid YYYY-MM-DD dates.'
    );
  }
  if (params.endDateInclusive < params.startDate) {
    throw new AppError(
      400,
      'INVALID_DATE_RANGE',
      'Holiday end date must be on or after start date.'
    );
  }
  if (!params.allowPastStart && params.startDate < params.todayIst) {
    throw new AppError(
      400,
      'PAST_HOLIDAY_NOT_ALLOWED',
      'Shop holidays must start today or on a future date.'
    );
  }
  const dates: string[] = [];
  let cursor = params.startDate;
  while (cursor <= params.endDateInclusive) {
    dates.push(cursor);
    if (dates.length > MAX_EXCEPTION_RANGE_DAYS) {
      throw new AppError(
        400,
        'HOLIDAY_RANGE_TOO_LONG',
        `Holiday range cannot exceed ${MAX_EXCEPTION_RANGE_DAYS} days.`
      );
    }
    cursor = addDaysToBusinessDate(cursor, 1);
  }
  return dates;
}

async function lockShopForHolidayMutation(
  shopId: Types.ObjectId | string,
  session?: ClientSession
) {
  await ensureShopCounter(shopId, session);
  return ShopCounterModel.findOneAndUpdate(
    { shopId },
    { $inc: { holidayLockVersion: 1 } },
    { new: true, session: session ?? undefined }
  );
}

export async function listShopHolidays(
  shopId: Types.ObjectId | string,
  query: {
    status?: 'ALL' | 'SCHEDULED' | 'CANCELLED';
    fromDate?: string;
    toDate?: string;
  }
) {
  const filter: Record<string, unknown> = { shopId };
  if (query.status && query.status !== 'ALL') {
    filter.status = query.status;
  }
  if (query.fromDate) filter.endDateInclusive = { $gte: query.fromDate };
  if (query.toDate) filter.startDate = { $lte: query.toDate };

  const holidays = await ShopHolidayModel.find(filter)
    .sort({ startDate: -1, createdAt: -1 })
    .lean();
  const todayIst = getIstBusinessDateString();

  return {
    items: holidays.map((h) => ({
      ...h,
      _id: String(h._id),
      displayState: deriveOperationalDisplayState(
        h.status,
        h.startDate,
        h.endDateInclusive,
        todayIst
      ),
    })),
  };
}

export async function getShopHolidayDetail(
  shopId: Types.ObjectId | string,
  holidayId: string
) {
  const holiday = await ShopHolidayModel.findOne({
    _id: holidayId,
    shopId,
  }).lean();
  if (!holiday) {
    throw new AppError(404, 'SHOP_HOLIDAY_NOT_FOUND', 'Shop holiday not found.');
  }

  const events = await OperationalExceptionEventModel.find({
    shopId,
    entityType: OPERATIONAL_EVENT_ENTITY_TYPES.SHOP_HOLIDAY,
    entityId: holiday._id,
  })
    .sort({ createdAt: -1 })
    .lean();

  const todayIst = getIstBusinessDateString();
  return {
    holiday: {
      ...holiday,
      _id: String(holiday._id),
      displayState: deriveOperationalDisplayState(
        holiday.status,
        holiday.startDate,
        holiday.endDateInclusive,
        todayIst
      ),
    },
    events,
  };
}

export async function previewShopHoliday(
  shopId: Types.ObjectId | string,
  input: {
    startDate: string;
    endDateInclusive: string;
    applicableShift?: ExceptionApplicableShift;
    excludeHolidayId?: string;
  }
) {
  const todayIst = getIstBusinessDateString();
  const dates = validateHolidayDates({
    startDate: input.startDate,
    endDateInclusive: input.endDateInclusive,
    todayIst,
    allowPastStart: true,
  });

  const applicableShift =
    input.applicableShift ?? EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS;

  const [
    customers,
    subs,
    products,
    prices,
    customerExceptions,
    existingHolidays,
    existingItems,
  ] = await Promise.all([
    CustomerModel.find({ shopId }).select('_id status').lean(),
    CustomerSubscriptionModel.find({
      shopId,
      status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
    }).lean(),
    ProductModel.find({ shopId }).lean(),
    ProductPriceModel.find({ shopId, status: PRODUCT_PRICE_STATUS.ACTIVE })
      .sort({ effectiveFromDate: 1 })
      .lean(),
    CustomerDeliveryExceptionModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: input.endDateInclusive },
      endDateInclusive: { $gte: input.startDate },
    }).lean(),
    ShopHolidayModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: input.endDateInclusive },
      endDateInclusive: { $gte: input.startDate },
    }).lean(),
    DeliveryItemModel.find({
      shopId,
      deliveryDate: { $gte: input.startDate, $lte: input.endDateInclusive },
    }).lean(),
  ]);

  const customerIds = customers.map((c) => c._id);
  const subIds = subs.map((s) => s._id);
  const [statusHistories, revisions] = await Promise.all([
    customerIds.length > 0
      ? CustomerStatusHistoryModel.find({
          shopId,
          customerId: { $in: customerIds },
        })
          .sort({ effectiveDate: 1, changedAt: 1 })
          .lean()
      : Promise.resolve([]),
    subIds.length > 0
      ? CustomerSubscriptionRevisionModel.find({
          shopId,
          subscriptionId: { $in: subIds },
        })
          .sort({ revisionNumber: 1 })
          .lean()
      : Promise.resolve([]),
  ]);

  const filteredHolidays = input.excludeHolidayId
    ? existingHolidays.filter((h) => String(h._id) !== input.excludeHolidayId)
    : existingHolidays;

  const histByCust = new Map<string, typeof statusHistories>();
  for (const h of statusHistories) {
    const k = String(h.customerId);
    const list = histByCust.get(k) ?? [];
    list.push(h);
    histByCust.set(k, list);
  }
  const revsBySub = new Map<string, typeof revisions>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revsBySub.get(k) ?? [];
    list.push(r);
    revsBySub.set(k, list);
  }
  const subsByCust = new Map<string, typeof subs>();
  for (const s of subs) {
    const k = String(s.customerId);
    const list = subsByCust.get(k) ?? [];
    list.push(s);
    subsByCust.set(k, list);
  }
  const prodMap = new Map(products.map((p) => [String(p._id), p]));
  const pricesByProduct = new Map<string, typeof prices>();
  for (const pr of prices) {
    const k = String(pr.productId);
    const list = pricesByProduct.get(k) ?? [];
    list.push(pr);
    pricesByProduct.set(k, list);
  }

  let affectedCustomerVisitsCount = 0;
  let affectedOccurrencesCount = 0;
  let affectedPlannedExtrasCount = 0;
  let alreadySuppressedOccurrencesCount = 0;
  let estimatedChargeReductionPaise = 0;
  const quantityReductionByUnit = new Map<ProductBaseUnit, number>();

  for (const dateStr of dates) {
    for (const customer of customers) {
      const elig = resolveCustomerEligibilityOnDate(
        histByCust.get(String(customer._id)) ?? [],
        dateStr
      );
      const effStatus =
        dateStr >= todayIst && elig.status === 'UNKNOWN'
          ? customer.status
          : elig.status;
      if (effStatus !== CUSTOMER_STATUS.ACTIVE) continue;

      const shiftsVisited = new Set<string>();

      for (const sub of subsByCust.get(String(customer._id)) ?? []) {
        const prod = prodMap.get(String(sub.productId));
        if (!prod || prod.status !== PRODUCT_STATUS.ACTIVE) continue;
        const rev = findRevisionCoveringDate(
          revsBySub.get(String(sub._id)) ?? [],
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
          productId: prod._id,
          holidays: filteredHolidays,
          customerExceptions,
        });
        if (sup.suppressed) {
          alreadySuppressedOccurrencesCount += 1;
          continue;
        }

        const ov = resolveQuantityOverrideForOccurrence({
          dateStr,
          shift: rev.deliveryShift,
          customerId: customer._id,
          subscriptionId: sub._id,
          customerExceptions,
        });
        const qty = ov ? ov.overrideQuantityBase : rev.quantityBase;

        affectedOccurrencesCount += 1;
        shiftsVisited.add(rev.deliveryShift);
        quantityReductionByUnit.set(
          prod.baseUnit,
          (quantityReductionByUnit.get(prod.baseUnit) ?? 0) + qty
        );

        let pPaise: number | null = null;
        let pQty: number | null = null;
        if (rev.pricingMode === SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE) {
          pPaise = rev.fixedPricePaise ?? null;
          pQty = rev.fixedPricingQuantityBase ?? null;
        } else {
          const r = resolveEffectiveProductPrice(
            pricesByProduct.get(String(prod._id)) ?? [],
            dateStr
          );
          if (r) {
            pPaise = r.pricePaise;
            pQty = r.pricingQuantityBase;
          }
        }
        if (pPaise && pQty) {
          estimatedChargeReductionPaise += calculateLineAmountPaise(
            qty,
            pPaise,
            pQty
          );
        }
      }

      const extras = resolvePlannedExtrasForCustomerDate({
        dateStr,
        shift:
          applicableShift === EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS
            ? 'ALL'
            : applicableShift,
        customerId: customer._id,
        holidays: filteredHolidays,
        customerExceptions,
      });
      for (const extra of extras) {
        if (extra.suppression.suppressed) continue;
        const prod = prodMap.get(String(extra.exception.productId ?? ''));
        if (!prod || prod.status !== PRODUCT_STATUS.ACTIVE) continue;
        const qty = extra.exception.extraQuantityBase ?? 0;
        affectedPlannedExtrasCount += 1;
        shiftsVisited.add(extra.deliveryShift);
        quantityReductionByUnit.set(
          prod.baseUnit,
          (quantityReductionByUnit.get(prod.baseUnit) ?? 0) + qty
        );
        const r = resolveEffectiveProductPrice(
          pricesByProduct.get(String(prod._id)) ?? [],
          dateStr
        );
        if (r) {
          estimatedChargeReductionPaise += calculateLineAmountPaise(
            qty,
            r.pricePaise,
            r.pricingQuantityBase
          );
        }
      }

      affectedCustomerVisitsCount += shiftsVisited.size;
    }
  }

  let existingPendingItemsCount = 0;
  let existingProtectedCompletedItemsCount = 0;
  for (const item of existingItems) {
    if (!shiftMatchesApplicableShift(item.deliveryShift, applicableShift)) {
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

  return {
    startDate: input.startDate,
    endDateInclusive: input.endDateInclusive,
    applicableShift,
    affectedDaysCount: dates.length,
    affectedCustomerVisitsCount,
    affectedOccurrencesCount,
    affectedPlannedExtrasCount,
    alreadySuppressedOccurrencesCount,
    quantityReductionByUnit: Array.from(quantityReductionByUnit.entries()).map(
      ([baseUnit, quantityBase]) => ({ baseUnit, quantityBase })
    ),
    estimatedChargeReductionPaise,
    existingPendingItemsCount,
    existingProtectedCompletedItemsCount,
    overlappingHolidays: filteredHolidays
      .filter((h) => doShiftsOverlap(h.applicableShift, applicableShift))
      .map((h) => ({
        _id: String(h._id),
        holidayName: h.holidayName,
        startDate: h.startDate,
        endDateInclusive: h.endDateInclusive,
        applicableShift: h.applicableShift,
      })),
  };
}

export async function createShopHoliday(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  input: {
    holidayName: string;
    startDate: string;
    endDateInclusive: string;
    applicableShift?: ExceptionApplicableShift;
    reason?: string;
    notes?: string | null;
    autoReconcileToday?: boolean;
    operationId?: string;
    idempotencyKey?: string;
  };
}) {
  const todayIst = getIstBusinessDateString();
  validateHolidayDates({
    startDate: params.input.startDate,
    endDateInclusive: params.input.endDateInclusive,
    todayIst,
    allowPastStart: false,
  });

  const applicableShift =
    params.input.applicableShift ?? EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS;
  const idempKey =
    params.input.idempotencyKey?.trim() || params.input.operationId?.trim();
  const payload = {
    holidayName: params.input.holidayName.trim(),
    startDate: params.input.startDate,
    endDateInclusive: params.input.endDateInclusive,
    applicableShift,
    reason: params.input.reason?.trim() || params.input.holidayName.trim(),
    notes: params.input.notes?.trim() ?? null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CREATE_SHOP_HOLIDAY',
      idempotencyKey: idempKey,
      payload,
      session,
    });
    if (replay.replayed) return replay.response;

    await lockShopForHolidayMutation(params.shopId, session);

    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      params.input.startDate,
      params.input.endDateInclusive,
      session,
      'create a shop holiday'
    );

    const existing = await ShopHolidayModel.find({
      shopId: params.shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: params.input.endDateInclusive },
      endDateInclusive: { $gte: params.input.startDate },
    })
      .session(session ?? null)
      .lean();

    const conflict = existing.find((h) =>
      doShiftsOverlap(h.applicableShift, applicableShift)
    );
    if (conflict) {
      throw new AppError(
        409,
        'OVERLAPPING_SHOP_HOLIDAY',
        `A shop holiday (${conflict.holidayName}) already covers ${conflict.startDate} to ${conflict.endDateInclusive}.`
      );
    }

    const docs = await ShopHolidayModel.create(
      [
        {
          shopId: params.shopId,
          holidayName: params.input.holidayName.trim(),
          startDate: params.input.startDate,
          endDateInclusive: params.input.endDateInclusive,
          applicableShift,
          reason:
            params.input.reason?.trim() || params.input.holidayName.trim(),
          notes: params.input.notes?.trim() || null,
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          version: 1,
          createdBy: params.actorUserId,
          updatedBy: params.actorUserId,
        },
      ],
      session ? { session } : undefined
    );
    const holiday = Array.isArray(docs) ? docs[0] : docs;

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.SHOP_HOLIDAY,
      entityId: holiday._id,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: OPERATIONAL_EVENT_TYPES.SHOP_HOLIDAY_CREATED,
      effectiveStartDate: holiday.startDate,
      effectiveEndDateInclusive: holiday.endDateInclusive,
      previousValues: null,
      newValues: {
        holidayName: holiday.holidayName,
        applicableShift: holiday.applicableShift,
      },
      reason: holiday.reason,
      operationId: idempKey || null,
      session,
    });

    let reconciliation: Record<string, unknown> | null = null;
    if (
      params.input.autoReconcileToday !== false &&
      holiday.startDate <= todayIst &&
      holiday.endDateInclusive >= todayIst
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
        reason: `Auto-reconciled for Shop Holiday: ${holiday.holidayName}`,
        idempotencyKey: idempKey,
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;
    }

    const result = {
      holiday: holiday.toJSON(),
      reconciliation,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CREATE_SHOP_HOLIDAY',
      idempotencyKey: idempKey,
      payload,
      payloadHash: replay.payloadHash,
      responseStatusCode: 201,
      responseBody: result,
      session,
    });

    return result;
  }).then((result) => {
    const h = result?.holiday as
      | { _id?: unknown; startDate?: string; version?: number }
      | undefined;
    if (h?._id) {
      void emitCommittedBusinessEvent({
        eventId: `holiday:${String(h._id)}:CREATED:v${h.version ?? 1}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.SHOP_HOLIDAY_CHANGED,
        shopId: String(params.shopId),
        payload: {
          holidayId: String(h._id),
          action: 'CREATED',
          version: h.version ?? 1,
          startDate: h.startDate ?? '',
        },
      });
    }
    return result;
  });
}

export async function updateShopHoliday(params: {
  shopId: Types.ObjectId | string;
  holidayId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  input: {
    holidayName?: string;
    startDate?: string;
    endDateInclusive?: string;
    applicableShift?: ExceptionApplicableShift;
    reason?: string;
    notes?: string | null;
    expectedVersion?: number;
  };
}) {
  const todayIst = getIstBusinessDateString();

  return runCapacityTransaction(async (session) => {
    const holiday = await ShopHolidayModel.findOne({
      _id: params.holidayId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!holiday) {
      throw new AppError(404, 'SHOP_HOLIDAY_NOT_FOUND', 'Shop holiday not found.');
    }
    if (holiday.status === OPERATIONAL_EXCEPTION_STATUS.CANCELLED) {
      throw new AppError(
        409,
        'HOLIDAY_ALREADY_CANCELLED',
        'Cancelled holidays cannot be modified.'
      );
    }
    if (holiday.endDateInclusive < todayIst) {
      throw new AppError(
        409,
        'PAST_HOLIDAY_IMMUTABLE',
        'Completed past holidays cannot be modified.'
      );
    }
    if (
      params.input.expectedVersion !== undefined &&
      holiday.version !== params.input.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Shop holiday was modified concurrently. Refresh and retry.'
      );
    }

    await lockShopForHolidayMutation(params.shopId, session);

    const prevCoversToday =
      holiday.startDate <= todayIst && holiday.endDateInclusive >= todayIst;
    const nextStart = params.input.startDate ?? holiday.startDate;
    const nextEnd = params.input.endDateInclusive ?? holiday.endDateInclusive;

    if (holiday.startDate < todayIst && nextStart !== holiday.startDate) {
      throw new AppError(
        409,
        'IN_EFFECT_START_DATE_LOCKED',
        'An active holiday cannot change its start date.'
      );
    }
    validateHolidayDates({
      startDate: nextStart,
      endDateInclusive: nextEnd,
      todayIst,
      allowPastStart: holiday.startDate < todayIst,
    });

    const affectedStart =
      holiday.startDate < nextStart ? holiday.startDate : nextStart;
    const affectedEnd =
      holiday.endDateInclusive > nextEnd ? holiday.endDateInclusive : nextEnd;
    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      affectedStart,
      affectedEnd,
      session,
      'update a shop holiday'
    );
    await assertNoLockedDeliveriesInHolidayRange({
      shopId: params.shopId,
      startDate: affectedStart,
      endDateInclusive: affectedEnd,
      session,
    });

    const nextShift = params.input.applicableShift ?? holiday.applicableShift;
    const overlapping = await ShopHolidayModel.find({
      _id: { $ne: holiday._id },
      shopId: params.shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: nextEnd },
      endDateInclusive: { $gte: nextStart },
    })
      .session(session ?? null)
      .lean();
    const conflict = overlapping.find((h) =>
      doShiftsOverlap(h.applicableShift, nextShift)
    );
    if (conflict) {
      throw new AppError(
        409,
        'OVERLAPPING_SHOP_HOLIDAY',
        `A shop holiday (${conflict.holidayName}) already covers ${conflict.startDate} to ${conflict.endDateInclusive}.`
      );
    }

    const previousValues = {
      holidayName: holiday.holidayName,
      startDate: holiday.startDate,
      endDateInclusive: holiday.endDateInclusive,
      applicableShift: holiday.applicableShift,
      reason: holiday.reason,
    };

    if (params.input.holidayName !== undefined) {
      holiday.holidayName = params.input.holidayName.trim();
    }
    holiday.startDate = nextStart;
    holiday.endDateInclusive = nextEnd;
    if (params.input.applicableShift !== undefined) {
      holiday.applicableShift = params.input.applicableShift;
    }
    if (params.input.reason !== undefined) {
      holiday.reason = params.input.reason.trim();
    }
    if (params.input.notes !== undefined) {
      holiday.notes = params.input.notes?.trim() || null;
    }
    holiday.version += 1;
    holiday.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    await holiday.save(session ? { session } : undefined);

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.SHOP_HOLIDAY,
      entityId: holiday._id,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: OPERATIONAL_EVENT_TYPES.SHOP_HOLIDAY_UPDATED,
      effectiveStartDate: holiday.startDate,
      effectiveEndDateInclusive: holiday.endDateInclusive,
      previousValues,
      newValues: {
        holidayName: holiday.holidayName,
        startDate: holiday.startDate,
        endDateInclusive: holiday.endDateInclusive,
        applicableShift: holiday.applicableShift,
      },
      reason: holiday.reason,
      session,
    });

    const nextCoversToday =
      holiday.startDate <= todayIst && holiday.endDateInclusive >= todayIst;
    let reconciliation: Record<string, unknown> | null = null;
    if (prevCoversToday || nextCoversToday) {
      const recResult = await reconcileDailyDeliveriesInSession({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        targetDate: todayIst,
        todayIst,
        shift: 'ALL',
        syncPendingAssignments: true,
        reason: `Reconciled today deliveries after updating Shop Holiday: ${holiday.holidayName}`,
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;
    }

    return {
      holiday: holiday.toJSON(),
      reconciliation,
    };
  }).then((result) => {
    const h = result?.holiday as
      | { _id?: unknown; startDate?: string; version?: number }
      | undefined;
    if (h?._id) {
      void emitCommittedBusinessEvent({
        eventId: `holiday:${String(h._id)}:UPDATED:v${h.version ?? 1}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.SHOP_HOLIDAY_CHANGED,
        shopId: String(params.shopId),
        payload: {
          holidayId: String(h._id),
          action: 'UPDATED',
          version: h.version ?? 1,
          startDate: h.startDate ?? '',
        },
      });
    }
    return result;
  });
}

export async function cancelShopHoliday(params: {
  shopId: Types.ObjectId | string;
  holidayId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  reason?: string;
  expectedVersion?: number;
}) {
  const todayIst = getIstBusinessDateString();

  return runCapacityTransaction(async (session) => {
    const holiday = await ShopHolidayModel.findOne({
      _id: params.holidayId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!holiday) {
      throw new AppError(404, 'SHOP_HOLIDAY_NOT_FOUND', 'Shop holiday not found.');
    }
    if (holiday.status === OPERATIONAL_EXCEPTION_STATUS.CANCELLED) {
      throw new AppError(
        409,
        'HOLIDAY_ALREADY_CANCELLED',
        'Shop holiday is already cancelled.'
      );
    }
    if (holiday.endDateInclusive < todayIst) {
      throw new AppError(
        409,
        'PAST_HOLIDAY_IMMUTABLE',
        'Completed past holidays cannot be cancelled.'
      );
    }
    if (
      params.expectedVersion !== undefined &&
      holiday.version !== params.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Shop holiday was modified concurrently. Refresh and retry.'
      );
    }

    await lockShopForHolidayMutation(params.shopId, session);

    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      holiday.startDate,
      holiday.endDateInclusive,
      session,
      'cancel a shop holiday'
    );
    await assertNoLockedDeliveriesInHolidayRange({
      shopId: params.shopId,
      startDate: holiday.startDate,
      endDateInclusive: holiday.endDateInclusive,
      session,
    });

    const cancelReason =
      params.reason?.trim() || 'Shop holiday cancelled by Shop Owner';
    holiday.status = OPERATIONAL_EXCEPTION_STATUS.CANCELLED;
    holiday.cancelledBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    holiday.cancelledAt = new Date();
    holiday.cancellationReason = cancelReason;
    holiday.version += 1;
    holiday.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    await holiday.save(session ? { session } : undefined);

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.SHOP_HOLIDAY,
      entityId: holiday._id,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: OPERATIONAL_EVENT_TYPES.SHOP_HOLIDAY_CANCELLED,
      effectiveStartDate: holiday.startDate,
      effectiveEndDateInclusive: holiday.endDateInclusive,
      previousValues: { status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED },
      newValues: { status: OPERATIONAL_EXCEPTION_STATUS.CANCELLED },
      reason: cancelReason,
      session,
    });

    let reconciliation: Record<string, unknown> | null = null;
    if (holiday.startDate <= todayIst && holiday.endDateInclusive >= todayIst) {
      const recResult = await reconcileDailyDeliveriesInSession({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        targetDate: todayIst,
        todayIst,
        shift: 'ALL',
        syncPendingAssignments: true,
        reason: `Restored eligible pending deliveries after cancelling Shop Holiday: ${holiday.holidayName}`,
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;

      if (recResult.restoredPendingItemsCount > 0) {
        await recordOperationalEvent({
          shopId: params.shopId,
          entityType: OPERATIONAL_EVENT_ENTITY_TYPES.SHOP_HOLIDAY,
          entityId: holiday._id,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          eventType: OPERATIONAL_EVENT_TYPES.PENDING_DELIVERY_RESTORED,
          effectiveStartDate: todayIst,
          effectiveEndDateInclusive: todayIst,
          previousValues: null,
          newValues: {
            restoredPendingItemsCount: recResult.restoredPendingItemsCount,
          },
          reason: cancelReason,
          session,
        });
      }
    }

    return {
      holiday: holiday.toJSON(),
      reconciliation,
    };
  }).then((result) => {
    const h = result?.holiday as
      | { _id?: unknown; startDate?: string; version?: number }
      | undefined;
    if (h?._id) {
      void emitCommittedBusinessEvent({
        eventId: `holiday:${String(h._id)}:CANCELLED:v${h.version ?? 1}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.SHOP_HOLIDAY_CHANGED,
        shopId: String(params.shopId),
        payload: {
          holidayId: String(h._id),
          action: 'CANCELLED',
          version: h.version ?? 1,
          startDate: h.startDate ?? '',
        },
      });
    }
    return result;
  });
}
