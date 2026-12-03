import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { customerSubscriptionApi } from '../../services/customerSubscriptionApi';
import { productApi } from '../../services/productApi';
import { routeApi } from '../../services/routeApi';
import { shopEmployeeApi } from '../../services/shopEmployeeApi';
import type {
  CustomerSubscriptionStatus,
  SubscriptionDeliveryShift,
  SubscriptionFrequency,
} from '../../types/api';
import {
  formatFrequencyLabel,
  formatQuantityWithUnit,
  formatRatePerUnit,
} from '../../utils/formatters';

export function CustomerSubscriptionsOverviewPage() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [productId, setProductId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [routeId, setRouteId] = useState('');
  const [shift, setShift] = useState<'ALL' | SubscriptionDeliveryShift>('ALL');
  const [frequency, setFrequency] = useState<'ALL' | SubscriptionFrequency>(
    'ALL'
  );
  const [status, setStatus] = useState<'ALL' | CustomerSubscriptionStatus>('ALL');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const productsQuery = useQuery({
    queryKey: ['products', 'overview-filter'],
    queryFn: () => productApi.list({ status: 'ALL', limit: 100 }),
  });

  const employeesQuery = useQuery({
    queryKey: ['shop-employees', 'overview-filter'],
    queryFn: () => shopEmployeeApi.list({ status: 'ALL', limit: 100 }),
  });

  const routesQuery = useQuery({
    queryKey: ['shop-routes', 'ALL'],
    queryFn: () => routeApi.list('ALL'),
  });

  const subsQuery = useQuery({
    queryKey: [
      'shop-subscriptions-overview',
      debouncedSearch,
      productId,
      employeeId,
      routeId,
      shift,
      frequency,
      status,
      page,
    ],
    queryFn: () =>
      customerSubscriptionApi.listOverview({
        search: debouncedSearch || undefined,
        productId: productId || undefined,
        employeeId: employeeId || undefined,
        routeId: routeId || undefined,
        shift,
        frequency,
        status,
        page,
        limit: 30,
      }),
  });

  const items = subsQuery.data?.items ?? [];
  const pagination = subsQuery.data?.pagination;

  return (
    <AppShell title="Customer Milk Subscriptions">
      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              All Customer Subscription Lines
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Filter recurring milk and dairy schedules across customers,
              products, routes, and assigned staff.
            </p>
          </div>
          <Link
            to="/shop/requirements"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
          >
            <span>Daily Forecast</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        {/* Filters */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search customer, code, SUB-..."
                className="w-full min-h-[42px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by product"
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="">All Products</option>
              {(productsQuery.data?.items ?? []).map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.productCode})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by employee"
              value={employeeId}
              onChange={(e) => {
                setEmployeeId(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="">All Employees</option>
              {(employeesQuery.data?.items ?? []).map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.employeeCode} · {emp.fullName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by route"
              value={routeId}
              onChange={(e) => {
                setRouteId(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="">All Routes</option>
              {(routesQuery.data ?? []).map((r) => (
                <option key={r._id} value={r._id}>
                  {r.routeCode} · {r.routeName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by shift"
              value={shift}
              onChange={(e) => {
                setShift(e.target.value as 'ALL' | SubscriptionDeliveryShift);
                setPage(1);
              }}
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">All Shifts</option>
              <option value="MORNING">Morning</option>
              <option value="EVENING">Evening</option>
            </select>

            <select
              aria-label="Filter by frequency"
              value={frequency}
              onChange={(e) => {
                setFrequency(e.target.value as 'ALL' | SubscriptionFrequency);
                setPage(1);
              }}
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">All Frequencies</option>
              <option value="DAILY">Daily</option>
              <option value="ALTERNATE_DAYS">Alternate Days</option>
              <option value="SELECTED_WEEKDAYS">Selected Weekdays</option>
              <option value="WEEKDAYS">Weekdays</option>
              <option value="WEEKENDS">Weekends</option>
              <option value="EVERY_N_DAYS">Every N Days</option>
            </select>

            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as 'ALL' | CustomerSubscriptionStatus);
                setPage(1);
              }}
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PAUSED">Paused</option>
              <option value="STOPPED">Stopped</option>
            </select>
          </div>
        </section>

        {subsQuery.isLoading && (
          <LoadingState label="Loading customer subscriptions" />
        )}

        {subsQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {subsQuery.error instanceof Error
              ? subsQuery.error.message
              : 'Unable to load subscriptions.'}
          </div>
        )}

        {subsQuery.data && items.length === 0 && (
          <EmptyState
            title="No matching subscriptions"
            description="Open a customer profile from Customers to add recurring milk or dairy subscriptions."
            action={
              <Link
                to="/shop/customers"
                className="inline-flex min-h-[44px] items-center rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
              >
                Go to Customers
              </Link>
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
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Qty / Shift</th>
                    <th className="px-4 py-3 font-semibold">Frequency</th>
                    <th className="px-4 py-3 font-semibold">Rate</th>
                    <th className="px-4 py-3 font-semibold">Staff / Route</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">
                      Profile
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((sub) => {
                    const rev = sub.currentRevision;
                    const prod = sub.product;
                    return (
                      <tr key={sub._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <Link
                            to={`/shop/customers/${sub.customerId}`}
                            className="font-semibold text-teal-700 hover:underline"
                          >
                            {sub.customer?.fullName ?? 'Customer'}
                          </Link>
                          <p className="font-mono text-[11px] text-slate-500">
                            {sub.customer?.customerCode ?? ''} ·{' '}
                            {sub.subscriptionCode}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {prod?.name ?? 'Product'}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-slate-800">
                          {rev && prod
                            ? formatQuantityWithUnit(
                                rev.quantityBase,
                                prod.baseUnit,
                                prod.displayUnit
                              )
                            : '—'}{' '}
                          · {sub.deliveryShift}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {rev
                            ? formatFrequencyLabel(
                                rev.frequency,
                                rev.selectedWeekdays,
                                rev.intervalDays
                              )
                            : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-slate-800">
                          {sub.effectiveRate && prod
                            ? formatRatePerUnit(
                                sub.effectiveRate.pricePaise,
                                prod.baseUnit
                              )
                            : 'Not set'}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          <p>
                            {sub.customer?.assignedEmployee?.fullName ??
                              'Unassigned'}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {sub.customer?.route?.routeName ?? 'No route'}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <StatusText status={sub.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/shop/customers/${sub.customerId}`}
                            className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50"
                          >
                            Manage
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="grid grid-cols-1 gap-3 lg:hidden">
              {items.map((sub) => {
                const rev = sub.currentRevision;
                const prod = sub.product;
                return (
                  <article
                    key={sub._id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/shop/customers/${sub.customerId}`}
                          className="text-sm font-bold text-teal-700 hover:underline"
                        >
                          {sub.customer?.fullName ?? 'Customer'}
                        </Link>
                        <p className="font-mono text-xs text-slate-500">
                          {sub.customer?.customerCode ?? ''} ·{' '}
                          {sub.subscriptionCode}
                        </p>
                      </div>
                      <StatusText status={sub.status} />
                    </div>

                    <p className="text-xs font-medium text-slate-900">
                      {prod?.name ?? 'Product'} ·{' '}
                      <span className="font-mono">
                        {rev && prod
                          ? formatQuantityWithUnit(
                              rev.quantityBase,
                              prod.baseUnit,
                              prod.displayUnit
                            )
                          : '—'}
                      </span>{' '}
                      · {sub.deliveryShift}
                    </p>
                    <p className="text-xs text-slate-600">
                      {rev
                        ? formatFrequencyLabel(
                            rev.frequency,
                            rev.selectedWeekdays,
                            rev.intervalDays
                          )
                        : '—'}{' '}
                      ·{' '}
                      {sub.effectiveRate && prod
                        ? formatRatePerUnit(
                            sub.effectiveRate.pricePaise,
                            prod.baseUnit
                          )
                        : 'Rate not set'}
                    </p>

                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="text-slate-500">
                        {sub.customer?.assignedEmployee?.fullName ??
                          'Unassigned'}
                      </span>
                      <Link
                        to={`/shop/customers/${sub.customerId}`}
                        className="font-semibold text-teal-700 hover:underline"
                      >
                        Manage Schedule →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
                <span className="text-slate-600 tabular-nums">
                  Page {pagination.page} of {pagination.totalPages} (
                  {pagination.total} subscriptions)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-[36px] rounded-lg border border-slate-300 px-3 py-1 font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="min-h-[36px] rounded-lg border border-slate-300 px-3 py-1 font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
