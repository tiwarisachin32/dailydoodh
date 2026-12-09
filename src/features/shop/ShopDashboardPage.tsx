import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarDays,
  CalendarOff,
  ClipboardList,
  CreditCard,
  MapPin,
  Plus,
  Receipt,
  ReceiptText,
  Repeat,
  Settings,
  ShoppingBag,
  Sparkles,
  Truck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { shopApi } from '../../services/shopApi';
import {
  formatIstDate,
  formatPaiseToInr,
  formatQuantityWithUnit,
  formatUnitTotalsSummary,
} from '../../utils/formatters';
import { OnboardingChecklistCard } from './OnboardingChecklistCard';

export function ShopDashboardPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['shop-dashboard'],
    queryFn: () => shopApi.getDashboard(),
  });

  const onboardingQuery = useQuery({
    queryKey: ['shop-onboarding'],
    queryFn: () => shopApi.getOnboarding(),
    enabled: Boolean(data),
  });

  return (
    <AppShell title={data?.shop.shopName ?? 'Shop Overview'}>
      {isLoading && <LoadingState label="Loading shop dashboard" />}

      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error instanceof Error
            ? error.message
            : 'Unable to load shop dashboard.'}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          {/* Renewal / Read-Only / Suspended Notice */}
          {(data.subscriptionState.renewalRequired ||
            data.subscriptionState.isReadOnly) && (
            <div
              className={`rounded-2xl border p-4 text-sm flex flex-wrap items-center justify-between gap-4 ${
                data.subscriptionState.isReadOnly
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
              role="alert"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="h-5 w-5 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold">
                    {data.subscriptionState.effectiveStatus === 'SUSPENDED'
                      ? 'Shop Suspended'
                      : data.subscriptionState.isReadOnly
                      ? 'Subscription Expired — Read-Only & Export Access'
                      : data.subscriptionState.effectiveStatus === 'GRACE_PERIOD'
                      ? `Grace Period Active (${data.subscriptionState.graceDaysRemaining} days left)`
                      : `Renewal Approaching (${data.subscriptionState.daysRemaining} days left)`}
                  </p>
                  <p className="mt-0.5 text-xs opacity-90">
                    {data.subscriptionState.reason}
                  </p>
                </div>
              </div>
              <Link
                to="/shop/subscription"
                className="inline-flex min-h-[40px] items-center rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-900 border border-slate-200 hover:bg-slate-50 whitespace-nowrap"
              >
                View Subscription
              </Link>
            </div>
          )}

          {/* Phase 5 Operational Alerts */}
          {data.operationalAlerts && data.operationalAlerts.length > 0 && (
            <section className="space-y-2.5" aria-label="Operational Alerts">
              {data.operationalAlerts.map((alert, idx) => (
                <div
                  key={`${alert.code}-${idx}`}
                  role="alert"
                  className={`rounded-2xl border p-4 text-xs flex flex-wrap items-center justify-between gap-3 ${
                    alert.severity === 'danger'
                      ? 'border-red-200 bg-red-50 text-red-950'
                      : alert.severity === 'warning'
                      ? 'border-amber-200 bg-amber-50 text-amber-950'
                      : 'border-sky-200 bg-sky-50 text-sky-950'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-sm">{alert.title}</p>
                      <p className="mt-0.5 opacity-90">{alert.message}</p>
                    </div>
                  </div>
                  <Link
                    to={alert.actionPath}
                    className="inline-flex min-h-[36px] items-center rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap"
                  >
                    Resolve / View
                  </Link>
                </div>
              ))}
            </section>
          )}

          {/* Phase 8.8 Guided Shop Onboarding Checklist */}
          {onboardingQuery.data && (
            <OnboardingChecklistCard onboarding={onboardingQuery.data} />
          )}

          {/* Header Summary */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-slate-500 tabular-nums">
                  {data.shop.shopCode} · {data.shop.city}, {data.shop.state}
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {data.shop.shopName}
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Owner: {data.shop.ownerName} · Plan:{' '}
                  <span className="font-medium text-slate-800">
                    {data.subscription?.planId?.name ?? 'Basic'} (
                    {formatPaiseToInr(
                      data.subscription?.monthlyPriceSnapshotPaise ?? 9900
                    )}
                    /mo)
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusText status={data.subscriptionState.effectiveStatus} />
                {!data.subscriptionState.isReadOnly && (
                  <Link
                    to="/shop/customers?add=1"
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Customer</span>
                  </Link>
                )}
              </div>
            </div>
          </section>

          {/* Real Database-Backed Customer, Team, Route & Capacity Metrics */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/shop/customers"
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">
                Active Customers
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.stats.activeCustomers}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {data.stats.pausedCustomers} paused · {data.stats.inactiveCustomers}{' '}
                inactive · {data.stats.totalRegisteredCustomers} total
              </p>
            </Link>

            <Link
              to="/shop/customers?unassigned=1"
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">
                Unassigned Active Customers
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                {data.stats.unassignedActiveCustomers}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Active customers awaiting employee assignment
              </p>
            </Link>

            <Link
              to="/shop/employees"
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">
                Delivery Employees
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.stats.activeEmployees}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {data.stats.inactiveEmployees} inactive · {data.stats.totalEmployees}{' '}
                total staff
              </p>
            </Link>

            <Link
              to="/shop/routes"
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">
                Active Delivery Routes
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-teal-700 tabular-nums">
                {data.stats.activeDeliveryRoutes}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {data.subscriptionState.daysRemaining}d left · ends{' '}
                {formatIstDate(data.subscriptionState.activeEndDate)}
              </p>
            </Link>
          </section>

          {/* Subscription Capacity Bars */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-900">
                  Customer Subscription Capacity
                </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {data.usage.activeOrPausedCustomers} / {data.usage.customerLimit}
                </span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    data.usage.remainingCustomerSlots === 0
                      ? 'bg-red-600'
                      : 'bg-teal-700'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (data.usage.activeOrPausedCustomers /
                          Math.max(1, data.usage.customerLimit)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-600 tabular-nums">
                Active + Paused customers count toward limit ·{' '}
                <span className="font-semibold text-slate-800">
                  {data.usage.remainingCustomerSlots} slots available
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-900">
                  Delivery Employee Capacity
                </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {data.usage.activeEmployees} / {data.usage.employeeLimit}
                </span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    data.usage.remainingEmployeeSlots === 0
                      ? 'bg-amber-600'
                      : 'bg-sky-700'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (data.usage.activeEmployees /
                          Math.max(1, data.usage.employeeLimit)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-600 tabular-nums">
                Active delivery staff only ·{' '}
                <span className="font-semibold text-slate-800">
                  {data.usage.remainingEmployeeSlots} slots available
                </span>
              </p>
            </div>
          </section>

          {/* Financial Overview (Phase 6 Current Month) */}
          {data.phase6FinanceSummary && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Financial Overview ({data.phase6FinanceSummary.month})
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Customer receivables, advance credits, month collections, expenses &amp; current unbilled deliveries.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/shop/payments"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Wallet className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                    <span>Payments</span>
                  </Link>
                  <Link
                    to="/shop/billing"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                  >
                    <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Monthly Bills</span>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Customer Dues
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-red-700 tabular-nums">
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics
                        .totalCustomerOutstandingDuesPaise
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {
                      data.phase6FinanceSummary.metrics
                        .customersWithPendingDuesCount
                    }{' '}
                    customers ·{' '}
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics
                        .totalOverdueReceivablesPaise
                    )}{' '}
                    overdue
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Advance Credits
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics
                        .totalCustomerAdvanceCreditsPaise
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {
                      data.phase6FinanceSummary.metrics
                        .customersWithAdvanceBalanceCount
                    }{' '}
                    customers with credit
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Month Billed
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics.monthBilledAmountPaise
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {
                      data.phase6FinanceSummary.metrics
                        .monthPostedInvoicesCount
                    }{' '}
                    posted bills
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Month Collected
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums">
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics
                        .monthCollectedAmountPaise
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    Cash{' '}
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics.cashCollectedPaise
                    )}{' '}
                    · UPI{' '}
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics.upiCollectedPaise
                    )}
                    {(data.phase6FinanceSummary.metrics.chequeCollectedPaise ??
                      0) > 0 && (
                      <>
                        {' '}
                        · Cheque{' '}
                        {formatPaiseToInr(
                          data.phase6FinanceSummary.metrics
                            .chequeCollectedPaise ?? 0
                        )}
                      </>
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Month Expenses
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics.monthExpensesTotalPaise
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    Net Cash:{' '}
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics
                        .netRecordedCashMovementPaise ??
                        data.phase6FinanceSummary.metrics
                          .simplifiedOperatingSurplusPaise
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Unbilled Delivered
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-sky-700 tabular-nums">
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics
                        .currentMonthUnbilledDeliveredPaise
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {
                      data.phase6FinanceSummary.metrics
                        .currentMonthUnbilledDeliveredCount
                    }{' '}
                    items this month
                  </p>
                </div>
              </div>

              {data.phase6FinanceSummary.metrics
                .unmigratedOpeningBalancesCount > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {
                      data.phase6FinanceSummary.metrics
                        .unmigratedOpeningBalancesCount
                    }{' '}
                    customer(s) have unmigrated opening balances ready to review and import.
                  </span>
                  <Link
                    to="/shop/reports?tab=opening-balances"
                    className="font-semibold text-amber-950 underline"
                  >
                    Review Opening Balances
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* Today's Delivery Execution Progress (Phase 4) */}
          {data.phase4Summary && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Today&apos;s Delivery Progress
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Actual daily delivery sheet for{' '}
                    <span className="font-mono font-semibold">
                      {data.phase4Summary.todayDate}
                    </span>{' '}
                    (generate, track exceptions, or mark delivered).
                  </p>
                </div>
                <Link
                  to="/shop/deliveries"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                >
                  <Truck className="h-4 w-4" aria-hidden="true" />
                  <span>Open Delivery Sheet</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Today&apos;s Stops
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {data.phase4Summary.stops.total}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                    {data.phase4Summary.stops.pending} pending ·{' '}
                    {data.phase4Summary.stops.partiallyCompleted} partial
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Completed & Exceptions
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                    {data.phase4Summary.stops.delivered}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                    {data.phase4Summary.stops.notDelivered +
                      data.phase4Summary.stops.cancelled +
                      data.phase4Summary.stops.completedWithExceptions}{' '}
                    with skip/exception
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Actual Delivered Value
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-bold text-teal-700 tabular-nums">
                    {formatPaiseToInr(
                      data.phase4Summary.actualDeliveredAmountPaiseTotal
                    )}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                    Expected:{' '}
                    {formatPaiseToInr(
                      data.phase4Summary.estimatedAmountPaiseTotal
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Sheet Alerts
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-bold text-amber-700 tabular-nums">
                    {data.phase4Summary.stops.unassignedPending}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                    unassigned pending ·{' '}
                    {data.phase4Summary.items.unresolvedRates} missing rates
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Phase 5 Today's Operational Adjustments */}
          {data.phase5Summary && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Today&apos;s Operational Adjustments
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Vacations, quantity overrides, planned extras, staff leaves, and shop holidays
                    affecting {data.phase5Summary.todayDate}.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/shop/holidays"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <CalendarOff className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                    <span>Shop Holidays</span>
                  </Link>
                  <Link
                    to="/shop/operations/calendar"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                  >
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Operations Calendar</span>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    On Vacation Today
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-amber-800 tabular-nums">
                    {data.phase5Summary.customersOnVacationToday}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {data.phase5Summary.upcomingVacationsCount} upcoming
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Suppressed Lines
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {data.phase5Summary.todayCancelledOccurrencesCount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Vacations, skips &amp; holidays
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Qty Overrides &amp; Extras
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-teal-700 tabular-nums">
                    {data.phase5Summary.todayQuantityOverridesCount} /{' '}
                    {data.phase5Summary.todayPlannedExtrasCount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Overrides / planned extras
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Staff on Leave Today
                  </p>
                  <p
                    className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                      data.phase5Summary.unassignedCoverageStopsCount > 0
                        ? 'text-red-700'
                        : 'text-slate-900'
                    }`}
                  >
                    {data.phase5Summary.employeesOnLeaveToday}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {data.phase5Summary.unassignedCoverageStopsCount} uncovered customers
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5 col-span-2 sm:col-span-1">
                  <p className="text-[11px] font-medium text-slate-500">
                    Upcoming Holidays
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-sky-700 tabular-nums">
                    {data.phase5Summary.upcomingHolidaysCount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                    {data.phase5Summary.upcomingHolidays[0]?.holidayName ?? 'No upcoming closures'}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Dairy Products & Daily Milk Requirements (Phase 3 Planning Forecast) */}
          {data.phase3Summary && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Dairy Products & Daily Milk Requirements
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Expected requirement forecast for{' '}
                    <span className="font-mono font-semibold">
                      {data.phase3Summary.todayDate}
                    </span>{' '}
                    (planning forecast only, not collected revenue or marked
                    deliveries).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/shop/products"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 text-teal-700" />
                    <span>Products & Rates</span>
                  </Link>
                  <Link
                    to="/shop/subscriptions"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Repeat className="h-3.5 w-3.5 text-sky-700" />
                    <span>Subscriptions</span>
                  </Link>
                  <Link
                    to="/shop/requirements"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    <span>Daily Forecast</span>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Active Products
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {data.phase3Summary.activeProductsCount}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                    {data.phase3Summary.inactiveProductsCount} inactive catalog
                    items
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Customer Subscriptions
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-bold text-teal-700 tabular-nums">
                    {data.phase3Summary.activeCustomerSubscriptionsCount}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                    {data.phase3Summary.pausedCustomerSubscriptionsCount} paused ·{' '}
                    {data.phase3Summary.customersWithoutSubscriptionsCount} w/o
                    plan
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Today Morning Expected
                  </p>
                  <p className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatUnitTotalsSummary(
                      data.phase3Summary.todayExpectedMorningByUnit
                    )}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                    {data.phase3Summary.todayScheduledCustomersCount} scheduled
                    customers
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Today Evening Expected
                  </p>
                  <p className="mt-1.5 font-mono text-lg font-bold text-sky-700 tabular-nums">
                    {formatUnitTotalsSummary(
                      data.phase3Summary.todayExpectedEveningByUnit
                    )}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                    {data.phase3Summary.todayUnassignedDeliveriesCount} unassigned
                    expected lines
                  </p>
                </div>
              </div>

              {data.phase3Summary.todayProductWiseRequirements.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3.5 py-2 font-semibold">Product</th>
                        <th className="px-3.5 py-2 font-semibold">Morning</th>
                        <th className="px-3.5 py-2 font-semibold">Evening</th>
                        <th className="px-3.5 py-2 font-semibold text-right">
                          Expected Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.phase3Summary.todayProductWiseRequirements.map(
                        (row) => (
                          <tr key={row.productId}>
                            <td className="px-3.5 py-2 font-medium text-slate-900">
                              {row.productName}
                            </td>
                            <td className="px-3.5 py-2 font-mono tabular-nums text-slate-700">
                              {row.morningQuantityBase > 0
                                ? formatQuantityWithUnit(
                                    row.morningQuantityBase,
                                    row.baseUnit,
                                    row.displayUnit
                                  )
                                : '—'}
                            </td>
                            <td className="px-3.5 py-2 font-mono tabular-nums text-slate-700">
                              {row.eveningQuantityBase > 0
                                ? formatQuantityWithUnit(
                                    row.eveningQuantityBase,
                                    row.baseUnit,
                                    row.displayUnit
                                  )
                                : '—'}
                            </td>
                            <td className="px-3.5 py-2 font-mono font-semibold tabular-nums text-right text-slate-900">
                              {formatQuantityWithUnit(
                                row.totalQuantityBase,
                                row.baseUnit,
                                row.displayUnit
                              )}
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Operational Shortcuts & Upcoming Modules */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-4">
                Shop & Team Operations
              </h3>
              <div className="space-y-2.5">
                <Link
                  to="/shop/customers"
                  className="flex min-h-[52px] items-center justify-between rounded-xl border border-slate-200 px-4 py-3 hover:border-teal-700/50 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Users className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Manage Customers & CSV Import
                      </p>
                      <p className="text-xs text-slate-500">
                        Add, pause, deactivate, assign staff, or import registers
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </Link>

                <Link
                  to="/shop/employees"
                  className="flex min-h-[52px] items-center justify-between rounded-xl border border-slate-200 px-4 py-3 hover:border-teal-700/50 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <UserCheck
                      className="h-4 w-4 text-sky-700"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Delivery Team & Permissions
                      </p>
                      <p className="text-xs text-slate-500">
                        Create staff logins, reset passwords, configure access
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </Link>

                <Link
                  to="/shop/routes"
                  className="flex min-h-[52px] items-center justify-between rounded-xl border border-slate-200 px-4 py-3 hover:border-teal-700/50 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <MapPin className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Delivery Routes & Sequencing
                      </p>
                      <p className="text-xs text-slate-500">
                        Organize colonies and door-to-door stop order
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </Link>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <Link
                    to="/shop/setup"
                    className="flex min-h-[48px] items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <Sparkles className="h-4 w-4 text-teal-700" aria-hidden="true" />
                      Setup Wizard
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                  <Link
                    to="/shop/settings"
                    className="flex min-h-[48px] items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <Settings className="h-4 w-4 text-slate-600" aria-hidden="true" />
                      Shop Settings
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                  <Link
                    to="/shop/subscription"
                    className="flex min-h-[48px] items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <CreditCard className="h-4 w-4 text-slate-600" aria-hidden="true" />
                      Subscription
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                </div>
              </div>
            </section>

            <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-slate-900">
                  Billing, Payments, Expenses &amp; Reports
                </h3>
                <span className="text-xs font-medium text-teal-700">
                  Active
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Link
                  to="/shop/billing"
                  className="rounded-xl border border-slate-200 p-4 hover:border-teal-700/50 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <ReceiptText
                      className="h-4 w-4 text-teal-700"
                      aria-hidden="true"
                    />
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-slate-900">
                    Monthly Bills &amp; Invoices
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Calendar-month billing, bulk runs, printable bills &amp; period close.
                  </p>
                </Link>

                <Link
                  to="/shop/payments"
                  className="rounded-xl border border-slate-200 p-4 hover:border-teal-700/50 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <Wallet
                      className="h-4 w-4 text-sky-700"
                      aria-hidden="true"
                    />
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-slate-900">
                    Payments &amp; Ledger
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Cash &amp; UPI collections, invoice allocation &amp; advance credits.
                  </p>
                </Link>

                <Link
                  to="/shop/expenses"
                  className="rounded-xl border border-slate-200 p-4 hover:border-teal-700/50 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <Receipt
                      className="h-4 w-4 text-amber-700"
                      aria-hidden="true"
                    />
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-slate-900">
                    Shop Expenses
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Procurement, fuel, packaging &amp; daily shop cash outflows.
                  </p>
                </Link>

                <Link
                  to="/shop/reports"
                  className="rounded-xl border border-slate-200 p-4 hover:border-teal-700/50 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <BarChart3
                      className="h-4 w-4 text-teal-700"
                      aria-hidden="true"
                    />
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-slate-900">
                    Financial Reports
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Dues aging, cash movement, unbilled deliveries &amp; audit checks.
                  </p>
                </Link>
              </div>
            </section>
          </div>
        </div>
      )}
    </AppShell>
  );
}
