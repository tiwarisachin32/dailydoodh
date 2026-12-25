import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSelector } from '../../components/LanguageSelector';
import { LoadingState } from '../../components/LoadingState';
import { NotificationPreferencesCard } from '../../components/notifications/NotificationPreferencesCard';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { adminApi } from '../../services/adminApi';
import { ApiClientError } from '../../services/apiClient';
import { formatMobileDisplay } from '../../utils/formatters';

export function PlatformSettingsPage() {
  const { t } = useTranslation(['admin', 'common']);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => adminApi.getSettings(),
  });

  const [form, setForm] = useState({
    applicationName: 'DailyDoodh',
    trialDurationMonths: '2',
    gracePeriodDays: '7',
    supportEmail: '',
    supportMobile: '',
    platformUpiEnabled: false,
    platformUpiId: '',
    platformUpiPayeeName: 'DailyDoodh',
    platformPaymentInstructions: '',
    maintenanceMode: false,
    storageQuotaMb: '512',
  });
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (data) {
      setForm({
        applicationName: data.applicationName,
        trialDurationMonths: String(data.trialDurationMonths),
        gracePeriodDays: String(data.gracePeriodDays),
        supportEmail: data.supportEmail ?? '',
        supportMobile: data.supportMobile ?? '',
        platformUpiEnabled: Boolean(data.platformUpiEnabled),
        platformUpiId: data.platformUpiId ?? '',
        platformUpiPayeeName: data.platformUpiPayeeName ?? 'DailyDoodh',
        platformPaymentInstructions: data.platformPaymentInstructions ?? '',
        maintenanceMode: data.maintenanceMode,
        storageQuotaMb: String(data.storageQuotaMb ?? 512),
      });
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: () =>
      adminApi.updateSettings({
        applicationName: form.applicationName.trim(),
        trialDurationMonths: Number.parseInt(form.trialDurationMonths, 10),
        gracePeriodDays: Number.parseInt(form.gracePeriodDays, 10),
        supportEmail: form.supportEmail.trim(),
        supportMobile: form.supportMobile.trim(),
        platformUpiEnabled: form.platformUpiEnabled,
        platformUpiId: form.platformUpiId.trim() || null,
        platformUpiPayeeName:
          form.platformUpiPayeeName.trim() || 'DailyDoodh',
        platformPaymentInstructions: form.platformPaymentInstructions.trim(),
        maintenanceMode: form.maintenanceMode,
        storageQuotaMb: Number.parseInt(form.storageQuotaMb, 10) || 512,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      setFeedback({
        type: 'success',
        message: t('admin:settings.savedSuccess'),
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiClientError
            ? err.message
            : t('admin:settings.saveError'),
      });
    },
  });

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    mutation.mutate();
  }

  return (
    <AppShell title={t('admin:settings.pageTitle')}>
      <div className="max-w-2xl space-y-6">
        {/* Super Admin Profile & Language Preference Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-start gap-2.5 border-b border-slate-100 pb-4">
            <ShieldCheck
              className="h-5 w-5 text-teal-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {t('admin:settings.profileCardTitle')}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {t('admin:settings.profileCardSubtitle')}
              </p>
            </div>
          </div>

          {user && (
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div>
                <dt className="text-slate-500">
                  {t('admin:settings.profileNameLabel')}
                </dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {user.name}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">
                  {t('admin:settings.profileRoleLabel')}
                </dt>
                <dd className="mt-0.5 font-semibold text-teal-800">
                  {t('common:roles.SUPER_ADMIN')}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">
                  {t('admin:settings.profileMobileLabel')}
                </dt>
                <dd className="mt-0.5 font-mono text-slate-900 tabular-nums">
                  {formatMobileDisplay(user.mobile)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">
                  {t('admin:settings.profileEmailLabel')}
                </dt>
                <dd className="mt-0.5 text-slate-900">{user.email || '—'}</dd>
              </div>
            </dl>
          )}

          <div className="border-t border-slate-100 pt-4">
            <LanguageSelector idPrefix="admin-profile-lang" />
          </div>
        </section>

        <NotificationPreferencesCard />

        {isLoading && <LoadingState label={t('admin:settings.loadingLabel')} />}

        {isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error instanceof Error
              ? error.message
              : t('admin:settings.loadError')}
          </div>
        )}

        {data && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5"
          >
            {feedback && (
              <div
                className={`rounded-xl border p-3.5 text-sm flex items-start gap-2 ${
                  feedback.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-red-200 bg-red-50 text-red-800'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('admin:settings.appNameLabel')}
              </label>
              <input
                type="text"
                value={form.applicationName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, applicationName: e.target.value }))
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t('admin:settings.trialMonthsLabel')}
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={form.trialDurationMonths}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, trialDurationMonths: e.target.value }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t('admin:settings.graceDaysLabel')}
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={form.gracePeriodDays}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, gracePeriodDays: e.target.value }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('admin:settings.storageQuotaLabel')}
              </label>
              <input
                type="number"
                min={64}
                max={1000000}
                value={form.storageQuotaMb}
                onChange={(e) =>
                  setForm((f) => ({ ...f, storageQuotaMb: e.target.value }))
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              />
              <p className="mt-1 text-xs text-slate-500">
                {t('admin:settings.storageQuotaHint')}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t('admin:settings.supportEmailLabel')}
                </label>
                <input
                  type="email"
                  value={form.supportEmail}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, supportEmail: e.target.value }))
                  }
                  placeholder="support@dailydoodh.in"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t('admin:settings.supportMobileLabel')}
                </label>
                <input
                  type="tel"
                  value={form.supportMobile}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, supportMobile: e.target.value }))
                  }
                  placeholder="+91 98765 43210"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>
            </div>

            {/* Platform SaaS UPI Billing Configuration (distinct from shop customer UPI) */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-4">
              <div className="flex items-start gap-2.5">
                <QrCode
                  className="h-4 w-4 text-teal-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {t('admin:settings.upiSectionTitle')}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {t('admin:settings.upiSectionDesc')}
                  </p>
                </div>
              </div>

              <label className="flex min-h-[40px] items-center gap-2.5 text-sm text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.platformUpiEnabled}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      platformUpiEnabled: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span>{t('admin:settings.enableManualUpiLabel')}</span>
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('admin:settings.platformUpiIdLabel')}
                  </label>
                  <input
                    type="text"
                    value={form.platformUpiId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, platformUpiId: e.target.value }))
                    }
                    placeholder="dailydoodh@okicici"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-mono focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t('admin:settings.platformPayeeLabel')}
                  </label>
                  <input
                    type="text"
                    value={form.platformUpiPayeeName}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        platformUpiPayeeName: e.target.value,
                      }))
                    }
                    placeholder="DailyDoodh"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t('admin:settings.paymentInstructionsLabel')}
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={form.platformPaymentInstructions}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      platformPaymentInstructions: e.target.value,
                    }))
                  }
                  placeholder={t('admin:settings.paymentInstructionsPlaceholder')}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
              <div>
                <span className="block text-slate-500">
                  {t('admin:settings.defaultCurrencyLabel')}
                </span>
                <span className="font-mono font-semibold text-slate-900">
                  {data.defaultCurrency}
                </span>
              </div>
              <div>
                <span className="block text-slate-500">
                  {t('admin:settings.defaultTimezoneLabel')}
                </span>
                <span className="font-mono font-semibold text-slate-900">
                  {data.defaultTimezone}
                </span>
              </div>
            </div>

            <label className="flex min-h-[40px] items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.maintenanceMode}
                onChange={(e) =>
                  setForm((f) => ({ ...f, maintenanceMode: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
              />
              <span>{t('admin:settings.maintenanceModeLabel')}</span>
            </label>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={mutation.isPending}
                className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
              >
                {mutation.isPending
                  ? t('common:actions.saving')
                  : t('admin:settings.saveSettingsBtn')}
              </button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}
