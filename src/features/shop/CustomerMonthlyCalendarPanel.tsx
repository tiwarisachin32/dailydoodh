import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  Palmtree,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingState } from '../../components/LoadingState';
import { customerSubscriptionApi } from '../../services/customerSubscriptionApi';
import type {
  CalendarLineStatus,
  ProductRecord,
  SubscriptionDeliveryShift,
} from '../../types/api';
import {
  formatPaiseToInr,
  formatQuantityWithUnit,
  formatRatePerUnit,
  getCurrentIstMonth,
} from '../../utils/formatters';

interface CustomerMonthlyCalendarPanelProps {
  customerId: string;
  products: ProductRecord[];
}

function getEligibilityStyle(
  status: CalendarLineStatus,
  t: (key: string) => string,
  isQuantityOverride?: boolean
): {
  label: string;
  textClass: string;
  Icon: typeof CheckCircle2;
} {
  if (status === 'SCHEDULED' && isQuantityOverride) {
    return {
      label: t('shop:subscriptions.calendarPanel.eligibility.QTY_OVERRIDE'),
      textClass: 'text-sky-700',
      Icon: SlidersHorizontal,
    };
  }
  switch (status) {
    case 'SCHEDULED':
      return {
        label: t('shop:subscriptions.calendarPanel.eligibility.SCHEDULED'),
        textClass: 'text-emerald-700',
        Icon: CheckCircle2,
      };
    case 'VACATION_SKIPPED':
      return {
        label: t('shop:subscriptions.calendarPanel.eligibility.VACATION_SKIPPED'),
        textClass: 'text-amber-700',
        Icon: Palmtree,
      };
    case 'DELIVERY_SKIPPED':
      return {
        label: t('shop:subscriptions.calendarPanel.eligibility.DELIVERY_SKIPPED'),
        textClass: 'text-slate-600',
        Icon: CalendarOff,
      };
    case 'SHOP_HOLIDAY':
      return {
        label: t('shop:subscriptions.calendarPanel.eligibility.SHOP_HOLIDAY'),
        textClass: 'text-amber-800',
        Icon: CalendarOff,
      };
    case 'PLANNED_EXTRA':
      return {
        label: t('shop:subscriptions.calendarPanel.eligibility.PLANNED_EXTRA'),
        textClass: 'text-teal-700',
        Icon: Plus,
      };
    case 'SUBSCRIPTION_PAUSED':
      return {
        label: t('shop:subscriptions.calendarPanel.eligibility.SUBSCRIPTION_PAUSED'),
        textClass: 'text-amber-700',
        Icon: AlertTriangle,
      };
    case 'SUBSCRIPTION_STOPPED':
      return {
        label: t('shop:subscriptions.calendarPanel.eligibility.SUBSCRIPTION_STOPPED'),
        textClass: 'text-slate-500',
        Icon: CalendarOff,
      };
    case 'CUSTOMER_INACTIVE':
      return {
        label: t('shop:subscriptions.calendarPanel.eligibility.CUSTOMER_INACTIVE'),
        textClass: 'text-amber-800',
        Icon: AlertTriangle,
      };
    case 'PRODUCT_UNAVAILABLE':
      return {
        label: t('shop:subscriptions.calendarPanel.eligibility.PRODUCT_UNAVAILABLE'),
        textClass: 'text-red-700',
        Icon: AlertTriangle,
      };
    case 'RATE_UNAVAILABLE':
      return {
        label: t('shop:subscriptions.calendarPanel.eligibility.RATE_UNAVAILABLE'),
        textClass: 'text-red-700',
        Icon: AlertTriangle,
      };
    default:
      return {
        label: t('shop:subscriptions.calendarPanel.eligibility.NOT_SCHEDULED'),
        textClass: 'text-slate-500',
        Icon: CalendarOff,
      };
  }
}

export function CustomerMonthlyCalendarPanel({
  customerId,
  products,
}: CustomerMonthlyCalendarPanelProps) {
  const { t } = useTranslation(['shop', 'common']);
  const [month, setMonth] = useState(getCurrentIstMonth());
  const [productFilter, setProductFilter] = useState('');
  const [shiftFilter, setShiftFilter] = useState<
    'ALL' | SubscriptionDeliveryShift
  >('ALL');
  const [showAllDays, setShowAllDays] = useState(false);

  const calendarQuery = useQuery({
    queryKey: [
      'customer-monthly-calendar',
      customerId,
      month,
      productFilter,
      shiftFilter,
    ],
    queryFn: () =>
      customerSubscriptionApi.getMonthlyCalendar(customerId, {
        month,
        productId: productFilter || undefined,
        shift: shiftFilter,
      }),
    enabled: Boolean(customerId) && /^\d{4}-(0[1-9]|1[0-2])$/.test(month),
  });

  const data = calendarQuery.data;

  const visibleDays = data
    ? showAllDays
      ? data.days
      : data.days.filter((d) => d.lines.length > 0)
    : [];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays
              className="h-4 w-4 text-teal-700"
              aria-hidden="true"
            />
            <h3 className="text-sm font-semibold text-slate-900">
              {t('shop:subscriptions.calendarPanel.title')}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            {t('shop:subscriptions.calendarPanel.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            aria-label={t('shop:subscriptions.calendarPanel.monthAria')}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 font-mono text-xs bg-white"
          />
          <select
            aria-label={t('shop:subscriptions.calendarPanel.productAria')}
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs bg-white"
          >
            <option value="">
              {t('shop:subscriptions.calendarPanel.allProducts')}
            </option>
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            aria-label={t('shop:subscriptions.calendarPanel.shiftAria')}
            value={shiftFilter}
            onChange={(e) =>
              setShiftFilter(
                e.target.value as 'ALL' | SubscriptionDeliveryShift
              )
            }
            className="min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs bg-white"
          >
            <option value="ALL">
              {t('shop:subscriptions.calendarPanel.allShifts')}
            </option>
            <option value="MORNING">{t('shop:staff.shifts.MORNING')}</option>
            <option value="EVENING">{t('shop:staff.shifts.EVENING')}</option>
          </select>
        </div>
      </div>

      {calendarQuery.isLoading && (
        <LoadingState label={t('shop:subscriptions.calendarPanel.loading')} />
      )}

      {calendarQuery.isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          {calendarQuery.error instanceof Error
            ? calendarQuery.error.message
            : t('shop:subscriptions.calendarPanel.loadError')}
        </div>
      )}

      {data && (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl bg-slate-50 p-4 border border-slate-200/70">
            <div>
              <p className="text-[11px] font-medium text-slate-500">
                {data.label} ({data.month})
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                {formatPaiseToInr(data.estimatedMonthlyChargesPaise)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {t('shop:subscriptions.calendarPanel.recurringEstimateNote')}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">
                {t('shop:subscriptions.calendarPanel.scheduledDeliveries')}
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-teal-700 tabular-nums">
                {data.scheduledOccurrencesCount}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {t('shop:subscriptions.calendarPanel.calendarDays', {
                  count: data.daysInMonth,
                })}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">
                {t('shop:subscriptions.calendarPanel.missingRateOccurrences')}
              </p>
              <p
                className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                  data.missingRateOccurrencesCount > 0
                    ? 'text-red-700'
                    : 'text-slate-700'
                }`}
              >
                {data.missingRateOccurrencesCount}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {data.hasMissingRates
                  ? t('shop:subscriptions.calendarPanel.excludeUnpriced')
                  : t('shop:subscriptions.calendarPanel.allPriced')}
              </p>
            </div>
          </div>

          {data.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-1 text-xs text-amber-950">
              {data.warnings.map((w, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Phase 5 Monthly Quantity Reconciliation Strip */}
          {data.breakdownByUnit && data.breakdownByUnit.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 text-xs">
              <p className="font-semibold text-slate-800">
                {t('shop:subscriptions.calendarPanel.adjustmentsTitle')}
              </p>
              <div className="space-y-1.5">
                {data.breakdownByUnit.map((bu) => {
                  const du =
                    bu.baseUnit === 'ML'
                      ? 'LITRE'
                      : bu.baseUnit === 'GRAM'
                      ? 'KG'
                      : bu.baseUnit;
                  return (
                    <div
                      key={bu.baseUnit}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-slate-700"
                    >
                      <span>
                        {t('shop:subscriptions.calendarPanel.breakdown.recurring')}{' '}
                        <strong>
                          {formatQuantityWithUnit(bu.originalRecurringQuantityBase, bu.baseUnit, du)}
                        </strong>
                      </span>
                      {bu.vacationReductionBase > 0 && (
                        <span className="text-amber-800">
                          {t('shop:subscriptions.calendarPanel.breakdown.vacation')}{' '}
                          {formatQuantityWithUnit(bu.vacationReductionBase, bu.baseUnit, du)}
                        </span>
                      )}
                      {bu.skipReductionBase > 0 && (
                        <span className="text-slate-600">
                          {t('shop:subscriptions.calendarPanel.breakdown.skips')}{' '}
                          {formatQuantityWithUnit(bu.skipReductionBase, bu.baseUnit, du)}
                        </span>
                      )}
                      {bu.holidayReductionBase > 0 && (
                        <span className="text-amber-900">
                          {t('shop:subscriptions.calendarPanel.breakdown.holidays')}{' '}
                          {formatQuantityWithUnit(bu.holidayReductionBase, bu.baseUnit, du)}
                        </span>
                      )}
                      {bu.overrideDeltaBase !== 0 && (
                        <span className="text-sky-800">
                          {bu.overrideDeltaBase > 0
                            ? t('shop:subscriptions.calendarPanel.breakdown.plusOverride')
                            : t('shop:subscriptions.calendarPanel.breakdown.minusOverride')}{' '}
                          {formatQuantityWithUnit(Math.abs(bu.overrideDeltaBase), bu.baseUnit, du)}
                        </span>
                      )}
                      {bu.plannedExtraQuantityBase > 0 && (
                        <span className="text-teal-800">
                          {t('shop:subscriptions.calendarPanel.breakdown.plannedExtra')}{' '}
                          {formatQuantityWithUnit(bu.plannedExtraQuantityBase, bu.baseUnit, du)}
                        </span>
                      )}
                      <span className="font-bold text-slate-900">
                        {t('shop:subscriptions.calendarPanel.breakdown.finalExpected')}{' '}
                        {formatQuantityWithUnit(bu.finalExpectedQuantityBase, bu.baseUnit, du)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Product Totals Breakdown */}
          {data.totalsByProduct.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">
                      {t('shop:subscriptions.calendarPanel.totalsTable.product')}
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold">
                      {t('shop:subscriptions.calendarPanel.totalsTable.deliveries')}
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold">
                      {t('shop:subscriptions.calendarPanel.totalsTable.expectedQty')}
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">
                      {t('shop:subscriptions.calendarPanel.totalsTable.estimatedCharges')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.totalsByProduct.map((pt) => (
                    <tr key={pt.productId}>
                      <td className="px-3.5 py-2.5 font-medium text-slate-900">
                        {pt.productName}{' '}
                        <span className="font-mono text-[11px] text-slate-500">
                          ({pt.productCode})
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-700">
                        {pt.scheduledDeliveries}
                        {pt.missingRateDeliveries > 0
                          ? t('shop:subscriptions.calendarPanel.totalsTable.unpricedCount', {
                              count: pt.missingRateDeliveries,
                            })
                          : ''}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-800">
                        {formatQuantityWithUnit(
                          pt.totalExpectedQuantityBase,
                          pt.baseUnit,
                          pt.displayUnit
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono font-semibold tabular-nums text-right text-slate-900">
                        {formatPaiseToInr(pt.estimatedAmountPaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Toggle empty days */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600">
              {t('shop:subscriptions.calendarPanel.showingDays', {
                visible: visibleDays.length,
                total: data.days.length,
              })}
            </span>
            <button
              type="button"
              onClick={() => setShowAllDays((prev) => !prev)}
              className="font-semibold text-teal-700 hover:underline cursor-pointer"
            >
              {showAllDays
                ? t('shop:subscriptions.calendarPanel.showActiveOnly')
                : t('shop:subscriptions.calendarPanel.showAllDays')}
            </button>
          </div>

          {visibleDays.length === 0 ? (
            <p className="rounded-xl border border-slate-200 p-4 text-center text-xs text-slate-500">
              {t('shop:subscriptions.calendarPanel.emptyMonth', {
                month: data.month,
              })}
            </p>
          ) : (
            <>
              {/* Desktop Daily Breakdown Table */}
              <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('shop:subscriptions.calendarPanel.table.date')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('shop:subscriptions.calendarPanel.table.product')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('shop:subscriptions.calendarPanel.table.shift')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('shop:subscriptions.calendarPanel.table.expectedQty')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('shop:subscriptions.calendarPanel.table.rate')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {t('shop:subscriptions.calendarPanel.table.status')}
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold text-right">
                        {t('shop:subscriptions.calendarPanel.table.estimatedAmount')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleDays.flatMap((day) =>
                      day.lines.length === 0
                        ? [
                            <tr key={day.date} className="text-slate-400">
                              <td className="px-3.5 py-2 font-mono tabular-nums">
                                {day.date} ·{' '}
                                {t(
                                  `common:weekdaysShort.${day.weekday.slice(0, 3) as 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN'}`
                                )}
                              </td>
                              <td colSpan={6} className="px-3.5 py-2">
                                {t('shop:subscriptions.calendarPanel.table.noLines')}
                              </td>
                            </tr>,
                          ]
                        : day.lines.map((line, idx) => {
                            const statusMeta = getEligibilityStyle(
                              line.eligibilityStatus,
                              t,
                              line.isQuantityOverride
                            );
                            const StatusIcon = statusMeta.Icon;
                            return (
                              <tr
                                key={`${day.date}-${line.subscriptionId}-${idx}`}
                                className="hover:bg-slate-50/70"
                              >
                                <td className="px-3.5 py-2 font-mono tabular-nums text-slate-800 whitespace-nowrap">
                                  {day.date} ·{' '}
                                  {t(
                                    `common:weekdaysShort.${day.weekday.slice(0, 3) as 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN'}`
                                  )}
                                </td>
                                <td className="px-3.5 py-2 font-medium text-slate-900">
                                  {line.productName}
                                  {line.isPlannedExtra && (
                                    <span className="ml-1.5 text-[10px] font-semibold text-teal-700">
                                      {t('shop:subscriptions.calendarPanel.table.plannedExtraTag')}
                                    </span>
                                  )}
                                </td>
                                <td className="px-3.5 py-2 text-slate-700">
                                  {t(`shop:staff.shifts.${line.deliveryShift}`, {
                                    defaultValue: line.deliveryShift,
                                  })}
                                </td>
                                <td className="px-3.5 py-2 font-mono tabular-nums text-slate-800">
                                  {line.isQuantityOverride &&
                                  line.regularQuantityBase !== undefined ? (
                                    <span>
                                      <span className="text-slate-400 line-through mr-1">
                                        {formatQuantityWithUnit(
                                          line.regularQuantityBase,
                                          line.baseUnit,
                                          line.displayUnit
                                        )}
                                      </span>
                                      <span className="font-semibold text-sky-800">
                                        {formatQuantityWithUnit(
                                          line.expectedQuantityBase,
                                          line.baseUnit,
                                          line.displayUnit
                                        )}
                                      </span>
                                    </span>
                                  ) : line.expectedQuantityBase > 0 ? (
                                    formatQuantityWithUnit(
                                      line.expectedQuantityBase,
                                      line.baseUnit,
                                      line.displayUnit
                                    )
                                  ) : (
                                    '—'
                                  )}
                                </td>
                                <td className="px-3.5 py-2 font-mono tabular-nums text-slate-700">
                                  {line.pricePaise !== null
                                    ? formatRatePerUnit(
                                        line.pricePaise,
                                        line.baseUnit
                                      )
                                    : '—'}
                                </td>
                                <td
                                  className={`px-3.5 py-2 font-semibold ${statusMeta.textClass}`}
                                  title={line.eligibilityDetail}
                                >
                                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                    <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>{statusMeta.label}</span>
                                  </span>
                                </td>
                                <td className="px-3.5 py-2 font-mono font-semibold tabular-nums text-right text-slate-900">
                                  {line.estimatedAmountPaise !== null
                                    ? formatPaiseToInr(line.estimatedAmountPaise)
                                    : '—'}
                                </td>
                              </tr>
                            );
                          })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Calendar Cards */}
              <div className="space-y-2.5 md:hidden">
                {visibleDays.map((day) => (
                  <div
                    key={day.date}
                    className="rounded-xl border border-slate-200 p-3 text-xs space-y-2"
                  >
                    <p className="font-mono font-semibold text-slate-900">
                      {day.date} ·{' '}
                      {t(
                        `common:weekdaysShort.${day.weekday.slice(0, 3) as 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN'}`
                      )}
                    </p>
                    {day.lines.length === 0 ? (
                      <p className="text-slate-400">
                        {t('shop:subscriptions.calendarPanel.table.noLinesMobile')}
                      </p>
                    ) : (
                      day.lines.map((line, idx) => {
                        const statusMeta = getEligibilityStyle(
                          line.eligibilityStatus,
                          t,
                          line.isQuantityOverride
                        );
                        const StatusIcon = statusMeta.Icon;
                        return (
                          <div
                            key={`${line.subscriptionId}-${idx}`}
                            className="flex items-start justify-between gap-2 border-t border-slate-100 pt-2"
                          >
                            <div>
                              <p className="font-semibold text-slate-900">
                                {line.productName} ·{' '}
                                {t(`shop:staff.shifts.${line.deliveryShift}`, {
                                  defaultValue: line.deliveryShift,
                                })}
                                {line.isPlannedExtra
                                  ? t('shop:subscriptions.calendarPanel.table.plannedExtraMobile')
                                  : ''}
                              </p>
                              <p className="text-slate-600 tabular-nums flex flex-wrap items-center gap-1.5">
                                {line.isQuantityOverride &&
                                line.regularQuantityBase !== undefined ? (
                                  <span className="font-mono text-sky-800">
                                    {t('shop:subscriptions.calendarPanel.table.regularPrefix')}{' '}
                                    {formatQuantityWithUnit(
                                      line.regularQuantityBase,
                                      line.baseUnit,
                                      line.displayUnit
                                    )}{' '}
                                    →{' '}
                                    {formatQuantityWithUnit(
                                      line.expectedQuantityBase,
                                      line.baseUnit,
                                      line.displayUnit
                                    )}
                                  </span>
                                ) : line.expectedQuantityBase > 0 ? (
                                  <span>
                                    {formatQuantityWithUnit(
                                      line.expectedQuantityBase,
                                      line.baseUnit,
                                      line.displayUnit
                                    )}
                                  </span>
                                ) : (
                                  <span>0</span>
                                )}
                                <span>·</span>
                                <span
                                  className={`inline-flex items-center gap-1 font-semibold ${statusMeta.textClass}`}
                                >
                                  <StatusIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span>{statusMeta.label}</span>
                                </span>
                              </p>
                            </div>
                            <p className="font-mono font-semibold text-slate-900 tabular-nums">
                              {line.estimatedAmountPaise !== null
                                ? formatPaiseToInr(line.estimatedAmountPaise)
                                : '—'}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
