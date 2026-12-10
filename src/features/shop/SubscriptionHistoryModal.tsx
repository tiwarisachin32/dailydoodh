import { useQuery } from '@tanstack/react-query';
import { History, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LoadingState } from '../../components/LoadingState';
import { customerSubscriptionApi } from '../../services/customerSubscriptionApi';
import type { CustomerSubscriptionRecord } from '../../types/api';
import {
  formatFrequencyLabel,
  formatIstDate,
  formatQuantityWithUnit,
  formatRatePerUnit,
} from '../../utils/formatters';

interface SubscriptionHistoryModalProps {
  subscription: CustomerSubscriptionRecord;
  onClose: () => void;
}

export function SubscriptionHistoryModal({
  subscription,
  onClose,
}: SubscriptionHistoryModalProps) {
  const { t } = useTranslation(['shop', 'common']);
  const historyQuery = useQuery({
    queryKey: ['subscription-history', subscription._id],
    queryFn: () => customerSubscriptionApi.getHistory(subscription._id),
  });

  const product = subscription.product;
  const revisions = historyQuery.data?.revisions ?? [];
  const auditLogs = historyQuery.data?.auditLogs ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sub-history-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <div>
              <h2
                id="sub-history-title"
                className="text-base font-semibold text-slate-900"
              >
                {t('shop:subscriptions.historyModal.title', {
                  code: subscription.subscriptionCode,
                })}
              </h2>
              <p className="text-xs text-slate-500">
                {t('shop:subscriptions.historyModal.subtitle', {
                  product:
                    product?.name ??
                    t('shop:subscriptions.overview.fallbacks.product'),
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
          {historyQuery.isLoading && (
            <LoadingState label={t('shop:subscriptions.historyModal.loading')} />
          )}

          {historyQuery.isError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {historyQuery.error instanceof Error
                ? historyQuery.error.message
                : t('shop:subscriptions.historyModal.loadError')}
            </div>
          )}

          {historyQuery.data && (
            <>
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t('shop:subscriptions.historyModal.revisionsTitle', {
                    count: revisions.length,
                  })}
                </h3>
                {revisions.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {t('shop:subscriptions.historyModal.noRevisions')}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {revisions.map((rev) => (
                      <div
                        key={rev._id}
                        className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-bold text-slate-900">
                            {t('shop:subscriptions.historyModal.revisionNum', {
                              num: rev.revisionNumber,
                              status: t(`common:status.${rev.lifecycleStatus}`, {
                                defaultValue: rev.lifecycleStatus,
                              }),
                            })}
                          </span>
                          <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                            {rev.effectiveFromDate} →{' '}
                            {rev.effectiveToDateExclusive
                              ? t('shop:subscriptions.historyModal.beforeDate', {
                                  date: rev.effectiveToDateExclusive,
                                })
                              : t('shop:subscriptions.historyModal.ongoing')}
                          </span>
                        </div>
                        <p className="text-slate-800">
                          {product
                            ? formatQuantityWithUnit(
                                rev.quantityBase,
                                product.baseUnit,
                                product.displayUnit
                              )
                            : t('shop:subscriptions.historyModal.baseQuantityFallback', {
                                qty: rev.quantityBase,
                              })}{' '}
                          ·{' '}
                          {formatFrequencyLabel(
                            rev.frequency,
                            rev.selectedWeekdays,
                            rev.intervalDays
                          )}{' '}
                          ·{' '}
                          {t(`shop:staff.shifts.${rev.deliveryShift}`, {
                            defaultValue: rev.deliveryShift,
                          })}
                        </p>
                        <p className="text-slate-600">
                          {t('shop:subscriptions.historyModal.pricingPrefix')}{' '}
                          {rev.pricingMode === 'CUSTOMER_FIXED_RATE' &&
                          rev.fixedPricePaise &&
                          product
                            ? t('shop:subscriptions.historyModal.customerFixed', {
                                rate: formatRatePerUnit(
                                  rev.fixedPricePaise,
                                  product.baseUnit
                                ),
                              })
                            : t('shop:subscriptions.historyModal.standardRate')}
                        </p>
                        {rev.changeReason && (
                          <p className="text-slate-500">
                            {t('shop:subscriptions.historyModal.reasonPrefix', {
                              reason: rev.changeReason,
                            })}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t('shop:subscriptions.historyModal.auditTitle', {
                    count: auditLogs.length,
                  })}
                </h3>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {t('shop:subscriptions.historyModal.noAudit')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {auditLogs.map((log) => (
                      <div
                        key={log._id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {log.action}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {typeof log.safeMetadata?.reason === 'string'
                              ? log.safeMetadata.reason
                              : typeof log.safeMetadata?.changeReason === 'string'
                              ? log.safeMetadata.changeReason
                              : log.entityType}
                          </p>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {formatIstDate(log.createdAt, true)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
