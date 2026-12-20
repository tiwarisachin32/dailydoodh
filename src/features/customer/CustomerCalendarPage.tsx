import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Plus,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { CustomerShell } from '../../layouts/CustomerShell';
import { customerPortalApi } from '../../services/customerPortalApi';
import type {
  CustomerCalendarDisplayStatus,
  CustomerMilkRequestType,
  CustomerPortalCalendarDay,
} from '../../types/api';
import {
  formatPaiseToInr,
  formatQuantityWithUnit,
  getCurrentIstMonth,
} from '../../utils/formatters';
import {
  CALENDAR_STATUS_STYLES,
  formatBusinessDateShort,
  formatCalendarStatusLabel,
  formatMonthHeading,
  shiftMonthString,
} from './customerPortalDisplay';
import {
  CustomerMilkRequestModal,
  type CustomerMilkRequestModalPrefill,
} from './CustomerMilkRequestModal';

const WEEKDAY_HEADERS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;

const LEGEND_STATUSES: readonly CustomerCalendarDisplayStatus[] = [
  'DELIVERED',
  'COLLECTED',
  'PARTIALLY_FULFILLED',
  'PENDING',
  'SCHEDULED',
  'PLANNED_EXTRA',
  'SKIPPED',
  'CANCELLED',
  'VACATION',
  'HOLIDAY',
  'UNSCHEDULED',
] as const;

function getMondayStartOffset(firstDateStr: string): number {
  const [y, m, d] = firstDateStr.split('-').map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun..6=Sat
  return (utcDay + 6) % 7; // 0=Mon..6=Sun
}

export function CustomerCalendarPage() {
  const { t, i18n } = useTranslation(['nav', 'auth', 'common']);
  const [month, setMonth] = useState<string>(() => getCurrentIstMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestPrefill, setRequestPrefill] =
    useState<CustomerMilkRequestModalPrefill | null>(null);

  const calendarQuery = useQuery({
    queryKey: ['customer-portal-calendar', month],
    queryFn: () => customerPortalApi.getCalendar(month),
  });

  const pendingRequestsQuery = useQuery({
    queryKey: ['customer-portal-requests', 'PENDING'],
    queryFn: () => customerPortalApi.listRequests('PENDING', 50),
  });

  const data = calendarQuery.data;
  const pendingRequests = pendingRequestsQuery.data?.requests ?? [];

  useEffect(() => {
    if (!data) return;
    const stillExists =
      selectedDate && data.days.some((d) => d.date === selectedDate);
    if (stillExists) return;
    const todayInMonth = data.days.find((d) => d.isToday);
    setSelectedDate(todayInMonth?.date ?? data.days[0]?.date ?? null);
  }, [data, selectedDate]);

  const leadingBlanks = useMemo(() => {
    if (!data || data.days.length === 0) return 0;
    return getMondayStartOffset(data.days[0].date);
  }, [data]);

  const selectedDay: CustomerPortalCalendarDay | null = useMemo(() => {
    if (!data || !selectedDate) return null;
    return data.days.find((d) => d.date === selectedDate) ?? null;
  }, [data, selectedDate]);

  const pendingForSelectedDate = useMemo(() => {
    if (!selectedDay) return [];
    return pendingRequests.filter(
      (req) =>
        req.startDate <= selectedDay.date &&
        req.endDateInclusive >= selectedDay.date
    );
  }, [pendingRequests, selectedDay]);

  const canRequestForSelectedDate = Boolean(
    data &&
      selectedDay &&
      selectedDay.date >= data.todayIst &&
      !data.subscriptionState.isReadOnly &&
      data.customer.status === 'ACTIVE' &&
      (pendingRequestsQuery.data?.canSubmitRequests ?? true)
  );

  const openDateRequest = (requestType: CustomerMilkRequestType) => {
    if (!selectedDay) return;
    setRequestPrefill({
      requestType,
      startDate: selectedDay.date,
    });
    setRequestModalOpen(true);
  };

  const canGoPrev = data ? month > data.minMonth : true;
  const canGoNext = data ? month < data.maxMonth : true;
  const currentIstMonth = getCurrentIstMonth();
  const intlLocale = i18n.language as 'en-IN' | 'hi-IN' | 'te-IN';

  return (
    <CustomerShell
      title={t('nav:customer.calendar', { defaultValue: 'Calendar' })}
    >
      <div className="space-y-5">
        {/* Month Navigation */}
        <section className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => setMonth((m) => shiftMonthString(m, -1))}
            aria-label={t('auth:customerPortal.calendar.prevMonth')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="text-center">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {formatMonthHeading(month, i18n.language)}
            </h2>
            {month !== currentIstMonth && (
              <button
                type="button"
                onClick={() => setMonth(currentIstMonth)}
                className="mt-0.5 text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
              >
                {t('auth:customerPortal.calendar.jumpToToday')}
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => setMonth((m) => shiftMonthString(m, 1))}
            aria-label={t('auth:customerPortal.calendar.nextMonth')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </section>

        {calendarQuery.isLoading && (
          <LoadingState
            label={t('auth:customerPortal.calendar.loading', {
              defaultValue: 'Loading milk calendar...',
            })}
          />
        )}

        {calendarQuery.isError && (
          <div
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2.5"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {calendarQuery.error instanceof Error
                ? calendarQuery.error.message
                : t('auth:customerPortal.loadError')}
            </span>
          </div>
        )}

        {data && (
          <>
            {data.subscriptionState.isReadOnly && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
                <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{t('auth:customerPortal.readOnlyShopNotice')}</span>
              </div>
            )}

            {/* Calendar Grid */}
            <section className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 space-y-3">
              <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-semibold text-slate-500">
                {WEEKDAY_HEADERS.map((wd) => (
                  <div key={wd} className="py-1">
                    {t(`common:weekdaysShort.${wd}`, { defaultValue: wd })}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {Array.from({ length: leadingBlanks }).map((_, idx) => (
                  <div key={`blank-${idx}`} aria-hidden="true" />
                ))}

                {data.days.map((day) => {
                  const dayNum = Number(day.date.slice(8, 10));
                  const meta = CALENDAR_STATUS_STYLES[day.dayStatus];
                  const isSelected = selectedDate === day.date;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => setSelectedDate(day.date)}
                      aria-label={`${formatBusinessDateShort(
                        day.date,
                        i18n.language
                      )} — ${formatCalendarStatusLabel(t, day.dayStatus)}`}
                      aria-pressed={isSelected}
                      className={`min-h-[48px] sm:min-h-[58px] rounded-xl border p-1 sm:p-1.5 flex flex-col items-center justify-between transition-all cursor-pointer tabular-nums ${
                        meta.cellClass
                      } ${
                        isSelected
                          ? 'ring-2 ring-teal-700 ring-offset-1'
                          : 'hover:border-teal-400'
                      }`}
                    >
                      <span
                        className={`text-xs sm:text-sm font-bold leading-none ${
                          day.isToday
                            ? 'rounded-full bg-teal-700 text-white px-1.5 py-0.5'
                            : ''
                        }`}
                      >
                        {dayNum}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full ${meta.dotClass}`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs text-slate-500">
                  {t('auth:customerPortal.calendar.legendHint')}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate-700">
                  {LEGEND_STATUSES.map((st) => {
                    const meta = CALENDAR_STATUS_STYLES[st];
                    return (
                      <span key={st} className="inline-flex items-center gap-1.5">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`}
                          aria-hidden="true"
                        />
                        <span>{formatCalendarStatusLabel(t, st)}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Selected Day Details */}
            {selectedDay && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {formatBusinessDateShort(selectedDay.date, i18n.language)}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {selectedDay.hasActualRecords && selectedDay.hasProjectedRecords
                        ? t('auth:customerPortal.calendar.mixedDayHint')
                        : selectedDay.hasActualRecords
                          ? t('auth:customerPortal.calendar.actualDayHint')
                          : selectedDay.hasProjectedRecords
                            ? t('auth:customerPortal.calendar.projectedDayHint')
                            : t('auth:customerPortal.calendar.unscheduledDayHint')}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      CALENDAR_STATUS_STYLES[selectedDay.dayStatus].labelClass
                    }`}
                  >
                    {formatCalendarStatusLabel(t, selectedDay.dayStatus)}
                  </span>
                </div>

                {pendingForSelectedDate.length > 0 && (
                  <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/70 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {t('auth:customerPortal.requests.pendingForDateNotice', {
                          count: pendingForSelectedDate.length,
                        })}
                      </span>
                    </span>
                    <Link
                      to="/customer/my-milk#my-requests"
                      className="font-semibold underline hover:text-amber-950"
                    >
                      {t('auth:customerPortal.requests.viewRequestsLink')}
                    </Link>
                  </div>
                )}

                {canRequestForSelectedDate && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openDateRequest('SKIP_DELIVERY')}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer"
                    >
                      <CalendarOff className="h-4 w-4 text-teal-700" aria-hidden="true" />
                      <span>{t('auth:customerPortal.requests.actions.skip')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openDateRequest('QUANTITY_OVERRIDE')}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer"
                    >
                      <SlidersHorizontal className="h-4 w-4 text-teal-700" aria-hidden="true" />
                      <span>{t('auth:customerPortal.requests.actions.changeQty')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openDateRequest('EXTRA_MILK')}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer"
                    >
                      <Plus className="h-4 w-4 text-teal-700" aria-hidden="true" />
                      <span>{t('auth:customerPortal.requests.actions.extraMilk')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openDateRequest('VACATION')}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer"
                    >
                      <Sun className="h-4 w-4 text-teal-700" aria-hidden="true" />
                      <span>{t('auth:customerPortal.requests.actions.vacation')}</span>
                    </button>
                  </div>
                )}

                {selectedDay.lines.length === 0 ? (
                  <p className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600">
                    {t('auth:customerPortal.calendar.noEntriesForDate')}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {selectedDay.lines.map((line) => {
                      const meta = CALENDAR_STATUS_STYLES[line.status];
                      const isActual = line.recordKind === 'ACTUAL';
                      return (
                        <div
                          key={line.id}
                          className={`rounded-xl border p-4 space-y-3 ${
                            isActual
                              ? 'border-slate-200 bg-white'
                              : 'border-dashed border-teal-300 bg-teal-50/20'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-slate-900">
                                {line.productName}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-600">
                                {t(
                                  `auth:customerPortal.shifts.${line.deliveryShift}`
                                )}{' '}
                                ·{' '}
                                {t(
                                  `auth:customerPortal.fulfilment.${line.fulfilmentMode}`
                                )}{' '}
                                ·{' '}
                                <span className="font-semibold">
                                  {isActual
                                    ? t('auth:customerPortal.recordKindActual')
                                    : t('auth:customerPortal.recordKindProjected')}
                                </span>
                              </p>
                            </div>
                            <span
                              className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-semibold ${meta.labelClass}`}
                            >
                              {formatCalendarStatusLabel(t, line.status)}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2.5 border-t border-slate-100 text-xs tabular-nums">
                            <div>
                              <p className="text-slate-500">
                                {t('auth:customerPortal.scheduledQtyLabel')}
                              </p>
                              <p className="mt-0.5 font-semibold text-slate-900">
                                {formatQuantityWithUnit(
                                  line.scheduledQuantityBase,
                                  line.baseUnit,
                                  line.displayUnit
                                )}
                              </p>
                            </div>
                            <div>
                              <p className="text-slate-500">
                                {t('auth:customerPortal.actualQtyLabel')}
                              </p>
                              <p className="mt-0.5 font-semibold text-slate-900">
                                {isActual &&
                                (line.actualQuantityBase > 0 ||
                                  line.status === 'DELIVERED' ||
                                  line.status === 'COLLECTED')
                                  ? formatQuantityWithUnit(
                                      line.actualQuantityBase,
                                      line.baseUnit,
                                      line.displayUnit
                                    )
                                  : '—'}
                              </p>
                            </div>
                            <div>
                              <p className="text-slate-500">
                                {t('auth:customerPortal.extraQtyLabel')}
                              </p>
                              <p className="mt-0.5 font-semibold text-slate-900">
                                {line.extraQuantityBase > 0
                                  ? formatQuantityWithUnit(
                                      line.extraQuantityBase,
                                      line.baseUnit,
                                      line.displayUnit
                                    )
                                  : '—'}
                              </p>
                            </div>
                            <div>
                              <p className="text-slate-500">
                                {line.isActualAmount
                                  ? t('auth:customerPortal.actualChargeLabel')
                                  : t('auth:customerPortal.estimatedChargeLabel')}
                              </p>
                              <p className="mt-0.5 font-semibold text-slate-900">
                                {line.rateStatus === 'RATE_UNAVAILABLE'
                                  ? t('auth:customerPortal.ratePending')
                                  : line.amountPaise !== null
                                    ? formatPaiseToInr(
                                        line.amountPaise,
                                        intlLocale
                                      )
                                    : '—'}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Month Totals Summary */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                {t('auth:customerPortal.calendar.monthSummaryTitle')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <p className="text-xs text-slate-500">
                    {t('auth:customerPortal.calendar.actualMonthCharges')}
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                    {formatPaiseToInr(
                      data.summary.actualChargesPaise,
                      intlLocale
                    )}
                  </p>
                </div>
                <div className="rounded-xl border border-dashed border-teal-300 bg-teal-50/20 p-3.5">
                  <p className="text-xs text-slate-600">
                    {t('auth:customerPortal.calendar.projectedRemainingCharges')}
                  </p>
                  <p className="mt-1 text-lg font-bold text-teal-900 tabular-nums">
                    {formatPaiseToInr(
                      data.summary.projectedEstimatedPaise,
                      intlLocale
                    )}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600">
                {t('auth:customerPortal.provisionalChargesNote')}
              </p>
              {data.summary.hasMissingRates && (
                <p className="text-xs font-medium text-rose-700">
                  {t('auth:customerPortal.missingRatesNote')}
                </p>
              )}
            </section>
          </>
        )}
      </div>

      <CustomerMilkRequestModal
        open={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        prefill={requestPrefill}
      />
    </CustomerShell>
  );
}
