import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Plus,
  Receipt,
  ReceiptText,
  ShoppingBag,
  ShoppingCart,
  Store,
  Truck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { resolveShopOperationalModules } from '../../layouts/navConfig';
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
  const { moduleEntitlements: authModuleEntitlements } = useAuth();
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['shop-dashboard'],
    queryFn: () => shopApi.getDashboard(),
  });

  const onboardingQuery = useQuery({
    queryKey: ['shop-onboarding'],
    queryFn: () => shopApi.getOnboarding(),
    enabled: Boolean(data),
  });

  const resolvedEntitlements =
    data?.moduleEntitlements ?? authModuleEntitlements;
  const availableModules = resolveShopOperationalModules({
    moduleEntitlements: resolvedEntitlements,
    subscriptionState: data?.subscriptionState,
  });

  const canDelivery = resolvedEntitlements
    ? resolvedEntitlements.canUseHomeDelivery
    : true;
  const canPickup = resolvedEntitlements
    ? resolvedEntitlements.canUseStorePickup
    : false;
  const canPos = resolvedEntitlements ? resolvedEntitlements.canUsePos : false;
  const canSubscriptions = canDelivery || canPickup;
  const isReadOnly = Boolean(data?.subscriptionState.isReadOnly);

  const dailyOpsTarget = (() => {
    if (availableModules.length === 1) {
      const only = availableModules[0];
      if (only === 'DELIVERY') {
        return {
          to: '/shop/deliveries',
          label: t('dashboard.simplified.openDeliveryAction'),
          Icon: Truck,
        };
      }
      if (only === 'PICKUP') {
        return {
          to: '/shop/pickups',
          label: t('dashboard.simplified.openPickupAction'),
          Icon: Store,
        };
      }
      return {
        to: '/shop/pos',
        label: t('dashboard.simplified.openPosAction'),
        Icon: ShoppingCart,
      };
    }
    if (availableModules.length > 1) {
      return {
        to: '/shop/operations',
        label: t('dashboard.simplified.openOperationsAction'),
        Icon: ClipboardList,
      };
    }
    return null;
  })();

  const p4 = data?.phase4Summary;
  const p5 = data?.phase5Summary;
  const p6 = data?.phase6FinanceSummary;
  const productTotals = p4?.productTotals ?? [];
  const pickupStats = p4?.pickup;
  const showPickupProgress = Boolean(
    canPickup && p4 && (p4.pickupEnabled || p4.hasPickupActivity)
  );

  const todayProgressCard = (() => {
    if (canDelivery && p4) {
      const deliveryHandled = p4.stops.delivered + p4.stops.completedWithExceptions;
      const pickupHandled = pickupStats
        ? pickupStats.items.collected + pickupStats.items.partiallyCollected
        : 0;
      const to =
        availableModules.length > 1 ? '/shop/operations' : '/shop/deliveries';

      return {
        to,
        value: `${deliveryHandled} / ${p4.stops.total}`,
        sub:
          showPickupProgress && pickupStats
            ? t('dashboard.simplified.todayDeliveryAndPickupSub', {
                delivered: deliveryHandled,
                total: p4.stops.total,
                pickupCollected: pickupHandled,
                pickupTotal: pickupStats.items.total,
              })
            : t('dashboard.deliveries.todayStopsSub', {
                pending: p4.stops.pending,
                partial: p4.stops.partiallyCompleted,
              }),
      };
    }

    if (canPickup && pickupStats) {
      const collected =
        pickupStats.items.collected + pickupStats.items.partiallyCollected;
      return {
        to: '/shop/pickups',
        value: `${collected} / ${pickupStats.items.total}`,
        sub: t('dashboard.simplified.todayPickupOnlySub', {
          collected,
          pending: pickupStats.items.pending,
        }),
      };
    }

    if (canPos && data?.posSummary) {
      return {
        to: '/shop/pos',
        value: data.posSummary.posEnabled
          ? t('dashboard.simplified.posActiveCard')
          : t('dashboard.simplified.posPausedCard'),
        sub: t('dashboard.simplified.posStaffSub', {
          staff: data.posSummary.posStaffCount,
        }),
      };
    }

    return {
      to: '/shop/subscription',
      value: `${data?.stats.activeEmployees ?? 0}`,
      sub: t('dashboard.stats.deliveryEmployees'),
    };
  })();

  const pendingWorkItems: Array<{
    key: string;
    to: string;
    title: string;
    subtitle: string;
    tone: 'amber' | 'teal' | 'red';
  }> = [];

  if (data) {
    if (canDelivery && p4 && p4.stops.pending > 0) {
      pendingWorkItems.push({
        key: 'pending-stops',
        to: '/shop/deliveries',
        title: t('dashboard.simplified.pendingStopsTitle', {
          count: p4.stops.pending,
        }),
        subtitle: t('dashboard.simplified.pendingStopsSub'),
        tone: 'teal',
      });
    }

    if (canPickup && pickupStats && pickupStats.items.pending > 0) {
      pendingWorkItems.push({
        key: 'pending-pickups',
        to: '/shop/pickups',
        title: t('dashboard.simplified.pendingPickupsTitle', {
          count: pickupStats.items.pending,
        }),
        subtitle: t('dashboard.simplified.pendingPickupsSub'),
        tone: 'teal',
      });
    }

    if ((data.pendingCustomerRequestsCount ?? 0) > 0) {
      pendingWorkItems.push({
        key: 'pending-customer-requests',
        to: '/shop/customers?tab=requests',
        title: t('customerRequests.dashboardTitle', {
          count: data.pendingCustomerRequestsCount ?? 0,
        }),
        subtitle: t('customerRequests.dashboardSubtitle'),
        tone: 'amber',
      });
    }

    if (canDelivery && data.stats.unassignedActiveCustomers > 0) {
      pendingWorkItems.push({
        key: 'unassigned-customers',
        to: '/shop/customers?unassigned=1',
        title: t('dashboard.simplified.pendingUnassignedTitle', {
          count: data.stats.unassignedActiveCustomers,
        }),
        subtitle: t('dashboard.simplified.pendingUnassignedSub'),
        tone: 'amber',
      });
    }

    if (canSubscriptions && p4 && p4.items.unresolvedRates > 0) {
      pendingWorkItems.push({
        key: 'missing-rates',
        to: '/shop/products',
        title: t('dashboard.simplified.pendingMissingRatesTitle', {
          count: p4.items.unresolvedRates,
        }),
        subtitle: t('dashboard.simplified.pendingMissingRatesSub'),
        tone: 'red',
      });
    }

    if (canDelivery && p5 && p5.unassignedCoverageStopsCount > 0) {
      pendingWorkItems.push({
        key: 'uncovered-leaves',
        to: '/shop/operations/calendar',
        title: t('dashboard.simplified.pendingLeaveCoverageTitle', {
          count: p5.unassignedCoverageStopsCount,
        }),
        subtitle: t('dashboard.simplified.pendingLeaveCoverageSub'),
        tone: 'red',
      });
    }

    if (p6 && p6.metrics.currentMonthUnbilledDeliveredCount > 0) {
      pendingWorkItems.push({
        key: 'unbilled-delivered',
        to: '/shop/billing',
        title: t('dashboard.simplified.pendingUnbilledTitle', {
          count: p6.metrics.currentMonthUnbilledDeliveredCount,
        }),
        subtitle: t('dashboard.simplified.pendingUnbilledSub', {
          amount: formatPaiseToInr(p6.metrics.currentMonthUnbilledDeliveredPaise),
        }),
        tone: 'teal',
      });
    }

    if (p6 && p6.metrics.unmigratedOpeningBalancesCount > 0) {
      pendingWorkItems.push({
        key: 'opening-balances',
        to: '/shop/reports?tab=opening-balances',
        title: t('dashboard.simplified.pendingOpeningBalancesTitle', {
          count: p6.metrics.unmigratedOpeningBalancesCount,
        }),
        subtitle: t('dashboard.simplified.pendingOpeningBalancesSub'),
        tone: 'amber',
      });
    }
  }

  return (
    <AppShell title={data?.shop.shopName ?? t('dashboard.pageTitleFallback')}>
      {isLoading && <LoadingState label={t('dashboard.loadingLabel')} />}

      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error instanceof Error ? error.message : t('dashboard.loadError')}
        </div>
      )}

      {data && (
        <div className="space-y-5">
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
                className="inline-flex min-h-[44px] items-center rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-900 border border-slate-200 hover:bg-slate-50 whitespace-nowrap"
              >
                {t('dashboard.alerts.viewSubscription')}
              </Link>
            </div>
          )}

          {/* Operational Alerts */}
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
                    <AlertTriangle
                      className="h-4 w-4 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-sm">{alert.title}</p>
                      <p className="mt-0.5 opacity-90">{alert.message}</p>
                    </div>
                  </div>
                  <Link
                    to={alert.actionPath}
                    className="inline-flex min-h-[40px] items-center rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap"
                  >
                    {t('dashboard.alerts.resolveOrView')}
                  </Link>
                </div>
              ))}
            </section>
          )}

          {/* Guided Shop Onboarding Checklist */}
          {onboardingQuery.data && (
            <OnboardingChecklistCard onboarding={onboardingQuery.data} />
          )}

          {/* Shop Header + Primary Quick Actions */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-slate-500 tabular-nums">
                  {data.shop.shopCode} · {data.shop.city}, {data.shop.state}
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {data.shop.shopName}
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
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
              <StatusText status={data.subscriptionState.effectiveStatus} />
            </div>

            <div
              className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap"
              aria-label={t('dashboard.simplified.quickActionsLabel')}
            >
              {!isReadOnly && (
                <Link
                  to="/shop/customers?add=1"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('dashboard.simplified.addCustomerAction')}</span>
                </Link>
              )}

              {dailyOpsTarget && (
                <Link
                  to={dailyOpsTarget.to}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-teal-700 bg-teal-50/70 px-4 py-2.5 text-xs font-semibold text-teal-800 hover:bg-teal-100/70 whitespace-nowrap"
                >
                  <dailyOpsTarget.Icon
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{dailyOpsTarget.label}</span>
                </Link>
              )}

              {!isReadOnly && (
                <Link
                  to="/shop/payments?add=1"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Wallet
                    className="h-4 w-4 shrink-0 text-teal-700"
                    aria-hidden="true"
                  />
                  <span>{t('dashboard.simplified.receivePaymentAction')}</span>
                </Link>
              )}

              <Link
                to="/shop/billing"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                <ReceiptText
                  className="h-4 w-4 shrink-0 text-slate-700"
                  aria-hidden="true"
                />
                <span>{t('dashboard.simplified.monthlyBillingAction')}</span>
              </Link>
            </div>
          </section>

          {/* 4 Essential Metrics */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/shop/customers"
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">
                {t('dashboard.simplified.totalCustomersCard')}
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
              to={todayProgressCard.to}
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">
                {t('dashboard.simplified.todayProgressCard')}
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-teal-700 tabular-nums">
                {todayProgressCard.value}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {todayProgressCard.sub}
              </p>
            </Link>

            <Link
              to="/shop/payments"
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">
                {t('dashboard.simplified.todayCollectionCard')}
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {formatPaiseToInr(p6?.metrics.todayCollectedAmountPaise ?? 0)}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {t('dashboard.simplified.todayCollectionSub', {
                  count: p6?.metrics.todayPaymentsCount ?? 0,
                  monthTotal: formatPaiseToInr(
                    p6?.metrics.monthCollectedAmountPaise ?? 0
                  ),
                })}
              </p>
            </Link>

            <Link
              to="/shop/reports?tab=outstanding-dues"
              className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
            >
              <p className="text-xs font-medium text-slate-500">
                {t('dashboard.simplified.outstandingPaymentsCard')}
              </p>
              <p
                className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                  (p6?.metrics.totalCustomerOutstandingDuesPaise ?? 0) > 0
                    ? 'text-red-700'
                    : 'text-slate-900'
                }`}
              >
                {formatPaiseToInr(
                  p6?.metrics.totalCustomerOutstandingDuesPaise ?? 0
                )}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {t('dashboard.finance.customerDuesSub', {
                  count: p6?.metrics.customersWithPendingDuesCount ?? 0,
                  overdue: formatPaiseToInr(
                    p6?.metrics.totalOverdueReceivablesPaise ?? 0
                  ),
                })}
              </p>
            </Link>
          </section>

          {/* Pending Daily Work */}
          <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {t('dashboard.simplified.pendingWorkHeading')}
                </h3>
                <p className="text-xs text-slate-600">
                  {t('dashboard.simplified.pendingWorkSubtitle')}
                </p>
              </div>
              <Link
                to="/shop/more"
                className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap"
              >
                {t('dashboard.simplified.allToolsLink')}
              </Link>
            </div>

            {pendingWorkItems.length === 0 ? (
              <div className="px-5 py-5 flex items-center gap-3 text-sm text-slate-700">
                <CheckCircle2
                  className="h-5 w-5 text-emerald-700 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-slate-900">
                    {t('dashboard.simplified.allCaughtUpTitle')}
                  </p>
                  <p className="text-xs text-slate-500">
                    {t('dashboard.simplified.allCaughtUpSub')}
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingWorkItems.map((item) => (
                  <Link
                    key={item.key}
                    to={item.to}
                    className="flex min-h-[60px] items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold ${
                          item.tone === 'red'
                            ? 'text-red-800'
                            : item.tone === 'amber'
                            ? 'text-amber-900'
                            : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-slate-400 shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Progressive Disclosure: Secondary Operations, Quantities & Plan Capacity */}
          <div>
            <button
              type="button"
              aria-expanded={showMoreDetails}
              onClick={() => setShowMoreDetails((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              {showMoreDetails ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {showMoreDetails
                  ? t('dashboard.simplified.moreDetailsHide')
                  : t('dashboard.simplified.moreDetailsShow')}
              </span>
            </button>
          </div>

          {showMoreDetails && (
            <div className="space-y-5">
              {/* Quick Navigation to Secondary Setup & Records */}
              <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Link
                  to="/shop/employees"
                  className="flex min-h-[52px] items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-700/40"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <UserCheck
                      className="h-4 w-4 text-teal-700 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t('dashboard.simplified.staffLink')}</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">
                    {data.stats.activeEmployees}
                  </span>
                </Link>

                <Link
                  to="/shop/products"
                  className="flex min-h-[52px] items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-700/40"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <ShoppingBag
                      className="h-4 w-4 text-teal-700 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t('dashboard.simplified.productsLink')}</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">
                    {data.phase3Summary?.activeProductsCount ?? 0}
                  </span>
                </Link>

                <Link
                  to="/shop/expenses"
                  className="flex min-h-[52px] items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-700/40"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <Receipt
                      className="h-4 w-4 text-amber-700 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t('dashboard.simplified.expensesLink')}</span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-slate-400 shrink-0"
                    aria-hidden="true"
                  />
                </Link>

                <Link
                  to="/shop/more"
                  className="flex min-h-[52px] items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-700/40"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                    <Users
                      className="h-4 w-4 text-slate-600 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t('dashboard.simplified.allToolsLink')}</span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-slate-400 shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              </section>

              {/* Monthly Finance Breakdown */}
              {p6 && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {t('dashboard.finance.heading', { month: p6.month })}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {t('dashboard.finance.subtitle')}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="text-[11px] font-medium text-slate-500">
                        {t('dashboard.finance.advanceCredits')}
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                        {formatPaiseToInr(
                          p6.metrics.totalCustomerAdvanceCreditsPaise
                        )}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                        {t('dashboard.finance.advanceCreditsSub', {
                          count: p6.metrics.customersWithAdvanceBalanceCount,
                        })}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="text-[11px] font-medium text-slate-500">
                        {t('dashboard.finance.monthBilled')}
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {formatPaiseToInr(p6.metrics.monthBilledAmountPaise)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                        {t('dashboard.finance.monthBilledSub', {
                          count: p6.metrics.monthPostedInvoicesCount,
                        })}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="text-[11px] font-medium text-slate-500">
                        {t('dashboard.finance.monthCollected')}
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums">
                        {formatPaiseToInr(p6.metrics.monthCollectedAmountPaise)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                        {t('dashboard.finance.cashLabel')}{' '}
                        {formatPaiseToInr(p6.metrics.cashCollectedPaise)} ·{' '}
                        {t('dashboard.finance.upiLabel')}{' '}
                        {formatPaiseToInr(p6.metrics.upiCollectedPaise)}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="text-[11px] font-medium text-slate-500">
                        {t('dashboard.finance.monthExpenses')}
                      </p>
                      <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {formatPaiseToInr(p6.metrics.monthExpensesTotalPaise)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                        {t('dashboard.finance.netCashLabel', {
                          amount: formatPaiseToInr(
                            p6.metrics.netRecordedCashMovementPaise ??
                              p6.metrics.simplifiedOperatingSurplusPaise
                          ),
                        })}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* Daily Quantities Summary & Forecast */}
              {canSubscriptions &&
                p4 &&
                (productTotals.length > 0 || data.phase3Summary) && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900">
                          {t('dashboard.deliveries.quantitiesSummaryHeading')}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {p4.todayDate} ·{' '}
                          {data.phase3Summary
                            ? `${t('dashboard.requirements.todayMorningExpected')}: ${formatUnitTotalsSummary(
                                data.phase3Summary.todayExpectedMorningByUnit
                              )} · ${t(
                                'dashboard.requirements.todayEveningExpected'
                              )}: ${formatUnitTotalsSummary(
                                data.phase3Summary.todayExpectedEveningByUnit
                              )}`
                            : t('dashboard.deliveries.quantitiesSummarySub')}
                        </p>
                      </div>
                      <Link
                        to="/shop/requirements"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <ClipboardList className="h-3.5 w-3.5 text-teal-700" />
                        <span>{t('dashboard.requirements.dailyForecastBtn')}</span>
                      </Link>
                    </div>

                    {productTotals.length > 0 && (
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
                              <th className="px-3 py-2 font-semibold text-right">
                                {t('dashboard.deliveries.colSupplyValue')}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {productTotals.map((row) => (
                              <tr key={row.productId}>
                                <td className="px-3 py-2 font-medium text-slate-900">
                                  {row.productName}
                                </td>
                                <td className="px-3 py-2 font-mono tabular-nums text-slate-800">
                                  {formatQuantityWithUnit(
                                    showPickupProgress
                                      ? row.combinedScheduledQuantityBase
                                      : row.scheduledQuantityBase,
                                    row.baseUnit,
                                    row.displayUnit
                                  )}
                                </td>
                                <td className="px-3 py-2 font-mono font-semibold tabular-nums text-emerald-800">
                                  {formatQuantityWithUnit(
                                    showPickupProgress
                                      ? row.combinedActualQuantityBase
                                      : row.deliveredQuantityBase,
                                    row.baseUnit,
                                    row.displayUnit
                                  )}
                                </td>
                                <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-slate-900">
                                  {formatPaiseToInr(row.combinedSupplyValuePaise)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                )}

              {/* Plan Usage Limits */}
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-900">
                      {t('dashboard.capacity.customerCapacity')}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {data.usage.activeOrPausedCustomers} /{' '}
                      {data.usage.customerLimit}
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
                    {t('dashboard.capacity.slotsAvailable', {
                      count: data.usage.remainingCustomerSlots,
                    })}{' '}
                    ·{' '}
                    {formatIstDate(data.subscriptionState.activeEndDate)}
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
                    {t('dashboard.capacity.slotsAvailable', {
                      count: data.usage.remainingEmployeeSlots,
                    })}
                  </p>
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
