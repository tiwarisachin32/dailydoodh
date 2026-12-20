import {
  CUSTOMER_MILK_REQUEST_TYPES,
  CUSTOMER_REQUEST_APPROVAL_MODES,
  CUSTOMER_REQUEST_POLICY_RULE_KEYS,
  EXCEPTION_APPLICABLE_SHIFTS,
  MAX_EXCEPTION_RANGE_DAYS,
  SHOP_STATUS,
  type CustomerMilkRequestType,
  type CustomerRequestApprovalMode,
  type CustomerRequestPolicyRuleKey,
  type ExceptionApplicableShift,
} from '../constants/domain.ts';
import {
  ShopModel,
  type IShop,
  type IShopCustomerRequestPolicy,
  type IShopShiftCutoffRule,
} from '../models/Shop.ts';
import {
  addDaysToBusinessDate,
  diffBusinessDays,
  fromIstDateParts,
  isValidBusinessDateString,
  parseBusinessDate,
} from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { recordAuditLog } from './auditService.ts';
import { assertCustomerPortalFeatureEnabled } from './customerPortalAuthService.ts';

export interface ResolvedCustomerRequestPolicy {
  policyEnabled: boolean;
  approvalModes: Record<CustomerRequestPolicyRuleKey, CustomerRequestApprovalMode>;
  morningCutoff: IShopShiftCutoffRule;
  eveningCutoff: IShopShiftCutoffRule;
  applyToPickupSchedules: boolean;
  allowOwnerLateApproval: boolean;
  activatedAt: string | null;
  updatedAt: string | null;
}

export interface CutoffEvaluationResult {
  timezone: 'Asia/Kolkata';
  evaluatedAt: Date;
  earliestDeadlineAt: Date;
  isAfterCutoff: boolean;
  lateDates: string[];
  checkedDatesCount: number;
  morningDeadlineForStartDate: Date | null;
  eveningDeadlineForStartDate: Date | null;
  appliesToPickup: boolean;
}

export const RECOMMENDED_APPROVAL_MODES: Record<
  CustomerRequestPolicyRuleKey,
  CustomerRequestApprovalMode
> = {
  SKIP_DELIVERY: CUSTOMER_REQUEST_APPROVAL_MODES.AUTO_BEFORE_CUTOFF,
  TEMP_QTY_DECREASE: CUSTOMER_REQUEST_APPROVAL_MODES.AUTO_BEFORE_CUTOFF,
  TEMP_QTY_INCREASE: CUSTOMER_REQUEST_APPROVAL_MODES.MANUAL,
  EXTRA_MILK: CUSTOMER_REQUEST_APPROVAL_MODES.MANUAL,
  VACATION: CUSTOMER_REQUEST_APPROVAL_MODES.AUTO_BEFORE_CUTOFF,
  VACATION_RESUME: CUSTOMER_REQUEST_APPROVAL_MODES.MANUAL,
  SUBSCRIPTION_CHANGE: CUSTOMER_REQUEST_APPROVAL_MODES.MANUAL,
  FULFILMENT_CHANGE: CUSTOMER_REQUEST_APPROVAL_MODES.MANUAL,
};

export const DEFAULT_MORNING_CUTOFF: IShopShiftCutoffRule = {
  daysBefore: 1,
  timeHhMm: '20:00',
};

export const DEFAULT_EVENING_CUTOFF: IShopShiftCutoffRule = {
  daysBefore: 0,
  timeHhMm: '12:00',
};

function parseHhMm(value: string, fallback: string): { hour: number; minute: number } {
  const target = /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : fallback;
  const [hStr, mStr] = target.split(':');
  return { hour: Number(hStr), minute: Number(mStr) };
}

/**
 * Resolves the effective approval policy for a shop without mutating the database.
 * Existing shops without an explicitly activated policy always keep `policyEnabled: false`
 * so no shop gains unexpected automatic request processing.
 */
export function resolveEffectiveCustomerRequestPolicy(
  raw?: Partial<IShopCustomerRequestPolicy> | null
): ResolvedCustomerRequestPolicy {
  const policyEnabled = raw?.policyEnabled === true;
  const rawModes: Partial<
    Record<CustomerRequestPolicyRuleKey, CustomerRequestApprovalMode>
  > = raw?.approvalModes ?? {};

  const approvalModes: Record<
    CustomerRequestPolicyRuleKey,
    CustomerRequestApprovalMode
  > = {
    SKIP_DELIVERY:
      rawModes.SKIP_DELIVERY ?? RECOMMENDED_APPROVAL_MODES.SKIP_DELIVERY,
    TEMP_QTY_DECREASE:
      rawModes.TEMP_QTY_DECREASE ?? RECOMMENDED_APPROVAL_MODES.TEMP_QTY_DECREASE,
    TEMP_QTY_INCREASE:
      rawModes.TEMP_QTY_INCREASE ?? RECOMMENDED_APPROVAL_MODES.TEMP_QTY_INCREASE,
    EXTRA_MILK: rawModes.EXTRA_MILK ?? RECOMMENDED_APPROVAL_MODES.EXTRA_MILK,
    VACATION: rawModes.VACATION ?? RECOMMENDED_APPROVAL_MODES.VACATION,
    VACATION_RESUME:
      rawModes.VACATION_RESUME ?? RECOMMENDED_APPROVAL_MODES.VACATION_RESUME,
    SUBSCRIPTION_CHANGE:
      rawModes.SUBSCRIPTION_CHANGE ??
      RECOMMENDED_APPROVAL_MODES.SUBSCRIPTION_CHANGE,
    FULFILMENT_CHANGE:
      rawModes.FULFILMENT_CHANGE ?? RECOMMENDED_APPROVAL_MODES.FULFILMENT_CHANGE,
  };

  const morningCutoff: IShopShiftCutoffRule = {
    daysBefore:
      typeof raw?.morningCutoff?.daysBefore === 'number' &&
      raw.morningCutoff.daysBefore >= 0 &&
      raw.morningCutoff.daysBefore <= 7
        ? Math.floor(raw.morningCutoff.daysBefore)
        : DEFAULT_MORNING_CUTOFF.daysBefore,
    timeHhMm:
      raw?.morningCutoff?.timeHhMm &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.morningCutoff.timeHhMm)
        ? raw.morningCutoff.timeHhMm
        : DEFAULT_MORNING_CUTOFF.timeHhMm,
  };

  const eveningCutoff: IShopShiftCutoffRule = {
    daysBefore:
      typeof raw?.eveningCutoff?.daysBefore === 'number' &&
      raw.eveningCutoff.daysBefore >= 0 &&
      raw.eveningCutoff.daysBefore <= 7
        ? Math.floor(raw.eveningCutoff.daysBefore)
        : DEFAULT_EVENING_CUTOFF.daysBefore,
    timeHhMm:
      raw?.eveningCutoff?.timeHhMm &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.eveningCutoff.timeHhMm)
        ? raw.eveningCutoff.timeHhMm
        : DEFAULT_EVENING_CUTOFF.timeHhMm,
  };

  return {
    policyEnabled,
    approvalModes,
    morningCutoff,
    eveningCutoff,
    applyToPickupSchedules: raw?.applyToPickupSchedules !== false,
    allowOwnerLateApproval: raw?.allowOwnerLateApproval !== false,
    activatedAt: raw?.activatedAt ? new Date(raw.activatedAt).toISOString() : null,
    updatedAt: raw?.updatedAt ? new Date(raw.updatedAt).toISOString() : null,
  };
}

/**
 * Computes the exact UTC instant corresponding to a shift cutoff rule in Asia/Kolkata.
 */
export function computeShiftCutoffInstantIst(
  businessDate: string,
  rule: IShopShiftCutoffRule,
  fallbackTime: string
): Date {
  const cutoffDateStr = addDaysToBusinessDate(businessDate, -rule.daysBefore);
  const { year, month, day } = parseBusinessDate(cutoffDateStr);
  const { hour, minute } = parseHhMm(rule.timeHhMm, fallbackTime);
  return fromIstDateParts({
    year,
    month,
    day,
    hour,
    minute,
    second: 0,
    millisecond: 0,
  });
}

/**
 * Evaluates shift-specific Asia/Kolkata cutoffs for every affected occurrence date in [startDate, endDateInclusive].
 * For ALL_SHIFTS, both MORNING and EVENING cutoffs are checked and the earliest deadline governs.
 */
export function evaluateCutoffForOccurrenceRange(params: {
  startDate: string;
  endDateInclusive?: string | null;
  applicableShift: ExceptionApplicableShift;
  policy: ResolvedCustomerRequestPolicy;
  now?: Date;
}): CutoffEvaluationResult {
  const now = params.now ?? new Date();
  const startDate = params.startDate;
  const endDateInclusive = params.endDateInclusive || startDate;

  if (!isValidBusinessDateString(startDate) || !isValidBusinessDateString(endDateInclusive)) {
    throw new AppError(
      400,
      'INVALID_BUSINESS_DATE',
      'Cutoff evaluation requires valid YYYY-MM-DD dates.'
    );
  }
  if (endDateInclusive < startDate) {
    throw new AppError(
      400,
      'INVALID_DATE_RANGE',
      'End date cannot be earlier than start date.'
    );
  }

  const totalDays = Math.min(
    diffBusinessDays(endDateInclusive, startDate) + 1,
    MAX_EXCEPTION_RANGE_DAYS
  );

  const checkMorning =
    params.applicableShift === EXCEPTION_APPLICABLE_SHIFTS.MORNING ||
    params.applicableShift === EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS;
  const checkEvening =
    params.applicableShift === EXCEPTION_APPLICABLE_SHIFTS.EVENING ||
    params.applicableShift === EXCEPTION_APPLICABLE_SHIFTS.ALL_SHIFTS;

  let earliestDeadlineAt: Date | null = null;
  let morningDeadlineForStartDate: Date | null = null;
  let eveningDeadlineForStartDate: Date | null = null;
  const lateDates: string[] = [];

  for (let i = 0; i < totalDays; i += 1) {
    const dateStr = addDaysToBusinessDate(startDate, i);
    const deadlines: Date[] = [];

    if (checkMorning) {
      const mDeadline = computeShiftCutoffInstantIst(
        dateStr,
        params.policy.morningCutoff,
        DEFAULT_MORNING_CUTOFF.timeHhMm
      );
      deadlines.push(mDeadline);
      if (i === 0) morningDeadlineForStartDate = mDeadline;
    }

    if (checkEvening) {
      const eDeadline = computeShiftCutoffInstantIst(
        dateStr,
        params.policy.eveningCutoff,
        DEFAULT_EVENING_CUTOFF.timeHhMm
      );
      deadlines.push(eDeadline);
      if (i === 0) eveningDeadlineForStartDate = eDeadline;
    }

    const dayDeadline = deadlines.reduce((min, dt) =>
      dt.getTime() < min.getTime() ? dt : min
    );

    if (!earliestDeadlineAt || dayDeadline.getTime() < earliestDeadlineAt.getTime()) {
      earliestDeadlineAt = dayDeadline;
    }

    if (now.getTime() > dayDeadline.getTime()) {
      lateDates.push(dateStr);
    }
  }

  const fallbackDeadline = earliestDeadlineAt ?? now;

  return {
    timezone: 'Asia/Kolkata',
    evaluatedAt: now,
    earliestDeadlineAt: fallbackDeadline,
    isAfterCutoff: lateDates.length > 0,
    lateDates,
    checkedDatesCount: totalDays,
    morningDeadlineForStartDate,
    eveningDeadlineForStartDate,
    appliesToPickup: params.policy.applyToPickupSchedules,
  };
}

export function resolvePolicyRuleKey(params: {
  requestType: CustomerMilkRequestType;
  currentQuantityBase?: number | null;
  requestedQuantityBase?: number | null;
  hasFulfilmentChange?: boolean;
}): CustomerRequestPolicyRuleKey {
  if (params.requestType === CUSTOMER_MILK_REQUEST_TYPES.SKIP_DELIVERY) {
    return CUSTOMER_REQUEST_POLICY_RULE_KEYS.SKIP_DELIVERY;
  }
  if (params.requestType === CUSTOMER_MILK_REQUEST_TYPES.QUANTITY_OVERRIDE) {
    if (
      typeof params.currentQuantityBase === 'number' &&
      typeof params.requestedQuantityBase === 'number' &&
      params.requestedQuantityBase < params.currentQuantityBase
    ) {
      return CUSTOMER_REQUEST_POLICY_RULE_KEYS.TEMP_QTY_DECREASE;
    }
    return CUSTOMER_REQUEST_POLICY_RULE_KEYS.TEMP_QTY_INCREASE;
  }
  if (params.requestType === CUSTOMER_MILK_REQUEST_TYPES.EXTRA_MILK) {
    return CUSTOMER_REQUEST_POLICY_RULE_KEYS.EXTRA_MILK;
  }
  if (params.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION) {
    return CUSTOMER_REQUEST_POLICY_RULE_KEYS.VACATION;
  }
  if (params.requestType === CUSTOMER_MILK_REQUEST_TYPES.VACATION_RESUME) {
    return CUSTOMER_REQUEST_POLICY_RULE_KEYS.VACATION_RESUME;
  }
  if (params.hasFulfilmentChange) {
    return CUSTOMER_REQUEST_POLICY_RULE_KEYS.FULFILMENT_CHANGE;
  }
  return CUSTOMER_REQUEST_POLICY_RULE_KEYS.SUBSCRIPTION_CHANGE;
}

export interface AutoApprovalEvaluation {
  eligibleForAutoApproval: boolean;
  ruleKey: CustomerRequestPolicyRuleKey;
  approvalMode: CustomerRequestApprovalMode;
  cutoff: CutoffEvaluationResult;
  reason: 'AUTO_BEFORE_CUTOFF' | 'POLICY_NOT_ENABLED' | 'MANUAL_POLICY' | 'AFTER_CUTOFF';
}

export function evaluateRequestAutoApproval(params: {
  policy: ResolvedCustomerRequestPolicy;
  requestType: CustomerMilkRequestType;
  startDate: string;
  endDateInclusive?: string | null;
  applicableShift: ExceptionApplicableShift;
  currentQuantityBase?: number | null;
  requestedQuantityBase?: number | null;
  hasFulfilmentChange?: boolean;
  now?: Date;
}): AutoApprovalEvaluation {
  const ruleKey = resolvePolicyRuleKey({
    requestType: params.requestType,
    currentQuantityBase: params.currentQuantityBase,
    requestedQuantityBase: params.requestedQuantityBase,
    hasFulfilmentChange: params.hasFulfilmentChange,
  });

  const approvalMode = params.policy.approvalModes[ruleKey];
  const cutoff = evaluateCutoffForOccurrenceRange({
    startDate: params.startDate,
    endDateInclusive: params.endDateInclusive,
    applicableShift: params.applicableShift,
    policy: params.policy,
    now: params.now,
  });

  if (!params.policy.policyEnabled) {
    return {
      eligibleForAutoApproval: false,
      ruleKey,
      approvalMode,
      cutoff,
      reason: 'POLICY_NOT_ENABLED',
    };
  }

  if (approvalMode !== CUSTOMER_REQUEST_APPROVAL_MODES.AUTO_BEFORE_CUTOFF) {
    return {
      eligibleForAutoApproval: false,
      ruleKey,
      approvalMode,
      cutoff,
      reason: 'MANUAL_POLICY',
    };
  }

  if (cutoff.isAfterCutoff) {
    return {
      eligibleForAutoApproval: false,
      ruleKey,
      approvalMode,
      cutoff,
      reason: 'AFTER_CUTOFF',
    };
  }

  return {
    eligibleForAutoApproval: true,
    ruleKey,
    approvalMode,
    cutoff,
    reason: 'AUTO_BEFORE_CUTOFF',
  };
}

export async function getShopCustomerRequestPolicy(shopId: string) {
  assertCustomerPortalFeatureEnabled();
  const shop = await ShopModel.findById(shopId)
    .select('_id status customerRequestPolicy')
    .lean<Pick<IShop, '_id' | 'status' | 'customerRequestPolicy'> | null>();
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Milk shop not found.');
  }
  return {
    policy: resolveEffectiveCustomerRequestPolicy(shop.customerRequestPolicy),
    recommendedDefaults: {
      approvalModes: RECOMMENDED_APPROVAL_MODES,
      morningCutoff: DEFAULT_MORNING_CUTOFF,
      eveningCutoff: DEFAULT_EVENING_CUTOFF,
      applyToPickupSchedules: true,
      allowOwnerLateApproval: true,
    },
  };
}

export interface UpdateCustomerRequestPolicyInput {
  policyEnabled: boolean;
  approvalModes: Record<CustomerRequestPolicyRuleKey, CustomerRequestApprovalMode>;
  morningCutoff: IShopShiftCutoffRule;
  eveningCutoff: IShopShiftCutoffRule;
  applyToPickupSchedules: boolean;
  allowOwnerLateApproval: boolean;
}

export async function updateShopCustomerRequestPolicy(params: {
  shopId: string;
  actorUserId: string;
  input: UpdateCustomerRequestPolicyInput;
}) {
  assertCustomerPortalFeatureEnabled();
  const shop = await ShopModel.findById(params.shopId).select(
    '_id status customerRequestPolicy'
  );
  if (!shop) {
    throw new AppError(404, 'SHOP_NOT_FOUND', 'Milk shop not found.');
  }
  if (shop.status !== SHOP_STATUS.ACTIVE) {
    throw new AppError(
      403,
      'SHOP_INACTIVE',
      'Policy settings can only be updated while the shop is active.'
    );
  }

  const now = new Date();
  const prevActivatedAt = shop.customerRequestPolicy?.activatedAt ?? null;
  const activatedAt = params.input.policyEnabled
    ? prevActivatedAt ?? now
    : prevActivatedAt;

  shop.customerRequestPolicy = {
    policyEnabled: params.input.policyEnabled,
    approvalModes: {
      SKIP_DELIVERY: params.input.approvalModes.SKIP_DELIVERY,
      TEMP_QTY_DECREASE: params.input.approvalModes.TEMP_QTY_DECREASE,
      TEMP_QTY_INCREASE: params.input.approvalModes.TEMP_QTY_INCREASE,
      EXTRA_MILK: params.input.approvalModes.EXTRA_MILK,
      VACATION: params.input.approvalModes.VACATION,
      VACATION_RESUME: params.input.approvalModes.VACATION_RESUME,
      SUBSCRIPTION_CHANGE: params.input.approvalModes.SUBSCRIPTION_CHANGE,
      FULFILMENT_CHANGE: params.input.approvalModes.FULFILMENT_CHANGE,
    },
    morningCutoff: {
      daysBefore: params.input.morningCutoff.daysBefore,
      timeHhMm: params.input.morningCutoff.timeHhMm,
    },
    eveningCutoff: {
      daysBefore: params.input.eveningCutoff.daysBefore,
      timeHhMm: params.input.eveningCutoff.timeHhMm,
    },
    applyToPickupSchedules: params.input.applyToPickupSchedules,
    allowOwnerLateApproval: params.input.allowOwnerLateApproval,
    activatedAt,
    updatedAt: now,
    updatedBy: params.actorUserId as any,
  };

  await shop.save();

  await recordAuditLog({
    shopId: params.shopId,
    actorUserId: params.actorUserId,
    action: 'CUSTOMER_REQUEST_POLICY_UPDATED',
    entityType: 'Shop',
    entityId: params.shopId,
    metadata: {
      policyEnabled: params.input.policyEnabled,
      morningCutoff: params.input.morningCutoff,
      eveningCutoff: params.input.eveningCutoff,
      applyToPickupSchedules: params.input.applyToPickupSchedules,
      allowOwnerLateApproval: params.input.allowOwnerLateApproval,
      approvalModes: params.input.approvalModes,
    },
  });

  return {
    policy: resolveEffectiveCustomerRequestPolicy(shop.customerRequestPolicy),
  };
}
