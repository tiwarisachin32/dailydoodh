import { useQuery } from '@tanstack/react-query';
import { Calendar, History } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { deliveryApi } from '../../services/deliveryApi';
import type { CustomerRecord, SubscriptionDeliveryShift } from '../../types/api';
import {
  formatIstDate,
  formatPaiseToInr,
  formatQuantityWithUnit,
  getCurrentIstMonth,
} from '../../utils/formatters';

export function CustomerDeliveryHistoryTab({
  customer,
}: {
  customer: CustomerRecord;
}) {
  const { t } = useTranslation(['shop', 'common']);
  const [month, setMonth] = useState(getCurrentIstMonth());
  const [shift, setShift] = useState<'ALL' | SubscriptionDeliveryShift>('ALL');
  const [status, setStatus] = useState<string>('ALL');

  const historyQuery = useQuery({
    queryKey: ['customer-delivery-history', customer._id, month, shift, status],
    queryFn: () =>
      deliveryApi.getCustomerDeliveryHistory(customer._id, {
        month,
        shift,
        status,
      }),
    enabled: /^\d{4}-\d{2}$/.test(month),
  });

  const data = historyQuery.data;

  return (
    <div className="space-y-5">
      {/* Month & Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            {t('shop:subscriptions.deliveryHistory.title')}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            {t('shop:subscriptions.deliveryHistory.subtitle', {
              name: customer.fullName,
              suffix:
                customer.status === 'INACTIVE'
                  ? t('shop:subscriptions.deliveryHistory.inactiveSuffix')
                  : '',
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <input
              type="month"
              aria-label={t('shop:subscriptions.deliveryHistory.monthAria')}
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 font-mono text-xs bg-white"
            />
          </div>

          <select
            aria-label={t('shop:subscriptions.deliveryHistory.shiftAria')}
            value={shift}
            onChange={(e) =>
              setShift(e.target.value as 'ALL' | SubscriptionDeliveryShift)
            }
            className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white"
          >
            <option value="ALL">
              {t('shop:subscriptions.deliveryHistory.allShifts')}
            </option>
            <option value="MORNING">{t('shop:staff.shifts.MORNING')}</option>
            <option value="EVENING">{t('shop:staff.shifts.EVENING')}</option>
          </select>

          <select
            aria-label={t('shop:subscriptions.deliveryHistory.statusAria')}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white"
          >
            <option value="ALL">
              {t('shop:subscriptions.deliveryHistory.allStatuses')}
            </option>
            <option value="DELIVERED">{t('common:status.DELIVERED')}</option>
            <option value="PENDING">{t('common:status.PENDING')}</option>
            <option value="NOT_DELIVERED">
              {t('common:status.NOT_DELIVERED')}
            </option>
            <option value="CANCELLED">{t('common:status.CANCELLED')}</option>
          </select>
        </div>
      </section>

      {historyQuery.isLoading && (
        <LoadingState label={t('shop:subscriptions.deliveryHistory.loading')} />
      )}

      {historyQuery.isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {historyQuery.error instanceof Error
            ? historyQuery.error.message
            : t('shop:subscriptions.deliveryHistory.loadError')}
        </div>
      )}

      {data && (
        <>
          {/* Calendar-Day vs Visit vs Actual Charge KPIs */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">
                {t('shop:subscriptions.deliveryHistory.kpi.deliveredCalendarDays')}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {data.summary.deliveredCalendarDaysCount}
                <span className="text-sm font-normal text-slate-500">
                  {t('shop:subscriptions.deliveryHistory.kpi.daysUnit', {
                    count: data.daysInMonth,
                  })}
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {t('shop:subscriptions.deliveryHistory.kpi.scheduledDaysInMonth', {
                  count: data.summary.scheduledCalendarDaysCount,
                  month: data.month,
                })}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">
                {t('shop:subscriptions.deliveryHistory.kpi.deliveredShiftVisits')}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.summary.deliveredVisitsCount}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {t('shop:subscriptions.deliveryHistory.kpi.itemsDelivered', {
                  count: data.summary.deliveredItemsCount,
                })}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">
                {t('shop:subscriptions.deliveryHistory.kpi.exceptionsPending')}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                {data.summary.notDeliveredItemsCount +
                  data.summary.cancelledItemsCount}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {t('shop:subscriptions.deliveryHistory.kpi.exceptionsSummary', {
                  missed: data.summary.notDeliveredItemsCount,
                  cancelled: data.summary.cancelledItemsCount,
                  pending: data.summary.pendingItemsCount,
                })}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">
                {t('shop:subscriptions.deliveryHistory.kpi.actualDeliveredCharges')}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-teal-700 tabular-nums">
                {formatPaiseToInr(data.summary.totalActualAmountPaise)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {t('shop:subscriptions.deliveryHistory.kpi.recordedOnly')}
              </p>
            </div>
          </section>

          {/* Product-Wise Delivered Totals */}
          {data.summary.productTotals.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h4 className="text-sm font-semibold text-slate-900">
                {t('shop:subscriptions.deliveryHistory.productTotalsTitle', {
                  month: data.month,
                })}
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2 font-semibold">
                        {t('shop:subscriptions.deliveryHistory.productTable.product')}
                      </th>
                      <th className="px-3.5 py-2 font-semibold">
                        {t('shop:subscriptions.deliveryHistory.productTable.deliveredQty')}
                      </th>
                      <th className="px-3.5 py-2 font-semibold">
                        {t('shop:subscriptions.deliveryHistory.productTable.lines')}
                      </th>
                      <th className="px-3.5 py-2 font-semibold text-right">
                        {t('shop:subscriptions.deliveryHistory.productTable.actualCharge')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.summary.productTotals.map((pt) => (
                      <tr key={pt.productId}>
                        <td className="px-3.5 py-2 font-medium text-slate-900">
                          {pt.productName}
                        </td>
                        <td className="px-3.5 py-2 font-mono font-semibold text-slate-800 tabular-nums">
                          {formatQuantityWithUnit(
                            pt.deliveredQuantityBase,
                            pt.baseUnit,
                            pt.displayUnit
                          )}
                        </td>
                        <td className="px-3.5 py-2 font-mono text-slate-600 tabular-nums">
                          {pt.deliveredItemsCount}
                        </td>
                        <td className="px-3.5 py-2 font-mono font-semibold text-right text-slate-900 tabular-nums">
                          {formatPaiseToInr(pt.actualAmountPaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Itemized Daily Delivery Log */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">
              {t('shop:subscriptions.deliveryHistory.logTitle', {
                count: data.items.length,
              })}
            </h4>

            {data.items.length === 0 ? (
              <EmptyState
                title={t('shop:subscriptions.deliveryHistory.emptyTitle')}
                description={t('shop:subscriptions.deliveryHistory.emptyDescription')}
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('shop:subscriptions.deliveryHistory.logTable.dateShift')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('shop:subscriptions.deliveryHistory.logTable.product')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('shop:subscriptions.deliveryHistory.logTable.scheduled')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('shop:subscriptions.deliveryHistory.logTable.delivered')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('shop:subscriptions.deliveryHistory.logTable.status')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('shop:subscriptions.deliveryHistory.logTable.actualCharge')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.items.map((item) => (
                      <tr key={item._id} className="align-top">
                        <td className="px-3.5 py-2.5 font-mono text-slate-800 whitespace-nowrap">
                          <div>{item.deliveryDate}</div>
                          <div className="text-[11px] text-slate-500">
                            {t(`shop:staff.shifts.${item.deliveryShift}`, {
                              defaultValue: item.deliveryShift,
                            })}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <div className="font-medium text-slate-900">
                            {item.productNameSnapshot}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {item.sourceType === 'EXTRA_ORDER'
                              ? t('shop:subscriptions.deliveryHistory.logTable.extraOrder')
                              : t('shop:subscriptions.deliveryHistory.logTable.subscription')}
                            {item.completionReason
                              ? ` · ${item.completionReason}`
                              : ''}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                          {formatQuantityWithUnit(
                            item.scheduledQuantityBase,
                            item.baseUnitSnapshot,
                            item.displayUnitSnapshot
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {item.status === 'DELIVERED'
                            ? formatQuantityWithUnit(
                                item.deliveredQuantityBase,
                                item.baseUnitSnapshot,
                                item.displayUnitSnapshot
                              )
                            : '0'}
                        </td>
                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                          <StatusText status={item.status} />
                          {item.rateStatus === 'RATE_UNAVAILABLE' && (
                            <p className="text-[11px] text-red-700 mt-0.5">
                              {t('shop:subscriptions.deliveryHistory.logTable.rateUnavailable')}
                            </p>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono font-semibold text-right text-slate-900 tabular-nums whitespace-nowrap">
                          {item.status === 'DELIVERED'
                            ? formatPaiseToInr(item.actualAmountPaise)
                            : '₹0'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Correction & Event Audit Trail */}
          {data.events.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <h4 className="text-sm font-semibold text-slate-900">
                  {t('shop:subscriptions.deliveryHistory.auditTitle', {
                    count: data.events.length,
                  })}
                </h4>
              </div>
              <div className="space-y-2">
                {data.events.slice(0, 25).map((ev) => (
                  <div
                    key={ev._id}
                    className="rounded-xl border border-slate-200 p-3 text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {ev.eventType.replace(/_/g, ' ')} ·{' '}
                        <span className="font-normal text-slate-600">
                          {t('shop:subscriptions.deliveryHistory.byActor', {
                            name: ev.actorName,
                            role: t(`common:roles.${ev.actorRole}`, {
                              defaultValue: ev.actorRole.replace(/_/g, ' '),
                            }),
                          })}
                        </span>
                      </p>
                      {ev.reason && (
                        <p className="text-slate-600 mt-0.5">{ev.reason}</p>
                      )}
                    </div>
                    <div className="text-right font-mono text-[11px] text-slate-500">
                      <p>{ev.businessDate}</p>
                      <p>{formatIstDate(ev.createdAt, true)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
