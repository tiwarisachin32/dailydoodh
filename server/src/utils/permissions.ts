import {
  EMPLOYEE_DEFAULT_PERMISSIONS,
  EMPLOYEE_RESPONSIBILITY_MODES,
  HOME_DELIVERY_PERMISSION_KEYS,
  POS_PERMISSION_KEYS,
  STORE_PICKUP_PERMISSION_KEYS,
  type EmployeeResponsibilityMode,
} from '../constants/domain.ts';
import type { IEmployeePermissions } from '../models/EmployeeProfile.ts';
import { AppError } from './errors.ts';

export type EmployeePermissionsPatch = Partial<IEmployeePermissions> & {
  operationalResponsibility?: EmployeeResponsibilityMode;
};

/**
 * Safely normalizes stored employee permissions to the canonical shape
 * without mutating database documents or granting any unverified privilege.
 * - Legacy records without `canHandleHomeDelivery` default to `true`.
 * - Legacy records without store pickup or POS keys default to `false`.
 * - When an operational track (`canHandleHomeDelivery`, `canHandleStorePickup`,
 *   or `canHandlePosSales`) is explicitly `false`, all granular capabilities on
 *   that track resolve to `false` as defense-in-depth.
 */
export function normalizeEmployeePermissions(
  raw: unknown
): IEmployeePermissions {
  const source =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  const readCanonicalOrSafeDefault = (
    canonicalKey: keyof IEmployeePermissions,
    defaultValue: boolean,
    legacyDenyKeys: string[] = []
  ): boolean => {
    if (typeof source[canonicalKey] === 'boolean') {
      return source[canonicalKey] as boolean;
    }
    // Never escalate privilege from legacy keys; only honor explicit denials.
    for (const legacyKey of legacyDenyKeys) {
      if (source[legacyKey] === false) {
        return false;
      }
    }
    return defaultValue;
  };

  const canHandleHomeDelivery = readCanonicalOrSafeDefault(
    'canHandleHomeDelivery',
    EMPLOYEE_DEFAULT_PERMISSIONS.canHandleHomeDelivery
  );
  const canHandleStorePickup = readCanonicalOrSafeDefault(
    'canHandleStorePickup',
    EMPLOYEE_DEFAULT_PERMISSIONS.canHandleStorePickup
  );
  const canHandlePosSales = readCanonicalOrSafeDefault(
    'canHandlePosSales',
    EMPLOYEE_DEFAULT_PERMISSIONS.canHandlePosSales
  );

  return {
    canHandleHomeDelivery,
    canViewAssignedCustomers: canHandleHomeDelivery
      ? readCanonicalOrSafeDefault(
          'canViewAssignedCustomers',
          EMPLOYEE_DEFAULT_PERMISSIONS.canViewAssignedCustomers,
          ['canViewCustomers']
        )
      : false,
    canMarkDelivery: canHandleHomeDelivery
      ? readCanonicalOrSafeDefault(
          'canMarkDelivery',
          EMPLOYEE_DEFAULT_PERMISSIONS.canMarkDelivery,
          ['canMarkDeliveries']
        )
      : false,
    canUpdateDeliveredQuantity: canHandleHomeDelivery
      ? readCanonicalOrSafeDefault('canUpdateDeliveredQuantity', false)
      : false,
    canRecordCustomerCancellation: canHandleHomeDelivery
      ? readCanonicalOrSafeDefault('canRecordCustomerCancellation', false)
      : false,
    canCollectPayment: readCanonicalOrSafeDefault('canCollectPayment', false),
    canViewAssignedCustomerBalance: readCanonicalOrSafeDefault(
      'canViewAssignedCustomerBalance',
      false
    ),
    canAddExtraDeliveryItems: canHandleHomeDelivery
      ? readCanonicalOrSafeDefault('canAddExtraDeliveryItems', false)
      : false,
    canUndoOwnDelivery: canHandleHomeDelivery
      ? readCanonicalOrSafeDefault('canUndoOwnDelivery', false)
      : false,
    canBulkMarkDelivery: canHandleHomeDelivery
      ? readCanonicalOrSafeDefault('canBulkMarkDelivery', false)
      : false,
    canHandleStorePickup,
    canViewPickupQueue: canHandleStorePickup
      ? readCanonicalOrSafeDefault('canViewPickupQueue', false)
      : false,
    canConfirmStorePickup: canHandleStorePickup
      ? readCanonicalOrSafeDefault('canConfirmStorePickup', false)
      : false,
    canAdjustPickupQuantity: canHandleStorePickup
      ? readCanonicalOrSafeDefault('canAdjustPickupQuantity', false)
      : false,
    canAddExtraPickupItems: canHandleStorePickup
      ? readCanonicalOrSafeDefault('canAddExtraPickupItems', false)
      : false,
    canMarkPickupNotCollected: canHandleStorePickup
      ? readCanonicalOrSafeDefault('canMarkPickupNotCollected', false)
      : false,
    canHandlePosSales,
    canViewPosCatalog: canHandlePosSales
      ? readCanonicalOrSafeDefault('canViewPosCatalog', false)
      : false,
    canCreatePosSale: canHandlePosSales
      ? readCanonicalOrSafeDefault('canCreatePosSale', false)
      : false,
    canApplyPosDiscount: canHandlePosSales
      ? readCanonicalOrSafeDefault('canApplyPosDiscount', false)
      : false,
    canCancelPosSale: canHandlePosSales
      ? readCanonicalOrSafeDefault('canCancelPosSale', false)
      : false,
    canRefundPosSale: canHandlePosSales
      ? readCanonicalOrSafeDefault('canRefundPosSale', false)
      : false,
    canAccessPosReceipts: canHandlePosSales
      ? readCanonicalOrSafeDefault('canAccessPosReceipts', false)
      : false,
  };
}

export function deriveEmployeeResponsibility(
  rawPermissions: unknown
): EmployeeResponsibilityMode {
  const permissions = normalizeEmployeePermissions(rawPermissions);
  const d = permissions.canHandleHomeDelivery;
  const p = permissions.canHandleStorePickup;
  const pos = permissions.canHandlePosSales;

  if (d && p && pos) {
    return EMPLOYEE_RESPONSIBILITY_MODES.ALL_OPERATIONS;
  }
  if (d && p) {
    return EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_STORE_PICKUP;
  }
  if (d && pos) {
    return EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_POS;
  }
  if (p && pos) {
    return EMPLOYEE_RESPONSIBILITY_MODES.STORE_PICKUP_AND_POS;
  }
  if (p) {
    return EMPLOYEE_RESPONSIBILITY_MODES.STORE_PICKUP_ONLY;
  }
  if (pos) {
    return EMPLOYEE_RESPONSIBILITY_MODES.POS_ONLY;
  }
  return EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_ONLY;
}

export function buildPermissionsForResponsibility(
  mode: EmployeeResponsibilityMode,
  existing?: Partial<IEmployeePermissions>
): IEmployeePermissions {
  const base = normalizeEmployeePermissions(existing);
  const enableDelivery =
    mode === EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_ONLY ||
    mode === EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_STORE_PICKUP ||
    mode === EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_POS ||
    mode === EMPLOYEE_RESPONSIBILITY_MODES.ALL_OPERATIONS;
  const enablePickup =
    mode === EMPLOYEE_RESPONSIBILITY_MODES.STORE_PICKUP_ONLY ||
    mode === EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_STORE_PICKUP ||
    mode === EMPLOYEE_RESPONSIBILITY_MODES.STORE_PICKUP_AND_POS ||
    mode === EMPLOYEE_RESPONSIBILITY_MODES.ALL_OPERATIONS;
  const enablePos =
    mode === EMPLOYEE_RESPONSIBILITY_MODES.POS_ONLY ||
    mode === EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_POS ||
    mode === EMPLOYEE_RESPONSIBILITY_MODES.STORE_PICKUP_AND_POS ||
    mode === EMPLOYEE_RESPONSIBILITY_MODES.ALL_OPERATIONS;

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
    canHandlePosSales: enablePos,
    canViewPosCatalog: enablePos
      ? base.canHandlePosSales
        ? base.canViewPosCatalog
        : true
      : false,
    canCreatePosSale: enablePos
      ? base.canHandlePosSales
        ? base.canCreatePosSale
        : true
      : false,
    canApplyPosDiscount: enablePos ? base.canApplyPosDiscount : false,
    canCancelPosSale: enablePos ? base.canCancelPosSale : false,
    canRefundPosSale: enablePos ? base.canRefundPosSale : false,
    canAccessPosReceipts: enablePos
      ? base.canHandlePosSales
        ? base.canAccessPosReceipts
        : true
      : false,
  };
}

export function extractStorePickupPermissions(
  permissions: IEmployeePermissions
) {
  return {
    canHandleStorePickup: permissions.canHandleStorePickup,
    canViewPickupQueue: permissions.canViewPickupQueue,
    canConfirmStorePickup: permissions.canConfirmStorePickup,
    canAdjustPickupQuantity: permissions.canAdjustPickupQuantity,
    canAddExtraPickupItems: permissions.canAddExtraPickupItems,
    canMarkPickupNotCollected: permissions.canMarkPickupNotCollected,
  };
}

export function extractPosPermissions(permissions: IEmployeePermissions) {
  return {
    canHandlePosSales: permissions.canHandlePosSales,
    canViewPosCatalog: permissions.canViewPosCatalog,
    canCreatePosSale: permissions.canCreatePosSale,
    canApplyPosDiscount: permissions.canApplyPosDiscount,
    canCancelPosSale: permissions.canCancelPosSale,
    canRefundPosSale: permissions.canRefundPosSale,
    canAccessPosReceipts: permissions.canAccessPosReceipts,
  };
}

/**
 * Merges a validated owner-supplied permission patch over an employee's
 * current normalized permissions. Enforces at least one active operational
 * responsibility (Home Delivery, Store Pickup, or POS Sales) and clears sub-flags
 * on disabled tracks so stale capabilities are never stored.
 */
export function mergeAndValidateEmployeePermissions(
  currentRaw: unknown,
  patch: EmployeePermissionsPatch = {}
): IEmployeePermissions {
  const current = normalizeEmployeePermissions(currentRaw);
  const { operationalResponsibility, ...flagPatch } = patch;

  const starting = operationalResponsibility
    ? buildPermissionsForResponsibility(operationalResponsibility, current)
    : { ...current };

  const nextCanHandleHomeDelivery =
    flagPatch.canHandleHomeDelivery ?? starting.canHandleHomeDelivery;
  const nextCanHandleStorePickup =
    flagPatch.canHandleStorePickup ?? starting.canHandleStorePickup;
  const nextCanHandlePosSales =
    flagPatch.canHandlePosSales ?? starting.canHandlePosSales;

  if (
    !nextCanHandleHomeDelivery &&
    !nextCanHandleStorePickup &&
    !nextCanHandlePosSales
  ) {
    throw new AppError(
      400,
      'INVALID_OPERATIONAL_RESPONSIBILITY',
      'At least one operational responsibility (Home Delivery, Store Pickup, or POS Sales) must remain enabled.'
    );
  }

  const enablingDeliveryFreshly =
    !starting.canHandleHomeDelivery && nextCanHandleHomeDelivery;
  const enablingPickupFreshly =
    !starting.canHandleStorePickup && nextCanHandleStorePickup;
  const enablingPosFreshly =
    !starting.canHandlePosSales && nextCanHandlePosSales;

  const merged: IEmployeePermissions = {
    ...starting,
    canHandleHomeDelivery: nextCanHandleHomeDelivery,
    canHandleStorePickup: nextCanHandleStorePickup,
    canHandlePosSales: nextCanHandlePosSales,
    canCollectPayment:
      flagPatch.canCollectPayment ?? starting.canCollectPayment,
    canViewAssignedCustomerBalance:
      flagPatch.canViewAssignedCustomerBalance ??
      starting.canViewAssignedCustomerBalance,
  };

  for (const key of HOME_DELIVERY_PERMISSION_KEYS) {
    if (!nextCanHandleHomeDelivery) {
      merged[key] = false;
    } else if (typeof flagPatch[key] === 'boolean') {
      merged[key] = flagPatch[key]!;
    } else if (enablingDeliveryFreshly) {
      merged[key] =
        key === 'canViewAssignedCustomers' || key === 'canMarkDelivery';
    }
  }

  for (const key of STORE_PICKUP_PERMISSION_KEYS) {
    if (!nextCanHandleStorePickup) {
      merged[key] = false;
    } else if (typeof flagPatch[key] === 'boolean') {
      merged[key] = flagPatch[key]!;
    } else if (enablingPickupFreshly) {
      merged[key] = true;
    }
  }

  for (const key of POS_PERMISSION_KEYS) {
    if (!nextCanHandlePosSales) {
      merged[key] = false;
    } else if (typeof flagPatch[key] === 'boolean') {
      merged[key] = flagPatch[key]!;
    } else if (enablingPosFreshly) {
      merged[key] =
        key === 'canViewPosCatalog' ||
        key === 'canCreatePosSale' ||
        key === 'canAccessPosReceipts';
    }
  }

  return merged;
}
