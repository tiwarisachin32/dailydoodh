import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { adminApi } from '../../services/adminApi';
import { formatIstDate, formatPaiseToInr } from '../../utils/formatters';

export function SubscriptionsPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-subscriptions'],
    queryFn: () => adminApi.listSubscriptions(),
  });

  return (
    <AppShell title="Subscriptions">
      {isLoading && <LoadingState label="Loading subscriptions" />}

      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error instanceof Error
            ? error.message
            : 'Unable to load subscriptions.'}
        </div>
      )}

      {data && data.length === 0 && (
        <EmptyState
          title="No shop subscriptions yet"
          description="Onboard a milk shop to automatically provision a 2-month Basic trial subscription."
          action={
            <Link
              to="/admin/shops?create=1"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Onboard Shop
            </Link>
          }
        />
      )}

      {data && data.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">Shop</th>
                  <th className="px-4 py-3.5">Plan Snapshot</th>
                  <th className="px-4 py-3.5">Limits</th>
                  <th className="px-4 py-3.5">Effective Status</th>
                  <th className="px-4 py-3.5 text-right">Expiry / Renewal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((sub) => (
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
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">
                        {sub.planId?.name ?? 'Basic'}
                      </div>
                      <div className="font-mono text-xs text-slate-500 tabular-nums">
                        {formatPaiseToInr(sub.monthlyPriceSnapshotPaise)}/mo
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                      {sub.customerLimitSnapshot} cust ·{' '}
                      {sub.employeeLimitSnapshot} emp
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText status={sub.subscriptionState.effectiveStatus} />
                      <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                        {sub.subscriptionState.daysRemaining}d remaining
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                      <div>{formatIstDate(sub.subscriptionState.activeEndDate)}</div>
                      <div className="text-slate-500">
                        Grace: {formatIstDate(sub.gracePeriodEndsAt)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  );
}
