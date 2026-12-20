import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  MessageCircle,
  PauseCircle,
  Phone,
  PlayCircle,
  Plus,
  RotateCcw,
  Search,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { customerApi } from '../../services/customerApi';
import { routeApi } from '../../services/routeApi';
import { shopApi } from '../../services/shopApi';
import { shopEmployeeApi } from '../../services/shopEmployeeApi';
import type { CustomerRecord, CustomerStatus } from '../../types/api';
import {
  buildTelHref,
  buildWhatsAppHref,
  formatMobileDisplay,
  formatPaiseToInr,
} from '../../utils/formatters';
import { CustomerCsvImportModal } from './CustomerCsvImportModal';
import { CustomerDeactivateModal } from './CustomerDeactivateModal';
import { CustomerFormModal } from './CustomerFormModal';
import { CustomerReactivateModal } from './CustomerReactivateModal';
import { CustomerRequestsPanel } from './CustomerRequestsPanel';

const STATUS_VALUES: Array<'ALL' | CustomerStatus> = [
  'ALL',
  'ACTIVE',
  'PAUSED',
  'INACTIVE',
];

export function CustomersListPage() {
  const { t } = useTranslation(['shop', 'common']);
  const { subscriptionState } = useAuth();
  const isReadOnly = subscriptionState?.isReadOnly ?? false;
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: 'customers' | 'requests' =
    searchParams.get('tab') === 'requests' ? 'requests' : 'customers';

  const setActiveTab = (tab: 'customers' | 'requests') => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'requests') {
      next.set('tab', 'requests');
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
  };

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CustomerStatus>('ALL');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [routeFilter, setRouteFilter] = useState('');
  const [localityFilter, setLocalityFilter] = useState('');
  const [unassignedOnly, setUnassignedOnly] = useState(
    searchParams.get('unassigned') === '1'
  );
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(searchParams.get('add') === '1');
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(
    null
  );
  const [importOpen, setImportOpen] = useState(
    searchParams.get('import') === '1'
  );
  const [deactivatingCustomer, setDeactivatingCustomer] =
    useState<CustomerRecord | null>(null);
  const [reactivatingCustomer, setReactivatingCustomer] =
    useState<CustomerRecord | null>(null);
  const [assigningCustomer, setAssigningCustomer] =
    useState<CustomerRecord | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [assignEmpId, setAssignEmpId] = useState('');
  const [assignRouteId, setAssignRouteId] = useState('');
  const [assignReason, setAssignReason] = useState('');
  const [actionBanner, setActionBanner] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  // Sync URL action triggers on initial navigation and clear one-shot params
  useEffect(() => {
    const hasAdd = searchParams.get('add') === '1';
    const hasImport = searchParams.get('import') === '1';
    if (hasAdd) setFormOpen(true);
    if (hasImport) setImportOpen(true);
    if (hasAdd || hasImport) {
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      next.delete('import');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Debounce search by 300ms
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const customersQuery = useQuery({
    queryKey: [
      'customers',
      debouncedSearch,
      statusFilter,
      employeeFilter,
      routeFilter,
      localityFilter,
      unassignedOnly,
      page,
    ],
    queryFn: () =>
      customerApi.list({
        search: debouncedSearch || undefined,
        status: statusFilter,
        assignedEmployeeId: employeeFilter || undefined,
        routeId: routeFilter || undefined,
        locality: localityFilter || undefined,
        unassignedOnly,
        page,
        limit: 20,
      }),
  });

  const employeesQuery = useQuery({
    queryKey: ['shop-employees', 'for-select'],
    queryFn: () => shopEmployeeApi.list({ status: 'ALL', limit: 100 }),
  });

  const routesQuery = useQuery({
    queryKey: ['shop-routes', 'ALL'],
    queryFn: () => routeApi.list('ALL'),
  });

  const shopProfileQuery = useQuery({
    queryKey: ['shop-profile'],
    queryFn: () => shopApi.getProfile(),
  });

  const pauseResumeMutation = useMutation({
    mutationFn: ({
      id,
      nextStatus,
    }: {
      id: string;
      nextStatus: 'PAUSED' | 'ACTIVE';
    }) =>
      customerApi.updateStatus(id, {
        status: nextStatus,
        reason:
          nextStatus === 'PAUSED'
            ? 'Temporarily paused by shop owner'
            : 'Service resumed by shop owner',
      }),
    onSuccess: async (updated) => {
      setActionBanner({
        type: 'success',
        text: t('shop:customers.list.statusUpdateSuccess', {
          name: updated.fullName,
          status: t(`common:status.${updated.status}`),
        }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-subscription'] }),
      ]);
    },
    onError: (err) => {
      setActionBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:customers.list.statusUpdateError'),
      });
    },
  });

  const singleAssignMutation = useMutation({
    mutationFn: () => {
      if (!assigningCustomer) throw new Error('No customer selected');
      return customerApi.assign(assigningCustomer._id, {
        assignedEmployeeId: assignEmpId || null,
        routeId: assignRouteId || null,
        reason: assignReason.trim() || undefined,
      });
    },
    onSuccess: async () => {
      setAssigningCustomer(null);
      setActionBanner({
        type: 'success',
        text: t('shop:customers.list.assignSuccess'),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-routes'] }),
      ]);
    },
    onError: (err) => {
      setActionBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:customers.list.assignError'),
      });
    },
  });

  const bulkAssignMutation = useMutation({
    mutationFn: () =>
      customerApi.bulkAssign({
        customerIds: selectedIds,
        assignedEmployeeId: assignEmpId || null,
        routeId: assignRouteId || null,
        reason: assignReason.trim() || 'Bulk customer assignment',
      }),
    onSuccess: async (res) => {
      setBulkModalOpen(false);
      setSelectedIds([]);
      setActionBanner({
        type: 'success',
        text: t('shop:customers.list.bulkAssignSuccess', {
          count: res.updatedCount,
        }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-routes'] }),
      ]);
    },
    onError: (err) => {
      setActionBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:customers.list.bulkAssignError'),
      });
    },
  });

  const handleExportCsv = async () => {
    setActionBanner(null);
    try {
      await customerApi.exportCsv({
        search: debouncedSearch || undefined,
        status: statusFilter,
        assignedEmployeeId: employeeFilter || undefined,
        routeId: routeFilter || undefined,
        locality: localityFilter || undefined,
        unassignedOnly,
      });
    } catch (err) {
      setActionBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:customers.list.exportError'),
      });
    }
  };

  const handleRequestReactivateById = async (customerId: string) => {
    try {
      const detail = await customerApi.getDetail(customerId);
      setFormOpen(false);
      setEditingCustomer(null);
      setReactivatingCustomer(detail.customer);
    } catch {
      setActionBanner({
        type: 'error',
        text: t('shop:customers.list.reactivateLoadError'),
      });
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const employees = employeesQuery.data?.items ?? [];
  const activeEmployees = employees.filter((e) => e.status === 'ACTIVE');
  const routes = routesQuery.data ?? [];
  const activeRoutes = routes.filter((r) => r.status === 'ACTIVE');
  const items = customersQuery.data?.items ?? [];
  const usage = customersQuery.data?.usage;

  const openSingleAssign = (customer: CustomerRecord) => {
    setAssignEmpId(customer.assignedEmployeeId ?? '');
    setAssignRouteId(customer.routeId ?? '');
    setAssignReason('');
    setAssigningCustomer(customer);
  };

  const openBulkAssign = () => {
    setAssignEmpId('');
    setAssignRouteId('');
    setAssignReason('');
    setBulkModalOpen(true);
  };

  return (
    <AppShell title={t('shop:customers.list.title')}>
      <div className="space-y-5">
        {/* Top segmented tabs: Customers | Customer Requests */}
        <div
          className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 gap-1"
          role="tablist"
          aria-label={t('shop:customers.list.title')}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'customers'}
            onClick={() => setActiveTab('customers')}
            className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'customers'
                ? 'bg-teal-700 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t('shop:customerRequests.tabCustomers')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'requests'}
            onClick={() => setActiveTab('requests')}
            className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'requests'
                ? 'bg-teal-700 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t('shop:customerRequests.tabRequests')}
          </button>
        </div>

        {isReadOnly && (
          <div
            className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 flex items-start gap-2.5"
            role="alert"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <p className="font-semibold">
                {t('shop:customers.list.readOnlyTitle', {
                  status: subscriptionState?.effectiveStatus
                    ? t(`common:status.${subscriptionState.effectiveStatus}`)
                    : '',
                })}
              </p>
              <p className="mt-0.5">{t('shop:customers.list.readOnlyBody')}</p>
            </div>
          </div>
        )}

        {activeTab === 'requests' ? (
          <CustomerRequestsPanel isReadOnly={isReadOnly} />
        ) : (
        <>
        {/* Top Header + Actions + Capacity */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {t('shop:customers.list.directoryTitle')}
              </h2>
              {usage && (
                <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                  {t('shop:customers.list.planCapacity')}{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {usage.activeOrPausedCustomers} / {usage.customerLimit}
                  </span>{' '}
                  {t('shop:customers.list.slotsSummary', {
                    remaining: usage.remainingCustomerSlots,
                  })}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExportCsv()}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4 text-slate-600" />
                <span>{t('shop:customers.list.exportCsv')}</span>
              </button>

              {!isReadOnly && (
                <>
                  <button
                    type="button"
                    onClick={() => setImportOpen(true)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-teal-700" />
                    <span>{t('shop:customers.list.importCsv')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCustomer(null);
                      setFormOpen(true);
                    }}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{t('shop:customers.list.addCustomer')}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Status Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
            {STATUS_VALUES.map((tabValue) => {
              const active = statusFilter === tabValue;
              return (
                <button
                  key={tabValue}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tabValue);
                    setPage(1);
                  }}
                  className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t(`shop:customers.list.tabs.${tabValue}`)}
                </button>
              );
            })}
          </div>

          {/* Search & Filters */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('shop:customers.list.searchPlaceholder')}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <select
              aria-label={t('shop:customers.list.filterEmployeeAria')}
              value={employeeFilter}
              onChange={(e) => {
                setEmployeeFilter(e.target.value);
                setUnassignedOnly(false);
                setPage(1);
              }}
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="">{t('shop:customers.list.allEmployees')}</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.employeeCode} · {emp.fullName}
                </option>
              ))}
            </select>

            <select
              aria-label={t('shop:customers.list.filterRouteAria')}
              value={routeFilter}
              onChange={(e) => {
                setRouteFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="">{t('shop:customers.list.allRoutes')}</option>
              {routes.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.routeCode} · {r.routeName}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <select
                aria-label={t('shop:customers.list.filterLocalityAria')}
                value={localityFilter}
                onChange={(e) => {
                  setLocalityFilter(e.target.value);
                  setPage(1);
                }}
                className="flex-1 min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
              >
                <option value="">{t('shop:customers.list.allLocalities')}</option>
                {(customersQuery.data?.localities ?? []).map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={unassignedOnly}
                onChange={(e) => {
                  setUnassignedOnly(e.target.checked);
                  if (e.target.checked) setEmployeeFilter('');
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-slate-300 text-teal-700"
              />
              <span>{t('shop:customers.list.showUnassignedOnly')}</span>
            </label>

            {selectedIds.length > 0 && !isReadOnly && (
              <div className="flex items-center gap-2 rounded-xl bg-teal-50 border border-teal-200 px-3 py-1.5">
                <span className="text-xs font-semibold text-teal-900">
                  {t('shop:customers.list.selectedCount', {
                    count: selectedIds.length,
                  })}
                </span>
                <button
                  type="button"
                  onClick={openBulkAssign}
                  className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap"
                >
                  {t('shop:customers.list.bulkAssign')}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-xs text-slate-600 hover:text-slate-900 px-1.5 cursor-pointer"
                >
                  {t('shop:customers.list.clearSelection')}
                </button>
              </div>
            )}
          </div>
        </section>

        {actionBanner && (
          <div
            className={`rounded-2xl border p-3.5 text-xs font-medium flex items-center justify-between ${
              actionBanner.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
            role="status"
          >
            <span>{actionBanner.text}</span>
            <button
              type="button"
              onClick={() => setActionBanner(null)}
              className="text-current opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {customersQuery.isLoading && (
          <LoadingState label={t('shop:customers.list.loading')} />
        )}

        {customersQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {customersQuery.error instanceof Error
              ? customersQuery.error.message
              : t('shop:customers.list.loadError')}
          </div>
        )}

        {customersQuery.data && items.length === 0 && (
          <EmptyState
            title={t('shop:customers.list.emptyTitle')}
            description={t('shop:customers.list.emptyDescription')}
            action={
              !isReadOnly ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCustomer(null);
                    setFormOpen(true);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('shop:customers.list.addCustomer')}</span>
                </button>
              ) : undefined
            }
          />
        )}

        {customersQuery.data && items.length > 0 && (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    {!isReadOnly && (
                      <th className="px-3 py-3 w-10">
                        <input
                          type="checkbox"
                          aria-label={t('shop:customers.list.table.selectAllAria')}
                          checked={
                            items.length > 0 &&
                            items.every((c) => selectedIds.includes(c._id))
                          }
                          onChange={(e) =>
                            setSelectedIds(
                              e.target.checked ? items.map((c) => c._id) : []
                            )
                          }
                          className="h-4 w-4 rounded border-slate-300 text-teal-700"
                        />
                      </th>
                    )}
                    <th className="px-4 py-3">{t('shop:customers.list.table.code')}</th>
                    <th className="px-4 py-3">{t('shop:customers.list.table.customer')}</th>
                    <th className="px-4 py-3">{t('shop:customers.list.table.mobile')}</th>
                    <th className="px-4 py-3">{t('shop:customers.list.table.locality')}</th>
                    <th className="px-4 py-3">{t('shop:customers.list.table.assignedEmployee')}</th>
                    <th className="px-4 py-3">{t('shop:customers.list.table.route')}</th>
                    <th className="px-4 py-3">{t('shop:customers.list.table.status')}</th>
                    <th className="px-4 py-3 text-right">{t('shop:customers.list.table.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((c) => {
                    const telHref = buildTelHref(c.mobile);
                    const waHref = buildWhatsAppHref(
                      c.whatsappNumber || c.mobile
                    );
                    return (
                      <tr key={c._id} className="hover:bg-slate-50/70">
                        {!isReadOnly && (
                          <td className="px-3 py-3">
                            <input
                              type="checkbox"
                              aria-label={t(
                                'shop:customers.list.table.selectCustomerAria',
                                { name: c.fullName }
                              )}
                              checked={selectedIds.includes(c._id)}
                              onChange={() => toggleSelect(c._id)}
                              className="h-4 w-4 rounded border-slate-300 text-teal-700"
                            />
                          </td>
                        )}
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                          <Link
                            to={`/shop/customers/${c._id}`}
                            className="hover:text-teal-700 underline-offset-2 hover:underline"
                          >
                            {c.customerCode}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            to={`/shop/customers/${c._id}`}
                            className="font-semibold text-slate-900 hover:text-teal-700"
                          >
                            {c.fullName}
                          </Link>
                          {c.openingBalanceType !== 'NONE' && (
                            <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                              {t('shop:customers.list.table.openingLabel', {
                                amount: formatPaiseToInr(c.openingBalancePaise),
                                type: t(
                                  `shop:customers.balanceType.${c.openingBalanceType}`
                                ),
                              })}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                          {formatMobileDisplay(c.mobile)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {c.locality || c.city}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          {c.assignedEmployee ? (
                            <span>{c.assignedEmployee.fullName}</span>
                          ) : (
                            <span className="text-amber-700 font-medium">
                              {t('shop:customers.list.table.unassigned')}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          {c.route ? c.route.routeName : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <StatusText status={c.status} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              to={`/shop/customers/${c._id}`}
                              title={t('shop:customers.list.table.viewTitle')}
                              aria-label={t(
                                'shop:customers.list.table.viewAria',
                                { name: c.fullName }
                              )}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                            {telHref && (
                              <a
                                href={telHref}
                                title={t('shop:customers.list.table.callTitle')}
                                aria-label={t(
                                  'shop:customers.list.table.callAria',
                                  { name: c.fullName }
                                )}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                              >
                                <Phone className="h-4 w-4" />
                              </a>
                            )}
                            {waHref && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={t(
                                  'shop:customers.list.table.whatsappTitle'
                                )}
                                aria-label={t(
                                  'shop:customers.list.table.whatsappAria',
                                  { name: c.fullName }
                                )}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-50"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </a>
                            )}
                            {!isReadOnly && (
                              <>
                                <button
                                  type="button"
                                  title={t('shop:customers.list.table.editTitle')}
                                  onClick={() => {
                                    setEditingCustomer(c);
                                    setFormOpen(true);
                                  }}
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  title={t(
                                    'shop:customers.list.table.assignTitle'
                                  )}
                                  onClick={() => openSingleAssign(c)}
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-sky-700 hover:bg-sky-50 cursor-pointer"
                                >
                                  <UserCheck className="h-4 w-4" />
                                </button>
                                {c.status === 'ACTIVE' && (
                                  <button
                                    type="button"
                                    title={t(
                                      'shop:customers.list.table.pauseTitle'
                                    )}
                                    onClick={() =>
                                      pauseResumeMutation.mutate({
                                        id: c._id,
                                        nextStatus: 'PAUSED',
                                      })
                                    }
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-amber-700 hover:bg-amber-50 cursor-pointer"
                                  >
                                    <PauseCircle className="h-4 w-4" />
                                  </button>
                                )}
                                {c.status === 'PAUSED' && (
                                  <button
                                    type="button"
                                    title={t(
                                      'shop:customers.list.table.resumeTitle'
                                    )}
                                    onClick={() =>
                                      pauseResumeMutation.mutate({
                                        id: c._id,
                                        nextStatus: 'ACTIVE',
                                      })
                                    }
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                                  >
                                    <PlayCircle className="h-4 w-4" />
                                  </button>
                                )}
                                {c.status !== 'INACTIVE' ? (
                                  <button
                                    type="button"
                                    title={t(
                                      'shop:customers.list.table.deactivateTitle'
                                    )}
                                    onClick={() => setDeactivatingCustomer(c)}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 cursor-pointer"
                                  >
                                    <UserX className="h-4 w-4" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    title={t(
                                      'shop:customers.list.table.reactivateTitle'
                                    )}
                                    onClick={() => setReactivatingCustomer(c)}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-teal-700 hover:bg-teal-50 cursor-pointer"
                                  >
                                    <RotateCcw className="h-4 w-4" />
                                  </button>
                                )}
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

            {/* Mobile Touch Cards */}
            <div className="space-y-3 lg:hidden">
              {items.map((c) => {
                const telHref = buildTelHref(c.mobile);
                const waHref = buildWhatsAppHref(c.whatsappNumber || c.mobile);
                return (
                  <article
                    key={c._id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {!isReadOnly && (
                          <input
                            type="checkbox"
                            aria-label={t(
                              'shop:customers.list.table.selectCustomerAria',
                              { name: c.fullName }
                            )}
                            checked={selectedIds.includes(c._id)}
                            onChange={() => toggleSelect(c._id)}
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700"
                          />
                        )}
                        <div className="min-w-0">
                          <Link
                            to={`/shop/customers/${c._id}`}
                            className="text-sm font-bold text-slate-900 hover:text-teal-700 block truncate"
                          >
                            {c.fullName}
                          </Link>
                          <p className="font-mono text-xs text-slate-500 tabular-nums">
                            {c.customerCode} · {formatMobileDisplay(c.mobile)}
                          </p>
                        </div>
                      </div>
                      <StatusText status={c.status} />
                    </div>

                    <div className="text-xs text-slate-600 space-y-1">
                      <p className="truncate">
                        {c.locality ? `${c.locality} · ` : ''}
                        {c.addressLine1}
                      </p>
                      <p>
                        {t('shop:customers.list.card.staffPrefix')}{' '}
                        <span className="font-medium text-slate-800">
                          {c.assignedEmployee
                            ? c.assignedEmployee.fullName
                            : t('shop:customers.list.table.unassigned')}
                        </span>
                        {c.route ? ` · ${c.route.routeName}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {telHref && (
                        <a
                          href={telHref}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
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
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>{t('common:actions.whatsapp')}</span>
                        </a>
                      )}
                      <Link
                        to={`/shop/customers/${c._id}`}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>{t('common:actions.view')}</span>
                      </Link>
                      {!isReadOnly && (
                        <>
                          <button
                            type="button"
                            onClick={() => openSingleAssign(c)}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>{t('shop:customers.list.card.assign')}</span>
                          </button>
                          {c.status === 'ACTIVE' && (
                            <button
                              type="button"
                              onClick={() =>
                                pauseResumeMutation.mutate({
                                  id: c._id,
                                  nextStatus: 'PAUSED',
                                })
                              }
                              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800 cursor-pointer"
                            >
                              <PauseCircle className="h-3.5 w-3.5" />
                              <span>{t('shop:customers.list.card.pause')}</span>
                            </button>
                          )}
                          {c.status === 'PAUSED' && (
                            <button
                              type="button"
                              onClick={() =>
                                pauseResumeMutation.mutate({
                                  id: c._id,
                                  nextStatus: 'ACTIVE',
                                })
                              }
                              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800 cursor-pointer"
                            >
                              <PlayCircle className="h-3.5 w-3.5" />
                              <span>{t('shop:customers.list.card.resume')}</span>
                            </button>
                          )}
                          {c.status === 'INACTIVE' ? (
                            <button
                              type="button"
                              onClick={() => setReactivatingCustomer(c)}
                              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>{t('shop:customers.list.card.reactivate')}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeactivatingCustomer(c)}
                              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 cursor-pointer"
                            >
                              <UserX className="h-3.5 w-3.5" />
                              <span>{t('shop:customers.list.card.deactivate')}</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination */}
            {customersQuery.data.pagination.totalPages > 1 && (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
                <span className="text-slate-600 tabular-nums">
                  {t('shop:customers.list.pagination.summary', {
                    page: customersQuery.data.pagination.page,
                    totalPages: customersQuery.data.pagination.totalPages,
                    total: customersQuery.data.pagination.total,
                  })}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-[38px] rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    {t('shop:customers.list.pagination.previous')}
                  </button>
                  <button
                    type="button"
                    disabled={page >= customersQuery.data.pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="min-h-[38px] rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    {t('shop:customers.list.pagination.next')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
        </>
        )}
      </div>

      {/* Create / Edit Modal */}
      {formOpen && (
        <CustomerFormModal
          customer={editingCustomer}
          usage={usage}
          employees={employees}
          routes={routes}
          defaultCity={shopProfileQuery.data?.shop.city}
          defaultState={shopProfileQuery.data?.shop.state}
          onClose={() => {
            setFormOpen(false);
            setEditingCustomer(null);
          }}
          onRequestReactivate={(id) => void handleRequestReactivateById(id)}
        />
      )}

      {/* CSV Import Wizard */}
      {importOpen && (
        <CustomerCsvImportModal onClose={() => setImportOpen(false)} />
      )}

      {/* Deactivate Modal */}
      {deactivatingCustomer && (
        <CustomerDeactivateModal
          customer={deactivatingCustomer}
          onClose={() => setDeactivatingCustomer(null)}
        />
      )}

      {/* Reactivate Modal */}
      {reactivatingCustomer && (
        <CustomerReactivateModal
          customer={reactivatingCustomer}
          usage={usage}
          employees={employees}
          routes={routes}
          onClose={() => setReactivatingCustomer(null)}
        />
      )}

      {/* Single / Bulk Assign Modal */}
      {(assigningCustomer || bulkModalOpen) && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {bulkModalOpen
                  ? t('shop:customers.list.assignModal.bulkTitle', {
                      count: selectedIds.length,
                    })
                  : t('shop:customers.list.assignModal.singleTitle', {
                      name: assigningCustomer?.fullName ?? '',
                    })}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setAssigningCustomer(null);
                  setBulkModalOpen(false);
                }}
                aria-label={t('common:actions.close')}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                if (bulkModalOpen) bulkAssignMutation.mutate();
                else singleAssignMutation.mutate();
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:customers.list.assignModal.deliveryEmployee')}
                </label>
                <select
                  value={assignEmpId}
                  onChange={(e) => setAssignEmpId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">
                    {t('shop:customers.list.assignModal.unassigned')}
                  </option>
                  {activeEmployees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.employeeCode} · {emp.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:customers.list.assignModal.deliveryRoute')}
                </label>
                <select
                  value={assignRouteId}
                  onChange={(e) => setAssignRouteId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">
                    {t('shop:customers.list.assignModal.noRoute')}
                  </option>
                  {activeRoutes.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.routeCode} · {r.routeName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:customers.list.assignModal.noteLabel')}
                </label>
                <input
                  type="text"
                  value={assignReason}
                  onChange={(e) => setAssignReason(e.target.value)}
                  placeholder={t('shop:customers.list.assignModal.notePlaceholder')}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setAssigningCustomer(null);
                    setBulkModalOpen(false);
                  }}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  {t('common:actions.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={
                    singleAssignMutation.isPending ||
                    bulkAssignMutation.isPending
                  }
                  className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
                >
                  {t('shop:customers.list.assignModal.saveAssignment')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
