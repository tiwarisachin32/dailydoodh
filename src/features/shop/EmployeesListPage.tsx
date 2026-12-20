import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  KeyRound,
  Phone,
  Plus,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { routeApi } from '../../services/routeApi';
import { shopEmployeeApi } from '../../services/shopEmployeeApi';
import type {
  DeliveryShift,
  EmployeePermissions,
  EmployeeProfileStatus,
  EmployeeResponsibilityMode,
} from '../../types/api';
import {
  deriveClientEmployeeResponsibility,
  EMPLOYEE_FINANCIAL_PERMISSION_KEYS,
  getDefaultPermissionsForEntitledModules,
  getSelectableOperationalModes,
  hasAtLeastOneOperationalTrack,
  HOME_DELIVERY_PERMISSION_KEYS,
  POS_PERMISSION_KEYS,
  STORE_PICKUP_PERMISSION_KEYS,
  toggleClientOperationalTrack,
} from '../../utils/employeePermissions';
import {
  buildTelHref,
  formatMobileDisplay,
  getTodayIstIsoDate,
} from '../../utils/formatters';

export function EmployeesListPage() {
  const { t } = useTranslation(['shop', 'common']);
  const { subscriptionState, moduleEntitlements: authModuleEntitlements } =
    useAuth();
  const isReadOnly = subscriptionState?.isReadOnly ?? false;
  const queryClient = useQueryClient();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | EmployeeProfileStatus
  >('ALL');
  const [shiftFilter, setShiftFilter] = useState<'ALL' | DeliveryShift>('ALL');
  const [responsibilityFilter, setResponsibilityFilter] = useState<
    'ALL' | EmployeeResponsibilityMode
  >('ALL');

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [showAdvancedEmployeeFields, setShowAdvancedEmployeeFields] =
    useState(false);
  const [oneTimeCredentials, setOneTimeCredentials] = useState<{
    name: string;
    mobile: string;
    employeeCode: string;
    temporaryPassword: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    whatsappNumber: '',
    locality: '',
    address: '',
    joiningDate: getTodayIstIsoDate(),
    preferredShift: 'MORNING' as DeliveryShift,
    assignedRouteIds: [] as string[],
    notes: '',
    generateTempPassword: true,
    initialPassword: '',
    permissions: getDefaultPermissionsForEntitledModules(authModuleEntitlements),
  });
  const [formError, setFormError] = useState<string | null>(null);
  const selectedResponsibility = deriveClientEmployeeResponsibility(
    form.permissions
  );

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const employeesQuery = useQuery({
    queryKey: [
      'shop-employees',
      debouncedSearch,
      statusFilter,
      shiftFilter,
      responsibilityFilter,
    ],
    queryFn: () =>
      shopEmployeeApi.list({
        search: debouncedSearch || undefined,
        status: statusFilter,
        shift: shiftFilter,
        responsibility: responsibilityFilter,
        limit: 100,
      }),
  });

  const routesQuery = useQuery({
    queryKey: ['shop-routes', 'ACTIVE'],
    queryFn: () => routeApi.list('ACTIVE'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      shopEmployeeApi.create({
        fullName: form.fullName.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim() || null,
        whatsappNumber: form.whatsappNumber.trim() || null,
        locality: form.locality.trim() || null,
        address: form.address.trim() || null,
        joiningDate: form.joiningDate,
        preferredShift: form.preferredShift,
        assignedRouteIds: !form.permissions.canHandleHomeDelivery
          ? []
          : form.assignedRouteIds,
        notes: form.notes.trim() || null,
        operationalResponsibility: selectedResponsibility,
        permissions: form.permissions,
        generateTempPassword: form.generateTempPassword,
        initialPassword: form.generateTempPassword
          ? undefined
          : form.initialPassword,
      }),
    onSuccess: async (res) => {
      setAddModalOpen(false);
      setFormError(null);
      if (res.temporaryPassword) {
        setOneTimeCredentials({
          name: res.employee.fullName,
          mobile: res.employee.mobile,
          employeeCode: res.employee.employeeCode,
          temporaryPassword: res.temporaryPassword,
        });
      }
      setForm({
        fullName: '',
        mobile: '',
        email: '',
        whatsappNumber: '',
        locality: '',
        address: '',
        joiningDate: getTodayIstIsoDate(),
        preferredShift: 'MORNING',
        assignedRouteIds: [],
        notes: '',
        generateTempPassword: true,
        initialPassword: '',
        permissions: getDefaultPermissionsForEntitledModules(
          effectiveEntitlements
        ),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-subscription'] }),
      ]);
    },
    onError: (err) => {
      setFormError(
        err instanceof ApiClientError
          ? err.message
          : t('shop:staff.list.addModal.createError')
      );
    },
  });

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!hasAtLeastOneOperationalTrack(form.permissions)) {
      setFormError(t('shop:staff.atLeastOneTrackError'));
      return;
    }
    if (!form.generateTempPassword && form.initialPassword.length < 8) {
      setFormError(t('shop:staff.list.addModal.passwordMinLengthError'));
      return;
    }
    createMutation.mutate();
  };

  const handleExport = async () => {
    setBannerError(null);
    try {
      await shopEmployeeApi.exportCsv();
    } catch (err) {
      setBannerError(
        err instanceof ApiClientError
          ? err.message
          : t('shop:staff.list.exportError')
      );
    }
  };

  const handleCopyPassword = async () => {
    if (!oneTimeCredentials) return;
    try {
      await navigator.clipboard.writeText(oneTimeCredentials.temporaryPassword);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API fallback ignored cleanly
    }
  };

  const usage = employeesQuery.data?.usage;
  const items = employeesQuery.data?.items ?? [];
  const effectiveEntitlements =
    employeesQuery.data?.moduleEntitlements ?? authModuleEntitlements;
  const canDelivery = effectiveEntitlements
    ? effectiveEntitlements.canUseHomeDelivery
    : true;
  const canPickup = effectiveEntitlements
    ? effectiveEntitlements.canUseStorePickup
    : false;
  const canPos = effectiveEntitlements ? effectiveEntitlements.canUsePos : false;
  const entitledTrackCount = [canDelivery, canPickup, canPos].filter(
    Boolean
  ).length;
  const selectableResponsibilityModes =
    getSelectableOperationalModes(effectiveEntitlements);
  const activeRoutes = routesQuery.data ?? [];
  const atEmployeeLimit =
    usage !== undefined && usage.remainingEmployeeSlots === 0;

  return (
    <AppShell title={t('shop:staff.list.title')}>
      <div className="space-y-5">
        {isReadOnly && (
          <div
            className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950"
            role="alert"
          >
            {t('shop:staff.list.readOnlyBanner')}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {t('shop:staff.list.headerTitle')}
              </h2>
              {usage && (
                <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                  <span className="font-mono font-semibold text-slate-900">
                    {t('shop:staff.list.capacitySummaryPre', {
                      active: usage.activeEmployees,
                      limit: usage.employeeLimit,
                    })}
                  </span>
                  {t('shop:staff.list.capacitySummaryPost', {
                    remaining: usage.remainingEmployeeSlots,
                  })}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4 text-slate-600" />
                <span>{t('shop:staff.list.exportCsv')}</span>
              </button>

              {!isReadOnly && (
                <button
                  type="button"
                  disabled={atEmployeeLimit}
                  onClick={() => {
                    setFormError(null);
                    setShowAdvancedEmployeeFields(false);
                    setForm((f) => ({
                      ...f,
                      permissions: getDefaultPermissionsForEntitledModules(
                        effectiveEntitlements
                      ),
                    }));
                    setAddModalOpen(true);
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('shop:staff.list.addEmployee')}</span>
                </button>
              )}
            </div>
          </div>

          {atEmployeeLimit && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    {t('shop:staff.list.limitReachedTitle', {
                      active: usage.activeEmployees,
                      limit: usage.employeeLimit,
                    })}
                  </p>
                  <p className="mt-0.5">
                    {t('shop:staff.list.limitReachedBody')}
                  </p>
                </div>
              </div>
              <Link
                to="/shop/subscription"
                className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-950 hover:bg-amber-100 whitespace-nowrap"
              >
                {t('shop:staff.list.upgradePlan')}
              </Link>
            </div>
          )}

          {/* Filters */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('shop:staff.list.searchPlaceholder')}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>
            <select
              aria-label={t('shop:staff.list.filterStatusAria')}
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | EmployeeProfileStatus)
              }
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">{t('shop:staff.list.allStatuses')}</option>
              <option value="ACTIVE">{t('common:status.ACTIVE')}</option>
              <option value="INACTIVE">{t('common:status.INACTIVE')}</option>
            </select>
            <select
              aria-label={t('shop:staff.list.filterShiftAria')}
              value={shiftFilter}
              onChange={(e) =>
                setShiftFilter(e.target.value as 'ALL' | DeliveryShift)
              }
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">{t('shop:staff.list.allShifts')}</option>
              <option value="MORNING">{t('shop:staff.shifts.MORNING')}</option>
              <option value="EVENING">{t('shop:staff.shifts.EVENING')}</option>
              <option value="BOTH">{t('shop:staff.shifts.BOTH_SHORT')}</option>
            </select>
            <select
              aria-label={t('shop:staff.list.filterResponsibilityAria')}
              value={responsibilityFilter}
              onChange={(e) =>
                setResponsibilityFilter(
                  e.target.value as 'ALL' | EmployeeResponsibilityMode
                )
              }
              className="min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="ALL">{t('shop:staff.responsibilities.ALL')}</option>
              {selectableResponsibilityModes.map((mode) => (
                <option key={mode} value={mode}>
                  {t(`shop:staff.responsibilities.${mode}`)}
                </option>
              ))}
            </select>
          </div>
        </section>

        {bannerError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
            {bannerError}
          </div>
        )}

        {employeesQuery.isLoading && (
          <LoadingState label={t('shop:staff.list.loading')} />
        )}

        {employeesQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {employeesQuery.error instanceof Error
              ? employeesQuery.error.message
              : t('shop:staff.list.loadError')}
          </div>
        )}

        {employeesQuery.data && items.length === 0 && (
          <EmptyState
            title={t('shop:staff.list.emptyTitle')}
            description={t('shop:staff.list.emptyDescription')}
            action={
              !isReadOnly && !atEmployeeLimit ? (
                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('shop:staff.list.addEmployee')}</span>
                </button>
              ) : undefined
            }
          />
        )}

        {employeesQuery.data && items.length > 0 && (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">
                      {t('shop:staff.list.table.code')}
                    </th>
                    <th className="px-4 py-3">
                      {t('shop:staff.list.table.employeeName')}
                    </th>
                    <th className="px-4 py-3">
                      {t('shop:staff.list.table.mobile')}
                    </th>
                    <th className="px-4 py-3">
                      {t('shop:staff.list.table.shift')}
                    </th>
                    <th className="px-4 py-3">
                      {t('shop:staff.list.table.customers')}
                    </th>
                    <th className="px-4 py-3">
                      {t('shop:staff.list.table.routes')}
                    </th>
                    <th className="px-4 py-3">
                      {t('shop:staff.list.table.joiningDate')}
                    </th>
                    <th className="px-4 py-3">
                      {t('shop:staff.list.table.status')}
                    </th>
                    <th className="px-4 py-3 text-right">
                      {t('shop:staff.list.table.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((emp) => {
                    const telHref = buildTelHref(emp.mobile);
                    const empResponsibility =
                      emp.operationalResponsibility ??
                      deriveClientEmployeeResponsibility(emp.permissions);
                    return (
                      <tr key={emp._id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                          {emp.employeeCode}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            to={`/shop/employees/${emp._id}`}
                            className="font-semibold text-slate-900 hover:text-teal-700"
                          >
                            {emp.fullName}
                          </Link>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {t(`shop:staff.responsibilities.${empResponsibility}`)}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                          {formatMobileDisplay(emp.mobile)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-700">
                          {t(`shop:staff.shifts.${emp.preferredShift}`)}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {emp.assignedCustomerCounts?.total ?? 0}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {(emp.assignedRoutes ?? []).length > 0
                            ? emp.assignedRoutes!
                                .map((r) => r.routeName)
                                .join(', ')
                            : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                          {emp.joiningDate}
                        </td>
                        <td className="px-4 py-3">
                          <StatusText status={emp.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {telHref && (
                              <a
                                href={telHref}
                                title={t('shop:staff.list.table.callTitle')}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                              >
                                <Phone className="h-4 w-4" />
                              </a>
                            )}
                            <Link
                              to={`/shop/employees/${emp._id}`}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>{t('shop:staff.list.table.manage')}</span>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 lg:hidden">
              {items.map((emp) => {
                const telHref = buildTelHref(emp.mobile);
                const empResponsibility =
                  emp.operationalResponsibility ??
                  deriveClientEmployeeResponsibility(emp.permissions);
                return (
                  <article
                    key={emp._id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/shop/employees/${emp._id}`}
                          className="text-sm font-bold text-slate-900 hover:text-teal-700"
                        >
                          {emp.fullName}
                        </Link>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">
                          {emp.employeeCode} · {formatMobileDisplay(emp.mobile)}
                        </p>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          {t(`shop:staff.responsibilities.${empResponsibility}`)}
                        </p>
                      </div>
                      <StatusText status={emp.status} />
                    </div>
                    <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                      <span>
                        {t('shop:staff.list.card.shiftLabel', {
                          shift: t(`shop:staff.shifts.${emp.preferredShift}`),
                        })}
                      </span>
                      <span>
                        {t('shop:staff.list.card.assignedCustomers')}{' '}
                        <strong className="font-mono text-slate-900">
                          {emp.assignedCustomerCounts?.total ?? 0}
                        </strong>
                      </span>
                      <span>
                        {t('shop:staff.list.card.joinedLabel', {
                          date: emp.joiningDate,
                        })}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {telHref && (
                        <a
                          href={telHref}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>{t('common:actions.call')}</span>
                        </a>
                      )}
                      <Link
                        to={`/shop/employees/${emp._id}`}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>{t('shop:staff.list.card.manageEmployee')}</span>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Add Employee Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-employee-title"
        >
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
              <div>
                <h2
                  id="add-employee-title"
                  className="text-base font-semibold text-slate-900"
                >
                  {t('shop:staff.list.addModal.title')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t('shop:staff.list.addModal.subtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label={t('common:actions.close')}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              {formError && (
                <div
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                  role="alert"
                >
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:staff.list.addModal.fullNameLabel')}
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, fullName: e.target.value }))
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:staff.list.addModal.loginMobileLabel')}
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.mobile}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, mobile: e.target.value }))
                    }
                    placeholder={t('shop:staff.list.addModal.mobilePlaceholder')}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('shop:staff.list.addModal.preferredShiftLabel')}
                  </label>
                  <select
                    value={form.preferredShift}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        preferredShift: e.target.value as DeliveryShift,
                      }))
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="MORNING">
                      {t('shop:staff.shifts.MORNING')}
                    </option>
                    <option value="EVENING">
                      {t('shop:staff.shifts.EVENING')}
                    </option>
                    <option value="BOTH">{t('shop:staff.shifts.BOTH')}</option>
                  </select>
                </div>
              </div>

              {/* Operational Responsibility (prominent when multiple tracks are enabled) */}
              {(entitledTrackCount > 1 ||
                !hasAtLeastOneOperationalTrack(form.permissions)) ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">
                      {t('shop:staff.responsibilityHeading')}
                    </p>
                    <span className="text-[11px] font-medium text-teal-800">
                      {hasAtLeastOneOperationalTrack(form.permissions)
                        ? t(`shop:staff.responsibilities.${selectedResponsibility}`)
                        : t('shop:staff.noTrackSelected')}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {(
                      [
                        {
                          track: 'delivery' as const,
                          checked: form.permissions.canHandleHomeDelivery,
                          entitled: canDelivery,
                          label: t('shop:staff.tracks.homeDelivery'),
                        },
                        {
                          track: 'pickup' as const,
                          checked: form.permissions.canHandleStorePickup,
                          entitled: canPickup,
                          label: t('shop:staff.tracks.storePickup'),
                        },
                        {
                          track: 'pos' as const,
                          checked: form.permissions.canHandlePosSales,
                          entitled: canPos,
                          label: t('shop:staff.tracks.posSales'),
                        },
                      ] as const
                    ).map((item) => {
                      const isDisabled = !item.entitled && !item.checked;
                      return (
                        <label
                          key={item.track}
                          className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                            isDisabled
                              ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 opacity-75'
                              : item.checked
                              ? 'cursor-pointer border-teal-700 bg-teal-50 text-teal-900 font-semibold'
                              : 'cursor-pointer border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={isDisabled}
                            checked={item.checked}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setForm((f) => {
                                const nextPermissions =
                                  toggleClientOperationalTrack(
                                    f.permissions,
                                    item.track,
                                    checked
                                  );
                                return {
                                  ...f,
                                  assignedRouteIds:
                                    !nextPermissions.canHandleHomeDelivery
                                      ? []
                                      : f.assignedRouteIds,
                                  permissions: nextPermissions,
                                };
                              });
                            }}
                            className="h-4 w-4 rounded text-teal-700"
                          />
                          <div>
                            <span>{item.label}</span>
                            {!item.entitled && (
                              <p className="text-[10px] font-normal text-slate-500">
                                {t('shop:staff.modules.notEntitledHint')}
                              </p>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                  {(!canDelivery || !canPickup || !canPos) && (
                    <p className="text-[11px] text-slate-500">
                      {t('shop:staff.modules.entitlementGateHint')}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                  <span className="text-slate-600">
                    {t('shop:staff.responsibilityHeading')}
                  </span>
                  <span className="font-semibold text-teal-800">
                    {t(`shop:staff.responsibilities.${selectedResponsibility}`)}
                  </span>
                </div>
              )}

              {/* Routes */}
              {!form.permissions.canHandleHomeDelivery ? (
                <p className="text-xs text-slate-500">
                  {t('shop:staff.routeNotRequiredNonDelivery')}
                </p>
              ) : (
                activeRoutes.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-slate-700 mb-1.5">
                      {t('shop:staff.list.addModal.assignedRoutesLabel')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeRoutes.map((r) => {
                        const checked = form.assignedRouteIds.includes(r._id);
                        return (
                          <label
                            key={r._id}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                setForm((f) => ({
                                  ...f,
                                  assignedRouteIds: e.target.checked
                                    ? [...f.assignedRouteIds, r._id]
                                    : f.assignedRouteIds.filter(
                                        (id) => id !== r._id
                                      ),
                                }))
                              }
                              className="h-3.5 w-3.5 rounded text-teal-700"
                            />
                            <span>
                              {r.routeCode} · {r.routeName}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )
              )}

              {/* Password Mode */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.generateTempPassword}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        generateTempPassword: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded text-teal-700"
                  />
                  <span>
                    {t('shop:staff.list.addModal.autoGenPasswordLabel')}
                  </span>
                </label>

                {!form.generateTempPassword && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t('shop:staff.list.addModal.initialPasswordLabel')}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={form.initialPassword}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          initialPassword: e.target.value,
                        }))
                      }
                      placeholder={t(
                        'shop:staff.list.addModal.initialPasswordPlaceholder'
                      )}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>

              {/* Collapsible Optional Details & Detailed Permissions */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden">
                <button
                  type="button"
                  aria-expanded={showAdvancedEmployeeFields}
                  onClick={() =>
                    setShowAdvancedEmployeeFields((prev) => !prev)
                  }
                  className="flex w-full min-h-[44px] items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100/70 cursor-pointer"
                >
                  <span>
                    {t('shop:staff.list.addModal.advancedToggleLabel')}
                  </span>
                  {showAdvancedEmployeeFields ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                  )}
                </button>

                {showAdvancedEmployeeFields && (
                  <div className="border-t border-slate-200 bg-white p-3.5 space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t('shop:staff.list.addModal.joiningDateLabel')}
                        </label>
                        <input
                          type="date"
                          required
                          value={form.joiningDate}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              joiningDate: e.target.value,
                            }))
                          }
                          className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t('shop:staff.list.addModal.whatsappLabel')}
                        </label>
                        <input
                          type="tel"
                          value={form.whatsappNumber}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              whatsappNumber: e.target.value,
                            }))
                          }
                          placeholder={t(
                            'shop:staff.list.addModal.whatsappPlaceholder'
                          )}
                          className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t('shop:staff.list.addModal.emailLabel')}
                        </label>
                        <input
                          type="email"
                          value={form.email}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, email: e.target.value }))
                          }
                          className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t('shop:staff.list.addModal.localityLabel')}
                        </label>
                        <input
                          type="text"
                          value={form.locality}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, locality: e.target.value }))
                          }
                          className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {t('shop:staff.list.addModal.addressLabel')}
                        </label>
                        <input
                          type="text"
                          value={form.address}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, address: e.target.value }))
                          }
                          className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    {/* Least-Privilege Permissions */}
                    <div className="rounded-xl border border-slate-200 p-3.5 space-y-3">
                      <p className="text-xs font-semibold text-slate-900">
                        {t('shop:staff.list.addModal.permissionsTitle')}
                      </p>

                      {form.permissions.canHandleHomeDelivery && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            {t('shop:staff.permissionGroups.homeDelivery')}
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                            {HOME_DELIVERY_PERMISSION_KEYS.map((key) => (
                              <label
                                key={key}
                                className="flex items-center gap-2 text-slate-700 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={form.permissions[key]}
                                  onChange={(e) =>
                                    setForm((f) => ({
                                      ...f,
                                      permissions: {
                                        ...f.permissions,
                                        [key]: e.target.checked,
                                      },
                                    }))
                                  }
                                  className="h-4 w-4 rounded text-teal-700"
                                />
                                <span>
                                  {t(
                                    `shop:staff.list.addModal.permissions.${key}`
                                  )}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}

                      {form.permissions.canHandleStorePickup && (
                        <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            {t('shop:staff.permissionGroups.storePickup')}
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                            {STORE_PICKUP_PERMISSION_KEYS.map((key) => (
                              <label
                                key={key}
                                className="flex items-center gap-2 text-slate-700 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={form.permissions[key]}
                                  onChange={(e) =>
                                    setForm((f) => ({
                                      ...f,
                                      permissions: {
                                        ...f.permissions,
                                        [key]: e.target.checked,
                                      },
                                    }))
                                  }
                                  className="h-4 w-4 rounded text-teal-700"
                                />
                                <span>
                                  {t(
                                    `shop:staff.list.addModal.permissions.${key}`
                                  )}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}

                      {form.permissions.canHandlePosSales && (
                        <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            {t('shop:staff.permissionGroups.posSales')}
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                            {POS_PERMISSION_KEYS.map((key) => (
                              <label
                                key={key}
                                className="flex items-center gap-2 text-slate-700 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={form.permissions[key]}
                                  onChange={(e) =>
                                    setForm((f) => ({
                                      ...f,
                                      permissions: {
                                        ...f.permissions,
                                        [key]: e.target.checked,
                                      },
                                    }))
                                  }
                                  className="h-4 w-4 rounded text-teal-700"
                                />
                                <span>
                                  {t(
                                    `shop:staff.list.addModal.permissions.${key}`
                                  )}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          {t('shop:staff.permissionGroups.financial')}
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                          {EMPLOYEE_FINANCIAL_PERMISSION_KEYS.map((key) => (
                            <label
                              key={key}
                              className="flex items-center gap-2 text-slate-700 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={form.permissions[key]}
                                onChange={(e) =>
                                  setForm((f) => ({
                                    ...f,
                                    permissions: {
                                      ...f.permissions,
                                      [key]: e.target.checked,
                                    },
                                  }))
                                }
                                className="h-4 w-4 rounded text-teal-700"
                              />
                              <span>
                                {t(
                                  `shop:staff.list.addModal.permissions.${key}`
                                )}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  {t('common:actions.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  {createMutation.isPending
                    ? t('shop:staff.list.addModal.creating')
                    : t('shop:staff.list.addModal.createButton')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* One-Time Generated Password Modal */}
      {oneTimeCredentials && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2.5 text-teal-800">
              <KeyRound className="h-5 w-5" />
              <h2 className="text-base font-semibold">
                {t('shop:staff.list.credentialsModal.title')}
              </h2>
            </div>
            <p className="text-xs text-slate-600">
              {t('shop:staff.list.credentialsModal.bodyBefore')}
              <strong>{oneTimeCredentials.name}</strong> (
              <span className="font-mono">{oneTimeCredentials.employeeCode}</span>
              {t('shop:staff.list.credentialsModal.bodyAfter')}
            </p>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs">
              <div>
                <span className="text-slate-500">
                  {t('shop:staff.list.credentialsModal.loginMobileLabel')}
                </span>
                <span className="font-mono font-semibold text-slate-900">
                  {oneTimeCredentials.mobile}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-slate-500">
                    {t('shop:staff.list.credentialsModal.tempPasswordLabel')}
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {oneTimeCredentials.temporaryPassword}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyPassword()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      <span>
                        {t('shop:staff.list.credentialsModal.copied')}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{t('shop:staff.list.credentialsModal.copy')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setOneTimeCredentials(null)}
                className="min-h-[42px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
              >
                {t('shop:staff.list.credentialsModal.savedButton')}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
