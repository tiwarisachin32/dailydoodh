import mongoose, { type ClientSession, type Types } from 'mongoose';
import {
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_EVENT_TYPES,
  DELIVERY_ITEM_STATUS,
  DELIVERY_STOP_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  FULFILMENT_MODES,
  OPERATIONAL_EXCEPTION_STATUS,
  PICKUP_AUDIT_ACTIONS,
  PICKUP_ITEM_STATUS,
  PLATFORM_MODULES,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_FULFILMENT_MODES,
  TEMPORARY_ASSIGNMENT_STATUS,
  USER_ROLES,
  type ExceptionApplicableShift,
  type FulfilmentMode,
  type PickupStopStatus,
  type SubscriptionDeliveryShift,
  type SubscriptionFrequency,
  type SubscriptionFulfilmentMode,
  type WeekdayName,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import { DeliveryEventModel } from '../models/DeliveryEvent.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { DeliveryStopModel } from '../models/DeliveryStop.ts';
import { EmployeeLeaveModel } from '../models/EmployeeLeave.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { ShopHolidayModel } from '../models/ShopHoliday.ts';
import { TemporaryDeliveryAssignmentModel } from '../models/TemporaryDeliveryAssignment.ts';
import {
  addDaysToBusinessDate,
  diffBusinessDays,
  getIstBusinessDateString,
  getWeekdayForBusinessDate,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import {
  deriveDeliveryStopStatus,
  formatCustomerDeliveryAddress,
} from '../utils/deliveryMath.ts';
import { AppError } from '../utils/errors.ts';
import {
  isConcreteFulfilmentMode,
  normalizeSubscriptionFulfilmentMode,
  resolveConcreteFulfilmentForOccurrence,
  validateHybridFulfilmentSchedule,
  type FulfilmentResolutionSource,
  type HybridFulfilmentSchedule,
} from '../utils/fulfilmentResolver.ts';
import {
  derivePickupStopStatus,
  resolveFulfilmentMode,
  resolvePickupItemStatus,
} from '../utils/pickupMath.ts';
import {
  doesRecurrenceMatchDate,
  validateFrequencyConfiguration,
} from '../utils/scheduleMath.ts';
import { recordAuditLog } from './auditService.ts';
import { assertBillingPeriodOpenForMonth } from './financialCoreService.ts';
import {
  checkIdempotentReplay,
  saveIdempotentResponse,
} from './deliveryIdempotencyService.ts';
import {
  resolveEmployeeAssignmentForDate,
  resolveQuantityOverrideForOccurrence,
  resolveSuppressionsForOccurrence,
  type EmployeeCoverageResolution,
} from './operationalExceptionResolutionService.ts';
import {
  assertHybridModuleEntitlements,
  assertShopModuleEntitlement,
} from './moduleEntitlementService.ts';
import { runCapacityTransaction } from './shopCounterService.ts';

const MAX_READINESS_RANGE_DAYS = 90;
const MAX_PREVIEW_DAYS = 60;

export interface CustomerHomeDeliveryShape {
  _id: Types.ObjectId | string;
  fullName?: string;
  addressLine1?: string | null;
  routeId?: Types.ObjectId | string | null;
  assignedEmployeeId?: Types.ObjectId | string | null;
}

export interface HomeDeliveryReadinessResult {
  ready: true;
  firstShiftCoverage: EmployeeCoverageResolution;
}

/**
 * Validates that a customer is operationally ready for HOME_DELIVERY across
 * every business date and shift in `[startDate, endDateInclusive]`:
 *   1. Non-empty delivery address (`addressLine1`).
 *   2. Assigned delivery route (`routeId`).
 *   3. Assigned active home-delivery-authorized employee, with active
 *      temporary coverage whenever the assigned employee is on leave.
 */
export async function validateHomeDeliveryReadinessForRange(params: {
  shopId: Types.ObjectId | string;
  customer: CustomerHomeDeliveryShape;
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift | SubscriptionDeliveryShift;
  session?: ClientSession | null;
}): Promise<HomeDeliveryReadinessResult> {
  const { shopId, customer, startDate, endDateInclusive, applicableShift, session } =
    params;

  if (!customer.addressLine1 || customer.addressLine1.trim().length === 0) {
    throw new AppError(
      400,
      'DELIVERY_ADDRESS_REQUIRED',
      'Customer must have a delivery address on file before switching to Home Delivery.'
    );
  }

  if (!customer.routeId) {
    throw new AppError(
      400,
      'DELIVERY_ROUTE_REQUIRED',
      'Customer must be assigned to a delivery route before switching to Home Delivery.'
    );
  }

  if (!customer.assignedEmployeeId) {
    throw new AppError(
      400,
      'DELIVERY_EMPLOYEE_REQUIRED',
      'Customer must have an assigned delivery employee before switching to Home Delivery.'
    );
  }

  const spanDays = diffBusinessDays(endDateInclusive, startDate) + 1;
  if (spanDays < 1 || spanDays > MAX_READINESS_RANGE_DAYS) {
    throw new AppError(
      400,
      'INVALID_DATE_RANGE',
      `Temporary home delivery validation supports between 1 and ${MAX_READINESS_RANGE_DAYS} days.`
    );
  }

  const shifts: SubscriptionDeliveryShift[] =
    applicableShift === EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS
      ? [
          SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
          SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
        ]
      : [applicableShift as SubscriptionDeliveryShift];

  const [employees, leaves, temporaryAssignments] = await Promise.all([
    EmployeeProfileModel.find({
      shopId,
      status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
    })
      .select('_id permissions')
      .session(session ?? null)
      .lean(),
    EmployeeLeaveModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: endDateInclusive },
      endDateInclusive: { $gte: startDate },
    })
      .select('_id employeeId startDate endDateInclusive applicableShift status reason')
      .session(session ?? null)
      .lean(),
    TemporaryDeliveryAssignmentModel.find({
      shopId,
      status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
      startDate: { $lte: endDateInclusive },
      endDateInclusive: { $gte: startDate },
    })
      .select(
        '_id originalEmployeeId replacementEmployeeId assignmentScope routeId customerId startDate endDateInclusive applicableShift status reason'
      )
      .session(session ?? null)
      .lean(),
  ]);

  const activeDeliveryEmployeeIds = new Set<string>();
  for (const emp of employees) {
    if (emp.permissions?.canHandleHomeDelivery !== false) {
      activeDeliveryEmployeeIds.add(String(emp._id));
    }
  }

  const origEmpId = String(customer.assignedEmployeeId);
  let firstShiftCoverage: EmployeeCoverageResolution | null = null;

  for (let offset = 0; offset < spanDays; offset += 1) {
    const dateStr = addDaysToBusinessDate(startDate, offset);
    for (const shift of shifts) {
      const coverage = resolveEmployeeAssignmentForDate({
        customer,
        dateStr,
        shift,
        leaves,
        temporaryAssignments,
        activeEmployeeIdSet: activeDeliveryEmployeeIds,
      });

      const effectiveId = coverage.effectiveEmployeeId;
      if (
        !effectiveId ||
        coverage.coverageIssue ||
        !activeDeliveryEmployeeIds.has(effectiveId)
      ) {
        const isOrigInactive = !coverage.isOnLeave && !activeDeliveryEmployeeIds.has(origEmpId);
        throw new AppError(
          409,
          'DELIVERY_EMPLOYEE_UNAVAILABLE',
          isOrigInactive
            ? `Assigned delivery employee is inactive or does not have home delivery permission on ${dateStr} (${shift.toLowerCase()}).`
            : `No active home delivery employee is available on ${dateStr} (${shift.toLowerCase()}). Assign temporary coverage before switching to Home Delivery.`
        );
      }

      if (!firstShiftCoverage) {
        firstShiftCoverage = coverage;
      }
    }
  }

  return {
    ready: true,
    firstShiftCoverage: firstShiftCoverage!,
  };
}

export interface FulfilmentPreviewEntry {
  date: string;
  weekday: WeekdayName;
  shift: SubscriptionDeliveryShift;
  suppressed: boolean;
  suppressionReason: string | null;
  fulfilmentMode: FulfilmentMode;
  source: FulfilmentResolutionSource;
  overrideExceptionId: string | null;
  overrideReason: string | null;
  quantityOverrideBase: number | null;
}

/**
 * Generates an upcoming deterministic concrete fulfilment schedule preview
 * reusing `doesRecurrenceMatchDate`, suppression resolution, and
 * `resolveConcreteFulfilmentForOccurrence`. Read-only; zero DB writes.
 */
export async function previewSubscriptionFulfilmentSchedule(params: {
  shopId: Types.ObjectId | string;
  customerId: string;
  subscriptionId?: string | null;
  productId?: string | null;
  frequency: SubscriptionFrequency;
  selectedWeekdays?: WeekdayName[];
  intervalDays?: number | null;
  recurrenceAnchorDate?: string | null;
  deliveryShift: SubscriptionDeliveryShift;
  fulfilmentMode?: SubscriptionFulfilmentMode;
  hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
  startDate?: string;
  endDateExclusive?: string | null;
  days?: number;
}) {
  if (!mongoose.isValidObjectId(params.customerId)) {
    throw new AppError(400, 'INVALID_CUSTOMER_ID', 'Invalid customer ID.');
  }

  const customer = await CustomerModel.findOne({
    _id: params.customerId,
    shopId: params.shopId,
  })
    .select('_id fullName addressLine1 routeId assignedEmployeeId')
    .lean();
  if (!customer) {
    throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
  }

  const todayIst = getIstBusinessDateString();
  const windowStart = params.startDate?.trim() || todayIst;
  if (!isValidBusinessDateString(windowStart)) {
    throw new AppError(
      400,
      'INVALID_START_DATE',
      'Preview start date must be a valid YYYY-MM-DD business date.'
    );
  }
  const days = Math.min(
    MAX_PREVIEW_DAYS,
    Math.max(1, Math.trunc(params.days ?? 14))
  );
  const windowEnd = addDaysToBusinessDate(windowStart, days - 1);

  const freqConfig = validateFrequencyConfiguration({
    frequency: params.frequency,
    selectedWeekdays: params.selectedWeekdays,
    intervalDays: params.intervalDays,
  });
  const anchorDate = params.recurrenceAnchorDate?.trim() || windowStart;
  const subMode = normalizeSubscriptionFulfilmentMode(params.fulfilmentMode);
  const hybridSchedule =
    subMode === SUBSCRIPTION_FULFILMENT_MODES.HYBRID
      ? validateHybridFulfilmentSchedule(subMode, params.hybridFulfilmentSchedule)
      : undefined;

  if (subMode === SUBSCRIPTION_FULFILMENT_MODES.HYBRID) {
    await assertHybridModuleEntitlements({ shopId: params.shopId });
  } else if (subMode === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP) {
    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.PICKUP,
    });
  } else {
    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.DELIVERY,
    });
  }

  const [holidays, customerExceptions] = await Promise.all([
    ShopHolidayModel.find({
      shopId: params.shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: windowEnd },
      endDateInclusive: { $gte: windowStart },
    })
      .select(
        '_id startDate endDateInclusive applicableShift scopeType routeId status reason'
      )
      .lean(),
    CustomerDeliveryExceptionModel.find({
      shopId: params.shopId,
      customerId: customer._id,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: windowEnd },
      endDateInclusive: { $gte: windowStart },
    })
      .select(
        '_id customerId customerSubscriptionId productId exceptionType scopeType startDate endDateInclusive applicableShift overrideQuantityBase extraQuantityBase overrideFulfilmentMode recurrenceMode selectedWeekdays status reason'
      )
      .lean(),
  ]);

  const subscriptionIdStr = params.subscriptionId?.trim() || 'preview-sub';
  const productIdStr = params.productId?.trim() || 'preview-product';

  const entries: FulfilmentPreviewEntry[] = [];
  for (let offset = 0; offset < days; offset += 1) {
    const dateStr = addDaysToBusinessDate(windowStart, offset);
    if (params.endDateExclusive && dateStr >= params.endDateExclusive) {
      break;
    }
    const matches = doesRecurrenceMatchDate(
      {
        effectiveFromDate: windowStart,
        frequency: params.frequency,
        selectedWeekdays: freqConfig.selectedWeekdays,
        intervalDays: freqConfig.intervalDays,
        recurrenceAnchorDate: anchorDate,
      },
      dateStr
    );
    if (!matches) continue;

    const suppression = resolveSuppressionsForOccurrence({
      dateStr,
      shift: params.deliveryShift,
      customerId: customer._id,
      subscriptionId: subscriptionIdStr,
      productId: productIdStr,
      holidays,
      customerExceptions,
    });

    const concrete = resolveConcreteFulfilmentForOccurrence({
      dateStr,
      shift: params.deliveryShift,
      customerId: String(customer._id),
      subscriptionId: subscriptionIdStr,
      productId: productIdStr,
      revision: {
        fulfilmentMode: subMode,
        hybridFulfilmentSchedule: hybridSchedule,
      },
      customerExceptions,
    });

    const qtyOverride = params.subscriptionId
      ? resolveQuantityOverrideForOccurrence({
          dateStr,
          shift: params.deliveryShift,
          customerId: customer._id,
          subscriptionId: subscriptionIdStr,
          customerExceptions,
        })
      : null;

    entries.push({
      date: dateStr,
      weekday: getWeekdayForBusinessDate(dateStr),
      shift: params.deliveryShift,
      suppressed: suppression.suppressed,
      suppressionReason: suppression.suppressed
        ? `${suppression.primaryReasonType ?? 'SUPPRESSED'}: ${suppression.primaryReasonText ?? suppression.primaryReasonLabel ?? ''}`.trim()
        : null,
      fulfilmentMode: concrete.mode,
      source: concrete.source,
      overrideExceptionId: concrete.overrideExceptionId,
      overrideReason: concrete.overrideReason,
      quantityOverrideBase: qtyOverride?.overrideQuantityBase ?? null,
    });
  }

  return {
    windowStart,
    windowEnd,
    days,
    fulfilmentMode: subMode,
    entries,
    summary: {
      totalOccurrences: entries.length,
      homeDeliveryCount: entries.filter(
        (e) => !e.suppressed && e.fulfilmentMode === FULFILMENT_MODES.HOME_DELIVERY
      ).length,
      storePickupCount: entries.filter(
        (e) => !e.suppressed && e.fulfilmentMode === FULFILMENT_MODES.STORE_PICKUP
      ).length,
      suppressedCount: entries.filter((e) => e.suppressed).length,
      overriddenCount: entries.filter(
        (e) => !e.suppressed && e.source === 'TEMPORARY_OVERRIDE'
      ).length,
    },
  };
}

/**
 * Atomically switches an eligible, unlocked, PENDING generated DeliveryItem
 * between HOME_DELIVERY and STORE_PICKUP (Shop Owner only).
 *
 * Uses `runCapacityTransaction`, idempotency replay protection, optimistic
 * concurrency (`version` + atomic `findOneAndUpdate`), and recalculates the
 * shared parent `DeliveryStop` (`hasMixedFulfilment`, `fulfilmentMode`,
 * `status`, `pickupStatus`) without dropping or replacing the stop unique index.
 */
export async function switchPendingOccurrenceFulfilment(params: {
  shopId: Types.ObjectId | string;
  itemId: string;
  actorUserId: Types.ObjectId | string;
  targetFulfilmentMode: FulfilmentMode;
  reason?: string;
  expectedVersion?: number;
  operationId?: string;
  idempotencyKey?: string;
}) {
  const {
    shopId,
    itemId,
    actorUserId,
    targetFulfilmentMode,
    reason,
    expectedVersion,
  } = params;

  if (!isConcreteFulfilmentMode(targetFulfilmentMode)) {
    throw new AppError(
      400,
      'INVALID_FULFILMENT_MODE',
      'Target fulfilment mode must be HOME_DELIVERY or STORE_PICKUP.'
    );
  }
  if (!mongoose.isValidObjectId(itemId)) {
    throw new AppError(400, 'INVALID_OCCURRENCE_ID', 'Invalid delivery item ID.');
  }

  const idempKey = params.idempotencyKey?.trim() || params.operationId?.trim();
  const idempPayload = {
    itemId,
    targetFulfilmentMode,
    reason: reason?.trim() || null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId,
      actorUserId,
      operationType: 'SWITCH_FULFILMENT',
      idempotencyKey: idempKey,
      payload: idempPayload,
      session,
    });
    if (replay.replayed) return replay.response;

    await assertShopModuleEntitlement({
      shopId,
      module:
        targetFulfilmentMode === FULFILMENT_MODES.STORE_PICKUP
          ? PLATFORM_MODULES.PICKUP
          : PLATFORM_MODULES.DELIVERY,
      session,
    });

    const existing = await DeliveryItemModel.findOne({
      _id: itemId,
      shopId,
    }).session(session ?? null);

    if (!existing) {
      throw new AppError(
        404,
        'OCCURRENCE_NOT_FOUND',
        'Scheduled delivery or pickup item not found.'
      );
    }

    if (
      expectedVersion !== undefined &&
      existing.version !== expectedVersion
    ) {
      throw new AppError(
        409,
        'OCCURRENCE_CONCURRENT_MODIFICATION',
        'This item was modified concurrently. Refresh and try again.'
      );
    }

    if (existing.billingLockStatus !== DELIVERY_BILLING_LOCK_STATUS.UNLOCKED) {
      throw new AppError(
        409,
        'OCCURRENCE_LOCKED',
        'Cannot change fulfilment mode for an invoice-locked or billed item.'
      );
    }

    const monthKey = existing.deliveryDate.slice(0, 7);
    await assertBillingPeriodOpenForMonth(
      shopId,
      monthKey,
      session,
      'switch occurrence fulfilment mode'
    );

    const currentMode = resolveFulfilmentMode(existing.fulfilmentMode);
    const currentPickupStatus = existing.pickupStatus
      ? resolvePickupItemStatus(existing)
      : null;

    if (
      existing.status !== DELIVERY_ITEM_STATUS.PENDING ||
      (currentMode === FULFILMENT_MODES.STORE_PICKUP &&
        currentPickupStatus !== null &&
        currentPickupStatus !== PICKUP_ITEM_STATUS.PENDING)
    ) {
      throw new AppError(
        409,
        'OCCURRENCE_NOT_PENDING',
        'Only pending, uncompleted items can be switched between Home Delivery and Store Pickup.'
      );
    }

    if (currentMode === targetFulfilmentMode) {
      throw new AppError(
        409,
        'ALREADY_IN_TARGET_FULFILMENT',
        `This item is already scheduled for ${targetFulfilmentMode === FULFILMENT_MODES.STORE_PICKUP ? 'Store Pickup' : 'Home Delivery'}.`
      );
    }

    let resolvedCoverage: EmployeeCoverageResolution | null = null;
    let customerDoc: {
      _id: Types.ObjectId;
      fullName?: string;
      addressLine1?: string | null;
      addressLine2?: string | null;
      landmark?: string | null;
      area?: string | null;
      city?: string | null;
      pincode?: string | null;
      routeId?: Types.ObjectId | null;
      assignedEmployeeId?: Types.ObjectId | null;
      deliverySequence?: number | null;
    } | null = null;

    if (targetFulfilmentMode === FULFILMENT_MODES.HOME_DELIVERY) {
      customerDoc = await CustomerModel.findOne({
        _id: existing.customerId,
        shopId,
      })
        .select(
          '_id fullName addressLine1 addressLine2 landmark area city pincode routeId assignedEmployeeId deliverySequence'
        )
        .session(session ?? null)
        .lean();
      if (!customerDoc) {
        throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
      }

      const readiness = await validateHomeDeliveryReadinessForRange({
        shopId,
        customer: customerDoc,
        startDate: existing.deliveryDate,
        endDateInclusive: existing.deliveryDate,
        applicableShift: existing.deliveryShift,
        session,
      });
      resolvedCoverage = readiness.firstShiftCoverage;
    }

    const updatedItem = await DeliveryItemModel.findOneAndUpdate(
      {
        _id: existing._id,
        shopId,
        version: existing.version,
        status: DELIVERY_ITEM_STATUS.PENDING,
        billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
      },
      {
        $set: {
          fulfilmentMode: targetFulfilmentMode,
          pickupStatus:
            targetFulfilmentMode === FULFILMENT_MODES.STORE_PICKUP
              ? PICKUP_ITEM_STATUS.PENDING
              : null,
          updatedBy: actorUserId,
        },
        $inc: { version: 1 },
      },
      { new: true, session: session ?? undefined }
    );

    if (!updatedItem) {
      throw new AppError(
        409,
        'OCCURRENCE_CONCURRENT_MODIFICATION',
        'This item was modified concurrently. Refresh and try again.'
      );
    }

    // Recompute parent DeliveryStop channel metadata & dual statuses from sibling items
    const siblingItems = await DeliveryItemModel.find({
      shopId,
      deliveryStopId: existing.deliveryStopId,
    })
      .session(session ?? null)
      .lean();

    const homeItems = siblingItems.filter(
      (i) => resolveFulfilmentMode(i.fulfilmentMode) === FULFILMENT_MODES.HOME_DELIVERY
    );
    const pickupItems = siblingItems.filter(
      (i) => resolveFulfilmentMode(i.fulfilmentMode) === FULFILMENT_MODES.STORE_PICKUP
    );

    const hasHome = homeItems.length > 0;
    const hasPickup = pickupItems.length > 0;
    const hasMixedFulfilment = hasHome && hasPickup;
    const nextStopFulfilmentMode: FulfilmentMode = hasHome
      ? FULFILMENT_MODES.HOME_DELIVERY
      : FULFILMENT_MODES.STORE_PICKUP;
    const nextPickupStatus: PickupStopStatus | null = hasPickup
      ? derivePickupStopStatus(pickupItems.map((i) => resolvePickupItemStatus(i)))
          .pickupStatus
      : null;

    const stopSet: Record<string, unknown> = {
      fulfilmentMode: nextStopFulfilmentMode,
      hasMixedFulfilment,
      pickupStatus: nextPickupStatus,
    };

    if (hasHome) {
      stopSet.status = deriveDeliveryStopStatus(homeItems.map((i) => i.status));
    } else if (!hasHome && hasPickup) {
      stopSet.status = DELIVERY_STOP_STATUS.PENDING;
    }

    if (
      targetFulfilmentMode === FULFILMENT_MODES.HOME_DELIVERY &&
      resolvedCoverage &&
      customerDoc
    ) {
      stopSet.assignedEmployeeId = resolvedCoverage.effectiveEmployeeId
        ? new mongoose.Types.ObjectId(resolvedCoverage.effectiveEmployeeId)
        : null;
      stopSet.routeId = customerDoc.routeId ?? null;
      stopSet.deliverySequence = customerDoc.deliverySequence ?? null;
      stopSet.deliveryAddressSnapshot = formatCustomerDeliveryAddress({
        addressLine1: customerDoc.addressLine1 ?? '',
        addressLine2: customerDoc.addressLine2 ?? null,
        landmark: customerDoc.landmark ?? null,
        city: customerDoc.city ?? null,
      });
      stopSet.temporaryAssignmentId = resolvedCoverage.temporaryAssignmentId
        ? new mongoose.Types.ObjectId(resolvedCoverage.temporaryAssignmentId)
        : null;
      stopSet.originalAssignedEmployeeId = resolvedCoverage.isTemporaryCoverage &&
        resolvedCoverage.originalEmployeeId
        ? new mongoose.Types.ObjectId(resolvedCoverage.originalEmployeeId)
        : null;
      stopSet.isTemporaryCoverage = Boolean(resolvedCoverage.isTemporaryCoverage);
    }

    const updatedStop = await DeliveryStopModel.findOneAndUpdate(
      { _id: existing.deliveryStopId, shopId },
      { $set: stopSet, $inc: { version: 1 } },
      { new: true, session: session ?? undefined }
    );

    const trimmedReason =
      reason?.trim() ||
      `Switched fulfilment from ${currentMode} to ${targetFulfilmentMode}`;

    await DeliveryEventModel.create(
      [
        {
          shopId,
          deliveryStopId: existing.deliveryStopId,
          deliveryItemId: existing._id,
          deliveryDate: existing.deliveryDate,
          deliveryShift: existing.deliveryShift,
          eventType: DELIVERY_EVENT_TYPES.FULFILMENT_SWITCHED,
          actorUserId,
          actorRole: USER_ROLES.SHOP_OWNER,
          previousValues: {
            fulfilmentMode: currentMode,
            pickupStatus: existing.pickupStatus ?? null,
          },
          newValues: {
            fulfilmentMode: targetFulfilmentMode,
            pickupStatus: updatedItem.pickupStatus ?? null,
            hasMixedFulfilment,
          },
          reason: trimmedReason,
          operationId: idempKey || null,
        } as never,
      ],
      session ? { session } : undefined
    );

    await recordAuditLog({
      shopId,
      actorUserId,
      action: PICKUP_AUDIT_ACTIONS.FULFILMENT_SWITCHED,
      entityType: 'DeliveryItem',
      entityId: String(existing._id),
      metadata: {
        deliveryStopId: String(existing.deliveryStopId),
        customerId: String(existing.customerId),
        deliveryDate: existing.deliveryDate,
        deliveryShift: existing.deliveryShift,
        previousFulfilmentMode: currentMode,
        newFulfilmentMode: targetFulfilmentMode,
        hasMixedFulfilment,
        reason: trimmedReason,
      },
      session,
    });

    const response = {
      item: updatedItem.toJSON(),
      stop: updatedStop ? updatedStop.toJSON() : null,
      previousFulfilmentMode: currentMode,
      newFulfilmentMode: targetFulfilmentMode,
      hasMixedFulfilment,
    };

    if (idempKey && !replay.replayed) {
      await saveIdempotentResponse({
        shopId,
        actorUserId,
        operationType: 'SWITCH_FULFILMENT',
        idempotencyKey: idempKey,
        payload: idempPayload,
        payloadHash: replay.payloadHash,
        responseStatusCode: 200,
        responseBody: response,
        session,
      });
    }

    return response;
  });
}
