import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftRight, Calendar, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../services/apiClient';
import { createOperationId, operationsApi } from '../../services/operationsApi';
import type {
  CustomerRecord,
  CustomerSubscriptionRecord,
  ExceptionApplicableShift,
  ExceptionScopeType,
  FulfilmentMode,
} from '../../types/api';
import { getTodayIstIsoDate } from '../../utils/formatters';

interface TemporaryFulfilmentModalProps {
  customer: CustomerRecord;
  subscriptions: CustomerSubscriptionRecord[];
  initialSubscription?: CustomerSubscriptionRecord | null;
  onClose: () => void;
}

export function TemporaryFulfilmentModal({
  customer,
  subscriptions,
  initialSubscription,
  onClose,
}: TemporaryFulfilmentModalProps) {
  const { t } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();
  const todayIst = getTodayIstIsoDate();

  const [scopeType, setScopeType] = useState<ExceptionScopeType>(
    initialSubscription ? 'SPECIFIC_SUBSCRIPTION' : 'ALL_CUSTOMER_SUBSCRIPTIONS'
  );
  const [subscriptionId, setSubscriptionId] = useState<string>(
    initialSubscription?._id ?? subscriptions[0]?._id ?? ''
  );
  const [targetMode, setTargetMode] = useState<FulfilmentMode>(
    initialSubscription?.fulfilmentMode === 'STORE_PICKUP'
      ? 'HOME_DELIVERY'
      : 'STORE_PICKUP'
  );
  const [applicableShift, setApplicableShift] =
    useState<ExceptionApplicableShift>(
      initialSubscription?.deliveryShift ?? 'ALL_SHIFTS'
    );
  const [startDate, setStartDate] = useState(todayIst);
  const [endDateInclusive, setEndDateInclusive] = useState(todayIst);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const overridesQuery = useQuery({
    queryKey: ['customer-fulfilment-overrides', customer._id],
    queryFn: () =>
      operationsApi.listCustomerExceptions(customer._id, {
        exceptionType: 'FULFILMENT_OVERRIDE',
        status: 'SCHEDULED',
      }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      operationsApi.createCustomerDeliveryException(customer._id, {
        exceptionType: 'FULFILMENT_OVERRIDE',
        scopeType,
        customerSubscriptionId:
          scopeType === 'SPECIFIC_SUBSCRIPTION' ? subscriptionId || null : null,
        startDate,
        endDateInclusive: endDateInclusive || startDate,
        applicableShift,
        overrideFulfilmentMode: targetMode,
        reason: reason.trim(),
        notes: notes.trim() || null,
        operationId: createOperationId(),
      }),
    onSuccess: async () => {
      setErrorMsg(null);
      setReason('');
      setNotes('');
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['customer-fulfilment-overrides', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-subscriptions', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-exceptions', customer._id],
        }),
      ]);
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : t('shop:subscriptions.fulfilment.tempErrorFallback')
      );
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (params: { id: string; version: number }) =>
      operationsApi.cancelCustomerDeliveryException(params.id, {
        reason: t('shop:subscriptions.fulfilment.tempCancelReason'),
        expectedVersion: params.version,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['customer-fulfilment-overrides', customer._id],
      });
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : t('shop:subscriptions.fulfilment.tempCancelError')
      );
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (reason.trim().length < 2) {
      setErrorMsg(t('shop:subscriptions.fulfilment.tempReasonRequired'));
      return;
    }
    if (endDateInclusive && endDateInclusive < startDate) {
      setErrorMsg(t('shop:subscriptions.fulfilment.tempDateRangeError'));
      return;
    }
    if (scopeType === 'SPECIFIC_SUBSCRIPTION' && !subscriptionId) {
      setErrorMsg(t('shop:subscriptions.fulfilment.tempSubscriptionRequired'));
      return;
    }
    createMutation.mutate();
  };

  const activeOverrides = overridesQuery.data?.items ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="temp-fulfilment-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex items-start gap-2.5">
            <ArrowLeftRight
              className="mt-0.5 h-5 w-5 shrink-0 text-teal-700"
              aria-hidden="true"
            />
            <div>
              <h3
                id="temp-fulfilment-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                {t('shop:subscriptions.fulfilment.tempModalTitle')}
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                {customer.fullName} —{' '}
                {t('shop:subscriptions.fulfilment.tempModalSubtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:actions.close')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          {/* Target fulfilment mode */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              {t('shop:subscriptions.fulfilment.tempSwitchToLabel')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['STORE_PICKUP', 'HOME_DELIVERY'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTargetMode(mode)}
                  className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                    targetMode === mode
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {mode === 'STORE_PICKUP'
                    ? t('shop:subscriptions.fulfilment.modeStorePickup')
                    : t('shop:subscriptions.fulfilment.modeHomeDelivery')}
                </button>
              ))}
            </div>
            {targetMode === 'HOME_DELIVERY' && (
              <p className="mt-1.5 text-[11px] text-slate-600">
                {t('shop:subscriptions.fulfilment.tempHomeReadinessHint')}
              </p>
            )}
          </div>

          {/* Scope */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="temp-fulfilment-scope"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                {t('shop:subscriptions.fulfilment.tempScopeLabel')}
              </label>
              <select
                id="temp-fulfilment-scope"
                value={scopeType}
                onChange={(e) =>
                  setScopeType(e.target.value as ExceptionScopeType)
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="ALL_CUSTOMER_SUBSCRIPTIONS">
                  {t('shop:subscriptions.fulfilment.tempScopeAll')}
                </option>
                {subscriptions.length > 0 && (
                  <option value="SPECIFIC_SUBSCRIPTION">
                    {t('shop:subscriptions.fulfilment.tempScopeOne')}
                  </option>
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="temp-fulfilment-shift"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                {t('shop:subscriptions.fulfilment.tempShiftLabel')}
              </label>
              <select
                id="temp-fulfilment-shift"
                value={applicableShift}
                onChange={(e) =>
                  setApplicableShift(e.target.value as ExceptionApplicableShift)
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="ALL_SHIFTS">
                  {t('shop:subscriptions.fulfilment.shiftAll')}
                </option>
                <option value="MORNING">
                  {t('shop:subscriptions.fulfilment.shiftMorning')}
                </option>
                <option value="EVENING">
                  {t('shop:subscriptions.fulfilment.shiftEvening')}
                </option>
              </select>
            </div>
          </div>

          {scopeType === 'SPECIFIC_SUBSCRIPTION' && subscriptions.length > 0 && (
            <div>
              <label
                htmlFor="temp-fulfilment-sub"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                {t('shop:subscriptions.fulfilment.tempSubscriptionLabel')}
              </label>
              <select
                id="temp-fulfilment-sub"
                value={subscriptionId}
                onChange={(e) => setSubscriptionId(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {subscriptions.map((sub) => (
                  <option key={sub._id} value={sub._id}>
                    {sub.product?.name ?? sub.subscriptionCode} ({sub.deliveryShift})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Date range */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="temp-fulfilment-start"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                {t('shop:subscriptions.fulfilment.tempStartDate')}
              </label>
              <input
                id="temp-fulfilment-start"
                type="date"
                min={todayIst}
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDateInclusive < e.target.value) {
                    setEndDateInclusive(e.target.value);
                  }
                }}
                required
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label
                htmlFor="temp-fulfilment-end"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                {t('shop:subscriptions.fulfilment.tempEndDate')}
              </label>
              <input
                id="temp-fulfilment-end"
                type="date"
                min={startDate || todayIst}
                value={endDateInclusive}
                onChange={(e) => setEndDateInclusive(e.target.value)}
                required
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="temp-fulfilment-reason"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              {t('shop:subscriptions.fulfilment.tempReasonLabel')}
            </label>
            <input
              id="temp-fulfilment-reason"
              type="text"
              maxLength={240}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('shop:subscriptions.fulfilment.tempReasonPlaceholder')}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="temp-fulfilment-notes"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              {t('shop:subscriptions.fulfilment.tempNotesLabel')}
            </label>
            <input
              id="temp-fulfilment-notes"
              type="text"
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
            >
              {errorMsg}
            </div>
          )}

          <p className="text-[11px] text-slate-500">
            {t('shop:subscriptions.fulfilment.tempAutoResumeNote')}
          </p>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t('common:actions.close')}
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="min-h-[42px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
            >
              {createMutation.isPending
                ? t('shop:subscriptions.fulfilment.tempSaving')
                : t('shop:subscriptions.fulfilment.tempSaveButton')}
            </button>
          </div>
        </form>

        {/* Active scheduled fulfilment overrides */}
        <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-800">
            <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>{t('shop:subscriptions.fulfilment.tempActiveListTitle')}</span>
          </div>
          {overridesQuery.isLoading ? (
            <p className="text-xs text-slate-500">{t('common:loading')}</p>
          ) : activeOverrides.length === 0 ? (
            <p className="text-xs text-slate-500">
              {t('shop:subscriptions.fulfilment.tempActiveListEmpty')}
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {activeOverrides.map((ov) => (
                <li
                  key={ov._id}
                  className="flex items-start justify-between gap-3 px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">
                      {ov.overrideFulfilmentMode === 'STORE_PICKUP'
                        ? t('shop:subscriptions.fulfilment.modeStorePickup')
                        : t('shop:subscriptions.fulfilment.modeHomeDelivery')}
                      {' · '}
                      <span className="font-normal text-slate-600 tabular-nums">
                        {ov.startDate === ov.endDateInclusive
                          ? ov.startDate
                          : `${ov.startDate} → ${ov.endDateInclusive}`}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      {ov.applicableShift} · {ov.reason}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={cancelMutation.isPending}
                    onClick={() =>
                      cancelMutation.mutate({
                        id: ov._id,
                        version: (ov as { version?: number }).version ?? 1,
                      })
                    }
                    className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('common:actions.cancel')}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
