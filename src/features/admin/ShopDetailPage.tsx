import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Layers,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { LoadingState } from '../../components/LoadingState';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { adminApi } from '../../services/adminApi';
import { ApiClientError } from '../../services/apiClient';
import type {
  ModuleObligationsReport,
  PlatformModule,
  ResolvedShopModuleEntitlements,
  ShopModuleGrantInput,
  ShopStatus,
} from '../../types/api';
import {
  formatIstDate,
  formatMobileDisplay,
  formatPaiseToInr,
} from '../../utils/formatters';
import {
  ALL_PLATFORM_MODULES,
  getModuleStatusBadgeTone,
  toIstDateInputValue,
} from '../../utils/moduleEntitlements';

interface ModuleEditRow {
  enabled: boolean;
  wasPreviouslyGranted: boolean;
  effectiveFrom: string;
  expiresAt: string;
  isComplimentary: boolean;
  reason: string;
}

type ModuleEditState = Record<PlatformModule, ModuleEditRow>;

function buildModuleEditState(
  entitlements?: ResolvedShopModuleEntitlements
): ModuleEditState {
  const buildRow = (mod: PlatformModule): ModuleEditRow => {
    const state = entitlements?.modules?.[mod];
    const upcoming = state?.upcomingEntitlement;
    const rawEntries = (entitlements?.rawEntitlements ?? []).filter(
      (e) => e.module === mod
    );
    const hasActiveOrUpcoming = Boolean(
      state &&
        (state.entitlementStatus === 'ACTIVE' ||
          state.entitlementStatus === 'UPCOMING')
    );
    const wasPreviouslyGranted =
      hasActiveOrUpcoming || rawEntries.length > 0;
    const effectiveIso = upcoming?.effectiveFrom ?? state?.effectiveFrom ?? null;
    const expiresIso = upcoming
      ? upcoming.expiresAt
      : state?.expiresAt ?? null;

    return {
      enabled: hasActiveOrUpcoming,
      wasPreviouslyGranted,
      effectiveFrom: toIstDateInputValue(effectiveIso),
      expiresAt: toIstDateInputValue(expiresIso),
      isComplimentary: upcoming
        ? upcoming.isComplimentary
        : Boolean(state?.isComplimentary),
      reason: upcoming?.reason ?? state?.reason ?? '',
    };
  };

  return {
    DELIVERY: buildRow('DELIVERY'),
    PICKUP: buildRow('PICKUP'),
    POS: buildRow('POS'),
  };
}

function getBadgeClass(
  tone: 'emerald' | 'sky' | 'amber' | 'red' | 'slate'
): string {
  switch (tone) {
    case 'emerald':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'sky':
      return 'border-sky-200 bg-sky-50 text-sky-800';
    case 'amber':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'red':
      return 'border-red-200 bg-red-50 text-red-800';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-600';
  }
}

export function ShopDetailPage() {
  const { t } = useTranslation(['admin', 'common']);
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-shop', id],
    queryFn: () => adminApi.getShopDetail(id!),
    enabled: Boolean(id),
  });

  const [editForm, setEditForm] = useState({
    shopName: '',
    ownerName: '',
    mobile: '',
    email: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    upiId: '',
  });
  const [tempPassword, setTempPassword] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [subscriptionReason, setSubscriptionReason] = useState('');
  const [moduleEditState, setModuleEditState] = useState<ModuleEditState>(() =>
    buildModuleEditState(undefined)
  );
  const [moduleAuditReason, setModuleAuditReason] = useState('');
  const [pendingObligationsModal, setPendingObligationsModal] = useState<{
    entries: ShopModuleGrantInput[];
    reason: string;
    modulesBeingRestricted: PlatformModule[];
    obligations: ModuleObligationsReport;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (data?.shop) {
      setEditForm({
        shopName: data.shop.shopName,
        ownerName: data.shop.ownerName,
        mobile: data.shop.mobile,
        email: data.shop.email,
        address: data.shop.address,
        city: data.shop.city,
        state: data.shop.state,
        postalCode: data.shop.postalCode,
        upiId: data.shop.upiId ?? '',
      });
    }
    if (data?.subscription?.planId) {
      const pid =
        typeof data.subscription.planId === 'object'
          ? data.subscription.planId._id
          : data.subscription.planId;
      setSelectedPlanId(pid);
    }
    if (data?.moduleEntitlements) {
      setModuleEditState(buildModuleEditState(data.moduleEntitlements));
    }
  }, [data?.shop, data?.subscription?.planId, data?.moduleEntitlements]);

  function invalidateShopQueries() {
    void queryClient.invalidateQueries({ queryKey: ['admin-shop', id] });
    void queryClient.invalidateQueries({ queryKey: ['admin-shops'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-subscriptions'] });
  }

  const updateDetailsMutation = useMutation({
    mutationFn: () =>
      adminApi.updateShop(id!, {
        ...editForm,
        upiId: editForm.upiId.trim() || null,
      }),
    onSuccess: () => {
      invalidateShopQueries();
      setFeedback({
        type: 'success',
        message: t('admin:shopDetail.detailsUpdated'),
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('admin:shopDetail.detailsUpdateError'),
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: ShopStatus) => adminApi.updateShopStatus(id!, status),
    onSuccess: (_shop, status) => {
      invalidateShopQueries();
      setFeedback({
        type: 'success',
        message: t('admin:shopDetail.statusUpdated', {
          status: t(`common:status.${status}`, { defaultValue: status }),
        }),
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('admin:shopDetail.statusUpdateError'),
      });
    },
  });

  const resetAccessMutation = useMutation({
    mutationFn: () => adminApi.resetOwnerAccess(id!, tempPassword),
    onSuccess: () => {
      invalidateShopQueries();
      setTempPassword('');
      setFeedback({
        type: 'success',
        message: t('admin:shopDetail.ownerResetSuccess'),
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('admin:shopDetail.ownerResetError'),
      });
    },
  });

  const subscriptionMutation = useMutation({
    mutationFn: (payload: {
      planId?: string;
      extendTrialMonths?: number;
      activateMonths?: number;
      reason?: string;
    }) => adminApi.updateShopSubscription(id!, payload),
    onSuccess: () => {
      setSubscriptionReason('');
      invalidateShopQueries();
      setFeedback({
        type: 'success',
        message: t('admin:shopDetail.subUpdated'),
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('admin:shopDetail.subUpdateError'),
      });
    },
  });

  const verifyPaymentMutation = useMutation({
    mutationFn: (vars: {
      paymentId: string;
      action: 'APPROVE' | 'REJECT';
      rejectionReason?: string;
    }) =>
      adminApi.verifySubscriptionPayment(vars.paymentId, {
        action: vars.action,
        rejectionReason: vars.rejectionReason,
      }),
    onSuccess: (_res, vars) => {
      invalidateShopQueries();
      void queryClient.invalidateQueries({
        queryKey: ['admin-subscription-payments'],
      });
      setFeedback({
        type: 'success',
        message:
          vars.action === 'APPROVE'
            ? t('admin:shopDetail.paymentApproved')
            : t('admin:shopDetail.paymentRejected'),
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('admin:shopDetail.paymentVerifyError'),
      });
    },
  });

  const saveModulesMutation = useMutation({
    mutationFn: (vars: {
      moduleEntitlements: ShopModuleGrantInput[];
      reason?: string;
      confirmUnresolvedObligations?: boolean;
    }) => adminApi.updateShopModuleEntitlements(id!, vars),
    onSuccess: () => {
      setPendingObligationsModal(null);
      setModuleAuditReason('');
      invalidateShopQueries();
      setFeedback({
        type: 'success',
        message: t('admin:modules.savedSuccess'),
      });
    },
    onError: (err) => {
      if (err instanceof ApiClientError && err.code === 'UNRESOLVED_MODULE_OBLIGATIONS') {
        const details = err.details as
          | {
              obligations?: ModuleObligationsReport;
              modulesBeingRestricted?: PlatformModule[];
            }
          | undefined;
        if (details?.obligations) {
          const built = buildModulePayloads();
          if (built) {
            setPendingObligationsModal({
              entries: built.entries,
              reason: moduleAuditReason.trim(),
              modulesBeingRestricted:
                details.modulesBeingRestricted ??
                details.obligations.checkedModules,
              obligations: details.obligations,
            });
            return;
          }
        }
      }
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('admin:modules.saveError'),
      });
    },
  });

  const checkObligationsMutation = useMutation({
    mutationFn: (vars: {
      targetModules: PlatformModule[];
      moduleEntitlements: ShopModuleGrantInput[];
    }) => adminApi.checkShopModuleObligations(id!, vars),
  });

  function buildModulePayloads(): {
    entries: ShopModuleGrantInput[];
    targetModules: PlatformModule[];
  } | null {
    const planObj =
      typeof data?.subscription?.planId === 'object'
        ? data.subscription.planId
        : null;
    const planIncluded = new Set<PlatformModule>(
      planObj?.includedModules ?? ['DELIVERY']
    );

    const enabledMods = ALL_PLATFORM_MODULES.filter(
      (mod) => moduleEditState[mod].enabled
    );
    if (enabledMods.length === 0) {
      setFeedback({
        type: 'error',
        message: t('admin:modules.atLeastOneRequired'),
      });
      return null;
    }

    const entries: ShopModuleGrantInput[] = [];
    for (const mod of ALL_PLATFORM_MODULES) {
      const row = moduleEditState[mod];
      const existingState = data?.moduleEntitlements?.modules?.[mod];
      if (row.enabled) {
        if (row.isComplimentary && !row.reason.trim()) {
          setFeedback({
            type: 'error',
            message: t('admin:modules.complimentaryReasonRequired', {
              module: t(`admin:modules.names.${mod}`),
            }),
          });
          return null;
        }
        if (
          row.effectiveFrom &&
          row.expiresAt &&
          row.expiresAt <= row.effectiveFrom
        ) {
          setFeedback({
            type: 'error',
            message: t('admin:modules.invalidDateRange', {
              module: t(`admin:modules.names.${mod}`),
            }),
          });
          return null;
        }

        const preservedSource =
          existingState?.source &&
          existingState.source !== 'LEGACY_DEFAULT' &&
          !row.isComplimentary
            ? existingState.source === 'COMPLIMENTARY'
              ? planIncluded.has(mod)
                ? 'PLAN_INCLUDED'
                : 'PLATFORM_GRANTED'
              : existingState.source
            : undefined;

        entries.push({
          module: mod,
          status: 'ACTIVE',
          source: row.isComplimentary
            ? 'COMPLIMENTARY'
            : preservedSource ??
              (planIncluded.has(mod) ? 'PLAN_INCLUDED' : 'PLATFORM_GRANTED'),
          ...(row.effectiveFrom ? { effectiveFrom: row.effectiveFrom } : {}),
          expiresAt: row.expiresAt || null,
          isComplimentary: row.isComplimentary,
          reason: row.reason.trim() || null,
        });
      } else if (row.wasPreviouslyGranted || existingState?.entitled) {
        entries.push({
          module: mod,
          status: 'REVOKED',
          source:
            existingState?.source && existingState.source !== 'LEGACY_DEFAULT'
              ? existingState.source
              : 'PLATFORM_GRANTED',
          ...(row.effectiveFrom ? { effectiveFrom: row.effectiveFrom } : {}),
          expiresAt: row.expiresAt || null,
          isComplimentary: row.isComplimentary,
          reason:
            moduleAuditReason.trim() ||
            row.reason.trim() ||
            null,
        });
      }
    }

    return { entries, targetModules: enabledMods };
  }

  async function handleSaveModules() {
    setFeedback(null);
    const built = buildModulePayloads();
    if (!built) return;

    const currentlyActive = data?.moduleEntitlements?.activeModules ?? [];
    const restricting = currentlyActive.filter(
      (mod) => !built.targetModules.includes(mod)
    );
    if (restricting.length > 0 && !moduleAuditReason.trim()) {
      const hasPerRowReason = built.entries.some(
        (e) =>
          restricting.includes(e.module) &&
          e.status === 'REVOKED' &&
          Boolean(e.reason?.trim())
      );
      if (!hasPerRowReason) {
        setFeedback({
          type: 'error',
          message: t('admin:modules.revocationReasonRequired'),
        });
        return;
      }
    }

    try {
      const check = await checkObligationsMutation.mutateAsync({
        targetModules: built.targetModules,
        moduleEntitlements: built.entries,
      });
      if (check.obligations.requiresConfirmation) {
        setPendingObligationsModal({
          entries: built.entries,
          reason: moduleAuditReason.trim(),
          modulesBeingRestricted: check.modulesBeingRestricted,
          obligations: check.obligations,
        });
        return;
      }
      saveModulesMutation.mutate({
        moduleEntitlements: built.entries,
        reason: moduleAuditReason.trim() || undefined,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('admin:modules.saveError'),
      });
    }
  }

  function handleEditSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    updateDetailsMutation.mutate();
  }

  function handleResetSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    resetAccessMutation.mutate();
  }

  return (
    <AppShell title={data?.shop.shopName ?? t('admin:shopDetail.fallbackTitle')}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/admin/shops"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('admin:shopDetail.backToShops')}</span>
          </Link>
        </div>

        {isLoading && <LoadingState label={t('admin:shopDetail.loadingLabel')} />}

        {isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error instanceof Error
              ? error.message
              : t('admin:shopDetail.loadError')}
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-2xl border p-4 text-sm flex items-start gap-2.5 ${
              feedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
            role="status"
          >
            {feedback.type === 'success' ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="h-4 w-4 shrink-0 mt-0.5"
                aria-hidden="true"
              />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {data && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left column: Summary + Edit Form */}
            <div className="space-y-6 lg:col-span-7">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <p className="font-mono text-xs text-slate-500 tabular-nums">
                      {data.shop.shopCode}
                    </p>
                    <h2 className="text-lg font-bold text-slate-900">
                      {data.shop.shopName}
                    </h2>
                    <p className="text-sm text-slate-600 mt-0.5">
                      {t('admin:shopDetail.activatedOn', {
                        date: formatIstDate(data.shop.activatedAt, true),
                      })}
                    </p>
                  </div>
                  <StatusText status={data.shop.status} />
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  {data.shop.status !== 'ACTIVE' && (
                    <button
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate('ACTIVE')}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                    >
                      {t('admin:shopDetail.activateShop')}
                    </button>
                  )}
                  {data.shop.status === 'ACTIVE' && (
                    <button
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate('INACTIVE')}
                      className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                    >
                      {t('admin:shopDetail.deactivateShop')}
                    </button>
                  )}
                  {data.shop.status !== 'SUSPENDED' && (
                    <button
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate('SUSPENDED')}
                      className="min-h-[44px] rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                    >
                      {t('admin:shopDetail.suspendShop')}
                    </button>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-4">
                  {t('admin:shopDetail.editSectionTitle')}
                </h3>
                <form onSubmit={handleEditSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('admin:shopDetail.shopNameLabel')}
                      </label>
                      <input
                        type="text"
                        value={editForm.shopName}
                        onChange={(e) =>
                          setEditForm((f) => ({
                            ...f,
                            shopName: e.target.value,
                          }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('admin:shopDetail.ownerNameLabel')}
                      </label>
                      <input
                        type="text"
                        value={editForm.ownerName}
                        onChange={(e) =>
                          setEditForm((f) => ({
                            ...f,
                            ownerName: e.target.value,
                          }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('admin:shopDetail.shopMobileLabel')}
                      </label>
                      <input
                        type="tel"
                        value={editForm.mobile}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, mobile: e.target.value }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('admin:shopDetail.shopEmailLabel')}
                      </label>
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, email: e.target.value }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {t('admin:shopDetail.addressLabel')}
                    </label>
                    <input
                      type="text"
                      value={editForm.address}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, address: e.target.value }))
                      }
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('admin:shopDetail.cityLabel')}
                      </label>
                      <input
                        type="text"
                        value={editForm.city}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, city: e.target.value }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('admin:shopDetail.stateLabel')}
                      </label>
                      <input
                        type="text"
                        value={editForm.state}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, state: e.target.value }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        {t('admin:shopDetail.pinCodeLabel')}
                      </label>
                      <input
                        type="text"
                        value={editForm.postalCode}
                        onChange={(e) =>
                          setEditForm((f) => ({
                            ...f,
                            postalCode: e.target.value,
                          }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {t('admin:shopDetail.upiIdLabel')}
                    </label>
                    <input
                      type="text"
                      value={editForm.upiId}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, upiId: e.target.value }))
                      }
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={updateDetailsMutation.isPending}
                      className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                    >
                      {updateDetailsMutation.isPending
                        ? t('common:actions.saving')
                        : t('admin:shopDetail.saveChanges')}
                    </button>
                  </div>
                </form>
              </section>
            </div>

            {/* Right column: Modules + Subscription + Owner Access Reset + Audit */}
            <div className="space-y-6 lg:col-span-5">
              {/* Platform Module Entitlements Management */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-teal-700" aria-hidden="true" />
                    <h3 className="text-base font-semibold text-slate-900">
                      {t('admin:modules.sectionTitle')}
                    </h3>
                  </div>
                  {data.moduleEntitlements?.isLegacyDefault && (
                    <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {t('admin:modules.legacyDefaultTag')}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600">
                  {t('admin:modules.sectionHint')}
                </p>

                <div className="space-y-3">
                  {ALL_PLATFORM_MODULES.map((mod) => {
                    const row = moduleEditState[mod];
                    const resolved = data.moduleEntitlements?.modules?.[mod];
                    const runtimeStatus =
                      resolved?.entitlementStatus ?? 'NOT_ENTITLED';
                    const badgeClass = getBadgeClass(
                      getModuleStatusBadgeTone(runtimeStatus)
                    );
                    const enabledCount = ALL_PLATFORM_MODULES.filter(
                      (m) => moduleEditState[m].enabled
                    ).length;
                    const isLastEnabled = row.enabled && enabledCount <= 1;
                    const willRevoke =
                      Boolean(resolved?.entitled) && !row.enabled;

                    return (
                      <div
                        key={mod}
                        className={`rounded-xl border p-3.5 space-y-2.5 ${
                          row.enabled
                            ? 'border-teal-700/30 bg-teal-50/20'
                            : 'border-slate-200 bg-slate-50/60'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-900 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={row.enabled}
                              disabled={isLastEnabled}
                              onChange={(e) =>
                                setModuleEditState((prev) => ({
                                  ...prev,
                                  [mod]: {
                                    ...prev[mod],
                                    enabled: e.target.checked,
                                  },
                                }))
                              }
                              className="h-4 w-4 accent-teal-700 disabled:opacity-50"
                            />
                            <span>{t(`admin:modules.names.${mod}`)}</span>
                          </label>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                            >
                              {t(`admin:modules.statuses.${runtimeStatus}`)}
                            </span>
                            {(resolved?.isComplimentary || row.isComplimentary) && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                                <Sparkles className="h-3 w-3" aria-hidden="true" />
                                {t('admin:modules.complimentaryTag')}
                              </span>
                            )}
                          </div>
                        </div>

                        {resolved?.source && (
                          <p className="text-[11px] text-slate-500">
                            {t('admin:modules.sourceLabel', {
                              source: t(
                                `admin:modules.sources.${resolved.source}`,
                                { defaultValue: resolved.source }
                              ),
                            })}
                            {resolved.expiresAt
                              ? ` · ${t('admin:modules.expiresLabel', {
                                  date: formatIstDate(resolved.expiresAt),
                                })}`
                              : ''}
                          </p>
                        )}

                        {resolved?.upcomingEntitlement && (
                          <p className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] text-sky-900">
                            {t('admin:modules.upcomingScheduledNotice', {
                              date: formatIstDate(
                                resolved.upcomingEntitlement.effectiveFrom
                              ),
                            })}
                          </p>
                        )}

                        {willRevoke && (
                          <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                            {t('admin:modules.willRevokeNotice')}
                          </p>
                        )}

                        {row.enabled && (
                          <div className="space-y-2 border-t border-slate-200/70 pt-2.5">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <div>
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                  {t('admin:modules.effectiveFromLabel')}
                                </label>
                                <input
                                  type="date"
                                  value={row.effectiveFrom}
                                  onChange={(e) =>
                                    setModuleEditState((prev) => ({
                                      ...prev,
                                      [mod]: {
                                        ...prev[mod],
                                        effectiveFrom: e.target.value,
                                      },
                                    }))
                                  }
                                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                  {t('admin:modules.expiresAtLabel')}
                                </label>
                                <input
                                  type="date"
                                  value={row.expiresAt}
                                  onChange={(e) =>
                                    setModuleEditState((prev) => ({
                                      ...prev,
                                      [mod]: {
                                        ...prev[mod],
                                        expiresAt: e.target.value,
                                      },
                                    }))
                                  }
                                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs"
                                />
                              </div>
                            </div>

                            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={row.isComplimentary}
                                onChange={(e) =>
                                  setModuleEditState((prev) => ({
                                    ...prev,
                                    [mod]: {
                                      ...prev[mod],
                                      isComplimentary: e.target.checked,
                                    },
                                  }))
                                }
                                className="h-3.5 w-3.5 accent-teal-700"
                              />
                              <span>{t('admin:modules.grantComplimentaryLabel')}</span>
                            </label>

                            <div>
                              <input
                                type="text"
                                maxLength={240}
                                value={row.reason}
                                onChange={(e) =>
                                  setModuleEditState((prev) => ({
                                    ...prev,
                                    [mod]: {
                                      ...prev[mod],
                                      reason: e.target.value,
                                    },
                                  }))
                                }
                                placeholder={
                                  row.isComplimentary
                                    ? t('admin:modules.complimentaryReasonPlaceholder')
                                    : t('admin:modules.moduleReasonPlaceholder')
                                }
                                className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('admin:modules.auditReasonLabel')}
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={moduleAuditReason}
                    onChange={(e) => setModuleAuditReason(e.target.value)}
                    placeholder={t('admin:modules.auditReasonPlaceholder')}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-teal-700 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  disabled={
                    saveModulesMutation.isPending ||
                    checkObligationsMutation.isPending
                  }
                  onClick={() => void handleSaveModules()}
                  className="min-h-[44px] w-full rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  {checkObligationsMutation.isPending
                    ? t('admin:modules.checkingObligations')
                    : saveModulesMutation.isPending
                    ? t('common:actions.saving')
                    : t('admin:modules.saveModulesBtn')}
                </button>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-slate-900">
                    {t('admin:shopDetail.subSectionTitle')}
                  </h3>
                  <StatusText
                    status={data.subscriptionState.effectiveStatus}
                  />
                </div>

                {data.subscription && (
                  <dl className="space-y-2.5 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">
                        {t('admin:shopDetail.assignedPlanLabel')}
                      </dt>
                      <dd className="font-semibold text-slate-900">
                        {data.subscription.planId?.name ?? 'Basic'} (
                        {formatPaiseToInr(
                          data.subscription.monthlyPriceSnapshotPaise
                        )}
                        {t('admin:createShopModal.perMo')})
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">
                        {t('admin:shopDetail.customerUsageLabel')}
                      </dt>
                      <dd className="font-mono tabular-nums text-slate-900">
                        {data.usage?.activeOrPausedCustomers ?? 0} /{' '}
                        {data.subscription.customerLimitSnapshot}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">
                        {t('admin:shopDetail.employeeUsageLabel')}
                      </dt>
                      <dd className="font-mono tabular-nums text-slate-900">
                        {data.usage?.activeEmployees ?? data.employeeCount} /{' '}
                        {data.subscription.employeeLimitSnapshot}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">
                        {t('admin:shopDetail.trialStartedLabel')}
                      </dt>
                      <dd className="font-mono text-xs tabular-nums text-slate-800">
                        {formatIstDate(data.subscription.trialStartedAt)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">
                        {data.subscription.currentPeriodEnd
                          ? t('admin:shopDetail.paidPeriodEndsLabel')
                          : t('admin:shopDetail.trialExpiryLabel')}
                      </dt>
                      <dd className="font-mono text-xs tabular-nums text-slate-800">
                        {formatIstDate(
                          data.subscription.currentPeriodEnd ??
                            data.subscription.trialEndsAt
                        )}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">
                        {t('admin:shopDetail.gracePeriodEndsLabel')}
                      </dt>
                      <dd className="font-mono text-xs tabular-nums text-slate-800">
                        {formatIstDate(data.subscription.gracePeriodEndsAt)}
                      </dd>
                    </div>
                  </dl>
                )}

                {data.subscription?.pricingSnapshot && (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800">
                        {t('admin:shopDetail.contractedPricingTitle', {
                          version: data.subscription.pricingSnapshot.pricingVersion,
                        })}
                      </span>
                      {data.subscription.pricingSnapshot.isLegacyRatePreserved && (
                        <span className="rounded border border-teal-200 bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800">
                          {t('admin:subscriptions.legacyRateBadge')}
                        </span>
                      )}
                    </div>
                    {data.subscription.pricingSnapshot.moduleCharges.map((line) => (
                      <div
                        key={`snap-${line.module}`}
                        className="flex items-center justify-between gap-2 text-slate-600"
                      >
                        <span>
                          {t(`admin:modules.shortNames.${line.module}`)}
                          {line.isComplimentary && (
                            <span className="ml-1 text-[10px] font-medium text-indigo-700">
                              ({t('admin:modules.complimentaryTag')})
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-slate-800 tabular-nums">
                          {formatPaiseToInr(line.chargedPaise)}
                        </span>
                      </div>
                    ))}
                    {data.subscription.pricingSnapshot.discountPaise > 0 && (
                      <div className="flex items-center justify-between gap-2 text-emerald-700 font-medium">
                        <span>
                          {data.subscription.pricingSnapshot.discountLabel ||
                            t('admin:plans.bundleDiscountApplied')}
                        </span>
                        <span className="font-mono tabular-nums">
                          -{formatPaiseToInr(data.subscription.pricingSnapshot.discountPaise)}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  {data.plans && data.plans.length > 0 && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <select
                        aria-label={t('admin:shopDetail.selectPlanAria')}
                        value={selectedPlanId}
                        onChange={(e) => setSelectedPlanId(e.target.value)}
                        className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900"
                      >
                        {data.plans.map((plan) => (
                          <option key={plan._id} value={plan._id}>
                            {t('admin:shopDetail.planOptionLabel', {
                              name: plan.name,
                              price: formatPaiseToInr(plan.monthlyPricePaise),
                              customers: plan.maxCustomers,
                            })}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={
                          subscriptionMutation.isPending || !selectedPlanId
                        }
                        onClick={() =>
                          subscriptionMutation.mutate({
                            planId: selectedPlanId,
                            reason: subscriptionReason.trim() || undefined,
                          })
                        }
                        className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                      >
                        {t('admin:shopDetail.applyPlanBtn')}
                      </button>
                    </div>
                  )}

                  <input
                    type="text"
                    value={subscriptionReason}
                    onChange={(e) => setSubscriptionReason(e.target.value)}
                    placeholder={t('admin:shopDetail.auditNotePlaceholder')}
                    maxLength={300}
                    className="min-h-[38px] w-full rounded-xl border border-slate-300 px-3 text-xs"
                  />

                  <div className="flex flex-wrap gap-2">
                    {!data.subscription?.currentPeriodStart &&
                      data.subscription?.status !== 'ACTIVE' && (
                        <button
                          type="button"
                          disabled={subscriptionMutation.isPending}
                          onClick={() =>
                            subscriptionMutation.mutate({
                              extendTrialMonths: 1,
                              reason: subscriptionReason.trim() || undefined,
                            })
                          }
                          className="min-h-[40px] rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {t('admin:shopDetail.plusOneMonthTrial')}
                        </button>
                      )}
                    <button
                      type="button"
                      disabled={subscriptionMutation.isPending}
                      onClick={() =>
                        subscriptionMutation.mutate({
                          activateMonths: 1,
                          reason: subscriptionReason.trim() || undefined,
                        })
                      }
                      className="min-h-[40px] rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
                    >
                      {t('admin:shopDetail.activateOneMonthPaid')}
                    </button>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-center gap-2 mb-3">
                  <KeyRound
                    className="h-4 w-4 text-teal-700"
                    aria-hidden="true"
                  />
                  <h3 className="text-base font-semibold text-slate-900">
                    {t('admin:shopDetail.ownerAccessTitle')}
                  </h3>
                </div>
                {data.owner && (
                  <p className="text-xs text-slate-600 mb-3">
                    {data.owner.name} · {formatMobileDisplay(data.owner.mobile)}{' '}
                    · {data.owner.email}
                  </p>
                )}
                <form onSubmit={handleResetSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="reset-owner-pw"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {t('admin:shopDetail.setTempPasswordLabel')}
                    </label>
                    <input
                      id="reset-owner-pw"
                      type="password"
                      value={tempPassword}
                      onChange={(e) => setTempPassword(e.target.value)}
                      placeholder={t('admin:shopDetail.tempPasswordPlaceholder')}
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={
                      resetAccessMutation.isPending || !tempPassword.trim()
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    {resetAccessMutation.isPending
                      ? t('admin:shopDetail.resettingPassword')
                      : t('admin:shopDetail.resetOwnerPasswordBtn')}
                  </button>
                </form>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-3">
                  {t('admin:shopDetail.subPaymentsTitle')}
                </h3>
                {!data.subscriptionPayments ||
                data.subscriptionPayments.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    {t('admin:shopDetail.noSubPayments')}
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {data.subscriptionPayments.map((payment) => (
                      <li key={payment._id} className="py-2.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-slate-900">
                            {payment.utrReference}
                          </span>
                          <StatusText status={payment.status} />
                        </div>
                        <div className="flex items-center justify-between text-slate-600">
                          <span>
                            {payment.planNameSnapshot}{' '}
                            {t('admin:shopDetail.billingMonthsShort', {
                              months: payment.billingMonths,
                            })}
                          </span>
                          <span className="font-mono font-semibold text-slate-900">
                            {formatPaiseToInr(payment.amountPaise)}
                          </span>
                        </div>
                        {payment.selectedModules &&
                          payment.selectedModules.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {payment.selectedModules.map((mod) => (
                                <span
                                  key={`${payment._id}-${mod}`}
                                  className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-700"
                                >
                                  {t(`admin:modules.shortNames.${mod}`)}
                                  {payment.pricingQuoteSnapshot?.complimentaryModules?.includes(
                                    mod
                                  )
                                    ? ` (${t('admin:modules.complimentaryTag')})`
                                    : ''}
                                </span>
                              ))}
                            </div>
                          )}
                        {payment.status === 'PENDING_VERIFICATION' && (
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              disabled={verifyPaymentMutation.isPending}
                              onClick={() =>
                                verifyPaymentMutation.mutate({
                                  paymentId: payment._id,
                                  action: 'APPROVE',
                                })
                              }
                              className="min-h-[32px] rounded-lg bg-teal-700 px-3 py-1 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                            >
                              {t('admin:shopDetail.approveUtr')}
                            </button>
                            <button
                              type="button"
                              disabled={verifyPaymentMutation.isPending}
                              onClick={() =>
                                verifyPaymentMutation.mutate({
                                  paymentId: payment._id,
                                  action: 'REJECT',
                                  rejectionReason: t(
                                    'admin:shopDetail.defaultRejectionReason'
                                  ),
                                })
                              }
                              className="min-h-[32px] rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                            >
                              {t('admin:shopDetail.rejectBtn')}
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-3">
                  {t('admin:shopDetail.subHistoryTitle')}
                </h3>
                {!data.subscriptionHistory ||
                data.subscriptionHistory.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    {t('admin:shopDetail.noSubHistory')}
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {data.subscriptionHistory.map((item) => (
                      <li key={item._id} className="py-2.5 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">
                            {item.eventType.replaceAll('_', ' ')}
                          </span>
                          <span className="font-mono text-slate-500 tabular-nums">
                            {formatIstDate(item.createdAt, true)}
                          </span>
                        </div>
                        {item.reason && (
                          <p className="text-slate-600">{item.reason}</p>
                        )}
                        {item.affectedModules && item.affectedModules.length > 0 && (
                          <p className="text-[11px] text-slate-500">
                            {t('admin:modules.historyModulesLine', {
                              modules: item.affectedModules
                                .map((m) => t(`admin:modules.shortNames.${m}`))
                                .join(', '),
                            })}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-3">
                  {t('admin:shopDetail.auditActivityTitle')}
                </h3>
                {data.auditLogs.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    {t('admin:shopDetail.noAuditLogs')}
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {data.auditLogs.map((log) => (
                      <li key={log._id} className="py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800">
                            {log.action.replaceAll('_', ' ')}
                          </span>
                          <span className="font-mono text-slate-500 tabular-nums">
                            {formatIstDate(log.createdAt, true)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}
      </div>

      {pendingObligationsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="module-obligations-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-amber-800">
                <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h2
                  id="module-obligations-title"
                  className="text-base font-bold text-slate-900"
                >
                  {t('admin:modules.obligationsModalTitle')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPendingObligationsModal(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label={t('common:actions.close')}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs text-slate-700">
              {t('admin:modules.obligationsModalBody', {
                modules: pendingObligationsModal.modulesBeingRestricted
                  .map((m) => t(`admin:modules.names.${m}`))
                  .join(', '),
              })}
            </p>

            {pendingObligationsModal.obligations.warnings.length > 0 && (
              <ul className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                {pendingObligationsModal.obligations.warnings.map((w, idx) => (
                  <li key={idx}>• {w}</li>
                ))}
              </ul>
            )}

            <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
              {pendingObligationsModal.obligations.financeContinuityNotice}
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setPendingObligationsModal(null)}
                className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="button"
                disabled={saveModulesMutation.isPending}
                onClick={() =>
                  saveModulesMutation.mutate({
                    moduleEntitlements: pendingObligationsModal.entries,
                    reason: pendingObligationsModal.reason || undefined,
                    confirmUnresolvedObligations: true,
                  })
                }
                className="min-h-[40px] rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60 cursor-pointer"
              >
                {saveModulesMutation.isPending
                  ? t('common:actions.saving')
                  : t('admin:modules.confirmRestrictionBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
