import { useQuery } from '@tanstack/react-query';
import {
  CalendarDays,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Palmtree,
  Plus,
  SlidersHorizontal,
  UserCheck,
  UserMinus,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { operationsApi } from '../../services/operationsApi';
import { routeApi } from '../../services/routeApi';
import { shopEmployeeApi } from '../../services/shopEmployeeApi';
import type {
  OperationsCalendarEvent,
  OperationsCalendarEventType,
} from '../../types/api';
import {
  addDaysToIsoDate,
  formatShiftScopeLabel,
  formatUnitTotalsSummary,
  getCurrentIstMonth,
  getTodayIstIsoDate,
} from '../../utils/formatters';

function getEventBadgeStyle(eventType: OperationsCalendarEventType): {
  label: string;
  classes: string;
  Icon: typeof Palmtree;
} {
  switch (eventType) {
    case 'VACATION':
      return {
        label: 'Vacation',
        classes: 'border-amber-200 bg-amber-50 text-amber-900',
        Icon: Palmtree,
      };
    case 'SKIP_DELIVERY':
      return {
        label: 'Skip',
        classes: 'border-slate-300 bg-slate-100 text-slate-800',
        Icon: CalendarOff,
      };
    case 'QUANTITY_OVERRIDE':
      return {
        label: 'Qty Override',
        classes: 'border-sky-200 bg-sky-50 text-sky-900',
        Icon: SlidersHorizontal,
      };
    case 'EXTRA_REQUIREMENT':
      return {
        label: 'Planned Extra',
        classes: 'border-emerald-200 bg-emerald-50 text-emerald-900',
        Icon: Plus,
      };
    case 'EMPLOYEE_LEAVE':
      return {
        label: 'Staff Leave',
        classes: 'border-red-200 bg-red-50 text-red-900',
        Icon: UserMinus,
      };
    case 'TEMPORARY_COVERAGE':
      return {
        label: 'Temp Coverage',
        classes: 'border-teal-200 bg-teal-50 text-teal-900',
        Icon: UserCheck,
      };
    case 'SHOP_HOLIDAY':
      return {
        label: 'Shop Holiday',
        classes: 'border-amber-300 bg-amber-100 text-amber-950',
        Icon: CalendarOff,
      };
  }
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function OperationsCalendarPage() {
  const todayIst = getTodayIstIsoDate();
  const [viewMode, setViewMode] = useState<'MONTH' | 'WEEK'>('MONTH');
  const [month, setMonth] = useState(getCurrentIstMonth());
  const [weekAnchorDate, setWeekAnchorDate] = useState(todayIst);
  const [selectedDate, setSelectedDate] = useState(todayIst);
  const [eventTypeFilter, setEventTypeFilter] = useState<
    'ALL' | OperationsCalendarEventType
  >('ALL');
  const [employeeIdFilter, setEmployeeIdFilter] = useState('');
  const [routeIdFilter, setRouteIdFilter] = useState('');

  const weekStartDate = weekAnchorDate;
  const weekEndDate = addDaysToIsoDate(weekAnchorDate, 6);

  const calendarQuery = useQuery({
    queryKey: [
      'operations-calendar',
      viewMode,
      month,
      weekStartDate,
      weekEndDate,
      eventTypeFilter,
      employeeIdFilter,
      routeIdFilter,
    ],
    queryFn: () =>
      operationsApi.getOperationsCalendar(
        viewMode === 'MONTH'
          ? {
              month,
              eventType: eventTypeFilter,
              employeeId: employeeIdFilter || undefined,
              routeId: routeIdFilter || undefined,
            }
          : {
              startDate: weekStartDate,
              endDate: weekEndDate,
              eventType: eventTypeFilter,
              employeeId: employeeIdFilter || undefined,
              routeId: routeIdFilter || undefined,
            }
      ),
  });

  const summaryQuery = useQuery({
    queryKey: ['operations-summary', selectedDate],
    queryFn: () => operationsApi.getOperationsDailySummary(selectedDate),
    enabled: /^\d{4}-\d{2}-\d{2}$/.test(selectedDate),
  });

  const employeesQuery = useQuery({
    queryKey: ['shop-employees', 'for-calendar'],
    queryFn: () => shopEmployeeApi.list({ status: 'ALL', limit: 100 }),
  });

  const routesQuery = useQuery({
    queryKey: ['shop-routes', 'for-calendar'],
    queryFn: () => routeApi.list('ALL'),
  });

  const days = useMemo(() => calendarQuery.data?.days ?? [], [calendarQuery.data?.days]);

  const leadingPaddingSlots = useMemo(() => {
    if (viewMode !== 'MONTH' || days.length === 0) return 0;
    const first = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
    // Monday-first grid: Mon=0 ... Sun=6
    return (first + 6) % 7;
  }, [days, viewMode]);

  const navigatePrev = () => {
    if (viewMode === 'MONTH') {
      const next = shiftMonth(month, -1);
      setMonth(next);
      setSelectedDate(`${next}-01`);
    } else {
      const nextStart = addDaysToIsoDate(weekAnchorDate, -7);
      setWeekAnchorDate(nextStart);
      setSelectedDate(nextStart);
    }
  };

  const navigateNext = () => {
    if (viewMode === 'MONTH') {
      const next = shiftMonth(month, 1);
      setMonth(next);
      setSelectedDate(`${next}-01`);
    } else {
      const nextStart = addDaysToIsoDate(weekAnchorDate, 7);
      setWeekAnchorDate(nextStart);
      setSelectedDate(nextStart);
    }
  };

  const navigateToday = () => {
    setMonth(getCurrentIstMonth());
    setWeekAnchorDate(todayIst);
    setSelectedDate(todayIst);
  };

  const renderEventLink = (ev: OperationsCalendarEvent) => {
    if (ev.customerId) return `/shop/customers/${ev.customerId}`;
    if (ev.employeeId) return `/shop/employees/${ev.employeeId}`;
    if (ev.eventType === 'SHOP_HOLIDAY') return '/shop/holidays';
    return '/shop/deliveries';
  };

  return (
    <AppShell title="Operations Calendar">
      <div className="space-y-5">
        {/* Controls */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <h2 className="text-base font-semibold text-slate-900">
                  Unified Operations Calendar
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                Customer vacations, skips, quantity overrides, planned extras, employee leaves,
                temporary coverage, and shop holidays in one schedule view.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('MONTH')}
                  className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                    viewMode === 'MONTH'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('WEEK')}
                  className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                    viewMode === 'WEEK'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Weekly
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={navigatePrev}
                  aria-label="Previous period"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={navigateToday}
                  className="min-h-[36px] rounded-xl border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={navigateNext}
                  aria-label="Next period"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {viewMode === 'MONTH' && (
                <input
                  type="month"
                  aria-label="Select month"
                  value={month}
                  onChange={(e) => {
                    setMonth(e.target.value);
                    setSelectedDate(`${e.target.value}-01`);
                  }}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 py-1 font-mono text-xs bg-white"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              aria-label="Filter calendar by event type"
              value={eventTypeFilter}
              onChange={(e) =>
                setEventTypeFilter(e.target.value as 'ALL' | OperationsCalendarEventType)
              }
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="ALL">All Operational Events</option>
              <option value="VACATION">Customer Vacations</option>
              <option value="SKIP_DELIVERY">Customer Skips</option>
              <option value="QUANTITY_OVERRIDE">Quantity Overrides</option>
              <option value="EXTRA_REQUIREMENT">Planned Extras</option>
              <option value="EMPLOYEE_LEAVE">Employee Leaves</option>
              <option value="TEMPORARY_COVERAGE">Temporary Coverage</option>
              <option value="SHOP_HOLIDAY">Shop Holidays</option>
            </select>

            <select
              aria-label="Filter calendar by employee"
              value={employeeIdFilter}
              onChange={(e) => setEmployeeIdFilter(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="">All Employees</option>
              {(employeesQuery.data?.items ?? []).map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.employeeCode} · {emp.fullName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter calendar by route"
              value={routeIdFilter}
              onChange={(e) => setRouteIdFilter(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="">All Routes</option>
              {(routesQuery.data ?? []).map((rt) => (
                <option key={rt._id} value={rt._id}>
                  {rt.routeCode} · {rt.routeName}
                </option>
              ))}
            </select>
          </div>
        </section>

        {calendarQuery.isLoading && <LoadingState label="Loading operations calendar" />}

        {calendarQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {calendarQuery.error instanceof Error
              ? calendarQuery.error.message
              : 'Unable to load operations calendar.'}
          </div>
        )}

        {calendarQuery.data && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Calendar Grid */}
            <section className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="font-mono font-semibold">
                  {calendarQuery.data.startDate} → {calendarQuery.data.endDate}
                </span>
                <span>{calendarQuery.data.events.length} scheduled item(s)</span>
              </div>

              {viewMode === 'MONTH' && (
                <div className="hidden md:grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-500">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                </div>
              )}

              <div
                className={
                  viewMode === 'MONTH'
                    ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-7 gap-2'
                    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5'
                }
              >
                {viewMode === 'MONTH' &&
                  Array.from({ length: leadingPaddingSlots }).map((_, idx) => (
                    <div key={`pad-${idx}`} className="hidden md:block" />
                  ))}

                {days.map((day) => {
                  const isToday = day.date === todayIst;
                  const isSelected = day.date === selectedDate;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => setSelectedDate(day.date)}
                      className={`text-left rounded-xl border p-2.5 min-h-[96px] flex flex-col gap-1.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-teal-700 bg-teal-50/40 ring-1 ring-teal-700/20'
                          : isToday
                          ? 'border-sky-300 bg-sky-50/40'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                          {day.date.slice(8)}
                        </span>
                        <span className="text-[10px] font-medium text-slate-500">
                          {day.weekday.slice(0, 3)}
                        </span>
                      </div>

                      <div className="space-y-1">
                        {day.events.slice(0, 3).map((ev) => {
                          const meta = getEventBadgeStyle(ev.eventType);
                          const Icon = meta.Icon;
                          return (
                            <div
                              key={ev.id}
                              className={`flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium truncate ${meta.classes}`}
                              title={`${meta.label}: ${ev.title}`}
                            >
                              <Icon className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{ev.title}</span>
                            </div>
                          );
                        })}
                        {day.events.length > 3 && (
                          <p className="text-[10px] font-semibold text-teal-700">
                            +{day.events.length - 3} more
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Day Operational Summary Drawer/Panel */}
            <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-xs font-semibold text-teal-700">
                    SELECTED DATE · {selectedDate}
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Day Operational Summary
                  </h3>
                </div>
                <Link
                  to="/shop/deliveries"
                  className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap"
                >
                  Open Deliveries →
                </Link>
              </div>

              {summaryQuery.isLoading && <LoadingState label="Loading day summary" />}

              {summaryQuery.data && (
                <>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">Expected Total</p>
                      <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {formatUnitTotalsSummary(summaryQuery.data.forecast.totalsByUnit)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500">Customers / Lines</p>
                      <p className="mt-1 font-mono text-sm font-bold text-teal-800 tabular-nums">
                        {summaryQuery.data.forecast.scheduledCustomersCount} /{' '}
                        {summaryQuery.data.forecast.expectedDeliveryLinesCount}
                      </p>
                    </div>
                  </div>

                  {summaryQuery.data.forecast.phase5Summary && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1">
                      <p className="font-semibold text-slate-800">Phase 5 Adjustments</p>
                      <p className="font-mono text-[11px] text-slate-700 tabular-nums">
                        Suppressed: {summaryQuery.data.forecast.phase5Summary.suppressedOccurrencesCount}{' '}
                        · Qty Overrides:{' '}
                        {summaryQuery.data.forecast.phase5Summary.quantityOverrideLinesCount} ·
                        Extras: {summaryQuery.data.forecast.phase5Summary.plannedExtraLinesCount}
                      </p>
                      <p className="font-mono text-[11px] text-slate-700 tabular-nums">
                        Staff on Leave: {summaryQuery.data.forecast.phase5Summary.employeesOnLeaveCount}{' '}
                        · Temp Coverage:{' '}
                        {summaryQuery.data.forecast.phase5Summary.temporaryCoverageLinesCount}
                      </p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-800">
                      Events on {selectedDate} ({summaryQuery.data.events.length})
                    </p>
                    {summaryQuery.data.events.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No operational exceptions, leaves, or holidays on this date.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-[360px] overflow-y-auto">
                        {summaryQuery.data.events.map((ev) => {
                          const meta = getEventBadgeStyle(ev.eventType);
                          const Icon = meta.Icon;
                          return (
                            <Link
                              key={ev.id}
                              to={renderEventLink(ev)}
                              className="block rounded-xl border border-slate-200 p-3 hover:border-teal-700/40 hover:bg-slate-50 transition-colors space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${meta.classes}`}
                                >
                                  <Icon className="h-3 w-3" aria-hidden="true" />
                                  <span>{meta.label}</span>
                                </span>
                                <StatusText status={ev.displayState} />
                              </div>
                              <p className="text-xs font-semibold text-slate-900">{ev.title}</p>
                              <p className="text-[11px] text-slate-600">
                                {ev.subtitle} · {formatShiftScopeLabel(ev.applicableShift)}
                              </p>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </aside>
          </div>
        )}
      </div>
    </AppShell>
  );
}
