import { useTranslation } from 'react-i18next';
import { AppShell } from '../../layouts/AppShell';
import { useAuth } from '../../hooks/useAuth';
import { DailyPickupQueueView } from '../pickups/DailyPickupQueueView';

export function ShopPickupsPage() {
  const { t } = useTranslation(['employee']);
  const { subscriptionState } = useAuth();

  return (
    <AppShell title={t('employee:pickups.shopPageTitle')}>
      <DailyPickupQueueView
        mode="shop"
        permissions={{
          canConfirm: true,
          canAdjustQuantity: true,
          canAddExtra: true,
          canMarkNotCollected: true,
          canCancel: true,
          canGenerate: true,
          showPricing: true,
          operationsAvailable: subscriptionState?.canMutateBusinessData ?? true,
        }}
      />
    </AppShell>
  );
}
