import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeftRight,
  Edit3,
  History,
  PauseCircle,
  PlayCircle,
  Plus,
  StopCircle,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { ApiClientError } from '../../services/apiClient';
import { customerSubscriptionApi } from '../../services/customerSubscriptionApi';
import { productApi } from '../../services/productApi';
import type {
  CustomerRecord,
  CustomerSubscriptionRecord,
  CustomerSubscriptionStatus,
} from '../../types/api';
import {
  formatFrequencyLabel,
  formatPaiseToInr,
  formatQuantityWithUnit,
  formatRatePerUnit,
  getCurrentIstMonth,
  getTodayIstIsoDate,
} from '../../utils/formatters';
import { CustomerMonthlyCalendarPanel } from './CustomerMonthlyCalendarPanel';
import { SubscriptionFormModal } from './SubscriptionFormModal';
import { SubscriptionHistoryModal } from './SubscriptionHistoryModal';
import { TemporaryFulfilmentModal } from './TemporaryFulfilmentModal';

interface CustomerSubscriptionsTabProps {
  customer: CustomerRecord;
  isReadOnly: boolean;
}

interface StatusActionState {
  subscription: CustomerSubscriptionRecord;
  nextStatus: CustomerSubscriptionStatus;
}

export function CustomerSubscriptionsTab({
  customer,
  isReadOnly,
}: CustomerSubscriptionsTabProps) {
  const { t } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();
  const currentMonth = getCurrentIstMonth();
  const todayIst = getTodayIstIsoDate();

  const [addOpen, setAddOpen] = useState(false);
  const [editSub, setEditSub] = useState<CustomerSubscriptionRecord | null>(
    null
  );
  const [historySub, setHistorySub] =
    useState<CustomerSubscriptionRecord | null>(null);
  const [tempSwitchState, setTempSwitchState] = useState<{
    open: boolean;
    subscription: CustomerSubscriptionRecord | null;
  }>({ open: false, subscription: null });
  const [statusAction, setStatusAction] = useState<StatusActionState | null>(
    null
  );
  const [actionEffectiveDate, setActionEffectiveDate] = useState(todayIst);
  const [actionReason, setActionReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const subsQuery = useQuery({
    queryKey: ['customer-subscriptions', customer._id, currentMonth],
    queryFn: () =>
      customerSubscriptionApi.listForCustomer(customer._id, currentMonth),
  });

  const productsQuery = useQuery({
    queryKey: ['products', 'all-for-subscriptions'],
    queryFn: async () => {
      const firstPage = await productApi.list({
        status: 'ALL',
        page: 1,
        limit: 100,
      });
      const allItems = [...firstPage.items];
      const totalPages = Math.min(firstPage.pagination.totalPages ?? 1, 5);
      for (let page = 2; page <= totalPages; page += 1) {
        const nextPage = await productApi.list({
          status: 'ALL',
          page,
          limit: 100,
        });
        allItems.push(...nextPage.items);
      }
      const deduped = Array.from(
        new Map(allItems.map((item) => [item._id, item])).values()
      );
      return {
        items: deduped,
        pagination: firstPage.pagination,
      };
    },
  });

  const statusMutation = useMutation({
    mutationFn: () => {
      if (!statusAction) {
        throw new Error(t('shop:subscriptions.tab.statusModal.noActionSelected'));
      }
      return customerSubscriptionApi.updateStatus(statusAction.subscription._id, {
        status: statusAction.nextStatus,
        effectiveDate: actionEffectiveDate,
        reason: actionReason.trim() || undefined,
        expectedVersion: statusAction.subscription.version,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['customer-detail', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-subscriptions', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-monthly-calendar', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['shop-subscriptions-overview'],
        }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['daily-requirements'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-deliveries'] }),
      ]);
      setStatusAction(null);
      setActionError(null);
    },
    onError: (err) => {
      setActionError(
        err instanceof ApiClientError
          ? err.message
          : t('shop:subscriptions.tab.statusModal.updateError')
      );
    },
  });

  const openStatusAction = (
    subscription: CustomerSubscriptionRecord,
    nextStatus: CustomerSubscriptionStatus
  ) => {
    setStatusAction({ subscription, nextStatus });
    setActionEffectiveDate(todayIst);
    setActionReason(
      nextStatus === 'PAUSED'
        ? t('shop:subscriptions.tab.statusModal.defaultReasonPaused')
        : nextStatus === 'STOPPED'
        ? t('shop:subscriptions.tab.statusModal.defaultReasonStopped')
        : t('shop:subscriptions.tab.statusModal.defaultReasonResumed')
    );
    setActionError(null);
  };

  const handleStatusSubmit = (e: FormEvent) => {
    e.preventDefault();
    setActionError(null);
    statusMutation.mutate();
  };

  const items = subsQuery.data?.items ?? [];
  const products = productsQuery.data?.items ?? [];

  return (
    <div className="space-y-5">
      {/* Header & Add Action */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {t('shop:subscriptions.tab.headerTitle')}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            {t('shop:subscriptions.tab.headerSubtitle')}
          </p>
        </div>
        {!isReadOnly && customer.status !== 'INACTIVE' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setTempSwitchState({ open: true, subscription: null })
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              <span>{t('shop:subscriptions.fulfilment.tempSwitchButton')}</span>
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('shop:subscriptions.tab.addSubscription')}</span>
            </button>
          </div>
        )}
      </section>

      {customer.status !== 'ACTIVE' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-2.5 text-xs text-amber-950">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
          <span>
            {t('shop:subscriptions.tab.customerStatusPrefix')}
            <strong>
              {t(`common:status.${customer.status}`, {
                defaultValue: customer.status,
              })}
            </strong>
            .
            {customer.status === 'PAUSED'
              ? t('shop:subscriptions.tab.pausedNotice')
              : t('shop:subscriptions.tab.inactiveNotice')}
          </span>
        </div>
      )}

      {subsQuery.isLoading && (
        <LoadingState label={t('shop:subscriptions.tab.loading')} />
      )}

      {subsQuery.isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          {subsQuery.error instanceof Error
            ? subsQuery.error.message
            : t('shop:subscriptions.tab.loadError')}
        </div>
      )}

      {subsQuery.data && items.length === 0 && (
        <EmptyState
          title={t('shop:subscriptions.tab.emptyTitle')}
          description={t('shop:subscriptions.tab.emptyDescription')}
          action={
            !isReadOnly && customer.status !== 'INACTIVE' ? (
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{t('shop:subscriptions.tab.addFirstSubscription')}</span>
              </button>
            ) : undefined
          }
        />
      )}

      {items.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((sub) => {
            const rev = sub.currentRevision;
            const prod = sub.product;
            const isStopped = sub.status === 'STOPPED';

            return (
              <article
                key={sub._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-slate-500">
                      {sub.subscriptionCode} ·{' '}
                      {t(`shop:staff.shifts.${sub.deliveryShift}`, {
                        defaultValue: sub.deliveryShift,
                      })}
                    </p>
                    <h4 className="mt-0.5 text-base font-bold text-slate-900">
                      {prod?.name ?? t('shop:subscriptions.overview.fallbacks.product')}
                    </h4>
                  </div>
                  <StatusText status={sub.status} />
                </div>

                <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                  <div>
                    <dt className="text-slate-500">
                      {t('shop:subscriptions.tab.card.quantity')}
                    </dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                      {rev && prod
                        ? formatQuantityWithUnit(
                            rev.quantityBase,
                            prod.baseUnit,
                            prod.displayUnit
                          )
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">
                      {t('shop:subscriptions.tab.card.frequency')}
                    </dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {rev
                        ? formatFrequencyLabel(
                            rev.frequency,
                            rev.selectedWeekdays,
                            rev.intervalDays
                          )
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">
                      {t('shop:subscriptions.tab.card.applicableRate')}
                    </dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                      {sub.effectiveRate && prod
                        ? formatRatePerUnit(
                            sub.effectiveRate.pricePaise,
                            prod.baseUnit
                          )
                        : t('shop:subscriptions.tab.card.rateNotSet')}
                    </dd>
                    <dd className="text-[11px] text-slate-500">
                      {rev?.pricingMode === 'CUSTOMER_FIXED_RATE'
                        ? t('shop:subscriptions.tab.card.customerFixed')
                        : t('shop:subscriptions.tab.card.standardRate')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">
                      {t('shop:subscriptions.tab.card.estLabel', {
                        month: sub.monthEstimate?.month ?? currentMonth,
                      })}
                    </dt>
                    <dd className="mt-0.5 font-mono font-bold text-teal-700 tabular-nums">
                      {sub.monthEstimate?.estimatedMonthlyChargesPaise !== null &&
                      sub.monthEstimate?.estimatedMonthlyChargesPaise !== undefined
                        ? formatPaiseToInr(
                            sub.monthEstimate.estimatedMonthlyChargesPaise
                          )
                        : '—'}
                    </dd>
                    <dd className="text-[11px] text-slate-500 tabular-nums">
                      {t('shop:subscriptions.tab.card.daysCount', {
                        count: sub.monthEstimate?.scheduledDeliveries ?? 0,
                      })}
                      {prod && sub.monthEstimate
                        ? ` · ${formatQuantityWithUnit(
                            sub.monthEstimate.totalExpectedQuantityBase,
                            prod.baseUnit,
                            prod.displayUnit
                          )}`
                        : ''}
                    </dd>
                  </div>
                </dl>

                <p className="text-[11px] text-slate-500 font-mono">
                  {t('shop:subscriptions.tab.card.startedLabel', {
                    date: sub.initialStartDate ?? rev?.effectiveFromDate ?? '—',
                  })}
                  {rev
                    ? t('shop:subscriptions.tab.card.revFrom', {
                        num: rev.revisionNumber,
                        date: rev.effectiveFromDate,
                      })
                    : ''}
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setHistorySub(sub)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>{t('shop:subscriptions.tab.actions.history')}</span>
                  </button>

                  {!isReadOnly && !isStopped && customer.status !== 'INACTIVE' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditSub(sub)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>{t('shop:subscriptions.tab.actions.edit')}</span>
                      </button>

                      {sub.status === 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() =>
                            setTempSwitchState({ open: true, subscription: sub })
                          }
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5" />
                          <span>
                            {t('shop:subscriptions.fulfilment.tempSwitchShort')}
                          </span>
                        </button>
                      )}

                      {sub.status === 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() => openStatusAction(sub, 'PAUSED')}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 cursor-pointer"
                        >
                          <PauseCircle className="h-3.5 w-3.5" />
                          <span>{t('shop:subscriptions.tab.actions.pause')}</span>
                        </button>
                      )}

                      {sub.status === 'PAUSED' && (
                        <button
                          type="button"
                          onClick={() => openStatusAction(sub, 'ACTIVE')}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                        >
                          <PlayCircle className="h-3.5 w-3.5" />
                          <span>{t('shop:subscriptions.tab.actions.resume')}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openStatusAction(sub, 'STOPPED')}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <StopCircle className="h-3.5 w-3.5" />
                        <span>{t('shop:subscriptions.tab.actions.stop')}</span>
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Read-Only Monthly Preview Calendar */}
      <CustomerMonthlyCalendarPanel customerId={customer._id} products={products} />

      {tempSwitchState.open && (
        <TemporaryFulfilmentModal
          customer={customer}
          subscriptions={subsQuery.data?.items ?? []}
          initialSubscription={tempSwitchState.subscription}
          onClose={() =>
            setTempSwitchState({ open: false, subscription: null })
          }
        />
      )}

      {addOpen && (
        <SubscriptionFormModal
          customerId={customer._id}
          customerName={customer.fullName}
          customerPreferredShift={customer.preferredShift}
          products={products}
          productsLoading={productsQuery.isLoading}
          productsError={
            productsQuery.isError
              ? productsQuery.error instanceof Error
                ? productsQuery.error.message
                : t('shop:subscriptions.tab.productsLoadError')
              : null
          }
          onRetryProducts={() => {
            void productsQuery.refetch();
          }}
          onClose={() => setAddOpen(false)}
        />
      )}

      {editSub && (
        <SubscriptionFormModal
          customerId={customer._id}
          customerName={customer.fullName}
          customerPreferredShift={customer.preferredShift}
          products={products}
          productsLoading={productsQuery.isLoading}
          productsError={
            productsQuery.isError
              ? productsQuery.error instanceof Error
                ? productsQuery.error.message
                : t('shop:subscriptions.tab.productsLoadError')
              : null
          }
          onRetryProducts={() => {
            void productsQuery.refetch();
          }}
          subscription={editSub}
          onClose={() => setEditSub(null)}
        />
      )}

      {historySub && (
        <SubscriptionHistoryModal
          subscription={historySub}
          onClose={() => setHistorySub(null)}
        />
      )}

      {statusAction && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sub-status-title"
        >
          <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2
                id="sub-status-title"
                className="text-base font-semibold text-slate-900"
              >
                {statusAction.nextStatus === 'PAUSED'
                  ? t('shop:subscriptions.tab.statusModal.pauseTitle')
                  : statusAction.nextStatus === 'STOPPED'
                  ? t('shop:subscriptions.tab.statusModal.stopTitle')
                  : t('shop:subscriptions.tab.statusModal.resumeTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setStatusAction(null)}
                aria-label={t('common:actions.close')}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleStatusSubmit} className="p-5 space-y-4">
              <p className="text-xs text-slate-700">
                {statusAction.subscription.subscriptionCode} ·{' '}
                {statusAction.subscription.product?.name ??
                  t('shop:subscriptions.overview.fallbacks.product')}{' '}
                (
                {t(`shop:staff.shifts.${statusAction.subscription.deliveryShift}`, {
                  defaultValue: statusAction.subscription.deliveryShift,
                })}
                )
              </p>

              {statusAction.nextStatus === 'STOPPED' && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                  {t('shop:subscriptions.tab.statusModal.stoppedWarning')}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:subscriptions.tab.statusModal.effectiveDateLabel')}
                </label>
                <input
                  type="date"
                  required
                  min={todayIst}
                  value={actionEffectiveDate}
                  onChange={(e) => setActionEffectiveDate(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:subscriptions.tab.statusModal.reasonNotesLabel')}
                </label>
                <input
                  type="text"
                  maxLength={240}
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {actionError && (
                <div
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                  role="alert"
                >
                  {actionError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setStatusAction(null)}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {t('common:actions.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={statusMutation.isPending}
                  className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer ${
                    statusAction.nextStatus === 'STOPPED'
                      ? 'bg-red-700 hover:bg-red-800'
                      : 'bg-teal-700 hover:bg-teal-800'
                  }`}
                >
                  {statusMutation.isPending
                    ? t('shop:subscriptions.tab.statusModal.updating')
                    : statusAction.nextStatus === 'PAUSED'
                    ? t('shop:subscriptions.tab.statusModal.confirmPause')
                    : statusAction.nextStatus === 'STOPPED'
                    ? t('shop:subscriptions.tab.statusModal.stopSubscription')
                    : t('shop:subscriptions.tab.statusModal.resumeSubscription')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
