import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Settings2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { ApiClientError } from '../../services/apiClient';
import { customerPortalApi } from '../../services/customerPortalApi';
import type {
  CustomerMilkRequestStatus,
  CustomerMilkRequestType,
  ShopCustomerRequestItem,
} from '../../types/api';
import {
  formatIstDate,
  formatMobileDisplay,
  formatPaiseToInr,
  formatQuantityWithUnit,
} from '../../utils/formatters';
import { CustomerRequestPolicyModal } from './CustomerRequestPolicyModal';

const STATUS_FILTERS: Array<'ALL' | CustomerMilkRequestStatus> = [
  'PENDING',
  'APPLIED',
  'REJECTED',
  'CANCELLED',
  'ALL',
];

const REQUEST_TYPES: Array<'ALL' | CustomerMilkRequestType> = [
  'ALL',
  'SKIP_DELIVERY',
  'QUANTITY_OVERRIDE',
  'EXTRA_MILK',
  'VACATION',
  'VACATION_RESUME',
  'SUBSCRIPTION_CHANGE',
];

const STATUS_STYLES: Record<CustomerMilkRequestStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-900',
  APPROVED: 'bg-teal-100 text-teal-900',
  APPLIED: 'bg-emerald-100 text-emerald-900',
  REJECTED: 'bg-rose-100 text-rose-900',
  CANCELLED: 'bg-slate-200 text-slate-700',
};

interface CustomerRequestsPanelProps {
  isReadOnly: boolean;
}

export function CustomerRequestsPanel({
  isReadOnly,
}: CustomerRequestsPanelProps) {
  const { t, i18n } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();
  const intlLocale = i18n.language as 'en-IN' | 'hi-IN' | 'te-IN';

  const [statusFilter, setStatusFilter] = useState<
    'ALL' | CustomerMilkRequestStatus
  >('PENDING');
  const [typeFilter, setTypeFilter] = useState<'ALL' | CustomerMilkRequestType>(
    'ALL'
  );
  const [shiftFilter, setShiftFilter] = useState<
    'ALL' | 'ALL_SHIFTS' | 'MORNING' | 'EVENING'
  >('ALL');
  const [page, setPage] = useState(1);

  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const requestsQuery = useQuery({
    queryKey: ['shop-customer-requests', statusFilter, typeFilter, shiftFilter, page],
    queryFn: () =>
      customerPortalApi.listShopRequests({
        status: statusFilter,
        requestType: typeFilter,
        shift: shiftFilter,
        page,
        limit: 20,
      }),
  });

  const invalidateRelated = () => {
    void queryClient.invalidateQueries({ queryKey: ['shop-customer-requests'] });
    void queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] });
  };

  const approveMutation = useMutation({
    mutationFn: (requestId: string) =>
      customerPortalApi.approveShopRequest(requestId),
    onSuccess: (res) => {
      setRejectingId(null);
      setRejectReason('');
      setBanner({
        type: 'success',
        text: t('shop:customerRequests.messages.approvedSuccess', {
          code: res.request.requestCode,
        }),
      });
      invalidateRelated();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:customerRequests.messages.approveFailed'),
      });
      invalidateRelated();
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      customerPortalApi.rejectShopRequest(id, reason),
    onSuccess: (res) => {
      setRejectingId(null);
      setRejectReason('');
      setBanner({
        type: 'success',
        text: t('shop:customerRequests.messages.rejectedSuccess', {
          code: res.request.requestCode,
        }),
      });
      invalidateRelated();
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:customerRequests.messages.rejectFailed'),
      });
    },
  });

  const formatDelta = (item: ShopCustomerRequestItem) => {
    if (
      item.estimatedDeltaAmountPaise === null ||
      item.estimatedDeltaAmountPaise === undefined
    ) {
      return null;
    }
    const sign =
      item.estimatedDeltaAmountPaise > 0
        ? '+'
        : item.estimatedDeltaAmountPaise < 0
          ? '-'
          : '';
    return `${sign}${formatPaiseToInr(
      Math.abs(item.estimatedDeltaAmountPaise),
      intlLocale
    )}`;
  };

  const data = requestsQuery.data;
  const items = data?.items ?? [];
  const counts = data?.counts;
  const policy = data?.policy;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                {t('shop:customerRequests.title')}
              </h2>
              {counts && counts.pending > 0 && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900 tabular-nums">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {t('shop:customerRequests.pendingBadge', {
                      count: counts.pending,
                    })}
                  </span>
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              {policy?.policyEnabled
                ? t('shop:customerRequests.policyActiveHint', {
                    morning: `${policy.morningCutoff.daysBefore === 0 ? t('shop:customerRequests.policy.sameDay') : t('shop:customerRequests.policy.nDaysBefore', { count: policy.morningCutoff.daysBefore })} ${policy.morningCutoff.timeHhMm}`,
                    evening: `${policy.eveningCutoff.daysBefore === 0 ? t('shop:customerRequests.policy.sameDay') : t('shop:customerRequests.policy.nDaysBefore', { count: policy.eveningCutoff.daysBefore })} ${policy.eveningCutoff.timeHhMm}`,
                  })
                : t('shop:customerRequests.policyManualHint')}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setPolicyModalOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            <Settings2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <span>{t('shop:customerRequests.policyButton')}</span>
          </button>
        </div>

        {/* Status tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
          {STATUS_FILTERS.map((st) => {
            const active = statusFilter === st;
            const countVal =
              st === 'PENDING'
                ? counts?.pending
                : st === 'APPLIED'
                  ? counts?.applied
                  : st === 'REJECTED'
                    ? counts?.rejected
                    : st === 'CANCELLED'
                      ? counts?.cancelled
                      : counts?.total;
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                  active
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t(`shop:customerRequests.statuses.${st}`)}
                {typeof countVal === 'number' ? ` (${countVal})` : ''}
              </button>
            );
          })}
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            aria-label={t('shop:customerRequests.filterTypeLabel')}
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as 'ALL' | CustomerMilkRequestType);
              setPage(1);
            }}
            className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800"
          >
            {REQUEST_TYPES.map((rt) => (
              <option key={rt} value={rt}>
                {t(`shop:customerRequests.types.${rt}`)}
              </option>
            ))}
          </select>

          <select
            aria-label={t('shop:customerRequests.filterShiftLabel')}
            value={shiftFilter}
            onChange={(e) => {
              setShiftFilter(
                e.target.value as 'ALL' | 'ALL_SHIFTS' | 'MORNING' | 'EVENING'
              );
              setPage(1);
            }}
            className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800"
          >
            <option value="ALL">
              {t('shop:customerRequests.shifts.ALL')}
            </option>
            <option value="MORNING">
              {t('shop:customerRequests.shifts.MORNING')}
            </option>
            <option value="EVENING">
              {t('shop:customerRequests.shifts.EVENING')}
            </option>
            <option value="ALL_SHIFTS">
              {t('shop:customerRequests.shifts.ALL_SHIFTS')}
            </option>
          </select>
        </div>
      </section>

      {banner && (
        <div
          role={banner.type === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl border p-3.5 text-xs font-medium flex items-start justify-between gap-3 ${
            banner.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <span className="flex items-start gap-2">
            {banner.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{banner.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {requestsQuery.isLoading && <LoadingState />}

      {requestsQuery.isError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 flex items-start gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {requestsQuery.error instanceof Error
              ? requestsQuery.error.message
              : t('shop:customerRequests.messages.loadFailed')}
          </span>
        </div>
      )}

      {!requestsQuery.isLoading && !requestsQuery.isError && items.length === 0 && (
        <EmptyState
          title={t('shop:customerRequests.emptyTitle')}
          description={t('shop:customerRequests.emptyDesc')}
        />
      )}

      {items.length > 0 && (
        <div className="space-y-3">
          {items.map((item) => {
            const deltaText = formatDelta(item);
            const isPending = item.status === 'PENDING';
            const isRejecting = rejectingId === item._id;
            const lateBlocked =
              Boolean(item.isLateRequest) &&
              policy?.allowOwnerLateApproval === false;

            return (
              <article
                key={item._id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {item.requestCode}
                      </span>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${STATUS_STYLES[item.status]}`}
                      >
                        {t(`shop:customerRequests.statuses.${item.status}`)}
                      </span>
                      {item.approvalSource === 'AUTO_POLICY' && (
                        <span className="rounded-lg bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800 border border-teal-200">
                          {t('shop:customerRequests.badges.autoApproved')}
                        </span>
                      )}
                      {item.isLateRequest && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900 border border-amber-200">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {t('shop:customerRequests.badges.afterCutoff')}
                          </span>
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                      {item.customerName}{' '}
                      <span className="font-mono text-xs font-normal text-slate-500">
                        ({item.customerCode})
                      </span>
                    </h3>
                    <p className="text-xs text-slate-600">
                      {formatMobileDisplay(item.customerMobile)} ·{' '}
                      {t(`shop:customerRequests.types.${item.requestType}`)}
                      {item.productName ? ` · ${item.productName}` : ''}
                    </p>
                  </div>

                  <div className="text-left sm:text-right text-xs text-slate-600 tabular-nums">
                    <p className="font-semibold text-slate-900">
                      {formatIstDate(item.startDate)}
                      {item.endDateInclusive !== item.startDate
                        ? ` – ${formatIstDate(item.endDateInclusive)}`
                        : ''}
                    </p>
                    <p>
                      {t(`shop:customerRequests.shifts.${item.applicableShift}`)}
                    </p>
                  </div>
                </div>

                {/* Quantity & Server-Calculated Price Impact */}
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700 tabular-nums">
                  {item.currentQuantityBase !== null &&
                    item.baseUnit &&
                    item.displayUnit && (
                      <span>
                        <span className="text-slate-500">
                          {t('shop:customerRequests.labels.currentQty')}:{' '}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatQuantityWithUnit(
                            item.currentQuantityBase,
                            item.baseUnit,
                            item.displayUnit
                          )}
                        </span>
                      </span>
                    )}
                  {item.requestedQuantityBase !== null &&
                    item.baseUnit &&
                    item.displayUnit && (
                      <span>
                        <span className="text-slate-500">
                          {t('shop:customerRequests.labels.requestedQty')}:{' '}
                        </span>
                        <span className="font-bold text-teal-800">
                          {formatQuantityWithUnit(
                            item.requestedQuantityBase,
                            item.baseUnit,
                            item.displayUnit
                          )}
                        </span>
                      </span>
                    )}
                  {item.extraQuantityBase !== null &&
                    item.baseUnit &&
                    item.displayUnit && (
                      <span>
                        <span className="text-slate-500">
                          {t('shop:customerRequests.labels.extraQty')}:{' '}
                        </span>
                        <span className="font-bold text-teal-800">
                          +
                          {formatQuantityWithUnit(
                            item.extraQuantityBase,
                            item.baseUnit,
                            item.displayUnit
                          )}
                        </span>
                      </span>
                    )}
                  {deltaText && (
                    <span>
                      <span className="text-slate-500">
                        {t('shop:customerRequests.labels.priceImpact')}:{' '}
                      </span>
                      <span className="font-bold text-slate-900">
                        {deltaText}
                      </span>
                    </span>
                  )}
                </div>

                {item.reason && (
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">
                      {t('shop:customerRequests.labels.customerNote')}:{' '}
                    </span>
                    “{item.reason}”
                  </p>
                )}

                {item.rejectionReason && (
                  <p className="text-xs text-rose-700 font-medium">
                    <span className="font-semibold">
                      {t('shop:customerRequests.labels.rejectionReason')}:{' '}
                    </span>
                    {item.rejectionReason}
                  </p>
                )}

                {item.applicationError && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-950 flex items-start gap-2">
                    <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                    <span>
                      {t('shop:customerRequests.labels.lastApplyError')}:{' '}
                      {item.applicationError}
                    </span>
                  </div>
                )}

                {isPending && !isReadOnly && (
                  <div className="pt-2 border-t border-slate-100 space-y-2.5">
                    {isRejecting ? (
                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-slate-700">
                          {t('shop:customerRequests.labels.rejectionReason')}
                        </label>
                        <input
                          type="text"
                          value={rejectReason}
                          maxLength={240}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder={t(
                            'shop:customerRequests.placeholders.rejectReason'
                          )}
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-700 focus:outline-none"
                        />
                        <div className="flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingId(null);
                              setRejectReason('');
                            }}
                            className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 cursor-pointer"
                          >
                            {t('common:actions.cancel')}
                          </button>
                          <button
                            type="button"
                            disabled={
                              !rejectReason.trim() || rejectMutation.isPending
                            }
                            onClick={() =>
                              rejectMutation.mutate({
                                id: item._id,
                                reason: rejectReason.trim(),
                              })
                            }
                            className="min-h-[42px] rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                          >
                            {t('shop:customerRequests.actions.confirmReject')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {lateBlocked && (
                          <span className="text-xs text-amber-800 mr-auto">
                            {t('shop:customerRequests.messages.lateBlocked')}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingId(item._id);
                            setRejectReason('');
                          }}
                          className="min-h-[44px] rounded-xl border border-rose-200 bg-white px-4 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                        >
                          {t('shop:customerRequests.actions.reject')}
                        </button>
                        <button
                          type="button"
                          disabled={approveMutation.isPending || lateBlocked}
                          onClick={() => approveMutation.mutate(item._id)}
                          className="min-h-[44px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
                        >
                          {approveMutation.isPending
                            ? t('shop:customerRequests.actions.approving')
                            : item.isLateRequest
                              ? t('shop:customerRequests.actions.approveLate')
                              : t('shop:customerRequests.actions.approve')}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}

          {data && data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
              <span>
                {t('shop:customers.list.pagination.pageOf', {
                  page: data.pagination.page,
                  totalPages: data.pagination.totalPages,
                })}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  {t('shop:customers.list.pagination.previous')}
                </button>
                <button
                  type="button"
                  disabled={page >= data.pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  {t('shop:customers.list.pagination.next')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {policyModalOpen && (
        <CustomerRequestPolicyModal
          isReadOnly={isReadOnly}
          onClose={() => setPolicyModalOpen(false)}
        />
      )}
    </div>
  );
}
