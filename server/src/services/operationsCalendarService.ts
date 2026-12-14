import type { Types } from 'mongoose';
import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_ITEM_STATUS,
  EMPLOYEE_PROFILE_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  MAX_CALENDAR_WINDOW_DAYS,
  OPERATIONAL_EXCEPTION_STATUS,
  PRODUCT_STATUS,
  TEMPORARY_ASSIGNMENT_STATUS,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import { EmployeeLeaveModel } from '../models/EmployeeLeave.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { ProductModel } from '../models/Product.ts';
import { ShopHolidayModel } from '../models/ShopHoliday.ts';
import { TemporaryDeliveryAssignmentModel } from '../models/TemporaryDeliveryAssignment.ts';
import {
  addDaysToBusinessDate,
  getIstBusinessDateString,
  getMonthCalendarRange,
  getWeekdayForBusinessDate,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  doesRecurrenceMatchDate,
  findRevisionCoveringDate,
} from '../utils/scheduleMath.ts';
import {
  deriveOperationalDisplayState,
  doDateRangesOverlap,
  doShiftsOverlap,
  doesExtraExceptionMatchDate,
  isDateWithinInclusiveRange,
  resolveEmployeeAssignmentForDate,
  resolveQuantityOverrideForOccurrence,
  resolveSuppressionsForOccurrence,
} from './operationalExceptionResolutionService.ts';
import { getDailyRequirementsForecast } from './subscriptionScheduleService.ts';

export type CalendarEventTypeFilter =
  | 'ALL'
  | 'VACATION'
  | 'SKIP_DELIVERY'
  | 'QUANTITY_OVERRIDE'
  | 'EXTRA_REQUIREMENT'
  | 'FULFILMENT_OVERRIDE'
  | 'EMPLOYEE_LEAVE'
  | 'TEMPORARY_COVERAGE'
  | 'SHOP_HOLIDAY';

export async function getOperationsCalendar(
  shopId: Types.ObjectId | string,
  query: {
    month?: string;
    startDate?: string;
    endDate?: string;
    customerId?: string;
    employeeId?: string;
    routeId?: string;
    eventType?: CalendarEventTypeFilter;
  }
) {
  const todayIst = getIstBusinessDateString();
  let dates: string[] = [];
  let rangeStart = '';
  let rangeEnd = '';

  if (query.startDate && query.endDate) {
    if (
      !isValidBusinessDateString(query.startDate) ||
      !isValidBusinessDateString(query.endDate) ||
      query.endDate < query.startDate
    ) {
      throw new AppError(
        400,
        'INVALID_DATE_RANGE',
        'Invalid startDate or endDate for operations calendar.'
      );
    }
    rangeStart = query.startDate;
    rangeEnd = query.endDate;
    let cursor = rangeStart;
    while (cursor <= rangeEnd) {
      dates.push(cursor);
      if (dates.length > MAX_CALENDAR_WINDOW_DAYS) {
        throw new AppError(
          400,
          'CALENDAR_WINDOW_TOO_LARGE',
          `Calendar window cannot exceed ${MAX_CALENDAR_WINDOW_DAYS} days.`
        );
      }
      cursor = addDaysToBusinessDate(cursor, 1);
    }
  } else {
    const monthStr = query.month?.trim() || todayIst.slice(0, 7);
    let range: ReturnType<typeof getMonthCalendarRange>;
    try {
      range = getMonthCalendarRange(monthStr);
    } catch {
      throw new AppError(
        400,
        'INVALID_CALENDAR_MONTH',
        'Month must be in YYYY-MM format.'
      );
    }
    rangeStart = range.startDate;
    rangeEnd = range.endDate;
    dates = range.dates;
  }

  const [
    customers,
    employees,
    routes,
    products,
    customerExceptions,
    leaves,
    tempAssignments,
    holidays,
  ] = await Promise.all([
    CustomerModel.find({ shopId })
      .select('_id customerCode fullName assignedEmployeeId routeId status')
      .lean(),
    EmployeeProfileModel.find({ shopId })
      .select('_id employeeCode fullName status')
      .lean(),
    DeliveryRouteModel.find({ shopId })
      .select('_id routeCode routeName locality')
      .lean(),
    ProductModel.find({ shopId })
      .select('_id productCode name baseUnit displayUnit')
      .lean(),
    CustomerDeliveryExceptionModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: rangeEnd },
      endDateInclusive: { $gte: rangeStart },
    })
      .sort({ startDate: 1 })
      .lean(),
    EmployeeLeaveModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: rangeEnd },
      endDateInclusive: { $gte: rangeStart },
    })
      .sort({ startDate: 1 })
      .lean(),
    TemporaryDeliveryAssignmentModel.find({
      shopId,
      status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
      startDate: { $lte: rangeEnd },
      endDateInclusive: { $gte: rangeStart },
    })
      .sort({ startDate: 1 })
      .lean(),
    ShopHolidayModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: rangeEnd },
      endDateInclusive: { $gte: rangeStart },
    })
      .sort({ startDate: 1 })
      .lean(),
  ]);

  const custMap = new Map(customers.map((c) => [String(c._id), c]));
  const empMap = new Map(employees.map((e) => [String(e._id), e]));
  const routeMap = new Map(routes.map((r) => [String(r._id), r]));
  const prodMap = new Map(products.map((p) => [String(p._id), p]));

  const eventTypeFilter = query.eventType ?? 'ALL';

  interface CalendarEventItem {
    id: string;
    entityType: string;
    eventType: Exclude<CalendarEventTypeFilter, 'ALL'>;
    title: string;
    subtitle: string;
    startDate: string;
    endDateInclusive: string;
    applicableShift: string;
    displayState: string;
    customerId: string | null;
    employeeId: string | null;
    routeId: string | null;
  }

  const events: CalendarEventItem[] = [];

  for (const ex of customerExceptions) {
    const cust = custMap.get(String(ex.customerId));
    if (!cust) continue;
    if (query.customerId && String(cust._id) !== query.customerId) continue;
    if (
      query.employeeId &&
      String(cust.assignedEmployeeId ?? '') !== query.employeeId
    ) {
      continue;
    }
    if (query.routeId && String(cust.routeId ?? '') !== query.routeId) continue;
    if (eventTypeFilter !== 'ALL' && eventTypeFilter !== ex.exceptionType) {
      continue;
    }

    const prod = ex.productId ? prodMap.get(String(ex.productId)) : null;
    const typeLabel =
      ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION
        ? 'Vacation'
        : ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY
        ? 'Skip'
        : ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE
        ? 'Qty Change'
        : ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE
        ? 'Fulfilment Switch'
        : 'Extra Milk';

    events.push({
      id: String(ex._id),
      entityType: 'CustomerDeliveryException',
      eventType: ex.exceptionType,
      title: `${cust.fullName} — ${typeLabel}`,
      subtitle: `${prod ? `${prod.name} · ` : ''}${ex.applicableShift} · ${ex.reason}`,
      startDate: ex.startDate,
      endDateInclusive: ex.endDateInclusive,
      applicableShift: ex.applicableShift,
      displayState: deriveOperationalDisplayState(
        ex.status,
        ex.startDate,
        ex.endDateInclusive,
        todayIst
      ),
      customerId: String(cust._id),
      employeeId: cust.assignedEmployeeId ? String(cust.assignedEmployeeId) : null,
      routeId: cust.routeId ? String(cust.routeId) : null,
    });
  }

  for (const leave of leaves) {
    if (query.customerId) continue;
    if (query.employeeId && String(leave.employeeId) !== query.employeeId) {
      continue;
    }
    if (eventTypeFilter !== 'ALL' && eventTypeFilter !== 'EMPLOYEE_LEAVE') {
      continue;
    }
    const emp = empMap.get(String(leave.employeeId));
    events.push({
      id: String(leave._id),
      entityType: 'EmployeeLeave',
      eventType: 'EMPLOYEE_LEAVE',
      title: `${emp?.fullName ?? 'Employee'} — Leave`,
      subtitle: `${leave.applicableShift} · ${leave.leaveType.replace(/_/g, ' ')}`,
      startDate: leave.startDate,
      endDateInclusive: leave.endDateInclusive,
      applicableShift: leave.applicableShift,
      displayState: deriveOperationalDisplayState(
        leave.status,
        leave.startDate,
        leave.endDateInclusive,
        todayIst
      ),
      customerId: null,
      employeeId: String(leave.employeeId),
      routeId: null,
    });
  }

  for (const ta of tempAssignments) {
    if (
      query.customerId &&
      ta.customerId &&
      String(ta.customerId) !== query.customerId
    ) {
      continue;
    }
    if (
      query.employeeId &&
      String(ta.originalEmployeeId) !== query.employeeId &&
      String(ta.replacementEmployeeId ?? '') !== query.employeeId
    ) {
      continue;
    }
    if (query.routeId && ta.routeId && String(ta.routeId) !== query.routeId) {
      continue;
    }
    if (eventTypeFilter !== 'ALL' && eventTypeFilter !== 'TEMPORARY_COVERAGE') {
      continue;
    }
    const orig = empMap.get(String(ta.originalEmployeeId));
    const rep = ta.replacementEmployeeId
      ? empMap.get(String(ta.replacementEmployeeId))
      : null;
    const route = ta.routeId ? routeMap.get(String(ta.routeId)) : null;

    events.push({
      id: String(ta._id),
      entityType: 'TemporaryDeliveryAssignment',
      eventType: 'TEMPORARY_COVERAGE',
      title: rep
        ? `Coverage: ${rep.fullName} for ${orig?.fullName ?? 'Employee'}`
        : `Uncovered Leave: ${orig?.fullName ?? 'Employee'}`,
      subtitle: `${ta.assignmentScope.replace(/_/g, ' ')}${
        route ? ` · ${route.routeName}` : ''
      }`,
      startDate: ta.startDate,
      endDateInclusive: ta.endDateInclusive,
      applicableShift: ta.applicableShift,
      displayState: deriveOperationalDisplayState(
        ta.status,
        ta.startDate,
        ta.endDateInclusive,
        todayIst
      ),
      customerId: ta.customerId ? String(ta.customerId) : null,
      employeeId: ta.replacementEmployeeId
        ? String(ta.replacementEmployeeId)
        : String(ta.originalEmployeeId),
      routeId: ta.routeId ? String(ta.routeId) : null,
    });
  }

  for (const h of holidays) {
    if (eventTypeFilter !== 'ALL' && eventTypeFilter !== 'SHOP_HOLIDAY') {
      continue;
    }
    events.push({
      id: String(h._id),
      entityType: 'ShopHoliday',
      eventType: 'SHOP_HOLIDAY',
      title: `Shop Holiday — ${h.holidayName}`,
      subtitle: `${h.applicableShift} · ${h.reason}`,
      startDate: h.startDate,
      endDateInclusive: h.endDateInclusive,
      applicableShift: h.applicableShift,
      displayState: deriveOperationalDisplayState(
        h.status,
        h.startDate,
        h.endDateInclusive,
        todayIst
      ),
      customerId: null,
      employeeId: null,
      routeId: null,
    });
  }

  const days = dates.map((dateStr) => {
    const dayEvents = events.filter((ev) => {
      if (!isDateWithinInclusiveRange(dateStr, ev.startDate, ev.endDateInclusive)) {
        return false;
      }
      if (ev.eventType === 'EXTRA_REQUIREMENT') {
        const raw = customerExceptions.find((x) => String(x._id) === ev.id);
        return raw ? doesExtraExceptionMatchDate(raw, dateStr) : true;
      }
      return true;
    });
    return {
      date: dateStr,
      weekday: getWeekdayForBusinessDate(dateStr),
      events: dayEvents,
    };
  });

  return {
    startDate: rangeStart,
    endDate: rangeEnd,
    days,
    events,
  };
}

export async function getOperationsDailySummary(
  shopId: Types.ObjectId | string,
  dateStrInput?: string
) {
  const dateStr = dateStrInput?.trim() || getIstBusinessDateString();
  const [forecast, calendar] = await Promise.all([
    getDailyRequirementsForecast(shopId, dateStr, { includePricing: false }),
    getOperationsCalendar(shopId, { startDate: dateStr, endDate: dateStr }),
  ]);

  return {
    date: dateStr,
    forecast,
    events: calendar.days[0]?.events ?? [],
  };
}

export async function getShopPhase5DashboardData(
  shopId: Types.ObjectId | string,
  todayIst: string,
  todayForecast: Awaited<ReturnType<typeof getDailyRequirementsForecast>>
) {
  const nextWeekDate = addDaysToBusinessDate(todayIst, 7);

  const [
    customers,
    subs,
    employees,
    activeExceptionsToday,
    upcomingExceptions,
    activeLeavesToday,
    tempAssignmentsToday,
    activeHolidaysToday,
    upcomingHolidays,
    todayItems,
  ] = await Promise.all([
    CustomerModel.find({ shopId, status: CUSTOMER_STATUS.ACTIVE })
      .select('_id assignedEmployeeId routeId status')
      .lean(),
    CustomerSubscriptionModel.find({
      shopId,
      status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
    }).lean(),
    EmployeeProfileModel.find({
      shopId,
      status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
    })
      .select('_id employeeCode fullName status')
      .lean(),
    CustomerDeliveryExceptionModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: todayIst },
      endDateInclusive: { $gte: todayIst },
    }).lean(),
    CustomerDeliveryExceptionModel.find({
      shopId,
      exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $gt: todayIst, $lte: nextWeekDate },
    })
      .sort({ startDate: 1 })
      .lean(),
    EmployeeLeaveModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: todayIst },
      endDateInclusive: { $gte: todayIst },
    }).lean(),
    TemporaryDeliveryAssignmentModel.find({
      shopId,
      status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
      startDate: { $lte: todayIst },
      endDateInclusive: { $gte: todayIst },
    }).lean(),
    ShopHolidayModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: todayIst },
      endDateInclusive: { $gte: todayIst },
    }).lean(),
    ShopHolidayModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $gte: todayIst, $lte: nextWeekDate },
    })
      .sort({ startDate: 1 })
      .lean(),
    DeliveryItemModel.find({ shopId, deliveryDate: todayIst })
      .select(
        'occurrenceKey status scheduledQuantityBase billingLockStatus'
      )
      .lean(),
  ]);

  const customersOnVacationSet = new Set(
    activeExceptionsToday
      .filter(
        (ex) => ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION
      )
      .map((ex) => String(ex.customerId))
  );

  const activeEmpSet = new Set(employees.map((e) => String(e._id)));
  const empMap = new Map(employees.map((e) => [String(e._id), e]));

  // Detect leave coverage issues today
  let leaveWithoutReplacementCount = 0;
  let replacementUnavailableCount = 0;
  const affectedLeaveEmpIds = new Set<string>();

  for (const cust of customers) {
    if (!cust.assignedEmployeeId) continue;
    for (const shift of ['MORNING', 'EVENING'] as const) {
      const cov = resolveEmployeeAssignmentForDate({
        customer: cust,
        dateStr: todayIst,
        shift,
        leaves: activeLeavesToday,
        temporaryAssignments: tempAssignmentsToday,
        activeEmployeeIdSet: activeEmpSet,
      });
      if (cov.coverageIssue === 'LEAVE_WITHOUT_REPLACEMENT') {
        leaveWithoutReplacementCount += 1;
        if (cov.originalEmployeeId) affectedLeaveEmpIds.add(cov.originalEmployeeId);
      } else if (cov.coverageIssue === 'REPLACEMENT_UNAVAILABLE') {
        replacementUnavailableCount += 1;
        if (cov.originalEmployeeId) affectedLeaveEmpIds.add(cov.originalEmployeeId);
      }
    }
  }

  // Detect overlapping quantity override conflicts (defensive check on existing records)
  let overlappingOverrideConflictsCount = 0;
  const overrideExceptions = activeExceptionsToday.filter(
    (ex) =>
      ex.exceptionType === CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE
  );
  for (let i = 0; i < overrideExceptions.length; i += 1) {
    for (let j = i + 1; j < overrideExceptions.length; j += 1) {
      const a = overrideExceptions[i];
      const b = overrideExceptions[j];
      if (
        String(a.customerSubscriptionId ?? '') ===
          String(b.customerSubscriptionId ?? '') &&
        doDateRangesOverlap(
          a.startDate,
          a.endDateInclusive,
          b.startDate,
          b.endDateInclusive
        ) &&
        doShiftsOverlap(a.applicableShift, b.applicableShift)
      ) {
        overlappingOverrideConflictsCount += 1;
      }
    }
  }

  // Detect pending reconciliation drift if today already has generated delivery items
  let pendingReconciliationRequired = false;
  if (todayItems.length > 0 && subs.length > 0) {
    const revisions = await CustomerSubscriptionRevisionModel.find({
      shopId,
      subscriptionId: { $in: subs.map((s) => s._id) },
    })
      .sort({ revisionNumber: 1 })
      .lean();
    const products = await ProductModel.find({
      shopId,
      status: PRODUCT_STATUS.ACTIVE,
    })
      .select('_id')
      .lean();
    const activeProdSet = new Set(products.map((p) => String(p._id)));
    const activeCustSet = new Set(customers.map((c) => String(c._id)));
    const revsBySub = new Map<string, typeof revisions>();
    for (const r of revisions) {
      const k = String(r.subscriptionId);
      const list = revsBySub.get(k) ?? [];
      list.push(r);
      revsBySub.set(k, list);
    }
    const itemByKey = new Map(todayItems.map((i) => [i.occurrenceKey, i]));

    for (const sub of subs) {
      if (
        !activeCustSet.has(String(sub.customerId)) ||
        !activeProdSet.has(String(sub.productId))
      ) {
        continue;
      }
      const rev = findRevisionCoveringDate(
        revsBySub.get(String(sub._id)) ?? [],
        todayIst
      );
      if (!rev || rev.lifecycleStatus !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) {
        continue;
      }
      if (!doesRecurrenceMatchDate(rev, todayIst)) continue;

      const key = `REC:${String(sub._id)}:${todayIst}:${rev.deliveryShift}`;
      const existingItem = itemByKey.get(key);
      const sup = resolveSuppressionsForOccurrence({
        dateStr: todayIst,
        shift: rev.deliveryShift,
        customerId: sub.customerId,
        subscriptionId: sub._id,
        productId: sub.productId,
        holidays: activeHolidaysToday,
        customerExceptions: activeExceptionsToday,
      });

      if (sup.suppressed) {
        if (existingItem && existingItem.status === DELIVERY_ITEM_STATUS.PENDING) {
          pendingReconciliationRequired = true;
          break;
        }
      } else {
        const ov = resolveQuantityOverrideForOccurrence({
          dateStr: todayIst,
          shift: rev.deliveryShift,
          customerId: sub.customerId,
          subscriptionId: sub._id,
          customerExceptions: activeExceptionsToday,
        });
        const expectedQty = ov ? ov.overrideQuantityBase : rev.quantityBase;
        if (
          existingItem &&
          existingItem.status === DELIVERY_ITEM_STATUS.PENDING &&
          existingItem.scheduledQuantityBase !== expectedQty
        ) {
          pendingReconciliationRequired = true;
          break;
        }
      }
    }
  }

  const operationalAlerts: Array<{
    code:
      | 'LEAVE_WITHOUT_REPLACEMENT'
      | 'REPLACEMENT_UNAVAILABLE'
      | 'RECONCILIATION_REQUIRED'
      | 'OVERLAPPING_OVERRIDE_CONFLICT'
      | 'UPCOMING_SHOP_HOLIDAY';
    severity: 'warning' | 'info' | 'danger';
    title: string;
    message: string;
    actionPath: string;
  }> = [];

  if (leaveWithoutReplacementCount > 0) {
    operationalAlerts.push({
      code: 'LEAVE_WITHOUT_REPLACEMENT',
      severity: 'warning',
      title: 'Employee Leave Without Replacement',
      message: `${leaveWithoutReplacementCount} scheduled customer shift assignment(s) today belong to employee(s) on leave with no replacement assigned.`,
      actionPath: '/shop/employees',
    });
  }
  if (replacementUnavailableCount > 0) {
    operationalAlerts.push({
      code: 'REPLACEMENT_UNAVAILABLE',
      severity: 'danger',
      title: 'Replacement Employee Unavailable',
      message: `${replacementUnavailableCount} temporary replacement assignment(s) today point to an inactive or on-leave employee.`,
      actionPath: '/shop/employees',
    });
  }
  if (pendingReconciliationRequired) {
    operationalAlerts.push({
      code: 'RECONCILIATION_REQUIRED',
      severity: 'warning',
      title: 'Pending Delivery Reconciliation Required',
      message:
        'Today already has generated pending deliveries that differ from active exceptions or holidays. Reconcile deliveries safely without affecting completed stops.',
      actionPath: '/shop/deliveries',
    });
  }
  if (overlappingOverrideConflictsCount > 0) {
    operationalAlerts.push({
      code: 'OVERLAPPING_OVERRIDE_CONFLICT',
      severity: 'warning',
      title: 'Overlapping Exception Conflict',
      message: `${overlappingOverrideConflictsCount} overlapping quantity override conflict(s) detected today.`,
      actionPath: '/shop/operations/calendar',
    });
  }
  if (upcomingHolidays.length > 0) {
    const nextHoliday = upcomingHolidays[0];
    operationalAlerts.push({
      code: 'UPCOMING_SHOP_HOLIDAY',
      severity: 'info',
      title: `Upcoming Shop Holiday: ${nextHoliday.holidayName}`,
      message: `${nextHoliday.startDate}${
        nextHoliday.endDateInclusive !== nextHoliday.startDate
          ? ` to ${nextHoliday.endDateInclusive}`
          : ''
      } (${nextHoliday.applicableShift.replace(/_/g, ' ')})`,
      actionPath: '/shop/holidays',
    });
  }

  return {
    phase5Summary: {
      todayDate: todayIst,
      customersOnVacationToday: customersOnVacationSet.size,
      todayCancelledOccurrencesCount:
        todayForecast.phase5Summary?.suppressedOccurrencesCount ?? 0,
      todayQuantityOverridesCount:
        todayForecast.phase5Summary?.quantityOverrideLinesCount ?? 0,
      todayPlannedExtrasCount:
        todayForecast.phase5Summary?.plannedExtraLinesCount ?? 0,
      employeesOnLeaveToday: activeLeavesToday.length,
      unassignedCoverageStopsCount: todayForecast.unassignedDeliveriesCount,
      upcomingHolidaysCount: upcomingHolidays.length,
      upcomingVacationsCount: upcomingExceptions.length,
      finalExpectedMorningByUnit: todayForecast.morningTotalsByUnit,
      finalExpectedEveningByUnit: todayForecast.eveningTotalsByUnit,
      employeesOnLeaveDetails: activeLeavesToday.map((l) => ({
        leaveId: String(l._id),
        employeeId: String(l.employeeId),
        employeeName: empMap.get(String(l.employeeId))?.fullName ?? 'Employee',
        applicableShift: l.applicableShift,
        endDateInclusive: l.endDateInclusive,
      })),
      upcomingHolidays: upcomingHolidays.slice(0, 5).map((h) => ({
        _id: String(h._id),
        holidayName: h.holidayName,
        startDate: h.startDate,
        endDateInclusive: h.endDateInclusive,
        applicableShift: h.applicableShift,
      })),
    },
    operationalAlerts,
  };
}
