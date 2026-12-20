import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  Phone,
  RotateCcw,
  ShieldCheck,
  UserX,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { routeApi } from '../../services/routeApi';
import { shopEmployeeApi } from '../../services/shopEmployeeApi';
import type { DeliveryShift, EmployeePermissions } from '../../types/api';
import {
  DEFAULT_EMPLOYEE_PERMISSIONS,
  deriveClientEmployeeResponsibility,
  EMPLOYEE_FINANCIAL_PERMISSION_KEYS,
  hasAtLeastOneOperationalTrack,
  HOME_DELIVERY_PERMISSION_KEYS,
  normalizeClientEmployeePermissions,
  POS_PERMISSION_KEYS,
  STORE_PICKUP_PERMISSION_KEYS,
  toggleClientOperationalTrack,
} from '../../utils/employeePermissions';
import {
  buildTelHref,
  formatIstDate,
  formatMobileDisplay,
} from '../../utils/formatters';
import { EmployeeLeaveTab } from './EmployeeLeaveTab';

type EmpTab = 'profile' | 'customers' | 'leaves' | 'history';

export function EmployeeDetailPage() {
  const { t } = useTranslation(['shop', 'common']);
  const { id } = useParams<{ id: string }>();
  const { subscriptionState, moduleEntitlements: authModuleEntitlements } =
    useAuth();
  const isReadOnly = subscriptionState?.isReadOnly ?? false;
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<EmpTab>('profile');
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [profileForm, setProfileForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    whatsappNumber: '',
    locality: '',
    address: '',
    preferredShift: 'MORNING' as DeliveryShift,
    joiningDate: '',
    notes: '',
    assignedRouteIds: [] as string[],
  });

  const [perms, setPerms] = useState<EmployeePermissions>({
    ...DEFAULT_EMPLOYEE_PERMISSIONS,
  });
  const currentResponsibility = deriveClientEmployeeResponsibility(perms);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetGenerate, setResetGenerate] = useState(true);
  const [resetCustomPassword, setResetCustomPassword] = useState('');
  const [generatedResetPw, setGeneratedResetPw] = useState<string | null>(null);
  const [copiedPw, setCopiedPw] = useState(false);

  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivateReason, setDeactivateReason] = useState('');
  const [reassignmentAction, setReassignmentAction] = useState<
    'REASSIGN' | 'UNASSIGN'
  >('UNASSIGN');
  const [targetEmployeeId, setTargetEmployeeId] = useState('');

  const detailQuery = useQuery({
    queryKey: ['shop-employee-detail', id],
    queryFn: () => shopEmployeeApi.getDetail(id!),
    enabled: Boolean(id),
  });

  const allEmployeesQuery = useQuery({
    queryKey: ['shop-employees', 'ACTIVE', 'for-reassign'],
    queryFn: () => shopEmployeeApi.list({ status: 'ACTIVE', limit: 100 }),
  });

  const routesQuery = useQuery({
    queryKey: ['shop-routes', 'ACTIVE'],
    queryFn: () => routeApi.list('ACTIVE'),
  });

  const customersQuery = useQuery({
    queryKey: ['shop-employee-customers', id],
    queryFn: () => shopEmployeeApi.getCustomers(id!),
    enabled: Boolean(id) && tab === 'customers',
  });

  const historyQuery = useQuery({
    queryKey: ['shop-employee-history', id],
    queryFn: () => shopEmployeeApi.getHistory(id!),
    enabled: Boolean(id) && tab === 'history',
  });

  useEffect(() => {
    const emp = detailQuery.data?.employee;
    if (!emp) return;
    setProfileForm({
      fullName: emp.fullName,
      mobile: emp.mobile,
      email: emp.email ?? '',
      whatsappNumber: emp.whatsappNumber ?? '',
      locality: emp.locality ?? '',
      address: emp.address ?? '',
      preferredShift: emp.preferredShift,
      joiningDate: emp.joiningDate,
      notes: emp.notes ?? '',
      assignedRouteIds: emp.assignedRouteIds ?? [],
    });
    setPerms(normalizeClientEmployeePermissions(emp.permissions));
  }, [detailQuery.data]);

  const updateProfileMutation = useMutation({
    mutationFn: () =>
      shopEmployeeApi.update(id!, {
        fullName: profileForm.fullName.trim(),
        mobile: profileForm.mobile.trim(),
        email: profileForm.email.trim() || null,
        whatsappNumber: profileForm.whatsappNumber.trim() || null,
        locality: profileForm.locality.trim() || null,
        address: profileForm.address.trim() || null,
        preferredShift: profileForm.preferredShift,
        joiningDate: profileForm.joiningDate,
        notes: profileForm.notes.trim() || null,
        assignedRouteIds: profileForm.assignedRouteIds,
      }),
    onSuccess: async () => {
      setBanner({
        type: 'success',
        text: t('shop:staff.detail.profile.updateSuccess'),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['shop-employee-detail', id] }),
        queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
      ]);
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:staff.detail.profile.updateError'),
      });
    },
  });

  const updatePermsMutation = useMutation({
    mutationFn: () =>
      shopEmployeeApi.updatePermissions(id!, {
        ...perms,
        operationalResponsibility: currentResponsibility,
      }),
    onSuccess: async () => {
      setBanner({
        type: 'success',
        text: t('shop:staff.detail.permissions.updateSuccess'),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['shop-employee-detail', id] }),
        queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
        queryClient.invalidateQueries({
          queryKey: ['shop-employee-history', id],
        }),
      ]);
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:staff.detail.permissions.updateError'),
      });
    },
  });

  const resetPwMutation = useMutation({
    mutationFn: () =>
      shopEmployeeApi.resetPassword(id!, {
        generateTempPassword: resetGenerate,
        temporaryPassword: resetGenerate ? undefined : resetCustomPassword,
      }),
    onSuccess: (res) => {
      setResetModalOpen(false);
      setResetCustomPassword('');
      if (res.temporaryPassword) {
        setGeneratedResetPw(res.temporaryPassword);
      } else {
        setBanner({ type: 'success', text: res.message });
      }
      void queryClient.invalidateQueries({
        queryKey: ['shop-employee-detail', id],
      });
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:staff.detail.resetModal.resetError'),
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (payload: {
      status: 'ACTIVE' | 'INACTIVE';
      reason?: string;
      reassignmentAction?: 'REASSIGN' | 'UNASSIGN';
      targetEmployeeId?: string;
    }) => shopEmployeeApi.updateStatus(id!, payload),
    onSuccess: async (res) => {
      setDeactivateOpen(false);
      setBanner({
        type: 'success',
        text:
          res.employee.status === 'INACTIVE'
            ? `${t('shop:staff.detail.deactivateModal.deactivatedSuccess')}${
                res.reassignedCustomersCount > 0
                  ? t(
                      'shop:staff.detail.deactivateModal.reassignedCountSuffix',
                      { count: res.reassignedCustomersCount }
                    )
                  : ''
              }`
            : t('shop:staff.detail.deactivateModal.reactivatedSuccess'),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['shop-employee-detail', id] }),
        queryClient.invalidateQueries({ queryKey: ['shop-employees'] }),
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['shop-subscription'] }),
        queryClient.invalidateQueries({
          queryKey: ['shop-employee-history', id],
        }),
      ]);
    },
    onError: (err) => {
      setBanner({
        type: 'error',
        text:
          err instanceof ApiClientError
            ? err.message
            : t('shop:staff.detail.deactivateModal.statusError'),
      });
    },
  });

  const emp = detailQuery.data?.employee;
  const account = detailQuery.data?.account;
  const assignedCustomersCount = detailQuery.data?.assignedCustomersCount ?? 0;
  const effectiveEntitlements =
    detailQuery.data?.moduleEntitlements ?? authModuleEntitlements;
  const canDelivery = effectiveEntitlements
    ? effectiveEntitlements.canUseHomeDelivery
    : true;
  const canPickup = effectiveEntitlements
    ? effectiveEntitlements.canUseStorePickup
    : false;
  const canPos = effectiveEntitlements ? effectiveEntitlements.canUsePos : false;
  const otherActiveEmployees = (allEmployeesQuery.data?.items ?? []).filter(
    (e) => e._id !== id && e.status === 'ACTIVE'
  );
  const telHref = buildTelHref(emp?.mobile);

  const handleDeactivateSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      assignedCustomersCount > 0 &&
      reassignmentAction === 'REASSIGN' &&
      !targetEmployeeId
    ) {
      setBanner({
        type: 'error',
        text: t('shop:staff.detail.deactivateModal.selectReplacementError'),
      });
      return;
    }
    statusMutation.mutate({
      status: 'INACTIVE',
      reason: deactivateReason.trim() || undefined,
      reassignmentAction:
        assignedCustomersCount > 0 ? reassignmentAction : undefined,
      targetEmployeeId:
        assignedCustomersCount > 0 && reassignmentAction === 'REASSIGN'
          ? targetEmployeeId
          : undefined,
    });
  };

  return (
    <AppShell title={emp?.fullName ?? t('shop:staff.detail.defaultTitle')}>
      <div className="space-y-5">
        <Link
          to="/shop/employees"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t('shop:staff.detail.backToEmployees')}</span>
        </Link>

        {detailQuery.isLoading && (
          <LoadingState label={t('shop:staff.detail.loading')} />
        )}

        {detailQuery.isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {detailQuery.error instanceof Error
              ? detailQuery.error.message
              : t('shop:staff.detail.loadError')}
          </div>
        )}

        {banner && (
          <div
            className={`rounded-2xl border p-3.5 text-xs font-medium flex items-center justify-between ${
              banner.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
            role="status"
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {emp && (
          <>
            {/* Header */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-slate-500">
                    {emp.employeeCode} ·{' '}
                    {t('shop:staff.detail.joinedLabel', {
                      date: emp.joiningDate,
                    })}
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">
                    {emp.fullName}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    <span className="font-mono">
                      {formatMobileDisplay(emp.mobile)}
                    </span>{' '}
                    · {t('shop:staff.detail.assignedCustomersLabel')}{' '}
                    <strong className="font-mono text-slate-900">
                      {assignedCustomersCount}
                    </strong>
                    {account?.lastLoginAt
                      ? t('shop:staff.detail.lastLoginLabel', {
                          date: formatIstDate(account.lastLoginAt, true),
                        })
                      : t('shop:staff.detail.neverLoggedIn')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <StatusText status={emp.status} />
                  {telHref && (
                    <a
                      href={telHref}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>{t('common:actions.call')}</span>
                    </a>
                  )}
                  {!isReadOnly && (
                    <>
                      <button
                        type="button"
                        onClick={() => setResetModalOpen(true)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>{t('shop:staff.detail.resetPassword')}</span>
                      </button>

                      {emp.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => setDeactivateOpen(true)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <UserX className="h-3.5 w-3.5" />
                          <span>{t('shop:staff.detail.deactivate')}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({ status: 'ACTIVE' })
                          }
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>
                            {t('shop:staff.detail.reactivateEmployee')}
                          </span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </section>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
              {(
                [
                  ['profile', t('shop:staff.detail.tabs.profile')],
                  [
                    'customers',
                    t('shop:staff.detail.tabs.customers', {
                      count: assignedCustomersCount,
                    }),
                  ],
                  ['leaves', t('shop:staff.detail.tabs.leaves')],
                  ['history', t('shop:staff.detail.tabs.history')],
                ] as Array<[EmpTab, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    tab === key
                      ? 'bg-teal-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'profile' && (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateProfileMutation.mutate();
                  }}
                  className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
                >
                  <h3 className="text-sm font-semibold text-slate-900">
                    {t('shop:staff.detail.profile.heading')}
                  </h3>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:staff.detail.profile.fullName')}
                      </label>
                      <input
                        type="text"
                        required
                        disabled={isReadOnly}
                        value={profileForm.fullName}
                        onChange={(e) =>
                          setProfileForm((f) => ({
                            ...f,
                            fullName: e.target.value,
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:staff.detail.profile.loginMobile')}
                      </label>
                      <input
                        type="tel"
                        required
                        disabled={isReadOnly}
                        value={profileForm.mobile}
                        onChange={(e) =>
                          setProfileForm((f) => ({
                            ...f,
                            mobile: e.target.value,
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:staff.detail.profile.preferredShift')}
                      </label>
                      <select
                        disabled={isReadOnly}
                        value={profileForm.preferredShift}
                        onChange={(e) =>
                          setProfileForm((f) => ({
                            ...f,
                            preferredShift: e.target.value as DeliveryShift,
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-50"
                      >
                        <option value="MORNING">
                          {t('shop:staff.shifts.MORNING')}
                        </option>
                        <option value="EVENING">
                          {t('shop:staff.shifts.EVENING')}
                        </option>
                        <option value="BOTH">
                          {t('shop:staff.shifts.BOTH_SHORT')}
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:staff.detail.profile.joiningDate')}
                      </label>
                      <input
                        type="date"
                        disabled={isReadOnly}
                        value={profileForm.joiningDate}
                        onChange={(e) =>
                          setProfileForm((f) => ({
                            ...f,
                            joiningDate: e.target.value,
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:staff.detail.profile.whatsapp')}
                      </label>
                      <input
                        type="tel"
                        disabled={isReadOnly}
                        value={profileForm.whatsappNumber}
                        onChange={(e) =>
                          setProfileForm((f) => ({
                            ...f,
                            whatsappNumber: e.target.value,
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:staff.detail.profile.email')}
                      </label>
                      <input
                        type="email"
                        disabled={isReadOnly}
                        value={profileForm.email}
                        onChange={(e) =>
                          setProfileForm((f) => ({
                            ...f,
                            email: e.target.value,
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {t('shop:staff.detail.profile.address')}
                      </label>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={profileForm.address}
                        onChange={(e) =>
                          setProfileForm((f) => ({
                            ...f,
                            address: e.target.value,
                          }))
                        }
                        className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs font-medium text-slate-700 mb-1.5">
                        {t('shop:staff.detail.profile.assignedRoutes')}
                      </p>
                      {(!perms.canHandleHomeDelivery || !canDelivery) && (
                        <p className="text-xs text-slate-500 mb-2">
                          {t('shop:staff.routeNotRequiredNonDelivery')}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {(routesQuery.data ?? []).map((r) => {
                          const checked = profileForm.assignedRouteIds.includes(
                            r._id
                          );
                          return (
                            <label
                              key={r._id}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                disabled={isReadOnly}
                                checked={checked}
                                onChange={(e) =>
                                  setProfileForm((f) => ({
                                    ...f,
                                    assignedRouteIds: e.target.checked
                                      ? [...f.assignedRouteIds, r._id]
                                      : f.assignedRouteIds.filter(
                                          (x) => x !== r._id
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
                  </div>
                  {!isReadOnly && (
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={updateProfileMutation.isPending}
                        className="min-h-[42px] rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                      >
                        {updateProfileMutation.isPending
                          ? t('common:actions.saving')
                          : t('shop:staff.detail.profile.saveProfile')}
                      </button>
                    </div>
                  )}
                </form>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!hasAtLeastOneOperationalTrack(perms)) {
                      setBanner({
                        type: 'error',
                        text: t('shop:staff.atLeastOneTrackError'),
                      });
                      return;
                    }
                    updatePermsMutation.mutate();
                  }}
                  className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4 h-fit"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-teal-700" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      {t('shop:staff.detail.permissions.heading')}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500">
                    {t('shop:staff.detail.permissions.description')}
                  </p>
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900">
                        {t('shop:staff.responsibilityHeading')}
                      </p>
                      <span className="text-[11px] font-medium text-teal-800">
                        {hasAtLeastOneOperationalTrack(perms)
                          ? t(
                              `shop:staff.responsibilities.${currentResponsibility}`
                            )
                          : t('shop:staff.noTrackSelected')}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {(
                        [
                          {
                            track: 'delivery' as const,
                            checked: perms.canHandleHomeDelivery,
                            entitled: canDelivery,
                            status:
                              effectiveEntitlements?.modules.DELIVERY
                                .entitlementStatus ?? 'ACTIVE',
                            label: t('shop:staff.tracks.homeDelivery'),
                          },
                          {
                            track: 'pickup' as const,
                            checked: perms.canHandleStorePickup,
                            entitled: canPickup,
                            status:
                              effectiveEntitlements?.modules.PICKUP
                                .entitlementStatus ?? 'NOT_ENTITLED',
                            label: t('shop:staff.tracks.storePickup'),
                          },
                          {
                            track: 'pos' as const,
                            checked: perms.canHandlePosSales,
                            entitled: canPos,
                            status:
                              effectiveEntitlements?.modules.POS
                                .entitlementStatus ?? 'NOT_ENTITLED',
                            label: t('shop:staff.tracks.posSales'),
                          },
                        ] as const
                      ).map((item) => {
                        const preservedWhileBlocked =
                          item.checked && !item.entitled;
                        const inputDisabled =
                          isReadOnly || (!item.entitled && !item.checked);
                        return (
                          <label
                            key={item.track}
                            className={`flex min-h-[42px] items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-xs transition-colors ${
                              inputDisabled
                                ? 'cursor-not-allowed opacity-60'
                                : 'cursor-pointer'
                            } ${
                              preservedWhileBlocked
                                ? 'border-amber-300 bg-amber-50/70 text-amber-950 font-semibold'
                                : item.checked
                                ? 'border-teal-700 bg-teal-50 text-teal-900 font-semibold'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                disabled={inputDisabled}
                                checked={item.checked}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setPerms((p) =>
                                    toggleClientOperationalTrack(
                                      p,
                                      item.track,
                                      checked
                                    )
                                  );
                                }}
                                className="h-4 w-4 rounded text-teal-700"
                              />
                              <span>{item.label}</span>
                            </span>
                            {preservedWhileBlocked ? (
                              <span className="text-[10px] font-medium text-amber-800">
                                {t('shop:staff.modules.preservedBlockedTag', {
                                  status: t(
                                    `shop:modules.statuses.${item.status}`
                                  ),
                                })}
                              </span>
                            ) : !item.entitled ? (
                              <span className="text-[10px] font-normal text-slate-500">
                                {t('shop:staff.modules.notEntitledHint')}
                              </span>
                            ) : null}
                          </label>
                        );
                      })}
                    </div>
                    {((perms.canHandleHomeDelivery && !canDelivery) ||
                      (perms.canHandleStorePickup && !canPickup) ||
                      (perms.canHandlePosSales && !canPos)) && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                        {t('shop:staff.modules.preservedNotice')}
                      </div>
                    )}
                  </div>

                  {perms.canHandleHomeDelivery && (
                    <div className="space-y-2 text-xs">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {t('shop:staff.permissionGroups.homeDelivery')}
                      </p>
                      {HOME_DELIVERY_PERMISSION_KEYS.map((key) => (
                        <label
                          key={key}
                          className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            disabled={isReadOnly}
                            checked={perms[key]}
                            onChange={(e) =>
                              setPerms((p) => ({
                                ...p,
                                [key]: e.target.checked,
                              }))
                            }
                            className="mt-0.5 h-4 w-4 rounded text-teal-700"
                          />
                          <span className="font-medium text-slate-800">
                            {t(`shop:staff.detail.permissions.items.${key}`)}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}

                  {perms.canHandleStorePickup && (
                    <div className="space-y-2 text-xs">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {t('shop:staff.permissionGroups.storePickup')}
                      </p>
                      {STORE_PICKUP_PERMISSION_KEYS.map((key) => (
                        <label
                          key={key}
                          className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            disabled={isReadOnly}
                            checked={perms[key]}
                            onChange={(e) =>
                              setPerms((p) => ({
                                ...p,
                                [key]: e.target.checked,
                              }))
                            }
                            className="mt-0.5 h-4 w-4 rounded text-teal-700"
                          />
                          <span className="font-medium text-slate-800">
                            {t(`shop:staff.detail.permissions.items.${key}`)}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}

                  {perms.canHandlePosSales && (
                    <div className="space-y-2 text-xs">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {t('shop:staff.permissionGroups.posSales')}
                      </p>
                      {POS_PERMISSION_KEYS.map((key) => (
                        <label
                          key={key}
                          className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            disabled={isReadOnly}
                            checked={perms[key]}
                            onChange={(e) =>
                              setPerms((p) => ({
                                ...p,
                                [key]: e.target.checked,
                              }))
                            }
                            className="mt-0.5 h-4 w-4 rounded text-teal-700"
                          />
                          <span className="font-medium text-slate-800">
                            {t(`shop:staff.detail.permissions.items.${key}`)}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2 text-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {t('shop:staff.permissionGroups.financial')}
                    </p>
                    {EMPLOYEE_FINANCIAL_PERMISSION_KEYS.map((key) => (
                      <label
                        key={key}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          disabled={isReadOnly}
                          checked={perms[key]}
                          onChange={(e) =>
                            setPerms((p) => ({
                              ...p,
                              [key]: e.target.checked,
                            }))
                          }
                          className="mt-0.5 h-4 w-4 rounded text-teal-700"
                        />
                        <span className="font-medium text-slate-800">
                          {t(`shop:staff.detail.permissions.items.${key}`)}
                        </span>
                      </label>
                    ))}
                  </div>
                  {!isReadOnly && (
                    <button
                      type="submit"
                      disabled={updatePermsMutation.isPending}
                      className="min-h-[42px] w-full rounded-xl border border-teal-700 px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer"
                    >
                      {updatePermsMutation.isPending
                        ? t('shop:staff.detail.permissions.updating')
                        : t('shop:staff.detail.permissions.savePermissions')}
                    </button>
                  )}
                </form>
              </div>
            )}

            {tab === 'customers' && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  {t('shop:staff.detail.customersTab.heading', {
                    name: emp.fullName,
                  })}
                </h3>
                {customersQuery.isLoading ? (
                  <LoadingState
                    label={t('shop:staff.detail.customersTab.loading')}
                  />
                ) : (customersQuery.data?.customers.length ?? 0) === 0 ? (
                  <p className="text-xs text-slate-500">
                    {t('shop:staff.detail.customersTab.empty')}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {customersQuery.data!.customers.map((c) => (
                      <Link
                        key={c._id}
                        to={`/shop/customers/${c._id}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs hover:bg-slate-50"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            <span className="font-mono text-slate-500">
                              {c.customerCode}
                            </span>{' '}
                            · {c.fullName}
                          </p>
                          <p className="text-slate-600 mt-0.5">
                            {c.addressLine1}
                            {c.locality ? `, ${c.locality}` : ''}
                          </p>
                        </div>
                        <StatusText status={c.status} />
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'history' && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  {t('shop:staff.detail.historyTab.heading')}
                </h3>
                {historyQuery.isLoading ? (
                  <LoadingState
                    label={t('shop:staff.detail.historyTab.loading')}
                  />
                ) : (
                  <div className="space-y-2.5 text-xs">
                    {(historyQuery.data?.auditLogs ?? []).map((log) => (
                      <div
                        key={log._id}
                        className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-slate-900">
                          {log.action}
                        </span>
                        <span className="font-mono text-slate-500">
                          {formatIstDate(log.createdAt, true)}
                        </span>
                      </div>
                    ))}
                    {(historyQuery.data?.assignmentEvents ?? []).map((ev) => (
                      <div
                        key={ev._id}
                        className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2"
                      >
                        <span>
                          {t('shop:staff.detail.historyTab.reassignmentLabel', {
                            reason:
                              ev.reason ||
                              t('shop:staff.detail.historyTab.transferFallback'),
                          })}
                        </span>
                        <span className="font-mono text-slate-500">
                          {ev.effectiveDate}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'leaves' && (
              <EmployeeLeaveTab
                employee={emp}
                otherActiveEmployees={otherActiveEmployees}
                routes={routesQuery.data ?? []}
                isReadOnly={isReadOnly}
              />
            )}
          </>
        )}
      </div>

      {/* Deactivate Employee Modal */}
      {deactivateOpen && emp && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                {t('shop:staff.detail.deactivateModal.title', {
                  name: emp.fullName,
                })}
              </h2>
              <button
                type="button"
                onClick={() => setDeactivateOpen(false)}
                aria-label={t('common:actions.close')}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleDeactivateSubmit} className="p-5 space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-1.5">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                  <p className="font-semibold">
                    {t('shop:staff.detail.deactivateModal.warningTitle')}
                  </p>
                </div>
                <p>{t('shop:staff.detail.deactivateModal.warningBody')}</p>
              </div>

              {assignedCustomersCount > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3 text-xs">
                  <p className="font-semibold text-slate-900">
                    {t('shop:staff.detail.deactivateModal.hasCustomersPrompt', {
                      count: assignedCustomersCount,
                    })}
                  </p>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="reassignChoice"
                      checked={reassignmentAction === 'REASSIGN'}
                      onChange={() => setReassignmentAction('REASSIGN')}
                      className="text-teal-700"
                    />
                    <span>
                      {t('shop:staff.detail.deactivateModal.reassignOption')}
                    </span>
                  </label>
                  {reassignmentAction === 'REASSIGN' && (
                    <select
                      required
                      value={targetEmployeeId}
                      onChange={(e) => setTargetEmployeeId(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    >
                      <option value="">
                        {t(
                          'shop:staff.detail.deactivateModal.selectReplacementPlaceholder'
                        )}
                      </option>
                      {otherActiveEmployees.map((other) => (
                        <option key={other._id} value={other._id}>
                          {other.employeeCode} · {other.fullName}
                        </option>
                      ))}
                    </select>
                  )}
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="reassignChoice"
                      checked={reassignmentAction === 'UNASSIGN'}
                      onChange={() => setReassignmentAction('UNASSIGN')}
                      className="text-teal-700"
                    />
                    <span>
                      {t('shop:staff.detail.deactivateModal.unassignOption')}
                    </span>
                  </label>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('shop:staff.detail.deactivateModal.reasonLabel')}
                </label>
                <input
                  type="text"
                  value={deactivateReason}
                  onChange={(e) => setDeactivateReason(e.target.value)}
                  placeholder={t(
                    'shop:staff.detail.deactivateModal.reasonPlaceholder'
                  )}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setDeactivateOpen(false)}
                  className="min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  {t('common:actions.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={statusMutation.isPending}
                  className="min-h-[42px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
                >
                  {statusMutation.isPending
                    ? t('shop:staff.detail.deactivateModal.deactivating')
                    : t('shop:staff.detail.deactivateModal.confirmDeactivate')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              {t('shop:staff.detail.resetModal.title')}
            </h2>
            <p className="text-xs text-slate-600">
              {t('shop:staff.detail.resetModal.subtitle')}
            </p>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={resetGenerate}
                onChange={(e) => setResetGenerate(e.target.checked)}
                className="h-4 w-4 rounded text-teal-700"
              />
              <span>
                {t('shop:staff.detail.resetModal.autoGenerateLabel')}
              </span>
            </label>
            {!resetGenerate && (
              <input
                type="password"
                minLength={8}
                value={resetCustomPassword}
                onChange={(e) => setResetCustomPassword(e.target.value)}
                placeholder={t(
                  'shop:staff.detail.resetModal.customPlaceholder'
                )}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="button"
                disabled={resetPwMutation.isPending}
                onClick={() => resetPwMutation.mutate()}
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
              >
                {t('shop:staff.detail.resetModal.resetButton')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* One-time Reset Password Display */}
      {generatedResetPw && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              {t('shop:staff.detail.resetModal.generatedTitle')}
            </h2>
            <p className="text-xs text-slate-600">
              {t('shop:staff.detail.resetModal.generatedSubtitle')}
            </p>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <span className="font-mono text-sm font-bold text-slate-900">
                {generatedResetPw}
              </span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(generatedResetPw);
                  setCopiedPw(true);
                  window.setTimeout(() => setCopiedPw(false), 2000);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                {copiedPw ? (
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
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setGeneratedResetPw(null)}
                className="min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {t('common:actions.done')}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
