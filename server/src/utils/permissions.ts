import {
  EMPLOYEE_DEFAULT_PERMISSIONS,
  EMPLOYEE_RESPONSIBILITY_MODES,
  HOME_DELIVERY_PERMISSION_KEYS,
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
 * - Legacy records without store pickup keys default to `false`.
 * - When an operational track (`canHandleHomeDelivery` or `canHandleStorePickup`)
 *   is explicitly `false`, all granular capabilities on that track resolve to `false`
 *   as defense-in-depth.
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
  };
}

export function deriveEmployeeResponsibility(
  rawPermissions: unknown
): EmployeeResponsibilityMode {
  const permissions = normalizeEmployeePermissions(rawPermissions);
  if (permissions.canHandleHomeDelivery && permissions.canHandleStorePickup) {
    return EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_STORE_PICKUP;
  }
  if (permissions.canHandleStorePickup) {
    return EMPLOYEE_RESPONSIBILITY_MODES.STORE_PICKUP_ONLY;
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
    mode === EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_STORE_PICKUP;
  const enablePickup =
    mode === EMPLOYEE_RESPONSIBILITY_MODES.STORE_PICKUP_ONLY ||
    mode === EMPLOYEE_RESPONSIBILITY_MODES.HOME_DELIVERY_AND_STORE_PICKUP;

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

/**
 * Merges a validated owner-supplied permission patch over an employee's
 * current normalized permissions. Enforces at least one active operational
 * responsibility (home delivery or store pickup) and clears sub-flags on
 * disabled tracks so stale capabilities are never stored.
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

  if (!nextCanHandleHomeDelivery && !nextCanHandleStorePickup) {
    throw new AppError(
      400,
      'INVALID_OPERATIONAL_RESPONSIBILITY',
      'At least one operational responsibility (Home Delivery or Store Pickup) must remain enabled.'
    );
  }

  const enablingDeliveryFreshly =
    !starting.canHandleHomeDelivery && nextCanHandleHomeDelivery;
  const enablingPickupFreshly =
    !starting.canHandleStorePickup && nextCanHandleStorePickup;

  const merged: IEmployeePermissions = {
    ...starting,
    canHandleHomeDelivery: nextCanHandleHomeDelivery,
    canHandleStorePickup: nextCanHandleStorePickup,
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

  return merged;
}
