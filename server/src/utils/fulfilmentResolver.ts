import {
  CUSTOMER_DELIVERY_EXCEPTION_TYPES,
  EXCEPTION_APPLICABLE_SHIFTS,
  EXCEPTION_SCOPE_TYPES,
  FULFILMENT_MODES,
  OPERATIONAL_EXCEPTION_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_FULFILMENT_MODES,
  WEEKDAYS,
  type FulfilmentMode,
  type SubscriptionDeliveryShift,
  type SubscriptionFulfilmentMode,
  type WeekdayName,
} from '../constants/domain.ts';
import { getWeekdayForBusinessDate } from './dateTime.ts';
import { AppError } from './errors.ts';

export type HybridShiftFulfilmentMap = Partial<
  Record<SubscriptionDeliveryShift, FulfilmentMode>
>;

/**
 * Compact, additive hybrid fulfilment schedule stored only when
 * `fulfilmentMode === 'HYBRID'`. Omitted on HOME_DELIVERY and STORE_PICKUP
 * subscriptions to keep existing BSON documents unchanged.
 */
export interface HybridFulfilmentSchedule {
  defaultMode: FulfilmentMode;
  shiftDefaults?: HybridShiftFulfilmentMap;
  weekdayModes?: Partial<Record<WeekdayName, FulfilmentMode>>;
  weekdayShiftModes?: Partial<Record<WeekdayName, HybridShiftFulfilmentMap>>;
}

export type FulfilmentResolutionSource =
  | 'TEMPORARY_OVERRIDE'
  | 'HYBRID_WEEKDAY_SHIFT'
  | 'HYBRID_WEEKDAY'
  | 'HYBRID_SHIFT_DEFAULT'
  | 'HYBRID_DEFAULT'
  | 'SUBSCRIPTION_REVISION'
  | 'SUBSCRIPTION'
  | 'LEGACY_DEFAULT';

export interface FulfilmentOverrideLike {
  _id: { toString(): string } | string;
  customerId: { toString(): string } | string;
  customerSubscriptionId?: { toString(): string } | string | null;
  productId?: { toString(): string } | string | null;
  exceptionType: string;
  scopeType: string;
  startDate: string;
  endDateInclusive: string;
  applicableShift: string;
  overrideFulfilmentMode?: string | null;
  status: string;
  reason?: string | null;
}

export interface FulfilmentOverrideResolution {
  mode: FulfilmentMode;
  exceptionId: string;
  reason: string | null;
}

export interface ConcreteFulfilmentResolution {
  /** Always concrete HOME_DELIVERY or STORE_PICKUP. Never HYBRID. */
  mode: FulfilmentMode;
  source: FulfilmentResolutionSource;
  overrideExceptionId: string | null;
  overrideReason: string | null;
}

const CONCRETE_MODE_SET = new Set<string>(Object.values(FULFILMENT_MODES));
const WEEKDAY_SET = new Set<string>(WEEKDAYS);
const SHIFT_SET = new Set<string>(Object.values(SUBSCRIPTION_DELIVERY_SHIFTS));

export function isConcreteFulfilmentMode(raw: unknown): raw is FulfilmentMode {
  return typeof raw === 'string' && CONCRETE_MODE_SET.has(raw);
}

export function isSubscriptionFulfilmentMode(
  raw: unknown
): raw is SubscriptionFulfilmentMode {
  return (
    raw === SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY ||
    raw === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP ||
    raw === SUBSCRIPTION_FULFILMENT_MODES.HYBRID
  );
}

export function normalizeSubscriptionFulfilmentMode(
  raw: unknown
): SubscriptionFulfilmentMode {
  if (raw === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP) {
    return SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP;
  }
  if (raw === SUBSCRIPTION_FULFILMENT_MODES.HYBRID) {
    return SUBSCRIPTION_FULFILMENT_MODES.HYBRID;
  }
  return SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY;
}

/**
 * Returns true when activating a subscription with this fulfilment mode
 * requires store pickup capability (both pure STORE_PICKUP and HYBRID).
 */
export function isStorePickupRequiringMode(raw: unknown): boolean {
  return (
    raw === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP ||
    raw === SUBSCRIPTION_FULFILMENT_MODES.HYBRID
  );
}

function sanitizeShiftMap(
  raw: unknown,
  fieldPath: string
): HybridShiftFulfilmentMap | undefined {
  if (raw === undefined || raw === null) {
    return undefined;
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new AppError(
      400,
      'INVALID_HYBRID_SCHEDULE',
      `${fieldPath} must be an object mapping MORNING/EVENING to HOME_DELIVERY or STORE_PICKUP.`
    );
  }
  const out: HybridShiftFulfilmentMap = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (value === undefined || value === null) continue;
    if (!SHIFT_SET.has(key)) {
      throw new AppError(
        400,
        'INVALID_HYBRID_SCHEDULE',
        `Invalid shift key "${key}" in ${fieldPath}.`
      );
    }
    if (!isConcreteFulfilmentMode(value)) {
      throw new AppError(
        400,
        'INVALID_HYBRID_SCHEDULE',
        `Invalid fulfilment mode "${String(value)}" in ${fieldPath}.${key}. Must be HOME_DELIVERY or STORE_PICKUP.`
      );
    }
    out[key as SubscriptionDeliveryShift] = value;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Validates and strips empty sub-objects from a hybrid fulfilment schedule.
 * For non-HYBRID modes, returns `undefined` so the field is omitted in MongoDB.
 */
export function validateHybridFulfilmentSchedule(
  mode: SubscriptionFulfilmentMode,
  rawSchedule: unknown
): HybridFulfilmentSchedule | undefined {
  if (mode !== SUBSCRIPTION_FULFILMENT_MODES.HYBRID) {
    return undefined;
  }

  if (
    !rawSchedule ||
    typeof rawSchedule !== 'object' ||
    Array.isArray(rawSchedule)
  ) {
    throw new AppError(
      400,
      'INVALID_HYBRID_SCHEDULE',
      'A hybrid fulfilment schedule is required when fulfilment mode is HYBRID.'
    );
  }

  const input = rawSchedule as Record<string, unknown>;
  const defaultMode: FulfilmentMode = isConcreteFulfilmentMode(input.defaultMode)
    ? input.defaultMode
    : input.defaultMode === undefined
      ? FULFILMENT_MODES.HOME_DELIVERY
      : (() => {
          throw new AppError(
            400,
            'INVALID_HYBRID_SCHEDULE',
            'Hybrid schedule defaultMode must be HOME_DELIVERY or STORE_PICKUP.'
          );
        })();

  const shiftDefaults = sanitizeShiftMap(input.shiftDefaults, 'shiftDefaults');

  let weekdayModes: Partial<Record<WeekdayName, FulfilmentMode>> | undefined;
  if (input.weekdayModes !== undefined && input.weekdayModes !== null) {
    if (typeof input.weekdayModes !== 'object' || Array.isArray(input.weekdayModes)) {
      throw new AppError(
        400,
        'INVALID_HYBRID_SCHEDULE',
        'weekdayModes must be an object mapping weekdays to HOME_DELIVERY or STORE_PICKUP.'
      );
    }
    const cleaned: Partial<Record<WeekdayName, FulfilmentMode>> = {};
    for (const [day, value] of Object.entries(
      input.weekdayModes as Record<string, unknown>
    )) {
      if (value === undefined || value === null) continue;
      if (!WEEKDAY_SET.has(day)) {
        throw new AppError(
          400,
          'INVALID_HYBRID_SCHEDULE',
          `Invalid weekday "${day}" in weekdayModes.`
        );
      }
      if (!isConcreteFulfilmentMode(value)) {
        throw new AppError(
          400,
          'INVALID_HYBRID_SCHEDULE',
          `Invalid fulfilment mode "${String(value)}" for ${day}. Must be HOME_DELIVERY or STORE_PICKUP.`
        );
      }
      cleaned[day as WeekdayName] = value;
    }
    if (Object.keys(cleaned).length > 0) {
      weekdayModes = cleaned;
    }
  }

  let weekdayShiftModes:
    | Partial<Record<WeekdayName, HybridShiftFulfilmentMap>>
    | undefined;
  if (
    input.weekdayShiftModes !== undefined &&
    input.weekdayShiftModes !== null
  ) {
    if (
      typeof input.weekdayShiftModes !== 'object' ||
      Array.isArray(input.weekdayShiftModes)
    ) {
      throw new AppError(
        400,
        'INVALID_HYBRID_SCHEDULE',
        'weekdayShiftModes must be an object keyed by weekday.'
      );
    }
    const cleaned: Partial<Record<WeekdayName, HybridShiftFulfilmentMap>> = {};
    for (const [day, value] of Object.entries(
      input.weekdayShiftModes as Record<string, unknown>
    )) {
      if (value === undefined || value === null) continue;
      if (!WEEKDAY_SET.has(day)) {
        throw new AppError(
          400,
          'INVALID_HYBRID_SCHEDULE',
          `Invalid weekday "${day}" in weekdayShiftModes.`
        );
      }
      const shiftMap = sanitizeShiftMap(value, `weekdayShiftModes.${day}`);
      if (shiftMap) {
        cleaned[day as WeekdayName] = shiftMap;
      }
    }
    if (Object.keys(cleaned).length > 0) {
      weekdayShiftModes = cleaned;
    }
  }

  // Ensure the hybrid configuration can actually resolve to both concrete modes
  // across at least one weekday/shift slot so degenerate all-home or all-pickup
  // rules use HOME_DELIVERY or STORE_PICKUP explicitly instead.
  const observedModes = new Set<FulfilmentMode>();
  for (const day of WEEKDAYS) {
    for (const shift of Object.values(SUBSCRIPTION_DELIVERY_SHIFTS)) {
      const resolved = resolveFromHybridSchedule(
        { defaultMode, shiftDefaults, weekdayModes, weekdayShiftModes },
        day,
        shift
      );
      observedModes.add(resolved.mode);
    }
  }
  if (observedModes.size < 2) {
    throw new AppError(
      400,
      'INVALID_HYBRID_SCHEDULE',
      'Hybrid fulfilment schedule must map at least one day or shift to Home Delivery and at least one to Store Pickup.'
    );
  }

  const normalized: HybridFulfilmentSchedule = { defaultMode };
  if (shiftDefaults) normalized.shiftDefaults = shiftDefaults;
  if (weekdayModes) normalized.weekdayModes = weekdayModes;
  if (weekdayShiftModes) normalized.weekdayShiftModes = weekdayShiftModes;
  return normalized;
}

function resolveFromHybridSchedule(
  schedule: HybridFulfilmentSchedule | null | undefined,
  weekday: WeekdayName,
  shift: SubscriptionDeliveryShift
): { mode: FulfilmentMode; source: FulfilmentResolutionSource } {
  const weekdayShiftMode = schedule?.weekdayShiftModes?.[weekday]?.[shift];
  if (isConcreteFulfilmentMode(weekdayShiftMode)) {
    return { mode: weekdayShiftMode, source: 'HYBRID_WEEKDAY_SHIFT' };
  }

  const weekdayMode = schedule?.weekdayModes?.[weekday];
  if (isConcreteFulfilmentMode(weekdayMode)) {
    return { mode: weekdayMode, source: 'HYBRID_WEEKDAY' };
  }

  const shiftDefault = schedule?.shiftDefaults?.[shift];
  if (isConcreteFulfilmentMode(shiftDefault)) {
    return { mode: shiftDefault, source: 'HYBRID_SHIFT_DEFAULT' };
  }

  if (isConcreteFulfilmentMode(schedule?.defaultMode)) {
    return { mode: schedule.defaultMode, source: 'HYBRID_DEFAULT' };
  }

  return {
    mode: FULFILMENT_MODES.HOME_DELIVERY,
    source: 'LEGACY_DEFAULT',
  };
}

function scopeSpecificityRank(scopeType: string): number {
  if (scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION) return 1;
  if (scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT) return 2;
  if (scopeType === EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS) return 3;
  return 99;
}

function exceptionMatchesShift(
  applicableShift: string,
  targetShift: SubscriptionDeliveryShift
): boolean {
  return (
    applicableShift === EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS ||
    applicableShift === targetShift
  );
}

function exceptionMatchesScope(
  exc: FulfilmentOverrideLike,
  subscriptionId: string,
  productId: string
): boolean {
  if (exc.scopeType === EXCEPTION_SCOPE_TYPES.ALL_CUSTOMER_SUBSCRIPTIONS) {
    return true;
  }
  if (exc.scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_SUBSCRIPTION) {
    return exc.customerSubscriptionId?.toString() === subscriptionId;
  }
  if (exc.scopeType === EXCEPTION_SCOPE_TYPES.SPECIFIC_PRODUCT) {
    return exc.productId?.toString() === productId;
  }
  return false;
}

/**
 * Resolves the highest-precedence active `FULFILMENT_OVERRIDE` exception for
 * a concrete occurrence date & shift.
 *
 * Precedence:
 * 1. Scope specificity: SPECIFIC_SUBSCRIPTION > SPECIFIC_PRODUCT > ALL_CUSTOMER_SUBSCRIPTIONS
 * 2. Latest `startDate`
 * 3. Newest `_id` (lexicographic tie-breaker)
 */
export function resolveFulfilmentOverrideForOccurrence(params: {
  dateStr: string;
  shift: SubscriptionDeliveryShift;
  customerId: string;
  subscriptionId: string;
  productId: string;
  customerExceptions: readonly FulfilmentOverrideLike[];
}): FulfilmentOverrideResolution | null {
  const {
    dateStr,
    shift,
    customerId,
    subscriptionId,
    productId,
    customerExceptions,
  } = params;

  const matching = customerExceptions.filter((exc) => {
    if (exc.status !== OPERATIONAL_EXCEPTION_STATUS.SCHEDULED) return false;
    if (exc.exceptionType !== CUSTOMER_DELIVERY_EXCEPTION_TYPES.FULFILMENT_OVERRIDE) {
      return false;
    }
    if (!isConcreteFulfilmentMode(exc.overrideFulfilmentMode)) return false;
    if (exc.customerId.toString() !== customerId) return false;
    if (dateStr < exc.startDate || dateStr > exc.endDateInclusive) return false;
    if (!exceptionMatchesShift(exc.applicableShift, shift)) return false;
    return exceptionMatchesScope(exc, subscriptionId, productId);
  });

  if (matching.length === 0) {
    return null;
  }

  matching.sort((a, b) => {
    const rankDiff =
      scopeSpecificityRank(a.scopeType) - scopeSpecificityRank(b.scopeType);
    if (rankDiff !== 0) return rankDiff;
    if (a.startDate !== b.startDate) {
      return b.startDate.localeCompare(a.startDate);
    }
    return b._id.toString().localeCompare(a._id.toString());
  });

  const winner = matching[0]!;
  return {
    mode: winner.overrideFulfilmentMode as FulfilmentMode,
    exceptionId: winner._id.toString(),
    reason: winner.reason ?? null,
  };
}

/**
 * Single canonical resolver shared by home delivery generation, daily store
 * pickup generation, and upcoming schedule preview.
 *
 * Always evaluates to exactly one concrete fulfilment mode:
 * `HOME_DELIVERY` or `STORE_PICKUP`. Never returns `HYBRID`.
 *
 * Note: Suppression rules (SHOP_HOLIDAY -> VACATION -> SKIP_DELIVERY) MUST be
 * evaluated beforehand so suppressed occurrences are never emitted regardless
 * of fulfilment mode or temporary fulfilment override.
 */
export function resolveConcreteFulfilmentForOccurrence(params: {
  dateStr: string;
  shift: SubscriptionDeliveryShift;
  customerId: string;
  subscriptionId: string;
  productId: string;
  subscription?: {
    fulfilmentMode?: string | null;
    hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
  } | null;
  revision?: {
    fulfilmentMode?: string | null;
    hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
  } | null;
  customerExceptions?: readonly FulfilmentOverrideLike[];
}): ConcreteFulfilmentResolution {
  const {
    dateStr,
    shift,
    customerId,
    subscriptionId,
    productId,
    subscription,
    revision,
    customerExceptions,
  } = params;

  // 1. Temporary fulfilment override (highest non-suppression precedence)
  if (customerExceptions && customerExceptions.length > 0) {
    const override = resolveFulfilmentOverrideForOccurrence({
      dateStr,
      shift,
      customerId,
      subscriptionId,
      productId,
      customerExceptions,
    });
    if (override) {
      return {
        mode: override.mode,
        source: 'TEMPORARY_OVERRIDE',
        overrideExceptionId: override.exceptionId,
        overrideReason: override.reason,
      };
    }
  }

  const weekday = getWeekdayForBusinessDate(dateStr);

  // 2. Effective-dated subscription revision
  const revMode = revision?.fulfilmentMode;
  if (revMode === SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY) {
    return {
      mode: FULFILMENT_MODES.HOME_DELIVERY,
      source: 'SUBSCRIPTION_REVISION',
      overrideExceptionId: null,
      overrideReason: null,
    };
  }
  if (revMode === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP) {
    return {
      mode: FULFILMENT_MODES.STORE_PICKUP,
      source: 'SUBSCRIPTION_REVISION',
      overrideExceptionId: null,
      overrideReason: null,
    };
  }
  if (revMode === SUBSCRIPTION_FULFILMENT_MODES.HYBRID) {
    const hybridResult = resolveFromHybridSchedule(
      revision?.hybridFulfilmentSchedule ?? subscription?.hybridFulfilmentSchedule,
      weekday,
      shift
    );
    return {
      mode: hybridResult.mode,
      source: hybridResult.source,
      overrideExceptionId: null,
      overrideReason: null,
    };
  }

  // 3. Parent subscription fallback
  const subMode = subscription?.fulfilmentMode;
  if (subMode === SUBSCRIPTION_FULFILMENT_MODES.HOME_DELIVERY) {
    return {
      mode: FULFILMENT_MODES.HOME_DELIVERY,
      source: 'SUBSCRIPTION',
      overrideExceptionId: null,
      overrideReason: null,
    };
  }
  if (subMode === SUBSCRIPTION_FULFILMENT_MODES.STORE_PICKUP) {
    return {
      mode: FULFILMENT_MODES.STORE_PICKUP,
      source: 'SUBSCRIPTION',
      overrideExceptionId: null,
      overrideReason: null,
    };
  }
  if (subMode === SUBSCRIPTION_FULFILMENT_MODES.HYBRID) {
    const hybridResult = resolveFromHybridSchedule(
      subscription?.hybridFulfilmentSchedule,
      weekday,
      shift
    );
    return {
      mode: hybridResult.mode,
      source: hybridResult.source,
      overrideExceptionId: null,
      overrideReason: null,
    };
  }

  // 4. Legacy default
  return {
    mode: FULFILMENT_MODES.HOME_DELIVERY,
    source: 'LEGACY_DEFAULT',
    overrideExceptionId: null,
    overrideReason: null,
  };
}
