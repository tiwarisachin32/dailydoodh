import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSelector } from '../../components/LanguageSelector';
import { LoadingState } from '../../components/LoadingState';
import { NotificationPreferencesCard } from '../../components/notifications/NotificationPreferencesCard';
import { PWAInstallPrompt } from '../../components/PWAInstallPrompt';
import { StatusText } from '../../components/StatusText';
import { useAuth } from '../../hooks/useAuth';
import { AppShell } from '../../layouts/AppShell';
import { employeeApi } from '../../services/employeeApi';
import type { PlatformModule } from '../../types/api';
import {
  deriveClientEmployeeResponsibility,
  normalizeClientEmployeePermissions,
} from '../../utils/employeePermissions';
import { formatIstDate, formatMobileDisplay } from '../../utils/formatters';

export function EmployeeProfilePage() {
  const { t } = useTranslation(['employee', 'common']);
  const { moduleEntitlements } = useAuth();
  const [showPermissions, setShowPermissions] = useState(false);
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['employee-profile'],
    queryFn: () => employeeApi.getProfile(),
  });

  const profile = data?.employeeProfile;
  const permissions = profile
    ? normalizeClientEmployeePermissions(profile.permissions)
    : null;
  const preservedBlockedTracks: Array<{
    module: PlatformModule;
    status: string;
  }> = [];
  if (moduleEntitlements && permissions) {
    if (
      permissions.canHandleHomeDelivery &&
      !moduleEntitlements.canUseHomeDelivery
    ) {
      preservedBlockedTracks.push({
        module: 'DELIVERY',
        status: moduleEntitlements.modules.DELIVERY.entitlementStatus,
      });
    }
    if (
      permissions.canHandleStorePickup &&
      !moduleEntitlements.canUseStorePickup
    ) {
      preservedBlockedTracks.push({
        module: 'PICKUP',
        status: moduleEntitlements.modules.PICKUP.entitlementStatus,
      });
    }
    if (permissions.canHandlePosSales && !moduleEntitlements.canUsePos) {
      preservedBlockedTracks.push({
        module: 'POS',
        status: moduleEntitlements.modules.POS.entitlementStatus,
      });
    }
  }
  const responsibility =
    data?.operationalResponsibility ??
    profile?.operationalResponsibility ??
    (profile ? deriveClientEmployeeResponsibility(profile.permissions) : null);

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
                  {responsibility && (
                    <div>
                      <dt className="text-xs text-slate-500">
                        {t('employee:profile.responsibility')}
                      </dt>
                      <dd className="mt-1 font-medium text-slate-900">
                        {t(`employee:responsibilities.${responsibility}`)}
                      </dd>
                    </div>
                  )}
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
                        : !permissions?.canHandleHomeDelivery
                        ? t('employee:profile.routeNotRequired')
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

          <NotificationPreferencesCard />

          {permissions && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  {t('employee:profile.permissionsTitle')}
                </h3>
                <button
                  type="button"
                  aria-expanded={showPermissions}
                  onClick={() => setShowPermissions((prev) => !prev)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  {showPermissions ? (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {showPermissions
                      ? t('employee:profile.hidePermissionsBtn')
                      : t('employee:profile.viewPermissionsBtn')}
                  </span>
                </button>
              </div>
              {preservedBlockedTracks.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 space-y-1">
                  <p className="font-semibold">
                    {t('employee:modules.preservedNoticeTitle')}
                  </p>
                  <p>
                    {preservedBlockedTracks
                      .map((item) =>
                        t('employee:modules.preservedTrackItem', {
                          module: t(`employee:modules.names.${item.module}`),
                          status: t(`employee:modules.statuses.${item.status}`),
                        })
                      )
                      .join(' · ')}
                  </p>
                </div>
              )}
              {showPermissions && (
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-slate-700 pt-1">
                <li>
                  {t('employee:profile.permHandleHomeDelivery')}{' '}
                  <strong>
                    {permissions.canHandleHomeDelivery
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permViewCustomers')}{' '}
                  <strong>
                    {permissions.canViewAssignedCustomers
                      ? t('employee:profile.allowed')
                      : t('employee:profile.restricted')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permMarkDelivery')}{' '}
                  <strong>
                    {permissions.canMarkDelivery
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permUpdateQty')}{' '}
                  <strong>
                    {permissions.canUpdateDeliveredQuantity
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permCancel')}{' '}
                  <strong>
                    {permissions.canRecordCustomerCancellation
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permAddExtra')}{' '}
                  <strong>
                    {permissions.canAddExtraDeliveryItems
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permUndoOwn')}{' '}
                  <strong>
                    {permissions.canUndoOwnDelivery
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permBulkMark')}{' '}
                  <strong>
                    {permissions.canBulkMarkDelivery
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permHandleStorePickup')}{' '}
                  <strong>
                    {permissions.canHandleStorePickup
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permViewPickupQueue')}{' '}
                  <strong>
                    {permissions.canViewPickupQueue
                      ? t('employee:profile.allowed')
                      : t('employee:profile.restricted')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permConfirmStorePickup')}{' '}
                  <strong>
                    {permissions.canConfirmStorePickup
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permAdjustPickupQuantity')}{' '}
                  <strong>
                    {permissions.canAdjustPickupQuantity
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permAddExtraPickupItems')}{' '}
                  <strong>
                    {permissions.canAddExtraPickupItems
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permMarkPickupNotCollected')}{' '}
                  <strong>
                    {permissions.canMarkPickupNotCollected
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permHandlePosSales')}{' '}
                  <strong>
                    {permissions.canHandlePosSales
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permViewPosCatalog')}{' '}
                  <strong>
                    {permissions.canViewPosCatalog
                      ? t('employee:profile.allowed')
                      : t('employee:profile.restricted')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permCreatePosSale')}{' '}
                  <strong>
                    {permissions.canCreatePosSale
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permApplyPosDiscount')}{' '}
                  <strong>
                    {permissions.canApplyPosDiscount
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permCancelPosSale')}{' '}
                  <strong>
                    {permissions.canCancelPosSale
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permRefundPosSale')}{' '}
                  <strong>
                    {permissions.canRefundPosSale
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permAccessPosReceipts')}{' '}
                  <strong>
                    {permissions.canAccessPosReceipts
                      ? t('employee:profile.allowed')
                      : t('employee:profile.restricted')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permViewBalance')}{' '}
                  <strong>
                    {permissions.canViewAssignedCustomerBalance
                      ? t('employee:profile.allowed')
                      : t('employee:profile.restricted')}
                  </strong>
                </li>
                <li>
                  {t('employee:profile.permCollectPayment')}{' '}
                  <strong>
                    {permissions.canCollectPayment
                      ? t('employee:profile.enabled')
                      : t('employee:profile.disabled')}
                  </strong>
                </li>
              </ul>
              )}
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
