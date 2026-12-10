import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../services/apiClient';
import { customerApi } from '../../services/customerApi';
import type { CustomerRecord } from '../../types/api';
import { getTodayIstIsoDate } from '../../utils/formatters';

const DEACTIVATION_REASONS = [
  { key: 'relocated', apiValue: 'Relocated' },
  { key: 'stoppedMilk', apiValue: 'Stopped purchasing milk' },
  { key: 'changedSupplier', apiValue: 'Changed milk supplier' },
  { key: 'discontinued', apiValue: 'Service discontinued' },
  { key: 'other', apiValue: 'Other' },
] as const;

interface CustomerDeactivateModalProps {
  customer: CustomerRecord;
  onClose: () => void;
  onSuccess?: (updated: CustomerRecord) => void;
}

export function CustomerDeactivateModal({
  customer,
  onClose,
  onSuccess,
}: CustomerDeactivateModalProps) {
  const { t } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();
  const [selectedReasonKey, setSelectedReasonKey] = useState<string>(
    DEACTIVATION_REASONS[0].key
  );
  const [customReason, setCustomReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveDate = getTodayIstIsoDate();

  const mutation = useMutation({
    mutationFn: async () => {
      const matched = DEACTIVATION_REASONS.find(
        (r) => r.key === selectedReasonKey
      );
      const reason =
        selectedReasonKey === 'other'
          ? customReason.trim() || 'Other'
          : matched?.apiValue ?? 'Other';
      return customerApi.updateStatus(customer._id, {
        status: 'INACTIVE',
        reason,
      });
    },
    onSuccess: async (updated) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({
          queryKey: ['customer-detail', customer._id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer-status-history', customer._id],
        }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-subscription'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
      ]);
      onSuccess?.(updated);
      onClose();
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : t('shop:customers.deactivate.error')
      );
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    mutation.mutate();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deactivate-customer-title"
    >
      <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2
            id="deactivate-customer-title"
            className="text-base font-semibold text-slate-900"
          >
            {t('shop:customers.deactivate.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common:actions.close')}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-sm space-y-1">
            <p className="font-semibold text-slate-900">
              {customer.fullName}{' '}
              <span className="font-mono text-xs text-slate-500">
                ({customer.customerCode})
              </span>
            </p>
            <p className="text-xs text-slate-600">
              {t('shop:customers.deactivate.currentStatus')}{' '}
              <span className="font-semibold text-slate-900">
                {t(`common:status.${customer.status}`)}
              </span>
              {t('shop:customers.deactivate.effectiveDate')}{' '}
              <span className="font-mono font-semibold text-slate-900">
                {effectiveDate}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
              <p className="font-semibold">
                {t('shop:customers.deactivate.warningTitle')}
              </p>
            </div>
            <div className="flex items-start gap-2 text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
              <p>{t('shop:customers.deactivate.preserveInfo')}</p>
            </div>
          </div>

          <div>
            <label
              htmlFor="deactivate-reason"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              {t('shop:customers.deactivate.reasonLabel')}
            </label>
            <select
              id="deactivate-reason"
              value={selectedReasonKey}
              onChange={(e) => setSelectedReasonKey(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {DEACTIVATION_REASONS.map((r) => (
                <option key={r.key} value={r.key}>
                  {t(`shop:customers.deactivate.reasons.${r.key}`)}
                </option>
              ))}
            </select>
          </div>

          {selectedReasonKey === 'other' && (
            <div>
              <label
                htmlFor="deactivate-custom-reason"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {t('shop:customers.deactivate.optionalDetailsLabel')}
              </label>
              <input
                id="deactivate-custom-reason"
                type="text"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder={t(
                  'shop:customers.deactivate.optionalDetailsPlaceholder'
                )}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}

          {errorMsg && (
            <div
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              role="alert"
            >
              {errorMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t('common:actions.cancel')}
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="min-h-[44px] rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60 cursor-pointer"
            >
              {mutation.isPending
                ? t('shop:customers.deactivate.deactivating')
                : t('shop:customers.deactivate.confirmDeactivate')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
