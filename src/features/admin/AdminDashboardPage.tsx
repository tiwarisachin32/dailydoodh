import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { adminApi } from '../../services/adminApi';
import { formatIstDate, formatPaiseToInr } from '../../utils/formatters';

export function AdminDashboardPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminApi.getDashboard(),
  });

  return (
    <AppShell title="Platform Overview">
      {isLoading && <LoadingState label="Loading platform overview" />}

      {isError && (
        <div
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2.5"
          role="alert"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {error instanceof Error
              ? error.message
              : 'Unable to load platform overview.'}
          </span>
        </div>
      )}

      {data && (
        <div className="space-y-8">
          {/* Primary KPI Grid */}
          <section aria-label="Platform Statistics">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Registered Shops & Subscription Status
                </h2>
                <p className="text-sm text-slate-600">
                  Live counts across all onboarded dairy shops.
                </p>
              </div>
              <Link
                to="/admin/shops?create=1"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Onboard Milk Shop</span>
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Total Shops</p>
                <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums font-mono">
                  {data.stats.totalShops}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Active Shops</p>
                <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums font-mono">
                  {data.stats.activeShops}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Trial Shops</p>
                <p className="mt-2 text-2xl font-bold text-sky-700 tabular-nums font-mono">
                  {data.stats.trialShops}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Paid Shops</p>
                <p className="mt-2 text-2xl font-bold text-teal-700 tabular-nums font-mono">
                  {data.stats.paidShops}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">
                  Expired Shops
                </p>
                <p className="mt-2 text-2xl font-bold text-red-700 tabular-nums font-mono">
                  {data.stats.expiredShops}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">
                  Suspended Shops
                </p>
                <p className="mt-2 text-2xl font-bold text-amber-700 tabular-nums font-mono">
                  {data.stats.suspendedShops}
                </p>
              </div>
            </div>
          </section>

          {/* Upcoming Renewals & Configured Plans */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="lg:col-span-7">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Upcoming Renewals (Next 14 Days)
                </h2>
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
                <h2 className="text-base font-semibold text-slate-900">
                  Configured Plans
                </h2>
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
                        <h3 className="font-semibold text-slate-900">
                          {plan.name}
                        </h3>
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
        </div>
      )}
    </AppShell>
  );
}
