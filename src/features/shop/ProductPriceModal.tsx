import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, IndianRupee, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingState } from '../../components/LoadingState';
import { ApiClientError } from '../../services/apiClient';
import { productApi } from '../../services/productApi';
import type { ProductRecord } from '../../types/api';
import {
  formatPricingUnitLabel,
  formatRatePerUnit,
  getTodayIstIsoDate,
  parseRupeesInputToPaise,
} from '../../utils/formatters';

interface ProductPriceModalProps {
  product: ProductRecord;
  isReadOnly?: boolean;
  onClose: () => void;
}

export function ProductPriceModal({
  product,
  isReadOnly = false,
  onClose,
}: ProductPriceModalProps) {
  const { t } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();
  const todayIst = getTodayIstIsoDate();

  const [priceInput, setPriceInput] = useState('');
  const [effectiveFromDate, setEffectiveFromDate] = useState(todayIst);
  const [changeReason, setChangeReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const pricesQuery = useQuery({
    queryKey: ['product-prices', product._id],
    queryFn: () => productApi.listPrices(product._id),
  });

  const createPriceMutation = useMutation({
    mutationFn: async () => {
      const parsed = parseRupeesInputToPaise(priceInput);
      if (!parsed.ok) {
        throw new Error(parsed.error);
      }
      return productApi.createPrice(product._id, {
        pricePaise: parsed.pricePaise,
        effectiveFromDate,
        changeReason: changeReason.trim() || undefined,
        expectedProductVersion: pricesQuery.data?.product.version ?? product.version,
      });
    },
    onSuccess: async () => {
      setPriceInput('');
      setChangeReason('');
      setErrorMsg(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['product-prices', product._id] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['customer-subscriptions'] }),
        queryClient.invalidateQueries({ queryKey: ['customer-calendar'] }),
      ]);
    },
    onError: (err) => {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
      } else if (err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(t('shop:catalog.products.priceModal.saveError'));
      }
    },
  });

  const cancelPriceMutation = useMutation({
    mutationFn: ({ priceId, reason }: { priceId: string; reason?: string }) =>
      productApi.cancelFuturePrice(product._id, priceId, reason),
    onSuccess: async () => {
      setCancelTargetId(null);
      setCancelReason('');
      setErrorMsg(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['product-prices', product._id] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
      ]);
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : t('shop:catalog.products.priceModal.cancelError')
      );
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    createPriceMutation.mutate();
  };

  const priceList = pricesQuery.data?.items ?? [];
  const currentRate = pricesQuery.data?.currentRate;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-price-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <IndianRupee className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <div>
              <h2
                id="product-price-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                {t('shop:catalog.products.priceModal.title', {
                  name: product.name,
                })}
              </h2>
              <p className="text-xs text-slate-500">
                {t('shop:catalog.products.priceModal.subtitle', {
                  code: product.productCode,
                  unit: formatPricingUnitLabel(product.baseUnit),
                })}
              </p>
            </div>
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

        <div className="p-5 space-y-5">
          {/* Current Effective Rate Summary */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">
                {t('shop:catalog.products.priceModal.currentRateHeading')}
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                {currentRate
                  ? formatRatePerUnit(currentRate.pricePaise, product.baseUnit)
                  : t('shop:catalog.products.priceModal.notConfigured')}
              </p>
            </div>
            {currentRate && (
              <div className="text-right font-mono text-xs text-slate-600">
                <p>
                  {t('shop:catalog.products.priceModal.effectiveFrom', {
                    date: currentRate.effectiveFromDate,
                  })}
                </p>
                {currentRate.effectiveToDateExclusive && (
                  <p>
                    {t('shop:catalog.products.priceModal.untilExclusive', {
                      date: currentRate.effectiveToDateExclusive,
                    })}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Add Current or Future Rate Form */}
          {!isReadOnly && (
            <form
              onSubmit={handleSubmit}
              className="rounded-xl border border-slate-200 p-4 space-y-3"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                {t('shop:catalog.products.priceModal.formHeading')}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:catalog.products.priceModal.ratePerLabel', {
                      unit: formatPricingUnitLabel(product.baseUnit),
                    })}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    placeholder={t(
                      'shop:catalog.products.priceModal.ratePlaceholder'
                    )}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:catalog.products.priceModal.effectiveDateLabel')}
                  </label>
                  <input
                    type="date"
                    required
                    min={todayIst}
                    value={effectiveFromDate}
                    onChange={(e) => setEffectiveFromDate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:catalog.products.priceModal.changeReasonLabel')}
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={changeReason}
                    onChange={(e) => setChangeReason(e.target.value)}
                    placeholder={t(
                      'shop:catalog.products.priceModal.changeReasonPlaceholder'
                    )}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                {t('shop:catalog.products.priceModal.historyNotice')}
              </p>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={createPriceMutation.isPending}
                  className="min-h-[42px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  {createPriceMutation.isPending
                    ? t('shop:catalog.products.priceModal.savingRate')
                    : effectiveFromDate > todayIst
                    ? t('shop:catalog.products.priceModal.scheduleFutureRate')
                    : t('shop:catalog.products.priceModal.saveEffectiveRate')}
                </button>
              </div>
            </form>
          )}

          {errorMsg && (
            <div
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              role="alert"
            >
              {errorMsg}
            </div>
          )}

          {/* Rate History List */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              {t('shop:catalog.products.priceModal.historyHeading')}
            </h3>

            {pricesQuery.isLoading ? (
              <LoadingState
                label={t('shop:catalog.products.priceModal.loadingHistory')}
              />
            ) : priceList.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
                {t('shop:catalog.products.priceModal.emptyHistory')}
              </p>
            ) : (
              <div className="space-y-2">
                {priceList.map((pr) => (
                  <div
                    key={pr._id}
                    className={`rounded-xl border p-3.5 text-xs ${
                      pr.periodCategory === 'CANCELLED'
                        ? 'border-slate-200 bg-slate-50/70 opacity-75'
                        : pr.periodCategory === 'CURRENT'
                        ? 'border-teal-300 bg-teal-50/30'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {formatRatePerUnit(pr.pricePaise, product.baseUnit)}
                          </span>
                          <span
                            className={`text-[11px] font-semibold uppercase tracking-wide ${
                              pr.periodCategory === 'CURRENT'
                                ? 'text-teal-700'
                                : pr.periodCategory === 'SCHEDULED'
                                ? 'text-sky-700'
                                : pr.periodCategory === 'CANCELLED'
                                ? 'text-red-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {t(
                              `shop:catalog.products.priceModal.periodCategories.${pr.periodCategory}`
                            )}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600 flex items-center gap-1.5 font-mono">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            {pr.effectiveToDateExclusive
                              ? t('shop:catalog.products.priceModal.fromUntil', {
                                  date: pr.effectiveFromDate,
                                  endDate: pr.effectiveToDateExclusive,
                                })
                              : t(
                                  'shop:catalog.products.priceModal.fromOnwards',
                                  {
                                    date: pr.effectiveFromDate,
                                  }
                                )}
                          </span>
                        </p>
                        {pr.changeReason && (
                          <p className="mt-1 text-slate-600">
                            {t('shop:catalog.products.priceModal.notePrefix', {
                              reason: pr.changeReason,
                            })}
                          </p>
                        )}
                        {pr.cancellationReason && (
                          <p className="mt-1 text-red-700">
                            {t(
                              'shop:catalog.products.priceModal.cancelledPrefix',
                              {
                                reason: pr.cancellationReason,
                              }
                            )}
                          </p>
                        )}
                      </div>

                      {!isReadOnly && pr.canCancel && (
                        <div>
                          {cancelTargetId === pr._id ? (
                            <div className="flex flex-col gap-1.5 sm:items-end">
                              <input
                                type="text"
                                placeholder={t(
                                  'shop:catalog.products.priceModal.cancellationReasonPlaceholder'
                                )}
                                value={cancelReason}
                                onChange={(e) => setCancelReason(e.target.value)}
                                className="min-h-[36px] rounded-lg border border-slate-300 px-2.5 text-xs"
                              />
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCancelTargetId(null);
                                    setCancelReason('');
                                  }}
                                  className="min-h-[34px] rounded-lg border border-slate-300 px-2.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                                >
                                  {t('shop:catalog.products.priceModal.keep')}
                                </button>
                                <button
                                  type="button"
                                  disabled={cancelPriceMutation.isPending}
                                  onClick={() =>
                                    cancelPriceMutation.mutate({
                                      priceId: pr._id,
                                      reason: cancelReason.trim() || undefined,
                                    })
                                  }
                                  className="min-h-[34px] rounded-lg bg-red-600 px-2.5 text-[11px] font-semibold text-white hover:bg-red-700 cursor-pointer"
                                >
                                  {t(
                                    'shop:catalog.products.priceModal.confirmCancel'
                                  )}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setCancelTargetId(pr._id)}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>
                                {t(
                                  'shop:catalog.products.priceModal.cancelScheduled'
                                )}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
