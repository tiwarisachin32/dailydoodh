import crypto from 'node:crypto';
import type { Types } from 'mongoose';
import {
  DELIVERY_ITEM_STATUS,
  DELIVERY_STOP_STATUS,
  type DeliveryItemStatus,
  type DeliveryStopStatus,
} from '../constants/domain.ts';

/**
 * Centrally derives DeliveryStop status strictly from its child DeliveryItem statuses.
 */
export function deriveDeliveryStopStatus(
  itemStatuses: readonly DeliveryItemStatus[]
): DeliveryStopStatus {
  if (itemStatuses.length === 0) {
    return DELIVERY_STOP_STATUS.PENDING;
  }

  let pendingCount = 0;
  let deliveredCount = 0;
  let notDeliveredCount = 0;
  let cancelledCount = 0;

  for (const st of itemStatuses) {
    if (st === DELIVERY_ITEM_STATUS.PENDING) pendingCount += 1;
    else if (st === DELIVERY_ITEM_STATUS.DELIVERED) deliveredCount += 1;
    else if (st === DELIVERY_ITEM_STATUS.NOT_DELIVERED) notDeliveredCount += 1;
    else if (st === DELIVERY_ITEM_STATUS.CANCELLED) cancelledCount += 1;
  }

  const total = itemStatuses.length;
  if (pendingCount === total) return DELIVERY_STOP_STATUS.PENDING;
  if (pendingCount > 0) return DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED;
  if (deliveredCount === total) return DELIVERY_STOP_STATUS.DELIVERED;
  if (notDeliveredCount === total) return DELIVERY_STOP_STATUS.NOT_DELIVERED;
  if (cancelledCount === total) return DELIVERY_STOP_STATUS.CANCELLED;
  return DELIVERY_STOP_STATUS.COMPLETED_WITH_EXCEPTIONS;
}

export function isTerminalStopStatus(status: DeliveryStopStatus): boolean {
  return (
    status !== DELIVERY_STOP_STATUS.PENDING &&
    status !== DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED
  );
}

export function computeStopCompletionMetadata(
  derivedStatus: DeliveryStopStatus,
  actorUserId: Types.ObjectId | string,
  fallbackNow = new Date()
): { completedAt: Date | null; completedBy: Types.ObjectId | string | null } {
  if (isTerminalStopStatus(derivedStatus)) {
    return {
      completedAt: fallbackNow,
      completedBy: actorUserId,
    };
  }
  return {
    completedAt: null,
    completedBy: null,
  };
}

export function formatCustomerDeliveryAddress(customer: {
  flatNumber?: string | null;
  buildingName?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  landmark?: string | null;
  locality?: string | null;
  city?: string | null;
}): string {
  const parts = [
    customer.flatNumber,
    customer.buildingName,
    customer.addressLine1,
    customer.addressLine2,
    customer.locality,
    customer.landmark ? `Near ${customer.landmark}` : null,
    customer.city,
  ]
    .map((p) => (typeof p === 'string' ? p.trim() : ''))
    .filter(Boolean);

  return parts.join(', ');
}

function canonicalizeValue(value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeValue(item));
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(obj).sort()) {
      if (obj[key] !== undefined) {
        sorted[key] = canonicalizeValue(obj[key]);
      }
    }
    return sorted;
  }
  return value;
}

export function computeOperationPayloadHash(payload: unknown): string {
  const serialized = JSON.stringify(canonicalizeValue(payload));
  return crypto.createHash('sha256').update(serialized).digest('hex');
}
