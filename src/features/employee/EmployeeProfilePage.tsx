import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { LanguageSelector } from '../../components/LanguageSelector';
import { LoadingState } from '../../components/LoadingState';
import { PWAInstallPrompt } from '../../components/PWAInstallPrompt';
import { StatusText } from '../../components/StatusText';
import { AppShell } from '../../layouts/AppShell';
import { employeeApi } from '../../services/employeeApi';
import { formatIstDate, formatMobileDisplay } from '../../utils/formatters';

export function EmployeeProfilePage() {
  const { t } = useTranslation(['employee', 'common']);
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['employee-profile'],
    queryFn: () => employeeApi.getProfile(),
  });

  const profile = data?.employeeProfile;

  const translateShift = (shift?: string) => {
    if (shift === 'MORNING') return t('employee:dashboard.shiftMorning');
    if (shift === 'EVENING') return t('employee:dashboard.shiftEvening');
    if (shift === 'BOTH') return t('employee:dashboard.shiftBoth');
    return shift ?? '';
  };

  return (
    <AppShell title={t('employee:profile.pageTitle')}>
      {isLoading && <LoadingState label={t('employee:profile.loadingLabel')} />}

      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error instanceof Error
            ? error.message
            : t('employee:profile.loadError')}
        </div>
      )}

      {data && (
        <div className="max-w-2xl space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {data.employee.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('employee:profile.roleSubtitle')}
                  {profile ? ` · ${profile.employeeCode}` : ''}
                </p>
              </div>
              <StatusText status={data.employee.status} />
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs text-slate-500">
                  {t('employee:profile.registeredMobile')}
                </dt>
                <dd className="mt-1 font-mono font-semibold text-slate-900 tabular-nums">
                  {formatMobileDisplay(data.employee.mobile)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">
                  {t('employee:profile.email')}
                </dt>
                <dd className="mt-1 text-slate-900">
                  {data.employee.email || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">
                  {t('employee:profile.milkShop')}
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {data.shop.shopName}
                </dd>
                <dd className="font-mono text-xs text-slate-500">
                  {data.shop.shopCode}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">
                  {t('employee:profile.lastSignIn')}
                </dt>
                <dd className="mt-1 font-mono text-xs text-slate-800 tabular-nums">
                  {formatIstDate(data.employee.lastLoginAt, true)}
                </dd>
              </div>

              {profile && (
                <>
                  <div>
                    <dt className="text-xs text-slate-500">
                      {t('employee:profile.preferredShift')}
                    </dt>
                    <dd className="mt-1 font-medium text-slate-900">
                      {translateShift(profile.preferredShift)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">
                      {t('employee:profile.joiningDate')}
                    </dt>
                    <dd className="mt-1 font-mono text-xs text-slate-900">
                      {profile.joiningDate}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">
                      {t('employee:profile.locality')}
                    </dt>
                    <dd className="mt-1 text-slate-900">
                      {profile.locality || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">
                      {t('employee:profile.assignedRoutes')}
                    </dt>
                    <dd className="mt-1 text-slate-900">
                      {data.assignedRoutes.length > 0
                        ? data.assignedRoutes
                            .map((r) => `${r.routeCode} (${r.routeName})`)
                            .join(', ')
                        : '—'}
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <LanguageSelector idPrefix="employee-profile-lang" />
          </section>

          {profile && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                {t('employee:profile.permissionsTitle')}
              </h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-slate-700">
                <li>
                  {t('employee:profile.permViewCustomers')}{' '}
                  <strong>
                    {profile.permissions.canViewAssignedCustomers
                      ? t('employee:profile.allowed')
                      : t('employee:profile.restricted')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permMarkDelivery')}{' '}
                  <strong>
                    {profile.permissions.canMarkDelivery
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permUpdateQty')}{' '}
                  <strong>
                    {profile.permissions.canUpdateDeliveredQuantity
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permCancel')}{' '}
                  <strong>
                    {profile.permissions.canRecordCustomerCancellation
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permAddExtra')}{' '}
                  <strong>
                    {profile.permissions.canAddExtraDeliveryItems
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permUndoOwn')}{' '}
                  <strong>
                    {profile.permissions.canUndoOwnDelivery
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permBulkMark')}{' '}
                  <strong>
                    {profile.permissions.canBulkMarkDelivery
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permViewBalance')}{' '}
                  <strong>
                    {profile.permissions.canViewAssignedCustomerBalance
                      ? t('employee:profile.allowed')
                      : t('employee:profile.restricted')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permCollectPayment')}{' '}
                  <strong>
                    {profile.permissions.canCollectPayment
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
              </ul>
            </section>
          )}
          <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <PWAInstallPrompt variant="menu-row" />
          </section>
        </div>
      )}
    </AppShell>
  );
}
