import { EMPLOYEE_DEFAULT_PERMISSIONS } from '../constants/domain.ts';
import type { IEmployeePermissions } from '../models/EmployeeProfile.ts';

/**
 * Safely normalizes stored employee permissions to the canonical 6-key shape
 * without mutating database documents or granting any unverified privilege.
 * Explicit canonical booleans always take precedence; ambiguous legacy keys
 * default to least privilege (false for mutating/financial permissions).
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

  return {
    canViewAssignedCustomers: readCanonicalOrSafeDefault(
      'canViewAssignedCustomers',
      EMPLOYEE_DEFAULT_PERMISSIONS.canViewAssignedCustomers,
      ['canViewCustomers']
    ),
    canMarkDelivery: readCanonicalOrSafeDefault(
      'canMarkDelivery',
      EMPLOYEE_DEFAULT_PERMISSIONS.canMarkDelivery,
      ['canMarkDeliveries']
    ),
    canUpdateDeliveredQuantity: readCanonicalOrSafeDefault(
      'canUpdateDeliveredQuantity',
      false
    ),
    canRecordCustomerCancellation: readCanonicalOrSafeDefault(
      'canRecordCustomerCancellation',
      false
    ),
    canCollectPayment: readCanonicalOrSafeDefault('canCollectPayment', false),
    canViewAssignedCustomerBalance: readCanonicalOrSafeDefault(
      'canViewAssignedCustomerBalance',
      false
    ),
    canAddExtraDeliveryItems: readCanonicalOrSafeDefault(
      'canAddExtraDeliveryItems',
      false
    ),
    canUndoOwnDelivery: readCanonicalOrSafeDefault(
      'canUndoOwnDelivery',
      false
    ),
    canBulkMarkDelivery: readCanonicalOrSafeDefault(
      'canBulkMarkDelivery',
      false
    ),
  };
}
