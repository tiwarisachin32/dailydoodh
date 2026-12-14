import type {
  EmployeePermissions,
  EmployeeResponsibilityMode,
} from '../types/api';

export const EMPLOYEE_RESPONSIBILITY_OPTIONS: readonly EmployeeResponsibilityMode[] =
  [
    'HOME_DELIVERY_ONLY',
    'STORE_PICKUP_ONLY',
    'HOME_DELIVERY_AND_STORE_PICKUP',
  ] as const;

export const HOME_DELIVERY_PERMISSION_KEYS: readonly (keyof EmployeePermissions)[] =
  [
    'canViewAssignedCustomers',
    'canMarkDelivery',
    'canUpdateDeliveredQuantity',
    'canRecordCustomerCancellation',
    'canAddExtraDeliveryItems',
    'canUndoOwnDelivery',
    'canBulkMarkDelivery',
  ] as const;

export const STORE_PICKUP_PERMISSION_KEYS: readonly (keyof EmployeePermissions)[] =
  [
    'canViewPickupQueue',
    'canConfirmStorePickup',
    'canAdjustPickupQuantity',
    'canAddExtraPickupItems',
    'canMarkPickupNotCollected',
  ] as const;

export const EMPLOYEE_FINANCIAL_PERMISSION_KEYS: readonly (keyof EmployeePermissions)[] =
  ['canCollectPayment', 'canViewAssignedCustomerBalance'] as const;

export const DEFAULT_EMPLOYEE_PERMISSIONS: EmployeePermissions = {
  canHandleHomeDelivery: true,
  canViewAssignedCustomers: true,
  canMarkDelivery: true,
  canUpdateDeliveredQuantity: false,
  canRecordCustomerCancellation: false,
  canCollectPayment: false,
  canViewAssignedCustomerBalance: false,
  canAddExtraDeliveryItems: false,
  canUndoOwnDelivery: false,
  canBulkMarkDelivery: false,
  canHandleStorePickup: false,
  canViewPickupQueue: false,
  canConfirmStorePickup: false,
  canAdjustPickupQuantity: false,
  canAddExtraPickupItems: false,
  canMarkPickupNotCollected: false,
};

export function normalizeClientEmployeePermissions(
  raw?: Partial<EmployeePermissions> | null
): EmployeePermissions {
  const source = raw ?? {};
  const canHandleHomeDelivery =
    typeof source.canHandleHomeDelivery === 'boolean'
      ? source.canHandleHomeDelivery
      : true;
  const canHandleStorePickup =
    typeof source.canHandleStorePickup === 'boolean'
      ? source.canHandleStorePickup
      : false;

  return {
    canHandleHomeDelivery,
    canViewAssignedCustomers: canHandleHomeDelivery
      ? (source.canViewAssignedCustomers ?? true)
      : false,
    canMarkDelivery: canHandleHomeDelivery
      ? (source.canMarkDelivery ?? true)
      : false,
    canUpdateDeliveredQuantity: canHandleHomeDelivery
      ? (source.canUpdateDeliveredQuantity ?? false)
      : false,
    canRecordCustomerCancellation: canHandleHomeDelivery
      ? (source.canRecordCustomerCancellation ?? false)
      : false,
    canCollectPayment: source.canCollectPayment ?? false,
    canViewAssignedCustomerBalance:
      source.canViewAssignedCustomerBalance ?? false,
    canAddExtraDeliveryItems: canHandleHomeDelivery
      ? (source.canAddExtraDeliveryItems ?? false)
      : false,
    canUndoOwnDelivery: canHandleHomeDelivery
      ? (source.canUndoOwnDelivery ?? false)
      : false,
    canBulkMarkDelivery: canHandleHomeDelivery
      ? (source.canBulkMarkDelivery ?? false)
      : false,
    canHandleStorePickup,
    canViewPickupQueue: canHandleStorePickup
      ? (source.canViewPickupQueue ?? false)
      : false,
    canConfirmStorePickup: canHandleStorePickup
      ? (source.canConfirmStorePickup ?? false)
      : false,
    canAdjustPickupQuantity: canHandleStorePickup
      ? (source.canAdjustPickupQuantity ?? false)
      : false,
    canAddExtraPickupItems: canHandleStorePickup
      ? (source.canAddExtraPickupItems ?? false)
      : false,
    canMarkPickupNotCollected: canHandleStorePickup
      ? (source.canMarkPickupNotCollected ?? false)
      : false,
  };
}

export function deriveClientEmployeeResponsibility(
  raw?: Partial<EmployeePermissions> | null
): EmployeeResponsibilityMode {
  const normalized = normalizeClientEmployeePermissions(raw);
  if (normalized.canHandleHomeDelivery && normalized.canHandleStorePickup) {
    return 'HOME_DELIVERY_AND_STORE_PICKUP';
  }
  if (normalized.canHandleStorePickup) {
    return 'STORE_PICKUP_ONLY';
  }
  return 'HOME_DELIVERY_ONLY';
}

export function buildClientPermissionsForMode(
  mode: EmployeeResponsibilityMode,
  existing?: Partial<EmployeePermissions> | null
): EmployeePermissions {
  const base = normalizeClientEmployeePermissions(existing);
  const enableDelivery =
    mode === 'HOME_DELIVERY_ONLY' ||
    mode === 'HOME_DELIVERY_AND_STORE_PICKUP';
  const enablePickup =
    mode === 'STORE_PICKUP_ONLY' ||
    mode === 'HOME_DELIVERY_AND_STORE_PICKUP';

  return {
    ...base,
    canHandleHomeDelivery: enableDelivery,
    canViewAssignedCustomers: enableDelivery
      ? base.canHandleHomeDelivery
        ? base.canViewAssignedCustomers
        : true
      : false,
    canMarkDelivery: enableDelivery
      ? base.canHandleHomeDelivery
        ? base.canMarkDelivery
        : true
      : false,
    canUpdateDeliveredQuantity: enableDelivery
      ? base.canUpdateDeliveredQuantity
      : false,
    canRecordCustomerCancellation: enableDelivery
      ? base.canRecordCustomerCancellation
      : false,
    canAddExtraDeliveryItems: enableDelivery
      ? base.canAddExtraDeliveryItems
      : false,
    canUndoOwnDelivery: enableDelivery ? base.canUndoOwnDelivery : false,
    canBulkMarkDelivery: enableDelivery ? base.canBulkMarkDelivery : false,
    canHandleStorePickup: enablePickup,
    canViewPickupQueue: enablePickup
      ? base.canHandleStorePickup
        ? base.canViewPickupQueue
        : true
      : false,
    canConfirmStorePickup: enablePickup
      ? base.canHandleStorePickup
        ? base.canConfirmStorePickup
        : true
      : false,
    canAdjustPickupQuantity: enablePickup
      ? base.canHandleStorePickup
        ? base.canAdjustPickupQuantity
        : true
      : false,
    canAddExtraPickupItems: enablePickup
      ? base.canHandleStorePickup
        ? base.canAddExtraPickupItems
        : true
      : false,
    canMarkPickupNotCollected: enablePickup
      ? base.canHandleStorePickup
        ? base.canMarkPickupNotCollected
        : true
      : false,
  };
}
