import mongoose, { type ClientSession, type Types } from 'mongoose';
import {
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_ITEM_STATUS,
  DELIVERY_STOP_STATUS,
  EMPLOYEE_LEAVE_TYPES,
  EMPLOYEE_PROFILE_STATUS,
  EXCEPTION_APPLICABLE_SHIFTS,
  LEAVE_REPLACEMENT_STRATEGIES,
  MAX_EXCEPTION_RANGE_DAYS,
  OPERATIONAL_EVENT_ENTITY_TYPES,
  OPERATIONAL_EVENT_TYPES,
  OPERATIONAL_EXCEPTION_STATUS,
  PRODUCT_STATUS,
  TEMPORARY_ASSIGNMENT_SCOPES,
  TEMPORARY_ASSIGNMENT_STATUS,
  USER_ROLES,
  type EmployeeLeaveType,
  type ExceptionApplicableShift,
  type LeaveReplacementStrategy,
  type TemporaryAssignmentScope,
  type UserRole,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerStatusHistoryModel } from '../models/CustomerStatusHistory.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryItemModel } from '../models/DeliveryItem.ts';
import { DeliveryRouteModel } from '../models/DeliveryRoute.ts';
import { DeliveryStopModel } from '../models/DeliveryStop.ts';
import { EmployeeLeaveModel } from '../models/EmployeeLeave.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { OperationalExceptionEventModel } from '../models/OperationalExceptionEvent.ts';
import { ProductModel } from '../models/Product.ts';
import { ShopCounterModel } from '../models/ShopCounter.ts';
import { TemporaryDeliveryAssignmentModel } from '../models/TemporaryDeliveryAssignment.ts';
import {
  addDaysToBusinessDate,
  getIstBusinessDateString,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { normalizeEmployeePermissions } from '../utils/permissions.ts';
import {
  doesRecurrenceMatchDate,
  findRevisionCoveringDate,
  resolveCustomerEligibilityOnDate,
} from '../utils/scheduleMath.ts';
import { reconcileDailyDeliveriesInSession } from './deliveryGenerationService.ts';
import {
  checkIdempotentReplay,
  saveIdempotentResponse,
} from './deliveryIdempotencyService.ts';
import { recordOperationalEvent } from './operationalAuditService.ts';
import {
  BUSINESS_NOTIFICATION_EVENTS,
  emitCommittedBusinessEvent,
  emitCommittedBusinessEventsBatch,
  type EnqueueBusinessNotificationInput,
} from './notificationEventService.ts';
import {
  assertBillingPeriodsOpenForDateRange,
} from './financialCoreService.ts';
import {
  deriveOperationalDisplayState,
  doDateRangesOverlap,
  doShiftsOverlap,
  shiftMatchesApplicableShift,
} from './operationalExceptionResolutionService.ts';
import { ensureShopCounter, runCapacityTransaction } from './shopCounterService.ts';

function validateLeaveDates(params: {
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
      'Leave start and end dates must be valid YYYY-MM-DD calendar dates.'
    );
  }
  if (params.endDateInclusive < params.startDate) {
    throw new AppError(
      400,
      'INVALID_DATE_RANGE',
      'Leave end date must be on or after the start date.'
    );
  }
  if (!params.allowPastStart && params.startDate < params.todayIst) {
    throw new AppError(
      400,
      'PAST_LEAVE_NOT_ALLOWED',
      'New employee leave must start today or on a future date.'
    );
  }
  const dates: string[] = [];
  let cursor = params.startDate;
  while (cursor <= params.endDateInclusive) {
    dates.push(cursor);
    if (dates.length > MAX_EXCEPTION_RANGE_DAYS) {
      throw new AppError(
        400,
        'LEAVE_RANGE_TOO_LONG',
        `Leave range cannot exceed ${MAX_EXCEPTION_RANGE_DAYS} days.`
      );
    }
    cursor = addDaysToBusinessDate(cursor, 1);
  }
  return dates;
}

async function lockShopForLeaveMutation(
  shopId: Types.ObjectId | string,
  session?: ClientSession
) {
  await ensureShopCounter(shopId, session);
  return ShopCounterModel.findOneAndUpdate(
    { shopId },
    { $inc: { leaveLockVersion: 1 } },
    { new: true, session: session ?? undefined }
  );
}

async function lockEmployeeForLeaveMutation(
  shopId: Types.ObjectId | string,
  employeeId: Types.ObjectId | string,
  session?: ClientSession
) {
  await lockShopForLeaveMutation(shopId, session);
  const existing = await EmployeeProfileModel.findOne({
    _id: employeeId,
    shopId,
  }).session(session ?? null);
  if (!existing) return null;

  return EmployeeProfileModel.findOneAndUpdate(
    { _id: employeeId, shopId },
    { $inc: { leaveLockVersion: 1 } },
    { new: true, session: session ?? undefined }
  );
}

async function validateReplacementTargets(params: {
  shopId: Types.ObjectId | string;
  originalEmployeeId: string;
  startDate: string;
  endDateInclusive: string;
  applicableShift: ExceptionApplicableShift;
  replacementEmployeeIds: string[];
  session?: ClientSession;
}) {
  const uniqueIds = Array.from(new Set(params.replacementEmployeeIds));
  if (uniqueIds.length === 0) return;

  for (const id of uniqueIds) {
    if (id === params.originalEmployeeId) {
      throw new AppError(
        400,
        'SELF_REPLACEMENT_NOT_ALLOWED',
        'An employee cannot be assigned as their own leave replacement.'
      );
    }
  }

  const profiles = await EmployeeProfileModel.find({
    shopId: params.shopId,
    _id: { $in: uniqueIds },
  })
    .session(params.session ?? null)
    .lean();
  const profileMap = new Map(profiles.map((p) => [String(p._id), p]));

  for (const id of uniqueIds) {
    const prof = profileMap.get(id);
    if (!prof || prof.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE) {
      throw new AppError(
        400,
        'INVALID_REPLACEMENT_EMPLOYEE',
        'Replacement employee must belong to this shop and be ACTIVE.'
      );
    }
    const perms = normalizeEmployeePermissions(prof.permissions);
    if (!perms.canViewAssignedCustomers || !perms.canMarkDelivery) {
      throw new AppError(
        400,
        'REPLACEMENT_PERMISSION_INSUFFICIENT',
        `${prof.fullName} lacks required customer viewing or delivery marking permissions.`
      );
    }
  }

  // Check if any replacement employee is also on leave during overlapping dates & shifts
  const replacementLeaves = await EmployeeLeaveModel.find({
    shopId: params.shopId,
    employeeId: { $in: uniqueIds },
    status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
    startDate: { $lte: params.endDateInclusive },
    endDateInclusive: { $gte: params.startDate },
  })
    .session(params.session ?? null)
    .lean();

  for (const leave of replacementLeaves) {
    if (doShiftsOverlap(leave.applicableShift, params.applicableShift)) {
      const prof = profileMap.get(String(leave.employeeId));
      throw new AppError(
        409,
        'REPLACEMENT_EMPLOYEE_ON_LEAVE',
        `Replacement employee ${prof?.fullName ?? String(leave.employeeId)} is also on scheduled leave (${leave.startDate} to ${leave.endDateInclusive}).`
      );
    }
  }

  // Circular replacement detection: check if replacement employee delegates to originalEmployeeId
  const activeReverseAssignments = await TemporaryDeliveryAssignmentModel.find({
    shopId: params.shopId,
    status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
    startDate: { $lte: params.endDateInclusive },
    endDateInclusive: { $gte: params.startDate },
  })
    .session(params.session ?? null)
    .lean();

  // Build directed graph: original -> replacement for overlapping dates/shifts
  const adjacency = new Map<string, Set<string>>();
  for (const ta of activeReverseAssignments) {
    if (!ta.replacementEmployeeId) continue;
    if (!doShiftsOverlap(ta.applicableShift, params.applicableShift)) continue;
    const u = String(ta.originalEmployeeId);
    const v = String(ta.replacementEmployeeId);
    const set = adjacency.get(u) ?? new Set<string>();
    set.add(v);
    adjacency.set(u, set);
  }
  for (const id of uniqueIds) {
    const set = adjacency.get(params.originalEmployeeId) ?? new Set<string>();
    set.add(id);
    adjacency.set(params.originalEmployeeId, set);
  }

  // BFS from each replacement to see if originalEmployeeId is reachable
  for (const startRep of uniqueIds) {
    const visited = new Set<string>();
    const queue = [startRep];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr === params.originalEmployeeId) {
        throw new AppError(
          409,
          'CIRCULAR_REPLACEMENT_NOT_ALLOWED',
          'Circular temporary replacement assignments are not allowed.'
        );
      }
      if (visited.has(curr)) continue;
      visited.add(curr);
      const nexts = adjacency.get(curr);
      if (nexts) {
        for (const n of nexts) queue.push(n);
      }
    }
  }
}

export async function listEmployeeLeaves(
  shopId: Types.ObjectId | string,
  employeeId: string,
  query: { status?: 'ALL' | 'SCHEDULED' | 'CANCELLED' }
) {
  const employee = await EmployeeProfileModel.findOne({
    _id: employeeId,
    shopId,
  })
    .select('_id employeeCode fullName status preferredShift assignedRouteIds')
    .lean();
  if (!employee) {
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee not found.');
  }

  const filter: Record<string, unknown> = {
    shopId,
    employeeId: employee._id,
  };
  if (query.status && query.status !== 'ALL') {
    filter.status = query.status;
  }

  const [leaves, assignments, allEmployees, allRoutes] = await Promise.all([
    EmployeeLeaveModel.find(filter).sort({ startDate: -1, createdAt: -1 }).lean(),
    TemporaryDeliveryAssignmentModel.find({
      shopId,
      originalEmployeeId: employee._id,
    }).lean(),
    EmployeeProfileModel.find({ shopId })
      .select('_id employeeCode fullName status')
      .lean(),
    DeliveryRouteModel.find({ shopId })
      .select('_id routeCode routeName locality')
      .lean(),
  ]);

  const empMap = new Map(allEmployees.map((e) => [String(e._id), e]));
  const routeMap = new Map(allRoutes.map((r) => [String(r._id), r]));
  const assignByLeave = new Map<string, typeof assignments>();
  for (const a of assignments) {
    const k = String(a.employeeLeaveId);
    const list = assignByLeave.get(k) ?? [];
    list.push(a);
    assignByLeave.set(k, list);
  }

  const todayIst = getIstBusinessDateString();

  return {
    employee,
    items: leaves.map((l) => {
      const leaveAssigns = assignByLeave.get(String(l._id)) ?? [];
      const activeAssigns = leaveAssigns.filter(
        (a) => a.status === TEMPORARY_ASSIGNMENT_STATUS.ACTIVE
      );
      return {
        ...l,
        _id: String(l._id),
        employeeId: String(l.employeeId),
        displayState: deriveOperationalDisplayState(
          l.status,
          l.startDate,
          l.endDateInclusive,
          todayIst
        ),
        temporaryAssignments: leaveAssigns.map((a) => ({
          ...a,
          _id: String(a._id),
          replacementEmployee: a.replacementEmployeeId
            ? empMap.get(String(a.replacementEmployeeId)) ?? null
            : null,
          route: a.routeId ? routeMap.get(String(a.routeId)) ?? null : null,
        })),
        hasUncoveredVisits:
          activeAssigns.length === 0 ||
          activeAssigns.some((a) => !a.replacementEmployeeId),
      };
    }),
  };
}

export async function listShopEmployeeLeaves(
  shopId: Types.ObjectId | string,
  query: {
    employeeId?: string;
    status?: 'ALL' | 'SCHEDULED' | 'CANCELLED';
    fromDate?: string;
    toDate?: string;
    page: number;
    limit: number;
  }
) {
  const filter: Record<string, unknown> = { shopId };
  if (query.employeeId) filter.employeeId = query.employeeId;
  if (query.status && query.status !== 'ALL') filter.status = query.status;
  if (query.fromDate) filter.endDateInclusive = { $gte: query.fromDate };
  if (query.toDate) filter.startDate = { $lte: query.toDate };

  const total = await EmployeeLeaveModel.countDocuments(filter);
  const skip = (query.page - 1) * query.limit;
  const rows = await EmployeeLeaveModel.find(filter)
    .sort({ startDate: 1, createdAt: -1 })
    .skip(skip)
    .limit(query.limit)
    .lean();

  const leaveIds = rows.map((r) => r._id);
  const [employees, assignments] = await Promise.all([
    EmployeeProfileModel.find({ shopId })
      .select('_id employeeCode fullName status')
      .lean(),
    leaveIds.length > 0
      ? TemporaryDeliveryAssignmentModel.find({
          shopId,
          employeeLeaveId: { $in: leaveIds },
          status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
        }).lean()
      : Promise.resolve([]),
  ]);

  const empMap = new Map(employees.map((e) => [String(e._id), e]));
  const assignByLeave = new Map<string, typeof assignments>();
  for (const a of assignments) {
    const k = String(a.employeeLeaveId);
    const list = assignByLeave.get(k) ?? [];
    list.push(a);
    assignByLeave.set(k, list);
  }
  const todayIst = getIstBusinessDateString();

  return {
    items: rows.map((r) => {
      const assigns = assignByLeave.get(String(r._id)) ?? [];
      return {
        ...r,
        _id: String(r._id),
        employeeId: String(r.employeeId),
        employee: empMap.get(String(r.employeeId)) ?? null,
        displayState: deriveOperationalDisplayState(
          r.status,
          r.startDate,
          r.endDateInclusive,
          todayIst
        ),
        activeCoverageCount: assigns.filter((a) => Boolean(a.replacementEmployeeId))
          .length,
        hasUncoveredVisits:
          assigns.length === 0 || assigns.some((a) => !a.replacementEmployeeId),
      };
    }),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getEmployeeLeaveDetail(
  shopId: Types.ObjectId | string,
  leaveId: string
) {
  const leave = await EmployeeLeaveModel.findOne({
    _id: leaveId,
    shopId,
  }).lean();
  if (!leave) {
    throw new AppError(404, 'EMPLOYEE_LEAVE_NOT_FOUND', 'Employee leave not found.');
  }

  const [employee, assignments, employees, routes, customers, events] =
    await Promise.all([
      EmployeeProfileModel.findOne({ _id: leave.employeeId, shopId })
        .select('_id employeeCode fullName status preferredShift')
        .lean(),
      TemporaryDeliveryAssignmentModel.find({
        shopId,
        employeeLeaveId: leave._id,
      })
        .sort({ createdAt: 1 })
        .lean(),
      EmployeeProfileModel.find({ shopId })
        .select('_id employeeCode fullName status')
        .lean(),
      DeliveryRouteModel.find({ shopId })
        .select('_id routeCode routeName locality')
        .lean(),
      CustomerModel.find({ shopId, assignedEmployeeId: leave.employeeId })
        .select('_id customerCode fullName locality routeId preferredShift status')
        .lean(),
      OperationalExceptionEventModel.find({
        shopId,
        entityType: OPERATIONAL_EVENT_ENTITY_TYPES.EMPLOYEE_LEAVE,
        entityId: leave._id,
      })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

  const empMap = new Map(employees.map((e) => [String(e._id), e]));
  const routeMap = new Map(routes.map((r) => [String(r._id), r]));
  const custMap = new Map(customers.map((c) => [String(c._id), c]));
  const todayIst = getIstBusinessDateString();

  return {
    leave: {
      ...leave,
      _id: String(leave._id),
      displayState: deriveOperationalDisplayState(
        leave.status,
        leave.startDate,
        leave.endDateInclusive,
        todayIst
      ),
      employee,
    },
    assignments: assignments.map((a) => ({
      ...a,
      _id: String(a._id),
      replacementEmployee: a.replacementEmployeeId
        ? empMap.get(String(a.replacementEmployeeId)) ?? null
        : null,
      route: a.routeId ? routeMap.get(String(a.routeId)) ?? null : null,
      customer: a.customerId ? custMap.get(String(a.customerId)) ?? null : null,
    })),
    affectedCustomers: customers,
    events,
  };
}

export async function previewEmployeeLeave(
  shopId: Types.ObjectId | string,
  input: {
    employeeId: string;
    startDate: string;
    endDateInclusive: string;
    applicableShift?: ExceptionApplicableShift;
    excludeLeaveId?: string;
  }
) {
  const todayIst = getIstBusinessDateString();
  const dates = validateLeaveDates({
    startDate: input.startDate,
    endDateInclusive: input.endDateInclusive,
    todayIst,
    allowPastStart: true,
  });

  const applicableShift =
    input.applicableShift ?? EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS;

  const employee = await EmployeeProfileModel.findOne({
    _id: input.employeeId,
    shopId,
  })
    .select('_id employeeCode fullName status')
    .lean();
  if (!employee) {
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee not found.');
  }

  const [
    assignedCustomers,
    otherEmployees,
    allShopCustomers,
    otherLeaves,
    routes,
    todayStops,
  ] = await Promise.all([
    CustomerModel.find({
      shopId,
      assignedEmployeeId: employee._id,
      status: { $ne: CUSTOMER_STATUS.INACTIVE },
    })
      .select('_id customerCode fullName locality routeId preferredShift status')
      .lean(),
    EmployeeProfileModel.find({
      shopId,
      _id: { $ne: employee._id },
      status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
    })
      .select('_id employeeCode fullName status permissions preferredShift')
      .lean(),
    CustomerModel.find({ shopId, status: CUSTOMER_STATUS.ACTIVE })
      .select('_id assignedEmployeeId')
      .lean(),
    EmployeeLeaveModel.find({
      shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: input.endDateInclusive },
      endDateInclusive: { $gte: input.startDate },
    }).lean(),
    DeliveryRouteModel.find({ shopId })
      .select('_id routeCode routeName locality')
      .lean(),
    DeliveryStopModel.find({
      shopId,
      assignedEmployeeId: employee._id,
      deliveryDate: { $gte: input.startDate, $lte: input.endDateInclusive },
    }).lean(),
  ]);

  const customerIds = assignedCustomers.map((c) => c._id);
  const [subs, statusHistories, products] =
    customerIds.length > 0
      ? await Promise.all([
          CustomerSubscriptionModel.find({
            shopId,
            customerId: { $in: customerIds },
            status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
          }).lean(),
          CustomerStatusHistoryModel.find({
            shopId,
            customerId: { $in: customerIds },
          })
            .sort({ effectiveDate: 1, changedAt: 1 })
            .lean(),
          ProductModel.find({ shopId, status: PRODUCT_STATUS.ACTIVE })
            .select('_id name baseUnit displayUnit status deactivatedAt')
            .lean(),
        ])
      : [[], [], []];

  const revisions =
    subs.length > 0
      ? await CustomerSubscriptionRevisionModel.find({
          shopId,
          subscriptionId: { $in: subs.map((s) => s._id) },
        })
          .sort({ revisionNumber: 1 })
          .lean()
      : [];

  const revsBySub = new Map<string, typeof revisions>();
  for (const r of revisions) {
    const k = String(r.subscriptionId);
    const list = revsBySub.get(k) ?? [];
    list.push(r);
    revsBySub.set(k, list);
  }
  const histByCust = new Map<string, typeof statusHistories>();
  for (const h of statusHistories) {
    const k = String(h.customerId);
    const list = histByCust.get(k) ?? [];
    list.push(h);
    histByCust.set(k, list);
  }
  const custMap = new Map(assignedCustomers.map((c) => [String(c._id), c]));
  const prodMap = new Map(products.map((p) => [String(p._id), p]));
  const routeMap = new Map(routes.map((r) => [String(r._id), r]));

  let affectedExpectedVisitsCount = 0;
  const affectedCustomerIdSet = new Set<string>();
  const affectedRouteIdSet = new Set<string>();
  const routeCustCounts = new Map<string, number>();

  for (const dateStr of dates) {
    for (const sub of subs) {
      const cust = custMap.get(String(sub.customerId));
      const prod = prodMap.get(String(sub.productId));
      if (!cust || !prod) continue;

      const elig = resolveCustomerEligibilityOnDate(
        histByCust.get(String(cust._id)) ?? [],
        dateStr
      );
      const effCust =
        dateStr >= todayIst && elig.status === 'UNKNOWN'
          ? cust.status
          : elig.status;
      if (effCust !== CUSTOMER_STATUS.ACTIVE) continue;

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

      affectedExpectedVisitsCount += 1;
      affectedCustomerIdSet.add(String(cust._id));
      if (cust.routeId) {
        const rk = String(cust.routeId);
        affectedRouteIdSet.add(rk);
      }
    }
  }

  for (const c of assignedCustomers) {
    if (c.routeId) {
      const rk = String(c.routeId);
      routeCustCounts.set(rk, (routeCustCounts.get(rk) ?? 0) + 1);
    }
  }

  const assignedCountByEmp = new Map<string, number>();
  for (const c of allShopCustomers) {
    if (c.assignedEmployeeId) {
      const ek = String(c.assignedEmployeeId);
      assignedCountByEmp.set(ek, (assignedCountByEmp.get(ek) ?? 0) + 1);
    }
  }

  const candidateReplacements = otherEmployees.map((emp) => {
    const perms = normalizeEmployeePermissions(emp.permissions);
    const conflictLeave = otherLeaves.find(
      (l) =>
        String(l.employeeId) === String(emp._id) &&
        doShiftsOverlap(l.applicableShift, applicableShift)
    );
    let conflictReason: string | null = null;
    if (!perms.canViewAssignedCustomers || !perms.canMarkDelivery) {
      conflictReason = 'Lacks customer/delivery permissions';
    } else if (conflictLeave) {
      conflictReason = `On leave ${conflictLeave.startDate} to ${conflictLeave.endDateInclusive}`;
    }
    return {
      _id: String(emp._id),
      employeeCode: emp.employeeCode,
      fullName: emp.fullName,
      preferredShift: emp.preferredShift,
      currentAssignedCustomersCount: assignedCountByEmp.get(String(emp._id)) ?? 0,
      isAvailable: conflictReason === null,
      conflictReason,
    };
  });

  const existingPendingStopsCount = todayStops.filter(
    (s) =>
      shiftMatchesApplicableShift(s.deliveryShift, applicableShift) &&
      (s.status === DELIVERY_STOP_STATUS.PENDING ||
        s.status === DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED)
  ).length;
  const existingCompletedStopsCount = todayStops.filter(
    (s) =>
      shiftMatchesApplicableShift(s.deliveryShift, applicableShift) &&
      s.status !== DELIVERY_STOP_STATUS.PENDING &&
      s.status !== DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED
  ).length;

  const overlappingOwnLeaves = otherLeaves
    .filter(
      (l) =>
        String(l.employeeId) === String(employee._id) &&
        String(l._id) !== (input.excludeLeaveId ?? '') &&
        doShiftsOverlap(l.applicableShift, applicableShift)
    )
    .map((l) => ({
      _id: String(l._id),
      startDate: l.startDate,
      endDateInclusive: l.endDateInclusive,
      applicableShift: l.applicableShift,
      reason: l.reason,
    }));

  return {
    employee,
    startDate: input.startDate,
    endDateInclusive: input.endDateInclusive,
    applicableShift,
    affectedDaysCount: dates.length,
    assignedCustomersCount: assignedCustomers.length,
    affectedScheduledCustomersCount: affectedCustomerIdSet.size,
    affectedExpectedVisitsCount,
    existingPendingStopsCount,
    existingCompletedStopsCount,
    affectedCustomers: assignedCustomers.map((c) => ({
      _id: String(c._id),
      customerCode: c.customerCode,
      fullName: c.fullName,
      locality: c.locality ?? null,
      routeId: c.routeId ? String(c.routeId) : null,
      routeName: c.routeId ? routeMap.get(String(c.routeId))?.routeName ?? null : null,
      preferredShift: c.preferredShift,
    })),
    affectedRoutes: Array.from(routeCustCounts.entries()).map(([rk, count]) => ({
      routeId: rk,
      routeName: routeMap.get(rk)?.routeName ?? rk,
      routeCode: routeMap.get(rk)?.routeCode ?? '',
      assignedCustomersCount: count,
    })),
    candidateReplacements,
    overlappingOwnLeaves,
  };
}

export interface CreateEmployeeLeaveInput {
  employeeId: string;
  startDate: string;
  endDateInclusive: string;
  applicableShift?: ExceptionApplicableShift;
  leaveType?: EmployeeLeaveType;
  reason: string;
  notes?: string | null;
  replacementStrategy?: LeaveReplacementStrategy;
  replacementEmployeeId?: string | null;
  customerAssignments?: Array<{
    customerId: string;
    replacementEmployeeId: string | null;
  }>;
  routeAssignments?: Array<{
    routeId: string;
    replacementEmployeeId: string | null;
  }>;
  splitAssignments?: Array<{
    assignmentScope: TemporaryAssignmentScope;
    customerId?: string | null;
    routeId?: string | null;
    replacementEmployeeId: string | null;
  }>;
  autoReconcileToday?: boolean;
  operationId?: string;
  idempotencyKey?: string;
}

export async function createEmployeeLeaveWithCoverage(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  input: CreateEmployeeLeaveInput;
}) {
  const todayIst = getIstBusinessDateString();
  const { input } = params;

  validateLeaveDates({
    startDate: input.startDate,
    endDateInclusive: input.endDateInclusive,
    todayIst,
    allowPastStart: false,
  });

  const applicableShift =
    input.applicableShift ?? EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS;
  const strategy =
    input.replacementStrategy ??
    (input.replacementEmployeeId
      ? LEAVE_REPLACEMENT_STRATEGIES.SINGLE_EMPLOYEE
      : LEAVE_REPLACEMENT_STRATEGIES.UNASSIGNED);

  const idempKey = input.idempotencyKey?.trim() || input.operationId?.trim();
  const payload = {
    employeeId: input.employeeId,
    startDate: input.startDate,
    endDateInclusive: input.endDateInclusive,
    applicableShift,
    leaveType: input.leaveType ?? EMPLOYEE_LEAVE_TYPES.PLANNED,
    replacementStrategy: strategy,
    replacementEmployeeId: input.replacementEmployeeId ?? null,
    customerAssignments: input.customerAssignments ?? [],
    routeAssignments: input.routeAssignments ?? [],
    splitAssignments: input.splitAssignments ?? [],
    reason: input.reason.trim(),
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CREATE_EMPLOYEE_LEAVE',
      idempotencyKey: idempKey,
      payload,
      session,
    });
    if (replay.replayed) return replay.response;

    const lockedEmp = await lockEmployeeForLeaveMutation(
      params.shopId,
      input.employeeId,
      session
    );
    if (!lockedEmp || lockedEmp.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE) {
      throw new AppError(
        404,
        'ACTIVE_EMPLOYEE_NOT_FOUND',
        'Active employee not found in this shop.'
      );
    }

    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      input.startDate,
      input.endDateInclusive,
      session,
      'create employee leave'
    );

    const existingLeaves = await EmployeeLeaveModel.find({
      shopId: params.shopId,
      employeeId: lockedEmp._id,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: input.endDateInclusive },
      endDateInclusive: { $gte: input.startDate },
    })
      .session(session ?? null)
      .lean();

    const overlapLeave = existingLeaves.find((l) =>
      doShiftsOverlap(l.applicableShift, applicableShift)
    );
    if (overlapLeave) {
      throw new AppError(
        409,
        'OVERLAPPING_EMPLOYEE_LEAVE',
        `${lockedEmp.fullName} already has scheduled leave from ${overlapLeave.startDate} to ${overlapLeave.endDateInclusive}.`
      );
    }

    // Build replacement rows depending on strategy
    const assignmentDrafts: Array<{
      assignmentScope: TemporaryAssignmentScope;
      customerId: Types.ObjectId | null;
      routeId: Types.ObjectId | null;
      replacementEmployeeId: Types.ObjectId | null;
    }> = [];

    if (strategy === LEAVE_REPLACEMENT_STRATEGIES.SINGLE_EMPLOYEE) {
      if (!input.replacementEmployeeId) {
        throw new AppError(
          400,
          'REPLACEMENT_REQUIRED',
          'Select a replacement employee or choose Leave Unassigned.'
        );
      }
      assignmentDrafts.push({
        assignmentScope: TEMPORARY_ASSIGNMENT_SCOPES.ALL_AFFECTED_CUSTOMERS,
        customerId: null,
        routeId: null,
        replacementEmployeeId: new mongoose.Types.ObjectId(
          input.replacementEmployeeId
        ),
      });
    } else if (strategy === LEAVE_REPLACEMENT_STRATEGIES.PER_CUSTOMER) {
      for (const row of input.customerAssignments ?? []) {
        const cust = await CustomerModel.findOne({
          _id: row.customerId,
          shopId: params.shopId,
        })
          .select('_id')
          .session(session ?? null)
          .lean();
        if (!cust) {
          throw new AppError(
            400,
            'CUSTOMER_NOT_FOUND',
            'One or more selected coverage customers were not found in your shop.'
          );
        }
        assignmentDrafts.push({
          assignmentScope: TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_CUSTOMER,
          customerId: cust._id,
          routeId: null,
          replacementEmployeeId: row.replacementEmployeeId
            ? new mongoose.Types.ObjectId(row.replacementEmployeeId)
            : null,
        });
      }
    } else if (strategy === LEAVE_REPLACEMENT_STRATEGIES.PER_ROUTE) {
      for (const row of input.routeAssignments ?? []) {
        const route = await DeliveryRouteModel.findOne({
          _id: row.routeId,
          shopId: params.shopId,
        })
          .select('_id')
          .session(session ?? null)
          .lean();
        if (!route) {
          throw new AppError(
            400,
            'ROUTE_NOT_FOUND',
            'One or more selected coverage routes were not found in your shop.'
          );
        }
        assignmentDrafts.push({
          assignmentScope: TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_ROUTE,
          customerId: null,
          routeId: route._id,
          replacementEmployeeId: row.replacementEmployeeId
            ? new mongoose.Types.ObjectId(row.replacementEmployeeId)
            : null,
        });
      }
    } else if (strategy === LEAVE_REPLACEMENT_STRATEGIES.SPLIT_EMPLOYEES) {
      for (const row of input.splitAssignments ?? []) {
        let custId: Types.ObjectId | null = null;
        let routeId: Types.ObjectId | null = null;
        if (row.assignmentScope === TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_CUSTOMER) {
          if (!row.customerId) {
            throw new AppError(
              400,
              'CUSTOMER_REQUIRED',
              'Customer ID is required for SPECIFIC_CUSTOMER coverage.'
            );
          }
          const cust = await CustomerModel.findOne({
            _id: row.customerId,
            shopId: params.shopId,
          })
            .select('_id')
            .session(session ?? null)
            .lean();
          if (!cust) {
            throw new AppError(400, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
          }
          custId = cust._id;
        } else if (
          row.assignmentScope === TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_ROUTE
        ) {
          if (!row.routeId) {
            throw new AppError(
              400,
              'ROUTE_REQUIRED',
              'Route ID is required for SPECIFIC_ROUTE coverage.'
            );
          }
          const route = await DeliveryRouteModel.findOne({
            _id: row.routeId,
            shopId: params.shopId,
          })
            .select('_id')
            .session(session ?? null)
            .lean();
          if (!route) {
            throw new AppError(400, 'ROUTE_NOT_FOUND', 'Route not found.');
          }
          routeId = route._id;
        }
        assignmentDrafts.push({
          assignmentScope: row.assignmentScope,
          customerId: custId,
          routeId,
          replacementEmployeeId: row.replacementEmployeeId
            ? new mongoose.Types.ObjectId(row.replacementEmployeeId)
            : null,
        });
      }
    }

    const repIdsToValidate = assignmentDrafts
      .map((d) => (d.replacementEmployeeId ? String(d.replacementEmployeeId) : null))
      .filter((v): v is string => Boolean(v));

    await validateReplacementTargets({
      shopId: params.shopId,
      originalEmployeeId: String(lockedEmp._id),
      startDate: input.startDate,
      endDateInclusive: input.endDateInclusive,
      applicableShift,
      replacementEmployeeIds: repIdsToValidate,
      session,
    });

    const shopObjectId = new mongoose.Types.ObjectId(String(params.shopId));
    const actorObjectId = new mongoose.Types.ObjectId(String(params.actorUserId));

    const createdLeaveDocs = await EmployeeLeaveModel.create(
      [
        {
          shopId: shopObjectId,
          employeeId: lockedEmp._id,
          startDate: input.startDate,
          endDateInclusive: input.endDateInclusive,
          applicableShift,
          leaveType: input.leaveType ?? EMPLOYEE_LEAVE_TYPES.PLANNED,
          reason: input.reason.trim(),
          notes: input.notes?.trim() || null,
          replacementStrategy: strategy,
          status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
          version: 1,
          createdBy: actorObjectId,
          updatedBy: actorObjectId,
          approvedBy: actorObjectId,
        },
      ],
      session ? { session } : undefined
    );
    const createdLeave = Array.isArray(createdLeaveDocs)
      ? createdLeaveDocs[0]
      : createdLeaveDocs;

    const createdAssignments: Array<
      NonNullable<
        Awaited<ReturnType<typeof TemporaryDeliveryAssignmentModel.findOne>>
      >
    > = [];
    for (const draft of assignmentDrafts) {
      const docs = await TemporaryDeliveryAssignmentModel.create(
        [
          {
            shopId: shopObjectId,
            employeeLeaveId: createdLeave._id,
            originalEmployeeId: lockedEmp._id,
            replacementEmployeeId: draft.replacementEmployeeId,
            customerId: draft.customerId,
            routeId: draft.routeId,
            startDate: createdLeave.startDate,
            endDateInclusive: createdLeave.endDateInclusive,
            applicableShift: createdLeave.applicableShift,
            assignmentScope: draft.assignmentScope,
            status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
            reason: `Leave coverage for ${lockedEmp.fullName}: ${createdLeave.reason}`,
            version: 1,
            createdBy: actorObjectId,
            updatedBy: actorObjectId,
          },
        ],
        session ? { session } : undefined
      );
      createdAssignments.push(Array.isArray(docs) ? docs[0] : docs);
    }

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.EMPLOYEE_LEAVE,
      entityId: createdLeave._id,
      employeeId: lockedEmp._id,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: OPERATIONAL_EVENT_TYPES.EMPLOYEE_LEAVE_CREATED,
      effectiveStartDate: createdLeave.startDate,
      effectiveEndDateInclusive: createdLeave.endDateInclusive,
      previousValues: null,
      newValues: {
        applicableShift: createdLeave.applicableShift,
        leaveType: createdLeave.leaveType,
        replacementStrategy: createdLeave.replacementStrategy,
        assignmentsCount: createdAssignments.length,
      },
      reason: createdLeave.reason,
      operationId: idempKey || null,
      session,
    });

    for (const ta of createdAssignments) {
      await recordOperationalEvent({
        shopId: params.shopId,
        entityType: OPERATIONAL_EVENT_ENTITY_TYPES.TEMPORARY_ASSIGNMENT,
        entityId: ta._id,
        customerId: ta.customerId ?? null,
        employeeId: ta.replacementEmployeeId ?? lockedEmp._id,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        eventType: OPERATIONAL_EVENT_TYPES.TEMPORARY_ASSIGNMENT_CREATED,
        effectiveStartDate: ta.startDate,
        effectiveEndDateInclusive: ta.endDateInclusive,
        previousValues: { originalEmployeeId: String(lockedEmp._id) },
        newValues: {
          replacementEmployeeId: ta.replacementEmployeeId
            ? String(ta.replacementEmployeeId)
            : null,
          assignmentScope: ta.assignmentScope,
          routeId: ta.routeId ? String(ta.routeId) : null,
          customerId: ta.customerId ? String(ta.customerId) : null,
        },
        reason: ta.reason,
        operationId: idempKey || null,
        session,
      });
    }

    let reconciliation: Record<string, unknown> | null = null;
    if (
      input.autoReconcileToday !== false &&
      createdLeave.startDate <= todayIst &&
      createdLeave.endDateInclusive >= todayIst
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
        syncPartiallyCompletedAssignments: true,
        reason: `Auto-reassigned today's coverage for ${lockedEmp.fullName} on leave`,
        idempotencyKey: idempKey,
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;
    }

    const result = {
      leave: createdLeave.toJSON(),
      temporaryAssignments: createdAssignments.map((a) => a.toJSON()),
      reconciliation,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CREATE_EMPLOYEE_LEAVE',
      idempotencyKey: idempKey,
      payload,
      payloadHash: replay.payloadHash,
      responseStatusCode: 201,
      responseBody: result,
      session,
    });

    return result;
  }).then((result) => {
    const leave = result?.leave as
      | {
          _id?: unknown;
          employeeId?: unknown;
          startDate?: string;
          endDateInclusive?: string;
          version?: number;
        }
      | undefined;
    const events: EnqueueBusinessNotificationInput[] = [];
    if (leave?._id && leave?.employeeId) {
      events.push({
        eventId: `leave:${String(leave._id)}:CREATED:v${leave.version ?? 1}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.EMPLOYEE_LEAVE_CHANGED,
        shopId: String(params.shopId),
        payload: {
          leaveId: String(leave._id),
          employeeProfileId: String(leave.employeeId),
          action: 'CREATED',
          version: leave.version ?? 1,
          startDate: leave.startDate ?? '',
          endDateInclusive: leave.endDateInclusive ?? leave.startDate ?? '',
        },
      });
    }
    const assignments = (result?.temporaryAssignments ?? []) as Array<{
      _id?: unknown;
      replacementEmployeeId?: unknown;
      startDate?: string;
      endDateInclusive?: string;
      version?: number;
    }>;
    for (const a of assignments) {
      if (a?._id && a?.replacementEmployeeId) {
        events.push({
          eventId: `tmp_cov:${String(a._id)}:CREATED:v${a.version ?? 1}`,
          eventType: BUSINESS_NOTIFICATION_EVENTS.TEMP_COVERAGE_CHANGED,
          shopId: String(params.shopId),
          payload: {
            assignmentId: String(a._id),
            replacementEmployeeId: String(a.replacementEmployeeId),
            action: 'CREATED',
            version: a.version ?? 1,
            startDate: a.startDate ?? '',
            endDateInclusive: a.endDateInclusive ?? a.startDate ?? '',
          },
        });
      }
    }
    if (events.length > 0) {
      void emitCommittedBusinessEventsBatch(events);
    }
    return result;
  });
}

export async function updateEmployeeLeave(params: {
  shopId: Types.ObjectId | string;
  leaveId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  input: {
    startDate?: string;
    endDateInclusive?: string;
    applicableShift?: ExceptionApplicableShift;
    leaveType?: EmployeeLeaveType;
    reason?: string;
    notes?: string | null;
    expectedVersion?: number;
  };
}) {
  const todayIst = getIstBusinessDateString();

  return runCapacityTransaction(async (session) => {
    const leave = await EmployeeLeaveModel.findOne({
      _id: params.leaveId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!leave) {
      throw new AppError(404, 'EMPLOYEE_LEAVE_NOT_FOUND', 'Employee leave not found.');
    }
    if (leave.status === OPERATIONAL_EXCEPTION_STATUS.CANCELLED) {
      throw new AppError(
        409,
        'LEAVE_ALREADY_CANCELLED',
        'Cancelled leave cannot be modified.'
      );
    }
    if (leave.endDateInclusive < todayIst) {
      throw new AppError(
        409,
        'PAST_LEAVE_IMMUTABLE',
        'Completed past leave cannot be modified.'
      );
    }
    if (
      params.input.expectedVersion !== undefined &&
      leave.version !== params.input.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Employee leave was modified concurrently. Refresh and retry.'
      );
    }

    await lockEmployeeForLeaveMutation(params.shopId, leave.employeeId, session);

    const nextStart = params.input.startDate ?? leave.startDate;
    const nextEnd = params.input.endDateInclusive ?? leave.endDateInclusive;
    if (leave.startDate < todayIst && nextStart !== leave.startDate) {
      throw new AppError(
        409,
        'IN_EFFECT_START_DATE_LOCKED',
        'Ongoing leave cannot change its start date. Use End Early instead.'
      );
    }
    validateLeaveDates({
      startDate: nextStart,
      endDateInclusive: nextEnd,
      todayIst,
      allowPastStart: leave.startDate < todayIst,
    });

    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      leave.startDate < nextStart ? leave.startDate : nextStart,
      leave.endDateInclusive > nextEnd ? leave.endDateInclusive : nextEnd,
      session,
      'update employee leave'
    );

    const nextShift = params.input.applicableShift ?? leave.applicableShift;

    const existingLeaves = await EmployeeLeaveModel.find({
      _id: { $ne: leave._id },
      shopId: params.shopId,
      employeeId: leave.employeeId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: nextEnd },
      endDateInclusive: { $gte: nextStart },
    })
      .session(session ?? null)
      .lean();

    const overlapLeave = existingLeaves.find((l) =>
      doShiftsOverlap(l.applicableShift, nextShift)
    );
    if (overlapLeave) {
      throw new AppError(
        409,
        'OVERLAPPING_EMPLOYEE_LEAVE',
        `Employee already has scheduled leave from ${overlapLeave.startDate} to ${overlapLeave.endDateInclusive}.`
      );
    }

    const activeAssignments = await TemporaryDeliveryAssignmentModel.find({
      shopId: params.shopId,
      employeeLeaveId: leave._id,
      status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
    }).session(session ?? null);

    const activeRepIds = activeAssignments
      .map((ta) => (ta.replacementEmployeeId ? String(ta.replacementEmployeeId) : null))
      .filter((v): v is string => Boolean(v));
    if (activeRepIds.length > 0) {
      await validateReplacementTargets({
        shopId: params.shopId,
        originalEmployeeId: String(leave.employeeId),
        startDate: nextStart,
        endDateInclusive: nextEnd,
        applicableShift: nextShift,
        replacementEmployeeIds: activeRepIds,
        session,
      });
    }

    const previousValues = {
      startDate: leave.startDate,
      endDateInclusive: leave.endDateInclusive,
      applicableShift: leave.applicableShift,
      leaveType: leave.leaveType,
      reason: leave.reason,
    };

    const prevCoversToday =
      leave.startDate <= todayIst && leave.endDateInclusive >= todayIst;

    leave.startDate = nextStart;
    leave.endDateInclusive = nextEnd;
    if (params.input.applicableShift !== undefined) {
      leave.applicableShift = params.input.applicableShift;
    }
    if (params.input.leaveType !== undefined) {
      leave.leaveType = params.input.leaveType;
    }
    if (params.input.reason !== undefined) {
      leave.reason = params.input.reason.trim();
    }
    if (params.input.notes !== undefined) {
      leave.notes = params.input.notes?.trim() || null;
    }
    leave.version += 1;
    leave.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    await leave.save(session ? { session } : undefined);

    for (const ta of activeAssignments) {
      ta.startDate = leave.startDate;
      ta.endDateInclusive = leave.endDateInclusive;
      ta.applicableShift = leave.applicableShift;
      ta.version += 1;
      ta.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
      await ta.save(session ? { session } : undefined);
    }

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.EMPLOYEE_LEAVE,
      entityId: leave._id,
      employeeId: leave.employeeId,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: OPERATIONAL_EVENT_TYPES.EMPLOYEE_LEAVE_UPDATED,
      effectiveStartDate: leave.startDate,
      effectiveEndDateInclusive: leave.endDateInclusive,
      previousValues,
      newValues: {
        startDate: leave.startDate,
        endDateInclusive: leave.endDateInclusive,
        applicableShift: leave.applicableShift,
        leaveType: leave.leaveType,
        reason: leave.reason,
      },
      reason: params.input.reason?.trim() || 'Employee leave updated',
      session,
    });

    const nextCoversToday =
      leave.startDate <= todayIst && leave.endDateInclusive >= todayIst;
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
        syncPartiallyCompletedAssignments: true,
        reason: 'Reconciled stop assignments after employee leave update',
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;
    }

    return {
      leave: leave.toJSON(),
      reconciliation,
    };
  }).then((result) => {
    const leave = result?.leave as
      | {
          _id?: unknown;
          employeeId?: unknown;
          startDate?: string;
          endDateInclusive?: string;
          version?: number;
        }
      | undefined;
    if (leave?._id && leave?.employeeId) {
      void emitCommittedBusinessEvent({
        eventId: `leave:${String(leave._id)}:UPDATED:v${leave.version ?? 1}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.EMPLOYEE_LEAVE_CHANGED,
        shopId: String(params.shopId),
        payload: {
          leaveId: String(leave._id),
          employeeProfileId: String(leave.employeeId),
          action: 'UPDATED',
          version: leave.version ?? 1,
          startDate: leave.startDate ?? '',
          endDateInclusive: leave.endDateInclusive ?? leave.startDate ?? '',
        },
      });
    }
    return result;
  });
}

export async function cancelEmployeeLeave(params: {
  shopId: Types.ObjectId | string;
  leaveId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  reason?: string;
  expectedVersion?: number;
}) {
  const todayIst = getIstBusinessDateString();

  return runCapacityTransaction(async (session) => {
    const leave = await EmployeeLeaveModel.findOne({
      _id: params.leaveId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!leave) {
      throw new AppError(404, 'EMPLOYEE_LEAVE_NOT_FOUND', 'Employee leave not found.');
    }
    if (leave.status === OPERATIONAL_EXCEPTION_STATUS.CANCELLED) {
      throw new AppError(409, 'LEAVE_ALREADY_CANCELLED', 'Leave already cancelled.');
    }
    if (leave.endDateInclusive < todayIst) {
      throw new AppError(
        409,
        'PAST_LEAVE_IMMUTABLE',
        'Completed past leave cannot be cancelled.'
      );
    }
    if (
      params.expectedVersion !== undefined &&
      leave.version !== params.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Employee leave was modified concurrently. Refresh and retry.'
      );
    }

    await lockEmployeeForLeaveMutation(params.shopId, leave.employeeId, session);

    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      leave.startDate,
      leave.endDateInclusive,
      session,
      'cancel employee leave'
    );

    const cancelReason = params.reason?.trim() || 'Leave cancelled by Shop Owner';
    leave.status = OPERATIONAL_EXCEPTION_STATUS.CANCELLED;
    leave.cancelledBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    leave.cancelledAt = new Date();
    leave.cancellationReason = cancelReason;
    leave.version += 1;
    leave.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    await leave.save(session ? { session } : undefined);

    const activeAssigns = await TemporaryDeliveryAssignmentModel.find({
      shopId: params.shopId,
      employeeLeaveId: leave._id,
      status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
    }).session(session ?? null);

    for (const ta of activeAssigns) {
      ta.status = TEMPORARY_ASSIGNMENT_STATUS.CANCELLED;
      ta.cancelledBy = new mongoose.Types.ObjectId(String(params.actorUserId));
      ta.cancelledAt = new Date();
      ta.cancellationReason = cancelReason;
      ta.version += 1;
      ta.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
      await ta.save(session ? { session } : undefined);
    }

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.EMPLOYEE_LEAVE,
      entityId: leave._id,
      employeeId: leave.employeeId,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: OPERATIONAL_EVENT_TYPES.EMPLOYEE_LEAVE_CANCELLED,
      effectiveStartDate: leave.startDate,
      effectiveEndDateInclusive: leave.endDateInclusive,
      previousValues: { status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED },
      newValues: { status: OPERATIONAL_EXCEPTION_STATUS.CANCELLED },
      reason: cancelReason,
      session,
    });

    let reconciliation: Record<string, unknown> | null = null;
    if (leave.startDate <= todayIst && leave.endDateInclusive >= todayIst) {
      const recResult = await reconcileDailyDeliveriesInSession({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        targetDate: todayIst,
        todayIst,
        shift: 'ALL',
        syncPendingAssignments: true,
        syncPartiallyCompletedAssignments: true,
        reason: `Restored employee stop assignments after cancelling leave: ${cancelReason}`,
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;
    }

    return {
      leave: leave.toJSON(),
      reconciliation,
    };
  });
}

export async function endEmployeeLeaveEarly(params: {
  shopId: Types.ObjectId | string;
  leaveId: string;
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
      'Target end date must be a valid YYYY-MM-DD date.'
    );
  }

  return runCapacityTransaction(async (session) => {
    const leave = await EmployeeLeaveModel.findOne({
      _id: params.leaveId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!leave) {
      throw new AppError(404, 'EMPLOYEE_LEAVE_NOT_FOUND', 'Employee leave not found.');
    }
    if (leave.status !== OPERATIONAL_EXCEPTION_STATUS.SCHEDULED) {
      throw new AppError(409, 'LEAVE_NOT_SCHEDULED', 'Leave is not active.');
    }
    if (leave.startDate > todayIst) {
      throw new AppError(
        409,
        'LEAVE_NOT_STARTED',
        'Upcoming leave should be edited or cancelled instead of ended early.'
      );
    }
    if (targetEnd < yesterdayIst) {
      throw new AppError(
        400,
        'INVALID_EARLY_END_DATE',
        'Early end date cannot be earlier than yesterday.'
      );
    }
    if (targetEnd >= leave.endDateInclusive) {
      throw new AppError(
        400,
        'EARLY_END_DATE_NOT_SHORTER',
        'Early end date must be earlier than the current end date.'
      );
    }
    if (
      params.expectedVersion !== undefined &&
      leave.version !== params.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Employee leave was modified concurrently. Refresh and retry.'
      );
    }

    await lockEmployeeForLeaveMutation(params.shopId, leave.employeeId, session);

    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      leave.startDate,
      leave.endDateInclusive,
      session,
      'end employee leave early'
    );

    const prevEnd = leave.endDateInclusive;
    if (targetEnd < leave.startDate) {
      leave.status = OPERATIONAL_EXCEPTION_STATUS.CANCELLED;
      leave.cancelledBy = new mongoose.Types.ObjectId(String(params.actorUserId));
      leave.cancelledAt = new Date();
      leave.cancellationReason =
        params.reason?.trim() || 'Ended early before effective completion';
    } else {
      leave.endDateInclusive = targetEnd;
    }
    leave.version += 1;
    leave.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    await leave.save(session ? { session } : undefined);

    const activeAssigns = await TemporaryDeliveryAssignmentModel.find({
      shopId: params.shopId,
      employeeLeaveId: leave._id,
      status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
    }).session(session ?? null);

    for (const ta of activeAssigns) {
      if (targetEnd < leave.startDate) {
        ta.status = TEMPORARY_ASSIGNMENT_STATUS.CANCELLED;
        ta.cancelledBy = new mongoose.Types.ObjectId(String(params.actorUserId));
        ta.cancelledAt = new Date();
        ta.cancellationReason = leave.cancellationReason ?? 'Leave ended early';
      } else {
        ta.endDateInclusive = targetEnd;
      }
      ta.version += 1;
      ta.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
      await ta.save(session ? { session } : undefined);
    }

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.EMPLOYEE_LEAVE,
      entityId: leave._id,
      employeeId: leave.employeeId,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: OPERATIONAL_EVENT_TYPES.EMPLOYEE_LEAVE_ENDED_EARLY,
      effectiveStartDate: leave.startDate,
      effectiveEndDateInclusive: leave.endDateInclusive,
      previousValues: { endDateInclusive: prevEnd },
      newValues: {
        endDateInclusive: leave.endDateInclusive,
        status: leave.status,
      },
      reason: params.reason?.trim() || 'Employee leave ended early',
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
        syncPartiallyCompletedAssignments: true,
        reason: 'Restored stop assignments after ending employee leave early',
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;
    }

    return {
      leave: leave.toJSON(),
      reconciliation,
    };
  }).then((result) => {
    const leave = result?.leave as
      | {
          _id?: unknown;
          employeeId?: unknown;
          startDate?: string;
          endDateInclusive?: string;
          version?: number;
        }
      | undefined;
    if (leave?._id && leave?.employeeId) {
      void emitCommittedBusinessEvent({
        eventId: `leave:${String(leave._id)}:CANCELLED:v${leave.version ?? 1}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.EMPLOYEE_LEAVE_CHANGED,
        shopId: String(params.shopId),
        payload: {
          leaveId: String(leave._id),
          employeeProfileId: String(leave.employeeId),
          action: 'CANCELLED',
          version: leave.version ?? 1,
          startDate: leave.startDate ?? '',
          endDateInclusive: leave.endDateInclusive ?? leave.startDate ?? '',
        },
      });
    }
    return result;
  });
}

export async function assignLeaveCoverage(params: {
  shopId: Types.ObjectId | string;
  leaveId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  input: {
    replacementStrategy: LeaveReplacementStrategy;
    replacementEmployeeId?: string | null;
    customerAssignments?: Array<{
      customerId: string;
      replacementEmployeeId: string | null;
    }>;
    routeAssignments?: Array<{
      routeId: string;
      replacementEmployeeId: string | null;
    }>;
    splitAssignments?: Array<{
      assignmentScope: TemporaryAssignmentScope;
      customerId?: string | null;
      routeId?: string | null;
      replacementEmployeeId: string | null;
    }>;
    replaceExisting?: boolean;
  };
}) {
  const todayIst = getIstBusinessDateString();

  return runCapacityTransaction(async (session) => {
    const leave = await EmployeeLeaveModel.findOne({
      _id: params.leaveId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!leave) {
      throw new AppError(404, 'EMPLOYEE_LEAVE_NOT_FOUND', 'Employee leave not found.');
    }
    if (leave.status !== OPERATIONAL_EXCEPTION_STATUS.SCHEDULED) {
      throw new AppError(
        409,
        'LEAVE_NOT_SCHEDULED',
        'Cannot assign coverage to a cancelled leave.'
      );
    }

    await lockEmployeeForLeaveMutation(params.shopId, leave.employeeId, session);

    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      leave.startDate,
      leave.endDateInclusive,
      session,
      'assign leave coverage'
    );

    if (params.input.replaceExisting !== false) {
      const existing = await TemporaryDeliveryAssignmentModel.find({
        shopId: params.shopId,
        employeeLeaveId: leave._id,
        status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
      }).session(session ?? null);
      for (const ta of existing) {
        ta.status = TEMPORARY_ASSIGNMENT_STATUS.CANCELLED;
        ta.cancelledBy = new mongoose.Types.ObjectId(String(params.actorUserId));
        ta.cancelledAt = new Date();
        ta.cancellationReason = 'Replaced by updated leave coverage plan';
        ta.version += 1;
        await ta.save(session ? { session } : undefined);
      }
    }

    const drafts: Array<{
      assignmentScope: TemporaryAssignmentScope;
      customerId: Types.ObjectId | null;
      routeId: Types.ObjectId | null;
      replacementEmployeeId: Types.ObjectId | null;
    }> = [];

    if (
      params.input.replacementStrategy ===
      LEAVE_REPLACEMENT_STRATEGIES.SINGLE_EMPLOYEE
    ) {
      if (!params.input.replacementEmployeeId) {
        throw new AppError(
          400,
          'REPLACEMENT_REQUIRED',
          'Replacement employee ID is required.'
        );
      }
      drafts.push({
        assignmentScope: TEMPORARY_ASSIGNMENT_SCOPES.ALL_AFFECTED_CUSTOMERS,
        customerId: null,
        routeId: null,
        replacementEmployeeId: new mongoose.Types.ObjectId(
          params.input.replacementEmployeeId
        ),
      });
    } else if (
      params.input.replacementStrategy ===
      LEAVE_REPLACEMENT_STRATEGIES.PER_CUSTOMER
    ) {
      for (const r of params.input.customerAssignments ?? []) {
        drafts.push({
          assignmentScope: TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_CUSTOMER,
          customerId: new mongoose.Types.ObjectId(r.customerId),
          routeId: null,
          replacementEmployeeId: r.replacementEmployeeId
            ? new mongoose.Types.ObjectId(r.replacementEmployeeId)
            : null,
        });
      }
    } else if (
      params.input.replacementStrategy === LEAVE_REPLACEMENT_STRATEGIES.PER_ROUTE
    ) {
      for (const r of params.input.routeAssignments ?? []) {
        drafts.push({
          assignmentScope: TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_ROUTE,
          customerId: null,
          routeId: new mongoose.Types.ObjectId(r.routeId),
          replacementEmployeeId: r.replacementEmployeeId
            ? new mongoose.Types.ObjectId(r.replacementEmployeeId)
            : null,
        });
      }
    } else if (
      params.input.replacementStrategy ===
      LEAVE_REPLACEMENT_STRATEGIES.SPLIT_EMPLOYEES
    ) {
      for (const r of params.input.splitAssignments ?? []) {
        drafts.push({
          assignmentScope: r.assignmentScope,
          customerId: r.customerId ? new mongoose.Types.ObjectId(r.customerId) : null,
          routeId: r.routeId ? new mongoose.Types.ObjectId(r.routeId) : null,
          replacementEmployeeId: r.replacementEmployeeId
            ? new mongoose.Types.ObjectId(r.replacementEmployeeId)
            : null,
        });
      }
    }

    const repIds = drafts
      .map((d) => (d.replacementEmployeeId ? String(d.replacementEmployeeId) : null))
      .filter((v): v is string => Boolean(v));

    await validateReplacementTargets({
      shopId: params.shopId,
      originalEmployeeId: String(leave.employeeId),
      startDate: leave.startDate,
      endDateInclusive: leave.endDateInclusive,
      applicableShift: leave.applicableShift,
      replacementEmployeeIds: repIds,
      session,
    });

    leave.replacementStrategy = params.input.replacementStrategy;
    leave.version += 1;
    leave.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    await leave.save(session ? { session } : undefined);

    const created: Array<
      NonNullable<
        Awaited<ReturnType<typeof TemporaryDeliveryAssignmentModel.findOne>>
      >
    > = [];
    for (const draft of drafts) {
      const docs = await TemporaryDeliveryAssignmentModel.create(
        [
          {
            shopId: new mongoose.Types.ObjectId(String(params.shopId)),
            employeeLeaveId: leave._id,
            originalEmployeeId: leave.employeeId,
            replacementEmployeeId: draft.replacementEmployeeId,
            customerId: draft.customerId,
            routeId: draft.routeId,
            startDate: leave.startDate,
            endDateInclusive: leave.endDateInclusive,
            applicableShift: leave.applicableShift,
            assignmentScope: draft.assignmentScope,
            status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
            reason: `Leave coverage (${leave.reason})`,
            version: 1,
            createdBy: new mongoose.Types.ObjectId(String(params.actorUserId)),
            updatedBy: new mongoose.Types.ObjectId(String(params.actorUserId)),
          },
        ],
        session ? { session } : undefined
      );
      const doc = Array.isArray(docs) ? docs[0] : docs;
      created.push(doc);

      await recordOperationalEvent({
        shopId: params.shopId,
        entityType: OPERATIONAL_EVENT_ENTITY_TYPES.TEMPORARY_ASSIGNMENT,
        entityId: doc._id,
        customerId: doc.customerId ?? null,
        employeeId: doc.replacementEmployeeId ?? leave.employeeId,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        eventType: OPERATIONAL_EVENT_TYPES.TEMPORARY_ASSIGNMENT_CREATED,
        effectiveStartDate: doc.startDate,
        effectiveEndDateInclusive: doc.endDateInclusive,
        previousValues: null,
        newValues: {
          replacementEmployeeId: doc.replacementEmployeeId
            ? String(doc.replacementEmployeeId)
            : null,
          assignmentScope: doc.assignmentScope,
        },
        reason: doc.reason,
        session,
      });
    }

    let reconciliation: Record<string, unknown> | null = null;
    if (leave.startDate <= todayIst && leave.endDateInclusive >= todayIst) {
      const recResult = await reconcileDailyDeliveriesInSession({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        targetDate: todayIst,
        todayIst,
        shift: 'ALL',
        syncPendingAssignments: true,
        syncPartiallyCompletedAssignments: true,
        reason: 'Reconciled stop assignments with updated temporary coverage plan',
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;
    }

    return {
      leave: leave.toJSON(),
      temporaryAssignments: created.map((c) => c.toJSON()),
      reconciliation,
    };
  }).then((result) => {
    const assignments = (result?.temporaryAssignments ?? []) as Array<{
      _id?: unknown;
      replacementEmployeeId?: unknown;
      startDate?: string;
      endDateInclusive?: string;
      version?: number;
    }>;
    const events: EnqueueBusinessNotificationInput[] = [];
    for (const a of assignments) {
      if (a?._id && a?.replacementEmployeeId) {
        events.push({
          eventId: `tmp_cov:${String(a._id)}:CREATED:v${a.version ?? 1}`,
          eventType: BUSINESS_NOTIFICATION_EVENTS.TEMP_COVERAGE_CHANGED,
          shopId: String(params.shopId),
          payload: {
            assignmentId: String(a._id),
            replacementEmployeeId: String(a.replacementEmployeeId),
            action: 'CREATED',
            version: a.version ?? 1,
            startDate: a.startDate ?? '',
            endDateInclusive: a.endDateInclusive ?? a.startDate ?? '',
          },
        });
      }
    }
    if (events.length > 0) {
      void emitCommittedBusinessEventsBatch(events);
    }
    return result;
  });
}

export async function updateTemporaryAssignment(params: {
  shopId: Types.ObjectId | string;
  assignmentId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  input: {
    replacementEmployeeId: string | null;
    reason?: string;
    expectedVersion?: number;
  };
}) {
  const todayIst = getIstBusinessDateString();

  return runCapacityTransaction(async (session) => {
    const ta = await TemporaryDeliveryAssignmentModel.findOne({
      _id: params.assignmentId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!ta) {
      throw new AppError(
        404,
        'TEMPORARY_ASSIGNMENT_NOT_FOUND',
        'Temporary delivery assignment not found.'
      );
    }
    if (ta.status !== TEMPORARY_ASSIGNMENT_STATUS.ACTIVE) {
      throw new AppError(
        409,
        'ASSIGNMENT_NOT_ACTIVE',
        'Only active temporary assignments can be updated.'
      );
    }
    if (
      params.input.expectedVersion !== undefined &&
      ta.version !== params.input.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Temporary assignment was modified concurrently. Refresh and retry.'
      );
    }

    const previousReplacementEmployeeId = ta.replacementEmployeeId
      ? String(ta.replacementEmployeeId)
      : null;

    await lockShopForLeaveMutation(params.shopId, session);

    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      ta.startDate,
      ta.endDateInclusive,
      session,
      'update a temporary delivery assignment'
    );

    if (params.input.replacementEmployeeId) {
      await validateReplacementTargets({
        shopId: params.shopId,
        originalEmployeeId: String(ta.originalEmployeeId),
        startDate: ta.startDate,
        endDateInclusive: ta.endDateInclusive,
        applicableShift: ta.applicableShift,
        replacementEmployeeIds: [params.input.replacementEmployeeId],
        session,
      });
    }

    const prevRep = ta.replacementEmployeeId
      ? String(ta.replacementEmployeeId)
      : null;
    ta.replacementEmployeeId = params.input.replacementEmployeeId
      ? new mongoose.Types.ObjectId(params.input.replacementEmployeeId)
      : null;
    if (params.input.reason !== undefined) {
      ta.reason = params.input.reason.trim();
    }
    ta.version += 1;
    ta.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    await ta.save(session ? { session } : undefined);

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.TEMPORARY_ASSIGNMENT,
      entityId: ta._id,
      customerId: ta.customerId ?? null,
      employeeId: ta.replacementEmployeeId ?? ta.originalEmployeeId,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: OPERATIONAL_EVENT_TYPES.TEMPORARY_ASSIGNMENT_UPDATED,
      effectiveStartDate: ta.startDate,
      effectiveEndDateInclusive: ta.endDateInclusive,
      previousValues: { replacementEmployeeId: prevRep },
      newValues: {
        replacementEmployeeId: ta.replacementEmployeeId
          ? String(ta.replacementEmployeeId)
          : null,
      },
      reason: ta.reason,
      session,
    });

    let reconciliation: Record<string, unknown> | null = null;
    if (ta.startDate <= todayIst && ta.endDateInclusive >= todayIst) {
      const recResult = await reconcileDailyDeliveriesInSession({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        targetDate: todayIst,
        todayIst,
        shift: 'ALL',
        syncPendingAssignments: true,
        syncPartiallyCompletedAssignments: true,
        reason: 'Updated today stop coverage assignment',
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;
    }

    return {
      assignment: ta.toJSON(),
      reconciliation,
      _previousReplacementEmployeeId: previousReplacementEmployeeId,
    };
  }).then((res) => {
    const { _previousReplacementEmployeeId, ...publicResult } = res as typeof res & {
      _previousReplacementEmployeeId?: string | null;
    };
    const a = publicResult.assignment as {
      _id?: unknown;
      replacementEmployeeId?: unknown;
      startDate?: string;
      endDateInclusive?: string;
      version?: number;
    };
    if (a?._id) {
      void emitCommittedBusinessEvent({
        eventId: `tmp_cov:${String(a._id)}:UPDATED:v${a.version ?? 1}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.TEMP_COVERAGE_CHANGED,
        shopId: String(params.shopId),
        payload: {
          assignmentId: String(a._id),
          replacementEmployeeId: a.replacementEmployeeId
            ? String(a.replacementEmployeeId)
            : null,
          previousReplacementEmployeeId: _previousReplacementEmployeeId ?? null,
          action: 'UPDATED',
          version: a.version ?? 1,
          startDate: a.startDate ?? '',
          endDateInclusive: a.endDateInclusive ?? a.startDate ?? '',
        },
      });
    }
    return publicResult;
  });
}

export async function cancelTemporaryAssignment(params: {
  shopId: Types.ObjectId | string;
  assignmentId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  reason?: string;
}) {
  const todayIst = getIstBusinessDateString();

  return runCapacityTransaction(async (session) => {
    const ta = await TemporaryDeliveryAssignmentModel.findOne({
      _id: params.assignmentId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!ta) {
      throw new AppError(
        404,
        'TEMPORARY_ASSIGNMENT_NOT_FOUND',
        'Temporary delivery assignment not found.'
      );
    }
    if (ta.status === TEMPORARY_ASSIGNMENT_STATUS.CANCELLED) {
      throw new AppError(
        409,
        'ASSIGNMENT_ALREADY_CANCELLED',
        'Assignment is already cancelled.'
      );
    }

    await lockShopForLeaveMutation(params.shopId, session);

    await assertBillingPeriodsOpenForDateRange(
      params.shopId,
      ta.startDate,
      ta.endDateInclusive,
      session,
      'cancel a temporary delivery assignment'
    );

    const cancelReason =
      params.reason?.trim() || 'Temporary assignment cancelled';
    ta.status = TEMPORARY_ASSIGNMENT_STATUS.CANCELLED;
    ta.cancelledBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    ta.cancelledAt = new Date();
    ta.cancellationReason = cancelReason;
    ta.version += 1;
    ta.updatedBy = new mongoose.Types.ObjectId(String(params.actorUserId));
    await ta.save(session ? { session } : undefined);

    await recordOperationalEvent({
      shopId: params.shopId,
      entityType: OPERATIONAL_EVENT_ENTITY_TYPES.TEMPORARY_ASSIGNMENT,
      entityId: ta._id,
      customerId: ta.customerId ?? null,
      employeeId: ta.replacementEmployeeId ?? ta.originalEmployeeId,
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      eventType: OPERATIONAL_EVENT_TYPES.TEMPORARY_ASSIGNMENT_CANCELLED,
      effectiveStartDate: ta.startDate,
      effectiveEndDateInclusive: ta.endDateInclusive,
      previousValues: { status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE },
      newValues: { status: TEMPORARY_ASSIGNMENT_STATUS.CANCELLED },
      reason: cancelReason,
      session,
    });

    let reconciliation: Record<string, unknown> | null = null;
    if (ta.startDate <= todayIst && ta.endDateInclusive >= todayIst) {
      const recResult = await reconcileDailyDeliveriesInSession({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        actorRole: USER_ROLES.SHOP_OWNER,
        targetDate: todayIst,
        todayIst,
        shift: 'ALL',
        syncPendingAssignments: true,
        syncPartiallyCompletedAssignments: true,
        reason: 'Updated today stop coverage after cancelling temporary assignment',
        session,
      });
      reconciliation = recResult as unknown as Record<string, unknown>;
    }

    return {
      assignment: ta.toJSON(),
      reconciliation,
    };
  }).then((result) => {
    const a = result?.assignment as
      | {
          _id?: unknown;
          replacementEmployeeId?: unknown;
          startDate?: string;
          endDateInclusive?: string;
          version?: number;
        }
      | undefined;
    if (a?._id && a?.replacementEmployeeId) {
      void emitCommittedBusinessEvent({
        eventId: `tmp_cov:${String(a._id)}:CANCELLED:v${a.version ?? 1}`,
        eventType: BUSINESS_NOTIFICATION_EVENTS.TEMP_COVERAGE_CHANGED,
        shopId: String(params.shopId),
        payload: {
          assignmentId: String(a._id),
          replacementEmployeeId: String(a.replacementEmployeeId),
          action: 'CANCELLED',
          version: a.version ?? 1,
          startDate: a.startDate ?? '',
          endDateInclusive: a.endDateInclusive ?? a.startDate ?? '',
        },
      });
    }
    return result;
  });
}

// ---------------------------------------------------------------------------
// Employee-Facing Read-Only Leave & Temporary Coverage Queries (Strict Privacy)
// ---------------------------------------------------------------------------

export async function getEmployeeOwnLeaves(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
}) {
  const profile = await EmployeeProfileModel.findOne({
    shopId: params.shopId,
    userId: params.actorUserId,
  })
    .select('_id employeeCode fullName status')
    .lean();
  if (!profile) {
    return { items: [] };
  }

  const todayIst = getIstBusinessDateString();
  const leaves = await EmployeeLeaveModel.find({
    shopId: params.shopId,
    employeeId: profile._id,
  })
    .sort({ startDate: -1 })
    .lean();

  // Never include internal shop notes or other employees' private info
  return {
    items: leaves.map((l) => ({
      _id: String(l._id),
      startDate: l.startDate,
      endDateInclusive: l.endDateInclusive,
      applicableShift: l.applicableShift,
      leaveType: l.leaveType,
      status: l.status,
      displayState: deriveOperationalDisplayState(
        l.status,
        l.startDate,
        l.endDateInclusive,
        todayIst
      ),
      reason: l.reason,
    })),
  };
}

export async function getEmployeeTemporaryAssignments(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
}) {
  const profile = await EmployeeProfileModel.findOne({
    shopId: params.shopId,
    userId: params.actorUserId,
  })
    .select('_id employeeCode fullName status')
    .lean();
  if (!profile || profile.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE) {
    return { items: [] };
  }

  const todayIst = getIstBusinessDateString();
  const assignments = await TemporaryDeliveryAssignmentModel.find({
    shopId: params.shopId,
    replacementEmployeeId: profile._id,
    status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
    endDateInclusive: { $gte: todayIst },
  })
    .sort({ startDate: 1 })
    .lean();

  if (assignments.length === 0) {
    return { items: [] };
  }

  const [routes, customers] = await Promise.all([
    DeliveryRouteModel.find({ shopId: params.shopId })
      .select('_id routeCode routeName locality')
      .lean(),
    CustomerModel.find({ shopId: params.shopId, status: CUSTOMER_STATUS.ACTIVE })
      .select('_id customerCode fullName locality routeId assignedEmployeeId')
      .lean(),
  ]);

  const routeMap = new Map(routes.map((r) => [String(r._id), r]));
  const custMap = new Map(customers.map((c) => [String(c._id), c]));

  // Strictly non-financial & omit original employee's private leave reason/notes
  return {
    items: assignments.map((a) => {
      const custCount =
        a.assignmentScope === TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_CUSTOMER
          ? a.customerId && custMap.has(String(a.customerId))
            ? 1
            : 0
          : a.assignmentScope === TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_ROUTE
          ? customers.filter(
              (c) =>
                String(c.assignedEmployeeId ?? '') ===
                  String(a.originalEmployeeId) &&
                String(c.routeId ?? '') === String(a.routeId ?? '')
            ).length
          : customers.filter(
              (c) =>
                String(c.assignedEmployeeId ?? '') ===
                String(a.originalEmployeeId)
            ).length;

      return {
        _id: String(a._id),
        startDate: a.startDate,
        endDateInclusive: a.endDateInclusive,
        applicableShift: a.applicableShift,
        assignmentScope: a.assignmentScope,
        status: a.status,
        label: 'Temporary route coverage' as const,
        route: a.routeId ? routeMap.get(String(a.routeId)) ?? null : null,
        customer: a.customerId
          ? custMap.get(String(a.customerId)) ?? null
          : null,
        coveredCustomersCount: custCount,
      };
    }),
  };
}
