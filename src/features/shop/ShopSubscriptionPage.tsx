import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Mail, Phone } from 'lucide-react';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { shopApi } from '../../services/shopApi';
import { formatIstDate, formatPaiseToInr } from '../../utils/formatters';

export function ShopSubscriptionPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['shop-subscription'],
    queryFn: () => shopApi.getSubscription(),
  });

  return (
    <AppShell title="Subscription & Plan">
      {isLoading && <LoadingState label="Loading subscription details" />}

      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error instanceof Error
            ? error.message
            : 'Unable to load subscription details.'}
        </div>
      )}

      {data && (
        <div className="max-w-3xl space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Current Plan
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {data.subscription?.planId?.name ?? 'Basic'} Plan
                </h2>
                <p className="mt-0.5 font-mono text-sm text-slate-700 tabular-nums">
                  {formatPaiseToInr(
                    data.subscription?.monthlyPriceSnapshotPaise ?? 9900
                  )}{' '}
                  / month after free trial
                </p>
              </div>
              <StatusText status={data.subscriptionState.effectiveStatus} />
            </div>

            <p className="mt-4 text-sm text-slate-700">
              {data.subscriptionState.reason}
            </p>

            <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3 border-t border-slate-100 pt-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Trial Started</dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {formatIstDate(data.subscription?.trialStartedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">
                  {data.subscriptionState.effectiveStatus === 'ACTIVE'
                    ? 'Current Period Ends'
                    : 'Trial Ends'}
                </dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {formatIstDate(data.subscriptionState.activeEndDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Grace Period Ends</dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {formatIstDate(data.subscriptionState.gracePeriodEndsAt)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">
              Plan Capacity & Included Features
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 mb-5">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">
                  Active & Paused Customers
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {data.usage.activeOrPausedCustomers} /{' '}
                  {data.usage.customerLimit}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">
                  Active Delivery Employees
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {data.usage.activeEmployees} / {data.usage.employeeLimit}
                </p>
              </div>
            </div>

            {data.subscription?.planId?.features && (
              <ul className="space-y-2 text-sm text-slate-700">
                {data.subscription.planId.features.map((feat) => (
                  <li key={feat} className="flex items-center gap-2.5">
                    <CheckCircle2
                      className="h-4 w-4 text-teal-700 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-sky-200 bg-sky-50 p-5 text-sm text-sky-950">
            <h3 className="font-semibold">Need to renew or upgrade?</h3>
            <p className="mt-1 text-xs text-sky-900">
              Online self-serve payments will be added in an upcoming release.
              Contact DailyDoodh support to renew or upgrade your shop plan.
            </p>
            {(data.supportContact.email || data.supportContact.mobile) && (
              <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium">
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
          </section>
        </div>
      )}
    </AppShell>
  );
}
