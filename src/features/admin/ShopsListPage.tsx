import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { adminApi } from '../../services/adminApi';
import { formatIstDate, formatMobileDisplay } from '../../utils/formatters';
import { CreateShopModal } from './CreateShopModal';

const STATUS_FILTERS = ['ALL', 'ACTIVE', 'INACTIVE', 'SUSPENDED'] as const;

export function ShopsListPage() {
  const { t } = useTranslation(['admin', 'common']);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] =
    useState<(typeof STATUS_FILTERS)[number]>('ALL');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(
    searchParams.get('create') === '1'
  );

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setModalOpen(true);
    }
  }, [searchParams]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-shops', search, statusFilter, page],
    queryFn: () =>
      adminApi.listShops({
        search: search.trim() || undefined,
        status: statusFilter,
        page,
        limit: 20,
      }),
  });

  function closeCreateModal() {
    setModalOpen(false);
    if (searchParams.has('create')) {
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  }

  return (
    <AppShell title={t('admin:shops.pageTitle')}>
      <div className="space-y-5">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t('admin:shops.searchPlaceholder')}
              aria-label={t('admin:shops.searchAria')}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === st
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {st === 'ALL'
                    ? t('admin:shops.filterAll')
                    : t(`common:status.${st}`, { defaultValue: st })}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('admin:shops.addShop')}</span>
            </button>
          </div>
        </div>

        {isLoading && <LoadingState label={t('admin:shops.loadingLabel')} />}

        {isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error instanceof Error
              ? error.message
              : t('admin:shops.loadError')}
          </div>
        )}

        {data && data.shops.length === 0 && (
          <EmptyState
            title={t('admin:shops.emptyTitle')}
            description={
              search || statusFilter !== 'ALL'
                ? t('admin:shops.emptyFilteredDesc')
                : t('admin:shops.emptyDefaultDesc')
            }
            action={
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{t('admin:shops.onboardFirstShop')}</span>
              </button>
            }
          />
        )}

        {data && data.shops.length > 0 && (
          <>
            {/* Mobile List Cards */}
            <div className="space-y-3 md:hidden">
              {data.shops.map((shop) => (
                <Link
                  key={shop._id}
                  to={`/admin/shops/${shop._id}`}
                  className="block rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-700/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {shop.shopName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                        {shop.shopCode} · {shop.city}, {shop.state}
                      </p>
                    </div>
                    <ChevronRight
                      className="h-5 w-5 text-slate-400 shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                    <StatusText status={shop.status} />
                    <span className="text-slate-600 tabular-nums">
                      {shop.subscription?.planId?.name ?? 'Basic'} ·{' '}
                      {t(
                        `common:status.${shop.subscriptionState.effectiveStatus}`,
                        {
                          defaultValue: shop.subscriptionState.effectiveStatus,
                        }
                      )}
                    </span>
                  </div>
                  {shop.moduleEntitlements && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {shop.moduleEntitlements.activeModules.map((mod) => (
                        <span
                          key={mod}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {t(`admin:modules.shortNames.${mod}`)}
                        </span>
                      ))}
                    </div>
                  )}
                </Link>
              ))}
            </div>

            {/* Desktop Data Table */}
            <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3.5">{t('admin:shops.colShop')}</th>
                      <th className="px-4 py-3.5">{t('admin:shops.colOwner')}</th>
                      <th className="px-4 py-3.5">{t('admin:shops.colLocation')}</th>
                      <th className="px-4 py-3.5">{t('admin:shops.colShopStatus')}</th>
                      <th className="px-4 py-3.5">{t('admin:shops.colSubscription')}</th>
                      <th className="px-4 py-3.5 text-right">
                        {t('admin:shops.colPeriodEnd')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.shops.map((shop) => (
                      <tr
                        key={shop._id}
                        onClick={() => navigate(`/admin/shops/${shop._id}`)}
                        className="hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-900">
                            {shop.shopName}
                          </div>
                          <div className="font-mono text-xs text-slate-500 tabular-nums">
                            {shop.shopCode}
                          </div>
                          {shop.moduleEntitlements && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {shop.moduleEntitlements.activeModules.map((mod) => (
                                <span
                                  key={mod}
                                  className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700"
                                >
                                  {t(`admin:modules.shortNames.${mod}`)}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-slate-900">{shop.ownerName}</div>
                          <div className="font-mono text-xs text-slate-500 tabular-nums">
                            {formatMobileDisplay(shop.mobile)}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">
                          {shop.city}, {shop.state}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusText status={shop.status} />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-slate-900 font-medium">
                            {shop.subscription?.planId?.name ?? 'Basic'}
                          </div>
                          <div className="text-xs text-slate-500">
                            {t(
                              `common:status.${shop.subscriptionState.effectiveStatus}`,
                              {
                                defaultValue:
                                  shop.subscriptionState.effectiveStatus,
                              }
                            )}{' '}
                            (
                            {t('admin:shops.daysLeft', {
                              days: shop.subscriptionState.daysRemaining,
                            })}
                            )
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                          {formatIstDate(shop.subscriptionState.activeEndDate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {data.meta.totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-sm text-slate-600">
                <span className="tabular-nums">
                  {t('admin:shops.pageSummary', {
                    page: data.meta.page,
                    totalPages: data.meta.totalPages,
                    total: data.meta.total,
                  })}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    {t('admin:shops.previous')}
                  </button>
                  <button
                    type="button"
                    disabled={page >= data.meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    {t('admin:shops.next')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {modalOpen && (
        <CreateShopModal
          onClose={closeCreateModal}
          onCreated={(shopId) => {
            closeCreateModal();
            navigate(`/admin/shops/${shopId}`);
          }}
        />
      )}
    </AppShell>
  );
}
