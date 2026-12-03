import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiClientError } from '../../../services/apiClient';
import { financeApi } from '../../../services/financeApi';
import type { AdjustmentKind, LedgerDirection } from '../../../types/api';
import { getTodayIstIsoDate, parseRupeesInputToPaise } from '../../../utils/formatters';

interface FinancialAdjustmentModalProps {
  customerId: string;
  customerName: string;
  onClose: () => void;
}

export function FinancialAdjustmentModal({
  customerId,
  customerName,
  onClose,
}: FinancialAdjustmentModalProps) {
  const queryClient = useQueryClient();
  const [operationId] = useState(() => crypto.randomUUID());
  const [adjustmentKind, setAdjustmentKind] = useState<AdjustmentKind>('DISCOUNT');
  const [direction, setDirection] = useState<LedgerDirection>('CREDIT');
  const [amountRupees, setAmountRupees] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(getTodayIstIsoDate());
  const [reason, setReason] = useState('');
  const [autoAllocate, setAutoAllocate] = useState(true);
  const [isRefundableCredit, setIsRefundableCredit] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (amountPaise: number) =>
      financeApi.createFinancialAdjustment({
        customerId,
        adjustmentKind,
        direction,
        amountPaise,
        effectiveDate,
        reason: reason.trim(),
        isRefundableCredit: direction === 'CREDIT' ? isRefundableCredit : undefined,
        autoAllocate: direction === 'CREDIT' ? autoAllocate : false,
        operationId,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customer-account', customerId] }),
        queryClient.invalidateQueries({ queryKey: ['customer-ledger', customerId] }),
        queryClient.invalidateQueries({ queryKey: ['customer-adjustments', customerId] }),
        queryClient.invalidateQueries({ queryKey: ['financial-adjustments'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-reconciliation'] }),
        queryClient.invalidateQueries({ queryKey: ['finance-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      ]);
      onClose();
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to save adjustment.'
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
    if (reason.trim().length < 3) {
      setErrorMsg('Please provide a clear reason (at least 3 characters).');
      return;
    }
    mutation.mutate(parsed.pricePaise);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="adjustment-modal-title"
    >
      <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="adjustment-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              Post Ledger Adjustment — {customerName}
            </h2>
            <p className="text-xs text-slate-500">
              Adjustments post directly to the immutable customer ledger.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Adjustment Kind
              </label>
              <select
                value={adjustmentKind}
                onChange={(e) => {
                  const nextKind = e.target.value as AdjustmentKind;
                  setAdjustmentKind(nextKind);
                  setIsRefundableCredit(
                    nextKind !== 'DISCOUNT' && nextKind !== 'PROMOTIONAL_CREDIT'
                  );
                }}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
              >
                <option value="DISCOUNT">Discount / Waiver</option>
                <option value="ADDITIONAL_CHARGE">Additional Charge</option>
                <option value="BILLING_CORRECTION">Billing Correction</option>
                <option value="OUTSTANDING_CORRECTION">Outstanding Correction</option>
                <option value="PROMOTIONAL_CREDIT">Promotional Credit</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ledger Direction
              </label>
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as LedgerDirection)}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium"
              >
                <option value="CREDIT">Credit (Reduces Customer Due)</option>
                <option value="DEBIT">Debit (Increases Customer Due)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Amount (₹) *
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                placeholder="e.g., 100"
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Effective Date
              </label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-xs"
              />
            </div>
          </div>

          {direction === 'CREDIT' && (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoAllocate}
                  onChange={(e) => setAutoAllocate(e.target.checked)}
                  className="h-4 w-4 rounded accent-teal-700"
                />
                <span>Automatically apply credit to oldest open dues</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRefundableCredit}
                  onChange={(e) => setIsRefundableCredit(e.target.checked)}
                  className="h-4 w-4 rounded accent-teal-700"
                />
                <span>
                  Eligible for cash refund (unchecked keeps promotional/discount
                  credits non-refundable)
                </span>
              </label>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Reason *
            </label>
            <textarea
              rows={2}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this adjustment is being posted"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="min-h-[42px] rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer"
            >
              {mutation.isPending ? 'Posting...' : 'Post Adjustment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
