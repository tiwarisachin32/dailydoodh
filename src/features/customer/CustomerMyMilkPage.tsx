import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarDays,
  CalendarOff,
  ChevronDown,
  ChevronUp,
  Info,
  Milk,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { CustomerShell } from '../../layouts/CustomerShell';
import { customerPortalApi } from '../../services/customerPortalApi';
import type {
  CustomerMilkRequestType,
  CustomerPortalSubscriptionSummary,
} from '../../types/api';
import {
  formatFrequencyLabel,
  formatQuantityWithUnit,
} from '../../utils/formatters';
import {
  formatBusinessDateShort,
  formatEffectiveRate,
} from './customerPortalDisplay';
import {
  CustomerMilkRequestModal,
  type CustomerMilkRequestModalPrefill,
} from './CustomerMilkRequestModal';
import { CustomerMyRequestsSection } from './CustomerMyRequestsSection';

function SubscriptionDetailCard({
  sub,
  canSubmitRequests,
  onOpenRequest,
}: {
  sub: CustomerPortalSubscriptionSummary;
  canSubmitRequests: boolean;
  onOpenRequest: (type: CustomerMilkRequestType, subscriptionId: string) => void;
}) {
  const { t, i18n } = useTranslation(['auth', 'common']);
  const rateLabel = formatEffectiveRate(
    sub.effectivePricePaise,
    sub.effectivePricingQuantityBase,
    sub.baseUnit,
    sub.displayUnit
  );

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Milk className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-mono font-semibold text-teal-700">
              {sub.subscriptionCode}
            </p>
            <h3 className="text-base font-bold text-slate-900">
              {sub.productName}
            </h3>
          </div>
        </div>
        <StatusText status={sub.status} />
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 pt-3 border-t border-slate-100 text-sm">
        <div>
          <dt className="text-xs text-slate-500">
            {t('auth:customerPortal.myMilk.quantityLabel')}
          </dt>
          <dd className="mt-0.5 font-bold text-slate-900 tabular-nums">
            {formatQuantityWithUnit(
              sub.quantityBase,
              sub.baseUnit,
              sub.displayUnit
            )}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-slate-500">
            {t('auth:customerPortal.myMilk.priceLabel')}
          </dt>
          <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
            {rateLabel ?? t('auth:customerPortal.ratePending')}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-slate-500">
            {t('auth:customerPortal.myMilk.shiftLabel')}
          </dt>
          <dd className="mt-0.5 font-medium text-slate-900">
            {t(`auth:customerPortal.shifts.${sub.deliveryShift}`)}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-slate-500">
            {t('auth:customerPortal.myMilk.fulfilmentLabel')}
          </dt>
          <dd className="mt-0.5 font-medium text-slate-900">
            {t(`auth:customerPortal.fulfilment.${sub.fulfilmentMode}`)}
          </dd>
        </div>

        <div className="col-span-2 sm:col-span-2">
          <dt className="text-xs text-slate-500">
            {t('auth:customerPortal.myMilk.frequencyLabel')}
          </dt>
          <dd className="mt-0.5 font-medium text-slate-900">
            {formatFrequencyLabel(
              sub.frequency,
              sub.selectedWeekdays,
              sub.intervalDays
            )}
          </dd>
        </div>

        <div className="col-span-2 sm:col-span-3 pt-2 border-t border-slate-100 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
          <span>
            <span className="font-medium text-slate-700">
              {t('auth:customerPortal.myMilk.effectiveFromLabel')}:
            </span>{' '}
            {sub.effectiveFromDate
              ? formatBusinessDateShort(sub.effectiveFromDate, i18n.language)
              : '—'}
          </span>
          {sub.effectiveToDateExclusive && (
            <span>
              <span className="font-medium text-slate-700">
                {t('auth:customerPortal.myMilk.effectiveUntilLabel')}:
              </span>{' '}
              {formatBusinessDateShort(
                sub.effectiveToDateExclusive,
                i18n.language
              )}
            </span>
          )}
        </div>
      </dl>

      {canSubmitRequests && (
        <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
          {sub.status === 'ACTIVE' && (
            <button
              type="button"
              onClick={() => onOpenRequest('SKIP_DELIVERY', sub._id)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer"
            >
              <CalendarOff className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <span>{t('auth:customerPortal.requests.actions.skip')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenRequest('SUBSCRIPTION_CHANGE', sub._id)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 text-xs font-semibold text-teal-900 hover:bg-teal-100 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <span>{t('auth:customerPortal.requests.actions.requestChange')}</span>
          </button>
        </div>
      )}
    </article>
  );
}

export function CustomerMyMilkPage() {
  const { t } = useTranslation(['nav', 'auth']);
  const [showInactive, setShowInactive] = useState(false);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestPrefill, setRequestPrefill] =
    useState<CustomerMilkRequestModalPrefill | null>(null);

  const subsQuery = useQuery({
    queryKey: ['customer-portal-subscriptions'],
    queryFn: () => customerPortalApi.getSubscriptions(),
  });

  const optionsQuery = useQuery({
    queryKey: ['customer-portal-request-options'],
    queryFn: () => customerPortalApi.getRequestOptions(),
  });

  const data = subsQuery.data;
  const activeSubs =
    data?.subscriptions.filter((s) => s.status === 'ACTIVE') ?? [];
  const otherSubs =
    data?.subscriptions.filter((s) => s.status !== 'ACTIVE') ?? [];
  const canSubmitRequests = Boolean(
    data &&
      !data.subscriptionState.isReadOnly &&
      data.customer.status === 'ACTIVE' &&
      (optionsQuery.data?.canSubmitRequests ?? true)
  );
  const hasActiveVacations =
    (optionsQuery.data?.activeVacations.length ?? 0) > 0;

  const openRequest = (
    requestType: CustomerMilkRequestType,
    subscriptionId?: string
  ) => {
    setRequestPrefill({
      requestType,
      subscriptionId,
      startDate: data?.asOfDate,
    });
    setRequestModalOpen(true);
  };

  return (
    <CustomerShell title={t('nav:customer.myMilk', { defaultValue: 'My Milk' })}>
      <div className="space-y-5">
        {subsQuery.isLoading && (
          <LoadingState
            label={t('auth:customerPortal.myMilk.loading', {
              defaultValue: 'Loading your milk subscriptions...',
            })}
          />
        )}

        {subsQuery.isError && (
          <div
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2.5"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {subsQuery.error instanceof Error
                ? subsQuery.error.message
                : t('auth:customerPortal.loadError')}
            </span>
          </div>
        )}

        {data && (
          <>
            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {t('auth:customerPortal.myMilk.title')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {t('auth:customerPortal.myMilk.subtitle', {
                      shopName: data.shop.shopName,
                    })}
                  </p>
                </div>
                <Link
                  to="/customer/calendar"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <CalendarDays className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  <span>{t('auth:customerPortal.openCalendarAction')}</span>
                </Link>
              </div>
              {canSubmitRequests && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openRequest('VACATION')}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer"
                  >
                    <Sun className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>{t('auth:customerPortal.requests.actions.vacation')}</span>
                  </button>
                  {hasActiveVacations && (
                    <button
                      type="button"
                      onClick={() => openRequest('VACATION_RESUME')}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                    >
                      <RefreshCw className="h-4 w-4 text-amber-700" aria-hidden="true" />
                      <span>
                        {t('auth:customerPortal.requests.actions.resumeVacation')}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </section>

            {data.subscriptionState.isReadOnly && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
                <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{t('auth:customerPortal.readOnlyShopNotice')}</span>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-600 flex items-start gap-2">
              <Info className="h-4 w-4 shrink-0 text-slate-500 mt-0.5" aria-hidden="true" />
              <span>{t('auth:customerPortal.myMilk.readOnlyNote')}</span>
            </div>

            {activeSubs.length === 0 ? (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                {t('auth:customerPortal.noActiveSubscriptions')}
              </section>
            ) : (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-700">
                  {t('auth:customerPortal.myMilk.activeHeading', {
                    count: activeSubs.length,
                  })}
                </h3>
                <div className="space-y-3">
                  {activeSubs.map((sub) => (
                    <SubscriptionDetailCard
                      key={sub._id}
                      sub={sub}
                      canSubmitRequests={canSubmitRequests}
                      onOpenRequest={openRequest}
                    />
                  ))}
                </div>
              </section>
            )}

            {otherSubs.length > 0 && (
              <section className="space-y-3">
                <button
                  type="button"
                  onClick={() => setShowInactive((prev) => !prev)}
                  className="w-full flex min-h-[44px] items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <span>
                    {t('auth:customerPortal.myMilk.otherHeading', {
                      count: otherSubs.length,
                    })}
                  </span>
                  {showInactive ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                {showInactive && (
                  <div className="space-y-3">
                    {otherSubs.map((sub) => (
                      <SubscriptionDetailCard
                        key={sub._id}
                        sub={sub}
                        canSubmitRequests={canSubmitRequests}
                        onOpenRequest={openRequest}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* My Requests Section inside My Milk */}
            <CustomerMyRequestsSection />
          </>
        )}
      </div>

      <CustomerMilkRequestModal
        open={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        prefill={requestPrefill}
      />
    </CustomerShell>
  );
}
