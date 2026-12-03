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
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { productApi } from '../../services/productApi';
import type {
  ProductCategory,
  ProductRecord,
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
  const { subscriptionState } = useAuth();
  const isReadOnly = subscriptionState?.isReadOnly ?? false;

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ProductCategory>(
    'ALL'
  );
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProductStatus>('ALL');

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
    queryKey: ['products', debouncedSearch, categoryFilter, statusFilter],
    queryFn: () =>
      productApi.list({
        search: debouncedSearch || undefined,
        category: categoryFilter,
        status: statusFilter,
        limit: 100,
      }),
  });

  const items = productsQuery.data?.items ?? [];

  return (
    <AppShell title="Products & Rate Cards">
      <div className="space-y-5">
        {/* Top Action Header */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Shop Milk & Dairy Catalog
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Configure products in exact base units and manage effective-dated
              standard rates without overwriting history.
            </p>
          </div>
          {!isReadOnly && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Product</span>
            </button>
          )}
        </section>

        {/* Search & Filters */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name or code (PRD-0001)..."
                className="w-full min-h-[42px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'ALL' | ProductCategory)
              }
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">All Categories</option>
              <option value="MILK">Milk</option>
              <option value="CURD">Curd</option>
              <option value="PANEER">Paneer</option>
              <option value="GHEE">Ghee</option>
              <option value="BUTTERMILK">Buttermilk</option>
              <option value="OTHER">Other</option>
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | ProductStatus)
              }
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </section>

        {productsQuery.isLoading && <LoadingState label="Loading shop products" />}

        {productsQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {productsQuery.error instanceof Error
              ? productsQuery.error.message
              : 'Unable to load products.'}
          </div>
        )}

        {productsQuery.data && items.length === 0 && (
          <EmptyState
            title="No dairy products configured"
            description="Add your milk and dairy products (e.g., Cow Milk, Buffalo Milk, Paneer) and configure their standard rates to begin setting up customer subscriptions."
            action={
              !isReadOnly ? (
                <button
                  type="button"
                  onClick={() => setAddOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add First Product</span>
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
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Current Rate</th>
                    <th className="px-4 py-3 font-semibold">Pricing Unit</th>
                    <th className="px-4 py-3 font-semibold">Min / Step</th>
                    <th className="px-4 py-3 font-semibold">Subscriptions</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {p.productCode}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{p.category}</td>
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-slate-900 tabular-nums">
                          {p.currentRate
                            ? formatRatePerUnit(p.currentRate.pricePaise, p.baseUnit)
                            : 'No rate'}
                        </p>
                        {p.nextScheduledRate && (
                          <p className="font-mono text-[11px] text-sky-700">
                            Next:{' '}
                            {formatRatePerUnit(
                              p.nextScheduledRate.pricePaise,
                              p.baseUnit
                            )}{' '}
                            ({p.nextScheduledRate.effectiveFromDate})
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        Per {formatPricingUnitLabel(p.baseUnit)}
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
                        {p.subscriptionCounts?.active ?? 0} active
                        {(p.subscriptionCounts?.paused ?? 0) > 0
                          ? ` · ${p.subscriptionCounts?.paused} paused`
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
                            <span>Rates</span>
                          </button>
                          {!isReadOnly && (
                            <>
                              <button
                                type="button"
                                onClick={() => setEditProduct(p)}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                <span>Edit</span>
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
                                    ? 'Deactivate'
                                    : 'Reactivate'}
                                </span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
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
                          {p.productCode} · {p.category}
                        </p>
                      </div>
                    </div>
                    <StatusText status={p.status} />
                  </div>

                  <dl className="grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Current Rate</dt>
                      <dd className="mt-0.5 font-mono font-bold text-slate-900 tabular-nums">
                        {p.currentRate
                          ? formatRatePerUnit(p.currentRate.pricePaise, p.baseUnit)
                          : 'Not Set'}
                      </dd>
                      {p.nextScheduledRate && (
                        <dd className="mt-0.5 font-mono text-[11px] text-sky-700">
                          Next:{' '}
                          {formatRatePerUnit(
                            p.nextScheduledRate.pricePaise,
                            p.baseUnit
                          )}{' '}
                          ({p.nextScheduledRate.effectiveFromDate})
                        </dd>
                      )}
                    </div>
                    <div>
                      <dt className="text-slate-500">Pricing Unit</dt>
                      <dd className="mt-0.5 font-medium text-slate-800">
                        Per {formatPricingUnitLabel(p.baseUnit)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Min / Step</dt>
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
                      <dt className="text-slate-500">Subscriptions</dt>
                      <dd className="mt-0.5 font-mono text-slate-800 tabular-nums">
                        {p.subscriptionCounts?.active ?? 0} active
                        {(p.subscriptionCounts?.paused ?? 0) > 0
                          ? ` · ${p.subscriptionCounts?.paused} paused`
                          : ''}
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
                      <span>Rates & History</span>
                    </button>
                    {!isReadOnly && (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditProduct(p)}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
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
                            {p.status === 'ACTIVE' ? 'Deactivate' : 'Reactivate'}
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
