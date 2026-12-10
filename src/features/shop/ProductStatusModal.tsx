import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Power, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();
  const isDeactivating = product.status === 'ACTIVE';
  const affectedCount = product.subscriptionCounts?.affected ?? 0;
  const activeSubCount = product.subscriptionCounts?.active ?? 0;
  const pausedSubCount = product.subscriptionCounts?.paused ?? 0;

  const todayIst = getTodayIstIsoDate();
  const [effectiveDate, setEffectiveDate] = useState(todayIst);
  const [stopAffected, setStopAffected] = useState(false);
  const [reason, setReason] = useState(() =>
    isDeactivating
      ? t('shop:catalog.products.statusModal.defaultDeactivateReason')
      : t('shop:catalog.products.statusModal.defaultReactivateReason')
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
          : t('shop:catalog.products.statusModal.error')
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
              {isDeactivating
                ? t('shop:catalog.products.statusModal.deactivateTitle', {
                    name: product.name,
                  })
                : t('shop:catalog.products.statusModal.reactivateTitle', {
                    name: product.name,
                  })}
            </h2>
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
          {isDeactivating ? (
            <>
              {affectedCount > 0 ? (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                    <div>
                      <p className="font-semibold">
                        {t('shop:catalog.products.statusModal.affectedSubs', {
                          count: affectedCount,
                        })}
                      </p>
                      <p className="mt-0.5">
                        {t(
                          'shop:catalog.products.statusModal.affectedSummary',
                          {
                            active: activeSubCount,
                            paused: pausedSubCount,
                          }
                        )}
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
                      {t(
                        'shop:catalog.products.statusModal.confirmStopAffected',
                        {
                          count: affectedCount,
                        }
                      )}
                    </span>
                  </label>
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  {t('shop:catalog.products.statusModal.noAffectedInfo')}
                </p>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:catalog.products.statusModal.effectiveDateLabel')}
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
              {t('shop:catalog.products.statusModal.reactivateInfoPrefix', {
                name: product.name,
              })}
              <span className="font-semibold">
                {t('shop:catalog.products.statusModal.reactivateInfoStatus')}
              </span>
              {t('shop:catalog.products.statusModal.reactivateInfoSuffix')}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t('shop:catalog.products.statusModal.reasonLabel')}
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
              {t('common:actions.cancel')}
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
                ? t('shop:catalog.products.statusModal.updating')
                : isDeactivating
                ? affectedCount > 0
                  ? t('shop:catalog.products.statusModal.stopAndDeactivate')
                  : t('shop:catalog.products.statusModal.deactivateProduct')
                : t('shop:catalog.products.statusModal.reactivateProduct')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
