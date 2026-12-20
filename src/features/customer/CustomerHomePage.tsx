import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarDays,
  CalendarOff,
  ChevronRight,
  Clock,
  Info,
  Mail,
  MapPin,
  MessageCircle,
  Milk,
  Phone,
  Plus,
  ReceiptText,
  SlidersHorizontal,
  Store,
  Sun,
  UserCircle2,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { CustomerShell } from '../../layouts/CustomerShell';
import { customerPortalApi } from '../../services/customerPortalApi';
import type { CustomerMilkRequestType } from '../../types/api';
import {
  buildTelHref,
  buildWhatsAppHref,
  formatFrequencyLabel,
  formatMobileDisplay,
  formatPaiseToInr,
  formatQuantityWithUnit,
} from '../../utils/formatters';
import {
  CALENDAR_STATUS_STYLES,
  formatBusinessDateShort,
  formatCalendarStatusLabel,
  formatMonthHeading,
} from './customerPortalDisplay';
import {
  CustomerMilkRequestModal,
  type CustomerMilkRequestModalPrefill,
} from './CustomerMilkRequestModal';

export function CustomerHomePage() {
  const { t, i18n } = useTranslation(['nav', 'auth', 'common']);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestPrefill, setRequestPrefill] =
    useState<CustomerMilkRequestModalPrefill | null>(null);

  const dashboardQuery = useQuery({
    queryKey: ['customer-portal-dashboard'],
    queryFn: () => customerPortalApi.getDashboard(),
  });

  const requestsQuery = useQuery({
    queryKey: ['customer-portal-requests', 'PENDING'],
    queryFn: () => customerPortalApi.listRequests('PENDING', 20),
  });

  const data = dashboardQuery.data;
  const pendingCount = requestsQuery.data?.counts.pending ?? 0;
  const canSubmitRequests = Boolean(
    data &&
      !data.subscriptionState.isReadOnly &&
      data.customer.status === 'ACTIVE' &&
      (requestsQuery.data?.canSubmitRequests ?? true)
  );
  const openRequest = (requestType: CustomerMilkRequestType) => {
    setRequestPrefill({
      requestType,
      startDate: data?.today.date,
    });
    setRequestModalOpen(true);
  };
  const shopTel = buildTelHref(data?.shop.mobile);
  const shopWa = buildWhatsAppHref(
    data?.shop.whatsappNumber || data?.shop.mobile
  );

  return (
    <CustomerShell title={t('nav:customer.home', { defaultValue: 'Home' })}>
      <div className="space-y-5">
        {dashboardQuery.isLoading && (
          <LoadingState
            label={t('auth:customerPortal.loading', {
              defaultValue: 'Loading your account...',
            })}
          />
        )}

        {dashboardQuery.isError && (
          <div
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2.5"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {dashboardQuery.error instanceof Error
                ? dashboardQuery.error.message
                : t('auth:customerPortal.loadError')}
            </span>
          </div>
        )}

        {data && (
          <>
            {/* Welcome & Shop Header */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono font-semibold text-teal-700">
                    {data.customer.customerCode} · {data.shop.shopCode}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">
                    {t('auth:customerPortal.welcomeTitle', {
                      name: data.customer.fullName,
                    })}
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {t('auth:customerPortal.welcomeSubtitle', {
                      shopName: data.shop.shopName,
                    })}
                  </p>
                </div>
                <StatusText status={data.customer.status} />
              </div>

              {data.subscriptionState.isReadOnly && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
                  <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t('auth:customerPortal.readOnlyShopNotice')}</span>
                </div>
              )}
            </section>

            {/* Quick Access Grid */}
            <section
              aria-label={t('auth:customerPortal.quickAccessTitle')}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
            >
              <Link
                to="/customer/my-milk"
                className="flex min-h-[68px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-teal-300 hover:bg-teal-50/30 transition-colors"
              >
                <Milk className="h-5 w-5 text-teal-700" aria-hidden="true" />
                <span className="mt-2 flex items-center justify-between text-xs font-semibold text-slate-900">
                  {t('nav:customer.myMilk')}
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                </span>
              </Link>
              <Link
                to="/customer/calendar"
                className="flex min-h-[68px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-teal-300 hover:bg-teal-50/30 transition-colors"
              >
                <CalendarDays className="h-5 w-5 text-teal-700" aria-hidden="true" />
                <span className="mt-2 flex items-center justify-between text-xs font-semibold text-slate-900">
                  {t('nav:customer.calendar')}
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                </span>
              </Link>
              <Link
                to="/customer/bills"
                className="flex min-h-[68px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-teal-300 hover:bg-teal-50/30 transition-colors"
              >
                <ReceiptText className="h-5 w-5 text-teal-700" aria-hidden="true" />
                <span className="mt-2 flex items-center justify-between text-xs font-semibold text-slate-900">
                  {t('nav:customer.bills', { defaultValue: 'Bills' })}
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                </span>
              </Link>
              <Link
                to="/customer/profile"
                className="flex min-h-[68px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-teal-300 hover:bg-teal-50/30 transition-colors"
              >
                <UserCircle2 className="h-5 w-5 text-teal-700" aria-hidden="true" />
                <span className="mt-2 flex items-center justify-between text-xs font-semibold text-slate-900">
                  {t('nav:customer.profile')}
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                </span>
              </Link>
              <a
                href="#contact-shop"
                className="flex min-h-[68px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-teal-300 hover:bg-teal-50/30 transition-colors"
              >
                <Phone className="h-5 w-5 text-teal-700" aria-hidden="true" />
                <span className="mt-2 flex items-center justify-between text-xs font-semibold text-slate-900">
                  {t('auth:customerPortal.contactShopShort')}
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                </span>
              </a>
            </section>

            {/* Manage Milk Quick Actions */}
            {canSubmitRequests && (
              <section
                aria-label={t('auth:customerPortal.requests.manageMilkTitle')}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    {t('auth:customerPortal.requests.manageMilkTitle')}
                  </h3>
                  {pendingCount > 0 && (
                    <Link
                      to="/customer/my-milk#my-requests"
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-200/80"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {t('auth:customerPortal.requests.pendingCountBadge', {
                          count: pendingCount,
                        })}
                      </span>
                    </Link>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    onClick={() => openRequest('SKIP_DELIVERY')}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer"
                  >
                    <CalendarOff className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>{t('auth:customerPortal.requests.actions.skip')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openRequest('QUANTITY_OVERRIDE')}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>{t('auth:customerPortal.requests.actions.changeQty')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openRequest('EXTRA_MILK')}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer"
                  >
                    <Plus className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>{t('auth:customerPortal.requests.actions.extraMilk')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openRequest('VACATION')}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer"
                  >
                    <Sun className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <span>{t('auth:customerPortal.requests.actions.vacation')}</span>
                  </button>
                </div>
              </section>
            )}

            {/* Today's Milk */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {t('auth:customerPortal.todayMilkTitle')}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {formatBusinessDateShort(data.today.date, i18n.language)}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    CALENDAR_STATUS_STYLES[data.today.dayStatus].labelClass
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      CALENDAR_STATUS_STYLES[data.today.dayStatus].dotClass
                    }`}
                    aria-hidden="true"
                  />
                  {formatCalendarStatusLabel(t, data.today.dayStatus)}
                </span>
              </div>

              {data.today.lines.length === 0 ? (
                <p className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600">
                  {t('auth:customerPortal.noMilkToday')}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {data.today.lines.map((line) => {
                    const styleMeta = CALENDAR_STATUS_STYLES[line.status];
                    const hasActual = line.recordKind === 'ACTUAL';
                    const isFulfilled =
                      line.status === 'DELIVERED' ||
                      line.status === 'COLLECTED' ||
                      line.status === 'PARTIALLY_FULFILLED';
                    return (
                      <div
                        key={line.id}
                        className={`rounded-xl border p-3.5 ${
                          hasActual
                            ? 'border-slate-200 bg-white'
                            : 'border-dashed border-teal-300 bg-teal-50/20'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {line.productName}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-600">
                              {t(`auth:customerPortal.shifts.${line.deliveryShift}`)}{' '}
                              ·{' '}
                              {t(
                                `auth:customerPortal.fulfilment.${line.fulfilmentMode}`
                              )}
                              {' · '}
                              <span className="font-medium">
                                {hasActual
                                  ? t('auth:customerPortal.recordKindActual')
                                  : t('auth:customerPortal.recordKindProjected')}
                              </span>
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ${styleMeta.labelClass}`}
                          >
                            {formatCalendarStatusLabel(t, line.status)}
                          </span>
                        </div>
                        <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap gap-x-6 gap-y-1.5 text-xs tabular-nums">
                          <div>
                            <span className="text-slate-500">
                              {t('auth:customerPortal.scheduledQtyLabel')}:{' '}
                            </span>
                            <span className="font-semibold text-slate-900">
                              {formatQuantityWithUnit(
                                line.scheduledQuantityBase,
                                line.baseUnit,
                                line.displayUnit
                              )}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500">
                              {t('auth:customerPortal.actualQtyLabel')}:{' '}
                            </span>
                            <span className="font-semibold text-slate-900">
                              {hasActual && (isFulfilled || line.actualQuantityBase > 0)
                                ? formatQuantityWithUnit(
                                    line.actualQuantityBase,
                                    line.baseUnit,
                                    line.displayUnit
                                  )
                                : '—'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Next Scheduled Occurrence */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {t('auth:customerPortal.nextMilkTitle')}
                </h3>
                <Link
                  to="/customer/calendar"
                  className="text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
                >
                  {t('auth:customerPortal.openCalendarAction')}
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {!data.nextScheduledOccurrence ? (
                <p className="text-sm text-slate-600">
                  {t('auth:customerPortal.noNextOccurrence')}
                </p>
              ) : (
                <div className="rounded-xl border border-dashed border-teal-300 bg-teal-50/20 p-4 space-y-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {formatBusinessDateShort(
                      data.nextScheduledOccurrence.date,
                      i18n.language
                    )}
                  </p>
                  <div className="space-y-1.5">
                    {data.nextScheduledOccurrence.lines.map((line) => (
                      <div
                        key={line.id}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700"
                      >
                        <span>
                          <span className="font-semibold text-slate-900">
                            {line.productName}
                          </span>{' '}
                          · {t(`auth:customerPortal.shifts.${line.deliveryShift}`)} ·{' '}
                          {t(
                            `auth:customerPortal.fulfilment.${line.fulfilmentMode}`
                          )}
                        </span>
                        <span className="font-semibold tabular-nums text-teal-800">
                          {formatQuantityWithUnit(
                            line.scheduledQuantityBase,
                            line.baseUnit,
                            line.displayUnit
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Current Month Summary — Per-Product Units + Provisional Charges */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {t('auth:customerPortal.thisMonthTitle')}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {formatMonthHeading(data.currentMonth.month, i18n.language)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">
                    {t('auth:customerPortal.monthChargesLabel')}
                  </p>
                  <p className="text-xl font-bold text-slate-900 tabular-nums">
                    {formatPaiseToInr(
                      data.currentMonth.summary.actualChargesPaise,
                      i18n.language as 'en-IN' | 'hi-IN' | 'te-IN'
                    )}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs text-amber-900 flex items-start gap-2">
                <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{t('auth:customerPortal.provisionalChargesNote')}</span>
              </div>

              {data.currentMonth.summary.hasMissingRates && (
                <p className="text-xs text-rose-700 font-medium">
                  {t('auth:customerPortal.missingRatesNote')}
                </p>
              )}

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  {t('auth:customerPortal.fulfilledByProductTitle')}
                </p>
                {data.currentMonth.summary.fulfilledByProduct.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    {t('auth:customerPortal.noFulfilledThisMonth')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                    {data.currentMonth.summary.fulfilledByProduct.map((prod) => (
                      <div
                        key={prod.productId}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-sm bg-white"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {prod.productName}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {t('auth:customerPortal.fulfilledEntriesCount', {
                              count: prod.fulfilledLinesCount,
                            })}
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <p className="font-bold text-teal-800">
                            {formatQuantityWithUnit(
                              prod.totalFulfilledQuantityBase,
                              prod.baseUnit,
                              prod.displayUnit
                            )}
                          </p>
                          <p className="text-xs text-slate-600">
                            {prod.missingRateCount > 0 && prod.actualChargesPaise === 0
                              ? t('auth:customerPortal.ratePending')
                              : formatPaiseToInr(
                                  prod.actualChargesPaise,
                                  i18n.language as 'en-IN' | 'hi-IN' | 'te-IN'
                                )}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Active Subscriptions Preview */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {t('auth:customerPortal.activeSubscriptionsTitle')} (
                  {data.subscriptionCounts.active})
                </h3>
                <Link
                  to="/customer/my-milk"
                  className="text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
                >
                  {t('auth:customerPortal.viewAllMilkAction')}
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {data.activeSubscriptions.length === 0 ? (
                <p className="text-sm text-slate-600">
                  {t('auth:customerPortal.noActiveSubscriptions')}
                </p>
              ) : (
                <div className="space-y-2">
                  {data.activeSubscriptions.slice(0, 3).map((sub) => (
                    <div
                      key={sub._id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {sub.productName}
                        </p>
                        <p className="text-xs text-slate-600">
                          {formatFrequencyLabel(
                            sub.frequency,
                            sub.selectedWeekdays,
                            sub.intervalDays
                          )}{' '}
                          · {t(`auth:customerPortal.shifts.${sub.deliveryShift}`)} ·{' '}
                          {t(`auth:customerPortal.fulfilment.${sub.fulfilmentMode}`)}
                        </p>
                      </div>
                      <span className="font-bold text-teal-800 tabular-nums">
                        {formatQuantityWithUnit(
                          sub.quantityBase,
                          sub.baseUnit,
                          sub.displayUnit
                        )}
                      </span>
                    </div>
                  ))}
                  {data.activeSubscriptions.length > 3 && (
                    <Link
                      to="/customer/my-milk"
                      className="block pt-1 text-center text-xs font-semibold text-teal-700 hover:underline"
                    >
                      {t('auth:customerPortal.moreSubscriptionsLink', {
                        count: data.activeSubscriptions.length - 3,
                      })}
                    </Link>
                  )}
                </div>
              )}
            </section>

            {/* Shop Contact Card */}
            <section
              id="contact-shop"
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 scroll-mt-20"
            >
              <div className="flex items-start gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Store className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {t('auth:customerPortal.shopContactTitle')}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {data.shop.shopName} ·{' '}
                    <span className="font-mono">{data.shop.shopCode}</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="flex items-start gap-2 text-slate-700">
                  <Phone className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" aria-hidden="true" />
                  <span className="font-mono tabular-nums">
                    {formatMobileDisplay(data.shop.mobile)}
                  </span>
                </div>
                <div className="flex items-start gap-2 text-slate-700">
                  <Mail className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" aria-hidden="true" />
                  <span className="break-all">{data.shop.email}</span>
                </div>
                <div className="sm:col-span-2 flex items-start gap-2 text-slate-700">
                  <MapPin className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" aria-hidden="true" />
                  <span>
                    {[
                      data.shop.address,
                      data.shop.locality,
                      `${data.shop.city}, ${data.shop.state}`,
                      data.shop.postalCode,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </div>
                {(data.shop.businessOpeningTime ||
                  data.shop.businessClosingTime) && (
                  <div className="sm:col-span-2 flex items-start gap-2 text-slate-700">
                    <Clock className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" aria-hidden="true" />
                    <span className="tabular-nums">
                      {t('auth:customerPortal.shopHours', {
                        open: data.shop.businessOpeningTime || '—',
                        close: data.shop.businessClosingTime || '—',
                      })}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                {shopTel && (
                  <a
                    href={shopTel}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span>{t('common:actions.call')}</span>
                  </a>
                )}
                {shopWa && (
                  <a
                    href={shopWa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>{t('common:actions.whatsapp')}</span>
                  </a>
                )}
              </div>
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
