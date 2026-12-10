import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Info,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { getCurrentLocale } from '../../i18n';
import { AppShell } from '../../layouts/AppShell';
import { adminApi } from '../../services/adminApi';
import type { AnalyticsPeriodType } from '../../types/api';
import {
  formatIstDate,
  formatPaiseToInr,
  getCurrentIstMonth,
} from '../../utils/formatters';
import { AdminAnalyticsCharts } from './analytics/AdminAnalyticsCharts';
import {
  HealthMonitoringPanel,
  StorageMonitoringPanel,
} from './analytics/AdminMonitoringPanels';

type DashboardViewTab = 'ALL' | 'BUSINESS' | 'STORAGE' | 'HEALTH';

export function AdminDashboardPage() {
  const { t } = useTranslation(['admin', 'common']);
  const intlLocale = `${getCurrentLocale()}-u-nu-latn`;
  const queryClient = useQueryClient();
  const currentMonth = getCurrentIstMonth();
  const currentYear = Number(currentMonth.slice(0, 4));
  const currentQuarter =
    Math.floor((Number(currentMonth.slice(5, 7)) - 1) / 3) + 1;

  const [period, setPeriod] = useState<AnalyticsPeriodType>('MONTHLY');
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedQuarter, setSelectedQuarter] = useState(currentQuarter);
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [activeTab, setActiveTab] = useState<DashboardViewTab>('ALL');
  const [isRefreshingAll, setIsRefreshingAll] = useState(false);
  const [isRefreshingStorage, setIsRefreshingStorage] = useState(false);

  const queryParams = {
    period,
    ...(period === 'MONTHLY' ? { month: selectedMonth } : {}),
    ...(period === 'QUARTERLY'
      ? { quarter: selectedQuarter, year: selectedYear }
      : {}),
    ...(period === 'ANNUAL' ? { year: selectedYear } : {}),
  };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-analytics', queryParams],
    queryFn: () => adminApi.getAnalytics(queryParams),
  });

  async function handleForceRefreshAll() {
    setIsRefreshingAll(true);
    try {
      const fresh = await adminApi.getAnalytics({
        ...queryParams,
        refresh: true,
        storageRefresh: true,
      });
      queryClient.setQueryData(['admin-analytics', queryParams], fresh);
    } finally {
      setIsRefreshingAll(false);
    }
  }

  async function handleForceRefreshStorage() {
    setIsRefreshingStorage(true);
    try {
      const storage = await adminApi.getStorageStats(true);
      if (data) {
        queryClient.setQueryData(['admin-analytics', queryParams], {
          ...data,
          storage,
          cache: {
            ...data.cache,
            storageCached: storage.cache.cached,
            storageCachedAt: storage.cache.cachedAt,
            storageExpiresAt: storage.cache.expiresAt,
          },
        });
      }
    } finally {
      setIsRefreshingStorage(false);
    }
  }

  const yearOptions = Array.from({ length: 5 }, (_, idx) => currentYear - 2 + idx);

  return (
    <AppShell title={t('admin:dashboard.title')}>
      {/* Period & Filter Controls */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {t('admin:dashboard.commandCenter')}
            </h2>
            <p className="text-xs text-slate-600">
              {data
                ? t('admin:dashboard.generatedAt', {
                    range: data.range.label,
                    time: formatIstDate(data.generatedAt, true),
                  })
                : t('admin:dashboard.defaultSubtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleForceRefreshAll}
              disabled={isLoading || isRefreshingAll}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshingAll ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>
                {isRefreshingAll
                  ? t('admin:dashboard.refreshing')
                  : t('admin:dashboard.refreshAll')}
              </span>
            </button>
            <Link
              to="/admin/shops?create=1"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('admin:dashboard.onboardMilkShop')}</span>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          {/* Segmented Date Range Mode */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label={t('admin:dashboard.periodFilterAria')}
              className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
            >
              {(['MONTHLY', 'QUARTERLY', 'ANNUAL'] as AnalyticsPeriodType[]).map(
                (p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${
                      period === p
                        ? 'bg-teal-700 text-white'
                        : 'text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    {p === 'MONTHLY'
                      ? t('admin:dashboard.periodMonthly')
                      : p === 'QUARTERLY'
                      ? t('admin:dashboard.periodQuarterly')
                      : t('admin:dashboard.periodAnnual')}
                  </button>
                )
              )}
            </div>

            {period === 'MONTHLY' && (
              <input
                type="month"
                aria-label={t('admin:dashboard.selectMonthAria')}
                value={selectedMonth}
                onChange={(e) => {
                  if (e.target.value) setSelectedMonth(e.target.value);
                }}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-mono font-medium text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            )}

            {period === 'QUARTERLY' && (
              <div className="flex items-center gap-2">
                <select
                  aria-label={t('admin:dashboard.selectQuarterAria')}
                  value={selectedQuarter}
                  onChange={(e) => setSelectedQuarter(Number(e.target.value))}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-mono font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
                >
                  <option value={1}>{t('admin:dashboard.quarters.q1')}</option>
                  <option value={2}>{t('admin:dashboard.quarters.q2')}</option>
                  <option value={3}>{t('admin:dashboard.quarters.q3')}</option>
                  <option value={4}>{t('admin:dashboard.quarters.q4')}</option>
                </select>
                <select
                  aria-label={t('admin:dashboard.selectYearAria')}
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-mono font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {period === 'ANNUAL' && (
              <select
                aria-label={t('admin:dashboard.selectYearAria')}
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-mono font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Section Switcher Tabs */}
          <div
            role="tablist"
            aria-label={t('admin:dashboard.tabsAria')}
            className="flex flex-wrap gap-1.5"
          >
            {(
              [
                { id: 'ALL', label: t('admin:dashboard.tabs.ALL') },
                { id: 'BUSINESS', label: t('admin:dashboard.tabs.BUSINESS') },
                { id: 'STORAGE', label: t('admin:dashboard.tabs.STORAGE') },
                { id: 'HEALTH', label: t('admin:dashboard.tabs.HEALTH') },
              ] as Array<{ id: DashboardViewTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-teal-700 bg-teal-50 text-teal-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading && <LoadingState label={t('admin:dashboard.loadingLabel')} />}

      {isError && (
        <div
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex flex-wrap items-center justify-between gap-3"
          role="alert"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {error instanceof Error
                ? error.message
                : t('admin:dashboard.loadError')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="min-h-[44px] rounded-xl border border-red-300 bg-white px-3.5 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
          >
            {t('common:actions.retry')}
          </button>
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {/* Operational Alerts Strip */}
          {data.alerts.length > 0 && (
            <section
              aria-label={t('admin:dashboard.operationalAlertsTitle', {
                count: data.alerts.length,
              })}
              className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  {t('admin:dashboard.operationalAlertsTitle', {
                    count: data.alerts.length,
                  })}
                </h3>
                <span className="text-xs text-slate-500">
                  {t('admin:dashboard.liveThresholdChecks')}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {data.alerts.map((alert) => {
                  const tone =
                    alert.severity === 'CRITICAL'
                      ? 'border-red-200 bg-red-50/70 text-red-950'
                      : alert.severity === 'WARNING'
                      ? 'border-amber-200 bg-amber-50/70 text-amber-950'
                      : 'border-sky-200 bg-sky-50/60 text-sky-950';
                  const Icon =
                    alert.severity === 'CRITICAL'
                      ? AlertCircle
                      : alert.severity === 'WARNING'
                      ? AlertTriangle
                      : Info;
                  return (
                    <div
                      key={alert.id}
                      className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 ${tone}`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Icon
                          className="h-4 w-4 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold">{alert.title}</p>
                          <p className="mt-0.5 text-xs opacity-90">
                            {alert.description}
                          </p>
                          <p className="mt-1 font-mono text-[11px] font-semibold">
                            {alert.metricText}
                          </p>
                        </div>
                      </div>
                      <Link
                        to={alert.actionPath}
                        className="shrink-0 text-xs font-semibold underline hover:no-underline whitespace-nowrap"
                      >
                        {alert.actionLabel}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Business & SaaS Revenue Analytics */}
          {(activeTab === 'ALL' || activeTab === 'BUSINESS') && (
            <>
              <section
                aria-label={t('admin:dashboard.tabs.BUSINESS')}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      {t('admin:dashboard.metrics.totalShops')}
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {data.business.totalShops}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {t('admin:dashboard.metrics.newInPeriod', {
                        count: data.business.newlyRegisteredInPeriod,
                      })}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      {t('admin:dashboard.metrics.activeShops')}
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                      {data.business.activeShops}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {t('admin:dashboard.metrics.suspendedAndInactive', {
                        suspended: data.business.suspendedShops,
                        inactive: data.business.inactiveShops,
                      })}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      {t('admin:dashboard.metrics.trialShops')}
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-sky-700 tabular-nums">
                      {data.business.trialSubscriptions}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {t('admin:dashboard.metrics.conversionRate', {
                        rate:
                          data.business.trialToPaidConversion
                            .conversionRatePercent !== null
                            ? `${data.business.trialToPaidConversion.conversionRatePercent}%`
                            : '—',
                      })}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      {t('admin:dashboard.metrics.paidSubscriptions')}
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-teal-700 tabular-nums">
                      {data.business.paidSubscriptions}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {t('admin:dashboard.metrics.graceAndExpired', {
                        grace: data.business.gracePeriodSubscriptions,
                        expired: data.business.expiredSubscriptions,
                      })}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      {t('admin:dashboard.metrics.activeCustomers')}
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {data.business.totalActiveCustomers.toLocaleString(intlLocale)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {t('admin:dashboard.metrics.pausedCustomers', {
                        count: data.business.totalPausedCustomers.toLocaleString(
                          intlLocale
                        ) as unknown as number,
                      })}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      {t('admin:dashboard.metrics.deliveryStaff')}
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {data.business.totalActiveEmployees.toLocaleString(intlLocale)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {t('admin:dashboard.metrics.renewals14d', {
                        count: data.business.expiringIn14DaysCount,
                      })}
                    </p>
                  </div>
                </div>

                {/* SaaS Revenue Analytics Strip */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t('admin:dashboard.revenue.sectionTitle')}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {data.revenue.separationNote}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                      <p className="text-xs font-medium text-emerald-900">
                        {t('admin:dashboard.revenue.verifiedPeriod')}
                      </p>
                      <p className="mt-1.5 font-mono text-xl font-bold text-emerald-950 tabular-nums">
                        {formatPaiseToInr(
                          data.revenue.verifiedRevenueInPeriodPaise
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-emerald-800 tabular-nums">
                        {t('admin:dashboard.revenue.verifiedPeriodNote', {
                          count: data.revenue.verifiedPaymentCountInPeriod,
                        })}{' '}
                        <span className="font-mono font-semibold">
                          {formatPaiseToInr(
                            data.revenue.verifiedRevenueTotalPaise
                          )}
                        </span>
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-xs font-medium text-slate-600">
                        {t('admin:dashboard.revenue.verifiedThisMonth')}
                      </p>
                      <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                        {formatPaiseToInr(
                          data.revenue.verifiedRevenueThisMonthPaise
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {t('admin:dashboard.revenue.totalVerifiedPayments', {
                          count: data.revenue.verifiedPaymentCountTotal,
                        })}
                      </p>
                    </div>

                    <Link
                      to="/admin/subscriptions"
                      className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 hover:bg-amber-50 transition-colors"
                    >
                      <p className="text-xs font-medium text-amber-900">
                        {t('admin:dashboard.revenue.pendingUtrTitle')}
                      </p>
                      <p className="mt-1.5 font-mono text-xl font-bold text-amber-950 tabular-nums">
                        {formatPaiseToInr(
                          data.revenue.pendingVerificationAmountPaise
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-amber-800">
                        {t('admin:dashboard.revenue.awaitingApproval', {
                          count: data.revenue.pendingVerificationCount,
                        })}
                      </p>
                    </Link>

                    <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
                      <p className="text-xs font-medium text-sky-900">
                        {t('admin:dashboard.revenue.projectedMrrArrTitle')}
                      </p>
                      <p className="mt-1.5 font-mono text-xl font-bold text-sky-950 tabular-nums">
                        {formatPaiseToInr(data.revenue.projectedActiveMrrPaise)}
                        <span className="text-xs font-normal text-sky-800">
                          {' '}
                          {t('admin:dashboard.revenue.perMonth')}
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-sky-800 tabular-nums">
                        {t('admin:dashboard.revenue.estArr')}{' '}
                        <span className="font-mono font-semibold">
                          {formatPaiseToInr(data.revenue.projectedArrPaise)}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              <AdminAnalyticsCharts analytics={data} />

              {/* Upcoming Renewals & Configured Plans */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section className="lg:col-span-7">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-base font-semibold text-slate-900">
                      {t('admin:dashboard.renewals.title')}
                    </h3>
                    <Link
                      to="/admin/subscriptions"
                      className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
                    >
                      <span>{t('admin:dashboard.renewals.viewAll')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>

                  {data.upcomingRenewals.length === 0 ? (
                    <EmptyState
                      title={t('admin:dashboard.renewals.emptyTitle')}
                      description={t('admin:dashboard.renewals.emptyDescription')}
                    />
                  ) : (
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <tr>
                              <th className="px-4 py-3">
                                {t('admin:dashboard.renewals.colShop')}
                              </th>
                              <th className="px-4 py-3">
                                {t('admin:dashboard.renewals.colPlan')}
                              </th>
                              <th className="px-4 py-3">
                                {t('admin:dashboard.renewals.colStatus')}
                              </th>
                              <th className="px-4 py-3 text-right">
                                {t('admin:dashboard.renewals.colDueDate')}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {data.upcomingRenewals.map((item) => (
                              <tr
                                key={item.shopId}
                                className="hover:bg-slate-50 transition-colors"
                              >
                                <td className="px-4 py-3">
                                  <Link
                                    to={`/admin/shops/${item.shopId}`}
                                    className="font-medium text-slate-900 hover:text-teal-700"
                                  >
                                    {item.shopName}
                                  </Link>
                                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                                    {item.shopCode} · {item.ownerName}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-slate-700">
                                  {item.planName}
                                </td>
                                <td className="px-4 py-3">
                                  <StatusText status={item.effectiveStatus} />
                                </td>
                                <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                                  <div>{formatIstDate(item.activeEndDate)}</div>
                                  <div className="text-slate-500">
                                    {t('admin:dashboard.renewals.daysLeft', {
                                      days: item.daysRemaining,
                                    })}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </section>

                <section className="lg:col-span-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-base font-semibold text-slate-900">
                      {t('admin:dashboard.plansPanel.title')}
                    </h3>
                    <Link
                      to="/admin/plans"
                      className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
                    >
                      <span>{t('admin:dashboard.plansPanel.configure')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    {data.plans.map((plan) => (
                      <div
                        key={plan._id}
                        className="flex items-center justify-between gap-4 p-4"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-slate-900">
                              {plan.name}
                            </h4>
                            <span className="text-xs text-slate-500">
                              {plan.isActive
                                ? t('admin:dashboard.plansPanel.activeLabel')
                                : t('admin:dashboard.plansPanel.disabledLabel')}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 tabular-nums">
                            {t('admin:dashboard.plansPanel.limitsLine', {
                              customers: plan.maxCustomers.toLocaleString(intlLocale),
                              employees: plan.maxEmployees,
                            })}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                            {formatPaiseToInr(plan.monthlyPricePaise)}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {t('admin:dashboard.plansPanel.shopsCount', {
                              count: plan.subscriberCount ?? 0,
                            })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </>
          )}

          {/* Storage & Capacity Section */}
          {(activeTab === 'ALL' || activeTab === 'STORAGE') && (
            <StorageMonitoringPanel
              storage={data.storage}
              isRefreshing={isRefreshingStorage}
              onRefreshStorage={handleForceRefreshStorage}
            />
          )}

          {/* Health & Runtime Telemetry Section */}
          {(activeTab === 'ALL' || activeTab === 'HEALTH') && (
            <HealthMonitoringPanel health={data.health} />
          )}
        </div>
      )}
    </AppShell>
  );
}
