import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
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
  SUBSCRIPTION_FREQUENCIES,
  TEMPORARY_ASSIGNMENT_SCOPES,
  TEMPORARY_ASSIGNMENT_STATUS,
} from '../src/constants/domain.ts';
import {
  buildPlannedExtraOccurrenceKey,
  computeNextEligibleDeliveryDate,
  deriveOperationalDisplayState,
  doDateRangesOverlap,
  doShiftsOverlap,
  doesExtraExceptionMatchDate,
  isEmployeeOnLeave,
  resolveEmployeeAssignmentForDate,
  resolvePlannedExtrasForCustomerDate,
  resolveQuantityOverrideForOccurrence,
  resolveSuppressionsForOccurrence,
  shiftMatchesApplicableShift,
  type CustomerExceptionLike,
  type EmployeeLeaveLike,
  type ShopHolidayLike,
  type TemporaryAssignmentLike,
} from '../src/services/operationalExceptionResolutionService.ts';

describe('DailyDoodh Phase 5 Operational Exception Precedence, Resumption & Coverage Unit Suite', () => {
  const customerId = new mongoose.Types.ObjectId();
  const subMorningId = new mongoose.Types.ObjectId();
  const subEveningId = new mongoose.Types.ObjectId();
  const cowMilkId = new mongoose.Types.ObjectId();
  const curdId = new mongoose.Types.ObjectId();

  it('derives displayState accurately for UPCOMING, IN_EFFECT, COMPLETED, and CANCELLED', () => {
    expect(
      deriveOperationalDisplayState('CANCELLED', '2026-12-10', '2026-12-15', '2026-12-12')
    ).toBe(OPERATIONAL_DISPLAY_STATES.CANCELLED);
    expect(
      deriveOperationalDisplayState('SCHEDULED', '2026-12-10', '2026-12-15', '2026-12-09')
    ).toBe(OPERATIONAL_DISPLAY_STATES.UPCOMING);
    expect(
      deriveOperationalDisplayState('SCHEDULED', '2026-12-10', '2026-12-15', '2026-12-10')
    ).toBe(OPERATIONAL_DISPLAY_STATES.IN_EFFECT);
    expect(
      deriveOperationalDisplayState('SCHEDULED', '2026-12-10', '2026-12-15', '2026-12-15')
    ).toBe(OPERATIONAL_DISPLAY_STATES.IN_EFFECT);
    expect(
      deriveOperationalDisplayState('SCHEDULED', '2026-12-10', '2026-12-15', '2026-12-16')
    ).toBe(OPERATIONAL_DISPLAY_STATES.COMPLETED);
  });

  it('evaluates date-range and shift overlap helpers accurately', () => {
    expect(doDateRangesOverlap('2026-12-10', '2026-12-15', '2026-12-15', '2026-12-20')).toBe(
      true
    );
    expect(doDateRangesOverlap('2026-12-10', '2026-12-15', '2026-12-16', '2026-12-20')).toBe(
      false
    );
    expect(
      doShiftsOverlap(
        EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS
      )
    ).toBe(true);
    expect(
      doShiftsOverlap(
        EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        EXCEPTION_APPLICABLE_SHIFTS.EVENING
      )
    ).toBe(false);
    expect(
      shiftMatchesApplicableShift(
        SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
        EXCEPTION_APPLICABLE_SHIFTS.MORNING
      )
    ).toBe(false);
    expect(
      shiftMatchesApplicableShift(
        SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
        EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS
      )
    ).toBe(true);
  });

  it('enforces suppression precedence SHOP_HOLIDAY > VACATION > SKIP_DELIVERY and preserves all reasons without double counting', () => {
    const holidays: ShopHolidayLike[] = [
      {
        _id: new mongoose.Types.ObjectId(),
        holidayName: 'Annual Maintenance',
        startDate: '2026-12-12',
        endDateInclusive: '2026-12-12',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Plant cleaning',
      },
      {
        _id: new mongoose.Types.ObjectId(),
        holidayName: 'Cancelled Holiday',
        startDate: '2026-12-13',
        endDateInclusive: '2026-12-13',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
        status: OPERATIONAL_EXCEPTION_STATUS.CANCELLED,
        reason: 'Cancelled',
      },
    ];

    const exceptions: CustomerExceptionLike[] = [
      {
        _id: new mongoose.Types.ObjectId(),
        customerId,
        customerSubscriptionId: null,
        productId: null,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
        scopeType: EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS,
        startDate: '2026-12-10',
        endDateInclusive: '2026-12-15',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
        overrideQuantityBase: null,
        extraQuantityBase: null,
        recurrenceMode: null,
        selectedWeekdays: [],
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Out of town',
      },
      {
        _id: new mongoose.Types.ObjectId(),
        customerId,
        customerSubscriptionId: subMorningId,
        productId: cowMilkId,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY,
        scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION,
        startDate: '2026-12-12',
        endDateInclusive: '2026-12-12',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        overrideQuantityBase: null,
        extraQuantityBase: null,
        recurrenceMode: null,
        selectedWeekdays: [],
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Family away',
      },
    ];

    // Morning Dec 12: Holiday + Vacation + Skip overlap -> primary is SHOP_HOLIDAY, all 3 retained
    const res12M = resolveSuppressionsForOccurrence({
      dateStr: '2026-12-12',
      shift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      customerId,
      subscriptionId: subMorningId,
      productId: cowMilkId,
      holidays,
      customerExceptions: exceptions,
    });
    expect(res12M.suppressed).toBe(true);
    expect(res12M.primaryReasonType).toBe('SHOP_HOLIDAY');
    expect(res12M.reasons.map((r) => r.type)).toEqual([
      'SHOP_HOLIDAY',
      'VACATION',
      'SKIP_DELIVERY',
    ]);

    // Evening Dec 12: Morning holiday does not suppress evening, Vacation still suppresses -> primary VACATION
    const res12E = resolveSuppressionsForOccurrence({
      dateStr: '2026-12-12',
      shift: SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
      customerId,
      subscriptionId: subEveningId,
      productId: curdId,
      holidays,
      customerExceptions: exceptions,
    });
    expect(res12E.suppressed).toBe(true);
    expect(res12E.primaryReasonType).toBe('VACATION');
    expect(res12E.reasons).toHaveLength(1);

    // Cancelled holiday on Dec 13 is ignored; Vacation applies; Dec 16 is clear
    const res16M = resolveSuppressionsForOccurrence({
      dateStr: '2026-12-16',
      shift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      customerId,
      subscriptionId: subMorningId,
      productId: cowMilkId,
      holidays,
      customerExceptions: exceptions,
    });
    expect(res16M.suppressed).toBe(false);
    expect(res16M.reasons).toHaveLength(0);
  });

  it('respects SPECIFIC_PRODUCT and SPECIFIC_SUBSCRIPTION scoping for vacations and quantity overrides', () => {
    const exceptions: CustomerExceptionLike[] = [
      {
        _id: new mongoose.Types.ObjectId(),
        customerId,
        customerSubscriptionId: null,
        productId: cowMilkId,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
        scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT,
        startDate: '2026-12-05',
        endDateInclusive: '2026-12-07',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
        overrideQuantityBase: null,
        extraQuantityBase: null,
        recurrenceMode: null,
        selectedWeekdays: [],
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Pause Cow Milk only',
      },
      {
        _id: new mongoose.Types.ObjectId(),
        customerId,
        customerSubscriptionId: subEveningId,
        productId: curdId,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.QUANTITY_OVERRIDE,
        scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION,
        startDate: '2026-12-05',
        endDateInclusive: '2026-12-07',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.EVENING,
        overrideQuantityBase: 750,
        extraQuantityBase: null,
        recurrenceMode: null,
        selectedWeekdays: [],
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Extra curd',
      },
    ];

    expect(
      resolveSuppressionsForOccurrence({
        dateStr: '2026-12-06',
        shift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        customerId,
        subscriptionId: subMorningId,
        productId: cowMilkId,
        holidays: [],
        customerExceptions: exceptions,
      }).suppressed
    ).toBe(true);

    expect(
      resolveSuppressionsForOccurrence({
        dateStr: '2026-12-06',
        shift: SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
        customerId,
        subscriptionId: subEveningId,
        productId: curdId,
        holidays: [],
        customerExceptions: exceptions,
      }).suppressed
    ).toBe(false);

    const ov = resolveQuantityOverrideForOccurrence({
      dateStr: '2026-12-06',
      shift: SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
      customerId,
      subscriptionId: subEveningId,
      customerExceptions: exceptions,
    });
    expect(ov?.overrideQuantityBase).toBe(750);
    expect(
      resolveQuantityOverrideForOccurrence({
        dateStr: '2026-12-08',
        shift: SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
        customerId,
        subscriptionId: subEveningId,
        customerExceptions: exceptions,
      })
    ).toBeNull();
  });

  it('evaluates planned extra requirements for SINGLE_DATE & SELECTED_WEEKDAYS and suppresses them during Shop Holidays', () => {
    const extraId = new mongoose.Types.ObjectId();
    const extraKey = buildPlannedExtraOccurrenceKey(
      extraId,
      '2026-12-07',
      SUBSCRIPTION_DELIVERY_SHIFTS.MORNING
    );
    expect(extraKey).toBe(`P5EXTRA:${String(extraId)}:2026-12-07:MORNING`);

    const weekdayExtra: CustomerExceptionLike = {
      _id: extraId,
      customerId,
      customerSubscriptionId: null,
      productId: cowMilkId,
      exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT,
      scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT,
      startDate: '2026-12-07', // Monday
      endDateInclusive: '2026-12-13',
      applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
      overrideQuantityBase: null,
      extraQuantityBase: 1000,
      recurrenceMode: EXTRA_RECURRENCE_MODES.SELECTED_WEEKDAYS,
      selectedWeekdays: ['MONDAY', 'FRIDAY'],
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      reason: 'School days extra',
    };

    expect(doesExtraExceptionMatchDate(weekdayExtra, '2026-12-07')).toBe(true); // Monday
    expect(doesExtraExceptionMatchDate(weekdayExtra, '2026-12-08')).toBe(false); // Tuesday
    expect(doesExtraExceptionMatchDate(weekdayExtra, '2026-12-11')).toBe(true); // Friday

    const holidays: ShopHolidayLike[] = [
      {
        _id: new mongoose.Types.ObjectId(),
        holidayName: 'Friday Closure',
        startDate: '2026-12-11',
        endDateInclusive: '2026-12-11',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Holiday',
      },
    ];

    const dec11Extras = resolvePlannedExtrasForCustomerDate({
      dateStr: '2026-12-11',
      shift: 'ALL',
      customerId,
      holidays,
      customerExceptions: [weekdayExtra],
    });
    expect(dec11Extras).toHaveLength(1);
    expect(dec11Extras[0].suppression.suppressed).toBe(true);
    expect(dec11Extras[0].suppression.primaryReasonType).toBe('SHOP_HOLIDAY');
  });

  it('computes next eligible delivery date accurately across alternate-day recurrence, vacation, leap-year February, and shop holiday boundary', () => {
    // Leap year Feb 2024: Alternate days anchored on 2024-02-26 -> Feb 26, Feb 28, Mar 01, Mar 03
    const revisionsBySub = new Map([
      [
        String(subMorningId),
        [
          {
            revisionNumber: 1,
            effectiveFromDate: '2024-02-26',
            effectiveToDateExclusive: null,
            lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
            deliveryShift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
            quantityBase: 1000,
            frequency: SUBSCRIPTION_FREQUENCIES.ALTERNATE_DAYS,
            selectedWeekdays: [],
            intervalDays: null,
            recurrenceAnchorDate: '2024-02-26',
          },
        ],
      ],
    ]);
    const productMap = new Map([
      [String(cowMilkId), { status: PRODUCT_STATUS.ACTIVE, deactivatedAt: null }],
    ]);

    const vacations: CustomerExceptionLike[] = [
      {
        _id: new mongoose.Types.ObjectId(),
        customerId,
        customerSubscriptionId: null,
        productId: null,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
        scopeType: EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS,
        startDate: '2024-02-27',
        endDateInclusive: '2024-02-29',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
        overrideQuantityBase: null,
        extraQuantityBase: null,
        recurrenceMode: null,
        selectedWeekdays: [],
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Trip',
      },
    ];
    // Mar 1 is a Shop Holiday -> next eligible alternate day is Mar 3
    const holidays: ShopHolidayLike[] = [
      {
        _id: new mongoose.Types.ObjectId(),
        holidayName: 'Mar 1 Holiday',
        startDate: '2024-03-01',
        endDateInclusive: '2024-03-01',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Holiday',
      },
    ];

    const res = computeNextEligibleDeliveryDate({
      customer: { _id: customerId, status: CUSTOMER_STATUS.ACTIVE },
      statusHistory: [
        { newStatus: CUSTOMER_STATUS.ACTIVE, effectiveDate: '2024-02-26' },
      ],
      subscriptions: [
        {
          _id: subMorningId,
          productId: cowMilkId,
          status: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
        },
      ],
      revisionsBySub,
      productMap,
      holidays,
      customerExceptions: vacations,
      startFromDate: '2024-02-27',
      todayIst: '2024-02-26',
    });

    expect(res.nextEligibleDate).toBe('2024-03-03');
    expect(res.shifts).toEqual([SUBSCRIPTION_DELIVERY_SHIFTS.MORNING]);
  });

  it('resolves temporary employee coverage precedence (customer > route > all), flags uncovered leave & unavailable replacement, and restores normal employee after leave', () => {
    const emp1 = new mongoose.Types.ObjectId();
    const emp2 = new mongoose.Types.ObjectId();
    const emp3 = new mongoose.Types.ObjectId();
    const empInactive = new mongoose.Types.ObjectId();
    const routeA = new mongoose.Types.ObjectId();
    const custA = new mongoose.Types.ObjectId();
    const leaveId = new mongoose.Types.ObjectId();

    const leaves: EmployeeLeaveLike[] = [
      {
        _id: leaveId,
        employeeId: emp1,
        startDate: '2026-12-10',
        endDateInclusive: '2026-12-12',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        leaveType: 'PLANNED',
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Leave',
      },
      {
        _id: new mongoose.Types.ObjectId(),
        employeeId: emp3,
        startDate: '2026-12-11',
        endDateInclusive: '2026-12-11',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        leaveType: 'SICK',
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Sick',
      },
    ];

    const assignments: TemporaryAssignmentLike[] = [
      {
        _id: new mongoose.Types.ObjectId(),
        employeeLeaveId: leaveId,
        originalEmployeeId: emp1,
        replacementEmployeeId: emp2,
        customerId: null,
        routeId: null,
        startDate: '2026-12-10',
        endDateInclusive: '2026-12-12',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        assignmentScope: TEMPORARY_ASSIGNMENT_SCOPES.ALL_AFFECTED_CUSTOMERS,
        status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
        reason: 'All coverage',
      },
      {
        _id: new mongoose.Types.ObjectId(),
        employeeLeaveId: leaveId,
        originalEmployeeId: emp1,
        replacementEmployeeId: emp3,
        customerId: custA,
        routeId: null,
        startDate: '2026-12-10',
        endDateInclusive: '2026-12-12',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        assignmentScope: TEMPORARY_ASSIGNMENT_SCOPES.SPECIFIC_CUSTOMER,
        status: TEMPORARY_ASSIGNMENT_STATUS.ACTIVE,
        reason: 'Specific cust coverage',
      },
    ];

    const activeEmpSet = new Set([String(emp1), String(emp2), String(emp3)]);

    expect(
      isEmployeeOnLeave({
        employeeId: emp1,
        dateStr: '2026-12-10',
        shift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
        leaves,
      })
    ).not.toBeNull();

    // Dec 10: SPECIFIC_CUSTOMER (emp3) overrides ALL_AFFECTED_CUSTOMERS (emp2)
    const dec10 = resolveEmployeeAssignmentForDate({
      customer: { _id: custA, assignedEmployeeId: emp1, routeId: routeA },
      dateStr: '2026-12-10',
      shift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      leaves,
      temporaryAssignments: assignments,
      activeEmployeeIdSet: activeEmpSet,
    });
    expect(dec10.effectiveEmployeeId).toBe(String(emp3));
    expect(dec10.isTemporaryCoverage).toBe(true);
    expect(dec10.coverageIssue).toBeNull();

    // Dec 11: emp3 is ALSO on leave -> flags REPLACEMENT_UNAVAILABLE instead of silently assigning emp3
    const dec11 = resolveEmployeeAssignmentForDate({
      customer: { _id: custA, assignedEmployeeId: emp1, routeId: routeA },
      dateStr: '2026-12-11',
      shift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      leaves,
      temporaryAssignments: assignments,
      activeEmployeeIdSet: activeEmpSet,
    });
    expect(dec11.effectiveEmployeeId).toBeNull();
    expect(dec11.coverageIssue).toBe('REPLACEMENT_UNAVAILABLE');

    // Evening on Dec 10: emp1 is only on MORNING leave -> normal assignment emp1
    const dec10Eve = resolveEmployeeAssignmentForDate({
      customer: { _id: custA, assignedEmployeeId: emp1, routeId: routeA },
      dateStr: '2026-12-10',
      shift: SUBSCRIPTION_DELIVERY_SHIFTS.EVENING,
      leaves,
      temporaryAssignments: assignments,
      activeEmployeeIdSet: activeEmpSet,
    });
    expect(dec10Eve.effectiveEmployeeId).toBe(String(emp1));
    expect(dec10Eve.isTemporaryCoverage).toBe(false);

    // Dec 13 after leave ends: normal assignment emp1 resumes
    const dec13 = resolveEmployeeAssignmentForDate({
      customer: { _id: custA, assignedEmployeeId: emp1, routeId: routeA },
      dateStr: '2026-12-13',
      shift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      leaves,
      temporaryAssignments: assignments,
      activeEmployeeIdSet: activeEmpSet,
    });
    expect(dec13.effectiveEmployeeId).toBe(String(emp1));
    expect(dec13.isOnLeave).toBe(false);

    // Leave with no temporary assignments -> LEAVE_WITHOUT_REPLACEMENT
    const uncovered = resolveEmployeeAssignmentForDate({
      customer: { _id: custA, assignedEmployeeId: emp1, routeId: routeA },
      dateStr: '2026-12-10',
      shift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      leaves,
      temporaryAssignments: [],
      activeEmployeeIdSet: activeEmpSet,
    });
    expect(uncovered.coverageIssue).toBe('LEAVE_WITHOUT_REPLACEMENT');

    // Inactive replacement -> REPLACEMENT_UNAVAILABLE
    const inactiveRep = resolveEmployeeAssignmentForDate({
      customer: { _id: custA, assignedEmployeeId: emp1, routeId: routeA },
      dateStr: '2026-12-10',
      shift: SUBSCRIPTION_DELIVERY_SHIFTS.MORNING,
      leaves,
      temporaryAssignments: [
        {
          ...assignments[0],
          replacementEmployeeId: empInactive,
        },
      ],
      activeEmployeeIdSet: activeEmpSet,
    });
    expect(inactiveRep.coverageIssue).toBe('REPLACEMENT_UNAVAILABLE');
  });

  it('suppresses EXTRA_REQUIREMENT across customer vacation, customer-wide skip, product-specific skip, and matching shift while ignoring subscription-specific skips and unrelated products/shifts', () => {
    const extraMilkId = new mongoose.Types.ObjectId();
    const morningMilkExtra: CustomerExceptionLike = {
      _id: extraMilkId,
      customerId,
      customerSubscriptionId: null,
      productId: cowMilkId,
      exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.EXTRA_REQUIREMENT,
      scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT,
      startDate: '2026-12-20',
      endDateInclusive: '2026-12-25',
      applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
      overrideQuantityBase: null,
      extraQuantityBase: 500,
      recurrenceMode: EXTRA_RECURRENCE_MODES.DATE_RANGE,
      selectedWeekdays: [],
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      reason: 'Extra milk',
    };

    const exceptions: CustomerExceptionLike[] = [
      morningMilkExtra,
      // Dec 20: Vacation ALL_CUSTOMER_SUBSCRIPTIONS -> suppresses extra
      {
        _id: new mongoose.Types.ObjectId(),
        customerId,
        customerSubscriptionId: null,
        productId: null,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.VACATION,
        scopeType: EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS,
        startDate: '2026-12-20',
        endDateInclusive: '2026-12-20',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
        overrideQuantityBase: null,
        extraQuantityBase: null,
        recurrenceMode: null,
        selectedWeekdays: [],
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Away',
      },
      // Dec 21: Customer-wide SKIP_DELIVERY -> suppresses extra
      {
        _id: new mongoose.Types.ObjectId(),
        customerId,
        customerSubscriptionId: null,
        productId: null,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY,
        scopeType: EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS,
        startDate: '2026-12-21',
        endDateInclusive: '2026-12-21',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS,
        overrideQuantityBase: null,
        extraQuantityBase: null,
        recurrenceMode: null,
        selectedWeekdays: [],
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Skip all',
      },
      // Dec 22: Product-specific SKIP_DELIVERY on cowMilkId -> suppresses extra
      {
        _id: new mongoose.Types.ObjectId(),
        customerId,
        customerSubscriptionId: null,
        productId: cowMilkId,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY,
        scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT,
        startDate: '2026-12-22',
        endDateInclusive: '2026-12-22',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        overrideQuantityBase: null,
        extraQuantityBase: null,
        recurrenceMode: null,
        selectedWeekdays: [],
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Skip milk only',
      },
      // Dec 23: Evening-only SKIP_DELIVERY -> does NOT suppress MORNING extra
      {
        _id: new mongoose.Types.ObjectId(),
        customerId,
        customerSubscriptionId: null,
        productId: null,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY,
        scopeType: EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS,
        startDate: '2026-12-23',
        endDateInclusive: '2026-12-23',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.EVENING,
        overrideQuantityBase: null,
        extraQuantityBase: null,
        recurrenceMode: null,
        selectedWeekdays: [],
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Evening skip',
      },
      // Dec 24: Product-specific SKIP_DELIVERY on curdId AND SPECIFIC_SUBSCRIPTION skip on subMorningId -> neither suppresses milk extra
      {
        _id: new mongoose.Types.ObjectId(),
        customerId,
        customerSubscriptionId: null,
        productId: curdId,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY,
        scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT,
        startDate: '2026-12-24',
        endDateInclusive: '2026-12-24',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        overrideQuantityBase: null,
        extraQuantityBase: null,
        recurrenceMode: null,
        selectedWeekdays: [],
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Skip curd only',
      },
      {
        _id: new mongoose.Types.ObjectId(),
        customerId,
        customerSubscriptionId: subMorningId,
        productId: cowMilkId,
        exceptionType: CUSTOMER_DELIVERY_EXCEPTION_TYPES.SKIP_DELIVERY,
        scopeType: EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION,
        startDate: '2026-12-24',
        endDateInclusive: '2026-12-24',
        applicableShift: EXCEPTION_APPLICABLE_SHIFTS.MORNING,
        overrideQuantityBase: null,
        extraQuantityBase: null,
        recurrenceMode: null,
        selectedWeekdays: [],
        status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
        reason: 'Skip recurring milk subscription only',
      },
    ];

    const d20 = resolvePlannedExtrasForCustomerDate({
      dateStr: '2026-12-20',
      customerId,
      holidays: [],
      customerExceptions: exceptions,
    });
    expect(d20[0].suppression.suppressed).toBe(true);
    expect(d20[0].suppression.primaryReasonType).toBe('VACATION');

    const d21 = resolvePlannedExtrasForCustomerDate({
      dateStr: '2026-12-21',
      customerId,
      holidays: [],
      customerExceptions: exceptions,
    });
    expect(d21[0].suppression.suppressed).toBe(true);
    expect(d21[0].suppression.primaryReasonType).toBe('SKIP_DELIVERY');

    const d22 = resolvePlannedExtrasForCustomerDate({
      dateStr: '2026-12-22',
      customerId,
      holidays: [],
      customerExceptions: exceptions,
    });
    expect(d22[0].suppression.suppressed).toBe(true);
    expect(d22[0].suppression.primaryReasonType).toBe('SKIP_DELIVERY');

    const d23 = resolvePlannedExtrasForCustomerDate({
      dateStr: '2026-12-23',
      customerId,
      holidays: [],
      customerExceptions: exceptions,
    });
    expect(d23[0].suppression.suppressed).toBe(false);

    const d24 = resolvePlannedExtrasForCustomerDate({
      dateStr: '2026-12-24',
      customerId,
      holidays: [],
      customerExceptions: exceptions,
    });
    expect(d24[0].suppression.suppressed).toBe(false);
  });
});
