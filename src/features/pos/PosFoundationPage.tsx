import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Search,
  ShieldCheck,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { employeeApi } from '../../services/employeeApi';
import { shopApi } from '../../services/shopApi';
import type { ProductCategory } from '../../types/api';
import { POS_PERMISSION_KEYS } from '../../utils/employeePermissions';
import {
  formatIstDate,
  formatPaiseToInr,
  formatQuantityWithUnit,
} from '../../utils/formatters';
import { PosCounterBillingPanel } from './PosCounterBillingPanel';

const PRODUCT_CATEGORIES: readonly ('ALL' | ProductCategory)[] = [
  'ALL',
  'MILK',
  'CURD',
  'PANEER',
  'GHEE',
  'BUTTERMILK',
  'OTHER',
] as const;

export function PosFoundationPage({
  mode,
}: {
  mode: 'shop' | 'employee';
}) {
  const { t } = useTranslation(['shop', 'employee', 'common']);

  if (mode === 'shop') {
    return <ShopPosFoundationView t={t} />;
  }

  return <EmployeePosFoundationView t={t} />;
}

function ShopPosFoundationView({
  t,
}: {
  t: ReturnType<typeof useTranslation>['t'];
}) {
  const { user, shop } = useAuth();
  const query = useQuery({
    queryKey: ['shop-pos-foundation'],
    queryFn: () => shopApi.getPosFoundation(),
  });

  const data = query.data;
  const scopedShopId = shop?._id ?? user?.shopId ?? '';
  const scopedUserId = user?._id ?? '';
  const isPlatformEntitled = data ? data.entitled !== false : true;
  const entitlementStatus =
    data?.entitlementStatus ??
    (isPlatformEntitled ? 'ACTIVE' : 'NOT_ENTITLED');

  return (
    <AppShell title={t('shop:pos.pageTitle')}>
      <div className="space-y-6">
        {query.isLoading && <LoadingState label={t('shop:pos.loadingLabel')} />}

        {query.isError && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {query.error instanceof Error
              ? query.error.message
              : t('shop:pos.loadError')}
          </div>
        )}

        {data && (
          <>
            {/* Header & Gate Notice */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-2 text-teal-800">
                    <ShoppingCart className="h-5 w-5" aria-hidden="true" />
                    <h2 className="text-lg font-bold text-slate-900">
                      {t('shop:pos.shopHeading')}
                    </h2>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    {t('shop:pos.shopSubtitle')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to="/shop/settings"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <span>{t('shop:pos.configureSettingsBtn')}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/shop/employees"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                  >
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('shop:pos.manageStaffBtn')}</span>
                  </Link>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {data.posEnabled ? (
                    <CheckCircle2
                      className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <Lock
                      className="h-4 w-4 text-amber-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <div className="space-y-1">
                    <p>
                      {!isPlatformEntitled
                        ? t('shop:pos.entitlement.blockedNotice', {
                            status: t(
                              `shop:modules.statuses.${entitlementStatus}`
                            ),
                            reason:
                              data.blockingReason ||
                              t('shop:pos.entitlement.defaultBlockedReason'),
                          })
                        : !data.featureEnabled
                        ? t('shop:pos.platformGateClosedNotice')
                        : !data.shopPosEnabled
                        ? t('shop:pos.shopOptInDisabledNotice')
                        : t('shop:pos.foundationReadyNotice')}
                    </p>
                    {data.upcomingEntitlement && (
                      <p className="text-[11px] text-sky-800">
                        {t('shop:pos.entitlement.upcomingNotice', {
                          date: formatIstDate(
                            data.upcomingEntitlement.effectiveFrom
                          ),
                        })}
                      </p>
                    )}
                  </div>
                </div>
                {!isPlatformEntitled && (
                  <Link
                    to="/shop/subscription"
                    className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1 text-[11px] font-semibold text-slate-900 hover:bg-slate-100 whitespace-nowrap"
                  >
                    {t('shop:pos.entitlement.viewSubscriptionLink')}
                  </Link>
                )}
              </div>
            </section>

            {/* Gate & Readiness Metrics */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">
                  {t('shop:pos.cards.platformGate')}
                </p>
                <p
                  className={`mt-2 text-base font-bold ${
                    isPlatformEntitled && data.featureEnabled
                      ? 'text-emerald-700'
                      : 'text-amber-800'
                  }`}
                >
                  {!isPlatformEntitled
                    ? t(`shop:modules.statuses.${entitlementStatus}`)
                    : data.featureEnabled
                    ? t('shop:pos.statusEnabled')
                    : t('shop:pos.statusPaused')}
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  {t('shop:pos.entitlement.platformModuleLine', {
                    status: t(`shop:modules.statuses.${entitlementStatus}`),
                  })}
                  {data.expiresAt
                    ? ` · ${t('shop:pos.entitlement.expiresShort', {
                        date: formatIstDate(data.expiresAt),
                      })}`
                    : ''}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                  ENABLE_POS_SALES={String(data.featureEnabled)}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">
                  {t('shop:pos.cards.shopOptIn')}
                </p>
                <p
                  className={`mt-2 text-base font-bold ${
                    data.shopPosEnabled ? 'text-emerald-700' : 'text-slate-700'
                  }`}
                >
                  {data.shopPosEnabled
                    ? t('shop:pos.statusEnabled')
                    : t('shop:pos.statusDisabled')}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {t('shop:pos.cards.effectivePrefix')}{' '}
                  <strong className="text-slate-800">
                    {data.posEnabled
                      ? t('shop:pos.statusActive')
                      : t('shop:pos.statusLocked')}
                  </strong>
                </p>
              </div>

              <Link
                to="/shop/products"
                className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
              >
                <p className="text-xs font-medium text-slate-500">
                  {t('shop:pos.cards.catalogReadiness')}
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {data.catalogReadiness.pricedTodayCount} /{' '}
                  {data.catalogReadiness.activeProductsCount}
                </p>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {t('shop:pos.cards.catalogSub', {
                    unpriced: data.catalogReadiness.unpricedTodayCount,
                    date: data.catalogReadiness.todayDate,
                  })}
                </p>
              </Link>

              <Link
                to="/shop/employees"
                className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors"
              >
                <p className="text-xs font-medium text-slate-500">
                  {t('shop:pos.cards.teamReadiness')}
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-teal-700 tabular-nums">
                  {data.teamReadiness.posEnabledEmployeesCount} /{' '}
                  {data.teamReadiness.totalActiveEmployees}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {t('shop:pos.cards.teamSub')}
                </p>
              </Link>
            </section>

            {/* Counter Rules & Financial Isolation */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {t('shop:pos.rulesHeading')}
                  </h3>
                  <Link
                    to="/shop/settings"
                    className="text-xs font-semibold text-teal-700 hover:underline"
                  >
                    {t('shop:pos.editRulesLink')}
                  </Link>
                </div>

                <dl className="divide-y divide-slate-100 text-xs">
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-slate-600">
                      {t('shop:pos.rules.receiptPrefix')}
                    </dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {data.posSettings.defaultReceiptPrefix}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-slate-600">
                      {t('shop:pos.rules.allowDiscounts')}
                    </dt>
                    <dd className="font-semibold text-slate-900 tabular-nums">
                      {data.posSettings.allowDiscounts
                        ? t('shop:pos.rules.discountsAllowedWithCap', {
                            percent: data.posSettings.maxDiscountPercent,
                          })
                        : t('shop:pos.statusDisabled')}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-slate-600">
                      {t('shop:pos.rules.customerAssociation')}
                    </dt>
                    <dd className="font-semibold text-slate-900">
                      {data.posSettings.allowRegisteredCustomerAssociation
                        ? t('shop:pos.statusEnabled')
                        : t('shop:pos.statusDisabled')}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <dt className="text-slate-600">
                      {t('shop:pos.rules.walkInCredit')}
                    </dt>
                    <dd className="font-semibold text-slate-900">
                      {data.posSettings.allowWalkInCredit
                        ? t('shop:pos.statusEnabled')
                        : t('shop:pos.statusDisabled')}
                    </dd>
                  </div>
                  {data.posSettings.posNotes && (
                    <div className="pt-2.5 space-y-1">
                      <dt className="text-slate-600">
                        {t('shop:pos.rules.counterNotes')}
                      </dt>
                      <dd className="text-slate-800">
                        {data.posSettings.posNotes}
                      </dd>
                    </div>
                  )}
                </dl>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className="h-4 w-4 text-teal-700"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold text-slate-900">
                    {t('shop:pos.isolationHeading')}
                  </h3>
                </div>
                <p className="text-xs text-slate-600">
                  {t('shop:pos.isolationDesc')}
                </p>

                <ul className="space-y-2 text-xs text-slate-700">
                  <li className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span>{t('shop:pos.isolation.subscriptions')}</span>
                    <strong className="text-emerald-700">
                      {t('shop:pos.isolatedTag')}
                    </strong>
                  </li>
                  <li className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span>{t('shop:pos.isolation.invoices')}</span>
                    <strong className="text-emerald-700">
                      {t('shop:pos.isolatedTag')}
                    </strong>
                  </li>
                  <li className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span>{t('shop:pos.isolation.ledger')}</span>
                    <strong className="text-emerald-700">
                      {t('shop:pos.isolatedTag')}
                    </strong>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>{t('shop:pos.isolation.deliveries')}</span>
                    <strong className="text-emerald-700">
                      {t('shop:pos.isolatedTag')}
                    </strong>
                  </li>
                </ul>

                <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs">
                  <p className="font-semibold text-slate-800">
                    {t('shop:pos.architectureSummaryTitle')}
                  </p>
                  <p className="font-mono text-[11px] text-slate-600">
                    {t('shop:pos.statusesLine')}:{' '}
                    {data.lifecycle.saleStatuses.join(', ')}
                  </p>
                  <p className="font-mono text-[11px] text-slate-600">
                    {t('shop:pos.paymentMethodsLine')}:{' '}
                    {data.lifecycle.paymentMethods.join(', ')}
                  </p>
                </div>
              </section>
            </div>

            {data.posEnabled && scopedShopId && scopedUserId && (
              <PosCounterBillingPanel
                mode="shop"
                shopId={scopedShopId}
                userId={scopedUserId}
                posEnabled={data.posEnabled}
                canViewCatalog={true}
                canCreateSale={true}
                canApplyDiscount={true}
                counterRules={{
                  allowDiscounts: data.posSettings.allowDiscounts,
                  maxDiscountPercent: data.posSettings.maxDiscountPercent,
                  allowRegisteredCustomerAssociation:
                    data.posSettings.allowRegisteredCustomerAssociation,
                  allowWalkInCredit: data.posSettings.allowWalkInCredit,
                  defaultReceiptPrefix: data.posSettings.defaultReceiptPrefix,
                }}
              />
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

function EmployeePosFoundationView({
  t,
}: {
  t: ReturnType<typeof useTranslation>['t'];
}) {
  const { user } = useAuth();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    'ALL' | ProductCategory
  >('ALL');

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(searchInput.trim()),
      250
    );
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const foundationQuery = useQuery({
    queryKey: ['employee-pos-foundation'],
    queryFn: () => employeeApi.getPosFoundation(),
  });

  const foundation = foundationQuery.data;
  const canQueryCatalog = Boolean(
    foundation?.posEnabled && foundation?.permissions.canViewPosCatalog
  );
  const canInteractiveCounter = Boolean(
    canQueryCatalog && foundation?.permissions.canCreatePosSale
  );

  const catalogQuery = useQuery({
    queryKey: ['employee-pos-catalog', debouncedSearch, categoryFilter],
    queryFn: () =>
      employeeApi.getPosCatalog({
        search: debouncedSearch || undefined,
        category: categoryFilter,
      }),
    enabled: canQueryCatalog && !canInteractiveCounter,
  });

  return (
    <AppShell title={t('employee:pos.pageTitle')}>
      <div className="space-y-5">
        {foundationQuery.isLoading && (
          <LoadingState label={t('employee:pos.loadingLabel')} />
        )}

        {foundationQuery.isError && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {foundationQuery.error instanceof Error
              ? foundationQuery.error.message
              : t('employee:pos.loadError')}
          </div>
        )}

        {foundation && (
          <>
            {/* Status & Gate Banner */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-teal-800">
                    <ShoppingCart className="h-5 w-5" aria-hidden="true" />
                    <h2 className="text-base font-bold text-slate-900">
                      {t('employee:pos.heading')}
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {t('employee:pos.subtitle')}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-600">
                  {foundation.employeeCode} ·{' '}
                  {t(
                    `employee:responsibilities.${foundation.operationalResponsibility}`
                  )}
                </span>
              </div>

              {!foundation.posEnabled ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5">
                  <AlertTriangle
                    className="h-4 w-4 text-amber-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">
                      {foundation.entitled === false
                        ? t('employee:pos.entitlement.blockedTitle', {
                            status: t(
                              `employee:modules.statuses.${
                                foundation.entitlementStatus ?? 'NOT_ENTITLED'
                              }`
                            ),
                          })
                        : !foundation.featureEnabled
                        ? t('employee:pos.gatePlatformClosedTitle')
                        : t('employee:pos.gateShopDisabledTitle')}
                    </p>
                    <p className="mt-0.5 opacity-90">
                      {foundation.entitled === false
                        ? foundation.blockingReason ||
                          t('employee:pos.entitlement.blockedBody')
                        : !foundation.featureEnabled
                        ? t('employee:pos.gatePlatformClosedBody')
                        : t('employee:pos.gateShopDisabledBody')}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950 flex items-start gap-2.5">
                  <CheckCircle2
                    className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{t('employee:pos.gateActiveNotice')}</span>
                </div>
              )}

              {!foundation.operationsAvailable && (
                <p className="text-xs text-amber-800">
                  {t('employee:pos.readOnlySubscription')}
                </p>
              )}
            </section>

            {/* Permissions & Rules */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  {t('employee:pos.permissionsHeading')}
                </h3>
                <ul className="divide-y divide-slate-100 text-xs">
                  {(['canHandlePosSales', ...POS_PERMISSION_KEYS] as const).map(
                    (key) => {
                      const allowed = foundation.permissions[key];
                      return (
                        <li
                          key={key}
                          className="py-2 flex items-center justify-between gap-2"
                        >
                          <span className="text-slate-700">
                            {t(`employee:pos.perms.${key}`)}
                          </span>
                          <strong
                            className={
                              allowed ? 'text-emerald-700' : 'text-slate-500'
                            }
                          >
                            {allowed
                              ? t('employee:profile.allowed')
                              : t('employee:profile.restricted')}
                          </strong>
                        </li>
                      );
                    }
                  )}
                </ul>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  {t('employee:pos.counterRulesHeading')}
                </h3>
                <dl className="divide-y divide-slate-100 text-xs">
                  <div className="py-2 flex items-center justify-between gap-2">
                    <dt className="text-slate-600">
                      {t('employee:pos.rules.receiptPrefix')}
                    </dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {foundation.counterRules.defaultReceiptPrefix}
                    </dd>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <dt className="text-slate-600">
                      {t('employee:pos.rules.discounts')}
                    </dt>
                    <dd className="font-semibold text-slate-900 tabular-nums">
                      {foundation.counterRules.allowDiscounts
                        ? t('employee:pos.rules.discountsWithMax', {
                            percent:
                              foundation.counterRules.maxDiscountPercent,
                          })
                        : t('employee:profile.disabled')}
                    </dd>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <dt className="text-slate-600">
                      {t('employee:pos.rules.customerAssociation')}
                    </dt>
                    <dd className="font-semibold text-slate-900">
                      {foundation.counterRules
                        .allowRegisteredCustomerAssociation
                        ? t('employee:profile.enabled')
                        : t('employee:profile.disabled')}
                    </dd>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-2">
                    <dt className="text-slate-600">
                      {t('employee:pos.rules.walkInCredit')}
                    </dt>
                    <dd className="font-semibold text-slate-900">
                      {foundation.counterRules.allowWalkInCredit
                        ? t('employee:profile.enabled')
                        : t('employee:profile.disabled')}
                    </dd>
                  </div>
                </dl>
                <p className="border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                  {t('employee:pos.safeguardsNote')}
                </p>
              </section>
            </div>

            {/* Interactive POS Counter Billing or Read-Only Catalog */}
            {canInteractiveCounter && user?._id ? (
              <PosCounterBillingPanel
                mode="employee"
                shopId={foundation.shopId}
                userId={user._id}
                posEnabled={foundation.posEnabled}
                canViewCatalog={foundation.permissions.canViewPosCatalog}
                canCreateSale={foundation.permissions.canCreatePosSale}
                canApplyDiscount={foundation.permissions.canApplyPosDiscount}
                counterRules={foundation.counterRules}
              />
            ) : (
              canQueryCatalog && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t('employee:pos.catalogHeading')}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {t('employee:pos.catalogSubtitle')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder={t('employee:pos.searchCatalogPlaceholder')}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                  <select
                    aria-label={t('employee:pos.filterCategoryAria')}
                    value={categoryFilter}
                    onChange={(e) =>
                      setCategoryFilter(
                        e.target.value as 'ALL' | ProductCategory
                      )
                    }
                    className="min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat === 'ALL' ? t('employee:pos.allCategories') : cat}
                      </option>
                    ))}
                  </select>
                </div>

                {catalogQuery.isLoading && (
                  <LoadingState label={t('employee:pos.loadingCatalogLabel')} />
                )}

                {catalogQuery.isError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                    {catalogQuery.error instanceof Error
                      ? catalogQuery.error.message
                      : t('employee:pos.catalogError')}
                  </div>
                )}

                {catalogQuery.data && catalogQuery.data.items.length === 0 && (
                  <EmptyState
                    title={t('employee:pos.emptyCatalogTitle')}
                    description={t('employee:pos.emptyCatalogDesc')}
                  />
                )}

                {catalogQuery.data && catalogQuery.data.items.length > 0 && (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3.5 py-2.5 font-semibold">
                            {t('employee:pos.colCode')}
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            {t('employee:pos.colProduct')}
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            {t('employee:pos.colCategory')}
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            {t('employee:pos.colPricingUnit')}
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold text-right">
                            {t('employee:pos.colStandardRate')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {catalogQuery.data.items.map((item) => (
                          <tr key={item._id}>
                            <td className="px-3.5 py-2.5 font-mono text-slate-600">
                              {item.productCode}
                            </td>
                            <td className="px-3.5 py-2.5 font-medium text-slate-900">
                              {item.name}
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-600">
                              {item.category}
                            </td>
                            <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-700">
                              {formatQuantityWithUnit(
                                item.pricingQuantityBase,
                                item.baseUnit,
                                item.displayUnit
                              )}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                              {item.sellingPricePaise !== null
                                ? formatPaiseToInr(item.sellingPricePaise)
                                : t('employee:pos.rateMissing')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
              )
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
