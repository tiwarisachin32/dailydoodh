import {
  DELIVERY_ITEM_STATUS,
  DELIVERY_RATE_STATUS,
  FULFILMENT_MODES,
  PICKUP_ITEM_STATUS,
  type DeliveryItemStatus,
  type FulfilmentMode,
  type PickupItemStatus,
  type ProductBaseUnit,
  type ProductDisplayUnit,
} from '../constants/domain.ts';
import { resolveFulfilmentMode, resolvePickupItemStatus } from './pickupMath.ts';
import { calculateLineAmountPaise } from './scheduleMath.ts';

export const DELIVERY_ITEM_BILLING_SELECT =
  '_id customerId deliveryStopId deliveryDate deliveryShift status pickupStatus fulfilmentMode rateStatus billingLockStatus lockedInvoiceId scheduledQuantityBase deliveredQuantityBase extraQuantityBase pricePaiseSnapshot pricingQuantityBaseSnapshot pricingModeSnapshot actualAmountPaise sourceType productId productNameSnapshot baseUnitSnapshot displayUnitSnapshot occurrenceKey';

export interface BillableDeliveryItemLike {
  _id?: { toString(): string } | string;
  deliveryDate?: string;
  deliveryStopId?: { toString(): string } | string | null;
  fulfilmentMode?: string | null;
  status: string;
  pickupStatus?: string | null;
  rateStatus?: string | null;
  scheduledQuantityBase?: number | null;
  deliveredQuantityBase?: number | null;
  extraQuantityBase?: number | null;
  pricePaiseSnapshot?: number | null;
  pricingQuantityBaseSnapshot?: number | null;
  actualAmountPaise?: number | null;
  baseUnitSnapshot?: ProductBaseUnit | string | null;
  displayUnitSnapshot?: ProductDisplayUnit | string | null;
}

export type BillingItemClassification =
  | {
      kind: 'ELIGIBLE';
      fulfilmentMode: FulfilmentMode;
      pickupStatus: PickupItemStatus | null;
      billableQuantityBase: number;
      includedExtraQuantityBase: number;
      billableAmountPaise: number;
    }
  | {
      kind: 'PENDING';
      fulfilmentMode: FulfilmentMode;
      pickupStatus: PickupItemStatus | null;
    }
  | {
      kind: 'EXCLUDED';
      fulfilmentMode: FulfilmentMode;
      pickupStatus: PickupItemStatus | null;
      reason: 'CANCELLED' | 'NOT_DELIVERED' | 'NOT_COLLECTED';
    }
  | {
      kind: 'RATE_UNAVAILABLE';
      fulfilmentMode: FulfilmentMode;
      pickupStatus: PickupItemStatus | null;
    }
  | {
      kind: 'CONFLICT';
      fulfilmentMode: FulfilmentMode;
      conflictCode: string;
      message: string;
    };

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

const VALID_PICKUP_STATUSES = new Set<string>(Object.values(PICKUP_ITEM_STATUS));

/**
 * Classifies a DeliveryItem (home delivery or store pickup) for monthly and
 * supplemental billing, billing summary counters, completeness checks, and
 * billing period close validation.
 *
 * Key invariants:
 * - Concrete fulfilment mode must be HOME_DELIVERY or STORE_PICKUP (never HYBRID).
 * - Legacy rows lacking `fulfilmentMode` deterministically resolve to HOME_DELIVERY.
 * - For STORE_PICKUP, `pickupStatus` (when present) must agree with `status`.
 * - Only DELIVERED home deliveries and COLLECTED / PARTIALLY_COLLECTED pickups
 *   are eligible to bill.
 * - `deliveredQuantityBase` already includes any inline `extraQuantityBase` recorded
 *   at pickup confirmation; extras are NEVER added a second time.
 * - Conflicting or malformed records are surfaced explicitly as `CONFLICT` so they
 *   are never silently omitted or misbilled.
 */
export function classifyDeliveryItemForBilling(
  item: BillableDeliveryItemLike
): BillingItemClassification {
  const rawMode = item.fulfilmentMode;
  if (
    rawMode !== undefined &&
    rawMode !== null &&
    rawMode !== FULFILMENT_MODES.HOME_DELIVERY &&
    rawMode !== FULFILMENT_MODES.STORE_PICKUP
  ) {
    return {
      kind: 'CONFLICT',
      fulfilmentMode: FULFILMENT_MODES.HOME_DELIVERY,
      conflictCode: 'INVALID_ITEM_FULFILMENT_MODE',
      message: `Delivery item ${String(item._id ?? '')} has invalid fulfilmentMode "${String(rawMode)}". Only HOME_DELIVERY or STORE_PICKUP may be billed.`,
    };
  }

  const mode = resolveFulfilmentMode(rawMode);

  if (mode === FULFILMENT_MODES.STORE_PICKUP) {
    const rawPickupStatus = item.pickupStatus;
    if (rawPickupStatus !== undefined && rawPickupStatus !== null) {
      if (!VALID_PICKUP_STATUSES.has(rawPickupStatus)) {
        return {
          kind: 'CONFLICT',
          fulfilmentMode: mode,
          conflictCode: 'INVALID_PICKUP_STATUS',
          message: `Store pickup item ${String(item._id ?? '')} has unrecognized pickupStatus "${String(rawPickupStatus)}".`,
        };
      }
      const expectedDeliveryStatus =
        rawPickupStatus === PICKUP_ITEM_STATUS.PENDING
          ? DELIVERY_ITEM_STATUS.PENDING
          : rawPickupStatus === PICKUP_ITEM_STATUS.COLLECTED ||
            rawPickupStatus === PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED
          ? DELIVERY_ITEM_STATUS.DELIVERED
          : rawPickupStatus === PICKUP_ITEM_STATUS.NOT_COLLECTED
          ? DELIVERY_ITEM_STATUS.NOT_DELIVERED
          : DELIVERY_ITEM_STATUS.CANCELLED;
      if (item.status !== expectedDeliveryStatus) {
        return {
          kind: 'CONFLICT',
          fulfilmentMode: mode,
          conflictCode: 'PICKUP_STATUS_CONFLICT',
          message: `Store pickup item ${String(item._id ?? '')} has conflicting statuses (pickupStatus=${rawPickupStatus}, status=${item.status}).`,
        };
      }
    }

    const pickupStatus = resolvePickupItemStatus({
      pickupStatus: (rawPickupStatus as PickupItemStatus | null | undefined) ?? null,
      status: item.status as DeliveryItemStatus,
      scheduledQuantityBase: Number(item.scheduledQuantityBase ?? 0),
      deliveredQuantityBase: Number(item.deliveredQuantityBase ?? 0),
    });

    if (pickupStatus === PICKUP_ITEM_STATUS.PENDING) {
      return { kind: 'PENDING', fulfilmentMode: mode, pickupStatus };
    }
    if (pickupStatus === PICKUP_ITEM_STATUS.CANCELLED) {
      return {
        kind: 'EXCLUDED',
        fulfilmentMode: mode,
        pickupStatus,
        reason: 'CANCELLED',
      };
    }
    if (pickupStatus === PICKUP_ITEM_STATUS.NOT_COLLECTED) {
      return {
        kind: 'EXCLUDED',
        fulfilmentMode: mode,
        pickupStatus,
        reason: 'NOT_COLLECTED',
      };
    }

    // COLLECTED or PARTIALLY_COLLECTED
    if (
      item.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE ||
      !isPositiveInteger(item.pricePaiseSnapshot) ||
      !isPositiveInteger(item.pricingQuantityBaseSnapshot)
    ) {
      return { kind: 'RATE_UNAVAILABLE', fulfilmentMode: mode, pickupStatus };
    }

    const collectedQty = item.deliveredQuantityBase;
    if (!isPositiveInteger(collectedQty)) {
      return {
        kind: 'CONFLICT',
        fulfilmentMode: mode,
        conflictCode: 'INVALID_COLLECTED_QUANTITY',
        message: `Collected store pickup item ${String(item._id ?? '')} must have a positive integer collected quantity.`,
      };
    }

    const includedExtraQty = item.extraQuantityBase ?? 0;
    if (!isNonNegativeInteger(includedExtraQty) || includedExtraQty > collectedQty) {
      return {
        kind: 'CONFLICT',
        fulfilmentMode: mode,
        conflictCode: 'EXTRA_EXCEEDS_COLLECTED_QUANTITY',
        message: `Store pickup item ${String(item._id ?? '')} has extraQuantityBase (${String(includedExtraQty)}) exceeding total collected quantity (${collectedQty}).`,
      };
    }

    const actualAmountPaise = item.actualAmountPaise;
    if (!isNonNegativeInteger(actualAmountPaise)) {
      return {
        kind: 'CONFLICT',
        fulfilmentMode: mode,
        conflictCode: 'INVALID_BILLABLE_AMOUNT',
        message: `Store pickup item ${String(item._id ?? '')} is missing a valid integer actualAmountPaise snapshot.`,
      };
    }

    // Double-count and rounding-drift safeguard: verify snapshot matches deliveredQuantityBase
    // (which already contains any inline extraQuantityBase recorded on confirm).
    const expectedAmountPaise = calculateLineAmountPaise(
      collectedQty,
      item.pricePaiseSnapshot,
      item.pricingQuantityBaseSnapshot
    );
    if (actualAmountPaise !== expectedAmountPaise) {
      return {
        kind: 'CONFLICT',
        fulfilmentMode: mode,
        conflictCode: 'PICKUP_AMOUNT_SNAPSHOT_MISMATCH',
        message: `Store pickup item ${String(item._id ?? '')} amount snapshot (${actualAmountPaise}p) does not match actual collected quantity × rate (${expectedAmountPaise}p).`,
      };
    }

    return {
      kind: 'ELIGIBLE',
      fulfilmentMode: mode,
      pickupStatus,
      billableQuantityBase: collectedQty,
      includedExtraQuantityBase: includedExtraQty,
      billableAmountPaise: actualAmountPaise,
    };
  }

  // HOME_DELIVERY (including legacy records without fulfilmentMode)
  if (item.status === DELIVERY_ITEM_STATUS.PENDING) {
    return { kind: 'PENDING', fulfilmentMode: mode, pickupStatus: null };
  }
  if (item.status === DELIVERY_ITEM_STATUS.CANCELLED) {
    return {
      kind: 'EXCLUDED',
      fulfilmentMode: mode,
      pickupStatus: null,
      reason: 'CANCELLED',
    };
  }
  if (item.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED) {
    return {
      kind: 'EXCLUDED',
      fulfilmentMode: mode,
      pickupStatus: null,
      reason: 'NOT_DELIVERED',
    };
  }
  if (item.status !== DELIVERY_ITEM_STATUS.DELIVERED) {
    return {
      kind: 'CONFLICT',
      fulfilmentMode: mode,
      conflictCode: 'INVALID_DELIVERY_STATUS',
      message: `Delivery item ${String(item._id ?? '')} has unrecognized status "${String(item.status)}".`,
    };
  }

  if (item.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE) {
    return { kind: 'RATE_UNAVAILABLE', fulfilmentMode: mode, pickupStatus: null };
  }

  const deliveredQty = Number(item.deliveredQuantityBase ?? 0);
  if (
    item.deliveredQuantityBase !== undefined &&
    item.deliveredQuantityBase !== null &&
    !isPositiveInteger(item.deliveredQuantityBase)
  ) {
    return {
      kind: 'CONFLICT',
      fulfilmentMode: mode,
      conflictCode: 'INVALID_DELIVERED_QUANTITY',
      message: `Delivered item ${String(item._id ?? '')} has invalid deliveredQuantityBase (${String(item.deliveredQuantityBase)}).`,
    };
  }

  const actualAmountPaise = Number(item.actualAmountPaise ?? 0);
  if (!isNonNegativeInteger(actualAmountPaise)) {
    return {
      kind: 'CONFLICT',
      fulfilmentMode: mode,
      conflictCode: 'INVALID_BILLABLE_AMOUNT',
      message: `Delivered item ${String(item._id ?? '')} has invalid actualAmountPaise.`,
    };
  }

  return {
    kind: 'ELIGIBLE',
    fulfilmentMode: mode,
    pickupStatus: null,
    billableQuantityBase: deliveredQty,
    includedExtraQuantityBase: Number(item.extraQuantityBase ?? 0),
    billableAmountPaise: actualAmountPaise,
  };
}

/**
 * Preserves legacy billing check where even PENDING items with RATE_UNAVAILABLE
 * are flagged as unresolved rates (excluding cancelled / not-delivered / not-collected).
 */
export function hasUnresolvedBillingRate(item: BillableDeliveryItemLike): boolean {
  if (
    item.status === DELIVERY_ITEM_STATUS.CANCELLED ||
    item.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED ||
    item.pickupStatus === PICKUP_ITEM_STATUS.CANCELLED ||
    item.pickupStatus === PICKUP_ITEM_STATUS.NOT_COLLECTED
  ) {
    return false;
  }
  if (item.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE) {
    return true;
  }
  const classified = classifyDeliveryItemForBilling(item);
  return classified.kind === 'RATE_UNAVAILABLE';
}

export interface FulfilmentQuantityBucket {
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  quantityBase: number;
}

export interface InvoiceFulfilmentSummary {
  hasHomeDelivery: boolean;
  hasStorePickup: boolean;
  isMixedFulfilment: boolean;
  homeDeliveryItemCount: number;
  homeDeliveryDaysCount: number;
  homeDeliveryVisitsCount: number;
  homeDeliverySubtotalPaise: number;
  homeDeliveryQuantityByUnit: FulfilmentQuantityBucket[];
  storePickupItemCount: number;
  storePickupDaysCount: number;
  storePickupVisitsCount: number;
  storePickupSubtotalPaise: number;
  storePickupQuantityByUnit: FulfilmentQuantityBucket[];
  storePickupIncludedExtraQuantityByUnit: FulfilmentQuantityBucket[];
  combinedItemCount: number;
  combinedSubtotalPaise: number;
}

function addUnitQty(
  map: Map<string, FulfilmentQuantityBucket>,
  baseUnit: ProductBaseUnit | string | null | undefined,
  displayUnit: ProductDisplayUnit | string | null | undefined,
  qty: number
): void {
  if (!baseUnit || qty <= 0) return;
  const normalizedBase = baseUnit as ProductBaseUnit;
  const normalizedDisplay = (displayUnit || baseUnit) as ProductDisplayUnit;
  const key = `${normalizedBase}:${normalizedDisplay}`;
  const existing = map.get(key);
  if (existing) {
    existing.quantityBase += qty;
  } else {
    map.set(key, {
      baseUnit: normalizedBase,
      displayUnit: normalizedDisplay,
      quantityBase: qty,
    });
  }
}

function sortUnitBuckets(
  map: Map<string, FulfilmentQuantityBucket>
): FulfilmentQuantityBucket[] {
  return Array.from(map.values()).sort((a, b) =>
    a.baseUnit.localeCompare(b.baseUnit)
  );
}

/**
 * Builds a deterministic HOME_DELIVERY vs STORE_PICKUP summary from eligible
 * DeliveryItem or persisted InvoiceDeliverySource records.
 * Never double-counts `extraQuantityBase` (it is tracked separately for display
 * transparency only; `deliveredQuantityBase` already includes it).
 */
export function buildInvoiceFulfilmentSummary(
  items: ReadonlyArray<{
    fulfilmentMode?: string | null;
    deliveryDate?: string | null;
    deliveryStopId?: { toString(): string } | string | null;
    deliveredQuantityBase?: number | null;
    extraQuantityBase?: number | null;
    actualAmountPaise?: number | null;
    baseUnitSnapshot?: ProductBaseUnit | string | null;
    displayUnitSnapshot?: ProductDisplayUnit | string | null;
  }>
): InvoiceFulfilmentSummary {
  const homeDays = new Set<string>();
  const homeStops = new Set<string>();
  const pickupDays = new Set<string>();
  const pickupStops = new Set<string>();
  const homeUnits = new Map<string, FulfilmentQuantityBucket>();
  const pickupUnits = new Map<string, FulfilmentQuantityBucket>();
  const pickupExtraUnits = new Map<string, FulfilmentQuantityBucket>();

  let homeDeliveryItemCount = 0;
  let homeDeliverySubtotalPaise = 0;
  let storePickupItemCount = 0;
  let storePickupSubtotalPaise = 0;

  for (const item of items) {
    const mode = resolveFulfilmentMode(item.fulfilmentMode);
    const qty = Number(item.deliveredQuantityBase ?? 0);
    const amt = Number(item.actualAmountPaise ?? 0);
    const extraQty = Number(item.extraQuantityBase ?? 0);

    if (mode === FULFILMENT_MODES.STORE_PICKUP) {
      storePickupItemCount += 1;
      storePickupSubtotalPaise += amt;
      if (item.deliveryDate) pickupDays.add(item.deliveryDate);
      if (item.deliveryStopId) pickupStops.add(String(item.deliveryStopId));
      addUnitQty(pickupUnits, item.baseUnitSnapshot, item.displayUnitSnapshot, qty);
      if (extraQty > 0) {
        addUnitQty(
          pickupExtraUnits,
          item.baseUnitSnapshot,
          item.displayUnitSnapshot,
          extraQty
        );
      }
    } else {
      homeDeliveryItemCount += 1;
      homeDeliverySubtotalPaise += amt;
      if (item.deliveryDate) homeDays.add(item.deliveryDate);
      if (item.deliveryStopId) homeStops.add(String(item.deliveryStopId));
      addUnitQty(homeUnits, item.baseUnitSnapshot, item.displayUnitSnapshot, qty);
    }
  }

  const hasHomeDelivery = homeDeliveryItemCount > 0;
  const hasStorePickup = storePickupItemCount > 0;

  return {
    hasHomeDelivery,
    hasStorePickup,
    isMixedFulfilment: hasHomeDelivery && hasStorePickup,
    homeDeliveryItemCount,
    homeDeliveryDaysCount: homeDays.size,
    homeDeliveryVisitsCount: homeStops.size,
    homeDeliverySubtotalPaise,
    homeDeliveryQuantityByUnit: sortUnitBuckets(homeUnits),
    storePickupItemCount,
    storePickupDaysCount: pickupDays.size,
    storePickupVisitsCount: pickupStops.size,
    storePickupSubtotalPaise,
    storePickupQuantityByUnit: sortUnitBuckets(pickupUnits),
    storePickupIncludedExtraQuantityByUnit: sortUnitBuckets(pickupExtraUnits),
    combinedItemCount: homeDeliveryItemCount + storePickupItemCount,
    combinedSubtotalPaise: homeDeliverySubtotalPaise + storePickupSubtotalPaise,
  };
}

/**
 * Derives a compact fulfilment breakdown directly from persisted InvoiceLine
 * rows (used during read-only PDF rendering so historical and legacy invoices
 * require zero extra database queries).
 */
export function buildLineLevelFulfilmentSummary(
  deliveryLines: ReadonlyArray<Record<string, unknown>>
): {
  hasHomeDelivery: boolean;
  hasStorePickup: boolean;
  isMixedFulfilment: boolean;
  homeDeliveryItemCount: number;
  homeDeliverySubtotalPaise: number;
  homeDeliveryQuantityByUnit: FulfilmentQuantityBucket[];
  storePickupItemCount: number;
  storePickupSubtotalPaise: number;
  storePickupQuantityByUnit: FulfilmentQuantityBucket[];
} {
  const homeUnits = new Map<string, FulfilmentQuantityBucket>();
  const pickupUnits = new Map<string, FulfilmentQuantityBucket>();
  let homeDeliveryItemCount = 0;
  let homeDeliverySubtotalPaise = 0;
  let storePickupItemCount = 0;
  let storePickupSubtotalPaise = 0;

  for (const line of deliveryLines) {
    const mode = resolveFulfilmentMode(line.fulfilmentMode);
    const count = Number(line.deliveredOccurrenceCount ?? 0);
    const amt = Number(line.lineAmountPaise ?? 0);
    const qty = Number(line.quantityBase ?? 0);
    const baseUnit = line.baseUnit as ProductBaseUnit | string | null | undefined;
    const displayUnit = line.displayUnit as ProductDisplayUnit | string | null | undefined;

    if (mode === FULFILMENT_MODES.STORE_PICKUP) {
      storePickupItemCount += count;
      storePickupSubtotalPaise += amt;
      addUnitQty(pickupUnits, baseUnit, displayUnit, qty);
    } else {
      homeDeliveryItemCount += count;
      homeDeliverySubtotalPaise += amt;
      addUnitQty(homeUnits, baseUnit, displayUnit, qty);
    }
  }

  const hasHomeDelivery = homeDeliveryItemCount > 0 || homeDeliverySubtotalPaise > 0;
  const hasStorePickup = storePickupItemCount > 0 || storePickupSubtotalPaise > 0;

  return {
    hasHomeDelivery,
    hasStorePickup,
    isMixedFulfilment: hasHomeDelivery && hasStorePickup,
    homeDeliveryItemCount,
    homeDeliverySubtotalPaise,
    homeDeliveryQuantityByUnit: sortUnitBuckets(homeUnits),
    storePickupItemCount,
    storePickupSubtotalPaise,
    storePickupQuantityByUnit: sortUnitBuckets(pickupUnits),
  };
}
