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
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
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
    <AppShell title="Platform Analytics & Monitoring">
      {/* Period & Filter Controls */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Super Admin Command Center
            </h2>
            <p className="text-xs text-slate-600">
              {data
                ? `${data.range.label} · Generated ${formatIstDate(data.generatedAt, true)}`
                : 'Deterministic Asia/Kolkata platform metrics, SaaS revenue, storage & health telemetry.'}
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
              <span>{isRefreshingAll ? 'Refreshing...' : 'Refresh All'}</span>
            </button>
            <Link
              to="/admin/shops?create=1"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Onboard Milk Shop</span>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          {/* Segmented Date Range Mode */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Analytics period filter"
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
                      ? 'Monthly'
                      : p === 'QUARTERLY'
                      ? 'Quarterly'
                      : 'Annual'}
                  </button>
                )
              )}
            </div>

            {period === 'MONTHLY' && (
              <input
                type="month"
                aria-label="Select analytics month"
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
                  aria-label="Select quarter"
                  value={selectedQuarter}
                  onChange={(e) => setSelectedQuarter(Number(e.target.value))}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-mono font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
                >
                  <option value={1}>Q1 (Jan–Mar)</option>
                  <option value={2}>Q2 (Apr–Jun)</option>
                  <option value={3}>Q3 (Jul–Sep)</option>
                  <option value={4}>Q4 (Oct–Dec)</option>
                </select>
                <select
                  aria-label="Select year"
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
                aria-label="Select year"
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
            aria-label="Dashboard sections"
            className="flex flex-wrap gap-1.5"
          >
            {(
              [
                { id: 'ALL', label: 'Full Overview' },
                { id: 'BUSINESS', label: 'Business & Revenue' },
                { id: 'STORAGE', label: 'Storage & Capacity' },
                { id: 'HEALTH', label: 'Health & Telemetry' },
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

      {isLoading && <LoadingState label="Loading platform analytics and telemetry" />}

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
                : 'Unable to load platform analytics.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="min-h-[44px] rounded-xl border border-red-300 bg-white px-3.5 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {/* Operational Alerts Strip */}
          {data.alerts.length > 0 && (
            <section
              aria-label="Operational Alerts"
              className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Operational Alerts ({data.alerts.length})
                </h3>
                <span className="text-xs text-slate-500">
                  Live threshold checks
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
              <section aria-label="Platform Business Metrics" className="space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Total Shops
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {data.business.totalShops}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      +{data.business.newlyRegisteredInPeriod} in period
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Active Shops
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                      {data.business.activeShops}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {data.business.suspendedShops} suspended ·{' '}
                      {data.business.inactiveShops} inactive
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Trial Shops
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-sky-700 tabular-nums">
                      {data.business.trialSubscriptions}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      Conversion:{' '}
                      {data.business.trialToPaidConversion
                        .conversionRatePercent !== null
                        ? `${data.business.trialToPaidConversion.conversionRatePercent}%`
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Paid Subscriptions
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-teal-700 tabular-nums">
                      {data.business.paidSubscriptions}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {data.business.gracePeriodSubscriptions} grace ·{' '}
                      {data.business.expiredSubscriptions} expired
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Active Customers
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {data.business.totalActiveCustomers.toLocaleString(
                        'en-IN'
                      )}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      +{data.business.totalPausedCustomers.toLocaleString('en-IN')}{' '}
                      paused
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Delivery Staff
                    </p>
                    <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {data.business.totalActiveEmployees.toLocaleString(
                        'en-IN'
                      )}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {data.business.expiringIn14DaysCount} renewals ≤14d
                    </p>
                  </div>
                </div>

                {/* SaaS Revenue Analytics Strip */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Platform SaaS Subscription Revenue (Verified Only)
                    </h3>
                    <p className="text-xs text-slate-500">
                      {data.revenue.separationNote}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                      <p className="text-xs font-medium text-emerald-900">
                        Verified Revenue (Selected Period)
                      </p>
                      <p className="mt-1.5 font-mono text-xl font-bold text-emerald-950 tabular-nums">
                        {formatPaiseToInr(
                          data.revenue.verifiedRevenueInPeriodPaise
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-emerald-800 tabular-nums">
                        {data.revenue.verifiedPaymentCountInPeriod} verified
                        in period · All-time:{' '}
                        <span className="font-mono font-semibold">
                          {formatPaiseToInr(
                            data.revenue.verifiedRevenueTotalPaise
                          )}
                        </span>
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <p className="text-xs font-medium text-slate-600">
                        Verified This Month (IST)
                      </p>
                      <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                        {formatPaiseToInr(
                          data.revenue.verifiedRevenueThisMonthPaise
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {data.revenue.verifiedPaymentCountTotal} total verified
                        payments
                      </p>
                    </div>

                    <Link
                      to="/admin/subscriptions"
                      className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 hover:bg-amber-50 transition-colors"
                    >
                      <p className="text-xs font-medium text-amber-900">
                        Pending UTR Verification (Uncollected)
                      </p>
                      <p className="mt-1.5 font-mono text-xl font-bold text-amber-950 tabular-nums">
                        {formatPaiseToInr(
                          data.revenue.pendingVerificationAmountPaise
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-amber-800">
                        {data.revenue.pendingVerificationCount} awaiting
                        approval &rarr;
                      </p>
                    </Link>

                    <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
                      <p className="text-xs font-medium text-sky-900">
                        Projected MRR / ARR (Estimated)
                      </p>
                      <p className="mt-1.5 font-mono text-xl font-bold text-sky-950 tabular-nums">
                        {formatPaiseToInr(data.revenue.projectedActiveMrrPaise)}
                        <span className="text-xs font-normal text-sky-800">
                          {' '}
                          / mo
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs text-sky-800 tabular-nums">
                        Est. ARR:{' '}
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
                      Upcoming Renewals (Next 14 Days)
                    </h3>
                    <Link
                      to="/admin/subscriptions"
                      className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
                    >
                      <span>View all</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>

                  {data.upcomingRenewals.length === 0 ? (
                    <EmptyState
                      title="No renewals due in the next 14 days"
                      description="Shops approaching the end of their free trial or billing period will appear here."
                    />
                  ) : (
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <tr>
                              <th className="px-4 py-3">Shop</th>
                              <th className="px-4 py-3">Plan</th>
                              <th className="px-4 py-3">Status</th>
                              <th className="px-4 py-3 text-right">Due Date</th>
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
                                    {item.daysRemaining}d left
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
                      Configured Plans
                    </h3>
                    <Link
                      to="/admin/plans"
                      className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
                    >
                      <span>Configure</span>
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
                              {plan.isActive ? 'Active' : 'Disabled'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 tabular-nums">
                            Up to {plan.maxCustomers.toLocaleString('en-IN')}{' '}
                            customers · {plan.maxEmployees} employees
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                            {formatPaiseToInr(plan.monthlyPricePaise)}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {plan.subscriberCount ?? 0} shops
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
