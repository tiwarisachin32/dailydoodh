import { useQuery } from '@tanstack/react-query';
import {
  Edit3,
  IndianRupee,
  Plus,
  Power,
  Search,
  ShoppingBag,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { productApi } from '../../services/productApi';
import type {
  ProductCategory,
  ProductRecord,
  ProductSalesChannel,
  ProductStatus,
} from '../../types/api';
import {
  formatPricingUnitLabel,
  formatQuantityWithUnit,
  formatRatePerUnit,
} from '../../utils/formatters';
import { ProductFormModal } from './ProductFormModal';
import { ProductPriceModal } from './ProductPriceModal';
import { ProductStatusModal } from './ProductStatusModal';

export function ProductsPage() {
  const { t } = useTranslation(['shop', 'common']);
  const { subscriptionState } = useAuth();
  const isReadOnly = subscriptionState?.isReadOnly ?? false;

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ProductCategory>(
    'ALL'
  );
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProductStatus>('ALL');
  const [salesChannelFilter, setSalesChannelFilter] = useState<
    'ALL' | ProductSalesChannel
  >('ALL');

  const [addOpen, setAddOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<ProductRecord | null>(null);
  const [priceModalProduct, setPriceModalProduct] =
    useState<ProductRecord | null>(null);
  const [statusModalProduct, setStatusModalProduct] =
    useState<ProductRecord | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const productsQuery = useQuery({
    queryKey: [
      'products',
      debouncedSearch,
      categoryFilter,
      statusFilter,
      salesChannelFilter,
    ],
    queryFn: () =>
      productApi.list({
        search: debouncedSearch || undefined,
        category: categoryFilter,
        status: statusFilter,
        salesChannel: salesChannelFilter,
        limit: 100,
      }),
  });

  const items = productsQuery.data?.items ?? [];

  return (
    <AppShell title={t('shop:catalog.products.title')}>
      <div className="space-y-5">
        {/* Top Action Header */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {t('shop:catalog.products.headerTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {t('shop:catalog.products.headerSubtitle')}
            </p>
          </div>
          {!isReadOnly && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t('shop:catalog.products.addProduct')}</span>
            </button>
          )}
        </section>

        {/* Search & Filters */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('shop:catalog.products.searchPlaceholder')}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <select
              aria-label={t('shop:catalog.products.filterCategoryAria')}
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'ALL' | ProductCategory)
              }
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">
                {t('shop:catalog.products.allCategories')}
              </option>
              <option value="MILK">
                {t('shop:catalog.products.categories.MILK')}
              </option>
              <option value="CURD">
                {t('shop:catalog.products.categories.CURD')}
              </option>
              <option value="PANEER">
                {t('shop:catalog.products.categories.PANEER')}
              </option>
              <option value="GHEE">
                {t('shop:catalog.products.categories.GHEE')}
              </option>
              <option value="BUTTERMILK">
                {t('shop:catalog.products.categories.BUTTERMILK')}
              </option>
              <option value="OTHER">
                {t('shop:catalog.products.categories.OTHER')}
              </option>
            </select>

            <select
              aria-label={t('shop:catalog.products.filterSalesChannelAria')}
              value={salesChannelFilter}
              onChange={(e) =>
                setSalesChannelFilter(
                  e.target.value as 'ALL' | ProductSalesChannel
                )
              }
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">
                {t('shop:catalog.products.allSalesChannels')}
              </option>
              <option value="SHARED">
                {t('shop:catalog.products.salesChannels.SHARED')}
              </option>
              <option value="SUBSCRIPTION_ONLY">
                {t('shop:catalog.products.salesChannels.SUBSCRIPTION_ONLY')}
              </option>
              <option value="POS_ONLY">
                {t('shop:catalog.products.salesChannels.POS_ONLY')}
              </option>
            </select>

            <select
              aria-label={t('shop:catalog.products.filterStatusAria')}
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | ProductStatus)
              }
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">
                {t('shop:catalog.products.allStatuses')}
              </option>
              <option value="ACTIVE">{t('common:status.ACTIVE')}</option>
              <option value="INACTIVE">{t('common:status.INACTIVE')}</option>
            </select>
          </div>
        </section>

        {productsQuery.isLoading && (
          <LoadingState label={t('shop:catalog.products.loading')} />
        )}

        {productsQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {productsQuery.error instanceof Error
              ? productsQuery.error.message
              : t('shop:catalog.products.loadError')}
          </div>
        )}

        {productsQuery.data && items.length === 0 && (
          <EmptyState
            title={t('shop:catalog.products.emptyTitle')}
            description={t('shop:catalog.products.emptyDescription')}
            action={
              !isReadOnly ? (
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('shop:catalog.products.addFirstProduct')}</span>
                </button>
              ) : undefined
            }
          />
        )}

        {items.length > 0 && (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">
                      {t('shop:catalog.products.table.product')}
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      {t('shop:catalog.products.table.category')}
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      {t('shop:catalog.products.table.salesChannel')}
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      {t('shop:catalog.products.table.currentRate')}
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      {t('shop:catalog.products.table.pricingUnit')}
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      {t('shop:catalog.products.table.minStep')}
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      {t('shop:catalog.products.table.subscriptions')}
                    </th>
                    <th className="px-4 py-3 font-semibold">
                      {t('shop:catalog.products.table.status')}
                    </th>
                    <th className="px-4 py-3 font-semibold text-right">
                      {t('shop:catalog.products.table.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((p) => {
                    const resolvedChannel: ProductSalesChannel =
                      p.salesChannel ??
                      (p.availableForSubscriptions === false
                        ? 'POS_ONLY'
                        : p.availableForPos === false
                        ? 'SUBSCRIPTION_ONLY'
                        : 'SHARED');
                    return (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {p.productCode}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {t(`shop:catalog.products.categories.${p.category}`)}
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-medium">
                        {t(
                          `shop:catalog.products.salesChannels.${resolvedChannel}`
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-slate-900 tabular-nums">
                          {p.currentRate
                            ? formatRatePerUnit(p.currentRate.pricePaise, p.baseUnit)
                            : t('shop:catalog.products.table.noRate')}
                        </p>
                        {p.nextScheduledRate && (
                          <p className="font-mono text-[11px] text-sky-700">
                            {t('shop:catalog.products.table.nextRate', {
                              rate: formatRatePerUnit(
                                p.nextScheduledRate.pricePaise,
                                p.baseUnit
                              ),
                              date: p.nextScheduledRate.effectiveFromDate,
                            })}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {t('shop:catalog.products.table.perUnit', {
                          unit: formatPricingUnitLabel(p.baseUnit),
                        })}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 tabular-nums">
                        {formatQuantityWithUnit(
                          p.minimumQuantityBase,
                          p.baseUnit,
                          p.displayUnit
                        )}{' '}
                        / +
                        {formatQuantityWithUnit(
                          p.quantityStepBase,
                          p.baseUnit,
                          p.displayUnit
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 tabular-nums">
                        {t('shop:catalog.products.table.activeSubs', {
                          count: p.subscriptionCounts?.active ?? 0,
                        })}
                        {(p.subscriptionCounts?.paused ?? 0) > 0
                          ? t('shop:catalog.products.table.pausedSubsSuffix', {
                              count: p.subscriptionCounts?.paused ?? 0,
                            })
                          : ''}
                      </td>
                      <td className="px-4 py-3">
                        <StatusText status={p.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPriceModalProduct(p)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                          >
                            <IndianRupee className="h-3.5 w-3.5" />
                            <span>
                              {t('shop:catalog.products.table.ratesButton')}
                            </span>
                          </button>
                          {!isReadOnly && (
                            <>
                              <button
                                type="button"
                                onClick={() => setEditProduct(p)}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                <span>{t('common:actions.edit')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setStatusModalProduct(p)}
                                className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                                  p.status === 'ACTIVE'
                                    ? 'border-red-200 text-red-700 hover:bg-red-50'
                                    : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                                }`}
                              >
                                <Power className="h-3.5 w-3.5" />
                                <span>
                                  {p.status === 'ACTIVE'
                                    ? t('shop:catalog.products.table.deactivate')
                                    : t('shop:catalog.products.table.reactivate')}
                                </span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="grid grid-cols-1 gap-3.5 lg:hidden">
              {items.map((p) => (
                <article
                  key={p._id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                        <ShoppingBag className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          {p.name}
                        </h3>
                        <p className="font-mono text-xs text-slate-500">
                          {p.productCode} ·{' '}
                          {t(`shop:catalog.products.categories.${p.category}`)}
                        </p>
                      </div>
                    </div>
                    <StatusText status={p.status} />
                  </div>

                  <dl className="grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <dt className="text-slate-500">
                        {t('shop:catalog.products.table.currentRate')}
                      </dt>
                      <dd className="mt-0.5 font-mono font-bold text-slate-900 tabular-nums">
                        {p.currentRate
                          ? formatRatePerUnit(p.currentRate.pricePaise, p.baseUnit)
                          : t('shop:catalog.products.table.notSet')}
                      </dd>
                      {p.nextScheduledRate && (
                        <dd className="mt-0.5 font-mono text-[11px] text-sky-700">
                          {t('shop:catalog.products.table.nextRate', {
                            rate: formatRatePerUnit(
                              p.nextScheduledRate.pricePaise,
                              p.baseUnit
                            ),
                            date: p.nextScheduledRate.effectiveFromDate,
                          })}
                        </dd>
                      )}
                    </div>
                    <div>
                      <dt className="text-slate-500">
                        {t('shop:catalog.products.table.pricingUnit')}
                      </dt>
                      <dd className="mt-0.5 font-medium text-slate-800">
                        {t('shop:catalog.products.table.perUnit', {
                          unit: formatPricingUnitLabel(p.baseUnit),
                        })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">
                        {t('shop:catalog.products.table.minStep')}
                      </dt>
                      <dd className="mt-0.5 font-mono text-slate-800 tabular-nums">
                        {formatQuantityWithUnit(
                          p.minimumQuantityBase,
                          p.baseUnit,
                          p.displayUnit
                        )}{' '}
                        / +
                        {formatQuantityWithUnit(
                          p.quantityStepBase,
                          p.baseUnit,
                          p.displayUnit
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">
                        {t('shop:catalog.products.table.subscriptions')}
                      </dt>
                      <dd className="mt-0.5 font-mono text-slate-800 tabular-nums">
                        {t('shop:catalog.products.table.activeSubs', {
                          count: p.subscriptionCounts?.active ?? 0,
                        })}
                        {(p.subscriptionCounts?.paused ?? 0) > 0
                          ? t('shop:catalog.products.table.pausedSubsSuffix', {
                              count: p.subscriptionCounts?.paused ?? 0,
                            })
                          : ''}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-slate-500">
                        {t('shop:catalog.products.table.salesChannel')}
                      </dt>
                      <dd className="mt-0.5 font-medium text-slate-800">
                        {t(
                          `shop:catalog.products.salesChannels.${
                            p.salesChannel ??
                            (p.availableForSubscriptions === false
                              ? 'POS_ONLY'
                              : p.availableForPos === false
                              ? 'SUBSCRIPTION_ONLY'
                              : 'SHARED')
                          }`
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPriceModalProduct(p)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                    >
                      <IndianRupee className="h-3.5 w-3.5" />
                      <span>
                        {t('shop:catalog.products.table.ratesHistoryButton')}
                      </span>
                    </button>
                    {!isReadOnly && (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditProduct(p)}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>{t('common:actions.edit')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatusModalProduct(p)}
                          className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                            p.status === 'ACTIVE'
                              ? 'border-red-200 text-red-700 hover:bg-red-50'
                              : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                          <span>
                            {p.status === 'ACTIVE'
                              ? t('shop:catalog.products.table.deactivate')
                              : t('shop:catalog.products.table.reactivate')}
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      {addOpen && <ProductFormModal onClose={() => setAddOpen(false)} />}

      {editProduct && (
        <ProductFormModal
          product={editProduct}
          hasHistory={
            Boolean(editProduct.currentRate) ||
            (editProduct.scheduledRatesCount ?? 0) > 0 ||
            (editProduct.subscriptionCounts?.active ?? 0) +
              (editProduct.subscriptionCounts?.paused ?? 0) +
              (editProduct.subscriptionCounts?.stopped ?? 0) >
              0
          }
          onClose={() => setEditProduct(null)}
        />
      )}

      {priceModalProduct && (
        <ProductPriceModal
          product={priceModalProduct}
          isReadOnly={isReadOnly}
          onClose={() => setPriceModalProduct(null)}
        />
      )}

      {statusModalProduct && (
        <ProductStatusModal
          product={statusModalProduct}
          onClose={() => setStatusModalProduct(null)}
        />
      )}
    </AppShell>
  );
}
