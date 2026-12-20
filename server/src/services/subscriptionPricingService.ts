import crypto from 'node:crypto';
import type { Types } from 'mongoose';
import { env } from '../config/env.ts';
import {
  ALL_PLATFORM_MODULES,
  DEFAULT_TIMEZONE,
  SAAS_PAYMENT_REQUEST_TYPE,
  SUBSCRIPTION_DISCOUNT_TYPES,
  SUBSCRIPTION_STATUS,
  type PlatformModule,
  type SaasPaymentRequestType,
  type SubscriptionDiscountType,
} from '../constants/domain.ts';
import type {
  IPlan,
  IPlanBundleDiscount,
  IPlanModulePricing,
  IPlanPricingRevision,
} from '../models/Plan.ts';
import type {
  IShopSubscription,
  IShopSubscriptionPricingSnapshot,
  ISubscriptionModuleChargeSnapshot,
} from '../models/ShopSubscription.ts';
import { addCalendarMonths } from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import {
  resolvePlanModules,
  resolveShopModuleEntitlements,
} from './moduleEntitlementService.ts';

export const QUOTE_VALIDITY_MS = 15 * 60 * 1000;

export interface CanonicalPlanModulePricing {
  DELIVERY: number | null;
  PICKUP: number | null;
  POS: number | null;
}

export interface ResolvedPlanPricingSchedule {
  pricingVersion: number;
  effectiveFrom: Date | null;
  monthlyPricePaise: number;
  modulePricing: CanonicalPlanModulePricing;
  bundleDiscounts: IPlanBundleDiscount[];
  upcomingRevision: {
    version: number;
    effectiveFrom: string;
    monthlyPricePaise: number;
    modulePricing: CanonicalPlanModulePricing;
    bundleDiscounts: IPlanBundleDiscount[];
    notes: string | null;
  } | null;
}

export interface ModuleChargeLine {
  module: PlatformModule;
  basePricePaise: number;
  chargedPaise: number;
  isComplimentary: boolean;
  reason: string | null;
  isPlanIncluded: boolean;
  configured: boolean;
  rateSource:
    | 'MODULE_CONFIGURED'
    | 'PLAN_BASE_FALLBACK'
    | 'PLAN_INCLUDED'
    | 'UNCONFIGURED';
}

export interface MidCycleUpgradeInfo {
  isMidCycle: boolean;
  currentPeriodEnd: string | null;
  prorationSupportedInCurrentPhase: false;
  prorationDeferredToPhase8142C: true;
  creditPaise: 0;
  note: string;
}

export interface SubscriptionQuotationResult {
  planId: string;
  planCode: string;
  planName: string;
  maxCustomers: number;
  maxEmployees: number;
  pricingVersion: number;
  pricingEffectiveFrom: string | null;
  selectedModules: PlatformModule[];
  combinationKey: string;
  complimentaryModules: PlatformModule[];
  unconfiguredModules: PlatformModule[];
  isSelfServePurchasable: boolean;
  moduleCharges: ModuleChargeLine[];
  grossMonthlyPaise: number;
  discountType: SubscriptionDiscountType;
  discountValue: number;
  discountPaise: number;
  discountLabel: string | null;
  listMonthlyPaise: number;
  netMonthlyPaise: number;
  contractedMonthlyPaise: number | null;
  isLegacyRatePreserved: boolean;
  billingMonths: number;
  totalPayablePaise: number;
  requestType: SaasPaymentRequestType;
  effectiveDate: string;
  nextRenewalDate: string;
  quotedAt: string;
  quoteExpiresAt: string;
  quotationSignature: string;
  quotationToken: string;
  midCycleUpgrade: MidCycleUpgradeInfo;
  upcomingRevision: ResolvedPlanPricingSchedule['upcomingRevision'];
}

export interface ComplimentaryModulePreviewInput {
  module: PlatformModule;
  isComplimentary?: boolean;
  reason?: string | null;
  status?: string;
}

export function canonicalizeModules(
  modules: readonly PlatformModule[]
): PlatformModule[] {
  const seen = new Set<PlatformModule>();
  for (const mod of modules) {
    if (ALL_PLATFORM_MODULES.includes(mod)) {
      seen.add(mod);
    }
  }
  return ALL_PLATFORM_MODULES.filter((mod) => seen.has(mod));
}

export function buildCombinationKey(modules: readonly PlatformModule[]): string {
  return canonicalizeModules(modules).join('+');
}

export function getAllSevenModuleCombinations(): Array<{
  combinationKey: string;
  modules: PlatformModule[];
}> {
  const combos: PlatformModule[][] = [
    ['DELIVERY'],
    ['PICKUP'],
    ['POS'],
    ['DELIVERY', 'PICKUP'],
    ['DELIVERY', 'POS'],
    ['PICKUP', 'POS'],
    ['DELIVERY', 'PICKUP', 'POS'],
  ];
  return combos.map((modules) => ({
    combinationKey: buildCombinationKey(modules),
    modules,
  }));
}

export function normalizeModulePricing(
  raw?: IPlanModulePricing | null
): CanonicalPlanModulePricing {
  const pickRate = (val: unknown): number | null => {
    if (typeof val === 'number' && Number.isInteger(val) && val >= 0) {
      return val;
    }
    return null;
  };

  return {
    DELIVERY: pickRate(raw?.DELIVERY),
    PICKUP: pickRate(raw?.PICKUP),
    POS: pickRate(raw?.POS),
  };
}

export function normalizeBundleDiscounts(
  raw?: readonly Partial<IPlanBundleDiscount>[] | null
): IPlanBundleDiscount[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [];
  }

  const normalized: IPlanBundleDiscount[] = [];
  const seenKeys = new Set<string>();

  for (const entry of raw) {
    if (!entry || !Array.isArray(entry.modules)) continue;
    const modules = canonicalizeModules(entry.modules);
    if (modules.length === 0) continue;

    const combinationKey = buildCombinationKey(modules);
    const discountType =
      entry.discountType === SUBSCRIPTION_DISCOUNT_TYPES.PERCENT
        ? SUBSCRIPTION_DISCOUNT_TYPES.PERCENT
        : SUBSCRIPTION_DISCOUNT_TYPES.FIXED_PAISE;

    const rawVal = Number(entry.discountValue ?? 0);
    if (!Number.isFinite(rawVal) || rawVal < 0) continue;
    const discountValue =
      discountType === SUBSCRIPTION_DISCOUNT_TYPES.PERCENT
        ? Math.min(100, Math.round(rawVal))
        : Math.round(rawVal);

    // Keep unique active entry per combinationKey+type+value
    const dedupeKey = `${combinationKey}:${discountType}:${discountValue}:${entry.isActive !== false}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    normalized.push({
      combinationKey,
      modules,
      discountType,
      discountValue,
      label:
        typeof entry.label === 'string' && entry.label.trim()
          ? entry.label.trim()
          : null,
      isActive: entry.isActive !== false,
    });
  }

  return normalized;
}

export function resolvePlanPricingSchedule(
  plan: Pick<
    IPlan,
    | 'monthlyPricePaise'
    | 'modulePricing'
    | 'bundleDiscounts'
    | 'pricingEffectiveFrom'
    | 'pricingVersion'
    | 'pricingRevisions'
    | 'createdAt'
  >,
  asOfDate: Date = new Date()
): ResolvedPlanPricingSchedule {
  const revisions: IPlanPricingRevision[] = Array.isArray(plan.pricingRevisions)
    ? [...plan.pricingRevisions].sort((a, b) => {
        const diff =
          new Date(a.effectiveFrom).getTime() -
          new Date(b.effectiveFrom).getTime();
        if (diff !== 0) return diff;
        return (a.version ?? 1) - (b.version ?? 1);
      })
    : [];

  let activeRevision: IPlanPricingRevision | null = null;
  let upcomingRevisionRaw: IPlanPricingRevision | null = null;

  for (const rev of revisions) {
    const effTime = new Date(rev.effectiveFrom).getTime();
    if (effTime <= asOfDate.getTime()) {
      activeRevision = rev;
    } else if (!upcomingRevisionRaw) {
      upcomingRevisionRaw = rev;
    }
  }

  const upcomingRevision = upcomingRevisionRaw
    ? {
        version: upcomingRevisionRaw.version,
        effectiveFrom: new Date(upcomingRevisionRaw.effectiveFrom).toISOString(),
        monthlyPricePaise: upcomingRevisionRaw.monthlyPricePaise,
        modulePricing: normalizeModulePricing(upcomingRevisionRaw.modulePricing),
        bundleDiscounts: normalizeBundleDiscounts(
          upcomingRevisionRaw.bundleDiscounts
        ),
        notes: upcomingRevisionRaw.notes ?? null,
      }
    : null;

  if (activeRevision) {
    return {
      pricingVersion: activeRevision.version ?? plan.pricingVersion ?? 1,
      effectiveFrom: new Date(activeRevision.effectiveFrom),
      monthlyPricePaise: activeRevision.monthlyPricePaise,
      modulePricing: normalizeModulePricing(activeRevision.modulePricing),
      bundleDiscounts: normalizeBundleDiscounts(activeRevision.bundleDiscounts),
      upcomingRevision,
    };
  }

  const rootEffective = plan.pricingEffectiveFrom
    ? new Date(plan.pricingEffectiveFrom)
    : plan.createdAt
    ? new Date(plan.createdAt)
    : null;

  return {
    pricingVersion: plan.pricingVersion ?? 1,
    effectiveFrom: rootEffective,
    monthlyPricePaise: plan.monthlyPricePaise,
    modulePricing: normalizeModulePricing(plan.modulePricing),
    bundleDiscounts: normalizeBundleDiscounts(plan.bundleDiscounts),
    upcomingRevision,
  };
}

function resolveModuleRate(
  mod: PlatformModule,
  schedule: ResolvedPlanPricingSchedule,
  planIncludedModules: PlatformModule[]
): {
  basePricePaise: number;
  configured: boolean;
  rateSource: ModuleChargeLine['rateSource'];
} {
  const explicit = schedule.modulePricing[mod];
  if (typeof explicit === 'number' && Number.isInteger(explicit) && explicit >= 0) {
    return {
      basePricePaise: explicit,
      configured: true,
      rateSource: 'MODULE_CONFIGURED',
    };
  }

  if (mod === 'DELIVERY') {
    return {
      basePricePaise: schedule.monthlyPricePaise,
      configured: true,
      rateSource: 'PLAN_BASE_FALLBACK',
    };
  }

  if (planIncludedModules.includes(mod)) {
    return {
      basePricePaise: 0,
      configured: true,
      rateSource: 'PLAN_INCLUDED',
    };
  }

  return {
    basePricePaise: 0,
    configured: false,
    rateSource: 'UNCONFIGURED',
  };
}

function sameModuleSet(
  a: readonly PlatformModule[],
  b: readonly PlatformModule[]
): boolean {
  const ca = canonicalizeModules(a);
  const cb = canonicalizeModules(b);
  if (ca.length !== cb.length) return false;
  return ca.every((mod, idx) => cb[idx] === mod);
}

function computeQuotationSignature(payload: {
  shopId: string;
  planId: string;
  selectedModules: PlatformModule[];
  complimentaryModules: PlatformModule[];
  pricingVersion: number;
  billingMonths: number;
  netMonthlyPaise: number;
  totalPayablePaise: number;
  isLegacyRatePreserved: boolean;
  quoteExpiresAt: string;
}): string {
  const canonicalPayload = JSON.stringify({
    shopId: payload.shopId,
    planId: payload.planId,
    selectedModules: canonicalizeModules(payload.selectedModules),
    complimentaryModules: canonicalizeModules(payload.complimentaryModules),
    pricingVersion: payload.pricingVersion,
    billingMonths: payload.billingMonths,
    netMonthlyPaise: payload.netMonthlyPaise,
    totalPayablePaise: payload.totalPayablePaise,
    isLegacyRatePreserved: payload.isLegacyRatePreserved,
    quoteExpiresAt: payload.quoteExpiresAt,
  });

  return crypto
    .createHmac('sha256', env.jwtSecret)
    .update(canonicalPayload)
    .digest('hex');
}

export function buildQuotationToken(payload: {
  shopId: string;
  planId: string;
  selectedModules: PlatformModule[];
  complimentaryModules: PlatformModule[];
  pricingVersion: number;
  billingMonths: number;
  netMonthlyPaise: number;
  totalPayablePaise: number;
  isLegacyRatePreserved: boolean;
  quoteExpiresAt: string;
}): { quotationSignature: string; quotationToken: string } {
  const quotationSignature = computeQuotationSignature(payload);
  const bodyB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  return {
    quotationSignature,
    quotationToken: `${bodyB64}.${quotationSignature}`,
  };
}

export function verifyQuotationTokenOrThrow(input: {
  quotationToken: string;
  shopId: string;
  freshQuote: SubscriptionQuotationResult;
  now?: Date;
}): void {
  const now = input.now ?? new Date();
  const parts = input.quotationToken.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new AppError(
      409,
      'STALE_SUBSCRIPTION_QUOTATION',
      'Your subscription price quotation is invalid or outdated. Please refresh the quotation before submitting payment.'
    );
  }

  const [bodyB64, providedSig] = parts;
  let parsed: {
    shopId: string;
    planId: string;
    selectedModules: PlatformModule[];
    complimentaryModules: PlatformModule[];
    pricingVersion: number;
    billingMonths: number;
    netMonthlyPaise: number;
    totalPayablePaise: number;
    isLegacyRatePreserved: boolean;
    quoteExpiresAt: string;
  };

  try {
    parsed = JSON.parse(
      Buffer.from(bodyB64, 'base64url').toString('utf8')
    ) as typeof parsed;
  } catch {
    throw new AppError(
      409,
      'STALE_SUBSCRIPTION_QUOTATION',
      'Your subscription price quotation could not be verified. Please refresh the quotation.'
    );
  }

  const expectedSig = computeQuotationSignature(parsed);
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    throw new AppError(
      409,
      'STALE_SUBSCRIPTION_QUOTATION',
      'Your subscription price quotation signature is invalid. Please refresh the quotation.'
    );
  }

  const expiresMs = Date.parse(parsed.quoteExpiresAt);
  if (Number.isNaN(expiresMs) || now.getTime() > expiresMs) {
    throw new AppError(
      409,
      'STALE_SUBSCRIPTION_QUOTATION',
      'Your subscription price quotation has expired. Please refresh the quotation to get the latest price.'
    );
  }

  const fresh = input.freshQuote;
  const mismatch =
    String(parsed.shopId) !== String(input.shopId) ||
    String(parsed.planId) !== String(fresh.planId) ||
    parsed.billingMonths !== fresh.billingMonths ||
    parsed.pricingVersion !== fresh.pricingVersion ||
    parsed.totalPayablePaise !== fresh.totalPayablePaise ||
    parsed.netMonthlyPaise !== fresh.netMonthlyPaise ||
    !sameModuleSet(parsed.selectedModules, fresh.selectedModules) ||
    !sameModuleSet(parsed.complimentaryModules, fresh.complimentaryModules);

  if (mismatch) {
    throw new AppError(
      409,
      'STALE_SUBSCRIPTION_QUOTATION',
      'Subscription pricing or module availability changed after this quotation was generated. Please review the refreshed total and resubmit.'
    );
  }
}

export function calculateModuleSubscriptionQuote(input: {
  plan: Pick<
    IPlan,
    | '_id'
    | 'planCode'
    | 'name'
    | 'monthlyPricePaise'
    | 'maxCustomers'
    | 'maxEmployees'
    | 'includedModules'
    | 'availableModules'
    | 'modulePricing'
    | 'bundleDiscounts'
    | 'pricingEffectiveFrom'
    | 'pricingVersion'
    | 'pricingRevisions'
    | 'createdAt'
  >;
  selectedModules?: readonly PlatformModule[];
  billingMonths?: number;
  existingSubscription?: Pick<
    IShopSubscription,
    | 'planId'
    | 'status'
    | 'currentPeriodStart'
    | 'currentPeriodEnd'
    | 'monthlyPriceSnapshotPaise'
    | 'customerLimitSnapshot'
    | 'employeeLimitSnapshot'
    | 'moduleEntitlements'
    | 'pricingSnapshot'
  > | null;
  complimentaryOverrides?: readonly ComplimentaryModulePreviewInput[];
  shopId?: Types.ObjectId | string | null;
  timezone?: string;
  asOfDate?: Date;
  enforcePlanAvailability?: boolean;
}): SubscriptionQuotationResult {
  const now = input.asOfDate ?? new Date();
  const billingMonths = Math.min(
    12,
    Math.max(1, Math.round(input.billingMonths ?? 1))
  );
  const timezone = input.timezone || DEFAULT_TIMEZONE;

  const { includedModules: planIncludedModules, availableModules: planAvailableModules } =
    resolvePlanModules(input.plan);

  const existingResolved = input.existingSubscription
    ? resolveShopModuleEntitlements({
        subscription: input.existingSubscription,
        now,
      })
    : null;

  const selectedModules = canonicalizeModules(
    input.selectedModules && input.selectedModules.length > 0
      ? input.selectedModules
      : existingResolved && existingResolved.activeModules.length > 0
      ? existingResolved.activeModules
      : planIncludedModules
  );

  if (selectedModules.length === 0) {
    throw new AppError(
      400,
      'AT_LEAST_ONE_MODULE_REQUIRED',
      'Select at least one business module to generate a subscription quotation.'
    );
  }

  // Complimentary module lookup (prefer explicit preview overrides if passed, e.g. Admin Create Shop modal)
  const complimentaryReasonMap = new Map<PlatformModule, string | null>();
  if (input.complimentaryOverrides && input.complimentaryOverrides.length > 0) {
    for (const ov of input.complimentaryOverrides) {
      if (ov.isComplimentary && ov.status !== 'REVOKED') {
        complimentaryReasonMap.set(ov.module, ov.reason?.trim() || null);
      }
    }
  } else if (existingResolved) {
    for (const mod of ALL_PLATFORM_MODULES) {
      const modState = existingResolved.modules[mod];
      if (modState.entitled && modState.isComplimentary) {
        complimentaryReasonMap.set(mod, modState.reason ?? null);
      }
    }
  }

  if (input.enforcePlanAvailability) {
    const disallowed = selectedModules.filter(
      (mod) =>
        !planAvailableModules.includes(mod) &&
        !complimentaryReasonMap.has(mod) &&
        !(existingResolved?.activeModules.includes(mod) ?? false)
    );
    if (disallowed.length > 0) {
      throw new AppError(
        400,
        'MODULE_NOT_AVAILABLE_ON_PLAN',
        `Module(s) ${disallowed.join(', ')} are not enabled for self-serve selection on the ${input.plan.name} plan.`
      );
    }
  }

  const schedule = resolvePlanPricingSchedule(input.plan, now);
  const combinationKey = buildCombinationKey(selectedModules);

  const moduleCharges: ModuleChargeLine[] = [];
  const complimentaryModules: PlatformModule[] = [];
  const unconfiguredModules: PlatformModule[] = [];
  let grossMonthlyPaise = 0;

  for (const mod of selectedModules) {
    const rate = resolveModuleRate(mod, schedule, planIncludedModules);
    const isComplimentary = complimentaryReasonMap.has(mod);
    const reason = complimentaryReasonMap.get(mod) ?? null;

    if (!rate.configured && !isComplimentary) {
      unconfiguredModules.push(mod);
    }
    if (isComplimentary) {
      complimentaryModules.push(mod);
    }

    const chargedPaise = isComplimentary ? 0 : rate.basePricePaise;
    grossMonthlyPaise += chargedPaise;

    moduleCharges.push({
      module: mod,
      basePricePaise: rate.basePricePaise,
      chargedPaise,
      isComplimentary,
      reason,
      isPlanIncluded: planIncludedModules.includes(mod),
      configured: rate.configured,
      rateSource: rate.rateSource,
    });
  }

  // Evaluate exact combination bundle discounts; pick the highest savings if multiple active rules exist
  let discountType: SubscriptionDiscountType = SUBSCRIPTION_DISCOUNT_TYPES.NONE;
  let discountValue = 0;
  let discountPaise = 0;
  let discountLabel: string | null = null;

  for (const rule of schedule.bundleDiscounts) {
    if (!rule.isActive) continue;
    const ruleKey = buildCombinationKey(rule.modules);
    if (ruleKey !== combinationKey) continue;

    const computedDiscount =
      rule.discountType === SUBSCRIPTION_DISCOUNT_TYPES.PERCENT
        ? Math.min(
            grossMonthlyPaise,
            Math.max(0, Math.round((grossMonthlyPaise * rule.discountValue) / 100))
          )
        : Math.min(grossMonthlyPaise, Math.max(0, Math.round(rule.discountValue)));

    if (computedDiscount > discountPaise) {
      discountPaise = computedDiscount;
      discountType = rule.discountType;
      discountValue = rule.discountValue;
      discountLabel = rule.label ?? null;
    }
  }

  const listMonthlyPaise = Math.max(0, grossMonthlyPaise - discountPaise);

  // Contracted / grandfathered price preservation rule:
  // Renewing the exact same tier AND same paid non-complimentary modules preserves existing monthlyPriceSnapshotPaise
  const existingSub = input.existingSubscription ?? null;
  const isSamePlan =
    Boolean(existingSub) &&
    String(existingSub!.planId) === String(input.plan._id);

  let existingPaidModules: PlatformModule[] = [];
  if (existingSub) {
    const baseModules = existingSub.pricingSnapshot?.selectedModules?.length
      ? existingSub.pricingSnapshot.selectedModules
      : existingResolved?.activeModules ?? ['DELIVERY'];
    const prevComplimentarySet = new Set<PlatformModule>(
      existingSub.pricingSnapshot?.complimentaryModules ?? []
    );
    if (existingResolved) {
      for (const m of ALL_PLATFORM_MODULES) {
        if (existingResolved.modules[m].isComplimentary) {
          prevComplimentarySet.add(m);
        }
      }
    }
    existingPaidModules = canonicalizeModules(
      baseModules.filter((m) => !prevComplimentarySet.has(m))
    );
  }

  const selectedPaidModules = canonicalizeModules(
    selectedModules.filter((m) => !complimentaryReasonMap.has(m))
  );
  const isSamePaidModuleSelection =
    Boolean(existingSub) && sameModuleSet(selectedPaidModules, existingPaidModules);

  let netMonthlyPaise = listMonthlyPaise;
  let isLegacyRatePreserved = false;
  const contractedMonthlyPaise = existingSub
    ? existingSub.monthlyPriceSnapshotPaise
    : null;

  if (isSamePlan && isSamePaidModuleSelection && existingSub) {
    netMonthlyPaise = existingSub.monthlyPriceSnapshotPaise;
    if (netMonthlyPaise !== listMonthlyPaise || existingSub.pricingSnapshot?.isLegacyRatePreserved) {
      isLegacyRatePreserved = true;
    }
  }

  const totalPayablePaise = netMonthlyPaise * billingMonths;

  const isUnexpiredActive =
    Boolean(existingSub) &&
    existingSub!.status === SUBSCRIPTION_STATUS.ACTIVE &&
    existingSub!.currentPeriodEnd !== null &&
    new Date(existingSub!.currentPeriodEnd).getTime() > now.getTime();

  const effectiveDateObj = isUnexpiredActive
    ? new Date(existingSub!.currentPeriodEnd!)
    : now;
  const nextRenewalDateObj = addCalendarMonths(
    effectiveDateObj,
    billingMonths,
    timezone
  );

  const hasPaidPeriodBefore = Boolean(existingSub?.currentPeriodStart);
  let requestType: SaasPaymentRequestType;
  if (isSamePlan && isSamePaidModuleSelection) {
    requestType = hasPaidPeriodBefore
      ? SAAS_PAYMENT_REQUEST_TYPE.RENEWAL
      : SAAS_PAYMENT_REQUEST_TYPE.NEW_PAID;
  } else if (!existingSub) {
    requestType = SAAS_PAYMENT_REQUEST_TYPE.NEW_PAID;
  } else if (
    netMonthlyPaise > existingSub.monthlyPriceSnapshotPaise ||
    input.plan.maxCustomers > existingSub.customerLimitSnapshot ||
    selectedPaidModules.length > existingPaidModules.length
  ) {
    requestType = SAAS_PAYMENT_REQUEST_TYPE.UPGRADE;
  } else if (
    netMonthlyPaise < existingSub.monthlyPriceSnapshotPaise ||
    input.plan.maxCustomers < existingSub.customerLimitSnapshot ||
    selectedPaidModules.length < existingPaidModules.length
  ) {
    requestType = SAAS_PAYMENT_REQUEST_TYPE.DOWNGRADE;
  } else {
    requestType = hasPaidPeriodBefore
      ? SAAS_PAYMENT_REQUEST_TYPE.RENEWAL
      : SAAS_PAYMENT_REQUEST_TYPE.NEW_PAID;
  }

  const isMidCycleAction =
    isUnexpiredActive && (!isSamePlan || !isSamePaidModuleSelection);

  const midCycleUpgrade: MidCycleUpgradeInfo = {
    isMidCycle: isMidCycleAction,
    currentPeriodEnd: isUnexpiredActive
      ? new Date(existingSub!.currentPeriodEnd!).toISOString()
      : null,
    prorationSupportedInCurrentPhase: false,
    prorationDeferredToPhase8142C: true,
    creditPaise: 0,
    note: isMidCycleAction
      ? 'Selected plan and module changes are scheduled for the next renewal boundary; mid-cycle proration and automated refunds are deferred.'
      : 'Full billing-cycle pricing applies.',
  };

  const quotedAtIso = now.toISOString();
  const quoteExpiresAtIso = new Date(
    now.getTime() + QUOTE_VALIDITY_MS
  ).toISOString();

  const { quotationSignature, quotationToken } = buildQuotationToken({
    shopId: input.shopId ? String(input.shopId) : 'ADMIN_PREVIEW',
    planId: String(input.plan._id),
    selectedModules,
    complimentaryModules,
    pricingVersion: schedule.pricingVersion,
    billingMonths,
    netMonthlyPaise,
    totalPayablePaise,
    isLegacyRatePreserved,
    quoteExpiresAt: quoteExpiresAtIso,
  });

  return {
    planId: String(input.plan._id),
    planCode: input.plan.planCode,
    planName: input.plan.name,
    maxCustomers: input.plan.maxCustomers,
    maxEmployees: input.plan.maxEmployees,
    pricingVersion: schedule.pricingVersion,
    pricingEffectiveFrom: schedule.effectiveFrom
      ? schedule.effectiveFrom.toISOString()
      : null,
    selectedModules,
    combinationKey,
    complimentaryModules,
    unconfiguredModules,
    isSelfServePurchasable: unconfiguredModules.length === 0,
    moduleCharges,
    grossMonthlyPaise,
    discountType,
    discountValue,
    discountPaise,
    discountLabel,
    listMonthlyPaise,
    netMonthlyPaise,
    contractedMonthlyPaise,
    isLegacyRatePreserved,
    billingMonths,
    totalPayablePaise,
    requestType,
    effectiveDate: effectiveDateObj.toISOString(),
    nextRenewalDate: nextRenewalDateObj.toISOString(),
    quotedAt: quotedAtIso,
    quoteExpiresAt: quoteExpiresAtIso,
    quotationSignature,
    quotationToken,
    midCycleUpgrade,
    upcomingRevision: schedule.upcomingRevision,
  };
}

export function buildShopSubscriptionPricingSnapshot(
  quote: SubscriptionQuotationResult,
  contractedAt: Date = new Date()
): IShopSubscriptionPricingSnapshot {
  const moduleCharges: ISubscriptionModuleChargeSnapshot[] =
    quote.moduleCharges.map((m) => ({
      module: m.module,
      basePricePaise: m.basePricePaise,
      chargedPaise: m.chargedPaise,
      isComplimentary: m.isComplimentary,
      reason: m.reason,
    }));

  return {
    pricingVersion: quote.pricingVersion,
    pricingEffectiveFrom: quote.pricingEffectiveFrom
      ? new Date(quote.pricingEffectiveFrom)
      : null,
    selectedModules: [...quote.selectedModules],
    complimentaryModules: [...quote.complimentaryModules],
    moduleCharges,
    grossMonthlyPaise: quote.grossMonthlyPaise,
    discountType: quote.discountType,
    discountValue: quote.discountValue,
    discountPaise: quote.discountPaise,
    discountLabel: quote.discountLabel,
    netMonthlyPaise: quote.netMonthlyPaise,
    isLegacyRatePreserved: quote.isLegacyRatePreserved,
    contractedAt,
  };
}
