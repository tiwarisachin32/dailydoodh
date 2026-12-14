import { useQuery } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AppShell } from '../../layouts/AppShell';
import { ApiClientError } from '../../services/apiClient';
import { employeeApi } from '../../services/employeeApi';
import { DailyPickupQueueView } from '../pickups/DailyPickupQueueView';

export function EmployeePickupsPage() {
  const { t } = useTranslation(['employee', 'common']);
  const capabilitiesQuery = useQuery({
    queryKey: ['employee', 'pickup-capabilities'],
    queryFn: () => employeeApi.getPickupCapabilities(),
    retry: false,
  });

  const isForbidden =
    capabilitiesQuery.error instanceof ApiClientError &&
    capabilitiesQuery.error.statusCode === 403;

  return (
    <AppShell title={t('employee:pickupsPlaceholder.pageTitle')}>
      {capabilitiesQuery.isLoading && (
        <div className="max-w-5xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          {t('common:actions.loading')}
        </div>
      )}

      {capabilitiesQuery.isError && (
        <div className="max-w-3xl rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800 flex items-start gap-3">
          <Lock className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
          <p>
            {isForbidden
              ? t('employee:pickupsPlaceholder.accessDenied')
              : t('employee:pickupsPlaceholder.loadError')}
          </p>
        </div>
      )}

      {capabilitiesQuery.data && (
        <DailyPickupQueueView
          mode="employee"
          permissions={{
            canConfirm: capabilitiesQuery.data.permissions.canConfirmStorePickup,
            canAdjustQuantity:
              capabilitiesQuery.data.permissions.canAdjustPickupQuantity,
            canAddExtra: capabilitiesQuery.data.permissions.canAddExtraPickupItems,
            canMarkNotCollected:
              capabilitiesQuery.data.permissions.canMarkPickupNotCollected,
            canCancel: false,
            canGenerate: capabilitiesQuery.data.permissions.canViewPickupQueue,
            showPricing: false,
            operationsAvailable: capabilitiesQuery.data.operationsAvailable,
          }}
        />
      )}
    </AppShell>
  );
}
