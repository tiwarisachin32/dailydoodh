import {
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  MAX_QUANTITY_BASE_BY_UNIT,
  PRODUCT_PRICE_STATUS,
  SUBSCRIPTION_FREQUENCIES,
  WEEKDAYS,
  type CustomerStatus,
  type CustomerSubscriptionStatus,
  type ProductBaseUnit,
  type ProductPriceStatus,
  type SubscriptionFrequency,
  type WeekdayName,
} from '../constants/domain.ts';
import {
  diffBusinessDays,
  getWeekdayForBusinessDate,
  isValidBusinessDateString,
} from './dateTime.ts';
import { AppError } from './errors.ts';

export function validateQuantityBaseForProduct(
  quantityBase: number,
  product: {
    baseUnit: ProductBaseUnit;
    minimumQuantityBase: number;
    quantityStepBase: number;
    name?: string;
  }
): void {
  if (!Number.isSafeInteger(quantityBase) || quantityBase <= 0) {
    throw new AppError(
      400,
      'INVALID_QUANTITY_BASE',
      'Quantity must be a positive whole integer in base units.'
    );
  }

  const maxAllowed = MAX_QUANTITY_BASE_BY_UNIT[product.baseUnit] ?? 1_000_000;
  if (quantityBase > maxAllowed) {
    throw new AppError(
      400,
      'QUANTITY_EXCEEDS_MAXIMUM',
      `Quantity exceeds the maximum allowed limit (${maxAllowed} ${product.baseUnit}).`
    );
  }

  if (quantityBase < product.minimumQuantityBase) {
    throw new AppError(
      400,
      'QUANTITY_BELOW_MINIMUM',
      `Quantity must be at least ${product.minimumQuantityBase} ${product.baseUnit}.`
    );
  }

  if ((quantityBase - product.minimumQuantityBase) % product.quantityStepBase !== 0) {
    throw new AppError(
      400,
      'QUANTITY_INVALID_INCREMENT',
      `Quantity must match increments of ${product.quantityStepBase} ${product.baseUnit} starting from ${product.minimumQuantityBase} ${product.baseUnit}.`
    );
  }
}

/**
 * Deterministic integer-paise half-up rounding using BigInt arithmetic:
 * amount = round_half_up(quantityBase * pricePaise / pricingQuantityBase)
 */
export function calculateLineAmountPaise(
  quantityBase: number,
  pricePaise: number,
  pricingQuantityBase: number
): number {
  if (
    !Number.isSafeInteger(quantityBase) ||
    quantityBase < 0 ||
    !Number.isSafeInteger(pricePaise) ||
    pricePaise < 0 ||
    !Number.isSafeInteger(pricingQuantityBase) ||
    pricingQuantityBase <= 0
  ) {
    throw new AppError(
      400,
      'INVALID_PRICING_CALCULATION_INPUT',
      'Quantity, price, and pricing unit must be valid non-negative integers.'
    );
  }

  if (quantityBase === 0 || pricePaise === 0) {
    return 0;
  }

  const numerator = BigInt(quantityBase) * BigInt(pricePaise);
  const denominator = BigInt(pricingQuantityBase);
  const rounded = (numerator * 2n + denominator) / (2n * denominator);
  const numeric = Number(rounded);
  if (!Number.isSafeInteger(numeric)) {
    throw new AppError(
      400,
      'AMOUNT_OVERFLOW',
      'Calculated monetary amount exceeds safe integer limits.'
    );
  }
  return numeric;
}

export interface SchedulableRevisionShape {
  effectiveFromDate: string;
  effectiveToDateExclusive?: string | null;
  lifecycleStatus?: CustomerSubscriptionStatus;
  frequency: SubscriptionFrequency;
  selectedWeekdays?: WeekdayName[];
  intervalDays?: number | null;
  recurrenceAnchorDate: string;
}

export function isRevisionCoveringDate(
  revision: Pick<
    SchedulableRevisionShape,
    'effectiveFromDate' | 'effectiveToDateExclusive'
  >,
  dateStr: string
): boolean {
  if (dateStr < revision.effectiveFromDate) return false;
  if (
    revision.effectiveToDateExclusive &&
    dateStr >= revision.effectiveToDateExclusive
  ) {
    return false;
  }
  return true;
}

export function findRevisionCoveringDate<
  T extends Pick<
    SchedulableRevisionShape,
    'effectiveFromDate' | 'effectiveToDateExclusive'
  > & { revisionNumber?: number },
>(revisions: T[], dateStr: string): T | null {
  const matching = revisions.filter((rev) => isRevisionCoveringDate(rev, dateStr));
  if (matching.length === 0) return null;
  matching.sort((a, b) => (b.revisionNumber ?? 0) - (a.revisionNumber ?? 0));
  return matching[0];
}

export function doesRecurrenceMatchDate(
  revision: SchedulableRevisionShape,
  dateStr: string
): boolean {
  if (!isValidBusinessDateString(dateStr)) return false;
  if (!isRevisionCoveringDate(revision, dateStr)) return false;
  if (
    revision.lifecycleStatus &&
    revision.lifecycleStatus !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE
  ) {
    return false;
  }

  const weekday = getWeekdayForBusinessDate(dateStr);

  switch (revision.frequency) {
    case SUBSCRIPTION_FREQUENCIES.DAILY:
      return true;

    case SUBSCRIPTION_FREQUENCIES.ALTERNATE_DAYS: {
      const anchor = isValidBusinessDateString(String(revision.recurrenceAnchorDate ?? ''))
        ? revision.recurrenceAnchorDate
        : isValidBusinessDateString(String(revision.effectiveFromDate ?? ''))
        ? revision.effectiveFromDate
        : null;
      if (!anchor) return false;
      const delta = diffBusinessDays(dateStr, anchor);
      return delta >= 0 && delta % 2 === 0;
    }

    case SUBSCRIPTION_FREQUENCIES.EVERY_N_DAYS: {
      const interval = revision.intervalDays ?? 0;
      if (!Number.isInteger(interval) || interval < 1) return false;
      const anchor = isValidBusinessDateString(String(revision.recurrenceAnchorDate ?? ''))
        ? revision.recurrenceAnchorDate
        : isValidBusinessDateString(String(revision.effectiveFromDate ?? ''))
        ? revision.effectiveFromDate
        : null;
      if (!anchor) return false;
      const delta = diffBusinessDays(dateStr, anchor);
      return delta >= 0 && delta % interval === 0;
    }

    case SUBSCRIPTION_FREQUENCIES.WEEKDAYS:
      return weekday !== 'SATURDAY' && weekday !== 'SUNDAY';

    case SUBSCRIPTION_FREQUENCIES.WEEKENDS:
      return weekday === 'SATURDAY' || weekday === 'SUNDAY';

    case SUBSCRIPTION_FREQUENCIES.SELECTED_WEEKDAYS: {
      const list = revision.selectedWeekdays ?? [];
      return list.includes(weekday);
    }

    default:
      return false;
  }
}

export interface ProductPriceShape {
  _id?: unknown;
  pricePaise: number;
  pricingQuantityBase: number;
  effectiveFromDate: string;
  effectiveToDateExclusive?: string | null;
  status: ProductPriceStatus;
}

export function resolveEffectiveProductPrice<T extends ProductPriceShape>(
  prices: T[],
  dateStr: string
): T | null {
  const matches = prices.filter((p) => {
    if (p.status !== PRODUCT_PRICE_STATUS.ACTIVE) return false;
    if (dateStr < p.effectiveFromDate) return false;
    if (p.effectiveToDateExclusive && dateStr >= p.effectiveToDateExclusive) {
      return false;
    }
    return true;
  });
  if (matches.length === 0) return null;
  matches.sort((a, b) =>
    b.effectiveFromDate.localeCompare(a.effectiveFromDate)
  );
  return matches[0];
}

export interface CustomerStatusHistoryShape {
  newStatus: CustomerStatus;
  effectiveDate: string;
  changedAt?: Date | string;
  createdAt?: Date | string;
}

export function resolveCustomerEligibilityOnDate(
  historyEvents: CustomerStatusHistoryShape[],
  dateStr: string
): {
  status: CustomerStatus | 'UNKNOWN';
  historyInsufficient: boolean;
} {
  if (!historyEvents || historyEvents.length === 0) {
    return { status: 'UNKNOWN', historyInsufficient: true };
  }

  const validEvents = historyEvents.filter((ev) => Boolean(ev?.effectiveDate));
  if (validEvents.length === 0) {
    return { status: 'UNKNOWN', historyInsufficient: true };
  }

  const sorted = [...validEvents].sort((a, b) => {
    const dateCmp = String(a.effectiveDate ?? '').localeCompare(
      String(b.effectiveDate ?? '')
    );
    if (dateCmp !== 0) return dateCmp;
    const aTime = a.changedAt
      ? new Date(a.changedAt).getTime()
      : a.createdAt
      ? new Date(a.createdAt).getTime()
      : 0;
    const bTime = b.changedAt
      ? new Date(b.changedAt).getTime()
      : b.createdAt
      ? new Date(b.createdAt).getTime()
      : 0;
    return aTime - bTime;
  });

  const earliest = sorted[0];
  if (dateStr < earliest.effectiveDate) {
    return { status: 'UNKNOWN', historyInsufficient: true };
  }

  let effective: CustomerStatus = earliest.newStatus;
  for (const ev of sorted) {
    if (ev.effectiveDate <= dateStr) {
      effective = ev.newStatus;
    } else {
      break;
    }
  }

  return { status: effective, historyInsufficient: false };
}

export function validateFrequencyConfiguration(input: {
  frequency: SubscriptionFrequency;
  selectedWeekdays?: WeekdayName[];
  intervalDays?: number | null;
}): {
  selectedWeekdays: WeekdayName[];
  intervalDays: number | null;
} {
  if (input.frequency === SUBSCRIPTION_FREQUENCIES.SELECTED_WEEKDAYS) {
    const list = input.selectedWeekdays ?? [];
    if (list.length === 0) {
      throw new AppError(
        400,
        'WEEKDAYS_REQUIRED',
        'Select at least one weekday for SELECTED_WEEKDAYS frequency.'
      );
    }
    const seen = new Set<string>();
    for (const day of list) {
      if (!WEEKDAYS.includes(day)) {
        throw new AppError(400, 'INVALID_WEEKDAY', `Invalid weekday: ${day}`);
      }
      if (seen.has(day)) {
        throw new AppError(
          400,
          'DUPLICATE_WEEKDAY',
          `Duplicate weekday selection is not allowed: ${day}`
        );
      }
      seen.add(day);
    }
    return { selectedWeekdays: [...list], intervalDays: null };
  }

  if (input.frequency === SUBSCRIPTION_FREQUENCIES.EVERY_N_DAYS) {
    const interval = input.intervalDays ?? 0;
    if (!Number.isInteger(interval) || interval < 1 || interval > 365) {
      throw new AppError(
        400,
        'INVALID_INTERVAL_DAYS',
        'Interval days must be a whole number between 1 and 365.'
      );
    }
    return { selectedWeekdays: [], intervalDays: interval };
  }

  return { selectedWeekdays: [], intervalDays: null };
}
