import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  History,
  Layers,
  Mail,
  Phone,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { shopApi } from '../../services/shopApi';
import type {
  ModuleRuntimeStatus,
  PlatformModule,
  ShopPlanOption,
  SubscriptionQuotation,
} from '../../types/api';
import { formatIstDate, formatPaiseToInr } from '../../utils/formatters';
import {
  ALL_PLATFORM_MODULES,
  deduplicateClientModules,
  getModuleStatusBadgeTone,
} from '../../utils/moduleEntitlements';

function getTodayIstString(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function ShopSubscriptionPage() {
  const { t } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();
  const configuratorRef = useRef<HTMLDivElement | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['shop-subscription'],
    queryFn: () => shopApi.getSubscription(),
  });

  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [selectedModules, setSelectedModules] = useState<PlatformModule[]>([
    'DELIVERY',
  ]);
  const [modulesInitialized, setModulesInitialized] = useState(false);
  const [billingMonths, setBillingMonths] = useState<number>(1);
  const [utrReference, setUtrReference] = useState('');
  const [paidDate, setPaidDate] = useState(getTodayIstString);
  const [notes, setNotes] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [isStaleQuote, setIsStaleQuote] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Simplified UX: secondary sections collapsed by default
  const [showBreakdownAndUsage, setShowBreakdownAndUsage] = useState(false);
  const [showUpgradeConfigurator, setShowUpgradeConfigurator] = useState(false);
  const [showHistorySection, setShowHistorySection] = useState(false);

  useEffect(() => {
    if (!data) return;

    if (
      !selectedPlanId ||
      !data.availablePlans.some((p) => p._id === selectedPlanId)
    ) {
      const currentPlanId =
        typeof data.subscription?.planId === 'object' && data.subscription?.planId
          ? data.subscription.planId._id
          : typeof data.subscription?.planId === 'string'
          ? data.subscription.planId
          : '';
      const fallbackId = currentPlanId || data.availablePlans[0]?._id || '';
      if (fallbackId) {
        setSelectedPlanId(fallbackId);
      }
    }

    if (!modulesInitialized) {
      const activeMods = data.moduleEntitlements?.activeModules;
      if (activeMods && activeMods.length > 0) {
        setSelectedModules(deduplicateClientModules(activeMods));
      }
      setModulesInitialized(true);
    }
  }, [data, selectedPlanId, modulesInitialized]);

  const selectedPlan =
    data?.availablePlans.find((p) => p._id === selectedPlanId) ??
    data?.availablePlans[0] ??
    null;

  const selectableModulesForPlan = useMemo(() => {
    if (!selectedPlan) return ALL_PLATFORM_MODULES;
    const planAvail =
      selectedPlan.availableModules && selectedPlan.availableModules.length > 0
        ? selectedPlan.availableModules
        : selectedPlan.includedModules ?? ALL_PLATFORM_MODULES;
    const currentComp = data?.moduleEntitlements
      ? ALL_PLATFORM_MODULES.filter(
          (m) =>
            data.moduleEntitlements!.modules[m]?.entitled &&
            (data.moduleEntitlements!.modules[m]?.isComplimentary ||
              data.moduleEntitlements!.activeModules.includes(m))
        )
      : [];
    return deduplicateClientModules([...planAvail, ...currentComp]);
  }, [selectedPlan, data?.moduleEntitlements]);

  useEffect(() => {
    if (!selectedPlan || selectableModulesForPlan.length === 0) return;
    setSelectedModules((prev) => {
      const filtered = prev.filter((m) =>
        selectableModulesForPlan.includes(m)
      );
      if (filtered.length > 0) return filtered;
      const fallback =
        selectedPlan.includedModules?.filter((m) =>
          selectableModulesForPlan.includes(m)
        ) ?? [];
      return fallback.length > 0 ? fallback : [selectableModulesForPlan[0]];
    });
  }, [selectedPlan, selectableModulesForPlan]);

  // Live server-authoritative quotation query when configurator is open
  const quoteQuery = useQuery<SubscriptionQuotation>({
    queryKey: [
      'shop-subscription-quote',
      selectedPlan?._id ?? '',
      selectedModules.join(','),
      billingMonths,
    ],
    enabled:
      Boolean(data) &&
      Boolean(selectedPlan?._id) &&
      selectedModules.length > 0 &&
      showUpgradeConfigurator,
    queryFn: () =>
      shopApi.quoteSubscription({
        planId: selectedPlan!._id,
        selectedModules,
        billingMonths,
      }),
    staleTime: 60 * 1000,
  });

  const activeQuote = quoteQuery.data ?? null;
  const totalPayablePaise =
    activeQuote?.totalPayablePaise ??
    (selectedPlan ? selectedPlan.effectiveMonthlyPricePaise * billingMonths : 0);

  function handleSelectPlanCard(plan: ShopPlanOption) {
    setSelectedPlanId(plan._id);
    setIsStaleQuote(false);
    setSubmitFeedback(null);
  }

  function handleToggleModule(mod: PlatformModule) {
    setIsStaleQuote(false);
    setSubmitFeedback(null);
    setSelectedModules((prev) => {
      const exists = prev.includes(mod);
      if (exists && prev.length <= 1) {
        return prev;
      }
      return exists
        ? prev.filter((m) => m !== mod)
        : deduplicateClientModules([...prev, mod]);
    });
  }

  function getPlanChangeLabel(plan: ShopPlanOption): string {
    if (plan.isCurrentPlan) return t('shop:subscription.plans.currentPlanBadge');
    if (plan.requestType === 'UPGRADE') {
      return t('shop:subscription.plans.upgradeBadge');
    }
    if (plan.requestType === 'DOWNGRADE') {
      return t('shop:subscription.plans.downgradeBadge');
    }
    return t('shop:subscription.plans.switchBadge');
  }

  const submitPaymentMutation = useMutation({
    mutationFn: () => {
      if (!selectedPlan) {
        throw new Error(t('shop:subscription.upiPayment.selectPlanError'));
      }
      const key = `saas-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      return shopApi.submitSubscriptionPayment({
        planId: selectedPlan._id,
        selectedModules,
        billingMonths,
        utrReference: utrReference.trim(),
        paidDate: paidDate.trim() || undefined,
        notes: notes.trim() || undefined,
        idempotencyKey: key,
        quotationToken: activeQuote?.quotationToken,
        expectedPricingVersion: activeQuote?.pricingVersion,
        expectedTotalPaise: activeQuote?.totalPayablePaise,
      });
    },
    onSuccess: (result) => {
      setUtrReference('');
      setNotes('');
      setIsStaleQuote(false);
      setSubmitFeedback({
        type: 'success',
        message: result.idempotentReplay
          ? t('shop:subscription.upiPayment.replaySuccess')
          : t('shop:subscription.upiPayment.submitSuccess'),
      });
      void queryClient.invalidateQueries({ queryKey: ['shop-subscription'] });
      void queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] });
      void queryClient.invalidateQueries({
        queryKey: ['shop-subscription-quote'],
      });
    },
    onError: (err) => {
      if (
        err instanceof ApiClientError &&
        err.code === 'STALE_SUBSCRIPTION_QUOTATION'
      ) {
        setIsStaleQuote(true);
      }
      setSubmitFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError || err instanceof Error
            ? err.message
            : t('shop:subscription.upiPayment.submitError'),
      });
    },
  });

  async function handleCopyUpiId(upiId: string) {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts; ignore silently
    }
  }

  function handlePaymentSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitFeedback(null);
    submitPaymentMutation.mutate();
  }

  function handleOpenUpgradeConfigurator() {
    setShowUpgradeConfigurator(true);
    setTimeout(() => {
      configuratorRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  }

  const customerPercent = data
    ? Math.min(
        100,
        Math.round(
          (data.usage.activeOrPausedCustomers /
            Math.max(1, data.usage.customerLimit)) *
            100
        )
      )
    : 0;
  const employeePercent = data
    ? Math.min(
        100,
        Math.round(
          (data.usage.activeEmployees / Math.max(1, data.usage.employeeLimit)) *
            100
        )
      )
    : 0;

  const isSuspended =
    data?.subscriptionState.effectiveStatus === 'SUSPENDED';
  const pendingPaymentsCount =
    data?.paymentHistory.filter((p) => p.status === 'PENDING_VERIFICATION')
      .length ?? 0;
  const latestPayment = data?.paymentHistory?.[0] ?? null;
  const activeModules = data?.moduleEntitlements?.activeModules ?? ['DELIVERY'];
  const upcomingModules = data?.moduleEntitlements?.upcomingModules ?? [];
  const expiringModules = useMemo(() => {
    if (!data?.moduleEntitlements) return [];
    return activeModules
      .map((mod) => ({
        module: mod,
        expiresAt: data.moduleEntitlements!.modules[mod]?.expiresAt ?? null,
      }))
      .filter((item): item is { module: PlatformModule; expiresAt: string } =>
        Boolean(item.expiresAt)
      );
  }, [activeModules, data?.moduleEntitlements]);
  const currentMonthlyAmountPaise =
    data?.currentPricingBreakdown?.netMonthlyPaise ??
    data?.subscription?.monthlyPriceSnapshotPaise ??
    0;

  function getModuleBadgeClass(status: ModuleRuntimeStatus): string {
    switch (getModuleStatusBadgeTone(status)) {
      case 'emerald':
        return 'border-emerald-200 bg-emerald-50 text-emerald-800';
      case 'sky':
        return 'border-sky-200 bg-sky-50 text-sky-800';
      case 'amber':
        return 'border-amber-200 bg-amber-50 text-amber-800';
      case 'red':
        return 'border-red-200 bg-red-50 text-red-800';
      default:
        return 'border-slate-200 bg-slate-100 text-slate-600';
    }
  }

  return (
    <AppShell title={t('shop:subscription.pageTitle')}>
      {isLoading && <LoadingState label={t('shop:subscription.loadingLabel')} />}

      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex flex-wrap items-center justify-between gap-3">
          <span>
            {error instanceof Error
              ? error.message
              : t('shop:subscription.loadError')}
          </span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="min-h-[36px] rounded-xl border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
          >
            {t('common:actions.retry')}
          </button>
        </div>
      )}

      {data && (
        <div className="max-w-5xl space-y-5">
          {/* Expiry / Grace / Suspended Alert Banner */}
          {(data.subscriptionState.renewalRequired ||
            data.subscriptionState.isReadOnly) && (
            <div
              className={`rounded-2xl border p-4 text-sm flex items-start gap-3 ${
                data.subscriptionState.isReadOnly
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
              role="alert"
            >
              <AlertTriangle
                className="h-5 w-5 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">
                  {data.subscriptionState.effectiveStatus === 'SUSPENDED'
                    ? t('shop:subscription.banners.suspendedTitle')
                    : data.subscriptionState.effectiveStatus === 'EXPIRED'
                    ? t('shop:subscription.banners.expiredTitle')
                    : data.subscriptionState.effectiveStatus === 'GRACE_PERIOD'
                    ? t('shop:subscription.banners.graceTitle', {
                        days: data.subscriptionState.graceDaysRemaining,
                      })
                    : t('shop:subscription.banners.renewalTitle', {
                        days: data.subscriptionState.daysRemaining,
                      })}
                </p>
                <p className="mt-0.5 text-xs opacity-90">
                  {data.subscriptionState.effectiveStatus === 'EXPIRED'
                    ? t('shop:subscription.banners.expiredHint')
                    : data.subscriptionState.reason}
                </p>
              </div>
            </div>
          )}

          {/* SIMPLIFIED PRIMARY SUMMARY CARD (Current Plan, Included Modules, Monthly Amount, Renewal Date, Payment Status, Upgrade/Renew) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {t('shop:subscription.overview.currentPlanLabel')}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-bold text-slate-900">
                    {t('shop:subscription.overview.planHeading', {
                      name: data.subscription?.planId?.name ?? 'Basic',
                    })}
                  </h2>
                  <StatusText status={data.subscriptionState.effectiveStatus} />
                </div>
              </div>

              <button
                type="button"
                onClick={handleOpenUpgradeConfigurator}
                disabled={isSuspended}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
              >
                <ArrowDownUp className="h-4 w-4" aria-hidden="true" />
                <span>{t('shop:subscription.overview.upgradeOrRenewBtn')}</span>
              </button>
            </div>

            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* Included Modules */}
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <dt className="text-xs font-medium text-slate-500">
                  {t('shop:subscription.overview.includedModulesLabel')}
                </dt>
                <dd className="mt-1.5 space-y-1.5">
                  <div className="flex flex-wrap gap-1.5">
                    {activeModules.map((mod) => {
                      const isComp =
                        data.moduleEntitlements?.modules[mod]?.isComplimentary;
                      return (
                        <span
                          key={mod}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${
                            isComp
                              ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                              : 'border-teal-700/25 bg-white text-slate-800'
                          }`}
                        >
                          {isComp && (
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>{t(`shop:modules.names.${mod}`)}</span>
                        </span>
                      );
                    })}
                  </div>
                  {upcomingModules.length > 0 && (
                    <p className="text-[11px] font-medium text-sky-800">
                      {t('shop:subscription.overview.scheduledModulesNote', {
                        modules: upcomingModules
                          .map((m) => t(`shop:modules.names.${m}`))
                          .join(', '),
                        date: formatIstDate(
                          data.moduleEntitlements?.modules[upcomingModules[0]]
                            ?.upcomingEntitlement?.effectiveFrom ??
                            data.subscriptionState.activeEndDate
                        ),
                      })}
                    </p>
                  )}
                  {expiringModules.length > 0 && (
                    <p className="text-[11px] font-medium text-amber-800">
                      {t('shop:subscription.overview.endingModulesNote', {
                        modules: expiringModules
                          .map((item) => t(`shop:modules.names.${item.module}`))
                          .join(', '),
                        date: formatIstDate(expiringModules[0].expiresAt),
                      })}
                    </p>
                  )}
                </dd>
              </div>

              {/* Monthly Subscription Amount */}
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <dt className="text-xs font-medium text-slate-500">
                  {t('shop:subscription.overview.monthlyAmountLabel')}
                </dt>
                <dd className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {formatPaiseToInr(currentMonthlyAmountPaise)}
                  <span className="text-xs font-normal text-slate-500">
                    {' '}
                    {t('shop:subscription.overview.perMonth')}
                  </span>
                </dd>
              </div>

              {/* Renewal Date */}
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <dt className="text-xs font-medium text-slate-500">
                  {t('shop:subscription.overview.renewalDateLabel')}
                </dt>
                <dd className="mt-1.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
                  {formatIstDate(data.subscriptionState.activeEndDate)}
                </dd>
              </div>

              {/* Payment Status */}
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <dt className="text-xs font-medium text-slate-500">
                  {t('shop:subscription.overview.paymentStatusLabel')}
                </dt>
                <dd className="mt-1.5 text-xs font-semibold text-slate-900">
                  {pendingPaymentsCount > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-900">
                      {t('shop:subscription.overview.pendingPaymentsCount', {
                        count: pendingPaymentsCount,
                      })}
                    </span>
                  ) : latestPayment ? (
                    <StatusText status={latestPayment.status} />
                  ) : data.subscriptionState.effectiveStatus === 'TRIAL' ? (
                    <span className="text-sky-700">
                      {t('shop:subscription.overview.freeTrialStatus')}
                    </span>
                  ) : (
                    <span className="text-slate-600">
                      {t('shop:subscription.overview.noPendingPayments')}
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </section>

          {/* COLLAPSIBLE SECTION 1: Detailed Pricing Breakdown, Module Entitlements & Plan Usage */}
          <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <button
              type="button"
              aria-expanded={showBreakdownAndUsage}
              onClick={() => setShowBreakdownAndUsage((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50 cursor-pointer"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {t('shop:subscription.sections.breakdownUsageTitle')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('shop:subscription.sections.breakdownUsageSubtitle')}
                </p>
              </div>
              {showBreakdownAndUsage ? (
                <ChevronUp className="h-4 w-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
              )}
            </button>

            {showBreakdownAndUsage && (
              <div className="border-t border-slate-100 p-5 sm:p-6 space-y-6">
                {/* Current Rate Breakdown & Dates */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-6 space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {t('shop:subscription.sections.currentPricingDetails')}
                    </h4>

                    {data.currentPricingBreakdown && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs">
                        {data.currentPricingBreakdown.moduleCharges.map((line) => (
                          <div
                            key={`curr-${line.module}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-slate-700">
                              {t(`shop:modules.names.${line.module}`)}
                              {line.isComplimentary && (
                                <span className="ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-800">
                                  {t('shop:subscription.modules.complimentaryBadge')}
                                </span>
                              )}
                            </span>
                            <span className="font-mono font-semibold text-slate-900 tabular-nums">
                              {formatPaiseToInr(line.chargedPaise)}
                            </span>
                          </div>
                        ))}
                        {data.currentPricingBreakdown.discountPaise > 0 && (
                          <div className="flex items-center justify-between gap-2 text-emerald-700 font-medium">
                            <span>
                              {data.currentPricingBreakdown.discountLabel ||
                                t('shop:subscription.quote.bundleDiscount')}
                            </span>
                            <span className="font-mono tabular-nums">
                              -{formatPaiseToInr(data.currentPricingBreakdown.discountPaise)}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2 font-semibold text-slate-900">
                          <span>{t('shop:subscription.quote.netMonthlyLabel')}</span>
                          <span className="font-mono tabular-nums">
                            {formatPaiseToInr(currentMonthlyAmountPaise)}
                          </span>
                        </div>
                        {data.currentPricingBreakdown.isLegacyRatePreserved && (
                          <p className="text-[11px] font-medium text-teal-800">
                            {t('shop:subscription.plans.preservedRateNote', {
                              rate: formatPaiseToInr(
                                data.currentPricingBreakdown.listMonthlyPaise
                              ),
                            })}
                          </p>
                        )}
                      </div>
                    )}

                    <dl className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 p-3.5 text-xs">
                      <div>
                        <dt className="text-slate-500">
                          {t('shop:subscription.overview.trialStarted')}
                        </dt>
                        <dd className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
                          {formatIstDate(data.subscription?.trialStartedAt)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">
                          {data.subscriptionState.effectiveStatus === 'ACTIVE' ||
                          data.subscription?.currentPeriodEnd
                            ? t('shop:subscription.overview.currentPeriodEnds')
                            : t('shop:subscription.overview.trialEnds')}
                        </dt>
                        <dd className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
                          {formatIstDate(data.subscriptionState.activeEndDate)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">
                          {t('shop:subscription.overview.gracePeriodEnds')}
                        </dt>
                        <dd className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
                          {formatIstDate(data.subscriptionState.gracePeriodEndsAt)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Plan Usage & Capacity */}
                  <div className="lg:col-span-6 space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {t('shop:subscription.capacity.heading')}
                    </h4>

                    <div className="rounded-xl bg-slate-50 p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-600">
                          {t('shop:subscription.capacity.customersLabel')}
                        </span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {data.usage.activeOrPausedCustomers} /{' '}
                          {data.usage.customerLimit}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full transition-all ${
                            data.usage.isOverCustomerLimit
                              ? 'bg-red-600'
                              : customerPercent >= 90
                              ? 'bg-amber-600'
                              : 'bg-teal-700'
                          }`}
                          style={{ width: `${customerPercent}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-500">
                        {data.usage.isOverCustomerLimit
                          ? t('shop:subscription.capacity.overCustomerLimit')
                          : t('shop:subscription.capacity.remainingCustomers', {
                              count: data.usage.remainingCustomerSlots,
                            })}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-600">
                          {t('shop:subscription.capacity.employeesLabel')}
                        </span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {data.usage.activeEmployees} / {data.usage.employeeLimit}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full transition-all ${
                            data.usage.isOverEmployeeLimit
                              ? 'bg-red-600'
                              : employeePercent >= 90
                              ? 'bg-amber-600'
                              : 'bg-teal-700'
                          }`}
                          style={{ width: `${employeePercent}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-500">
                        {data.usage.isOverEmployeeLimit
                          ? t('shop:subscription.capacity.overEmployeeLimit')
                          : t('shop:subscription.capacity.remainingEmployees', {
                              count: data.usage.remainingEmployeeSlots,
                            })}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Detailed Platform Module Entitlement Cards */}
                {data.moduleEntitlements && (
                  <div className="space-y-3 border-t border-slate-100 pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Layers
                          className="h-4 w-4 text-teal-700"
                          aria-hidden="true"
                        />
                        <h4 className="text-sm font-semibold text-slate-900">
                          {t('shop:subscription.modules.heading')}
                        </h4>
                      </div>
                      {data.moduleEntitlements.isLegacyDefault && (
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                          {t('shop:subscription.modules.legacyDefaultBadge')}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                      {ALL_PLATFORM_MODULES.map((mod) => {
                        const modState = data.moduleEntitlements!.modules[mod];
                        const runtimeStatus = modState.entitlementStatus;
                        return (
                          <div
                            key={mod}
                            className={`rounded-xl border p-4 space-y-2 ${
                              modState.entitled
                                ? 'border-teal-700/25 bg-teal-50/20'
                                : 'border-slate-200 bg-slate-50/70'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-slate-900">
                                {t(`shop:modules.names.${mod}`)}
                              </span>
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getModuleBadgeClass(
                                  runtimeStatus
                                )}`}
                              >
                                {t(`shop:modules.statuses.${runtimeStatus}`)}
                              </span>
                            </div>

                            {modState.isComplimentary && (
                              <div className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                                <Sparkles className="h-3 w-3" aria-hidden="true" />
                                <span>
                                  {t('shop:subscription.modules.complimentaryBadge')}
                                </span>
                              </div>
                            )}

                            <dl className="space-y-1 text-xs text-slate-600">
                              {modState.source && (
                                <div className="flex items-center justify-between gap-2">
                                  <dt>{t('shop:subscription.modules.sourceLabel')}</dt>
                                  <dd className="font-medium text-slate-800">
                                    {t(`shop:modules.sources.${modState.source}`, {
                                      defaultValue: modState.source,
                                    })}
                                  </dd>
                                </div>
                              )}
                              {modState.effectiveFrom && (
                                <div className="flex items-center justify-between gap-2">
                                  <dt>
                                    {t('shop:subscription.modules.effectiveFromLabel')}
                                  </dt>
                                  <dd className="font-mono text-slate-800 tabular-nums">
                                    {formatIstDate(modState.effectiveFrom)}
                                  </dd>
                                </div>
                              )}
                              {modState.expiresAt && (
                                <div className="flex items-center justify-between gap-2">
                                  <dt>
                                    {t('shop:subscription.modules.expiresAtLabel')}
                                  </dt>
                                  <dd className="font-mono text-slate-800 tabular-nums">
                                    {formatIstDate(modState.expiresAt)}
                                  </dd>
                                </div>
                              )}
                            </dl>

                            {modState.upcomingEntitlement && (
                              <p className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] text-sky-900">
                                {t('shop:subscription.modules.upcomingNotice', {
                                  date: formatIstDate(
                                    modState.upcomingEntitlement.effectiveFrom
                                  ),
                                })}
                              </p>
                            )}

                            {modState.reason && (
                              <p className="text-[11px] text-slate-600">
                                {modState.reason}
                              </p>
                            )}

                            {!modState.entitled && modState.blockingReason && (
                              <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                                {modState.blockingReason}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                      {t('shop:subscription.modules.continuityNote')}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* COLLAPSIBLE SECTION 2: Upgrade, Modules Configurator & Manual UPI Payment */}
          <section
            ref={configuratorRef}
            className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
          >
            <button
              type="button"
              aria-expanded={showUpgradeConfigurator}
              onClick={() => setShowUpgradeConfigurator((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50 cursor-pointer"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {t('shop:subscription.plans.heading')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('shop:subscription.plans.subtitle')}
                </p>
              </div>
              {showUpgradeConfigurator ? (
                <ChevronUp className="h-4 w-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
              )}
            </button>

            {showUpgradeConfigurator && (
              <div className="border-t border-slate-100 p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-700">
                      {t('shop:subscription.quote.stepSelectPlanAndModules')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="billing-months"
                      className="text-xs font-medium text-slate-600"
                    >
                      {t('shop:subscription.plans.durationLabel')}
                    </label>
                    <select
                      id="billing-months"
                      value={billingMonths}
                      onChange={(e) => {
                        setBillingMonths(Number(e.target.value));
                        setIsStaleQuote(false);
                      }}
                      className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    >
                      <option value={1}>
                        {t('shop:subscription.plans.monthsOption', { count: 1 })}
                      </option>
                      <option value={3}>
                        {t('shop:subscription.plans.monthsOption', { count: 3 })}
                      </option>
                      <option value={6}>
                        {t('shop:subscription.plans.monthsOption', { count: 6 })}
                      </option>
                      <option value={12}>
                        {t('shop:subscription.plans.monthsOption', { count: 12 })}
                      </option>
                    </select>
                  </div>
                </div>

                {/* Plan Tier Cards */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {data.availablePlans.map((plan) => {
                    const isSelected = selectedPlan?._id === plan._id;
                    const hasDowngradeUsageWarning =
                      !plan.isCurrentPlan &&
                      (plan.wouldExceedCustomers || plan.wouldExceedEmployees);

                    return (
                      <button
                        key={plan._id}
                        type="button"
                        onClick={() => handleSelectPlanCard(plan)}
                        className={`text-left rounded-2xl border p-4 transition-colors cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-teal-700 bg-teal-50/40 ring-2 ring-teal-700/20'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-bold text-slate-900">
                              {plan.name}
                            </h4>
                            <span
                              className={`text-xs font-semibold ${
                                plan.isCurrentPlan
                                  ? 'text-teal-700'
                                  : plan.requestType === 'UPGRADE'
                                  ? 'text-sky-700'
                                  : 'text-slate-600'
                              }`}
                            >
                              {getPlanChangeLabel(plan)}
                            </span>
                          </div>

                          <p className="mt-2 font-mono text-xl font-bold text-slate-900 tabular-nums">
                            {formatPaiseToInr(plan.effectiveMonthlyPricePaise)}
                            <span className="text-xs font-normal text-slate-500">
                              {' '}
                              {t('shop:subscription.plans.perMoShort')}
                            </span>
                          </p>

                          <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-700 tabular-nums">
                            <p>
                              {t('shop:subscription.plans.customersQuotaLabel')}{' '}
                              <span className="font-semibold">
                                {plan.maxCustomers.toLocaleString('en-IN')}
                              </span>
                            </p>
                            <p>
                              {t('shop:subscription.plans.employeesQuotaLabel')}{' '}
                              <span className="font-semibold">
                                {plan.maxEmployees}
                              </span>
                            </p>
                          </div>

                          {hasDowngradeUsageWarning && (
                            <p className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
                              {t('shop:subscription.plans.downgradeWarning')}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 pt-2 text-xs font-semibold text-teal-800">
                          {isSelected
                            ? t('shop:subscription.plans.selectedForPayment')
                            : t('shop:subscription.plans.selectPlan')}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Module Selection Checkboxes */}
                {selectedPlan && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-800">
                        {t('shop:subscription.quote.selectModulesHeading')}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {t('shop:subscription.quote.selectModulesHint')}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {ALL_PLATFORM_MODULES.map((mod) => {
                        const allowedOnPlan =
                          selectableModulesForPlan.includes(mod);
                        const checked = selectedModules.includes(mod);
                        const isLast = checked && selectedModules.length <= 1;
                        const isComp =
                          data.moduleEntitlements?.modules[mod]?.entitled &&
                          data.moduleEntitlements?.modules[mod]?.isComplimentary;

                        return (
                          <label
                            key={`sel-${mod}`}
                            className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${
                              !allowedOnPlan
                                ? 'border-slate-200 bg-slate-100/70 opacity-60 cursor-not-allowed'
                                : checked
                                ? 'border-teal-700 bg-white cursor-pointer'
                                : 'border-slate-200 bg-white hover:border-slate-300 cursor-pointer'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!allowedOnPlan || isLast}
                              onChange={() => handleToggleModule(mod)}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900">
                                {t(`shop:modules.names.${mod}`)}
                              </div>
                              {isComp && (
                                <span className="mt-1 inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-800">
                                  <Sparkles className="h-2.5 w-2.5" />
                                  {t('shop:subscription.modules.complimentaryBadge')}
                                </span>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Server-Authoritative Quotation Breakdown */}
                <div className="rounded-2xl border border-teal-700/25 bg-teal-50/30 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">
                      {t('shop:subscription.quote.previewTitle')}
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setIsStaleQuote(false);
                        void quoteQuery.refetch();
                      }}
                      disabled={quoteQuery.isFetching}
                      className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          quoteQuery.isFetching ? 'animate-spin' : ''
                        }`}
                      />
                      <span>{t('shop:subscription.quote.refreshBtn')}</span>
                    </button>
                  </div>

                  {quoteQuery.isLoading ? (
                    <p className="text-xs text-slate-600">
                      {t('shop:subscription.quote.calculating')}
                    </p>
                  ) : quoteQuery.isError ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                      {quoteQuery.error instanceof Error
                        ? quoteQuery.error.message
                        : t('shop:subscription.quote.loadError')}
                    </div>
                  ) : activeQuote ? (
                    <div className="space-y-2.5 text-xs">
                      <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5">
                        {activeQuote.moduleCharges.map((line) => (
                          <div
                            key={`line-${line.module}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-slate-700">
                              {t(`shop:modules.names.${line.module}`)}
                              {line.isComplimentary && (
                                <span className="ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800">
                                  {t('shop:subscription.modules.complimentaryBadge')}
                                </span>
                              )}
                            </span>
                            <span className="font-mono font-semibold text-slate-900 tabular-nums">
                              {line.configured === false
                                ? t('shop:subscription.quote.unconfiguredShort')
                                : formatPaiseToInr(line.chargedPaise)}
                            </span>
                          </div>
                        ))}

                        {activeQuote.discountPaise > 0 && (
                          <div className="flex items-center justify-between gap-2 text-emerald-700 font-medium">
                            <span>
                              {activeQuote.discountLabel ||
                                t('shop:subscription.quote.bundleDiscount')}
                            </span>
                            <span className="font-mono tabular-nums">
                              -{formatPaiseToInr(activeQuote.discountPaise)}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 font-semibold text-slate-900">
                          <span>{t('shop:subscription.quote.netMonthlyLabel')}</span>
                          <span className="font-mono tabular-nums">
                            {formatPaiseToInr(activeQuote.netMonthlyPaise)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 font-bold text-teal-900 text-sm">
                          <span>
                            {t('shop:subscription.quote.totalPayableLabel', {
                              months: activeQuote.billingMonths,
                            })}
                          </span>
                          <span className="font-mono tabular-nums">
                            {formatPaiseToInr(activeQuote.totalPayablePaise)}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-[11px] text-slate-600">
                        <div>
                          {t('shop:subscription.quote.effectiveDateLabel')}:{' '}
                          <span className="font-mono font-semibold text-slate-800">
                            {formatIstDate(activeQuote.effectiveDate)}
                          </span>
                        </div>
                        <div className="sm:text-right">
                          {t('shop:subscription.quote.nextRenewalLabel')}:{' '}
                          <span className="font-mono font-semibold text-slate-800">
                            {formatIstDate(activeQuote.nextRenewalDate)}
                          </span>
                        </div>
                      </div>

                      {activeQuote.isLegacyRatePreserved && (
                        <p className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-[11px] font-medium text-teal-900">
                          {t('shop:subscription.plans.preservedRateNote', {
                            rate: formatPaiseToInr(activeQuote.listMonthlyPaise),
                          })}
                        </p>
                      )}

                      {activeQuote.midCycleUpgrade.isMidCycle && (
                        <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] text-sky-900">
                          {t('shop:subscription.quote.midCycleNotice')}
                        </p>
                      )}

                      {!activeQuote.isSelfServePurchasable && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                          {t('shop:subscription.quote.unconfiguredModuleNotice', {
                            modules: activeQuote.unconfiguredModules
                              .map((m) => t(`shop:modules.names.${m}`))
                              .join(', '),
                          })}
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>

                {/* Manual UPI Payment & UTR Submission */}
                {!isSuspended &&
                data.platformUpi.isConfigured &&
                selectedPlan &&
                activeQuote?.isSelfServePurchasable ? (
                  <div className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-5 lg:grid-cols-12">
                    <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-4">
                      <div className="flex items-center gap-2">
                        <QrCode
                          className="h-4 w-4 text-teal-700"
                          aria-hidden="true"
                        />
                        <h4 className="text-sm font-semibold text-slate-900">
                          {t('shop:subscription.upiPayment.payViaPlatformUpi')}
                        </h4>
                      </div>

                      {data.platformUpi.qrDataUrl && (
                        <div className="flex justify-center rounded-xl border border-slate-200 bg-white p-3">
                          <img
                            src={data.platformUpi.qrDataUrl}
                            alt={t('shop:subscription.upiPayment.qrAlt')}
                            className="h-44 w-44 object-contain"
                          />
                        </div>
                      )}

                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-white p-3 border border-slate-200">
                          <div className="min-w-0">
                            <p className="text-slate-500">
                              {t('shop:subscription.upiPayment.platformUpiIdLabel')}
                            </p>
                            <p className="font-mono font-semibold text-slate-900 truncate">
                              {data.platformUpi.upiId}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              data.platformUpi.upiId &&
                              handleCopyUpiId(data.platformUpi.upiId)
                            }
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                          >
                            {copiedUpi ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-700" />
                                <span>
                                  {t('shop:subscription.upiPayment.copiedBtn')}
                                </span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>
                                  {t('shop:subscription.upiPayment.copyBtn')}
                                </span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between rounded-xl bg-white p-3 border border-slate-200">
                          <span className="text-slate-500">
                            {t('shop:subscription.upiPayment.payeeNameLabel')}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {data.platformUpi.payeeName}
                          </span>
                        </div>

                        {data.platformUpi.upiPaymentUri &&
                          data.platformUpi.upiPaymentUri.startsWith('upi://pay?') && (
                            <a
                              href={data.platformUpi.upiPaymentUri}
                              className="flex min-h-[40px] w-full items-center justify-center rounded-xl border border-teal-700 bg-white px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                            >
                              {t('shop:subscription.upiPayment.openUpiAppBtn')}
                            </a>
                          )}

                        <div className="flex items-center justify-between rounded-xl bg-teal-50 p-3 border border-teal-200">
                          <span className="font-medium text-teal-900">
                            {t('shop:subscription.upiPayment.exactAmountLabel', {
                              months: billingMonths,
                              plan: selectedPlan.name,
                            })}
                          </span>
                          <span className="font-mono text-base font-bold text-teal-900 tabular-nums">
                            {formatPaiseToInr(totalPayablePaise)}
                          </span>
                        </div>

                        {data.platformUpi.instructions && (
                          <p className="text-slate-600 leading-relaxed">
                            {data.platformUpi.instructions}
                          </p>
                        )}
                      </div>
                    </div>

                    <form
                      onSubmit={handlePaymentSubmit}
                      className="lg:col-span-7 space-y-4"
                    >
                      <div className="flex items-center gap-2">
                        <CreditCard
                          className="h-4 w-4 text-teal-700"
                          aria-hidden="true"
                        />
                        <h4 className="text-sm font-semibold text-slate-900">
                          {t('shop:subscription.upiPayment.submitUtrHeading')}
                        </h4>
                      </div>

                      <p className="text-xs text-slate-600">
                        {t('shop:subscription.upiPayment.submitUtrIntroPrefix')}
                        <span className="font-semibold text-slate-900">
                          {formatPaiseToInr(totalPayablePaise)}
                        </span>
                        {t('shop:subscription.upiPayment.submitUtrIntroSuffix')}
                      </p>

                      {submitFeedback && (
                        <div
                          className={`rounded-xl border p-3 text-xs flex flex-wrap items-start justify-between gap-2 ${
                            submitFeedback.type === 'success'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                              : 'border-red-200 bg-red-50 text-red-800'
                          }`}
                          role="status"
                        >
                          <div className="flex items-start gap-2">
                            {submitFeedback.type === 'success' ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                            ) : (
                              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                            )}
                            <span>{submitFeedback.message}</span>
                          </div>
                          {isStaleQuote && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsStaleQuote(false);
                                setSubmitFeedback(null);
                                void quoteQuery.refetch();
                              }}
                              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-800 hover:bg-red-50 cursor-pointer"
                            >
                              <RefreshCw className="h-3 w-3" />
                              <span>{t('shop:subscription.quote.refreshBtn')}</span>
                            </button>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="saas-utr-input"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            {t('shop:subscription.upiPayment.utrInputLabel')}
                          </label>
                          <input
                            id="saas-utr-input"
                            type="text"
                            required
                            minLength={8}
                            maxLength={64}
                            value={utrReference}
                            onChange={(e) => setUtrReference(e.target.value)}
                            placeholder={t(
                              'shop:subscription.upiPayment.utrPlaceholder'
                            )}
                            className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono uppercase focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="saas-paid-date"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            {t('shop:subscription.upiPayment.paidDateLabel')}
                          </label>
                          <input
                            id="saas-paid-date"
                            type="date"
                            value={paidDate}
                            onChange={(e) => setPaidDate(e.target.value)}
                            className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="saas-payment-notes"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          {t('shop:subscription.upiPayment.notesLabel')}
                        </label>
                        <input
                          id="saas-payment-notes"
                          type="text"
                          maxLength={300}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder={t(
                            'shop:subscription.upiPayment.notesPlaceholder'
                          )}
                          className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                          <ShieldCheck className="h-4 w-4 text-teal-700" />
                          <span>
                            {t('shop:subscription.upiPayment.verificationNote')}
                          </span>
                        </span>
                        <button
                          type="submit"
                          disabled={
                            submitPaymentMutation.isPending ||
                            quoteQuery.isLoading ||
                            utrReference.trim().length < 8
                          }
                          className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                        >
                          {submitPaymentMutation.isPending
                            ? t('common:actions.submitting')
                            : t('shop:subscription.upiPayment.submitBtn')}
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-950">
                    <p className="font-semibold">
                      {isSuspended
                        ? t('shop:subscription.upiPayment.suspendedContactTitle')
                        : t('shop:subscription.upiPayment.supportRenewalTitle')}
                    </p>
                    <p className="mt-1 opacity-90">
                      {isSuspended
                        ? t('shop:subscription.upiPayment.suspendedContactBody')
                        : t('shop:subscription.upiPayment.supportRenewalBody')}
                    </p>
                    {(data.supportContact.email ||
                      data.supportContact.mobile) && (
                      <div className="mt-2.5 flex flex-wrap gap-4 font-medium">
                        {data.supportContact.mobile && (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{data.supportContact.mobile}</span>
                          </span>
                        )}
                        {data.supportContact.email && (
                          <span className="inline-flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{data.supportContact.email}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* COLLAPSIBLE SECTION 3: SaaS Subscription Payment History & Lifecycle History */}
          <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <button
              type="button"
              aria-expanded={showHistorySection}
              onClick={() => setShowHistorySection((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50 cursor-pointer"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  {t('shop:subscription.sections.historyTitle')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('shop:subscription.sections.historySubtitle', {
                    payments: data.paymentHistory.length,
                    events: data.subscriptionHistory.length,
                  })}
                </p>
              </div>
              {showHistorySection ? (
                <ChevronUp className="h-4 w-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
              )}
            </button>

            {showHistorySection && (
              <div className="border-t border-slate-100 p-5 sm:p-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <h4 className="text-sm font-semibold text-slate-900 mb-3">
                    {t('shop:subscription.history.paymentHistoryHeading')}
                  </h4>
                  {data.paymentHistory.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      {t('shop:subscription.history.noPayments')}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 text-slate-500">
                          <tr>
                            <th className="py-2 pr-3 font-semibold">
                              {t('shop:subscription.history.colDateUtr')}
                            </th>
                            <th className="py-2 pr-3 font-semibold">
                              {t('shop:subscription.history.colPlan')}
                            </th>
                            <th className="py-2 pr-3 font-semibold text-right">
                              {t('shop:subscription.history.colAmount')}
                            </th>
                            <th className="py-2 font-semibold text-right">
                              {t('shop:subscription.history.colStatus')}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {data.paymentHistory.map((p) => (
                            <tr key={p._id}>
                              <td className="py-2.5 pr-3">
                                <div className="font-mono font-semibold text-slate-900">
                                  {p.utrReference}
                                </div>
                                <div className="text-slate-500 font-mono">
                                  {formatIstDate(p.submittedAt)}
                                </div>
                                {p.rejectionReason && (
                                  <div className="mt-1 text-red-700">
                                    {t('shop:subscription.history.rejectionReason', {
                                      reason: p.rejectionReason,
                                    })}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 pr-3">
                                <div className="font-medium text-slate-900">
                                  {p.planNameSnapshot} (
                                  {t('shop:subscription.history.monthsShort', {
                                    count: p.billingMonths,
                                  })}
                                  )
                                </div>
                                <div className="text-slate-500">
                                  {p.requestType.replaceAll('_', ' ')}
                                </div>
                                {p.selectedModules &&
                                  p.selectedModules.length > 0 && (
                                    <div className="mt-1 flex flex-wrap gap-1">
                                      {p.selectedModules.map((mod) => (
                                        <span
                                          key={`${p._id}-${mod}`}
                                          className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-700"
                                        >
                                          {t(`shop:modules.names.${mod}`)}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                              </td>
                              <td className="py-2.5 pr-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                                {formatPaiseToInr(p.amountPaise)}
                              </td>
                              <td className="py-2.5 text-right">
                                <StatusText status={p.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5">
                  <div className="flex items-center gap-2 mb-3">
                    <History
                      className="h-4 w-4 text-teal-700"
                      aria-hidden="true"
                    />
                    <h4 className="text-sm font-semibold text-slate-900">
                      {t('shop:subscription.history.lifecycleHeading')}
                    </h4>
                  </div>
                  {data.subscriptionHistory.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      {t('shop:subscription.history.noEvents')}
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100 text-xs">
                      {data.subscriptionHistory.map((item) => (
                        <li key={item._id} className="py-2.5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">
                              {item.eventType.replaceAll('_', ' ')}
                            </span>
                            <span className="font-mono text-slate-500 tabular-nums">
                              {formatIstDate(item.createdAt)}
                            </span>
                          </div>
                          <p className="text-slate-600">
                            {t('shop:subscription.history.snapshotSummary', {
                              plan: item.planNameSnapshot,
                              price: formatPaiseToInr(
                                item.monthlyPriceSnapshotPaise
                              ),
                              cust: item.customerLimitSnapshot,
                              emp: item.employeeLimitSnapshot,
                            })}
                          </p>
                          {item.reason && (
                            <p className="text-slate-500">{item.reason}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}
