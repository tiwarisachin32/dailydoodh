import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Calendar,
  CalendarOff,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Repeat,
  Search,
  ShoppingCart,
  Store,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { employeeApi } from '../../services/employeeApi';
import type {
  DeliveryShift,
  EmployeeAssignedCustomer,
  PlatformModule,
} from '../../types/api';
import {
  buildSafeMapDirectionsHref,
  buildTelHref,
  buildWhatsAppHref,
  formatFrequencyLabel,
  formatLeaveTypeLabel,
  formatMobileDisplay,
  formatPaiseToInr,
  formatQuantityWithUnit,
  formatShiftScopeLabel,
  formatUnitTotalsSummary,
  getTodayIstIsoDate,
} from '../../utils/formatters';

export function EmployeeDashboardPage() {
  const { t } = useTranslation(['employee', 'common']);
  const { moduleEntitlements: authModuleEntitlements, employeePermissions } =
    useAuth();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [routeFilter, setRouteFilter] = useState('');
  const [shiftFilter, setShiftFilter] = useState<'ALL' | DeliveryShift>('ALL');
  const [selectedDate, setSelectedDate] = useState(getTodayIstIsoDate());
  const [showExpectedForecast, setShowExpectedForecast] = useState(false);
  const [selectedCustomerForSubs, setSelectedCustomerForSubs] =
    useState<EmployeeAssignedCustomer | null>(null);

  useEffect(() => {
    const tTimer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(tTimer);
  }, [searchInput]);

  const dashboardQuery = useQuery({
    queryKey: ['employee-dashboard'],
    queryFn: () => employeeApi.getDashboard(),
  });

  const dash = dashboardQuery.data;
  const effectiveEntitlements =
    dash?.moduleEntitlements ?? authModuleEntitlements;
  const effectivePerms =
    dash?.employeeProfile?.permissions ?? employeePermissions;
  const hasDeliveryAccess = dash ? dash.deliveryAccessAvailable !== false : true;
  const hasPickupAccess = Boolean(dash?.pickupAccessAvailable);
  const preservedBlockedTracks: Array<{
    module: PlatformModule;
    status: string;
  }> = [];
  if (effectiveEntitlements && effectivePerms) {
    if (
      effectivePerms.canHandleHomeDelivery &&
      !effectiveEntitlements.canUseHomeDelivery
    ) {
      preservedBlockedTracks.push({
        module: 'DELIVERY',
        status: effectiveEntitlements.modules.DELIVERY.entitlementStatus,
      });
    }
    if (
      effectivePerms.canHandleStorePickup &&
      !effectiveEntitlements.canUseStorePickup
    ) {
      preservedBlockedTracks.push({
        module: 'PICKUP',
        status: effectiveEntitlements.modules.PICKUP.entitlementStatus,
      });
    }
    if (effectivePerms.canHandlePosSales && !effectiveEntitlements.canUsePos) {
      preservedBlockedTracks.push({
        module: 'POS',
        status: effectiveEntitlements.modules.POS.entitlementStatus,
      });
    }
  }

  const requirementsQuery = useQuery({
    queryKey: ['employee-daily-requirements', selectedDate],
    queryFn: () => employeeApi.getDailyRequirements(selectedDate),
    enabled:
      Boolean(dash) &&
      hasDeliveryAccess &&
      showExpectedForecast &&
      /^\d{4}-\d{2}-\d{2}$/.test(selectedDate),
  });

  const customersQuery = useQuery({
    queryKey: [
      'employee-assigned-customers',
      debouncedSearch,
      routeFilter,
      shiftFilter,
    ],
    queryFn: () =>
      employeeApi.listAssignedCustomers({
        search: debouncedSearch || undefined,
        routeId: routeFilter || undefined,
        shift: shiftFilter,
        limit: 100,
      }),
    enabled: Boolean(dash) && hasDeliveryAccess,
  });

  const customerSubsQuery = useQuery({
    queryKey: ['employee-customer-subs', selectedCustomerForSubs?._id],
    queryFn: () =>
      employeeApi.getCustomerSubscriptions(selectedCustomerForSubs!._id),
    enabled: Boolean(selectedCustomerForSubs?._id),
  });

  const translateShift = (shift?: string) => {
    if (shift === 'MORNING') return t('employee:dashboard.shiftMorning');
    if (shift === 'EVENING') return t('employee:dashboard.shiftEvening');
    if (shift === 'BOTH') return t('employee:dashboard.shiftBoth');
    return shift ?? '';
  };

  const customers = customersQuery.data?.items ?? [];
  const req = requirementsQuery.data;

  return (
    <AppShell title={t('employee:dashboard.pageTitle')}>
      {dashboardQuery.isLoading && (
        <LoadingState label={t('employee:dashboard.loadingLabel')} />
      )}

      {dashboardQuery.isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {dashboardQuery.error instanceof Error
            ? dashboardQuery.error.message
            : t('employee:dashboard.loadError')}
        </div>
      )}

      {dash && (
        <div className="space-y-6">
          {/* Header Summary */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-sky-700">
                  {dash.shop.shopName} ({dash.shop.shopCode})
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {t('employee:dashboard.welcome', { name: dash.employee.name })}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  {dash.employeeProfile
                    ? t('employee:dashboard.preferredShiftLine', {
                        code: dash.employeeProfile.employeeCode,
                        shift: translateShift(dash.employeeProfile.preferredShift),
                      })
                    : formatMobileDisplay(dash.employee.mobile)}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <UserCheck className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            {hasDeliveryAccess ? (
              <div className="mt-4 grid grid-cols-3 gap-2.5 text-center sm:text-left">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">
                    {t('employee:dashboard.assignedActiveCount')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {dash.assignedActiveCustomerCount}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">
                    {t('employee:dashboard.pausedCount')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums">
                    {dash.assignedPausedCustomerCount}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">
                    {t('employee:dashboard.assignedRoutes')}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-slate-900 truncate">
                    {dash.assignedRoutes.length > 0
                      ? dash.assignedRoutes.map((r) => r.routeName).join(', ')
                      : t('employee:dashboard.noSpecificRoute')}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] text-slate-500">
                    {t('employee:profile.responsibility')}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-slate-900">
                    {dash.operationalResponsibility
                      ? t(
                          `employee:responsibilities.${dash.operationalResponsibility}`
                        )
                      : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-[11px] text-slate-500">
                    {t('employee:profile.assignedRoutes')}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-slate-900">
                    {t('employee:profile.routeNotRequired')}
                  </p>
                </div>
              </div>
            )}

            {/* Primary Daily Work Actions (Mobile Touch-First >= 48px) */}
            {(hasDeliveryAccess || hasPickupAccess || dash.posAccessAvailable) && (
              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                {hasDeliveryAccess && (
                  <Link
                    to="/employee/deliveries"
                    className="inline-flex min-h-[48px] items-center justify-between gap-3 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                  >
                    <span className="flex items-center gap-2">
                      <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t('employee:dashboard.openDailySheetBtn')}</span>
                    </span>
                    <span className="font-mono text-xs opacity-90 tabular-nums">
                      {dash.todayDeliverySummary
                        ? `${dash.todayDeliverySummary.stops.pending} ${t(
                            'employee:dashboard.pendingStops'
                          )}`
                        : '→'}
                    </span>
                  </Link>
                )}

                {hasPickupAccess && (
                  <Link
                    to="/employee/pickups"
                    className={`inline-flex min-h-[48px] items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap ${
                      hasDeliveryAccess
                        ? 'border border-teal-700 bg-teal-50 text-teal-900 hover:bg-teal-100/70'
                        : 'bg-teal-700 text-white hover:bg-teal-800'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Store className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t('employee:dashboard.openPickupQueueBtn')}</span>
                    </span>
                    <span className="font-mono text-xs opacity-90 tabular-nums">
                      {dash.todayPickupSummary
                        ? `${dash.todayPickupSummary.pendingCount} ${t(
                            'employee:dashboard.pickupPendingItems'
                          )}`
                        : '→'}
                    </span>
                  </Link>
                )}

                {dash.posAccessAvailable && (
                  <Link
                    to="/employee/pos"
                    className={`inline-flex min-h-[48px] items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap ${
                      hasDeliveryAccess || hasPickupAccess
                        ? 'border border-slate-300 bg-white text-slate-900 hover:bg-slate-50'
                        : 'bg-teal-700 text-white hover:bg-teal-800'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <ShoppingCart
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{t('employee:dashboard.openPosBtn')}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}
          </section>

          {preservedBlockedTracks.length > 0 && (
            <section
              role="status"
              className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-1"
            >
              <p className="font-semibold">
                {t('employee:modules.preservedNoticeTitle')}
              </p>
              <p>
                {preservedBlockedTracks
                  .map((item) =>
                    t('employee:modules.preservedTrackItem', {
                      module: t(`employee:modules.names.${item.module}`),
                      status: t(`employee:modules.statuses.${item.status}`),
                    })
                  )
                  .join(' · ')}
              </p>
            </section>
          )}

          {/* Employee Own Leaves & Temporary Route Coverage (Non-Financial & Privacy-Safe) */}
          {((dash.ownUpcomingLeaves && dash.ownUpcomingLeaves.length > 0) ||
            (dash.temporaryAssignmentsUpcoming &&
              dash.temporaryAssignmentsUpcoming.length > 0)) && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {dash.ownUpcomingLeaves && dash.ownUpcomingLeaves.length > 0 && (
                <section className="rounded-2xl border border-amber-200 bg-white p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <CalendarOff className="h-4 w-4 text-amber-700" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t('employee:dashboard.scheduledLeavesTitle')}
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {dash.ownUpcomingLeaves.map((lv) => (
                      <div
                        key={lv._id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {formatLeaveTypeLabel(lv.leaveType)}
                          </span>
                          <StatusText status={lv.displayState ?? lv.status} />
                        </div>
                        <p className="font-mono text-slate-700 tabular-nums">
                          {lv.startDate === lv.endDateInclusive
                            ? lv.startDate
                            : `${lv.startDate} → ${lv.endDateInclusive}`}{' '}
                          · {formatShiftScopeLabel(lv.applicableShift)}
                        </p>
                        <p className="text-slate-600">{lv.reason}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {dash.temporaryAssignmentsUpcoming &&
                dash.temporaryAssignmentsUpcoming.length > 0 && (
                  <section className="rounded-2xl border border-teal-200 bg-white p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <UserCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
                        <h3 className="text-sm font-semibold text-slate-900">
                          {t('employee:dashboard.temporaryCoverageTitle')}
                        </h3>
                      </div>
                      {typeof dash.temporaryAssignmentsTodayCount === 'number' &&
                        dash.temporaryAssignmentsTodayCount > 0 && (
                          <span className="font-mono text-xs font-semibold text-teal-800">
                            {t('employee:dashboard.activeTodayCount', {
                              count: dash.temporaryAssignmentsTodayCount,
                            })}
                          </span>
                        )}
                    </div>
                    <div className="space-y-2">
                      {dash.temporaryAssignmentsUpcoming.map((asg) => (
                        <div
                          key={asg._id}
                          className="rounded-xl border border-slate-200 bg-teal-50/40 p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-teal-900">
                              {asg.label}
                            </span>
                            <span className="font-mono text-slate-700 tabular-nums">
                              {t('employee:dashboard.coveredCustomersCount', {
                                count: asg.coveredCustomersCount,
                              })}
                            </span>
                          </div>
                          <p className="font-mono text-slate-700 tabular-nums">
                            {asg.startDate === asg.endDateInclusive
                              ? asg.startDate
                              : `${asg.startDate} → ${asg.endDateInclusive}`}{' '}
                            · {formatShiftScopeLabel(asg.applicableShift)}
                          </p>
                          <p className="text-slate-600">
                            {asg.route
                              ? t('employee:dashboard.routeCoverageLine', {
                                  name: asg.route.routeName,
                                  locality: asg.route.locality,
                                })
                              : asg.customer
                              ? t('employee:dashboard.customerCoverageLine', {
                                  code: asg.customer.customerCode,
                                  name: asg.customer.fullName,
                                })
                              : t('employee:dashboard.assignedCoverageRoute')}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
            </div>
          )}

          {/* Today's Store Pickup Queue Summary (Authorized Pickup Staff Only, Non-Financial) */}
          {hasPickupAccess && dash.todayPickupSummary && (
            <section className="rounded-2xl border border-teal-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Store className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t('employee:dashboard.pickupQueueTitle', {
                        date:
                          dash.todayPickupSummary.date ?? getTodayIstIsoDate(),
                      })}
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {t('employee:dashboard.pickupQueueSubtitle')}
                  </p>
                </div>
                <Link
                  to="/employee/pickups"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                >
                  <span>{t('employee:dashboard.openPickupQueueBtn')}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">
                    {t('employee:dashboard.pickupScheduledItems')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {dash.todayPickupSummary.scheduledItemsCount}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {t('employee:dashboard.pickupStopsSub', {
                      count: dash.todayPickupSummary.scheduledStopsCount,
                    })}
                  </p>
                </div>
                <div className="rounded-xl bg-sky-50/70 p-3">
                  <p className="text-[11px] text-sky-800">
                    {t('employee:dashboard.pickupPendingItems')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-sky-800 tabular-nums">
                    {dash.todayPickupSummary.pendingCount}
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50/70 p-3">
                  <p className="text-[11px] text-emerald-800">
                    {t('employee:dashboard.pickupCollectedPartial')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-800 tabular-nums">
                    {dash.todayPickupSummary.collectedCount +
                      dash.todayPickupSummary.partiallyCollectedCount}
                  </p>
                  <p className="text-[11px] text-emerald-800/80 tabular-nums">
                    {t('employee:dashboard.pickupPartialSub', {
                      count: dash.todayPickupSummary.partiallyCollectedCount,
                      cancelled: dash.todayPickupSummary.cancelledCount,
                    })}
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50/70 p-3">
                  <p className="text-[11px] text-amber-800">
                    {t('employee:dashboard.pickupNotCollectedHandled', {
                      count: dash.todayPickupSummary.handledByEmployeeCount,
                    })}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums">
                    {dash.todayPickupSummary.notCollectedCount}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Walk-in POS Workspace Card (Authorized POS Staff Only, Non-Financial) */}
          {dash.posAccessAvailable && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <ShoppingCart
                      className="h-4 w-4 text-teal-700"
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t('employee:dashboard.posWorkspaceTitle')}
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {dash.posEnabled
                      ? t('employee:dashboard.posWorkspaceActiveSub')
                      : !dash.posFeatureEnabled
                      ? t('employee:dashboard.posWorkspacePausedSub')
                      : t('employee:dashboard.posWorkspaceShopDisabledSub')}
                  </p>
                </div>
                <Link
                  to="/employee/pos"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                >
                  <span>{t('employee:dashboard.openPosBtn')}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}

          {/* Live Today's Delivery Sheet Progress (Home Delivery Authorized) */}
          {hasDeliveryAccess && dash.todayDeliverySummary && (
            <section className="rounded-2xl border border-teal-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Truck
                      className="h-4 w-4 text-teal-700"
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t('employee:dashboard.todaySheetTitle', {
                        date:
                          dash.todayDeliverySummary.date ?? getTodayIstIsoDate(),
                      })}
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {t('employee:dashboard.todaySheetSubtitle')}
                  </p>
                </div>
                <Link
                  to="/employee/deliveries"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                >
                  <span>{t('employee:dashboard.openDailySheetBtn')}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] text-slate-500">
                    {t('employee:dashboard.assignedStops')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {dash.todayDeliverySummary.stops.total}
                  </p>
                </div>
                <div className="rounded-xl bg-sky-50/70 p-3">
                  <p className="text-[11px] text-sky-800">
                    {t('employee:dashboard.pendingStops')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-sky-800 tabular-nums">
                    {dash.todayDeliverySummary.stops.pending}
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50/70 p-3">
                  <p className="text-[11px] text-emerald-800">
                    {t('employee:dashboard.completedStops')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-emerald-800 tabular-nums">
                    {dash.todayDeliverySummary.stops.delivered}
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50/70 p-3">
                  <p className="text-[11px] text-amber-800">
                    {t('employee:dashboard.exceptionsStops')}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums">
                    {dash.todayDeliverySummary.stops.exceptions}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Collapsible Expected Daily Requirement Forecast */}
          {hasDeliveryAccess && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <ClipboardList
                      className="h-4 w-4 text-teal-700"
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t('employee:dashboard.expectedReqTitle')}
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {t('employee:dashboard.expectedReqSubtitle')}
                  </p>
                </div>

                <button
                  type="button"
                  aria-expanded={showExpectedForecast}
                  onClick={() => setShowExpectedForecast((prev) => !prev)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  {showExpectedForecast ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {showExpectedForecast
                      ? t('employee:dashboard.simplified.hideForecastBtn')
                      : t('employee:dashboard.simplified.showForecastBtn')}
                  </span>
                </button>
              </div>

              {showExpectedForecast && (
                <div className="space-y-4 pt-1 border-t border-slate-100">
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <Calendar
                      className="h-4 w-4 text-slate-500"
                      aria-hidden="true"
                    />
                    <input
                      type="date"
                      aria-label={t('employee:dashboard.selectReqDateAria')}
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm sm:text-xs bg-white"
                    />
                  </div>

                  {requirementsQuery.isLoading && (
                    <LoadingState label={t('employee:dashboard.loadingReqLabel')} />
                  )}

                  {requirementsQuery.isError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                      {requirementsQuery.error instanceof Error
                        ? requirementsQuery.error.message
                        : t('employee:dashboard.reqLoadError')}
                    </div>
                  )}

                  {req && (
                    <>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="rounded-xl bg-slate-50 p-3.5">
                          <p className="text-[11px] text-slate-500">
                            {t('employee:dashboard.scheduledCustomersDate', {
                              date: req.date,
                            })}
                          </p>
                          <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                            {req.scheduledCustomersCount}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {t('employee:dashboard.deliveryLinesCount', {
                              count: req.expectedDeliveryLinesCount,
                            })}
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3.5">
                          <p className="text-[11px] text-slate-500">
                            {t('employee:dashboard.morningShiftQty')}
                          </p>
                          <p className="mt-1 font-mono text-base font-bold text-teal-700 tabular-nums">
                            {formatUnitTotalsSummary(req.morningTotalsByUnit)}
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3.5">
                          <p className="text-[11px] text-slate-500">
                            {t('employee:dashboard.eveningShiftQty')}
                          </p>
                          <p className="mt-1 font-mono text-base font-bold text-sky-700 tabular-nums">
                            {formatUnitTotalsSummary(req.eveningTotalsByUnit)}
                          </p>
                        </div>
                      </div>

                      {req.phase5Summary &&
                        (req.phase5Summary.temporaryCoverageLinesCount > 0 ||
                          req.phase5Summary.quantityOverrideLinesCount > 0 ||
                          req.phase5Summary.plannedExtraLinesCount > 0) && (
                          <p className="rounded-xl border border-teal-200 bg-teal-50/50 px-3 py-2 text-xs text-teal-900">
                            {t('employee:dashboard.adjustmentsSummaryPrefix')}{' '}
                            {[
                              req.phase5Summary.temporaryCoverageLinesCount > 0
                                ? t('employee:dashboard.tempCoverageLines', {
                                    count:
                                      req.phase5Summary
                                        .temporaryCoverageLinesCount,
                                  })
                                : '',
                              req.phase5Summary.quantityOverrideLinesCount > 0
                                ? t('employee:dashboard.qtyOverrideLines', {
                                    count:
                                      req.phase5Summary.quantityOverrideLinesCount,
                                  })
                                : '',
                              req.phase5Summary.plannedExtraLinesCount > 0
                                ? t('employee:dashboard.plannedExtraLines', {
                                    count:
                                      req.phase5Summary.plannedExtraLinesCount,
                                  })
                                : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}

                      {req.productTotals.length > 0 ? (
                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                            <thead className="bg-slate-50 text-slate-600">
                              <tr>
                                <th className="px-3 py-2 font-semibold">
                                  {t('employee:dashboard.colProduct')}
                                </th>
                                <th className="px-3 py-2 font-semibold">
                                  {t('employee:dashboard.colMorning')}
                                </th>
                                <th className="px-3 py-2 font-semibold">
                                  {t('employee:dashboard.colEvening')}
                                </th>
                                <th className="px-3 py-2 font-semibold text-right">
                                  {t('employee:dashboard.colTotalExpected')}
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {req.productTotals.map((pt) => (
                                <tr key={pt.productId}>
                                  <td className="px-3 py-2 font-medium text-slate-900">
                                    {pt.productName}
                                  </td>
                                  <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                                    {pt.morningQuantityBase > 0
                                      ? formatQuantityWithUnit(
                                          pt.morningQuantityBase,
                                          pt.baseUnit,
                                          pt.displayUnit
                                        )
                                      : '—'}
                                  </td>
                                  <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                                    {pt.eveningQuantityBase > 0
                                      ? formatQuantityWithUnit(
                                          pt.eveningQuantityBase,
                                          pt.baseUnit,
                                          pt.displayUnit
                                        )
                                      : '—'}
                                  </td>
                                  <td className="px-3 py-2 font-mono font-bold tabular-nums text-right text-slate-900">
                                    {formatQuantityWithUnit(
                                      pt.totalQuantityBase,
                                      pt.baseUnit,
                                      pt.displayUnit
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">
                          {t('employee:dashboard.noScheduledDeliveriesDate', {
                            date: req.date,
                          })}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </section>
          )}



          {/* Assigned Customers Search & Filters (Home Delivery Authorized) */}
          {hasDeliveryAccess && (
          <>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              {t('employee:dashboard.myAssignedCustomersTitle')}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  enterKeyHint="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={t('employee:dashboard.searchCustomersPlaceholder')}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-base sm:text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>

              <select
                aria-label={t('employee:dashboard.filterRouteAria')}
                value={routeFilter}
                onChange={(e) => setRouteFilter(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm sm:text-xs font-medium bg-white"
              >
                <option value="">
                  {t('employee:dashboard.allAssignedRoutes')}
                </option>
                {dash.assignedRoutes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.routeCode} · {r.routeName}
                  </option>
                ))}
              </select>

              <select
                aria-label={t('employee:dashboard.filterShiftAria')}
                value={shiftFilter}
                onChange={(e) =>
                  setShiftFilter(e.target.value as 'ALL' | DeliveryShift)
                }
                className="min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm sm:text-xs font-medium bg-white"
              >
                <option value="ALL">{t('employee:dashboard.shiftAll')}</option>
                <option value="MORNING">
                  {t('employee:dashboard.shiftMorning')}
                </option>
                <option value="EVENING">
                  {t('employee:dashboard.shiftEvening')}
                </option>
                <option value="BOTH">{t('employee:dashboard.shiftBoth')}</option>
              </select>
            </div>
          </section>

          {customersQuery.isLoading && (
            <LoadingState label={t('employee:dashboard.loadingCustomersLabel')} />
          )}

          {customersQuery.isError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {customersQuery.error instanceof Error
                ? customersQuery.error.message
                : t('employee:dashboard.customersLoadError')}
            </div>
          )}

          {customersQuery.data && customers.length === 0 && (
            <EmptyState
              title={t('employee:dashboard.noCustomersTitle')}
              description={t('employee:dashboard.noCustomersDesc')}
            />
          )}

          {customers.length > 0 && (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {customers.map((c) => {
                const fullAddress = [
                  c.flatNumber,
                  c.buildingName,
                  c.addressLine1,
                  c.addressLine2,
                  c.landmark
                    ? t('employee:dashboard.nearLandmark', {
                        landmark: c.landmark,
                      })
                    : null,
                  c.locality,
                  `${c.city}, ${c.state}`,
                  c.postalCode,
                ]
                  .filter(Boolean)
                  .join(', ');

                const telHref = buildTelHref(c.mobile);
                const waHref = buildWhatsAppHref(c.whatsappNumber || c.mobile);
                const mapHref = buildSafeMapDirectionsHref({
                  latitude: c.latitude,
                  longitude: c.longitude,
                  address: fullAddress,
                });

                const customerSubs = c.subscriptions ?? [];

                return (
                  <article
                    key={c._id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            {c.deliverySequence && (
                              <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-md bg-teal-50 px-1.5 font-mono text-xs font-bold text-teal-800">
                                #{c.deliverySequence}
                              </span>
                            )}
                            <h4 className="text-sm font-bold text-slate-900">
                              {c.fullName}
                            </h4>
                          </div>
                          <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                            {c.customerCode} · {translateShift(c.preferredShift)}
                            {c.route ? ` · ${c.route.routeName}` : ''}
                          </p>
                        </div>
                        <StatusText status={c.status} />
                      </div>

                      <p className="text-xs text-slate-700 flex items-start gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-teal-700 mt-0.5" />
                        <span>{fullAddress}</span>
                      </p>

                      {/* Recurring Subscription Summary (No Prices/Rates) */}
                      {customerSubs.length > 0 && (
                        <div className="rounded-xl bg-slate-50 p-2.5 space-y-1 text-xs">
                          {customerSubs.map((sub) => (
                            <div
                              key={sub._id}
                              className="flex flex-wrap items-center justify-between gap-1.5"
                            >
                              <span className="font-medium text-slate-900">
                                {sub.product?.name ??
                                  t('employee:dashboard.milkFallback')}
                                :{' '}
                                <span className="font-mono font-bold">
                                  {sub.quantityBase && sub.product
                                    ? formatQuantityWithUnit(
                                        sub.quantityBase,
                                        sub.product.baseUnit,
                                        sub.product.displayUnit
                                      )
                                    : '—'}
                                </span>
                              </span>
                              <span className="text-[11px] text-slate-600">
                                {translateShift(sub.deliveryShift)} ·{' '}
                                {sub.frequency
                                  ? formatFrequencyLabel(
                                      sub.frequency,
                                      sub.selectedWeekdays,
                                      sub.intervalDays
                                    )
                                  : ''}{' '}
                                ·{' '}
                                {t(`common:status.${sub.status}`, {
                                  defaultValue: sub.status,
                                })}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {c.deliveryInstructions && (
                        <p className="rounded-xl bg-amber-50 border border-amber-200/80 px-3 py-2 text-xs text-amber-950">
                          {t('employee:dashboard.notePrefix')}{' '}
                          {c.deliveryInstructions}
                        </p>
                      )}

                      {c.openingBalanceType &&
                        c.openingBalanceType !== 'NONE' &&
                        c.openingBalancePaise !== undefined && (
                          <p className="font-mono text-xs font-semibold text-slate-800">
                            {t('employee:dashboard.openingBalanceLabel')}{' '}
                            {formatPaiseToInr(c.openingBalancePaise)} (
                            {c.openingBalanceType})
                          </p>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomerForSubs(c)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Repeat className="h-3.5 w-3.5 text-teal-700" />
                        <span>{t('employee:dashboard.viewSubscriptionsBtn')}</span>
                      </button>

                      {telHref && (
                        <a
                          href={telHref}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>{t('common:actions.call')}</span>
                        </a>
                      )}
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>{t('common:actions.whatsapp')}</span>
                        </a>
                      )}
                      {mapHref && (
                        <a
                          href={mapHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-800"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          <span>{t('common:actions.directions')}</span>
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          </>
          )}
        </div>
      )}

      {/* Read-Only Non-Financial Customer Subscription Detail Modal */}
      {selectedCustomerForSubs && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="emp-cust-subs-title"
        >
          <div className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 pb-safe">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h2
                  id="emp-cust-subs-title"
                  className="text-base font-semibold text-slate-900"
                >
                  {t('employee:dashboard.subsModalTitle', {
                    name: selectedCustomerForSubs.fullName,
                  })}
                </h2>
                <p className="font-mono text-xs text-slate-500">
                  {selectedCustomerForSubs.customerCode} ·{' '}
                  {t('employee:dashboard.scheduleViewOnly')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomerForSubs(null)}
                aria-label={t('common:actions.close')}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {customerSubsQuery.isLoading && (
                <LoadingState label={t('employee:dashboard.loadingSchedulesLabel')} />
              )}

              {customerSubsQuery.isError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  {customerSubsQuery.error instanceof Error
                    ? customerSubsQuery.error.message
                    : t('employee:dashboard.subsLoadError')}
                </div>
              )}

              {customerSubsQuery.data &&
                customerSubsQuery.data.items.length === 0 && (
                  <p className="text-xs text-slate-500">
                    {t('employee:dashboard.noRecurringSubs')}
                  </p>
                )}

              {customerSubsQuery.data &&
                customerSubsQuery.data.items.map((sub) => (
                  <div
                    key={sub._id}
                    className="rounded-xl border border-slate-200 p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {sub.product?.name ??
                          t('employee:dashboard.productFallback')}{' '}
                        · {translateShift(sub.deliveryShift)}
                      </span>
                      <StatusText status={sub.status} />
                    </div>
                    <p className="text-slate-800">
                      {t('employee:dashboard.quantityLabel')}{' '}
                      <span className="font-mono font-bold">
                        {sub.quantityBase && sub.product
                          ? formatQuantityWithUnit(
                              sub.quantityBase,
                              sub.product.baseUnit,
                              sub.product.displayUnit
                            )
                          : '—'}
                      </span>{' '}
                      · {t('employee:dashboard.frequencyLabel')}{' '}
                      {sub.frequency
                        ? formatFrequencyLabel(
                            sub.frequency,
                            sub.selectedWeekdays,
                            sub.intervalDays
                          )
                        : '—'}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {sub.subscriptionCode} ·{' '}
                      {t('employee:dashboard.effectiveFromLabel', {
                        date: sub.effectiveFromDate ?? '—',
                      })}
                      {sub.effectiveToDateExclusive
                        ? ` ${t('employee:dashboard.untilBeforeLabel', {
                            date: sub.effectiveToDateExclusive,
                          })}`
                        : ''}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
