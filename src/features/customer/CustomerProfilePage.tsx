import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  KeyRound,
  LogOut,
  MapPin,
  Store,
  UserCircle2,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSelector } from '../../components/LanguageSelector';
import { LoadingState } from '../../components/LoadingState';
import { NotificationPreferencesCard } from '../../components/notifications/NotificationPreferencesCard';
import { StatusText } from '../../components/StatusText';
import { ChangePasswordModal } from '../auth/ChangePasswordModal';
import { useAuth } from '../../hooks/useAuth';
import { CustomerShell } from '../../layouts/CustomerShell';
import { customerPortalApi } from '../../services/customerPortalApi';
import { formatIstDate, formatMobileDisplay } from '../../utils/formatters';

export function CustomerProfilePage() {
  const { t } = useTranslation(['nav', 'auth']);
  const { logout } = useAuth();
  const [changePwOpen, setChangePwOpen] = useState(false);

  const profileQuery = useQuery({
    queryKey: ['customer-portal-profile'],
    queryFn: () => customerPortalApi.getProfile(),
  });

  const data = profileQuery.data;

  return (
    <CustomerShell
      title={t('nav:customer.profile', { defaultValue: 'Profile' })}
    >
      <div className="space-y-5">
        {profileQuery.isLoading && (
          <LoadingState label={t('auth:customerPortal.loading')} />
        )}

        {profileQuery.isError && (
          <div
            className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2.5"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {profileQuery.error instanceof Error
                ? profileQuery.error.message
                : t('auth:customerPortal.loadError')}
            </span>
          </div>
        )}

        {data && (
          <>
            {/* Customer Profile Card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <UserCircle2 className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {data.customer.fullName}
                    </h2>
                    <p className="text-xs font-mono text-slate-500">
                      {data.customer.customerCode}
                    </p>
                  </div>
                </div>
                <StatusText status={data.customer.status} />
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">
                    {t('auth:customerPortal.fields.mobile')}
                  </dt>
                  <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {formatMobileDisplay(data.customer.mobile)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    {t('auth:customerPortal.fields.email')}
                  </dt>
                  <dd className="mt-0.5 text-slate-800">
                    {data.customer.email || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    {t('auth:customerPortal.fields.preferredShift')}
                  </dt>
                  <dd className="mt-0.5 text-slate-800">
                    {t(`auth:customerPortal.shifts.${data.customer.preferredShift}`)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    {t('auth:customerPortal.fields.customerSince')}
                  </dt>
                  <dd className="mt-0.5 text-slate-800 tabular-nums">
                    {data.customer.customerSince}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('auth:customerPortal.fields.address')}</span>
                  </dt>
                  <dd className="mt-0.5 text-slate-900">
                    {[
                      data.customer.flatNumber,
                      data.customer.buildingName,
                      data.customer.addressLine1,
                      data.customer.addressLine2,
                      data.customer.landmark,
                      data.customer.locality,
                      `${data.customer.city}, ${data.customer.state}`,
                      data.customer.postalCode,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </dd>
                </div>
                {data.customer.portalLastLoginAt && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-slate-500">
                      {t('auth:customerPortal.fields.lastLogin')}
                    </dt>
                    <dd className="mt-0.5 text-xs text-slate-600 tabular-nums">
                      {formatIstDate(data.customer.portalLastLoginAt, true)}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            {/* Linked Milk Shop */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Store className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>{t('auth:customerPortal.linkedShopTitle')}</span>
              </div>
              <p className="text-sm text-slate-800">
                {data.shop.shopName}{' '}
                <span className="font-mono text-xs text-slate-500">
                  ({data.shop.shopCode})
                </span>
              </p>
              <p className="text-xs text-slate-600 font-mono tabular-nums">
                {formatMobileDisplay(data.shop.mobile)}
              </p>
            </section>

            {/* Account & Preferences */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">
                {t('auth:customerPortal.preferencesTitle')}
              </h3>

              <LanguageSelector variant="compact" idPrefix="customer-lang" />

              <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setChangePwOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <KeyRound className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  <span>{t('auth:shell.changePassword')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{t('auth:shell.signOut')}</span>
                </button>
              </div>
            </section>

            <NotificationPreferencesCard />
          </>
        )}
      </div>

      {changePwOpen && (
        <ChangePasswordModal onClose={() => setChangePwOpen(false)} />
      )}
    </CustomerShell>
  );
}
