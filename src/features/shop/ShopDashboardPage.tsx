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
  Store,
  Truck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation('shop');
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
    <AppShell title={data?.shop.shopName ?? t('dashboard.pageTitleFallback')}>
      {isLoading && <LoadingState label={t('dashboard.loadingLabel')} />}

      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error instanceof Error
            ? error.message
            : t('dashboard.loadError')}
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
                      ? t('dashboard.alerts.shopSuspended')
                      : data.subscriptionState.isReadOnly
                      ? t('dashboard.alerts.expiredReadOnly')
                      : data.subscriptionState.effectiveStatus === 'GRACE_PERIOD'
                      ? t('dashboard.alerts.gracePeriodActive', {
                          days: data.subscriptionState.graceDaysRemaining,
                        })
                      : t('dashboard.alerts.renewalApproaching', {
                          days: data.subscriptionState.daysRemaining,
                        })}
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
                {t('dashboard.alerts.viewSubscription')}
              </Link>
            </div>
          )}

          {/* Phase 5 Operational Alerts */}
          {data.operationalAlerts && data.operationalAlerts.length > 0 && (
            <section
              className="space-y-2.5"
              aria-label={t('dashboard.alerts.operationalAlertsAria')}
            >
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
                    {t('dashboard.alerts.resolveOrView')}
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
                  {t('dashboard.header.ownerPlanSummary', {
                    owner: data.shop.ownerName,
                  })}{' '}
                  <span className="font-medium text-slate-800">
                    {data.subscription?.planId?.name ?? 'Basic'} (
                    {formatPaiseToInr(
                      data.subscription?.monthlyPriceSnapshotPaise ?? 9900
                    )}
                    {t('dashboard.header.perMonthSuffix')})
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
                    <span>{t('dashboard.header.addCustomer')}</span>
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
                {t('dashboard.stats.activeCustomers')}
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.stats.activeCustomers}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {t('dashboard.stats.activeCustomersSub', {
                  paused: data.stats.pausedCustomers,
                  inactive: data.stats.inactiveCustomers,
                  total: data.stats.totalRegisteredCustomers,
                })}
              </p>
            </Link>

            <Link
              to="/shop/customers?unassigned=1"
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">
                {t('dashboard.stats.unassignedActive')}
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                {data.stats.unassignedActiveCustomers}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {t('dashboard.stats.unassignedActiveSub')}
              </p>
            </Link>

            <Link
              to="/shop/employees"
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">
                {t('dashboard.stats.deliveryEmployees')}
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {data.stats.activeEmployees}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {t('dashboard.stats.deliveryEmployeesSub', {
                  inactive: data.stats.inactiveEmployees,
                  total: data.stats.totalEmployees,
                })}
              </p>
            </Link>

            <Link
              to="/shop/routes"
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">
                {t('dashboard.stats.activeRoutes')}
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-teal-700 tabular-nums">
                {data.stats.activeDeliveryRoutes}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {t('dashboard.stats.activeRoutesSub', {
                  days: data.subscriptionState.daysRemaining,
                  date: formatIstDate(data.subscriptionState.activeEndDate),
                })}
              </p>
            </Link>
          </section>

          {/* Subscription Capacity Bars */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-900">
                  {t('dashboard.capacity.customerCapacity')}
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
                {t('dashboard.capacity.customerCapacityHintPrefix')}
                <span className="font-semibold text-slate-800">
                  {t('dashboard.capacity.slotsAvailable', {
                    count: data.usage.remainingCustomerSlots,
                  })}
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-900">
                  {t('dashboard.capacity.employeeCapacity')}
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
                {t('dashboard.capacity.employeeCapacityHintPrefix')}
                <span className="font-semibold text-slate-800">
                  {t('dashboard.capacity.slotsAvailable', {
                    count: data.usage.remainingEmployeeSlots,
                  })}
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
                    {t('dashboard.finance.heading', {
                      month: data.phase6FinanceSummary.month,
                    })}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {t('dashboard.finance.subtitle')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/shop/payments"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Wallet className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                    <span>{t('dashboard.finance.paymentsBtn')}</span>
                  </Link>
                  <Link
                    to="/shop/billing"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                  >
                    <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('dashboard.finance.monthlyBillsBtn')}</span>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    {t('dashboard.finance.customerDues')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-red-700 tabular-nums">
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics
                        .totalCustomerOutstandingDuesPaise
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {t('dashboard.finance.customerDuesSub', {
                      count:
                        data.phase6FinanceSummary.metrics
                          .customersWithPendingDuesCount,
                      overdue: formatPaiseToInr(
                        data.phase6FinanceSummary.metrics
                          .totalOverdueReceivablesPaise
                      ),
                    })}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    {t('dashboard.finance.advanceCredits')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics
                        .totalCustomerAdvanceCreditsPaise
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {t('dashboard.finance.advanceCreditsSub', {
                      count:
                        data.phase6FinanceSummary.metrics
                          .customersWithAdvanceBalanceCount,
                    })}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    {t('dashboard.finance.monthBilled')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics.monthBilledAmountPaise
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {t('dashboard.finance.monthBilledSub', {
                      count:
                        data.phase6FinanceSummary.metrics
                          .monthPostedInvoicesCount,
                    })}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    {t('dashboard.finance.monthCollected')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums">
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics
                        .monthCollectedAmountPaise
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {t('dashboard.finance.cashLabel')}{' '}
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics.cashCollectedPaise
                    )}{' '}
                    · {t('dashboard.finance.upiLabel')}{' '}
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics.upiCollectedPaise
                    )}
                    {(data.phase6FinanceSummary.metrics.chequeCollectedPaise ??
                      0) > 0 && (
                      <>
                        {' '}
                        · {t('dashboard.finance.chequeLabel')}{' '}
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
                    {t('dashboard.finance.monthExpenses')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics.monthExpensesTotalPaise
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {t('dashboard.finance.netCashLabel', {
                      amount: formatPaiseToInr(
                        data.phase6FinanceSummary.metrics
                          .netRecordedCashMovementPaise ??
                          data.phase6FinanceSummary.metrics
                            .simplifiedOperatingSurplusPaise
                      ),
                    })}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    {t('dashboard.finance.unbilledDelivered')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-sky-700 tabular-nums">
                    {formatPaiseToInr(
                      data.phase6FinanceSummary.metrics
                        .currentMonthUnbilledDeliveredPaise
                    )}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {t('dashboard.finance.unbilledDeliveredSub', {
                      count:
                        data.phase6FinanceSummary.metrics
                          .currentMonthUnbilledDeliveredCount,
                    })}
                  </p>
                </div>
              </div>

              {data.phase6FinanceSummary.metrics
                .unmigratedOpeningBalancesCount > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {t('dashboard.finance.unmigratedOpeningBanner', {
                      count:
                        data.phase6FinanceSummary.metrics
                          .unmigratedOpeningBalancesCount,
                    })}
                  </span>
                  <Link
                    to="/shop/reports?tab=opening-balances"
                    className="font-semibold text-amber-950 underline"
                  >
                    {t('dashboard.finance.reviewOpeningBalances')}
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* Today's Delivery & Pickup Execution Progress (Phase 4 & 8.13.5) */}
          {data.phase4Summary && (() => {
            const p4 = data.phase4Summary;
            const showPickupSection = Boolean(
              p4.pickupEnabled || p4.hasPickupActivity
            );
            const pickupStats = p4.pickup;
            const productTotals = p4.productTotals ?? [];
            const homeSupplyPaise = p4.actualDeliveredAmountPaiseTotal ?? 0;
            const pickupSupplyPaise =
              p4.storePickupActualCollectedAmountPaiseTotal ?? 0;
            const combinedSupplyPaise =
              p4.combinedSupplyValuePaiseTotal ??
              homeSupplyPaise + pickupSupplyPaise;

            return (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {t('dashboard.deliveries.heading')}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {t('dashboard.deliveries.subtitlePrefix')}
                      <span className="font-mono font-semibold">
                        {p4.todayDate}
                      </span>
                      {t('dashboard.deliveries.subtitleSuffix')}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {showPickupSection && (
                      <Link
                        to="/shop/pickups"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Store className="h-4 w-4 text-teal-700" aria-hidden="true" />
                        <span>{t('dashboard.deliveries.openPickupsBtn')}</span>
                      </Link>
                    )}
                    <Link
                      to="/shop/deliveries"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                    >
                      <Truck className="h-4 w-4" aria-hidden="true" />
                      <span>{t('dashboard.deliveries.openSheetBtn')}</span>
                    </Link>
                  </div>
                </div>

                {/* Home Delivery KPIs */}
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      {t('dashboard.deliveries.todayStops')}
                    </p>
                    <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {p4.stops.total}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                      {t('dashboard.deliveries.todayStopsSub', {
                        pending: p4.stops.pending,
                        partial: p4.stops.partiallyCompleted,
                      })}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      {t('dashboard.deliveries.completedAndExceptions')}
                    </p>
                    <p className="mt-1.5 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                      {p4.stops.delivered}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                      {t('dashboard.deliveries.completedAndExceptionsSub', {
                        count:
                          p4.stops.notDelivered +
                          p4.stops.cancelled +
                          p4.stops.completedWithExceptions,
                      })}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      {t('dashboard.deliveries.actualDeliveredValue')}
                    </p>
                    <p className="mt-1.5 font-mono text-xl font-bold text-teal-700 tabular-nums">
                      {formatPaiseToInr(homeSupplyPaise)}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                      {t('dashboard.deliveries.expectedPrefix', {
                        amount: formatPaiseToInr(p4.estimatedAmountPaiseTotal),
                      })}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      {t('dashboard.deliveries.sheetAlerts')}
                    </p>
                    <p className="mt-1.5 font-mono text-xl font-bold text-amber-700 tabular-nums">
                      {p4.stops.unassignedPending}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                      {t('dashboard.deliveries.sheetAlertsSub', {
                        unassigned: p4.stops.unassignedPending,
                        unresolved: p4.items.unresolvedRates,
                      })}
                    </p>
                  </div>
                </div>

                {/* Store Pickup Progress (Hidden unless pickup enabled or active items exist) */}
                {showPickupSection && pickupStats && (
                  <div className="space-y-3 border-t border-slate-100 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-slate-900">
                        {t('dashboard.deliveries.pickupQueueHeading')}
                      </h4>
                      <span className="font-mono text-xs text-slate-600 tabular-nums">
                        {t('dashboard.deliveries.pickupScheduledSub', {
                          stops: pickupStats.stops.total,
                        })}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-xl border border-teal-100 bg-teal-50/40 p-4">
                        <p className="text-xs font-medium text-slate-600">
                          {t('dashboard.deliveries.pickupScheduledCard')}
                        </p>
                        <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                          {pickupStats.items.total}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                          {t('dashboard.deliveries.pickupScheduledSub', {
                            stops: pickupStats.stops.total,
                          })}
                        </p>
                      </div>

                      <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
                        <p className="text-xs font-medium text-slate-600">
                          {t('dashboard.deliveries.pickupCollectedCard')}
                        </p>
                        <p className="mt-1.5 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                          {pickupStats.items.collected +
                            pickupStats.items.partiallyCollected}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                          {t('dashboard.deliveries.pickupCollectedSub', {
                            partial: pickupStats.items.partiallyCollected,
                            pending: pickupStats.items.pending,
                          })}
                        </p>
                      </div>

                      <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-4">
                        <p className="text-xs font-medium text-slate-600">
                          {t('dashboard.deliveries.pickupNotCollectedCard')}
                        </p>
                        <p className="mt-1.5 font-mono text-xl font-bold text-amber-800 tabular-nums">
                          {pickupStats.items.notCollected}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                          {t('dashboard.deliveries.pickupNotCollectedSub', {
                            cancelled: pickupStats.items.cancelled,
                          })}
                        </p>
                      </div>

                      <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-4">
                        <p className="text-xs font-medium text-slate-600">
                          {t('dashboard.deliveries.pickupValueCard')}
                        </p>
                        <p className="mt-1.5 font-mono text-xl font-bold text-sky-800 tabular-nums">
                          {formatPaiseToInr(pickupSupplyPaise)}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                          {t('dashboard.deliveries.pickupValueSub', {
                            amount: formatPaiseToInr(
                              p4.storePickupEstimatedAmountPaiseTotal ?? 0
                            ),
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          {t('dashboard.deliveries.combinedSupplyValueTitle')}
                        </p>
                        <p className="text-[11px] text-slate-600 tabular-nums">
                          {t('dashboard.deliveries.combinedSupplyValueSub', {
                            home: formatPaiseToInr(homeSupplyPaise),
                            pickup: formatPaiseToInr(pickupSupplyPaise),
                          })}
                        </p>
                      </div>
                      <p className="font-mono text-xl font-bold text-teal-800 tabular-nums">
                        {formatPaiseToInr(combinedSupplyPaise)}
                      </p>
                    </div>
                  </div>
                )}

                {/* Product-Wise Today's Supply Quantities & Exceptions (No Extra Double-Counting) */}
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">
                        {t('dashboard.deliveries.quantitiesSummaryHeading')}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {t('dashboard.deliveries.quantitiesSummarySub')}
                      </p>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {t('dashboard.deliveries.supplyValueVsPaymentsNote')}
                    </p>
                  </div>

                  {productTotals.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {t('dashboard.deliveries.noProductTotalsToday')}
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-3 py-2 font-semibold">
                              {t('dashboard.deliveries.colProduct')}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t('dashboard.deliveries.colScheduled')}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t('dashboard.deliveries.colActual')}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t('dashboard.deliveries.colExtraIncluded')}
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              {t('dashboard.deliveries.colExceptionsCancelled')}
                            </th>
                            <th className="px-3 py-2 font-semibold text-right">
                              {t('dashboard.deliveries.colSupplyValue')}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {productTotals.map((row) => {
                            const schedDisplay = showPickupSection
                              ? row.combinedScheduledQuantityBase
                              : row.scheduledQuantityBase;
                            const actualDisplay = showPickupSection
                              ? row.combinedActualQuantityBase
                              : row.deliveredQuantityBase;
                            const notHandledTotal =
                              row.notDeliveredQuantityBase +
                              row.notCollectedQuantityBase;

                            return (
                              <tr key={row.productId}>
                                <td className="px-3 py-2 font-medium text-slate-900">
                                  {row.productName}
                                </td>
                                <td className="px-3 py-2 font-mono tabular-nums text-slate-800">
                                  <div>
                                    {formatQuantityWithUnit(
                                      schedDisplay,
                                      row.baseUnit,
                                      row.displayUnit
                                    )}
                                  </div>
                                  {showPickupSection && (
                                    <div className="text-[11px] text-slate-500">
                                      {t('dashboard.deliveries.homeShort')}{' '}
                                      {formatQuantityWithUnit(
                                        row.scheduledQuantityBase,
                                        row.baseUnit,
                                        row.displayUnit
                                      )}{' '}
                                      · {t('dashboard.deliveries.pickupShort')}{' '}
                                      {formatQuantityWithUnit(
                                        row.pickupScheduledQuantityBase,
                                        row.baseUnit,
                                        row.displayUnit
                                      )}
                                    </div>
                                  )}
                                </td>
                                <td className="px-3 py-2 font-mono font-semibold tabular-nums text-emerald-800">
                                  <div>
                                    {formatQuantityWithUnit(
                                      actualDisplay,
                                      row.baseUnit,
                                      row.displayUnit
                                    )}
                                  </div>
                                  {showPickupSection && (
                                    <div className="text-[11px] font-normal text-slate-500">
                                      {t('dashboard.deliveries.homeShort')}{' '}
                                      {formatQuantityWithUnit(
                                        row.deliveredQuantityBase,
                                        row.baseUnit,
                                        row.displayUnit
                                      )}{' '}
                                      · {t('dashboard.deliveries.pickupShort')}{' '}
                                      {formatQuantityWithUnit(
                                        row.pickupCollectedQuantityBase,
                                        row.baseUnit,
                                        row.displayUnit
                                      )}
                                    </div>
                                  )}
                                </td>
                                <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                                  {row.extraQuantityBase > 0 ? (
                                    <div>
                                      <span>
                                        {formatQuantityWithUnit(
                                          row.extraQuantityBase,
                                          row.baseUnit,
                                          row.displayUnit
                                        )}
                                      </span>
                                      <div className="text-[10px] font-sans text-slate-500">
                                        {t('dashboard.deliveries.extraIncludedTag')}
                                      </div>
                                    </div>
                                  ) : (
                                    '—'
                                  )}
                                </td>
                                <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                                  {notHandledTotal > 0 ||
                                  row.cancelledQuantityBase > 0 ? (
                                    <div className="space-y-0.5 text-[11px]">
                                      {row.notDeliveredQuantityBase > 0 && (
                                        <div>
                                          {t('dashboard.deliveries.notDeliveredTag')}:{' '}
                                          {formatQuantityWithUnit(
                                            row.notDeliveredQuantityBase,
                                            row.baseUnit,
                                            row.displayUnit
                                          )}
                                        </div>
                                      )}
                                      {row.notCollectedQuantityBase > 0 && (
                                        <div>
                                          {t('dashboard.deliveries.notCollectedTag')}:{' '}
                                          {formatQuantityWithUnit(
                                            row.notCollectedQuantityBase,
                                            row.baseUnit,
                                            row.displayUnit
                                          )}
                                        </div>
                                      )}
                                      {row.cancelledQuantityBase > 0 && (
                                        <div className="text-slate-500">
                                          {t('dashboard.deliveries.cancelledTag')}:{' '}
                                          {formatQuantityWithUnit(
                                            row.cancelledQuantityBase,
                                            row.baseUnit,
                                            row.displayUnit
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    '—'
                                  )}
                                </td>
                                <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-slate-900">
                                  {formatPaiseToInr(row.combinedSupplyValuePaise)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>
            );
          })()}

          {/* Phase 5 Today's Operational Adjustments */}
          {data.phase5Summary && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {t('dashboard.adjustments.heading')}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {t('dashboard.adjustments.subtitle', {
                      date: data.phase5Summary.todayDate,
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/shop/holidays"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <CalendarOff className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                    <span>{t('dashboard.adjustments.shopHolidaysBtn')}</span>
                  </Link>
                  <Link
                    to="/shop/operations/calendar"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                  >
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('dashboard.adjustments.operationsCalendarBtn')}</span>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    {t('dashboard.adjustments.onVacationToday')}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-amber-800 tabular-nums">
                    {data.phase5Summary.customersOnVacationToday}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                    {t('dashboard.adjustments.upcomingCount', {
                      count: data.phase5Summary.upcomingVacationsCount,
                    })}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    {t('dashboard.adjustments.suppressedLines')}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {data.phase5Summary.todayCancelledOccurrencesCount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {t('dashboard.adjustments.suppressedLinesSub')}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    {t('dashboard.adjustments.qtyOverridesExtras')}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-teal-700 tabular-nums">
                    {data.phase5Summary.todayQuantityOverridesCount} /{' '}
                    {data.phase5Summary.todayPlannedExtrasCount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {t('dashboard.adjustments.qtyOverridesExtrasSub')}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    {t('dashboard.adjustments.staffOnLeaveToday')}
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
                    {t('dashboard.adjustments.uncoveredCustomers', {
                      count: data.phase5Summary.unassignedCoverageStopsCount,
                    })}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3.5 col-span-2 sm:col-span-1">
                  <p className="text-[11px] font-medium text-slate-500">
                    {t('dashboard.adjustments.upcomingHolidays')}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-sky-700 tabular-nums">
                    {data.phase5Summary.upcomingHolidaysCount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                    {data.phase5Summary.upcomingHolidays[0]?.holidayName ??
                      t('dashboard.adjustments.noUpcomingClosures')}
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
                    {t('dashboard.requirements.heading')}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {t('dashboard.requirements.subtitlePrefix')}
                    <span className="font-mono font-semibold">
                      {data.phase3Summary.todayDate}
                    </span>
                    {t('dashboard.requirements.subtitleSuffix')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/shop/products"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 text-teal-700" />
                    <span>{t('dashboard.requirements.productsRatesBtn')}</span>
                  </Link>
                  <Link
                    to="/shop/subscriptions"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Repeat className="h-3.5 w-3.5 text-sky-700" />
                    <span>{t('dashboard.requirements.subscriptionsBtn')}</span>
                  </Link>
                  <Link
                    to="/shop/requirements"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    <span>{t('dashboard.requirements.dailyForecastBtn')}</span>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    {t('dashboard.requirements.activeProducts')}
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                    {data.phase3Summary.activeProductsCount}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                    {t('dashboard.requirements.inactiveCatalogItems', {
                      count: data.phase3Summary.inactiveProductsCount,
                    })}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    {t('dashboard.requirements.customerSubscriptions')}
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-bold text-teal-700 tabular-nums">
                    {data.phase3Summary.activeCustomerSubscriptionsCount}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                    {t('dashboard.requirements.subscriptionsSub', {
                      paused: data.phase3Summary.pausedCustomerSubscriptionsCount,
                      without: data.phase3Summary.customersWithoutSubscriptionsCount,
                    })}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    {t('dashboard.requirements.todayMorningExpected')}
                  </p>
                  <p className="mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatUnitTotalsSummary(
                      data.phase3Summary.todayExpectedMorningByUnit
                    )}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                    {t('dashboard.requirements.scheduledCustomers', {
                      count: data.phase3Summary.todayScheduledCustomersCount,
                    })}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    {t('dashboard.requirements.todayEveningExpected')}
                  </p>
                  <p className="mt-1.5 font-mono text-lg font-bold text-sky-700 tabular-nums">
                    {formatUnitTotalsSummary(
                      data.phase3Summary.todayExpectedEveningByUnit
                    )}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
                    {t('dashboard.requirements.unassignedExpectedLines', {
                      count: data.phase3Summary.todayUnassignedDeliveriesCount,
                    })}
                  </p>
                </div>
              </div>

              {data.phase3Summary.todayProductWiseRequirements.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3.5 py-2 font-semibold">
                          {t('dashboard.requirements.colProduct')}
                        </th>
                        <th className="px-3.5 py-2 font-semibold">
                          {t('dashboard.requirements.colMorning')}
                        </th>
                        <th className="px-3.5 py-2 font-semibold">
                          {t('dashboard.requirements.colEvening')}
                        </th>
                        <th className="px-3.5 py-2 font-semibold text-right">
                          {t('dashboard.requirements.colExpectedTotal')}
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
                {t('dashboard.shortcuts.operationsTitle')}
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
                        {t('dashboard.shortcuts.customersTitle')}
                      </p>
                      <p className="text-xs text-slate-500">
                        {t('dashboard.shortcuts.customersSub')}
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
                        {t('dashboard.shortcuts.employeesTitle')}
                      </p>
                      <p className="text-xs text-slate-500">
                        {t('dashboard.shortcuts.employeesSub')}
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
                        {t('dashboard.shortcuts.routesTitle')}
                      </p>
                      <p className="text-xs text-slate-500">
                        {t('dashboard.shortcuts.routesSub')}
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
                      {t('dashboard.shortcuts.setupWizard')}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                  <Link
                    to="/shop/settings"
                    className="flex min-h-[48px] items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <Settings className="h-4 w-4 text-slate-600" aria-hidden="true" />
                      {t('dashboard.shortcuts.shopSettings')}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                  <Link
                    to="/shop/subscription"
                    className="flex min-h-[48px] items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <CreditCard className="h-4 w-4 text-slate-600" aria-hidden="true" />
                      {t('dashboard.shortcuts.subscription')}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                </div>
              </div>
            </section>

            <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-slate-900">
                  {t('dashboard.shortcuts.financeTitle')}
                </h3>
                <span className="text-xs font-medium text-teal-700">
                  {t('dashboard.shortcuts.activeBadge')}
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
                    {t('dashboard.shortcuts.monthlyBillsTitle')}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {t('dashboard.shortcuts.monthlyBillsSub')}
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
                    {t('dashboard.shortcuts.paymentsLedgerTitle')}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {t('dashboard.shortcuts.paymentsLedgerSub')}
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
                    {t('dashboard.shortcuts.shopExpensesTitle')}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {t('dashboard.shortcuts.shopExpensesSub')}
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
                    {t('dashboard.shortcuts.financialReportsTitle')}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {t('dashboard.shortcuts.financialReportsSub')}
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
