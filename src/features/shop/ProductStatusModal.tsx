import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Power, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiClientError } from '../../services/apiClient';
import { productApi } from '../../services/productApi';
import type { ProductRecord } from '../../types/api';
import { getTodayIstIsoDate } from '../../utils/formatters';

interface ProductStatusModalProps {
  product: ProductRecord;
  onClose: () => void;
}

export function ProductStatusModal({
  product,
  onClose,
}: ProductStatusModalProps) {
  const queryClient = useQueryClient();
  const isDeactivating = product.status === 'ACTIVE';
  const affectedCount = product.subscriptionCounts?.affected ?? 0;
  const activeSubCount = product.subscriptionCounts?.active ?? 0;
  const pausedSubCount = product.subscriptionCounts?.paused ?? 0;

  const todayIst = getTodayIstIsoDate();
  const [effectiveDate, setEffectiveDate] = useState(todayIst);
  const [stopAffected, setStopAffected] = useState(false);
  const [reason, setReason] = useState(
    isDeactivating ? 'Product discontinued or temporarily unavailable' : 'Product resumed'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      productApi.updateStatus(product._id, {
        status: isDeactivating ? 'INACTIVE' : 'ACTIVE',
        reason: reason.trim() || undefined,
        ...(isDeactivating
          ? {
              stopAffectedSubscriptions: affectedCount > 0 ? stopAffected : false,
              effectiveDate,
            }
          : {}),
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['product-detail', product._id] }),
        queryClient.invalidateQueries({ queryKey: ['customer-subscriptions'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
      ]);
      onClose();
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update product status.'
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
      aria-labelledby="product-status-title"
    >
      <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Power
              className={`h-5 w-5 ${
                isDeactivating ? 'text-red-700' : 'text-teal-700'
              }`}
              aria-hidden="true"
            />
            <h2
              id="product-status-title"
              className="text-base font-semibold text-slate-900"
            >
              {isDeactivating ? `Deactivate ${product.name}` : `Reactivate ${product.name}`}
            </h2>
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
          {isDeactivating ? (
            <>
              {affectedCount > 0 ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                    <div>
                      <p className="font-semibold">
                        {affectedCount} Customer Subscription(s) Use This Product
                      </p>
                      <p className="mt-0.5">
                        {activeSubCount} active · {pausedSubCount} paused.
                        Normal deactivation is blocked until affected subscriptions
                        are stopped cleanly from an effective date.
                      </p>
                    </div>
                  </div>
                  <label className="flex items-start gap-2 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={stopAffected}
                      onChange={(e) => setStopAffected(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-teal-700"
                    />
                    <span className="font-medium text-slate-900">
                      Confirm stopping all {affectedCount} active/paused subscriptions
                      from the effective date below (preserves all history).
                    </span>
                  </label>
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  No active or paused customer subscriptions use this product.
                  Price and subscription history will remain preserved.
                </p>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Effective Date *
                </label>
                <input
                  type="date"
                  required
                  min={todayIst}
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs text-sky-950">
              Reactivating makes {product.name} available for new subscriptions again.
              Previously stopped customer subscriptions will remain{' '}
              <span className="font-semibold">STOPPED</span> and will never
              restart automatically.
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Reason
            </label>
            <input
              type="text"
              maxLength={240}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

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
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                mutation.isPending ||
                (isDeactivating && affectedCount > 0 && !stopAffected)
              }
              className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer ${
                isDeactivating
                  ? 'bg-red-700 hover:bg-red-800'
                  : 'bg-teal-700 hover:bg-teal-800'
              }`}
            >
              {mutation.isPending
                ? 'Updating...'
                : isDeactivating
                ? affectedCount > 0
                  ? 'Stop Subscriptions & Deactivate'
                  : 'Deactivate Product'
                : 'Reactivate Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
