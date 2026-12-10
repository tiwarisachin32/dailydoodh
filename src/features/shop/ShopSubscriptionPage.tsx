import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  History,
  Mail,
  Phone,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { shopApi } from '../../services/shopApi';
import type { ShopPlanOption } from '../../types/api';
import { formatIstDate, formatPaiseToInr } from '../../utils/formatters';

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
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['shop-subscription'],
    queryFn: () => shopApi.getSubscription(),
  });

  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [billingMonths, setBillingMonths] = useState<number>(1);
  const [utrReference, setUtrReference] = useState('');
  const [paidDate, setPaidDate] = useState(getTodayIstString);
  const [notes, setNotes] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!data) return;
    if (
      selectedPlanId &&
      data.availablePlans.some((p) => p._id === selectedPlanId)
    ) {
      return;
    }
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
  }, [data, selectedPlanId]);

  const selectedPlan =
    data?.availablePlans.find((p) => p._id === selectedPlanId) ??
    data?.availablePlans[0] ??
    null;

  const totalPayablePaise = selectedPlan
    ? selectedPlan.effectiveMonthlyPricePaise * billingMonths
    : 0;

  function getPlanChangeLabel(plan: ShopPlanOption): string {
    if (plan.isCurrentPlan) return t('shop:subscription.plans.currentPlanBadge');
    if (plan.requestType === 'UPGRADE') return t('shop:subscription.plans.upgradeBadge');
    if (plan.requestType === 'DOWNGRADE') return t('shop:subscription.plans.downgradeBadge');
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
        billingMonths,
        utrReference: utrReference.trim(),
        paidDate: paidDate.trim() || undefined,
        notes: notes.trim() || undefined,
        idempotencyKey: key,
      });
    },
    onSuccess: (result) => {
      setUtrReference('');
      setNotes('');
      setSubmitFeedback({
        type: 'success',
        message: result.idempotentReplay
          ? t('shop:subscription.upiPayment.replaySuccess')
          : t('shop:subscription.upiPayment.submitSuccess'),
      });
      void queryClient.invalidateQueries({ queryKey: ['shop-subscription'] });
      void queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] });
    },
    onError: (err) => {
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
        <div className="max-w-5xl space-y-6">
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

          {/* Current Subscription Overview + Capacity */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {t('shop:subscription.overview.currentPlanLabel')}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">
                    {t('shop:subscription.overview.planHeading', {
                      name: data.subscription?.planId?.name ?? 'Basic',
                    })}
                  </h2>
                  <p className="mt-0.5 font-mono text-sm text-slate-700 tabular-nums">
                    {formatPaiseToInr(
                      data.subscription?.monthlyPriceSnapshotPaise ?? 9900
                    )}{' '}
                    {t('shop:subscription.overview.perMonth')}
                  </p>
                </div>
                <StatusText status={data.subscriptionState.effectiveStatus} />
              </div>

              <p className="mt-4 text-sm text-slate-700">
                {data.subscriptionState.reason}
              </p>

              <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-slate-100 pt-4 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">
                    {t('shop:subscription.overview.trialStarted')}
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatIstDate(data.subscription?.trialStartedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    {data.subscriptionState.effectiveStatus === 'ACTIVE' ||
                    data.subscription?.currentPeriodEnd
                      ? t('shop:subscription.overview.currentPeriodEnds')
                      : t('shop:subscription.overview.trialEnds')}
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatIstDate(data.subscriptionState.activeEndDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    {t('shop:subscription.overview.gracePeriodEnds')}
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatIstDate(data.subscriptionState.gracePeriodEndsAt)}
                  </dd>
                </div>
              </dl>

              {data.subscription?.planId?.features &&
                data.subscription.planId.features.length > 0 && (
                  <ul className="mt-5 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 text-xs text-slate-700 sm:grid-cols-2">
                    {data.subscription.planId.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-teal-700 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
            </section>

            {/* Usage & Remaining Capacity */}
            <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                {t('shop:subscription.capacity.heading')}
              </h3>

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
            </section>
          </div>

          {/* Available Plans + Manual UPI Renewal / Upgrade */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {t('shop:subscription.plans.heading')}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {t('shop:subscription.plans.subtitle')}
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
                  onChange={(e) => setBillingMonths(Number(e.target.value))}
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
                    onClick={() => setSelectedPlanId(plan._id)}
                    className={`text-left rounded-2xl border p-4 transition-colors cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-teal-700 bg-teal-50/40 ring-2 ring-teal-700/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-slate-900">{plan.name}</h4>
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

                      {plan.isCurrentPlan &&
                        plan.effectiveMonthlyPricePaise !==
                          plan.monthlyPricePaise && (
                          <p className="mt-1 text-[11px] font-medium text-teal-800">
                            {t('shop:subscription.plans.preservedRateNote', {
                              rate: formatPaiseToInr(plan.monthlyPricePaise),
                            })}
                          </p>
                        )}

                      {plan.description && (
                        <p className="mt-1.5 text-xs text-slate-600">
                          {plan.description}
                        </p>
                      )}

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

            {/* Manual UPI Payment & UTR Submission */}
            {!isSuspended && data.platformUpi.isConfigured && selectedPlan ? (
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
                      className={`rounded-xl border p-3 text-xs flex items-start gap-2 ${
                        submitFeedback.type === 'success'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-red-200 bg-red-50 text-red-800'
                      }`}
                      role="status"
                    >
                      {submitFeedback.type === 'success' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      )}
                      <span>{submitFeedback.message}</span>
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
                        placeholder={t('shop:subscription.upiPayment.utrPlaceholder')}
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
                      placeholder={t('shop:subscription.upiPayment.notesPlaceholder')}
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
                {(data.supportContact.email || data.supportContact.mobile) && (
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
          </section>

          {/* SaaS Subscription Payment History & Lifecycle History */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-3">
                {t('shop:subscription.history.paymentHistoryHeading')}
              </h3>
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
            </section>

            <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-3">
                <History className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <h3 className="text-base font-semibold text-slate-900">
                  {t('shop:subscription.history.lifecycleHeading')}
                </h3>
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
                          price: formatPaiseToInr(item.monthlyPriceSnapshotPaise),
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
            </section>
          </div>
        </div>
      )}
    </AppShell>
  );
}
