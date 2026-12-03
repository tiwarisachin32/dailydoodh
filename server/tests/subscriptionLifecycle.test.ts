import { describe, expect, it } from 'vitest';
import {
  CUSTOMER_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_STATUS,
} from '../src/constants/domain.ts';
import {
  assertCustomerCapacity,
  countsTowardCustomerLimit,
} from '../src/services/entitlementService.ts';
import {
  calculateTrialSchedule,
  deriveEffectiveSubscriptionState,
} from '../src/services/subscriptionService.ts';
import {
  addCalendarMonths,
  fromIstDateParts,
  getDaysInCalendarMonth,
  getIstDateParts,
  isLeapYear,
} from '../src/utils/dateTime.ts';
import { sanitizeAuditMetadata } from '../src/utils/sanitize.ts';

describe('Calendar-month & Leap-year Trial Calculations (Asia/Kolkata)', () => {
  it('calculates exact 2-month free trial from 15 December to 15 February', () => {
    const activatedAt = fromIstDateParts({
      year: 2025,
      month: 12,
      day: 15,
      hour: 9,
      minute: 30,
      second: 0,
      millisecond: 0,
    });

    const schedule = calculateTrialSchedule(activatedAt, 2, 7, 'Asia/Kolkata');
    const trialEndParts = getIstDateParts(schedule.trialEndsAt);
    const graceEndParts = getIstDateParts(schedule.gracePeriodEndsAt);

    expect(trialEndParts.year).toBe(2026);
    expect(trialEndParts.month).toBe(2);
    expect(trialEndParts.day).toBe(15);
    expect(trialEndParts.hour).toBe(9);
    expect(trialEndParts.minute).toBe(30);

    // 7-day grace period ends 22 Feb 2026
    expect(graceEndParts.year).toBe(2026);
    expect(graceEndParts.month).toBe(2);
    expect(graceEndParts.day).toBe(22);
  });

  it('handles month-end clamping in non-leap years (31 Dec 2024 -> 28 Feb 2025)', () => {
    const dec31 = fromIstDateParts({
      year: 2024,
      month: 12,
      day: 31,
      hour: 10,
      minute: 0,
      second: 0,
      millisecond: 0,
    });

    const result = addCalendarMonths(dec31, 2, 'Asia/Kolkata');
    const parts = getIstDateParts(result);

    expect(parts.year).toBe(2025);
    expect(parts.month).toBe(2);
    expect(parts.day).toBe(28);
  });

  it('handles leap-year February correctly (31 Dec 2023 -> 29 Feb 2024)', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2025)).toBe(false);
    expect(getDaysInCalendarMonth(2024, 2)).toBe(29);
    expect(getDaysInCalendarMonth(2025, 2)).toBe(28);
    expect(getDaysInCalendarMonth(2025, 4)).toBe(30);
    expect(getDaysInCalendarMonth(2025, 1)).toBe(31);

    const dec31Leap = fromIstDateParts({
      year: 2023,
      month: 12,
      day: 31,
      hour: 14,
      minute: 15,
      second: 0,
      millisecond: 0,
    });

    const result = addCalendarMonths(dec31Leap, 2, 'Asia/Kolkata');
    const parts = getIstDateParts(result);

    expect(parts.year).toBe(2024);
    expect(parts.month).toBe(2);
    expect(parts.day).toBe(29);
  });

  it('handles Jan 31, Feb 28/29, 30-day & 31-day months, and Asia/Kolkata midnight boundaries', () => {
    // Jan 31 + 1 month -> Feb 28 (non-leap) or Feb 29 (leap)
    const jan31NonLeap = fromIstDateParts({
      year: 2025,
      month: 1,
      day: 31,
      hour: 0,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    expect(getIstDateParts(addCalendarMonths(jan31NonLeap, 1, 'Asia/Kolkata'))).toMatchObject({
      year: 2025,
      month: 2,
      day: 28,
      hour: 0,
      minute: 0,
    });

    const jan31Leap = fromIstDateParts({
      year: 2024,
      month: 1,
      day: 31,
      hour: 0,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    expect(getIstDateParts(addCalendarMonths(jan31Leap, 1, 'Asia/Kolkata'))).toMatchObject({
      year: 2024,
      month: 2,
      day: 29,
      hour: 0,
      minute: 0,
    });

    // Jan 31 + 2 months -> Mar 31 (31-day month preserved)
    expect(getIstDateParts(addCalendarMonths(jan31NonLeap, 2, 'Asia/Kolkata'))).toMatchObject({
      year: 2025,
      month: 3,
      day: 31,
    });

    // Mar 31 + 1 month -> Apr 30 (clamped to 30-day month)
    const mar31 = fromIstDateParts({
      year: 2025,
      month: 3,
      day: 31,
      hour: 23,
      minute: 59,
      second: 59,
      millisecond: 0,
    });
    expect(getIstDateParts(addCalendarMonths(mar31, 1, 'Asia/Kolkata'))).toMatchObject({
      year: 2025,
      month: 4,
      day: 30,
      hour: 23,
      minute: 59,
    });

    // Exact IST midnight (00:00:00 IST == 18:30:00 UTC previous calendar day)
    const istMidnight = fromIstDateParts({
      year: 2026,
      month: 3,
      day: 1,
      hour: 0,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    expect(istMidnight.toISOString()).toBe('2026-02-28T18:30:00.000Z');
    const twoMonthsFromMidnight = addCalendarMonths(istMidnight, 2, 'Asia/Kolkata');
    expect(getIstDateParts(twoMonthsFromMidnight)).toMatchObject({
      year: 2026,
      month: 5,
      day: 1,
      hour: 0,
      minute: 0,
      second: 0,
    });
  });
});

describe('Subscription Lifecycle, Grace Period & Expiry Derivation', () => {
  const activatedAt = new Date('2025-12-15T04:00:00.000Z');
  const schedule = calculateTrialSchedule(activatedAt, 2, 7, 'Asia/Kolkata');
  const subscription = {
    status: SUBSCRIPTION_STATUS.TRIAL,
    trialStartedAt: schedule.trialStartedAt,
    trialEndsAt: schedule.trialEndsAt,
    currentPeriodStart: null,
    currentPeriodEnd: null,
    gracePeriodEndsAt: schedule.gracePeriodEndsAt,
    nextRenewalAt: schedule.nextRenewalAt,
    customerLimitSnapshot: 100,
    employeeLimitSnapshot: 3,
    monthlyPriceSnapshotPaise: 9900,
  };

  it('keeps trial active before trialEndsAt and treats trialEndsAt timestamp as exclusive', () => {
    const oneSecondBeforeEnd = new Date(schedule.trialEndsAt.getTime() - 1000);
    const activeState = deriveEffectiveSubscriptionState(
      subscription,
      SHOP_STATUS.ACTIVE,
      oneSecondBeforeEnd,
      7
    );
    expect(activeState.effectiveStatus).toBe(SUBSCRIPTION_STATUS.TRIAL);
    expect(activeState.canMutateBusinessData).toBe(true);
    expect(activeState.isReadOnly).toBe(false);

    // At exact trialEndsAt, trial has expired -> enters 7-day grace period
    const atExactEnd = new Date(schedule.trialEndsAt.getTime());
    const graceState = deriveEffectiveSubscriptionState(
      subscription,
      SHOP_STATUS.ACTIVE,
      atExactEnd,
      7
    );
    expect(graceState.effectiveStatus).toBe(SUBSCRIPTION_STATUS.GRACE_PERIOD);
    expect(graceState.canMutateBusinessData).toBe(true);
    expect(graceState.renewalRequired).toBe(true);
    expect(graceState.graceDaysRemaining).toBe(7);
  });

  it('transitions to EXPIRED read-only access after the 7-day grace period', () => {
    const afterGrace = new Date(schedule.gracePeriodEndsAt.getTime() + 1000);
    const expiredState = deriveEffectiveSubscriptionState(
      subscription,
      SHOP_STATUS.ACTIVE,
      afterGrace,
      7
    );

    expect(expiredState.effectiveStatus).toBe(SUBSCRIPTION_STATUS.EXPIRED);
    expect(expiredState.isReadOnly).toBe(true);
    expect(expiredState.canMutateBusinessData).toBe(false);
    expect(expiredState.canAccessBillingAndRenewal).toBe(true);
  });

  it('enforces future customer entitlement counting rules (ACTIVE & PAUSED count, INACTIVE does not)', () => {
    expect(countsTowardCustomerLimit(CUSTOMER_STATUS.ACTIVE)).toBe(true);
    expect(countsTowardCustomerLimit(CUSTOMER_STATUS.PAUSED)).toBe(true);
    expect(countsTowardCustomerLimit(CUSTOMER_STATUS.INACTIVE)).toBe(false);

    expect(() => assertCustomerCapacity(99, 100, 1)).not.toThrow();
    expect(() => assertCustomerCapacity(100, 100, 1)).toThrow();
  });

  it('strips sensitive fields from audit log metadata', () => {
    const cleaned = sanitizeAuditMetadata({
      shopCode: 'DD-1001',
      password: 'should-not-appear',
      passwordHash: 'hash',
      token: 'jwt-token',
      mongodbUri: 'mongodb+srv://secret',
      nested: {
        secretKey: 'hidden',
        city: 'Pune',
      },
    });

    expect(cleaned).toEqual({
      shopCode: 'DD-1001',
      nested: { city: 'Pune' },
    });
  });
});
