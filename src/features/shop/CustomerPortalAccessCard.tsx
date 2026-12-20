import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
  Smartphone,
  X,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiClientError } from '../../services/apiClient';
import { customerPortalApi } from '../../services/customerPortalApi';
import type {
  CustomerPortalAccessStatus,
  CustomerPortalAccessSummary,
  CustomerRecord,
} from '../../types/api';
import { formatIstDate, formatMobileDisplay } from '../../utils/formatters';

function PortalStatusLabel({ status }: { status: CustomerPortalAccessStatus }) {
  const { t } = useTranslation('shop');
  if (status === 'ACTIVE') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{t('customers.portalAccess.status.ACTIVE')}</span>
      </span>
    );
  }
  if (status === 'ACTIVATION_PENDING') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700">
        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{t('customers.portalAccess.status.ACTIVATION_PENDING')}</span>
      </span>
    );
  }
  if (status === 'SUSPENDED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-700">
        <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{t('customers.portalAccess.status.SUSPENDED')}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600">
      <PauseCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{t('customers.portalAccess.status.NOT_ENABLED')}</span>
    </span>
  );
}

interface TempCredentialsModalState {
  access: CustomerPortalAccessSummary;
  temporaryPassword: string;
  isReset: boolean;
}

export function CustomerPortalAccessCard({
  customer,
  isReadOnly,
}: {
  customer: CustomerRecord;
  isReadOnly: boolean;
}) {
  const { t } = useTranslation(['shop', 'common']);
  const queryClient = useQueryClient();

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [tempCredentials, setTempCredentials] =
    useState<TempCredentialsModalState | null>(null);
  const [copied, setCopied] = useState(false);

  const accessQuery = useQuery({
    queryKey: ['customer-portal-access', customer._id],
    queryFn: () => customerPortalApi.getAccess(customer._id),
  });

  const invalidateAccess = async () => {
    await queryClient.invalidateQueries({
      queryKey: ['customer-portal-access', customer._id],
    });
  };

  const enableMutation = useMutation({
    mutationFn: () => customerPortalApi.enableAccess(customer._id),
    onSuccess: async (result) => {
      setErrorMessage(null);
      setCopied(false);
      setTempCredentials({
        access: result.access,
        temporaryPassword: result.temporaryPassword,
        isReset: false,
      });
      await invalidateAccess();
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : t('shop:customers.portalAccess.errors.enableFailed')
      );
    },
  });

  const resetMutation = useMutation({
    mutationFn: () => customerPortalApi.resetPassword(customer._id),
    onSuccess: async (result) => {
      setErrorMessage(null);
      setCopied(false);
      setTempCredentials({
        access: result.access,
        temporaryPassword: result.temporaryPassword,
        isReset: true,
      });
      await invalidateAccess();
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : t('shop:customers.portalAccess.errors.resetFailed')
      );
    },
  });

  const suspendMutation = useMutation({
    mutationFn: () =>
      customerPortalApi.suspendAccess(customer._id, suspendReason),
    onSuccess: async () => {
      setErrorMessage(null);
      setSuspendModalOpen(false);
      setSuspendReason('');
      await invalidateAccess();
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : t('shop:customers.portalAccess.errors.suspendFailed')
      );
    },
  });

  const reactivateMutation = useMutation({
    mutationFn: () => customerPortalApi.reactivateAccess(customer._id),
    onSuccess: async () => {
      setErrorMessage(null);
      await invalidateAccess();
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : t('shop:customers.portalAccess.errors.reactivateFailed')
      );
    },
  });

  const access = accessQuery.data;
  const status: CustomerPortalAccessStatus =
    access?.portalAccessStatus ?? 'NOT_ENABLED';
  const featureEnabled = access?.portalFeatureEnabled ?? false;
  const moduleEligible = access?.portalEligibleByModule ?? true;

  const loginUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/login` : '';

  const shareText = tempCredentials
    ? t('shop:customers.portalAccess.shareTemplate', {
        shopName: tempCredentials.access.shopName,
        shopCode: tempCredentials.access.shopCode,
        mobile: tempCredentials.access.mobile,
        password: tempCredentials.temporaryPassword,
        loginUrl,
      })
    : '';

  async function handleCopyInstructions() {
    if (!shareText) return;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 lg:col-span-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Smartphone className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {t('shop:customers.portalAccess.title')}
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              {t('shop:customers.portalAccess.subtitle')}
            </p>
          </div>
        </div>

        <PortalStatusLabel status={status} />
      </div>

      {access && !featureEnabled && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t('shop:customers.portalAccess.rolloutDisabledNotice')}</span>
        </div>
      )}

      {access && featureEnabled && !moduleEligible && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t('shop:customers.portalAccess.moduleIneligibleNotice')}</span>
        </div>
      )}

      {errorMessage && (
        <div
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2"
          role="alert"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {accessQuery.isLoading ? (
        <p className="text-xs text-slate-500">
          {t('shop:customers.portalAccess.loading')}
        </p>
      ) : (
        <>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm border-t border-slate-100 pt-3">
            <div>
              <dt className="text-xs text-slate-500">
                {t('shop:customers.portalAccess.fields.shopCode')}
              </dt>
              <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                {access?.shopCode ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">
                {t('shop:customers.portalAccess.fields.loginMobile')}
              </dt>
              <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                {formatMobileDisplay(customer.mobile)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">
                {t('shop:customers.portalAccess.fields.activatedAt')}
              </dt>
              <dd className="mt-0.5 text-slate-800 tabular-nums">
                {access?.activatedAt
                  ? formatIstDate(access.activatedAt, true)
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">
                {t('shop:customers.portalAccess.fields.lastLogin')}
              </dt>
              <dd className="mt-0.5 text-slate-800 tabular-nums">
                {access?.lastLoginAt
                  ? formatIstDate(access.lastLoginAt, true)
                  : '—'}
              </dd>
            </div>
          </dl>

          {status === 'SUSPENDED' && access?.suspendedReason && (
            <p className="text-xs text-red-700">
              {t('shop:customers.portalAccess.suspendedReasonLabel', {
                reason: access.suspendedReason,
              })}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {status === 'NOT_ENABLED' &&
              !isReadOnly &&
              featureEnabled &&
              moduleEligible &&
              customer.status !== 'INACTIVE' && (
                <button
                  type="button"
                  onClick={() => enableMutation.mutate()}
                  disabled={enableMutation.isPending}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {enableMutation.isPending
                      ? t('shop:customers.portalAccess.actions.enabling')
                      : t('shop:customers.portalAccess.actions.enable')}
                  </span>
                </button>
              )}

            {status !== 'NOT_ENABLED' && !isReadOnly && featureEnabled && (
              <button
                type="button"
                onClick={() => resetMutation.mutate()}
                disabled={resetMutation.isPending}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
              >
                <KeyRound className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>
                  {resetMutation.isPending
                    ? t('shop:customers.portalAccess.actions.resetting')
                    : t('shop:customers.portalAccess.actions.resetPassword')}
                </span>
              </button>
            )}

            {(status === 'ACTIVE' || status === 'ACTIVATION_PENDING') && (
              <button
                type="button"
                onClick={() => setSuspendModalOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <PauseCircle className="h-4 w-4" aria-hidden="true" />
                <span>{t('shop:customers.portalAccess.actions.suspend')}</span>
              </button>
            )}

            {status === 'SUSPENDED' &&
              !isReadOnly &&
              featureEnabled &&
              moduleEligible && (
                <button
                  type="button"
                  onClick={() => reactivateMutation.mutate()}
                  disabled={reactivateMutation.isPending}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {reactivateMutation.isPending
                      ? t('shop:customers.portalAccess.actions.reactivating')
                      : t('shop:customers.portalAccess.actions.reactivate')}
                  </span>
                </button>
              )}
          </div>

          <p className="text-[11px] text-slate-500">
            {t('shop:customers.portalAccess.dataPreservedNote')}
          </p>
        </>
      )}

      {/* Suspend Access Confirmation Modal */}
      {suspendModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-semibold text-slate-900">
                {t('shop:customers.portalAccess.suspendModal.title')}
              </h4>
              <button
                type="button"
                onClick={() => setSuspendModalOpen(false)}
                aria-label={t('common:actions.close')}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {t('shop:customers.portalAccess.suspendModal.description', {
                name: customer.fullName,
              })}
            </p>
            <div>
              <label
                htmlFor="portal-suspend-reason"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {t('shop:customers.portalAccess.suspendModal.reasonLabel')}
              </label>
              <input
                id="portal-suspend-reason"
                type="text"
                maxLength={240}
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder={t(
                  'shop:customers.portalAccess.suspendModal.reasonPlaceholder'
                )}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSuspendModalOpen(false)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t('common:actions.cancel')}
              </button>
              <button
                type="button"
                onClick={() => suspendMutation.mutate()}
                disabled={suspendMutation.isPending}
                className="min-h-[44px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60 cursor-pointer"
              >
                {suspendMutation.isPending
                  ? t('shop:customers.portalAccess.actions.suspending')
                  : t('shop:customers.portalAccess.suspendModal.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* One-Time Temporary Credentials Modal */}
      {tempCredentials && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-semibold text-slate-900">
                {tempCredentials.isReset
                  ? t('shop:customers.portalAccess.credentialsModal.resetTitle')
                  : t('shop:customers.portalAccess.credentialsModal.title')}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setTempCredentials(null);
                  setCopied(false);
                }}
                aria-label={t('common:actions.close')}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {t('shop:customers.portalAccess.credentialsModal.oneTimeWarning')}
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">
                  {t('shop:customers.portalAccess.fields.shopCode')}
                </dt>
                <dd className="mt-0.5 font-mono font-bold text-slate-900">
                  {tempCredentials.access.shopCode}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">
                  {t('shop:customers.portalAccess.fields.loginMobile')}
                </dt>
                <dd className="mt-0.5 font-mono font-bold text-slate-900 tabular-nums">
                  {tempCredentials.access.mobile}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">
                  {t(
                    'shop:customers.portalAccess.credentialsModal.tempPasswordLabel'
                  )}
                </dt>
                <dd className="mt-1 font-mono text-base font-bold text-teal-800 bg-white border border-teal-200 rounded-lg px-3 py-2 select-all">
                  {tempCredentials.temporaryPassword}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => void handleCopyInstructions()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-teal-700 bg-white px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer"
              >
                {copied ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {copied
                    ? t('shop:customers.portalAccess.credentialsModal.copied')
                    : t(
                        'shop:customers.portalAccess.credentialsModal.copyInstructions'
                      )}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTempCredentials(null);
                  setCopied(false);
                }}
                className="min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
              >
                {t('common:actions.done')}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
