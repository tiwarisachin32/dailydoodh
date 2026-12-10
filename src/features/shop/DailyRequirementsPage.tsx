import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Calendar, CalendarDays, ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { AppShell } from '../../layouts/AppShell';
import { customerSubscriptionApi } from '../../services/customerSubscriptionApi';
import {
  formatFrequencyLabel,
  formatPaiseToInr,
  formatQuantityWithUnit,
  formatUnitTotalsSummary,
  getTodayIstIsoDate,
} from '../../utils/formatters';

export function DailyRequirementsPage() {
  const { t } = useTranslation(['shop', 'common']);
  const [date, setDate] = useState(getTodayIstIsoDate());

  const reqQuery = useQuery({
    queryKey: ['daily-requirements', date],
    queryFn: () => customerSubscriptionApi.getDailyRequirements(date),
    enabled: /^\d{4}-\d{2}-\d{2}$/.test(date),
  });

  const data = reqQuery.data;

  return (
    <AppShell title={t('shop:operations.dailyRequirements.pageTitle')}>
      <div className="space-y-5">
        {/* Header & Date Selector */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardList
                className="h-4 w-4 text-teal-700"
                aria-hidden="true"
              />
              <h2 className="text-base font-semibold text-slate-900">
                {t('shop:operations.dailyRequirements.headerTitle')}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              {t('shop:operations.dailyRequirements.headerSubtitle')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <input
              type="date"
              aria-label={t('shop:operations.dailyRequirements.forecastDateAria')}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs bg-white"
            />
          </div>
        </section>

        {reqQuery.isLoading && (
          <LoadingState label={t('shop:operations.dailyRequirements.loading')} />
        )}

        {reqQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {reqQuery.error instanceof Error
              ? reqQuery.error.message
              : t('shop:operations.dailyRequirements.loadError')}
          </div>
        )}

        {data && (
          <>
            {/* KPI Summary Cards */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">
                  {data.label} ({data.date} ·{' '}
                  {t(
                    `common:weekdaysShort.${data.weekday.slice(0, 3) as 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN'}`
                  )}
                  )
                </p>
                <p className="mt-2 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {formatUnitTotalsSummary(data.totalsByUnit)}
                </p>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {t('shop:operations.dailyRequirements.kpi.customersLinesSummary', {
                    customers: data.scheduledCustomersCount,
                    lines: data.expectedDeliveryLinesCount,
                  })}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">
                  {t('shop:operations.dailyRequirements.kpi.morningTitle')}
                </p>
                <p className="mt-2 font-mono text-lg font-bold text-teal-700 tabular-nums">
                  {formatUnitTotalsSummary(data.morningTotalsByUnit)}
                </p>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {t('shop:operations.dailyRequirements.kpi.morningLinesCount', {
                    count: data.morningTotalsByUnit.reduce(
                      (acc, r) => acc + r.linesCount,
                      0
                    ),
                  })}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">
                  {t('shop:operations.dailyRequirements.kpi.eveningTitle')}
                </p>
                <p className="mt-2 font-mono text-lg font-bold text-sky-700 tabular-nums">
                  {formatUnitTotalsSummary(data.eveningTotalsByUnit)}
                </p>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {t('shop:operations.dailyRequirements.kpi.eveningLinesCount', {
                    count: data.eveningTotalsByUnit.reduce(
                      (acc, r) => acc + r.linesCount,
                      0
                    ),
                  })}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">
                  {t('shop:operations.dailyRequirements.kpi.unassignedTitle')}
                </p>
                <p
                  className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                    data.unassignedDeliveriesCount > 0
                      ? 'text-amber-700'
                      : 'text-slate-900'
                  }`}
                >
                  {data.unassignedDeliveriesCount}
                </p>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {t('shop:operations.dailyRequirements.kpi.unassignedSummary', {
                    count: data.unassignedSummary.customersCount,
                  })}
                </p>
              </div>
            </section>

            {data.warnings.length > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-1 text-xs text-amber-950">
                {data.warnings.map((w, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Phase 5 Operational Adjustment Breakdown */}
            {(data.phase5Summary || (data.breakdownByUnit && data.breakdownByUnit.length > 0)) && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t('shop:operations.dailyRequirements.adjustments.title')}
                    </h3>
                  </div>
                  <Link
                    to="/shop/operations/calendar"
                    className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap"
                  >
                    {t('shop:operations.dailyRequirements.adjustments.openCalendarLink')}
                  </Link>
                </div>

                {data.phase5Summary && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">
                        {t('shop:operations.dailyRequirements.adjustments.suppressed')}
                      </p>
                      <p className="mt-0.5 font-mono text-base font-bold text-amber-800 tabular-nums">
                        {data.phase5Summary.suppressedOccurrencesCount}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {t('shop:operations.dailyRequirements.adjustments.suppressedBreakdown', {
                          vac: data.phase5Summary.vacationSuppressedCount,
                          skip: data.phase5Summary.skipSuppressedCount,
                          hol: data.phase5Summary.holidaySuppressedCount,
                        })}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">
                        {t('shop:operations.dailyRequirements.adjustments.qtyOverrides')}
                      </p>
                      <p className="mt-0.5 font-mono text-base font-bold text-sky-800 tabular-nums">
                        {data.phase5Summary.quantityOverrideLinesCount}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">
                        {t('shop:operations.dailyRequirements.adjustments.plannedExtras')}
                      </p>
                      <p className="mt-0.5 font-mono text-base font-bold text-teal-800 tabular-nums">
                        {data.phase5Summary.plannedExtraLinesCount}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">
                        {t('shop:operations.dailyRequirements.adjustments.staffOnLeave')}
                      </p>
                      <p className="mt-0.5 font-mono text-base font-bold text-slate-900 tabular-nums">
                        {data.phase5Summary.employeesOnLeaveCount}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">
                        {t('shop:operations.dailyRequirements.adjustments.tempCoverage')}
                      </p>
                      <p className="mt-0.5 font-mono text-base font-bold text-teal-700 tabular-nums">
                        {data.phase5Summary.temporaryCoverageLinesCount}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">
                        {t('shop:operations.dailyRequirements.adjustments.coverageGaps')}
                      </p>
                      <p
                        className={`mt-0.5 font-mono text-base font-bold tabular-nums ${
                          data.phase5Summary.coverageIssuesCount > 0
                            ? 'text-red-700'
                            : 'text-slate-700'
                        }`}
                      >
                        {data.phase5Summary.coverageIssuesCount}
                      </p>
                    </div>
                  </div>
                )}

                {data.breakdownByUnit && data.breakdownByUnit.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5">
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
                            {t('shop:operations.dailyRequirements.adjustments.baseRecurring')}{' '}
                            <strong>
                              {formatQuantityWithUnit(
                                bu.originalRecurringQuantityBase,
                                bu.baseUnit,
                                du
                              )}
                            </strong>
                          </span>
                          {bu.vacationReductionBase > 0 && (
                            <span className="text-amber-800">
                              {t('shop:operations.dailyRequirements.adjustments.vacation')}{' '}
                              {formatQuantityWithUnit(bu.vacationReductionBase, bu.baseUnit, du)}
                            </span>
                          )}
                          {bu.skipReductionBase > 0 && (
                            <span className="text-slate-600">
                              {t('shop:operations.dailyRequirements.adjustments.skips')}{' '}
                              {formatQuantityWithUnit(bu.skipReductionBase, bu.baseUnit, du)}
                            </span>
                          )}
                          {bu.holidayReductionBase > 0 && (
                            <span className="text-amber-900">
                              {t('shop:operations.dailyRequirements.adjustments.holiday')}{' '}
                              {formatQuantityWithUnit(bu.holidayReductionBase, bu.baseUnit, du)}
                            </span>
                          )}
                          {bu.overrideDeltaBase !== 0 && (
                            <span className="text-sky-800">
                              {bu.overrideDeltaBase > 0
                                ? t('shop:operations.dailyRequirements.adjustments.plusOverride')
                                : t('shop:operations.dailyRequirements.adjustments.minusOverride')}{' '}
                              {formatQuantityWithUnit(
                                Math.abs(bu.overrideDeltaBase),
                                bu.baseUnit,
                                du
                              )}
                            </span>
                          )}
                          {bu.plannedExtraQuantityBase > 0 && (
                            <span className="text-teal-800">
                              {t('shop:operations.dailyRequirements.adjustments.extras')}{' '}
                              {formatQuantityWithUnit(
                                bu.plannedExtraQuantityBase,
                                bu.baseUnit,
                                du
                              )}
                            </span>
                          )}
                          <span className="font-bold text-slate-900">
                            {t('shop:operations.dailyRequirements.adjustments.finalExpected')}{' '}
                            {formatQuantityWithUnit(bu.finalExpectedQuantityBase, bu.baseUnit, du)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {data.expectedDeliveryLinesCount === 0 ? (
              <EmptyState
                title={t('shop:operations.dailyRequirements.emptyTitle', {
                  date: data.date,
                })}
                description={t('shop:operations.dailyRequirements.emptyDescription')}
              />
            ) : (
              <>
                {/* Product-Wise Totals */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {t('shop:operations.dailyRequirements.productTotals.title')}
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3.5 py-2.5 font-semibold">
                            {t('shop:operations.dailyRequirements.productTotals.product')}
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            {t('shop:operations.dailyRequirements.productTotals.morning')}
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            {t('shop:operations.dailyRequirements.productTotals.evening')}
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold text-right">
                            {t('shop:operations.dailyRequirements.productTotals.totalExpected')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.productTotals.map((pt) => (
                          <tr key={pt.productId}>
                            <td className="px-3.5 py-2.5 font-medium text-slate-900">
                              {pt.productName}{' '}
                              <span className="font-mono text-[11px] text-slate-500">
                                ({pt.productCode})
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-700">
                              {pt.morningQuantityBase > 0
                                ? `${formatQuantityWithUnit(
                                    pt.morningQuantityBase,
                                    pt.baseUnit,
                                    pt.displayUnit
                                  )} (${pt.morningLinesCount})`
                                : '—'}
                            </td>
                            <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-700">
                              {pt.eveningQuantityBase > 0
                                ? `${formatQuantityWithUnit(
                                    pt.eveningQuantityBase,
                                    pt.baseUnit,
                                    pt.displayUnit
                                  )} (${pt.eveningLinesCount})`
                                : '—'}
                            </td>
                            <td className="px-3.5 py-2.5 font-mono font-bold tabular-nums text-right text-slate-900">
                              {formatQuantityWithUnit(
                                pt.totalQuantityBase,
                                pt.baseUnit,
                                pt.displayUnit
                              )}{' '}
                              ({pt.totalLinesCount})
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Employee & Route Breakdown */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t('shop:operations.dailyRequirements.employeeTotals.title', {
                        count: data.employeeTotals.length,
                      })}
                    </h3>
                    {data.employeeTotals.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        {t('shop:operations.dailyRequirements.employeeTotals.empty')}
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {data.employeeTotals.map((emp) => (
                          <div
                            key={emp.employeeId}
                            className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900">
                                {emp.employeeCode} · {emp.employeeName}
                              </span>
                              <span className="font-mono text-slate-600 tabular-nums">
                                {t('shop:operations.dailyRequirements.employeeTotals.customersLines', {
                                  customers: emp.scheduledCustomersCount,
                                  lines: emp.expectedDeliveryLinesCount,
                                })}
                              </span>
                            </div>
                            <p className="text-slate-700 font-mono tabular-nums">
                              {emp.productTotals
                                .map(
                                  (pt) =>
                                    `${pt.productName}: ${formatQuantityWithUnit(
                                      pt.totalQuantityBase,
                                      pt.baseUnit,
                                      pt.displayUnit
                                    )}`
                                )
                                .join(' · ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t('shop:operations.dailyRequirements.routeTotals.title', {
                        count: data.routeTotals.length,
                      })}
                    </h3>
                    {data.routeTotals.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        {t('shop:operations.dailyRequirements.routeTotals.empty')}
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {data.routeTotals.map((rt) => (
                          <div
                            key={rt.routeId}
                            className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-900">
                                {rt.routeCode} · {rt.routeName}
                              </span>
                              <span className="font-mono text-slate-600 tabular-nums">
                                {t('shop:operations.dailyRequirements.routeTotals.customersLines', {
                                  customers: rt.scheduledCustomersCount,
                                  lines: rt.expectedDeliveryLinesCount,
                                })}
                              </span>
                            </div>
                            <p className="text-slate-700 font-mono tabular-nums">
                              {rt.productTotals
                                .map(
                                  (pt) =>
                                    `${pt.productName}: ${formatQuantityWithUnit(
                                      pt.totalQuantityBase,
                                      pt.baseUnit,
                                      pt.displayUnit
                                    )}`
                                )
                                .join(' · ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                {/* Unassigned Warning Details */}
                {data.unassignedSummary.customersCount > 0 && (
                  <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-amber-950">
                        {t('shop:operations.dailyRequirements.unassigned.title', {
                          date: data.date,
                          count: data.unassignedSummary.customersCount,
                        })}
                      </h3>
                      <Link
                        to="/shop/customers?unassigned=1"
                        className="text-xs font-semibold text-teal-700 hover:underline"
                      >
                        {t('shop:operations.dailyRequirements.unassigned.assignStaffLink')}
                      </Link>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {data.unassignedSummary.customers.map((uc) => (
                        <div
                          key={uc.customerId}
                          className="rounded-xl border border-amber-200 bg-white p-3 text-xs space-y-1"
                        >
                          <Link
                            to={`/shop/customers/${uc.customerId}`}
                            className="font-semibold text-teal-700 hover:underline"
                          >
                            {uc.customerCode} · {uc.fullName}
                          </Link>
                          <p className="text-slate-600">{uc.addressLine1}</p>
                          <p className="font-mono text-slate-800">
                            {uc.lines
                              .map(
                                (l) =>
                                  `${l.productName} ${formatQuantityWithUnit(
                                    l.quantityBase,
                                    l.baseUnit,
                                    l.displayUnit
                                  )} (${l.deliveryShift})`
                              )
                              .join(' · ')}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Per-Customer Expected Lines */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {t('shop:operations.dailyRequirements.customerLines.title', {
                      count: data.customerLines.length,
                    })}
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3.5 py-2.5 font-semibold">
                            {t('shop:operations.dailyRequirements.customerLines.customer')}
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            {t('shop:operations.dailyRequirements.customerLines.product')}
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            {t('shop:operations.dailyRequirements.customerLines.shift')}
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            {t('shop:operations.dailyRequirements.customerLines.qty')}
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            {t('shop:operations.dailyRequirements.customerLines.employeeRoute')}
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold text-right">
                            {t('shop:operations.dailyRequirements.customerLines.estCharge')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.customerLines.map((line, idx) => (
                          <tr
                            key={`${line.subscriptionId}-${line.deliveryShift}-${idx}`}
                            className="hover:bg-slate-50/70"
                          >
                            <td className="px-3.5 py-2.5">
                              <Link
                                to={`/shop/customers/${line.customerId}`}
                                className="font-semibold text-teal-700 hover:underline"
                              >
                                {line.customerName}
                              </Link>
                              <p className="font-mono text-[11px] text-slate-500">
                                {line.customerCode}
                                {line.deliverySequence
                                  ? ` · #${line.deliverySequence}`
                                  : ''}
                              </p>
                            </td>
                            <td className="px-3.5 py-2.5">
                              <p className="font-medium text-slate-900">
                                {line.productName}
                                {line.isPlannedExtra && (
                                  <span className="ml-1.5 text-[11px] font-semibold text-teal-700">
                                    {t('shop:operations.dailyRequirements.customerLines.plannedExtraDot')}
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {line.frequency === 'PLANNED_EXTRA'
                                  ? t('shop:operations.dailyRequirements.customerLines.plannedExtra')
                                  : formatFrequencyLabel(line.frequency)}
                              </p>
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-700">
                              {t(`shop:staff.shifts.${line.deliveryShift}`, {
                                defaultValue: line.deliveryShift,
                              })}
                            </td>
                            <td className="px-3.5 py-2.5 font-mono font-semibold tabular-nums text-slate-900">
                              {line.isQuantityOverride &&
                              line.regularQuantityBase !== undefined ? (
                                <span>
                                  <span className="text-slate-400 font-normal mr-1">
                                    {t('shop:operations.dailyRequirements.customerLines.regularPrefix')}{' '}
                                    {formatQuantityWithUnit(
                                      line.regularQuantityBase,
                                      line.baseUnit,
                                      line.displayUnit
                                    )}{' '}
                                    →
                                  </span>
                                  <span className="text-sky-800">
                                    {formatQuantityWithUnit(
                                      line.quantityBase,
                                      line.baseUnit,
                                      line.displayUnit
                                    )}
                                  </span>
                                </span>
                              ) : (
                                formatQuantityWithUnit(
                                  line.quantityBase,
                                  line.baseUnit,
                                  line.displayUnit
                                )
                              )}
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-700">
                              <p>
                                {line.assignedEmployeeName ??
                                  t('shop:operations.dailyRequirements.customerLines.unassigned')}
                              </p>
                              {line.isTemporaryCoverage && (
                                <p className="text-[11px] font-medium text-teal-700">
                                  {t('shop:operations.dailyRequirements.customerLines.temporaryCoverage', {
                                    name:
                                      line.originalEmployeeName ??
                                      t('shop:operations.dailyRequirements.customerLines.regularStaffFallback'),
                                  })}
                                </p>
                              )}
                              {line.coverageIssue && (
                                <p className="text-[11px] font-medium text-amber-800">
                                  {line.coverageIssue}
                                </p>
                              )}
                              <p className="text-[11px] text-slate-500">
                                {line.routeName ??
                                  t('shop:operations.dailyRequirements.customerLines.noRoute')}
                              </p>
                            </td>
                            <td className="px-3.5 py-2.5 font-mono font-semibold tabular-nums text-right text-slate-900">
                              {line.estimatedAmountPaise !== null &&
                              line.estimatedAmountPaise !== undefined
                                ? formatPaiseToInr(line.estimatedAmountPaise)
                                : t('shop:operations.dailyRequirements.customerLines.rateMissing')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
