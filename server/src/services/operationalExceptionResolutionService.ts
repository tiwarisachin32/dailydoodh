import type { Types } from 'mongoose';
import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  EXCEPTION_SCOPE_TYPES,
  EXTRA_RECURRENCE_MODES,
  OPERATIONAL_DISPLAY_STATES,
  OPERATIONAL_EXCEPTION_STATUS,
  PRODUCT_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  TEMPORARY_ASSIGNMENT_SCOPES,
  TEMPORARY_ASSIGNMENT_STATUS,
  type ExceptionApplicableShift,
  type OperationalDisplayState,
  type SubscriptionDeliveryShift,
  type SuppressionExceptionType,
} from '../constants/domain.ts';
import type { ICustomerDeliveryException } from '../models/CustomerDeliveryException.ts';
import type { IEmployeeLeave } from '../models/EmployeeLeave.ts';
import type { IShopHoliday } from '../models/ShopHoliday.ts';
import type { ITemporaryDeliveryAssignment } from '../models/TemporaryDeliveryAssignment.ts';
import {
  addDaysToBusinessDate,
  getIstBusinessDateString,
  getWeekdayForBusinessDate,
} from '../utils/dateTime.ts';
import {
  doesRecurrenceMatchDate,
  findRevisionCoveringDate,
  resolveCustomerEligibilityOnDate,
  type SchedulableRevisionShape,
} from '../utils/scheduleMath.ts';

export type CustomerExceptionLike = Pick<
  ICustomerDeliveryException,
  | '_id'
  | 'customerId'
  | 'customerSubscriptionId'
  | 'productId'
  | 'exceptionType'
  | 'scopeType'
  | 'startDate'
  | 'endDateInclusive'
  | 'applicableShift'
  | 'overrideQuantityBase'
  | 'extraQuantityBase'
  | 'overrideFulfilmentMode'
  | 'recurrenceMode'
  | 'selectedWeekdays'
  | 'status'
  | 'reason'
>;

export type ShopHolidayLike = Pick<
  IShopHoliday,
  '_id' | 'holidayName' | 'startDate' | 'endDateInclusive' | 'applicableShift' | 'status' | 'reason'
>;

export type EmployeeLeaveLike = Pick<
  IEmployeeLeave,
  '_id' | 'employeeId' | 'startDate' | 'endDateInclusive' | 'applicableShift' | 'leaveType' | 'status' | 'reason'
>;

export type TemporaryAssignmentLike = Pick<
  ITemporaryDeliveryAssignment,
  | '_id'
  | 'employeeLeaveId'
  | 'originalEmployeeId'
  | 'replacementEmployeeId'
  | 'customerId'
  | 'routeId'
  | 'startDate'
  | 'endDateInclusive'
  | 'applicableShift'
  | 'assignmentScope'
  | 'status'
  | 'reason'
>;

export interface SuppressionReasonItem {
  type: SuppressionExceptionType;
  id: string;
  label: string;
  reason: string;
}

export interface OccurrenceSuppressionResolution {
  suppressed: boolean;
  primaryReasonType: SuppressionExceptionType | null;
  primaryReasonId: string | null;
  primaryReasonLabel: string | null;
  primaryReasonText: string | null;
  reasons: SuppressionReasonItem[];
}

export interface QuantityOverrideResolution {
  exceptionId: string;
  overrideQuantityBase: number;
  reason: string;
}

export interface EmployeeCoverageResolution {
  effectiveEmployeeId: string | null;
  originalEmployeeId: string | null;
  isOnLeave: boolean;
  leaveId: string | null;
  temporaryAssignmentId: string | null;
  isTemporaryCoverage: boolean;
  coverageIssue: 'LEAVE_WITHOUT_REPLACEMENT' | 'REPLACEMENT_UNAVAILABLE' | null;
}

export function deriveOperationalDisplayState(
  status: string,
  startDate: string,
  endDateInclusive: string,
  todayIst: string = getIstBusinessDateString()
): OperationalDisplayState {
  if (status === OPERATIONAL_EXCEPTION_STATUS.CANCELLED) {
    return OPERATIONAL_DISPLAY_STATES.CANCELLED;
  }
  if (todayIst < startDate) {
    return OPERATIONAL_DISPLAY_STATES.UPCOMING;
  }
  if (todayIst > endDateInclusive) {
    return OPERATIONAL_DISPLAY_STATES.COMPLETED;
  }
  return OPERATIONAL_DISPLAY_STATES.IN_EFFECT;
}

export function doDateRangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return startA <= endB && startB <= endA;
}

export function doShiftsOverlap(
  shiftA: ExceptionApplicableShift | SubscriptionDeliveryShift,
  shiftB: ExceptionApplicableShift | SubscriptionDeliveryShift
): boolean {
  if (
    shiftA === EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS ||
    shiftB === EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS
  ) {
    return true;
  }
  return shiftA === shiftB;
}

export function shiftMatchesApplicableShift(
  targetShift: SubscriptionDeliveryShift,
  applicableShift: ExceptionApplicableShift
): boolean {
  return (
    applicableShift === EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS ||
    applicableShift === targetShift
  );
}

export function isDateWithinInclusiveRange(
  dateStr: string,
  startDate: string,
  endDateInclusive: string
): boolean {
  return dateStr >= startDate && dateStr <= endDateInclusive;
}

export function buildPlannedExtraOccurrenceKey(
  exceptionId: Types.ObjectId | string,
  deliveryDate: string,
  deliveryShift: SubscriptionDeliveryShift
): string {
  return `P5EXTRA:${String(exceptionId)}:${deliveryDate}:${deliveryShift}`;
}

export function doesExtraExceptionMatchDate(
  exception: Pick<
    CustomerExceptionLike,
    'exceptionType' | 'status' | 'startDate' | 'endDateInclusive' | 'recurrenceMode' | 'selectedWeekdays'
  >,
  dateStr: string
): boolean {
  if (
    exception.exceptionType !== CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT ||
    exception.status !== OPERATIONAL_EXCEPTION_STATUS.SCHEDULED
  ) {
    return false;
  }
  if (!isDateWithinInclusiveRange(dateStr, exception.startDate, exception.endDateInclusive)) {
    return false;
  }
  if (exception.recurrenceMode === EXTRA_RECURRENCE_MODES.SINGLE_DATE) {
    return dateStr === exception.startDate;
  }
  if (exception.recurrenceMode === EXTRA_RECURRENCE_MODES.SELECTED_WEEKDAYS) {
    const weekday = getWeekdayForBusinessDate(dateStr);
    return (exception.selectedWeekdays ?? []).includes(weekday);
  }
  return true;
}

export function resolveSuppressionsForOccurrence(params: {
  dateStr: string;
  shift: SubscriptionDeliveryShift;
  customerId: Types.ObjectId | string;
  subscriptionId: Types.ObjectId | string | null;
  productId: Types.ObjectId | string;
  holidays: readonly ShopHolidayLike[];
  customerExceptions: readonly CustomerExceptionLike[];
}): OccurrenceSuppressionResolution {
  const reasons: SuppressionReasonItem[] = [];
  const custIdStr = String(params.customerId);
  const subIdStr = params.subscriptionId ? String(params.subscriptionId) : null;
  const prodIdStr = String(params.productId);

  // 1. Shop Holidays
  for (const h of params.holidays) {
    if (h.status !== OPERATIONAL_EXCEPTION_STATUS.SCHEDULED) continue;
    if (!isDateWithinInclusiveRange(params.dateStr, h.startDate, h.endDateInclusive)) {
      continue;
    }
    if (!shiftMatchesApplicableShift(params.shift, h.applicableShift)) continue;
    reasons.push({
      type: 'SHOP_HOLIDAY',
      id: String(h._id),
      label: `Shop Holiday: ${h.holidayName}`,
      reason: h.reason || h.holidayName,
    });
  }

  // 2. Customer Vacations & Single-Day Skips
  for (const ex of params.customerExceptions) {
    if (ex.status !== OPERATIONAL_EXCEPTION_STATUS.SCHEDULED) continue;
    if (String(ex.customerId) !== custIdStr) continue;
    if (
      ex.exceptionType !== CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION &&
      ex.exceptionType !== CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY
    ) {
      continue;
    }
    if (!isDateWithinInclusiveRange(params.dateStr, ex.startDate, ex.endDateInclusive)) {
      continue;
    }
    if (!shiftMatchesApplicableShift(params.shift, ex.applicableShift)) continue;

    let scopeMatches = false;
    if (ex.scopeType === EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS) {
      scopeMatches = true;
    } else if (ex.scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION) {
      scopeMatches = subIdStr !== null && String(ex.customerSubscriptionId ?? '') === subIdStr;
    } else if (ex.scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT) {
      scopeMatches = String(ex.productId ?? '') === prodIdStr;
    }

    if (!scopeMatches) continue;

    reasons.push({
      type:
        ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION
          ? 'VACATION'
          : 'SKIP_DELIVERY',
      id: String(ex._id),
      label:
        ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION
          ? 'Customer Vacation'
          : 'Planned Delivery Skip',
      reason: ex.reason,
    });
  }

  if (reasons.length === 0) {
    return {
      suppressed: false,
      primaryReasonType: null,
      primaryReasonId: null,
      primaryReasonLabel: null,
      primaryReasonText: null,
      reasons: [],
    };
  }

  // Deterministic attribution priority: SHOP_HOLIDAY -> VACATION -> SKIP_DELIVERY
  const primary =
    reasons.find((r) => r.type === 'SHOP_HOLIDAY') ??
    reasons.find((r) => r.type === 'VACATION') ??
    reasons[0];

  return {
    suppressed: true,
    primaryReasonType: primary.type,
    primaryReasonId: primary.id,
    primaryReasonLabel: primary.label,
    primaryReasonText: primary.reason,
    reasons,
  };
}

export function resolveQuantityOverrideForOccurrence(params: {
  dateStr: string;
  shift: SubscriptionDeliveryShift;
  customerId: Types.ObjectId | string;
  subscriptionId: Types.ObjectId | string;
  customerExceptions: readonly CustomerExceptionLike[];
}): QuantityOverrideResolution | null {
  const custIdStr = String(params.customerId);
  const subIdStr = String(params.subscriptionId);

  const matching = params.customerExceptions.filter(
    (ex) =>
      ex.status === OPERATIONAL_EXCEPTION_STATUS.SCHEDULED &&
      ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE &&
      String(ex.customerId) === custIdStr &&
      String(ex.customerSubscriptionId ?? '') === subIdStr &&
      isDateWithinInclusiveRange(params.dateStr, ex.startDate, ex.endDateInclusive) &&
      shiftMatchesApplicableShift(params.shift, ex.applicableShift) &&
      typeof ex.overrideQuantityBase === 'number' &&
      ex.overrideQuantityBase > 0
  );

  if (matching.length === 0) return null;

  // Deterministic tie-breaker if legacy overlapping records ever exist: latest startDate then newest _id
  const chosen = [...matching].sort((a, b) => {
    const startCmp = b.startDate.localeCompare(a.startDate);
    if (startCmp !== 0) return startCmp;
    return String(b._id).localeCompare(String(a._id));
  })[0];

  return {
    exceptionId: String(chosen._id),
    overrideQuantityBase: chosen.overrideQuantityBase!,
    reason: chosen.reason,
  };
}

export function resolvePlannedExtrasForCustomerDate(params: {
  dateStr: string;
  shift?: 'ALL' | SubscriptionDeliveryShift;
  customerId: Types.ObjectId | string;
  holidays: readonly ShopHolidayLike[];
  customerExceptions: readonly CustomerExceptionLike[];
}): Array<{
  exception: CustomerExceptionLike;
  deliveryShift: SubscriptionDeliveryShift;
  suppression: OccurrenceSuppressionResolution;
}> {
  const custIdStr = String(params.customerId);
  const results: Array<{
    exception: CustomerExceptionLike;
    deliveryShift: SubscriptionDeliveryShift;
    suppression: OccurrenceSuppressionResolution;
  }> = [];

  for (const ex of params.customerExceptions) {
    if (String(ex.customerId) !== custIdStr) continue;
    if (!doesExtraExceptionMatchDate(ex, params.dateStr)) continue;
    if (
      ex.applicableShift !== SUBSCRIPTION_DELIVERY_SHIFTS.MORNING &&
      ex.applicableShift !== SUBSCRIPTION_DELIVERY_SHIFTS.EVENING
    ) {
      continue;
    }
    if (params.shift && params.shift !== 'ALL' && ex.applicableShift !== params.shift) {
      continue;
    }
    if (!ex.productId || !ex.extraQuantityBase || ex.extraQuantityBase <= 0) {
      continue;
    }

    const suppression = resolveSuppressionsForOccurrence({
      dateStr: params.dateStr,
      shift: ex.applicableShift,
      customerId: ex.customerId,
      subscriptionId: null,
      productId: ex.productId,
      holidays: params.holidays,
      customerExceptions: params.customerExceptions,
    });

    results.push({
      exception: ex,
      deliveryShift: ex.applicableShift,
      suppression,
    });
  }

  return results;
}

export function isEmployeeOnLeave(params: {
  employeeId: Types.ObjectId | string;
  dateStr: string;
  shift: SubscriptionDeliveryShift;
  leaves: readonly EmployeeLeaveLike[];
}): EmployeeLeaveLike | null {
  const empIdStr = String(params.employeeId);
  for (const leave of params.leaves) {
    if (leave.status !== OPERATIONAL_EXCEPTION_STATUS.SCHEDULED) continue;
    if (String(leave.employeeId) !== empIdStr) continue;
    if (!isDateWithinInclusiveRange(params.dateStr, leave.startDate, leave.endDateInclusive)) {
      continue;
    }
    if (!shiftMatchesApplicableShift(params.shift, leave.applicableShift)) continue;
    return leave;
  }
  return null;
}

export function resolveEmployeeAssignmentForDate(params: {
  customer: {
    _id: Types.ObjectId | string;
    assignedEmployeeId?: Types.ObjectId | string | null;
    routeId?: Types.ObjectId | string | null;
  };
  dateStr: string;
  shift: SubscriptionDeliveryShift;
  leaves: readonly EmployeeLeaveLike[];
  temporaryAssignments: readonly TemporaryAssignmentLike[];
  activeEmployeeIdSet: ReadonlySet<string>;
}): EmployeeCoverageResolution {
  const origEmpId = params.customer.assignedEmployeeId
    ? String(params.customer.assignedEmployeeId)
    : null;

  if (!origEmpId) {
    return {
      effectiveEmployeeId: null,
      originalEmployeeId: null,
      isOnLeave: false,
      leaveId: null,
      temporaryAssignmentId: null,
      isTemporaryCoverage: false,
      coverageIssue: null,
    };
  }

  const activeLeave = isEmployeeOnLeave({
    employeeId: origEmpId,
    dateStr: params.dateStr,
    shift: params.shift,
    leaves: params.leaves,
  });

  if (!activeLeave) {
    return {
      effectiveEmployeeId: origEmpId,
      originalEmployeeId: origEmpId,
      isOnLeave: false,
      leaveId: null,
      temporaryAssignmentId: null,
      isTemporaryCoverage: false,
      coverageIssue: null,
    };
  }

  const custIdStr = String(params.customer._id);
  const routeIdStr = params.customer.routeId ? String(params.customer.routeId) : null;

  const matchingAssignments = params.temporaryAssignments.filter((ta) => {
    if (ta.status !== TEMPORARY_ASSIGNMENT_STATUS.ACTIVE) return false;
    if (String(ta.originalEmployeeId) !== origEmpId) return false;
    if (!isDateWithinInclusiveRange(params.dateStr, ta.startDate, ta.endDateInclusive)) {
      return false;
    }
    if (!shiftMatchesApplicableShift(params.shift, ta.applicableShift)) return false;

    if (ta.assignmentScope === TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_CUSTOMER) {
      return String(ta.customerId ?? '') === custIdStr;
    }
    if (ta.assignmentScope === TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_ROUTE) {
      return routeIdStr !== null && String(ta.routeId ?? '') === routeIdStr;
    }
    return ta.assignmentScope === TEMPORARY_ASSIGNMENT_SCOPES.ALL_AFFECTED_CUSTOMERS;
  });

  if (matchingAssignments.length === 0) {
    return {
      effectiveEmployeeId: null,
      originalEmployeeId: origEmpId,
      isOnLeave: true,
      leaveId: String(activeLeave._id),
      temporaryAssignmentId: null,
      isTemporaryCoverage: false,
      coverageIssue: 'LEAVE_WITHOUT_REPLACEMENT',
    };
  }

  const scopeRank = (scope: string): number => {
    if (scope === TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_CUSTOMER) return 1;
    if (scope === TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_ROUTE) return 2;
    return 3;
  };

  const chosen = [...matchingAssignments].sort((a, b) => {
    const rankDiff = scopeRank(a.assignmentScope) - scopeRank(b.assignmentScope);
    if (rankDiff !== 0) return rankDiff;
    return String(b._id).localeCompare(String(a._id));
  })[0];

  const replacementId = chosen.replacementEmployeeId
    ? String(chosen.replacementEmployeeId)
    : null;

  if (!replacementId) {
    return {
      effectiveEmployeeId: null,
      originalEmployeeId: origEmpId,
      isOnLeave: true,
      leaveId: String(activeLeave._id),
      temporaryAssignmentId: String(chosen._id),
      isTemporaryCoverage: false,
      coverageIssue: 'LEAVE_WITHOUT_REPLACEMENT',
    };
  }

  const replacementIsActive = params.activeEmployeeIdSet.has(replacementId);
  const replacementLeave = isEmployeeOnLeave({
    employeeId: replacementId,
    dateStr: params.dateStr,
    shift: params.shift,
    leaves: params.leaves,
  });

  if (!replacementIsActive || replacementLeave !== null) {
    return {
      effectiveEmployeeId: null,
      originalEmployeeId: origEmpId,
      isOnLeave: true,
      leaveId: String(activeLeave._id),
      temporaryAssignmentId: String(chosen._id),
      isTemporaryCoverage: false,
      coverageIssue: 'REPLACEMENT_UNAVAILABLE',
    };
  }

  return {
    effectiveEmployeeId: replacementId,
    originalEmployeeId: origEmpId,
    isOnLeave: true,
    leaveId: String(activeLeave._id),
    temporaryAssignmentId: String(chosen._id),
    isTemporaryCoverage: true,
    coverageIssue: null,
  };
}

export function computeNextEligibleDeliveryDate(params: {
  customer: { _id: Types.ObjectId | string; status: string };
  statusHistory: Parameters<typeof resolveCustomerEligibilityOnDate>[0];
  subscriptions: Array<{
    _id: Types.ObjectId | string;
    productId: Types.ObjectId | string;
    status: string;
  }>;
  revisionsBySub: Map<
    string,
    Array<
      SchedulableRevisionShape & {
        revisionNumber?: number;
        deliveryShift: SubscriptionDeliveryShift;
      }
    >
  >;
  productMap: Map<string, { status: string; deactivatedAt?: Date | null }>;
  holidays: readonly ShopHolidayLike[];
  customerExceptions: readonly CustomerExceptionLike[];
  startFromDate: string;
  todayIst?: string;
  maxLookaheadDays?: number;
}): {
  nextEligibleDate: string | null;
  shifts: SubscriptionDeliveryShift[];
} {
  const todayIst = params.todayIst ?? getIstBusinessDateString();
  const maxDays = params.maxLookaheadDays ?? 90;

  for (let offset = 0; offset < maxDays; offset += 1) {
    const dateStr = addDaysToBusinessDate(params.startFromDate, offset);
    const elig = resolveCustomerEligibilityOnDate(params.statusHistory, dateStr);
    const effectiveCustStatus =
      dateStr >= todayIst && elig.status === 'UNKNOWN'
        ? params.customer.status
        : elig.status;

    if (effectiveCustStatus !== CUSTOMER_STATUS.ACTIVE) continue;

    const matchingShifts = new Set<SubscriptionDeliveryShift>();

    for (const sub of params.subscriptions) {
      if (sub.status !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) continue;
      const product = params.productMap.get(String(sub.productId));
      if (!product) continue;
      const prodDeactivated = product.deactivatedAt
        ? getIstBusinessDateString(new Date(product.deactivatedAt))
        : null;
      if (
        product.status === PRODUCT_STATUS.INACTIVE &&
        (!prodDeactivated || dateStr >= prodDeactivated)
      ) {
        continue;
      }

      const subRevs = params.revisionsBySub.get(String(sub._id)) ?? [];
      const rev = findRevisionCoveringDate(subRevs, dateStr);
      if (!rev || rev.lifecycleStatus !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
        continue;
      }
      if (!doesRecurrenceMatchDate(rev, dateStr)) continue;

      const sup = resolveSuppressionsForOccurrence({
        dateStr,
        shift: rev.deliveryShift,
        customerId: params.customer._id,
        subscriptionId: sub._id,
        productId: sub.productId,
        holidays: params.holidays,
        customerExceptions: params.customerExceptions,
      });
      if (!sup.suppressed) {
        matchingShifts.add(rev.deliveryShift);
      }
    }

    // Also consider planned extras if no recurring item matched on that day
    const extras = resolvePlannedExtrasForCustomerDate({
      dateStr,
      customerId: params.customer._id,
      holidays: params.holidays,
      customerExceptions: params.customerExceptions,
    });
    for (const extra of extras) {
      const product = params.productMap.get(String(extra.exception.productId ?? ''));
      if (!product || product.status !== PRODUCT_STATUS.ACTIVE) continue;
      if (!extra.suppression.suppressed) {
        matchingShifts.add(extra.deliveryShift);
      }
    }

    if (matchingShifts.size > 0) {
      return {
        nextEligibleDate: dateStr,
        shifts: Array.from(matchingShifts).sort(),
      };
    }
  }

  return { nextEligibleDate: null, shifts: [] };
}
