import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Clock,
  Info,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { customerPortalApi } from '../../services/customerPortalApi';
import type {
  CustomerMilkRequestDto,
  CustomerMilkRequestStatus,
} from '../../types/api';
import {
  formatPaiseToInr,
  formatQuantityWithUnit,
} from '../../utils/formatters';
import { formatBusinessDateShort } from './customerPortalDisplay';

const STATUS_FILTERS: Array<'ALL' | CustomerMilkRequestStatus> = [
  'ALL',
  'PENDING',
  'APPROVED',
  'APPLIED',
  'REJECTED',
  'CANCELLED',
];

const REQUEST_STATUS_STYLES: Record<
  CustomerMilkRequestStatus,
  { card: string; badge: string }
> = {
  PENDING: {
    card: 'border-dashed border-amber-300 bg-amber-50/40',
    badge: 'bg-amber-100 text-amber-900',
  },
  APPROVED: {
    card: 'border-teal-200 bg-teal-50/30',
    badge: 'bg-teal-100 text-teal-900',
  },
  APPLIED: {
    card: 'border-emerald-200 bg-emerald-50/30',
    badge: 'bg-emerald-100 text-emerald-900',
  },
  REJECTED: {
    card: 'border-rose-200 bg-rose-50/30',
    badge: 'bg-rose-100 text-rose-900',
  },
  CANCELLED: {
    card: 'border-slate-200 bg-slate-50',
    badge: 'bg-slate-200 text-slate-700',
  },
};

export function CustomerMyRequestsSection() {
  const { t, i18n } = useTranslation(['auth', 'common']);
  const queryClient = useQueryClient();
  const intlLocale = i18n.language as 'en-IN' | 'hi-IN' | 'te-IN';

  const [statusFilter, setStatusFilter] = useState<
    'ALL' | CustomerMilkRequestStatus
  >('ALL');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const requestsQuery = useQuery({
    queryKey: ['customer-portal-requests', statusFilter],
    queryFn: () => customerPortalApi.listRequests(statusFilter),
  });

  const cancelMutation = useMutation({
    mutationFn: (requestId: string) => customerPortalApi.cancelRequest(requestId),
    onSuccess: () => {
      setConfirmCancelId(null);
      setActionError(null);
      void queryClient.invalidateQueries({
        queryKey: ['customer-portal-requests'],
      });
    },
    onError: (err) => {
      setActionError(
        err instanceof Error
          ? err.message
          : t('auth:customerPortal.requests.errors.cancelFailed')
      );
    },
  });

  const data = requestsQuery.data;
  const requests = data?.requests ?? [];

  const formatDelta = (req: CustomerMilkRequestDto) => {
    if (req.estimatedDeltaAmountPaise === null) return null;
    const sign =
      req.estimatedDeltaAmountPaise > 0
        ? '+'
        : req.estimatedDeltaAmountPaise < 0
          ? '-'
          : '';
    return `${sign}${formatPaiseToInr(
      Math.abs(req.estimatedDeltaAmountPaise),
      intlLocale
    )}`;
  };

  return (
    <section
      id="my-requests"
      className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 scroll-mt-20"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            {t('auth:customerPortal.requests.myRequestsTitle')}
            {data ? ` (${data.counts.total})` : ''}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            {t('auth:customerPortal.requests.myRequestsSubtitle')}
          </p>
        </div>
        {data && data.counts.pending > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {t('auth:customerPortal.requests.pendingCountBadge', {
                count: data.counts.pending,
              })}
            </span>
          </span>
        )}
      </div>

      {/* Filter Bar */}
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label={t('auth:customerPortal.requests.filterLabel')}
      >
        {STATUS_FILTERS.map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t(`auth:customerPortal.requests.statusLabels.${st}`)}
            </button>
          );
        })}
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {requestsQuery.isLoading && (
        <p className="py-4 text-sm text-slate-500">
          {t('auth:customerPortal.requests.loadingList')}
        </p>
      )}

      {requestsQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {requestsQuery.error instanceof Error
              ? requestsQuery.error.message
              : t('auth:customerPortal.loadError')}
          </span>
        </div>
      )}

      {!requestsQuery.isLoading && !requestsQuery.isError && requests.length === 0 && (
        <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-600 flex items-start gap-2">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" aria-hidden="true" />
          <span>{t('auth:customerPortal.requests.noRequestsFound')}</span>
        </div>
      )}

      {requests.length > 0 && (
        <div className="space-y-3">
          {requests.map((req) => {
            const style = REQUEST_STATUS_STYLES[req.status];
            const deltaText = formatDelta(req);
            const canCancel =
              req.status === 'PENDING' && (data?.canSubmitRequests ?? false);
            const isConfirming = confirmCancelId === req._id;

            return (
              <article
                key={req._id}
                className={`rounded-xl border p-4 space-y-2.5 ${style.card}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono font-semibold text-slate-500">
                      {req.requestCode}
                    </p>
                    <h4 className="text-sm font-bold text-slate-900">
                      {t(
                        `auth:customerPortal.requests.types.${req.requestType}`
                      )}
                      {req.productName ? ` · ${req.productName}` : ''}
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {formatBusinessDateShort(req.startDate, i18n.language)}
                      {req.endDateInclusive !== req.startDate
                        ? ` – ${formatBusinessDateShort(
                            req.endDateInclusive,
                            i18n.language
                          )}`
                        : ''}
                      {' · '}
                      {req.applicableShift === 'ALL_SHIFTS'
                        ? t('auth:customerPortal.shifts.BOTH')
                        : t(`auth:customerPortal.shifts.${req.applicableShift}`)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 justify-end">
                    <span
                      className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-semibold ${style.badge}`}
                    >
                      {t(
                        `auth:customerPortal.requests.statusLabels.${req.status}`
                      )}
                    </span>
                    {req.approvalSource === 'AUTO_POLICY' && (
                      <span className="inline-flex items-center rounded-lg bg-teal-50 border border-teal-200 px-2 py-0.5 text-xs font-semibold text-teal-800">
                        {t('auth:customerPortal.requests.badges.autoApproved')}
                      </span>
                    )}
                    {req.approvalSource === 'MANUAL' &&
                      req.status === 'APPLIED' && (
                        <span className="inline-flex items-center rounded-lg bg-slate-100 border border-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          {t(
                            'auth:customerPortal.requests.badges.ownerApproved'
                          )}
                        </span>
                      )}
                    {req.isLateRequest && (
                      <span className="inline-flex items-center rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-900">
                        {t('auth:customerPortal.requests.badges.afterCutoff')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-700 tabular-nums">
                  {req.currentQuantityBase !== null &&
                    req.baseUnit &&
                    req.displayUnit && (
                      <span>
                        <span className="text-slate-500">
                          {t(
                            'auth:customerPortal.requests.reviewCurrentQtyLabel'
                          )}
                          :{' '}
                        </span>
                        <span className="font-semibold">
                          {formatQuantityWithUnit(
                            req.currentQuantityBase,
                            req.baseUnit,
                            req.displayUnit
                          )}
                        </span>
                      </span>
                    )}
                  {req.requestedQuantityBase !== null &&
                    req.baseUnit &&
                    req.displayUnit && (
                      <span>
                        <span className="text-slate-500">
                          {t(
                            'auth:customerPortal.requests.reviewRequestedQtyLabel'
                          )}
                          :{' '}
                        </span>
                        <span className="font-bold text-teal-800">
                          {formatQuantityWithUnit(
                            req.requestedQuantityBase,
                            req.baseUnit,
                            req.displayUnit
                          )}
                        </span>
                      </span>
                    )}
                  {req.extraQuantityBase !== null &&
                    req.baseUnit &&
                    req.displayUnit && (
                      <span>
                        <span className="text-slate-500">
                          {t('auth:customerPortal.requests.reviewExtraQtyLabel')}
                          :{' '}
                        </span>
                        <span className="font-bold text-teal-800">
                          +
                          {formatQuantityWithUnit(
                            req.extraQuantityBase,
                            req.baseUnit,
                            req.displayUnit
                          )}
                        </span>
                      </span>
                    )}
                  {deltaText && (
                    <span>
                      <span className="text-slate-500">
                        {t(
                          'auth:customerPortal.requests.estimatedPriceImpactLabel'
                        )}
                        :{' '}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {deltaText}
                      </span>
                    </span>
                  )}
                </div>

                {req.reason && (
                  <p className="text-xs text-slate-600">
                    “{req.reason}”
                  </p>
                )}

                {req.rejectionReason && (
                  <p className="text-xs text-rose-700 font-medium">
                    <span className="font-semibold">
                      {t('auth:customerPortal.requests.rejectionReasonLabel')}:{' '}
                    </span>
                    {req.rejectionReason}
                  </p>
                )}

                {req.status === 'PENDING' && req.applicationError && (
                  <p className="text-xs text-amber-900 bg-amber-50/80 border border-amber-200 rounded-lg px-2.5 py-1.5">
                    {t('auth:customerPortal.requests.pendingReviewHint')}
                  </p>
                )}

                {canCancel && (
                  <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-end gap-2">
                    {isConfirming ? (
                      <>
                        <span className="text-xs text-slate-700 mr-auto">
                          {t('auth:customerPortal.requests.cancelConfirmText')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(null)}
                          className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          {t('common:actions.back', { defaultValue: 'Keep' })}
                        </button>
                        <button
                          type="button"
                          disabled={cancelMutation.isPending}
                          onClick={() => cancelMutation.mutate(req._id)}
                          className="min-h-[40px] rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                        >
                          {t('auth:customerPortal.requests.confirmCancelBtn')}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(req._id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {t('auth:customerPortal.requests.cancelRequestBtn')}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
