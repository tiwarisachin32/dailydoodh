import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import type { AuthoritativeCreditSource, PaymentMethod } from '../../../types/api';
import {
  formatPaiseToInr,
  getTodayIstIsoDate,
  parseRupeesInputToPaise,
} from '../../../utils/formatters';

interface CustomerRefundModalProps {
  customerId: string;
  customerName: string;
  unappliedAdvancePaise: number;
  refundableAdvancePaise?: number;
  creditSources: AuthoritativeCreditSource[];
  onClose: () => void;
}

export function CustomerRefundModal({
  customerId,
  customerName,
  unappliedAdvancePaise,
  refundableAdvancePaise,
  creditSources,
  onClose,
}: CustomerRefundModalProps) {
  const { t } = useTranslation(['finance', 'common']);
  const queryClient = useQueryClient();
  const [operationId] = useState(() => crypto.randomUUID());
  const availableSources = creditSources.filter(
    (s) => s.availableAmountPaise > 0 && s.isRefundable !== false
  );
  const nonRefundableSources = creditSources.filter(
    (s) => s.availableAmountPaise > 0 && s.isRefundable === false
  );
  const maxRefundablePaise =
    typeof refundableAdvancePaise === 'number'
      ? refundableAdvancePaise
      : availableSources.length > 0 || nonRefundableSources.length > 0
      ? availableSources.reduce((s, c) => s + c.availableAmountPaise, 0)
      : unappliedAdvancePaise;
  const [selectedSourceKey, setSelectedSourceKey] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [refundDate, setRefundDate] = useState(getTodayIstIsoDate());
  const [refundMethod, setRefundMethod] = useState<PaymentMethod>('CASH');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (amountPaise: number) => {
      const [sourceCreditType, sourceCreditId] = selectedSourceKey
        ? (selectedSourceKey.split(':') as [
            AuthoritativeCreditSource['creditSourceType'],
            string,
          ])
        : [undefined, undefined];
      return financeApi.createCustomerRefund({
        customerId,
        amountPaise,
        refundDate,
        refundMethod,
        referenceNumber: referenceNumber.trim() || null,
        reason: reason.trim(),
        sourceCreditType,
        sourceCreditId,
        operationId,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customer-account', customerId] }),
        queryClient.invalidateQueries({ queryKey: ['customer-ledger', customerId] }),
        queryClient.invalidateQueries({ queryKey: ['customer-refunds'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-payments'] }),
        queryClient.invalidateQueries({ queryKey: ['payments'] }),
        queryClient.invalidateQueries({ queryKey: ['payment-detail'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-reconciliation'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      ]);
      onClose();
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : t('finance:accounts.refundModal.validation.submitError')
      );
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = parseRupeesInputToPaise(amountRupees);
    if (!parsed.ok) {
      setErrorMsg(parsed.error);
      return;
    }
    if (parsed.pricePaise > maxRefundablePaise) {
      setErrorMsg(
        t('finance:accounts.refundModal.validation.exceedsRefundable', {
          amount: formatPaiseToInr(maxRefundablePaise),
        })
      );
      return;
    }
    if (refundMethod === 'CHEQUE' && !referenceNumber.trim()) {
      setErrorMsg(t('finance:accounts.refundModal.validation.chequeRefRequired'));
      return;
    }
    if (reason.trim().length < 3) {
      setErrorMsg(t('finance:accounts.refundModal.validation.reasonMinLength'));
      return;
    }
    mutation.mutate(parsed.pricePaise);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="refund-modal-title"
    >
      <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="refund-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              {t('finance:accounts.refundModal.title', { name: customerName })}
            </h2>
            <p className="font-mono text-xs text-emerald-700">
              {t('finance:accounts.refundModal.refundableAdvance', {
                amount: formatPaiseToInr(maxRefundablePaise),
              })}
            </p>
            {nonRefundableSources.length > 0 && (
              <p className="text-[11px] text-amber-700 mt-0.5">
                {t('finance:accounts.refundModal.nonRefundableNote', {
                  amount: formatPaiseToInr(
                    nonRefundableSources.reduce((s, c) => s + c.availableAmountPaise, 0)
                  ),
                })}
              </p>
            )}
          </div>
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
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {availableSources.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:accounts.refundModal.fields.creditSource')}
              </label>
              <select
                value={selectedSourceKey}
                onChange={(e) => setSelectedSourceKey(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
              >
                <option value="">
                  {t('finance:accounts.refundModal.fields.autoSelectSource')}
                </option>
                {availableSources.map((src) => (
                  <option
                    key={`${src.creditSourceType}:${src.creditSourceId}`}
                    value={`${src.creditSourceType}:${src.creditSourceId}`}
                  >
                    {t('finance:accounts.refundModal.fields.sourceOption', {
                      label: src.label,
                      date: src.businessDate,
                      amount: formatPaiseToInr(src.availableAmountPaise),
                    })}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:accounts.refundModal.fields.refundAmount')}
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                placeholder={t('finance:accounts.refundModal.fields.amountPlaceholder')}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:accounts.refundModal.fields.refundDate')}
              </label>
              <input
                type="date"
                max={getTodayIstIsoDate()}
                value={refundDate}
                onChange={(e) => setRefundDate(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t('finance:accounts.refundModal.fields.method')}
              </label>
              <select
                value={refundMethod}
                onChange={(e) => setRefundMethod(e.target.value as PaymentMethod)}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
              >
                <option value="CASH">{t('common:paymentMethods.CASH')}</option>
                <option value="UPI">{t('common:paymentMethods.UPI')}</option>
                <option value="BANK_TRANSFER">
                  {t('common:paymentMethods.BANK_TRANSFER')}
                </option>
                <option value="CHEQUE">{t('common:paymentMethods.CHEQUE')}</option>
                <option value="OTHER">{t('common:paymentMethods.OTHER')}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {refundMethod === 'CHEQUE'
                ? t('finance:accounts.refundModal.fields.chequeReferenceLabel')
                : t('finance:accounts.refundModal.fields.referenceLabel')}
            </label>
            <input
              type="text"
              required={refundMethod === 'CHEQUE'}
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder={
                refundMethod === 'CHEQUE'
                  ? t('finance:accounts.refundModal.fields.chequeReferencePlaceholder')
                  : t('finance:accounts.refundModal.fields.referencePlaceholder')
              }
              className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t('finance:accounts.refundModal.fields.reasonLabel')}
            </label>
            <textarea
              rows={2}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('finance:accounts.refundModal.fields.reasonPlaceholder')}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              {t('common:actions.cancel')}
            </button>
            <button
              type="submit"
              disabled={mutation.isPending || maxRefundablePaise <= 0}
              className="min-h-[42px] rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
            >
              {mutation.isPending
                ? t('finance:accounts.refundModal.submitting')
                : t('finance:accounts.refundModal.submit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
