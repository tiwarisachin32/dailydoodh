import {
  CUSTOMER_STATUS,
  DEFAULT_GRACE_PERIOD_DAYS,
  SAAS_PAYMENT_STATUS,
  SHOP_STATUS,
  SUBSCRIPTION_STATUS,
  USER_ROLES,
  USER_STATUS,
} from '../constants/domain.ts';
import { computeHealthPayload } from '../controllers/healthController.ts';
import { CustomerModel } from '../models/Customer.ts';
import { PlanModel } from '../models/Plan.ts';
import { PlatformSettingsModel } from '../models/PlatformSettings.ts';
import { SaaSSubscriptionPaymentModel } from '../models/SaaSSubscriptionPayment.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopSubscriptionModel } from '../models/ShopSubscription.ts';
import { UserModel } from '../models/User.ts';
import {
  addCalendarMonths,
  fromIstDateParts,
  getIstDateParts,
} from '../utils/dateTime.ts';
import { ensureDefaultPlansAndSettings } from './initService.ts';
import {
  getApiRuntimeMetricsSnapshot,
  getAppVersion,
  getColdStartSnapshot,
  getRecentSanitizedErrors,
} from './runtimeTelemetryService.ts';
import {
  getDatabaseStorageSnapshot,
  type DatabaseStorageSnapshot,
} from './storageMonitoringService.ts';
import { deriveEffectiveSubscriptionState } from './subscriptionService.ts';

export type AnalyticsPeriodType = 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';

export const ANALYTICS_CACHE_TTL_MS = 5 * 60 * 1000;

export interface AnalyticsMonthBucketSpec {
  monthKey: string; // YYYY-MM
  label: string;
  start: Date;
  endExclusive: Date;
}

export interface ResolvedAnalyticsDateRange {
  period: AnalyticsPeriodType;
  label: string;
  timezone: 'Asia/Kolkata';
  startIso: string;
  endExclusiveIso: string;
  startMs: number;
  endExclusiveMs: number;
  trendBuckets: AnalyticsMonthBucketSpec[];
}

export interface OperationalAlertItem {
  id: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  category: 'STORAGE' | 'SUBSCRIPTIONS' | 'PAYMENTS' | 'DATABASE' | 'READINESS';
  title: string;
  description: string;
  metricText: string;
  actionPath: string;
  actionLabel: string;
}

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const FULL_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function makeIstMonthStart(year: number, month1to12: number): Date {
  return fromIstDateParts({
    year,
    month: month1to12,
    day: 1,
    hour: 0,
    minute: 0,
    second: 0,
    millisecond: 0,
  });
}

function formatMonthBucket(year: number, month1to12: number): AnalyticsMonthBucketSpec {
  const start = makeIstMonthStart(year, month1to12);
  const endExclusive = addCalendarMonths(start, 1, 'Asia/Kolkata');
  return {
    monthKey: `${year}-${String(month1to12).padStart(2, '0')}`,
    label: `${SHORT_MONTH_NAMES[month1to12 - 1]} ${year}`,
    start,
    endExclusive,
  };
}

export function resolveIstAnalyticsDateRange(input: {
  period?: AnalyticsPeriodType;
  month?: string;
  quarter?: number;
  year?: number;
  now?: Date;
}): ResolvedAnalyticsDateRange {
  const now = input.now ?? new Date();
  const istNow = getIstDateParts(now);
  const period: AnalyticsPeriodType = input.period ?? 'MONTHLY';

  let parsedMonthYear = istNow.year;
  let parsedMonthNum = istNow.month;
  if (input.month && /^\d{4}-\d{2}$/.test(input.month)) {
    const [yStr, mStr] = input.month.split('-');
    const y = Number(yStr);
    const m = Number(mStr);
    if (m >= 1 && m <= 12 && y >= 2020 && y <= 2100) {
      parsedMonthYear = y;
      parsedMonthNum = m;
    }
  }

  const targetYear =
    typeof input.year === 'number' && Number.isInteger(input.year)
      ? input.year
      : parsedMonthYear;

  if (period === 'ANNUAL') {
    const start = makeIstMonthStart(targetYear, 1);
    const endExclusive = makeIstMonthStart(targetYear + 1, 1);
    const trendBuckets: AnalyticsMonthBucketSpec[] = [];
    for (let m = 1; m <= 12; m += 1) {
      trendBuckets.push(formatMonthBucket(targetYear, m));
    }
    return {
      period,
      label: `Calendar Year ${targetYear} (IST)`,
      timezone: 'Asia/Kolkata',
      startIso: start.toISOString(),
      endExclusiveIso: endExclusive.toISOString(),
      startMs: start.getTime(),
      endExclusiveMs: endExclusive.getTime(),
      trendBuckets,
    };
  }

  if (period === 'QUARTERLY') {
    const derivedQuarter = Math.floor((parsedMonthNum - 1) / 3) + 1;
    const quarter =
      typeof input.quarter === 'number' && input.quarter >= 1 && input.quarter <= 4
        ? input.quarter
        : derivedQuarter;
    const startMonth = (quarter - 1) * 3 + 1;
    const start = makeIstMonthStart(targetYear, startMonth);
    const endExclusive = addCalendarMonths(start, 3, 'Asia/Kolkata');
    const trendBuckets: AnalyticsMonthBucketSpec[] = [
      formatMonthBucket(targetYear, startMonth),
      formatMonthBucket(targetYear, startMonth + 1),
      formatMonthBucket(targetYear, startMonth + 2),
    ];
    return {
      period,
      label: `Q${quarter} ${targetYear} (${SHORT_MONTH_NAMES[startMonth - 1]}–${SHORT_MONTH_NAMES[startMonth + 1]} IST)`,
      timezone: 'Asia/Kolkata',
      startIso: start.toISOString(),
      endExclusiveIso: endExclusive.toISOString(),
      startMs: start.getTime(),
      endExclusiveMs: endExclusive.getTime(),
      trendBuckets,
    };
  }

  // MONTHLY (default) — 6-month rolling IST trend ending at selected month
  const start = makeIstMonthStart(parsedMonthYear, parsedMonthNum);
  const endExclusive = addCalendarMonths(start, 1, 'Asia/Kolkata');
  const trendBuckets: AnalyticsMonthBucketSpec[] = [];
  for (let offset = -5; offset <= 0; offset += 1) {
    const totalMonths = parsedMonthYear * 12 + (parsedMonthNum - 1) + offset;
    const y = Math.floor(totalMonths / 12);
    const m = ((totalMonths % 12) + 12) % 12 + 1;
    trendBuckets.push(formatMonthBucket(y, m));
  }

  return {
    period: 'MONTHLY',
    label: `${FULL_MONTH_NAMES[parsedMonthNum - 1]} ${parsedMonthYear} (IST)`,
    timezone: 'Asia/Kolkata',
    startIso: start.toISOString(),
    endExclusiveIso: endExclusive.toISOString(),
    startMs: start.getTime(),
    endExclusiveMs: endExclusive.getTime(),
    trendBuckets,
  };
}

interface ComputedPlatformAnalyticsCore {
  cachedAtMs: number;
  expiresAtMs: number;
  range: ResolvedAnalyticsDateRange;
  earliestShopCreatedAtIso: string | null;
  storageQuotaMb: number | null;
  totalActiveCustomers: number;
  stats: {
    totalShops: number;
    activeShops: number;
    inactiveShops: number;
    suspendedShops: number;
    trialShops: number;
    paidShops: number;
    gracePeriodShops: number;
    expiredShops: number;
  };
  business: {
    totalShops: number;
    activeShops: number;
    inactiveShops: number;
    suspendedShops: number;
    newlyRegisteredInPeriod: number;
    trialSubscriptions: number;
    paidSubscriptions: number;
    gracePeriodSubscriptions: number;
    expiredSubscriptions: number;
    suspendedSubscriptions: number;
    totalActiveCustomers: number;
    totalPausedCustomers: number;
    totalActiveEmployees: number;
    expiringIn7DaysCount: number;
    expiringIn14DaysCount: number;
    trialToPaidConversion: {
      convertedShopsCount: number;
      totalTrackedShopsCount: number;
      conversionRatePercent: number | null;
    };
    planDistribution: Array<{
      planId: string;
      planCode: string;
      name: string;
      monthlyPricePaise: number;
      isActive: boolean;
      maxCustomers: number;
      maxEmployees: number;
      totalShops: number;
      trialShops: number;
      paidActiveShops: number;
      gracePeriodShops: number;
      expiredShops: number;
    }>;
    monthlyRegistrations: Array<{
      month: string;
      label: string;
      newShopsCount: number;
    }>;
  };
  revenue: {
    verifiedRevenueTotalPaise: number;
    verifiedRevenueInPeriodPaise: number;
    verifiedRevenueThisMonthPaise: number;
    verifiedPaymentCountTotal: number;
    verifiedPaymentCountInPeriod: number;
    pendingVerificationCount: number;
    pendingVerificationAmountPaise: number;
    projectedActiveMrrPaise: number;
    projectedArrPaise: number;
    planWiseRevenue: Array<{
      planId: string;
      planCode: string;
      name: string;
      verifiedRevenueTotalPaise: number;
      verifiedRevenueInPeriodPaise: number;
      verifiedPaymentCountTotal: number;
      verifiedPaymentCountInPeriod: number;
      projectedMrrPaise: number;
      activePaidShopsCount: number;
    }>;
    monthlyTrends: Array<{
      month: string;
      label: string;
      verifiedRevenuePaise: number;
      verifiedPaymentCount: number;
      newShopRegistrations: number;
    }>;
    separationNote: string;
  };
  revenueSummary: {
    verifiedRevenueTotalPaise: number;
    verifiedRevenueThisMonthPaise: number;
    verifiedPaymentCount: number;
    pendingVerificationCount: number;
    pendingVerificationAmountPaise: number;
    projectedActiveMonthlyRevenuePaise: number;
  };
  upcomingRenewals: Array<{
    shopId: string;
    shopCode: string;
    shopName: string;
    ownerName: string;
    planName: string;
    effectiveStatus: string;
    activeEndDate: string;
    daysRemaining: number;
  }>;
  plans: Array<Record<string, unknown>>;
}

const analyticsCache = new Map<string, ComputedPlatformAnalyticsCore>();

export function invalidatePlatformAnalyticsCache(): void {
  analyticsCache.clear();
}

export async function computePlatformAnalyticsCore(options: {
  period?: AnalyticsPeriodType;
  month?: string;
  quarter?: number;
  year?: number;
  forceRefresh?: boolean;
  now?: Date;
}): Promise<{ data: ComputedPlatformAnalyticsCore; cached: boolean }> {
  const now = options.now ?? new Date();
  const range = resolveIstAnalyticsDateRange({
    period: options.period,
    month: options.month,
    quarter: options.quarter,
    year: options.year,
    now,
  });

  const cacheKey = `${range.period}:${range.startIso}:${range.endExclusiveIso}`;
  const existing = analyticsCache.get(cacheKey);
  if (!options.forceRefresh && existing && existing.expiresAtMs > now.getTime()) {
    return { data: existing, cached: true };
  }

  await ensureDefaultPlansAndSettings();

  const istNow = getIstDateParts(now);
  const currentIstMonthStartMs = makeIstMonthStart(istNow.year, istNow.month).getTime();

  const [
    shops,
    subscriptions,
    plans,
    settings,
    totalActiveCustomers,
    totalPausedCustomers,
    totalActiveEmployees,
    verifiedPayments,
    pendingPayments,
  ] = await Promise.all([
    ShopModel.find()
      .select('_id shopCode shopName ownerName status createdAt')
      .sort({ createdAt: -1 })
      .lean(),
    ShopSubscriptionModel.find()
      .select(
        'shopId planId status trialStartedAt trialEndsAt currentPeriodStart currentPeriodEnd gracePeriodEndsAt nextRenewalAt monthlyPriceSnapshotPaise'
      )
      .lean(),
    PlanModel.find().sort({ sortOrder: 1, createdAt: 1 }).lean(),
    PlatformSettingsModel.findOne({ singletonKey: 'GLOBAL' })
      .select('gracePeriodDays storageQuotaMb')
      .lean(),
    CustomerModel.countDocuments({ status: CUSTOMER_STATUS.ACTIVE }),
    CustomerModel.countDocuments({ status: CUSTOMER_STATUS.PAUSED }),
    UserModel.countDocuments({
      role: USER_ROLES.DELIVERY_EMPLOYEE,
      status: USER_STATUS.ACTIVE,
    }),
    SaaSSubscriptionPaymentModel.find({
      status: SAAS_PAYMENT_STATUS.VERIFIED,
    })
      .select('planId planCodeSnapshot planNameSnapshot amountPaise verifiedAt')
      .lean(),
    SaaSSubscriptionPaymentModel.find({
      status: SAAS_PAYMENT_STATUS.PENDING_VERIFICATION,
    })
      .select('amountPaise')
      .lean(),
  ]);

  const graceDays = settings?.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS;
  const subByShop = new Map(subscriptions.map((s) => [String(s.shopId), s]));
  const planById = new Map(plans.map((p) => [String(p._id), p]));

  interface PlanAccumulator {
    planId: string;
    planCode: string;
    name: string;
    monthlyPricePaise: number;
    isActive: boolean;
    maxCustomers: number;
    maxEmployees: number;
    totalShops: number;
    trialShops: number;
    paidActiveShops: number;
    gracePeriodShops: number;
    expiredShops: number;
    verifiedRevenueTotalPaise: number;
    verifiedRevenueInPeriodPaise: number;
    verifiedPaymentCountTotal: number;
    verifiedPaymentCountInPeriod: number;
    projectedMrrPaise: number;
  }

  const planStatsMap = new Map<string, PlanAccumulator>();
  for (const plan of plans) {
    const pid = String(plan._id);
    planStatsMap.set(pid, {
      planId: pid,
      planCode: plan.planCode,
      name: plan.name,
      monthlyPricePaise: plan.monthlyPricePaise,
      isActive: Boolean(plan.isActive),
      maxCustomers: plan.maxCustomers,
      maxEmployees: plan.maxEmployees,
      totalShops: 0,
      trialShops: 0,
      paidActiveShops: 0,
      gracePeriodShops: 0,
      expiredShops: 0,
      verifiedRevenueTotalPaise: 0,
      verifiedRevenueInPeriodPaise: 0,
      verifiedPaymentCountTotal: 0,
      verifiedPaymentCountInPeriod: 0,
      projectedMrrPaise: 0,
    });
  }

  // Monthly buckets for trend lines
  const monthTrendMap = new Map<
    string,
    {
      month: string;
      label: string;
      verifiedRevenuePaise: number;
      verifiedPaymentCount: number;
      newShopRegistrations: number;
    }
  >();
  for (const bucket of range.trendBuckets) {
    monthTrendMap.set(bucket.monthKey, {
      month: bucket.monthKey,
      label: bucket.label,
      verifiedRevenuePaise: 0,
      verifiedPaymentCount: 0,
      newShopRegistrations: 0,
    });
  }

  let activeShops = 0;
  let inactiveShops = 0;
  let suspendedShops = 0;
  let newlyRegisteredInPeriod = 0;
  let trialShops = 0;
  let paidShops = 0;
  let gracePeriodShops = 0;
  let expiredShops = 0;
  let suspendedSubscriptions = 0;
  let expiringIn7DaysCount = 0;
  let expiringIn14DaysCount = 0;
  let convertedShopsCount = 0;
  let projectedActiveMrrPaise = 0;
  let earliestShopCreatedAt: Date | null = null;

  const upcomingRenewals: ComputedPlatformAnalyticsCore['upcomingRenewals'] = [];

  for (const shop of shops) {
    if (shop.status === SHOP_STATUS.ACTIVE) activeShops += 1;
    else if (shop.status === SHOP_STATUS.INACTIVE) inactiveShops += 1;
    else if (shop.status === SHOP_STATUS.SUSPENDED) suspendedShops += 1;

    if (shop.createdAt) {
      const createdAtDate = new Date(shop.createdAt);
      const createdMs = createdAtDate.getTime();
      if (
        !earliestShopCreatedAt ||
        createdMs < earliestShopCreatedAt.getTime()
      ) {
        earliestShopCreatedAt = createdAtDate;
      }
      if (createdMs >= range.startMs && createdMs < range.endExclusiveMs) {
        newlyRegisteredInPeriod += 1;
      }
      const createdIst = getIstDateParts(createdAtDate);
      const monthKey = `${createdIst.year}-${String(createdIst.month).padStart(
        2,
        '0'
      )}`;
      const bucket = monthTrendMap.get(monthKey);
      if (bucket) {
        bucket.newShopRegistrations += 1;
      }
    }

    const sub = subByShop.get(String(shop._id)) ?? null;
    if (sub?.currentPeriodStart) {
      convertedShopsCount += 1;
    }

    const derived = deriveEffectiveSubscriptionState(
      sub,
      shop.status,
      now,
      graceDays
    );

    if (derived.effectiveStatus === SUBSCRIPTION_STATUS.TRIAL) {
      trialShops += 1;
    } else if (derived.effectiveStatus === SUBSCRIPTION_STATUS.ACTIVE) {
      paidShops += 1;
    } else if (derived.effectiveStatus === SUBSCRIPTION_STATUS.GRACE_PERIOD) {
      gracePeriodShops += 1;
    } else if (derived.effectiveStatus === SUBSCRIPTION_STATUS.EXPIRED) {
      expiredShops += 1;
    } else if (derived.effectiveStatus === SUBSCRIPTION_STATUS.SUSPENDED) {
      suspendedSubscriptions += 1;
    }

    const planIdStr = sub?.planId ? String(sub.planId) : '';
    const planAcc = planIdStr ? planStatsMap.get(planIdStr) : undefined;
    if (planAcc) {
      planAcc.totalShops += 1;
      if (derived.effectiveStatus === SUBSCRIPTION_STATUS.TRIAL) {
        planAcc.trialShops += 1;
      } else if (derived.effectiveStatus === SUBSCRIPTION_STATUS.ACTIVE) {
        planAcc.paidActiveShops += 1;
      } else if (derived.effectiveStatus === SUBSCRIPTION_STATUS.GRACE_PERIOD) {
        planAcc.gracePeriodShops += 1;
      } else if (derived.effectiveStatus === SUBSCRIPTION_STATUS.EXPIRED) {
        planAcc.expiredShops += 1;
      }
    }

    const isUnexpiredPaidActive =
      shop.status === SHOP_STATUS.ACTIVE &&
      sub &&
      sub.status === SUBSCRIPTION_STATUS.ACTIVE &&
      sub.currentPeriodEnd &&
      new Date(sub.currentPeriodEnd).getTime() > now.getTime();

    if (isUnexpiredPaidActive && sub) {
      const mrrContribution = sub.monthlyPriceSnapshotPaise ?? 0;
      projectedActiveMrrPaise += mrrContribution;
      if (planAcc) {
        planAcc.projectedMrrPaise += mrrContribution;
      }
    }

    if (
      shop.status === SHOP_STATUS.ACTIVE &&
      derived.activeEndDate &&
      (derived.effectiveStatus === SUBSCRIPTION_STATUS.TRIAL ||
        derived.effectiveStatus === SUBSCRIPTION_STATUS.ACTIVE ||
        derived.effectiveStatus === SUBSCRIPTION_STATUS.GRACE_PERIOD) &&
      derived.daysRemaining <= 14
    ) {
      expiringIn14DaysCount += 1;
      if (derived.daysRemaining <= 7) {
        expiringIn7DaysCount += 1;
      }
      const plan = sub ? planById.get(String(sub.planId)) : null;
      upcomingRenewals.push({
        shopId: String(shop._id),
        shopCode: shop.shopCode,
        shopName: shop.shopName,
        ownerName: shop.ownerName,
        planName: plan?.name ?? 'Basic',
        effectiveStatus: derived.effectiveStatus,
        activeEndDate: derived.activeEndDate.toISOString(),
        daysRemaining: derived.daysRemaining,
      });
    }
  }

  upcomingRenewals.sort((a, b) => a.daysRemaining - b.daysRemaining);

  // Strictly count ONLY VERIFIED payments toward collected revenue
  let verifiedRevenueTotalPaise = 0;
  let verifiedRevenueInPeriodPaise = 0;
  let verifiedRevenueThisMonthPaise = 0;
  let verifiedPaymentCountInPeriod = 0;

  for (const p of verifiedPayments) {
    const amt = p.amountPaise ?? 0;
    verifiedRevenueTotalPaise += amt;

    const verifiedMs = p.verifiedAt ? new Date(p.verifiedAt).getTime() : null;
    const inPeriod =
      verifiedMs !== null &&
      verifiedMs >= range.startMs &&
      verifiedMs < range.endExclusiveMs;

    if (verifiedMs !== null && verifiedMs >= currentIstMonthStartMs) {
      verifiedRevenueThisMonthPaise += amt;
    }

    if (inPeriod) {
      verifiedRevenueInPeriodPaise += amt;
      verifiedPaymentCountInPeriod += 1;
    }

    if (verifiedMs !== null) {
      const verifiedIst = getIstDateParts(new Date(verifiedMs));
      const monthKey = `${verifiedIst.year}-${String(verifiedIst.month).padStart(
        2,
        '0'
      )}`;
      const bucket = monthTrendMap.get(monthKey);
      if (bucket) {
        bucket.verifiedRevenuePaise += amt;
        bucket.verifiedPaymentCount += 1;
      }
    }

    const pPlanId = p.planId ? String(p.planId) : '';
    const planAcc = pPlanId ? planStatsMap.get(pPlanId) : undefined;
    if (planAcc) {
      planAcc.verifiedRevenueTotalPaise += amt;
      planAcc.verifiedPaymentCountTotal += 1;
      if (inPeriod) {
        planAcc.verifiedRevenueInPeriodPaise += amt;
        planAcc.verifiedPaymentCountInPeriod += 1;
      }
    }
  }

  let pendingVerificationAmountPaise = 0;
  for (const p of pendingPayments) {
    pendingVerificationAmountPaise += p.amountPaise ?? 0;
  }

  const totalTrackedShopsCount = subscriptions.length;
  const conversionRatePercent =
    totalTrackedShopsCount > 0
      ? Math.round((convertedShopsCount / totalTrackedShopsCount) * 1000) / 10
      : null;

  const monthlyTrends = range.trendBuckets.map((b) => monthTrendMap.get(b.monthKey)!);
  const planRows = Array.from(planStatsMap.values());

  const core: ComputedPlatformAnalyticsCore = {
    cachedAtMs: now.getTime(),
    expiresAtMs: now.getTime() + ANALYTICS_CACHE_TTL_MS,
    range,
    earliestShopCreatedAtIso: earliestShopCreatedAt
      ? earliestShopCreatedAt.toISOString()
      : null,
    storageQuotaMb: settings?.storageQuotaMb ?? null,
    totalActiveCustomers,
    stats: {
      totalShops: shops.length,
      activeShops,
      inactiveShops,
      suspendedShops,
      trialShops,
      paidShops,
      gracePeriodShops,
      expiredShops,
    },
    business: {
      totalShops: shops.length,
      activeShops,
      inactiveShops,
      suspendedShops,
      newlyRegisteredInPeriod,
      trialSubscriptions: trialShops,
      paidSubscriptions: paidShops,
      gracePeriodSubscriptions: gracePeriodShops,
      expiredSubscriptions: expiredShops,
      suspendedSubscriptions,
      totalActiveCustomers,
      totalPausedCustomers,
      totalActiveEmployees,
      expiringIn7DaysCount,
      expiringIn14DaysCount,
      trialToPaidConversion: {
        convertedShopsCount,
        totalTrackedShopsCount,
        conversionRatePercent,
      },
      planDistribution: planRows.map((p) => ({
        planId: p.planId,
        planCode: p.planCode,
        name: p.name,
        monthlyPricePaise: p.monthlyPricePaise,
        isActive: p.isActive,
        maxCustomers: p.maxCustomers,
        maxEmployees: p.maxEmployees,
        totalShops: p.totalShops,
        trialShops: p.trialShops,
        paidActiveShops: p.paidActiveShops,
        gracePeriodShops: p.gracePeriodShops,
        expiredShops: p.expiredShops,
      })),
      monthlyRegistrations: monthlyTrends.map((t) => ({
        month: t.month,
        label: t.label,
        newShopsCount: t.newShopRegistrations,
      })),
    },
    revenue: {
      verifiedRevenueTotalPaise,
      verifiedRevenueInPeriodPaise,
      verifiedRevenueThisMonthPaise,
      verifiedPaymentCountTotal: verifiedPayments.length,
      verifiedPaymentCountInPeriod,
      pendingVerificationCount: pendingPayments.length,
      pendingVerificationAmountPaise,
      projectedActiveMrrPaise,
      projectedArrPaise: projectedActiveMrrPaise * 12,
      planWiseRevenue: planRows.map((p) => ({
        planId: p.planId,
        planCode: p.planCode,
        name: p.name,
        verifiedRevenueTotalPaise: p.verifiedRevenueTotalPaise,
        verifiedRevenueInPeriodPaise: p.verifiedRevenueInPeriodPaise,
        verifiedPaymentCountTotal: p.verifiedPaymentCountTotal,
        verifiedPaymentCountInPeriod: p.verifiedPaymentCountInPeriod,
        projectedMrrPaise: p.projectedMrrPaise,
        activePaidShopsCount: p.paidActiveShops,
      })),
      monthlyTrends,
      separationNote:
        'Platform SaaS subscription revenue only. Milk-shop customer invoices, collections, advances, and expenses are isolated per tenant and excluded.',
    },
    revenueSummary: {
      verifiedRevenueTotalPaise,
      verifiedRevenueThisMonthPaise,
      verifiedPaymentCount: verifiedPayments.length,
      pendingVerificationCount: pendingPayments.length,
      pendingVerificationAmountPaise,
      projectedActiveMonthlyRevenuePaise: projectedActiveMrrPaise,
    },
    upcomingRenewals: upcomingRenewals.slice(0, 15),
    plans: plans.map((plan) => {
      const row = planStatsMap.get(String(plan._id));
      return {
        ...plan,
        subscriberCount: row?.totalShops ?? 0,
      };
    }),
  };

  analyticsCache.set(cacheKey, core);
  return { data: core, cached: false };
}

export async function getPlatformHealthSnapshot() {
  const health = await computeHealthPayload();
  const apiMetrics = getApiRuntimeMetricsSnapshot();
  const coldStart = getColdStartSnapshot();
  const recentErrors = getRecentSanitizedErrors(15);

  return {
    service: health.payload.service,
    version: getAppVersion(),
    environment: health.payload.environment,
    status: health.payload.status,
    ready: health.ready,
    shuttingDown: health.payload.shuttingDown,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: health.payload.timestamp,
    database: {
      ...health.payload.database,
      lastError: null as string | null,
    },
    foundation: health.payload.foundation,
    coldStart,
    apiMetrics,
    recentErrors,
    monitoringScopeNote:
      'API latency, cold-start timing, and recent errors reflect in-memory process telemetry for this worker instance since last restart (not multi-day historical APM).',
  };
}

export function buildOperationalAlerts(input: {
  storage: DatabaseStorageSnapshot;
  business: ComputedPlatformAnalyticsCore['business'];
  revenue: ComputedPlatformAnalyticsCore['revenue'];
  health: Awaited<ReturnType<typeof getPlatformHealthSnapshot>>;
}): OperationalAlertItem[] {
  const alerts: OperationalAlertItem[] = [];
  const { storage, business, revenue, health } = input;

  // 1. Storage Utilization Thresholds (60%, 80%, 90%) & Availability
  if (!storage.statsAvailable || storage.quota.utilizationPercent === null) {
    alerts.push({
      id: 'storage-unavailable',
      severity: 'INFO',
      category: 'STORAGE',
      title: 'Database storage metrics unavailable',
      description:
        storage.unavailableReason ??
        'Read-only storage commands did not return metrics on this connection.',
      metricText: 'Stats unavailable',
      actionPath: '/admin/settings',
      actionLabel: 'Check Quota Config',
    });
  } else {
    const pct = storage.quota.utilizationPercent;
    if (pct >= 90) {
      alerts.push({
        id: 'storage-90',
        severity: 'CRITICAL',
        category: 'STORAGE',
        title: 'Critical database storage utilization above 90%',
        description: `Logical data + index footprint for database "${storage.databaseName}" has exceeded 90% of the configured ${storage.quota.configuredQuotaMb} MB threshold. Plan an Atlas tier upgrade promptly.`,
        metricText: `${pct.toFixed(1)}% of ${storage.quota.configuredQuotaMb} MB`,
        actionPath: '/admin/settings',
        actionLabel: 'Review Quota',
      });
    } else if (pct >= 80) {
      alerts.push({
        id: 'storage-80',
        severity: 'WARNING',
        category: 'STORAGE',
        title: 'High database storage utilization above 80%',
        description: `Logical data + index footprint for database "${storage.databaseName}" has crossed 80% of the configured ${storage.quota.configuredQuotaMb} MB threshold.`,
        metricText: `${pct.toFixed(1)}% of ${storage.quota.configuredQuotaMb} MB`,
        actionPath: '/admin/settings',
        actionLabel: 'Review Quota',
      });
    } else if (pct >= 60) {
      alerts.push({
        id: 'storage-60',
        severity: 'WARNING',
        category: 'STORAGE',
        title: 'Database storage utilization above 60%',
        description: `Logical data + index footprint for database "${storage.databaseName}" has passed 60% of the configured ${storage.quota.configuredQuotaMb} MB threshold. Monitor operational growth.`,
        metricText: `${pct.toFixed(1)}% of ${storage.quota.configuredQuotaMb} MB`,
        actionPath: '/admin/settings',
        actionLabel: 'Adjust Quota',
      });
    }
  }

  // 2. Database Connectivity & Readiness Failures
  if (!health.database.ready || health.database.state !== 'connected') {
    alerts.push({
      id: 'db-connectivity',
      severity: 'CRITICAL',
      category: 'DATABASE',
      title: 'Database connectivity degraded',
      description: `MongoDB connection state is "${health.database.state}". Verify cluster reachability.`,
      metricText: health.database.state,
      actionPath: '/admin',
      actionLabel: 'Inspect Health',
    });
  } else if (!health.database.transactionsSupported) {
    alerts.push({
      id: 'db-transactions',
      severity: 'WARNING',
      category: 'DATABASE',
      title: 'MongoDB replica set transactions unavailable',
      description:
        'Database is running without replica-set multi-document transaction support.',
      metricText: 'Standalone mode',
      actionPath: '/admin',
      actionLabel: 'Inspect Health',
    });
  }

  if (!health.ready || health.foundation.failed || health.foundation.indexIssuesCount > 0) {
    alerts.push({
      id: 'app-readiness',
      severity: 'CRITICAL',
      category: 'READINESS',
      title: 'Application readiness warning',
      description:
        health.foundation.failureReason ??
        (health.foundation.indexIssuesCount > 0
          ? `${health.foundation.indexIssuesCount} model index verification issue(s) reported during startup.`
          : 'Application readiness probe is currently reporting degraded status.'),
      metricText: health.status,
      actionPath: '/admin',
      actionLabel: 'Inspect Health',
    });
  }

  // 3. Pending UPI Payment Verifications
  if (revenue.pendingVerificationCount > 0) {
    const amtInr = (revenue.pendingVerificationAmountPaise / 100).toLocaleString(
      'en-IN',
      { minimumFractionDigits: 0, maximumFractionDigits: 2 }
    );
    alerts.push({
      id: 'pending-payments',
      severity: 'WARNING',
      category: 'PAYMENTS',
      title: `${revenue.pendingVerificationCount} SaaS payment(s) awaiting UTR verification`,
      description:
        'Pending manual UPI submissions are excluded from collected revenue until approved.',
      metricText: `₹${amtInr} pending`,
      actionPath: '/admin/subscriptions',
      actionLabel: 'Review Queue',
    });
  }

  // 4. Upcoming Subscription Expirations & Grace/Expired Shops
  if (business.expiringIn7DaysCount > 0 || business.gracePeriodSubscriptions > 0) {
    alerts.push({
      id: 'upcoming-expirations',
      severity: 'WARNING',
      category: 'SUBSCRIPTIONS',
      title: 'Upcoming subscription expirations require attention',
      description: `${business.expiringIn7DaysCount} shop(s) expiring within 7 days · ${business.gracePeriodSubscriptions} currently in 7-day grace period.`,
      metricText: `${business.expiringIn7DaysCount + business.gracePeriodSubscriptions} shop(s)`,
      actionPath: '/admin/subscriptions',
      actionLabel: 'View Subscriptions',
    });
  }

  if (business.expiredSubscriptions > 0) {
    alerts.push({
      id: 'expired-subscriptions',
      severity: 'INFO',
      category: 'SUBSCRIPTIONS',
      title: `${business.expiredSubscriptions} shop(s) on read-only EXPIRED status`,
      description:
        'Expired shops retain read access and can submit SaaS UPI renewals but cannot modify daily operations.',
      metricText: `${business.expiredSubscriptions} expired`,
      actionPath: '/admin/subscriptions',
      actionLabel: 'Manage Renewals',
    });
  }

  return alerts;
}

export async function getAdminAnalyticsOverview(options: {
  period?: AnalyticsPeriodType;
  month?: string;
  quarter?: number;
  year?: number;
  forceRefresh?: boolean;
  forceStorageRefresh?: boolean;
  now?: Date;
}) {
  const [{ data: core, cached: analyticsCached }, health] = await Promise.all([
    computePlatformAnalyticsCore({
      period: options.period,
      month: options.month,
      quarter: options.quarter,
      year: options.year,
      forceRefresh: options.forceRefresh,
      now: options.now,
    }),
    getPlatformHealthSnapshot(),
  ]);

  const storage = await getDatabaseStorageSnapshot({
    quotaMb: core.storageQuotaMb ?? undefined,
    forceRefresh: options.forceStorageRefresh,
    totalActiveCustomers: core.totalActiveCustomers,
    earliestShopCreatedAt: core.earliestShopCreatedAtIso
      ? new Date(core.earliestShopCreatedAtIso)
      : null,
    now: options.now,
  });

  const alerts = buildOperationalAlerts({
    storage,
    business: core.business,
    revenue: core.revenue,
    health,
  });

  return {
    generatedAt: (options.now ?? new Date()).toISOString(),
    cache: {
      analyticsCached,
      analyticsCachedAt: new Date(core.cachedAtMs).toISOString(),
      analyticsExpiresAt: new Date(core.expiresAtMs).toISOString(),
      storageCached: storage.cache.cached,
      storageCachedAt: storage.cache.cachedAt,
      storageExpiresAt: storage.cache.expiresAt,
    },
    range: {
      period: core.range.period,
      label: core.range.label,
      timezone: core.range.timezone,
      startIso: core.range.startIso,
      endExclusiveIso: core.range.endExclusiveIso,
    },
    stats: core.stats,
    revenueSummary: core.revenueSummary,
    upcomingRenewals: core.upcomingRenewals,
    plans: core.plans,
    business: core.business,
    revenue: core.revenue,
    storage,
    health,
    alerts,
  };
}
