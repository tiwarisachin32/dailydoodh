import { describe, expect, it } from 'vitest';
import {
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  EMPLOYEE_DEFAULT_PERMISSIONS,
  PRODUCT_PRICE_STATUS,
  SUBSCRIPTION_FREQUENCIES,
} from '../src/constants/domain.ts';
import {
  getDaysInCalendarMonth,
  getIstBusinessDateString,
  getMonthCalendarRange,
} from '../src/utils/dateTime.ts';
import { normalizeEmployeePermissions } from '../src/utils/permissions.ts';
import {
  calculateLineAmountPaise,
  doesRecurrenceMatchDate,
  findRevisionCoveringDate,
  resolveCustomerEligibilityOnDate,
  resolveEffectiveProductPrice,
  validateQuantityBaseForProduct,
} from '../src/utils/scheduleMath.ts';

describe('DailyDoodh Phase 3 Calendar, Recurrence, Pricing & Permissions Unit Suite', () => {
  it('calculates exact calendar days for 28, 29 (leap year), 30, and 31-day months', () => {
    expect(getDaysInCalendarMonth(2025, 2)).toBe(28);
    expect(getDaysInCalendarMonth(2024, 2)).toBe(29);
    expect(getDaysInCalendarMonth(2100, 2)).toBe(28);
    expect(getDaysInCalendarMonth(2025, 4)).toBe(30);
    expect(getDaysInCalendarMonth(2025, 1)).toBe(31);

    const febLeap = getMonthCalendarRange('2024-02');
    expect(febLeap.daysInMonth).toBe(29);
    expect(febLeap.startDate).toBe('2024-02-01');
    expect(febLeap.endDate).toBe('2024-02-29');
    expect(febLeap.endDateExclusive).toBe('2024-03-01');

    const decYearEnd = getMonthCalendarRange('2025-12');
    expect(decYearEnd.daysInMonth).toBe(31);
    expect(decYearEnd.endDate).toBe('2025-12-31');
    expect(decYearEnd.endDateExclusive).toBe('2026-01-01');
  });

  it('handles IST business date boundary transitions accurately (UTC 18:29 vs 18:30)', () => {
    const beforeIstMidnight = new Date('2025-03-31T18:29:59.999Z'); // 23:59:59 IST 31 Mar
    const atIstMidnight = new Date('2025-03-31T18:30:00.000Z'); // 00:00:00 IST 01 Apr
    expect(getIstBusinessDateString(beforeIstMidnight)).toBe('2025-03-31');
    expect(getIstBusinessDateString(atIstMidnight)).toBe('2025-04-01');
  });

  it('evaluates DAILY, ALTERNATE_DAYS (across month/year boundaries), SELECTED_WEEKDAYS, WEEKDAYS, WEEKENDS, and EVERY_N_DAYS', () => {
    // Alternate days anchored on 2025-01-30 -> Jan 30, Feb 1, Feb 3 (crosses 31-day Jan -> Feb)
    const altRev = {
      effectiveFromDate: '2025-01-30',
      effectiveToDateExclusive: null,
      lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
      frequency: SUBSCRIPTION_FREQUENCIES.ALTERNATE_DAYS,
      recurrenceAnchorDate: '2025-01-30',
    };
    expect(doesRecurrenceMatchDate(altRev, '2025-01-30')).toBe(true);
    expect(doesRecurrenceMatchDate(altRev, '2025-01-31')).toBe(false);
    expect(doesRecurrenceMatchDate(altRev, '2025-02-01')).toBe(true);
    expect(doesRecurrenceMatchDate(altRev, '2025-02-02')).toBe(false);
    expect(doesRecurrenceMatchDate(altRev, '2025-02-03')).toBe(true);

    // Year boundary Dec 30 -> Jan 1
    const decAltRev = {
      effectiveFromDate: '2025-12-30',
      effectiveToDateExclusive: null,
      lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
      frequency: SUBSCRIPTION_FREQUENCIES.ALTERNATE_DAYS,
      recurrenceAnchorDate: '2025-12-30',
    };
    expect(doesRecurrenceMatchDate(decAltRev, '2025-12-31')).toBe(false);
    expect(doesRecurrenceMatchDate(decAltRev, '2026-01-01')).toBe(true);

    // Every N days (3 days)
    const every3Rev = {
      effectiveFromDate: '2026-03-01',
      effectiveToDateExclusive: null,
      lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
      frequency: SUBSCRIPTION_FREQUENCIES.EVERY_N_DAYS,
      intervalDays: 3,
      recurrenceAnchorDate: '2026-03-01',
    };
    expect(doesRecurrenceMatchDate(every3Rev, '2026-03-01')).toBe(true);
    expect(doesRecurrenceMatchDate(every3Rev, '2026-03-02')).toBe(false);
    expect(doesRecurrenceMatchDate(every3Rev, '2026-03-04')).toBe(true);

    // Selected weekdays, Mon-Fri, Sat-Sun (2026-03-02 is Monday, 2026-03-07 is Saturday)
    const selWeekdays = {
      effectiveFromDate: '2026-03-01',
      effectiveToDateExclusive: null,
      lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
      frequency: SUBSCRIPTION_FREQUENCIES.SELECTED_WEEKDAYS,
      selectedWeekdays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'] as (
        | 'MONDAY'
        | 'WEDNESDAY'
        | 'FRIDAY'
      )[],
      recurrenceAnchorDate: '2026-03-01',
    };
    expect(doesRecurrenceMatchDate(selWeekdays, '2026-03-02')).toBe(true);
    expect(doesRecurrenceMatchDate(selWeekdays, '2026-03-03')).toBe(false);
    expect(doesRecurrenceMatchDate(selWeekdays, '2026-03-04')).toBe(true);

    const weekdaysOnly = {
      ...selWeekdays,
      frequency: SUBSCRIPTION_FREQUENCIES.WEEKDAYS,
    };
    const weekendsOnly = {
      ...selWeekdays,
      frequency: SUBSCRIPTION_FREQUENCIES.WEEKENDS,
    };
    expect(doesRecurrenceMatchDate(weekdaysOnly, '2026-03-06')).toBe(true); // Friday
    expect(doesRecurrenceMatchDate(weekdaysOnly, '2026-03-07')).toBe(false); // Saturday
    expect(doesRecurrenceMatchDate(weekendsOnly, '2026-03-07')).toBe(true); // Saturday
    expect(doesRecurrenceMatchDate(weekendsOnly, '2026-03-08')).toBe(true); // Sunday
    expect(doesRecurrenceMatchDate(weekendsOnly, '2026-03-09')).toBe(false); // Monday
  });

  it('computes exact integer-paise half-up billing examples and monthly estimate totals', () => {
    // 1L/day for 31 days @ ₹60/L = ₹1,860 (186000 paise)
    const daily1L = calculateLineAmountPaise(1000, 6000, 1000);
    expect(daily1L).toBe(6000);
    expect(daily1L * 31).toBe(186000);

    // 500ml alternate days (15 days in 30-day month) @ ₹80/L = ₹600 (60000 paise), or 30 days = ₹1,200
    const halfLitre = calculateLineAmountPaise(500, 8000, 1000);
    expect(halfLitre).toBe(4000);
    expect(halfLitre * 30).toBe(120000);

    // Mid-month rate & quantity change: 10 days @ 1L ₹60 + 20 days @ 1.5L ₹64 (20*96 = 1920? Wait 10*60=600 + 20*67=1340 = 1940)
    // Verify 10 * 1L @ ₹60 + 20 * 1L @ ₹67 = ₹1,940 (194000 paise)
    const part1 = calculateLineAmountPaise(1000, 6000, 1000) * 10;
    const part2 = calculateLineAmountPaise(1000, 6700, 1000) * 20;
    expect(part1 + part2).toBe(194000);

    // Half-up rounding check: 250 ml @ ₹55.05/L (5505 paise / 1000 ml = 1376.25 -> 1376 paise; 250ml @ 5502 -> 1375.5 -> 1376)
    expect(calculateLineAmountPaise(250, 5502, 1000)).toBe(1376);
    expect(calculateLineAmountPaise(250, 5501, 1000)).toBe(1375);

    // Paneer 250g @ ₹400/kg (40000 paise / 1000g) = ₹100 (10000 paise)
    expect(calculateLineAmountPaise(250, 40000, 1000)).toBe(10000);
  });

  it('validates product quantity minimum and step increments strictly without rounding', () => {
    const milkProd = {
      baseUnit: 'ML' as const,
      minimumQuantityBase: 500,
      quantityStepBase: 250,
    };
    expect(() => validateQuantityBaseForProduct(500, milkProd)).not.toThrow();
    expect(() => validateQuantityBaseForProduct(1250, milkProd)).not.toThrow();
    expect(() => validateQuantityBaseForProduct(250, milkProd)).toThrow();
    expect(() => validateQuantityBaseForProduct(600, milkProd)).toThrow();
    expect(() => validateQuantityBaseForProduct(1.5, milkProd)).toThrow();
  });

  it('resolves revision slices, effective-dated standard prices, and historical customer eligibility safely', () => {
    const rev1 = {
      revisionNumber: 1,
      effectiveFromDate: '2026-03-01',
      effectiveToDateExclusive: '2026-03-11',
      lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
      frequency: SUBSCRIPTION_FREQUENCIES.DAILY,
      recurrenceAnchorDate: '2026-03-01',
    };
    const rev2 = {
      revisionNumber: 2,
      effectiveFromDate: '2026-03-11',
      effectiveToDateExclusive: null,
      lifecycleStatus: CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
      frequency: SUBSCRIPTION_FREQUENCIES.DAILY,
      recurrenceAnchorDate: '2026-03-01',
    };
    expect(findRevisionCoveringDate([rev1, rev2], '2026-03-10')?.revisionNumber).toBe(1);
    expect(findRevisionCoveringDate([rev1, rev2], '2026-03-11')?.revisionNumber).toBe(2);

    const prices = [
      {
        pricePaise: 6000,
        pricingQuantityBase: 1000,
        effectiveFromDate: '2026-03-01',
        effectiveToDateExclusive: '2026-03-16',
        status: PRODUCT_PRICE_STATUS.ACTIVE,
      },
      {
        pricePaise: 6500,
        pricingQuantityBase: 1000,
        effectiveFromDate: '2026-03-16',
        effectiveToDateExclusive: null,
        status: PRODUCT_PRICE_STATUS.ACTIVE,
      },
      {
        pricePaise: 9900,
        pricingQuantityBase: 1000,
        effectiveFromDate: '2026-03-16',
        effectiveToDateExclusive: null,
        status: PRODUCT_PRICE_STATUS.CANCELLED,
      },
    ];
    expect(resolveEffectiveProductPrice(prices, '2026-03-15')?.pricePaise).toBe(6000);
    expect(resolveEffectiveProductPrice(prices, '2026-03-16')?.pricePaise).toBe(6500);
    expect(resolveEffectiveProductPrice(prices, '2026-02-28')).toBeNull();

    const history = [
      { newStatus: CUSTOMER_STATUS.ACTIVE, effectiveDate: '2026-03-01' },
      { newStatus: CUSTOMER_STATUS.PAUSED, effectiveDate: '2026-03-10' },
      { newStatus: CUSTOMER_STATUS.ACTIVE, effectiveDate: '2026-03-15' },
    ];
    expect(resolveCustomerEligibilityOnDate(history, '2026-02-28')).toEqual({
      status: 'UNKNOWN',
      historyInsufficient: true,
    });
    expect(resolveCustomerEligibilityOnDate(history, '2026-03-12')).toEqual({
      status: CUSTOMER_STATUS.PAUSED,
      historyInsufficient: false,
    });
    expect(resolveCustomerEligibilityOnDate(history, '2026-03-15')).toEqual({
      status: CUSTOMER_STATUS.ACTIVE,
      historyInsufficient: false,
    });
  });

  it('normalizes legacy employee permission documents safely without mutating DB defaults', () => {
    const legacy = normalizeEmployeePermissions({
      canViewAssignedCustomers: true,
      canMarkDelivery: false,
    });
    expect(legacy).toEqual({
      ...EMPLOYEE_DEFAULT_PERMISSIONS,
      canViewAssignedCustomers: true,
      canMarkDelivery: false,
    });

    const empty = normalizeEmployeePermissions(undefined);
    expect(empty).toEqual(EMPLOYEE_DEFAULT_PERMISSIONS);
  });
});
