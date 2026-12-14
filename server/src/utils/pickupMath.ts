import {
  DELIVERY_ITEM_STATUS,
  DELIVERY_STOP_STATUS,
  FULFILMENT_MODES,
  PICKUP_ITEM_STATUS,
  PICKUP_STOP_STATUS,
  STORE_PICKUP_BILLING_INTEGRATION_READY,
  type DeliveryItemStatus,
  type DeliveryStopStatus,
  type FulfilmentMode,
  type PickupItemStatus,
  type PickupStopStatus,
} from '../constants/domain.ts';

/**
 * Resolves a subscription, revision, stop, or item's fulfilment mode safely.
 * All legacy records without `fulfilmentMode` deterministically resolve to HOME_DELIVERY.
 */
export function resolveFulfilmentMode(raw: unknown): FulfilmentMode {
  return raw === FULFILMENT_MODES.STORE_PICKUP
    ? FULFILMENT_MODES.STORE_PICKUP
    : FULFILMENT_MODES.HOME_DELIVERY;
}

/**
 * Returns whether activation of new, revised, or resumed STORE_PICKUP / HYBRID
 * subscriptions is allowed. Unified billing is implemented in Phase 8.13.4, but
 * production activation remains disabled while `ENABLE_STORE_PICKUP_SUBSCRIPTIONS=false`
 * or while the shop's own `storePickupSettings.enabled` is false.
 */
export function isStorePickupSubscriptionActivationAllowed(
  envFlagEnabled: boolean,
  shopPickupEnabled: boolean
): boolean {
  return (
    STORE_PICKUP_BILLING_INTEGRATION_READY &&
    envFlagEnabled &&
    shopPickupEnabled
  );
}

/**
 * Resolves the canonical Phase 8.13.2 PickupItemStatus for a store pickup DeliveryItem.
 */
export function resolvePickupItemStatus(item: {
  pickupStatus?: PickupItemStatus | null;
  status: DeliveryItemStatus;
  scheduledQuantityBase: number;
  deliveredQuantityBase: number;
}): PickupItemStatus {
  if (item.pickupStatus) {
    return item.pickupStatus;
  }
  switch (item.status) {
    case DELIVERY_ITEM_STATUS.DELIVERED:
      if (
        item.scheduledQuantityBase > 0 &&
        item.deliveredQuantityBase > 0 &&
        item.deliveredQuantityBase < item.scheduledQuantityBase
      ) {
        return PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED;
      }
      return PICKUP_ITEM_STATUS.COLLECTED;
    case DELIVERY_ITEM_STATUS.NOT_DELIVERED:
      return PICKUP_ITEM_STATUS.NOT_COLLECTED;
    case DELIVERY_ITEM_STATUS.CANCELLED:
      return PICKUP_ITEM_STATUS.CANCELLED;
    default:
      return PICKUP_ITEM_STATUS.PENDING;
  }
}

/**
 * Maps a confirmed actual collected quantity (excluding standalone extra lines)
 * and scheduled base quantity to both canonical PickupItemStatus and underlying
 * DeliveryItemStatus (preserving backward-compatible status enum invariants).
 */
export function mapPickupConfirmationStatuses(
  scheduledQuantityBase: number,
  actualQuantityBase: number
): {
  pickupStatus: PickupItemStatus;
  deliveryItemStatus: DeliveryItemStatus;
} {
  if (
    scheduledQuantityBase > 0 &&
    actualQuantityBase > 0 &&
    actualQuantityBase < scheduledQuantityBase
  ) {
    return {
      pickupStatus: PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED,
      deliveryItemStatus: DELIVERY_ITEM_STATUS.DELIVERED,
    };
  }
  return {
    pickupStatus: PICKUP_ITEM_STATUS.COLLECTED,
    deliveryItemStatus: DELIVERY_ITEM_STATUS.DELIVERED,
  };
}

/**
 * Derives the parent pickup stop status from its child item pickup statuses.
 */
export function derivePickupStopStatus(statuses: PickupItemStatus[]): {
  pickupStatus: PickupStopStatus;
  deliveryStopStatus: DeliveryStopStatus;
} {
  if (statuses.length === 0) {
    return {
      pickupStatus: PICKUP_STOP_STATUS.PENDING,
      deliveryStopStatus: DELIVERY_STOP_STATUS.PENDING,
    };
  }

  const allPending = statuses.every((s) => s === PICKUP_ITEM_STATUS.PENDING);
  if (allPending) {
    return {
      pickupStatus: PICKUP_STOP_STATUS.PENDING,
      deliveryStopStatus: DELIVERY_STOP_STATUS.PENDING,
    };
  }

  const allCollected = statuses.every(
    (s) => s === PICKUP_ITEM_STATUS.COLLECTED
  );
  if (allCollected) {
    return {
      pickupStatus: PICKUP_STOP_STATUS.COLLECTED,
      deliveryStopStatus: DELIVERY_STOP_STATUS.DELIVERED,
    };
  }

  const allNotCollected = statuses.every(
    (s) => s === PICKUP_ITEM_STATUS.NOT_COLLECTED
  );
  if (allNotCollected) {
    return {
      pickupStatus: PICKUP_STOP_STATUS.NOT_COLLECTED,
      deliveryStopStatus: DELIVERY_STOP_STATUS.NOT_DELIVERED,
    };
  }

  const allCancelled = statuses.every(
    (s) => s === PICKUP_ITEM_STATUS.CANCELLED
  );
  if (allCancelled) {
    return {
      pickupStatus: PICKUP_STOP_STATUS.CANCELLED,
      deliveryStopStatus: DELIVERY_STOP_STATUS.CANCELLED,
    };
  }

  const anyCollectedOrPartial = statuses.some(
    (s) =>
      s === PICKUP_ITEM_STATUS.COLLECTED ||
      s === PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED
  );
  if (anyCollectedOrPartial) {
    return {
      pickupStatus: PICKUP_STOP_STATUS.PARTIALLY_COLLECTED,
      deliveryStopStatus: statuses.some((s) => s === PICKUP_ITEM_STATUS.PENDING)
        ? DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED
        : DELIVERY_STOP_STATUS.COMPLETED_WITH_EXCEPTIONS,
    };
  }

  const anyPending = statuses.some((s) => s === PICKUP_ITEM_STATUS.PENDING);
  if (anyPending) {
    return {
      pickupStatus: PICKUP_STOP_STATUS.PENDING,
      deliveryStopStatus: DELIVERY_STOP_STATUS.PARTIALLY_COMPLETED,
    };
  }

  return {
    pickupStatus: PICKUP_STOP_STATUS.NOT_COLLECTED,
    deliveryStopStatus: DELIVERY_STOP_STATUS.COMPLETED_WITH_EXCEPTIONS,
  };
}
