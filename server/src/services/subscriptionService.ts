import {
  DEFAULT_GRACE_PERIOD_DAYS,
  DEFAULT_TIMEZONE,
  DEFAULT_TRIAL_MONTHS,
  SHOP_STATUS,
  SUBSCRIPTION_STATUS,
  type ShopStatus,
  type SubscriptionStatus,
} from '../constants/domain.ts';
import {
  addCalendarMonths,
  addDays,
  getWholeDaysRemaining,
} from '../utils/dateTime.ts';

export interface SubscriptionSchedule {
  trialStartedAt: Date;
  trialEndsAt: Date;
  gracePeriodEndsAt: Date;
  nextRenewalAt: Date;
}

export interface SubscriptionLike {
  status: SubscriptionStatus;
  trialStartedAt: Date | null;
  trialEndsAt: Date | null;
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  gracePeriodEndsAt: Date | null;
  nextRenewalAt: Date | null;
  customerLimitSnapshot: number;
  employeeLimitSnapshot: number;
  monthlyPriceSnapshotPaise: number;
}

export interface DerivedSubscriptionState {
  effectiveStatus: SubscriptionStatus;
  storedStatus: SubscriptionStatus;
  isReadOnly: boolean;
  canMutateBusinessData: boolean;
  canAccessBillingAndRenewal: boolean;
  renewalRequired: boolean;
  daysRemaining: number;
  trialDaysRemaining: number;
  graceDaysRemaining: number;
  activeEndDate: Date | null;
  gracePeriodEndsAt: Date | null;
  reason: string;
}

export function calculateTrialSchedule(
  activatedAt: Date,
  trialDurationMonths = DEFAULT_TRIAL_MONTHS,
  gracePeriodDays = DEFAULT_GRACE_PERIOD_DAYS,
  timeZone = DEFAULT_TIMEZONE
): SubscriptionSchedule {
  const trialStartedAt = new Date(activatedAt.getTime());
  const trialEndsAt = addCalendarMonths(
    trialStartedAt,
    trialDurationMonths,
    timeZone
  );
  const gracePeriodEndsAt = addDays(trialEndsAt, gracePeriodDays);

  return {
    trialStartedAt,
    trialEndsAt,
    gracePeriodEndsAt,
    nextRenewalAt: trialEndsAt,
  };
}

export function deriveEffectiveSubscriptionState(
  subscription: SubscriptionLike | null,
  shopStatus: ShopStatus,
  now: Date = new Date(),
  gracePeriodDays = DEFAULT_GRACE_PERIOD_DAYS
): DerivedSubscriptionState {
  if (!subscription) {
    return {
      effectiveStatus: SUBSCRIPTION_STATUS.EXPIRED,
      storedStatus: SUBSCRIPTION_STATUS.EXPIRED,
      isReadOnly: true,
      canMutateBusinessData: false,
      canAccessBillingAndRenewal: true,
      renewalRequired: true,
      daysRemaining: 0,
      trialDaysRemaining: 0,
      graceDaysRemaining: 0,
      activeEndDate: null,
      gracePeriodEndsAt: null,
      reason: 'No active subscription record found for this shop.',
    };
  }

  if (
    shopStatus === SHOP_STATUS.SUSPENDED ||
    subscription.status === SUBSCRIPTION_STATUS.SUSPENDED
  ) {
    return {
      effectiveStatus: SUBSCRIPTION_STATUS.SUSPENDED,
      storedStatus: subscription.status,
      isReadOnly: true,
      canMutateBusinessData: false,
      canAccessBillingAndRenewal: true,
      renewalRequired: false,
      daysRemaining: 0,
      trialDaysRemaining: 0,
      graceDaysRemaining: 0,
      activeEndDate:
        subscription.currentPeriodEnd ?? subscription.trialEndsAt ?? null,
      gracePeriodEndsAt: subscription.gracePeriodEndsAt,
      reason: 'This shop subscription is currently suspended by platform administration.',
    };
  }

  if (shopStatus === SHOP_STATUS.INACTIVE) {
    return {
      effectiveStatus: subscription.status,
      storedStatus: subscription.status,
      isReadOnly: true,
      canMutateBusinessData: false,
      canAccessBillingAndRenewal: false,
      renewalRequired: false,
      daysRemaining: 0,
      trialDaysRemaining: 0,
      graceDaysRemaining: 0,
      activeEndDate:
        subscription.currentPeriodEnd ?? subscription.trialEndsAt ?? null,
      gracePeriodEndsAt: subscription.gracePeriodEndsAt,
      reason: 'This shop is currently deactivated.',
    };
  }

  if (subscription.status === SUBSCRIPTION_STATUS.ACTIVE) {
    const periodEnd = subscription.currentPeriodEnd;
    if (periodEnd && now.getTime() < periodEnd.getTime()) {
      const remaining = getWholeDaysRemaining(periodEnd, now);
      return {
        effectiveStatus: SUBSCRIPTION_STATUS.ACTIVE,
        storedStatus: subscription.status,
        isReadOnly: false,
        canMutateBusinessData: true,
        canAccessBillingAndRenewal: true,
        renewalRequired: remaining <= 7,
        daysRemaining: remaining,
        trialDaysRemaining: 0,
        graceDaysRemaining: 0,
        activeEndDate: periodEnd,
        gracePeriodEndsAt:
          subscription.gracePeriodEndsAt ?? addDays(periodEnd, gracePeriodDays),
        reason: 'Paid subscription is active.',
      };
    }

    const graceEnd =
      subscription.gracePeriodEndsAt ??
      (periodEnd ? addDays(periodEnd, gracePeriodDays) : null);

    if (graceEnd && now.getTime() < graceEnd.getTime()) {
      const graceRemaining = getWholeDaysRemaining(graceEnd, now);
      return {
        effectiveStatus: SUBSCRIPTION_STATUS.GRACE_PERIOD,
        storedStatus: subscription.status,
        isReadOnly: false,
        canMutateBusinessData: true,
        canAccessBillingAndRenewal: true,
        renewalRequired: true,
        daysRemaining: graceRemaining,
        trialDaysRemaining: 0,
        graceDaysRemaining: graceRemaining,
        activeEndDate: periodEnd,
        gracePeriodEndsAt: graceEnd,
        reason: 'Subscription period ended. Shop is within the renewal grace period.',
      };
    }

    return {
      effectiveStatus: SUBSCRIPTION_STATUS.EXPIRED,
      storedStatus: subscription.status,
      isReadOnly: true,
      canMutateBusinessData: false,
      canAccessBillingAndRenewal: true,
      renewalRequired: true,
      daysRemaining: 0,
      trialDaysRemaining: 0,
      graceDaysRemaining: 0,
      activeEndDate: periodEnd,
      gracePeriodEndsAt: graceEnd,
      reason: 'Subscription and grace period have expired. Historical data is read-only.',
    };
  }

  if (subscription.status === SUBSCRIPTION_STATUS.TRIAL) {
    const trialEnd = subscription.trialEndsAt;
    // Exclusive of the trial end timestamp
    if (trialEnd && now.getTime() < trialEnd.getTime()) {
      const trialRemaining = getWholeDaysRemaining(trialEnd, now);
      return {
        effectiveStatus: SUBSCRIPTION_STATUS.TRIAL,
        storedStatus: subscription.status,
        isReadOnly: false,
        canMutateBusinessData: true,
        canAccessBillingAndRenewal: true,
        renewalRequired: trialRemaining <= 7,
        daysRemaining: trialRemaining,
        trialDaysRemaining: trialRemaining,
        graceDaysRemaining: 0,
        activeEndDate: trialEnd,
        gracePeriodEndsAt:
          subscription.gracePeriodEndsAt ?? addDays(trialEnd, gracePeriodDays),
        reason: 'Free trial is active.',
      };
    }

    const graceEnd =
      subscription.gracePeriodEndsAt ??
      (trialEnd ? addDays(trialEnd, gracePeriodDays) : null);

    if (graceEnd && now.getTime() < graceEnd.getTime()) {
      const graceRemaining = getWholeDaysRemaining(graceEnd, now);
      return {
        effectiveStatus: SUBSCRIPTION_STATUS.GRACE_PERIOD,
        storedStatus: subscription.status,
        isReadOnly: false,
        canMutateBusinessData: true,
        canAccessBillingAndRenewal: true,
        renewalRequired: true,
        daysRemaining: graceRemaining,
        trialDaysRemaining: 0,
        graceDaysRemaining: graceRemaining,
        activeEndDate: trialEnd,
        gracePeriodEndsAt: graceEnd,
        reason: 'Free trial ended. Shop is within the 7-day grace period.',
      };
    }

    return {
      effectiveStatus: SUBSCRIPTION_STATUS.EXPIRED,
      storedStatus: subscription.status,
      isReadOnly: true,
      canMutateBusinessData: false,
      canAccessBillingAndRenewal: true,
      renewalRequired: true,
      daysRemaining: 0,
      trialDaysRemaining: 0,
      graceDaysRemaining: 0,
      activeEndDate: trialEnd,
      gracePeriodEndsAt: graceEnd,
      reason: 'Free trial and grace period have expired. Historical data is read-only.',
    };
  }

  if (subscription.status === SUBSCRIPTION_STATUS.GRACE_PERIOD) {
    const graceEnd = subscription.gracePeriodEndsAt;
    if (graceEnd && now.getTime() < graceEnd.getTime()) {
      const graceRemaining = getWholeDaysRemaining(graceEnd, now);
      return {
        effectiveStatus: SUBSCRIPTION_STATUS.GRACE_PERIOD,
        storedStatus: subscription.status,
        isReadOnly: false,
        canMutateBusinessData: true,
        canAccessBillingAndRenewal: true,
        renewalRequired: true,
        daysRemaining: graceRemaining,
        trialDaysRemaining: 0,
        graceDaysRemaining: graceRemaining,
        activeEndDate:
          subscription.currentPeriodEnd ?? subscription.trialEndsAt ?? null,
        gracePeriodEndsAt: graceEnd,
        reason: 'Shop is within the renewal grace period.',
      };
    }
  }

  return {
    effectiveStatus: SUBSCRIPTION_STATUS.EXPIRED,
    storedStatus: subscription.status,
    isReadOnly: true,
    canMutateBusinessData: false,
    canAccessBillingAndRenewal: true,
    renewalRequired: true,
    daysRemaining: 0,
    trialDaysRemaining: 0,
    graceDaysRemaining: 0,
    activeEndDate:
      subscription.currentPeriodEnd ?? subscription.trialEndsAt ?? null,
    gracePeriodEndsAt: subscription.gracePeriodEndsAt,
    reason: 'Subscription has expired. Historical data is read-only until renewed.',
  };
}
