import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { adminApi } from '../../services/adminApi';
import { ApiClientError } from '../../services/apiClient';
import type { SaasPaymentStatus } from '../../types/api';
import { formatIstDate, formatPaiseToInr } from '../../utils/formatters';

export function SubscriptionsPage() {
  const { t } = useTranslation(['admin', 'common']);
  const queryClient = useQueryClient();
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | SaasPaymentStatus>(
    'PENDING_VERIFICATION'
  );
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const subscriptionsQuery = useQuery({
    queryKey: ['admin-subscriptions'],
    queryFn: () => adminApi.listSubscriptions(),
  });

  const paymentsQuery = useQuery({
    queryKey: ['admin-subscription-payments', paymentFilter],
    queryFn: () =>
      adminApi.listSubscriptionPayments({ status: paymentFilter, limit: 100 }),
  });

  const verifyMutation = useMutation({
    mutationFn: (vars: {
      id: string;
      action: 'APPROVE' | 'REJECT';
      rejectionReason?: string;
    }) =>
      adminApi.verifySubscriptionPayment(vars.id, {
        action: vars.action,
        rejectionReason: vars.rejectionReason,
      }),
    onSuccess: (_result, vars) => {
      setRejectingId(null);
      setRejectionReason('');
      setActionFeedback({
        type: 'success',
        message:
          vars.action === 'APPROVE'
            ? t('admin:subscriptions.paymentApproved')
            : t('admin:subscriptions.paymentRejected'),
      });
      void queryClient.invalidateQueries({ queryKey: ['admin-subscriptions'] });
      void queryClient.invalidateQueries({
        queryKey: ['admin-subscription-payments'],
      });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-shops'] });
    },
    onError: (err) => {
      setActionFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError || err instanceof Error
            ? err.message
            : t('admin:subscriptions.paymentVerifyError'),
      });
    },
  });

  const subData = subscriptionsQuery.data;
  const paymentsData = paymentsQuery.data;
  const revenue = subData?.revenueSummary ?? paymentsData?.revenueSummary;

  const filterLabel =
    paymentFilter === 'ALL'
      ? ''
      : paymentFilter === 'PENDING_VERIFICATION'
      ? t('admin:subscriptions.filterPending').toLowerCase()
      : paymentFilter === 'VERIFIED'
      ? t('admin:subscriptions.filterVerified').toLowerCase()
      : t('admin:subscriptions.filterRejected').toLowerCase();

  return (
    <AppShell title={t('admin:subscriptions.pageTitle')}>
      <div className="space-y-6">
        {(subscriptionsQuery.isLoading || paymentsQuery.isLoading) && (
          <LoadingState label={t('admin:subscriptions.loadingLabel')} />
        )}

        {(subscriptionsQuery.isError || paymentsQuery.isError) && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {subscriptionsQuery.error instanceof Error
              ? subscriptionsQuery.error.message
              : paymentsQuery.error instanceof Error
              ? paymentsQuery.error.message
              : t('admin:subscriptions.loadError')}
          </div>
        )}

        {/* Revenue Separation & Status Breakdown */}
        {subData && revenue && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                <p className="text-xs font-medium text-emerald-900">
                  {t('admin:subscriptions.verifiedTotalTitle')}
                </p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-950 tabular-nums">
                  {formatPaiseToInr(revenue.verifiedRevenueTotalPaise)}
                </p>
                <p className="mt-1 text-xs text-emerald-800 tabular-nums">
                  {t('admin:subscriptions.verifiedPaymentsCount', {
                    count: revenue.verifiedPaymentCount,
                  })}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-600">
                  {t('admin:subscriptions.verifiedMonthTitle')}
                </p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {formatPaiseToInr(revenue.verifiedRevenueThisMonthPaise)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {t('admin:subscriptions.verifiedMonthSub')}
                </p>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                <p className="text-xs font-medium text-amber-900">
                  {t('admin:subscriptions.pendingUtrTitle')}
                </p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-amber-950 tabular-nums">
                  {revenue.pendingVerificationCount}
                </p>
                <p className="mt-1 font-mono text-xs text-amber-800 tabular-nums">
                  {t('admin:subscriptions.awaitingReview', {
                    amount: formatPaiseToInr(
                      revenue.pendingVerificationAmountPaise
                    ),
                  })}
                </p>
              </div>

              <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
                <p className="text-xs font-medium text-sky-900">
                  {t('admin:subscriptions.projectedMrrTitle')}
                </p>
                <p className="mt-1.5 font-mono text-2xl font-bold text-sky-950 tabular-nums">
                  {formatPaiseToInr(revenue.projectedActiveMonthlyRevenuePaise)}
                </p>
                <p className="mt-1 text-xs text-sky-800">
                  {t('admin:subscriptions.projectedMrrSub')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
              <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                <p className="text-xs text-slate-500">
                  {t('admin:subscriptions.totalShopsLabel')}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {subData.statusBreakdown.total}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                <p className="text-xs text-slate-500">
                  {t('admin:subscriptions.freeTrialLabel')}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-sky-700 tabular-nums">
                  {subData.statusBreakdown.trial}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                <p className="text-xs text-slate-500">
                  {t('admin:subscriptions.activePaidLabel')}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                  {subData.statusBreakdown.active}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                <p className="text-xs text-slate-500">
                  {t('admin:subscriptions.gracePeriodLabel')}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums">
                  {subData.statusBreakdown.gracePeriod}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                <p className="text-xs text-slate-500">
                  {t('admin:subscriptions.expiredLabel')}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-red-700 tabular-nums">
                  {subData.statusBreakdown.expired}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                <p className="text-xs text-slate-500">
                  {t('admin:subscriptions.suspendedLabel')}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-700 tabular-nums">
                  {subData.statusBreakdown.suspended}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Manual UPI Payment Verification Queue */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {t('admin:subscriptions.queueTitle')}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {t('admin:subscriptions.queueSubtitle')}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['PENDING_VERIFICATION', t('admin:subscriptions.filterPending')],
                  ['VERIFIED', t('admin:subscriptions.filterVerified')],
                  ['REJECTED', t('admin:subscriptions.filterRejected')],
                  ['ALL', t('admin:subscriptions.filterAll')],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPaymentFilter(value)}
                  className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    paymentFilter === value
                      ? 'bg-teal-700 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {actionFeedback && (
            <div
              className={`rounded-xl border p-3 text-xs flex items-start gap-2 ${
                actionFeedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
              role="status"
            >
              {actionFeedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{actionFeedback.message}</span>
            </div>
          )}

          {paymentsData && paymentsData.payments.length === 0 ? (
            <p className="text-sm text-slate-500">
              {t('admin:subscriptions.noSubmissions', {
                filter: filterLabel,
              })}
            </p>
          ) : (
            paymentsData && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-3.5 py-3">
                        {t('admin:subscriptions.colShop')}
                      </th>
                      <th className="px-3.5 py-3">
                        {t('admin:subscriptions.colPlanType')}
                      </th>
                      <th className="px-3.5 py-3">
                        {t('admin:subscriptions.colUtr')}
                      </th>
                      <th className="px-3.5 py-3 text-right">
                        {t('admin:subscriptions.colAmount')}
                      </th>
                      <th className="px-3.5 py-3">
                        {t('admin:subscriptions.colStatus')}
                      </th>
                      <th className="px-3.5 py-3 text-right">
                        {t('admin:subscriptions.colActions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paymentsData.payments.map((payment) => {
                      const shopObj =
                        typeof payment.shopId === 'object' && payment.shopId
                          ? payment.shopId
                          : null;

                      return (
                        <tr key={payment._id} className="align-top">
                          <td className="px-3.5 py-3">
                            {shopObj ? (
                              <Link
                                to={`/admin/shops/${shopObj._id}`}
                                className="font-semibold text-slate-900 hover:text-teal-700"
                              >
                                {shopObj.shopName}
                              </Link>
                            ) : (
                              t('admin:subscriptions.colShop')
                            )}
                            <div className="font-mono text-xs text-slate-500">
                              {shopObj?.shopCode} ·{' '}
                              {formatIstDate(payment.submittedAt, true)}
                            </div>
                          </td>
                          <td className="px-3.5 py-3 text-xs">
                            <div className="font-semibold text-slate-900">
                              {payment.planNameSnapshot} ·{' '}
                              {t('admin:subscriptions.monthsShort', {
                                months: payment.billingMonths,
                              })}
                            </div>
                            <div className="text-slate-500">
                              {payment.requestType.replaceAll('_', ' ')}
                            </div>
                            {payment.selectedModules &&
                              payment.selectedModules.length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {payment.selectedModules.map((mod) => {
                                    const isComp =
                                      payment.pricingQuoteSnapshot?.complimentaryModules?.includes(
                                        mod
                                      );
                                    return (
                                      <span
                                        key={`${payment._id}-${mod}`}
                                        className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                                          isComp
                                            ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                                            : 'border-slate-200 bg-slate-50 text-slate-700'
                                        }`}
                                      >
                                        {t(`admin:modules.shortNames.${mod}`)}
                                        {isComp
                                          ? ` (${t('admin:modules.complimentaryTag')})`
                                          : ''}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            {payment.pricingQuoteSnapshot && (
                              <div className="mt-1 space-y-0.5 text-[11px] text-slate-500">
                                {payment.pricingQuoteSnapshot.discountPaise > 0 && (
                                  <div className="text-emerald-700 font-medium">
                                    {payment.pricingQuoteSnapshot.discountLabel ||
                                      t('admin:plans.bundleDiscountApplied')}
                                    : -{formatPaiseToInr(payment.pricingQuoteSnapshot.discountPaise)}
                                    /mo
                                  </div>
                                )}
                                {payment.pricingQuoteSnapshot.isLegacyRatePreserved && (
                                  <div className="text-teal-800 font-medium">
                                    {t('admin:subscriptions.legacyRateBadge')}
                                  </div>
                                )}
                              </div>
                            )}
                            {payment.notes && (
                              <div className="mt-1 text-slate-600">
                                {t('admin:subscriptions.notePrefix')}{' '}
                                {payment.notes}
                              </div>
                            )}
                          </td>
                          <td className="px-3.5 py-3">
                            <div className="font-mono text-xs font-semibold text-slate-900">
                              {payment.utrReference}
                            </div>
                            {payment.paidDate && (
                              <div className="font-mono text-xs text-slate-500">
                                {t('admin:subscriptions.paidPrefix')}{' '}
                                {payment.paidDate}
                              </div>
                            )}
                          </td>
                          <td className="px-3.5 py-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                            {formatPaiseToInr(payment.amountPaise)}
                          </td>
                          <td className="px-3.5 py-3">
                            <StatusText status={payment.status} />
                            {payment.rejectionReason && (
                              <p className="mt-1 text-xs text-red-700">
                                {payment.rejectionReason}
                              </p>
                            )}
                          </td>
                          <td className="px-3.5 py-3 text-right">
                            {payment.status === 'PENDING_VERIFICATION' ? (
                              <div className="space-y-2">
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={verifyMutation.isPending}
                                    onClick={() => {
                                      setActionFeedback(null);
                                      verifyMutation.mutate({
                                        id: payment._id,
                                        action: 'APPROVE',
                                      });
                                    }}
                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>{t('admin:subscriptions.approveBtn')}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={verifyMutation.isPending}
                                    onClick={() => {
                                      setRejectingId(
                                        rejectingId === payment._id
                                          ? null
                                          : payment._id
                                      );
                                      setRejectionReason('');
                                    }}
                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                    <span>{t('admin:subscriptions.rejectBtn')}</span>
                                  </button>
                                </div>

                                {rejectingId === payment._id && (
                                  <div className="flex items-center justify-end gap-2 pt-1">
                                    <input
                                      type="text"
                                      value={rejectionReason}
                                      onChange={(e) =>
                                        setRejectionReason(e.target.value)
                                      }
                                      placeholder={t(
                                        'admin:subscriptions.rejectionPlaceholder'
                                      )}
                                      className="min-h-[36px] w-48 rounded-lg border border-slate-300 px-2.5 text-xs"
                                    />
                                    <button
                                      type="button"
                                      disabled={
                                        verifyMutation.isPending ||
                                        rejectionReason.trim().length < 3
                                      }
                                      onClick={() => {
                                        setActionFeedback(null);
                                        verifyMutation.mutate({
                                          id: payment._id,
                                          action: 'REJECT',
                                          rejectionReason:
                                            rejectionReason.trim(),
                                        });
                                      }}
                                      className="min-h-[36px] rounded-lg bg-red-700 px-3 py-1 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer"
                                    >
                                      {t('admin:subscriptions.confirmBtn')}
                                    </button>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-slate-500 font-mono">
                                {payment.verifiedAt
                                  ? formatIstDate(payment.verifiedAt)
                                  : '—'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          )}
        </section>

        {/* All Shop Subscriptions */}
        {subData && subData.subscriptions.length === 0 && (
          <EmptyState
            title={t('admin:subscriptions.emptySubsTitle')}
            description={t('admin:subscriptions.emptySubsDesc')}
            action={
              <Link
                to="/admin/shops?create=1"
                className="inline-flex min-h-[44px] items-center rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                {t('admin:subscriptions.onboardShopBtn')}
              </Link>
            }
          />
        )}

        {subData && subData.subscriptions.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {t('admin:subscriptions.allSubsTitle')}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3.5">
                      {t('admin:subscriptions.colShop')}
                    </th>
                    <th className="px-4 py-3.5">
                      {t('admin:subscriptions.colPlanSnapshot')}
                    </th>
                    <th className="px-4 py-3.5">
                      {t('admin:subscriptions.colLimits')}
                    </th>
                    <th className="px-4 py-3.5">
                      {t('admin:subscriptions.colEffectiveStatus')}
                    </th>
                    <th className="px-4 py-3.5 text-right">
                      {t('admin:subscriptions.colExpiryRenewal')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subData.subscriptions.map((sub) => (
                    <tr key={sub._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3.5">
                        {sub.shopId ? (
                          <Link
                            to={`/admin/shops/${sub.shopId._id}`}
                            className="font-semibold text-slate-900 hover:text-teal-700"
                          >
                            {sub.shopId.shopName}
                          </Link>
                        ) : (
                          '—'
                        )}
                        <div className="font-mono text-xs text-slate-500">
                          {sub.shopId?.shopCode}
                        </div>
                        {sub.moduleEntitlements && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {sub.moduleEntitlements.activeModules.map((mod) => (
                              <span
                                key={mod}
                                className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700"
                              >
                                {t(`admin:modules.shortNames.${mod}`)}
                              </span>
                            ))}
                            {sub.moduleEntitlements.upcomingModules.map((mod) => (
                              <span
                                key={`up-${mod}`}
                                className="rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700"
                              >
                                {t(`admin:modules.shortNames.${mod}`)} (
                                {t('admin:modules.upcomingShort')})
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-900">
                          {sub.planId?.name ?? 'Basic'}
                        </div>
                        <div className="font-mono text-xs text-slate-500 tabular-nums">
                          {formatPaiseToInr(sub.monthlyPriceSnapshotPaise)}
                          {t('admin:createShopModal.perMo')}
                        </div>
                        {sub.pricingSnapshot?.isLegacyRatePreserved && (
                          <div className="mt-0.5 text-[10px] font-medium text-teal-800">
                            {t('admin:subscriptions.legacyRateBadge')}
                          </div>
                        )}
                        {sub.pricingSnapshot &&
                          sub.pricingSnapshot.discountPaise > 0 && (
                            <div className="mt-0.5 text-[10px] text-emerald-700">
                              -{formatPaiseToInr(sub.pricingSnapshot.discountPaise)}
                              {t('admin:createShopModal.perMo')}
                            </div>
                          )}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                        {t('admin:subscriptions.limitsSummary', {
                          cust: sub.customerLimitSnapshot,
                          emp: sub.employeeLimitSnapshot,
                        })}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusText status={sub.subscriptionState.effectiveStatus} />
                        <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                          {t('admin:subscriptions.daysRemaining', {
                            days: sub.subscriptionState.daysRemaining,
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                        <div>{formatIstDate(sub.subscriptionState.activeEndDate)}</div>
                        <div className="text-slate-500">
                          {t('admin:subscriptions.graceLabel')}{' '}
                          {formatIstDate(sub.gracePeriodEndsAt)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
