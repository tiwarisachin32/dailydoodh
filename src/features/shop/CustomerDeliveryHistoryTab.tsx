import { useQuery } from '@tanstack/react-query';
import { Calendar, History } from 'lucide-react';
import { useState } from 'react';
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
            Actual Delivery Log & Calendar-Month Summary
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Recorded deliveries and actual delivered charges for {customer.fullName}
            {customer.status === 'INACTIVE' ? ' (Historical / Inactive)' : ''}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <input
              type="month"
              aria-label="Select delivery month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 font-mono text-xs bg-white"
            />
          </div>

          <select
            aria-label="Filter by shift"
            value={shift}
            onChange={(e) =>
              setShift(e.target.value as 'ALL' | SubscriptionDeliveryShift)
            }
            className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white"
          >
            <option value="ALL">All Shifts</option>
            <option value="MORNING">Morning</option>
            <option value="EVENING">Evening</option>
          </select>

          <select
            aria-label="Filter by delivery status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="DELIVERED">Delivered</option>
            <option value="PENDING">Pending</option>
            <option value="NOT_DELIVERED">Not Delivered</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </section>

      {historyQuery.isLoading && (
        <LoadingState label="Loading customer delivery history" />
      )}

      {historyQuery.isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {historyQuery.error instanceof Error
            ? historyQuery.error.message
            : 'Unable to load customer delivery history.'}
        </div>
      )}

      {data && (
        <>
          {/* Calendar-Day vs Visit vs Actual Charge KPIs */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Delivered Calendar Days</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {data.summary.deliveredCalendarDaysCount}
                <span className="text-sm font-normal text-slate-500">
                  {' '}
                  / {data.daysInMonth}d
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {data.summary.scheduledCalendarDaysCount} scheduled days in {data.month}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Delivered Shift Visits</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.summary.deliveredVisitsCount}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {data.summary.deliveredItemsCount} items delivered
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Exceptions & Pending</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                {data.summary.notDeliveredItemsCount +
                  data.summary.cancelledItemsCount}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {data.summary.notDeliveredItemsCount} missed ·{' '}
                {data.summary.cancelledItemsCount} cancelled ·{' '}
                {data.summary.pendingItemsCount} pending
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Actual Delivered Charges</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-teal-700 tabular-nums">
                {formatPaiseToInr(data.summary.totalActualAmountPaise)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Recorded deliveries only
              </p>
            </div>
          </section>

          {/* Product-Wise Delivered Totals */}
          {data.summary.productTotals.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h4 className="text-sm font-semibold text-slate-900">
                Delivered Quantity & Charges by Product ({data.month})
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2 font-semibold">Product</th>
                      <th className="px-3.5 py-2 font-semibold">Delivered Qty</th>
                      <th className="px-3.5 py-2 font-semibold">Lines</th>
                      <th className="px-3.5 py-2 font-semibold text-right">
                        Actual Charge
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
              Itemized Delivery Log ({data.items.length})
            </h4>

            {data.items.length === 0 ? (
              <EmptyState
                title="No delivery records for this filter"
                description="Generate daily deliveries from the Deliveries workspace or switch month/status filters."
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">Date & Shift</th>
                      <th className="px-3.5 py-2.5 font-semibold">Product</th>
                      <th className="px-3.5 py-2.5 font-semibold">Scheduled</th>
                      <th className="px-3.5 py-2.5 font-semibold">Delivered</th>
                      <th className="px-3.5 py-2.5 font-semibold">Status</th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        Actual Charge
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.items.map((item) => (
                      <tr key={item._id} className="align-top">
                        <td className="px-3.5 py-2.5 font-mono text-slate-800 whitespace-nowrap">
                          <div>{item.deliveryDate}</div>
                          <div className="text-[11px] text-slate-500">
                            {item.deliveryShift}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5">
                          <div className="font-medium text-slate-900">
                            {item.productNameSnapshot}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {item.sourceType === 'EXTRA_ORDER'
                              ? 'Extra Order'
                              : 'Subscription'}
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
                              Rate Unavailable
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
                  Delivery & Correction Audit Events ({data.events.length})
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
                          by {ev.actorName} ({ev.actorRole.replace(/_/g, ' ')})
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
