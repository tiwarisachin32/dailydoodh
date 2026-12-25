import mongoose, { type ClientSession, type Types } from 'mongoose';
import {
  CUSTOMER_STATUS,
  CUSTOMER_SUBSCRIPTION_STATUS,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_EVENT_TYPES,
  DELIVERY_ITEM_SOURCE_TYPES,
  DELIVERY_ITEM_STATUS,
  DELIVERY_RATE_STATUS,
  DELIVERY_UNDO_WINDOW_MINUTES,
  FULFILMENT_MODES,
  OPERATIONAL_EXCEPTION_STATUS,
  PICKUP_AUDIT_ACTIONS,
  PICKUP_ITEM_STATUS,
  PICKUP_STOP_STATUS,
  PLATFORM_MODULES,
  PRODUCT_PRICE_STATUS,
  PRODUCT_STATUS,
  SUBSCRIPTION_DELIVERY_SHIFTS,
  SUBSCRIPTION_PRICING_MODES,
  USER_ROLES,
  type DeliveryExceptionReason,
  type DeliveryRateStatus,
  type PickupItemStatus,
  type PickupStopStatus,
  type SubscriptionDeliveryShift,
  type UserRole,
} from '../constants/domain.ts';
import { CustomerModel } from '../models/Customer.ts';
import { CustomerDeliveryExceptionModel } from '../models/CustomerDeliveryException.ts';
import { CustomerStatusHistoryModel } from '../models/CustomerStatusHistory.ts';
import { CustomerSubscriptionModel } from '../models/CustomerSubscription.ts';
import { CustomerSubscriptionRevisionModel } from '../models/CustomerSubscriptionRevision.ts';
import { DeliveryEventModel } from '../models/DeliveryEvent.ts';
import { DeliveryItemModel, type IDeliveryItem } from '../models/DeliveryItem.ts';
import { DeliveryStopModel } from '../models/DeliveryStop.ts';
import type { IEmployeePermissions } from '../models/EmployeeProfile.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import { ShopModel } from '../models/Shop.ts';
import { ShopHolidayModel } from '../models/ShopHoliday.ts';
import { UserModel } from '../models/User.ts';
import {
  getIstBusinessDateString,
  isValidBusinessDateString,
} from '../utils/dateTime.ts';
import { formatCustomerDeliveryAddress } from '../utils/deliveryMath.ts';
import { AppError } from '../utils/errors.ts';
import { resolveConcreteFulfilmentForOccurrence } from '../utils/fulfilmentResolver.ts';
import {
  derivePickupStopStatus,
  mapPickupConfirmationStatuses,
  resolveFulfilmentMode,
  resolvePickupItemStatus,
} from '../utils/pickupMath.ts';
import { escapeRegex, normalizeMobile } from '../utils/sanitize.ts';
import {
  calculateLineAmountPaise,
  doesRecurrenceMatchDate,
  findRevisionCoveringDate,
  resolveCustomerEligibilityOnDate,
  resolveEffectiveProductPrice,
} from '../utils/scheduleMath.ts';
import { recordAuditLog } from './auditService.ts';
import {
  checkIdempotentReplay,
  saveIdempotentResponse,
} from './deliveryIdempotencyService.ts';
import { assertBillingPeriodOpenForMonth } from './financialCoreService.ts';
import {
  resolveQuantityOverrideForOccurrence,
  resolveSuppressionsForOccurrence,
} from './operationalExceptionResolutionService.ts';
import { assertShopModuleEntitlement } from './moduleEntitlementService.ts';
import { runCapacityTransaction } from './shopCounterService.ts';
import {
  BUSINESS_NOTIFICATION_EVENTS,
  emitCommittedBusinessEvent,
  type EnqueueBusinessNotificationInput,
} from './notificationEventService.ts';

function buildPickupStopTerminalNotificationEvent(params: {
  shopId: Types.ObjectId | string;
  stopId: Types.ObjectId | string;
  customerId: Types.ObjectId | string;
  deliveryDate: string;
  deliveryShift: string;
  stopPickupStatus: string;
}): EnqueueBusinessNotificationInput | null {
  const stopId = String(params.stopId);
  if (
    params.stopPickupStatus === PICKUP_STOP_STATUS.COLLECTED ||
    params.stopPickupStatus === PICKUP_STOP_STATUS.PARTIALLY_COLLECTED
  ) {
    return {
      eventId: `pk_stop:${stopId}:done`,
      eventType: BUSINESS_NOTIFICATION_EVENTS.PICKUP_STOP_COLLECTED,
      shopId: String(params.shopId),
      payload: {
        stopId,
        customerId: String(params.customerId),
        businessDate: params.deliveryDate,
        shift: params.deliveryShift,
      },
    };
  }
  if (params.stopPickupStatus === PICKUP_STOP_STATUS.NOT_COLLECTED) {
    return {
      eventId: `pk_stop:${stopId}:miss`,
      eventType: BUSINESS_NOTIFICATION_EVENTS.PICKUP_STOP_NOT_COLLECTED,
      shopId: String(params.shopId),
      payload: {
        stopId,
        customerId: String(params.customerId),
        businessDate: params.deliveryDate,
        shift: params.deliveryShift,
      },
    };
  }
  if (params.stopPickupStatus === PICKUP_STOP_STATUS.CANCELLED) {
    return {
      eventId: `pk_stop:${stopId}:cxl`,
      eventType: BUSINESS_NOTIFICATION_EVENTS.PICKUP_STOP_CANCELLED,
      shopId: String(params.shopId),
      payload: {
        stopId,
        customerId: String(params.customerId),
        businessDate: params.deliveryDate,
        shift: params.deliveryShift,
      },
    };
  }
  return null;
}

const MAX_PICKUP_QUANTITY_BASE = 1_000_000;

export interface PickupMutationResult {
  item: Record<string, unknown>;
  stopPickupStatus: PickupStopStatus;
  replayed?: boolean;
}

const FINANCIAL_RECORD_KEYS = new Set([
  'pricePaiseSnapshot',
  'pricingQuantityBaseSnapshot',
  'pricingModeSnapshot',
  'estimatedAmountPaise',
  'actualAmountPaise',
  'productPriceId',
  'rateStatus',
  'unitPricePaise',
  'amountPaise',
  'fixedPricePaise',
]);

function buildRecurringOccurrenceKey(
  subscriptionId: Types.ObjectId | string,
  deliveryDate: string,
  shift: SubscriptionDeliveryShift
): string {
  return `REC:${String(subscriptionId)}:${deliveryDate}:${shift}`;
}

function assertValidObjectId(id: string, code: string, message: string): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, code, message);
  }
}

function stripFinancialKeys(
  obj: Record<string, unknown> | null | undefined
): Record<string, unknown> | null {
  if (!obj) return null;
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (FINANCIAL_RECORD_KEYS.has(key)) continue;
    cleaned[key] = value;
  }
  return cleaned;
}

function isUndoEligible(params: {
  item: {
    status: string;
    pickupStatus?: PickupItemStatus | null;
    billingLockStatus?: string;
    lockedInvoiceId?: Types.ObjectId | string | null;
    collectedBy?: Types.ObjectId | string | null;
    collectedAt?: Date | string | null;
    deliveredBy?: Types.ObjectId | string | null;
    deliveredAt?: Date | string | null;
  };
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  employeePermissions?: IEmployeePermissions;
  nowMs: number;
}): { canUndo: boolean; undoExpiresAt: string | null } {
  if (
    params.item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED ||
    Boolean(params.item.lockedInvoiceId)
  ) {
    return { canUndo: false, undoExpiresAt: null };
  }

  const currentStatus =
    params.item.pickupStatus ??
    (params.item.status === DELIVERY_ITEM_STATUS.DELIVERED
      ? PICKUP_ITEM_STATUS.COLLECTED
      : params.item.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED
        ? PICKUP_ITEM_STATUS.NOT_COLLECTED
        : params.item.status === DELIVERY_ITEM_STATUS.CANCELLED
          ? PICKUP_ITEM_STATUS.CANCELLED
          : PICKUP_ITEM_STATUS.PENDING);

  if (currentStatus === PICKUP_ITEM_STATUS.PENDING) {
    return { canUndo: false, undoExpiresAt: null };
  }

  if (params.actorRole === USER_ROLES.SHOP_OWNER) {
    return { canUndo: true, undoExpiresAt: null };
  }

  if (currentStatus === PICKUP_ITEM_STATUS.CANCELLED) {
    return { canUndo: false, undoExpiresAt: null };
  }

  if (!params.employeePermissions?.canHandleStorePickup) {
    return { canUndo: false, undoExpiresAt: null };
  }

  const actorId = String(params.item.collectedBy ?? params.item.deliveredBy ?? '');
  if (!actorId || actorId !== String(params.actorUserId)) {
    return { canUndo: false, undoExpiresAt: null };
  }

  const rawTimestamp = params.item.collectedAt ?? params.item.deliveredAt;
  if (!rawTimestamp) {
    return { canUndo: false, undoExpiresAt: null };
  }

  const tsMs = new Date(rawTimestamp).getTime();
  if (!Number.isFinite(tsMs)) {
    return { canUndo: false, undoExpiresAt: null };
  }

  const expiresMs = tsMs + DELIVERY_UNDO_WINDOW_MINUTES * 60 * 1000;
  return {
    canUndo: params.nowMs <= expiresMs,
    undoExpiresAt: new Date(expiresMs).toISOString(),
  };
}

function serializePickupItem(params: {
  item: Record<string, unknown>;
  includePricing: boolean;
  actorNameMap: Map<string, string>;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  employeePermissions?: IEmployeePermissions;
  nowMs: number;
}): Record<string, unknown> {
  const { item } = params;
  const pickupStatus = resolvePickupItemStatus({
    pickupStatus: (item.pickupStatus as PickupItemStatus | null | undefined) ?? null,
    status: item.status as IDeliveryItem['status'],
    scheduledQuantityBase: Number(item.scheduledQuantityBase ?? 0),
    deliveredQuantityBase: Number(item.deliveredQuantityBase ?? 0),
  });

  const collectedById = item.collectedBy
    ? String(item.collectedBy)
    : item.deliveredBy
      ? String(item.deliveredBy)
      : null;
  const collectedAtRaw = item.collectedAt ?? item.deliveredAt ?? null;
  const undoInfo = isUndoEligible({
    item: {
      status: String(item.status),
      pickupStatus,
      billingLockStatus: item.billingLockStatus
        ? String(item.billingLockStatus)
        : undefined,
      lockedInvoiceId:
        (item.lockedInvoiceId as Types.ObjectId | string | null | undefined) ?? null,
      collectedBy: collectedById,
      collectedAt: collectedAtRaw as Date | string | null,
    },
    actorUserId: params.actorUserId,
    actorRole: params.actorRole,
    employeePermissions: params.employeePermissions,
    nowMs: params.nowMs,
  });

  const base: Record<string, unknown> = {
    _id: String(item._id),
    deliveryStopId: String(item.deliveryStopId),
    customerId: String(item.customerId),
    deliveryDate: String(item.deliveryDate),
    deliveryShift: String(item.deliveryShift),
    fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
    sourceType: String(item.sourceType),
    subscriptionId: item.subscriptionId ? String(item.subscriptionId) : null,
    productId: String(item.productId),
    productNameSnapshot: String(item.productNameSnapshot),
    baseUnitSnapshot: String(item.baseUnitSnapshot),
    displayUnitSnapshot: String(item.displayUnitSnapshot),
    occurrenceKey: String(item.occurrenceKey),
    scheduledQuantityBase: Number(item.scheduledQuantityBase ?? 0),
    deliveredQuantityBase: Number(item.deliveredQuantityBase ?? 0),
    extraQuantityBase: Number(item.extraQuantityBase ?? 0),
    status: String(item.status),
    pickupStatus,
    previousPickupStatus: item.previousPickupStatus ?? null,
    exceptionCode: item.exceptionCode ?? null,
    completionReason: item.completionReason ?? null,
    notes: item.notes ?? null,
    collectedAt: collectedAtRaw,
    collectedBy: collectedById,
    collectedByName: collectedById
      ? params.actorNameMap.get(collectedById) ?? null
      : null,
    billingLockStatus:
      item.billingLockStatus ?? DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
    version: Number(item.version ?? 1),
    canUndo: undoInfo.canUndo,
    undoExpiresAt: undoInfo.undoExpiresAt,
  };

  if (params.includePricing) {
    base.pricingModeSnapshot = item.pricingModeSnapshot ?? null;
    base.productPriceId = item.productPriceId ? String(item.productPriceId) : null;
    base.pricePaiseSnapshot = item.pricePaiseSnapshot ?? null;
    base.pricingQuantityBaseSnapshot = Number(
      item.pricingQuantityBaseSnapshot ?? 0
    );
    base.rateStatus = item.rateStatus ?? DELIVERY_RATE_STATUS.RATE_UNAVAILABLE;
    base.estimatedAmountPaise = item.estimatedAmountPaise ?? null;
    base.actualAmountPaise = item.actualAmountPaise ?? null;
  }

  return base;
}

async function recalculatePickupStopStatus(
  shopId: Types.ObjectId | string,
  stopId: Types.ObjectId | string,
  actorUserId: Types.ObjectId | string,
  session?: ClientSession
) {
  const stopItems = await DeliveryItemModel.find({
    shopId,
    deliveryStopId: stopId,
    fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
  })
    .session(session ?? null)
    .lean();

  const statuses = stopItems.map((it) =>
    resolvePickupItemStatus({
      pickupStatus: it.pickupStatus ?? null,
      status: it.status,
      scheduledQuantityBase: it.scheduledQuantityBase,
      deliveredQuantityBase: it.deliveredQuantityBase,
    })
  );

  const derived = derivePickupStopStatus(statuses);
  const isTerminal =
    derived.pickupStatus === PICKUP_STOP_STATUS.COLLECTED ||
    derived.pickupStatus === PICKUP_STOP_STATUS.NOT_COLLECTED ||
    derived.pickupStatus === PICKUP_STOP_STATUS.CANCELLED;

  const existingStop = await DeliveryStopModel.findOne({
    _id: stopId,
    shopId,
    $or: [
      { fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP },
      { hasMixedFulfilment: true },
    ],
  })
    .select('_id hasMixedFulfilment fulfilmentMode')
    .session(session ?? null)
    .lean();

  if (!existingStop) {
    return { derived, updatedStop: null };
  }

  const updateFields: Record<string, unknown> = {
    pickupStatus: derived.pickupStatus,
    updatedBy: actorUserId,
  };
  if (!existingStop.hasMixedFulfilment) {
    updateFields.status = derived.deliveryStopStatus;
    updateFields.completedAt = isTerminal ? new Date() : null;
    updateFields.completedBy = isTerminal ? actorUserId : null;
  }

  const updatedStop = await DeliveryStopModel.findOneAndUpdate(
    { _id: stopId, shopId },
    {
      $set: updateFields,
      $inc: { version: 1 },
    },
    { new: true, session: session ?? undefined }
  );

  return { derived, updatedStop };
}

function assertPickupItemUnlocked(item: {
  billingLockStatus?: string;
  lockedInvoiceId?: Types.ObjectId | string | null;
}): void {
  if (
    item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED ||
    Boolean(item.lockedInvoiceId)
  ) {
    throw new AppError(
      409,
      'PICKUP_ITEM_LOCKED',
      'This store pickup record is locked for billing and cannot be modified.'
    );
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  );
}

// ---------------------------------------------------------------------------
// 1. Daily Pickup Queue Generation
// ---------------------------------------------------------------------------

export interface GenerateDailyPickupsResult {
  date: string;
  shift: 'ALL' | SubscriptionDeliveryShift;
  createdStops: number;
  createdItems: number;
  skippedExisting: number;
  skippedSuppressed: number;
  skippedShiftDisabled: number;
  skippedHomeDeliveryConflict: number;
  skippedHybridConflict: number;
  attachedToMixedStops: number;
  totalEligible: number;
  replayed?: boolean;
}

export async function generateDailyPickups(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  date?: string;
  shift?: 'ALL' | SubscriptionDeliveryShift;
  idempotencyKey?: string | null;
}): Promise<GenerateDailyPickupsResult> {
  const todayIst = getIstBusinessDateString();
  const targetDate = params.date?.trim() || todayIst;
  const shift: 'ALL' | SubscriptionDeliveryShift = params.shift ?? 'ALL';

  if (!isValidBusinessDateString(targetDate)) {
    throw new AppError(
      400,
      'INVALID_PICKUP_DATE',
      'Pickup date must be a valid YYYY-MM-DD business date.'
    );
  }

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<GenerateDailyPickupsResult>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'GENERATE_PICKUPS',
      idempotencyKey: params.idempotencyKey,
      payload: { date: targetDate, shift },
      session,
    });
    if (replay.replayed) {
      return { ...replay.response, replayed: true };
    }

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.PICKUP,
      session,
    });

    await assertBillingPeriodOpenForMonth(
      params.shopId,
      targetDate.slice(0, 7),
      session
    );

    const shop = await ShopModel.findById(params.shopId)
      .select('storePickupSettings')
      .session(session ?? null)
      .lean();
    const pickupSettings = shop?.storePickupSettings;

    // Load sequentially so replica-set transactions never issue parallel ops
    const customers = await CustomerModel.find({ shopId: params.shopId })
      .session(session ?? null)
      .lean();

    if (customers.length === 0) {
      const emptyResult: GenerateDailyPickupsResult = {
        date: targetDate,
        shift,
        createdStops: 0,
        createdItems: 0,
        skippedExisting: 0,
        skippedSuppressed: 0,
        skippedShiftDisabled: 0,
        skippedHomeDeliveryConflict: 0,
        skippedHybridConflict: 0,
        attachedToMixedStops: 0,
        totalEligible: 0,
      };
      await saveIdempotentResponse({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        operationType: 'GENERATE_PICKUPS',
        idempotencyKey: params.idempotencyKey,
        payload: { date: targetDate, shift },
        payloadHash: replay.payloadHash,
        responseBody: emptyResult as unknown as Record<string, unknown>,
        session,
      });
      return emptyResult;
    }

    const customerIds = customers.map((c) => c._id);
    const subFilter: Record<string, unknown> = {
      shopId: params.shopId,
      customerId: { $in: customerIds },
      status: {
        $in: [
          CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE,
          CUSTOMER_SUBSCRIPTION_STATUS.PAUSED,
        ],
      },
    };
    if (shift !== 'ALL') {
      subFilter.deliveryShift = shift;
    }

    const subscriptions = await CustomerSubscriptionModel.find(subFilter)
      .sort({ subscriptionCode: 1 })
      .session(session ?? null)
      .lean();

    const revisions =
      subscriptions.length > 0
        ? await CustomerSubscriptionRevisionModel.find({
            shopId: params.shopId,
            subscriptionId: { $in: subscriptions.map((s) => s._id) },
          })
            .sort({ revisionNumber: 1 })
            .session(session ?? null)
            .lean()
        : [];

    const statusHistories =
      targetDate !== todayIst
        ? await CustomerStatusHistoryModel.find({
            shopId: params.shopId,
            customerId: { $in: customerIds },
          })
            .sort({ effectiveDate: 1, changedAt: 1, createdAt: 1 })
            .session(session ?? null)
            .lean()
        : [];

    const holidays = await ShopHolidayModel.find({
      shopId: params.shopId,
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: targetDate },
      endDateInclusive: { $gte: targetDate },
    })
      .session(session ?? null)
      .lean();

    const customerExceptions = await CustomerDeliveryExceptionModel.find({
      shopId: params.shopId,
      customerId: { $in: customerIds },
      status: OPERATIONAL_EXCEPTION_STATUS.SCHEDULED,
      startDate: { $lte: targetDate },
      endDateInclusive: { $gte: targetDate },
    })
      .session(session ?? null)
      .lean();

    const productIds = Array.from(
      new Set(subscriptions.map((s) => String(s.productId)))
    ).map((id) => new mongoose.Types.ObjectId(id));

    const products =
      productIds.length > 0
        ? await ProductModel.find({
            shopId: params.shopId,
            _id: { $in: productIds },
          })
            .session(session ?? null)
            .lean()
        : [];

    const productPrices =
      productIds.length > 0
        ? await ProductPriceModel.find({
            shopId: params.shopId,
            productId: { $in: productIds },
            status: PRODUCT_PRICE_STATUS.ACTIVE,
          })
            .sort({ effectiveFromDate: 1 })
            .session(session ?? null)
            .lean()
        : [];

    const customerMap = new Map(customers.map((c) => [String(c._id), c]));
    const productMap = new Map(products.map((p) => [String(p._id), p]));
    const revisionsBySub = new Map<string, typeof revisions>();
    for (const rev of revisions) {
      const key = String(rev.subscriptionId);
      const list = revisionsBySub.get(key) ?? [];
      list.push(rev);
      revisionsBySub.set(key, list);
    }
    const historyByCustomer = new Map<string, typeof statusHistories>();
    for (const h of statusHistories) {
      const key = String(h.customerId);
      const list = historyByCustomer.get(key) ?? [];
      list.push(h);
      historyByCustomer.set(key, list);
    }
    const pricesByProduct = new Map<string, typeof productPrices>();
    for (const pp of productPrices) {
      const key = String(pp.productId);
      const list = pricesByProduct.get(key) ?? [];
      list.push(pp);
      pricesByProduct.set(key, list);
    }

    interface EligiblePickup {
      customer: (typeof customers)[number];
      product: (typeof products)[number];
      subscriptionId: Types.ObjectId;
      subscriptionRevisionId: Types.ObjectId;
      quantityOverrideExceptionId: Types.ObjectId | null;
      regularScheduledQuantityBase: number | null;
      deliveryShift: SubscriptionDeliveryShift;
      occurrenceKey: string;
      scheduledQuantityBase: number;
      pricingModeSnapshot: (typeof revisions)[number]['pricingMode'];
      productPriceId: Types.ObjectId | null;
      pricePaiseSnapshot: number | null;
      pricingQuantityBaseSnapshot: number;
      rateStatus: DeliveryRateStatus;
      estimatedAmountPaise: number | null;
    }

    const eligible: EligiblePickup[] = [];
    let skippedSuppressed = 0;
    let skippedShiftDisabled = 0;

    for (const sub of subscriptions) {
      const customer = customerMap.get(String(sub.customerId));
      const product = productMap.get(String(sub.productId));
      if (!customer || !product) continue;
      if (product.status !== PRODUCT_STATUS.ACTIVE) continue;

      if (targetDate === todayIst) {
        if (customer.status !== CUSTOMER_STATUS.ACTIVE) continue;
      } else {
        const custHistory = historyByCustomer.get(String(customer._id)) ?? [];
        const elig = resolveCustomerEligibilityOnDate(custHistory, targetDate);
        if (elig.status !== CUSTOMER_STATUS.ACTIVE) continue;
      }

      const subRevs = revisionsBySub.get(String(sub._id)) ?? [];
      const rev = findRevisionCoveringDate(subRevs, targetDate);
      if (!rev) continue;
      if (shift !== 'ALL' && rev.deliveryShift !== shift) continue;
      const concreteFulfilment = resolveConcreteFulfilmentForOccurrence({
        dateStr: targetDate,
        shift: rev.deliveryShift,
        customerId: String(customer._id),
        subscriptionId: String(sub._id),
        productId: String(product._id),
        subscription: sub,
        revision: rev,
        customerExceptions,
      });
      if (concreteFulfilment.mode !== FULFILMENT_MODES.STORE_PICKUP) {
        continue;
      }
      if (rev.lifecycleStatus !== CUSTOMER_SUBSCRIPTION_STATUS.ACTIVE) continue;
      if (!doesRecurrenceMatchDate(rev, targetDate)) continue;

      if (pickupSettings) {
        if (
          rev.deliveryShift === SUBSCRIPTION_DELIVERY_SHIFTS.MORNING &&
          pickupSettings.morningPickupEnabled === false
        ) {
          skippedShiftDisabled += 1;
          continue;
        }
        if (
          rev.deliveryShift === SUBSCRIPTION_DELIVERY_SHIFTS.EVENING &&
          pickupSettings.eveningPickupEnabled === false
        ) {
          skippedShiftDisabled += 1;
          continue;
        }
      }

      const suppression = resolveSuppressionsForOccurrence({
        dateStr: targetDate,
        shift: rev.deliveryShift,
        customerId: customer._id,
        subscriptionId: sub._id,
        productId: product._id,
        holidays,
        customerExceptions,
      });
      if (suppression.suppressed) {
        skippedSuppressed += 1;
        continue;
      }

      const qtyOverride = resolveQuantityOverrideForOccurrence({
        dateStr: targetDate,
        shift: rev.deliveryShift,
        customerId: customer._id,
        subscriptionId: sub._id,
        customerExceptions,
      });
      const effectiveQty = qtyOverride
        ? qtyOverride.overrideQuantityBase
        : rev.quantityBase;

      let productPriceId: Types.ObjectId | null = null;
      let pricePaiseSnapshot: number | null = null;
      let pricingQuantityBaseSnapshot = product.pricingQuantityBase;
      let rateStatus: DeliveryRateStatus = DELIVERY_RATE_STATUS.RATE_UNAVAILABLE;
      let estimatedAmountPaise: number | null = null;

      if (rev.pricingMode === SUBSCRIPTION_PRICING_MODES.CUSTOMER_FIXED_RATE) {
        if (rev.fixedPricePaise && rev.fixedPricingQuantityBase) {
          pricePaiseSnapshot = rev.fixedPricePaise;
          pricingQuantityBaseSnapshot = rev.fixedPricingQuantityBase;
          rateStatus = DELIVERY_RATE_STATUS.RESOLVED;
          estimatedAmountPaise = calculateLineAmountPaise(
            effectiveQty,
            rev.fixedPricePaise,
            rev.fixedPricingQuantityBase
          );
        }
      } else {
        const prodPrices = pricesByProduct.get(String(product._id)) ?? [];
        const effectivePrice = resolveEffectiveProductPrice(
          prodPrices,
          targetDate
        );
        if (effectivePrice) {
          productPriceId = effectivePrice._id;
          pricePaiseSnapshot = effectivePrice.pricePaise;
          pricingQuantityBaseSnapshot = effectivePrice.pricingQuantityBase;
          rateStatus = DELIVERY_RATE_STATUS.RESOLVED;
          estimatedAmountPaise = calculateLineAmountPaise(
            effectiveQty,
            effectivePrice.pricePaise,
            effectivePrice.pricingQuantityBase
          );
        }
      }

      eligible.push({
        customer,
        product,
        subscriptionId: sub._id,
        subscriptionRevisionId: rev._id,
        quantityOverrideExceptionId: qtyOverride
          ? new mongoose.Types.ObjectId(qtyOverride.exceptionId)
          : null,
        regularScheduledQuantityBase: qtyOverride ? rev.quantityBase : null,
        deliveryShift: rev.deliveryShift,
        occurrenceKey: buildRecurringOccurrenceKey(
          sub._id,
          targetDate,
          rev.deliveryShift
        ),
        scheduledQuantityBase: effectiveQty,
        pricingModeSnapshot: rev.pricingMode,
        productPriceId,
        pricePaiseSnapshot,
        pricingQuantityBaseSnapshot,
        rateStatus,
        estimatedAmountPaise,
      });
    }

    let createdStops = 0;
    let createdItems = 0;
    let skippedExisting = 0;
    let skippedHomeDeliveryConflict = 0;
    const skippedHybridConflict = 0;
    let attachedToMixedStops = 0;

    if (eligible.length > 0) {
      const occKeys = eligible.map((e) => e.occurrenceKey);
      const existingItems = await DeliveryItemModel.find({
        shopId: params.shopId,
        occurrenceKey: { $in: occKeys },
      })
        .select('occurrenceKey fulfilmentMode')
        .session(session ?? null)
        .lean();
      const existingItemByKey = new Map<
        string,
        { _id: unknown; occurrenceKey: string; fulfilmentMode?: string }
      >(existingItems.map((it) => [it.occurrenceKey, it]));

      const eligibleCustomerIds = Array.from(
        new Set(eligible.map((e) => String(e.customer._id)))
      ).map((id) => new mongoose.Types.ObjectId(id));

      const existingStops = await DeliveryStopModel.find({
        shopId: params.shopId,
        customerId: { $in: eligibleCustomerIds },
        deliveryDate: targetDate,
      })
        .session(session ?? null)
        .lean();
      const stopByCustShift = new Map<
        string,
        { _id: Types.ObjectId; fulfilmentMode?: string }
      >(
        existingStops.map((s) => [`${String(s.customerId)}:${s.deliveryShift}`, s])
      );

      for (const occ of eligible) {
        const existingItem = existingItemByKey.get(occ.occurrenceKey);
        if (existingItem) {
          if (
            resolveFulfilmentMode(existingItem.fulfilmentMode) ===
            FULFILMENT_MODES.HOME_DELIVERY
          ) {
            skippedHomeDeliveryConflict += 1;
          } else {
            skippedExisting += 1;
          }
          continue;
        }

        const stopKey = `${String(occ.customer._id)}:${occ.deliveryShift}`;
        let stop = stopByCustShift.get(stopKey);
        if (stop) {
          if (
            resolveFulfilmentMode(stop.fulfilmentMode) ===
            FULFILMENT_MODES.HOME_DELIVERY
          ) {
            // Attach pickup item to the same customer/date/shift stop via additive
            // hasMixedFulfilment flag instead of silently skipping or dropping the unique index.
            const mixedStop = await DeliveryStopModel.findOneAndUpdate(
              { _id: stop._id, shopId: params.shopId },
              {
                $set: {
                  hasMixedFulfilment: true,
                  ...((stop as { pickupStatus?: string | null }).pickupStatus
                    ? {}
                    : { pickupStatus: PICKUP_STOP_STATUS.PENDING }),
                  updatedBy: params.actorUserId,
                },
                $inc: { version: 1 },
              },
              { new: true, session: session ?? undefined }
            ).lean();
            if (mixedStop) {
              stop = mixedStop;
              stopByCustShift.set(stopKey, mixedStop);
            }
            attachedToMixedStops += 1;
          }
        } else {
          try {
            const stopPayload = {
              shopId: params.shopId,
              customerId: occ.customer._id,
              deliveryDate: targetDate,
              deliveryShift: occ.deliveryShift,
              fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
              pickupStatus: PICKUP_STOP_STATUS.PENDING,
              assignedEmployeeId: null,
              routeId: null,
              deliverySequence: null,
              customerNameSnapshot: occ.customer.fullName,
              customerMobileSnapshot: occ.customer.mobile,
              deliveryAddressSnapshot:
                formatCustomerDeliveryAddress(occ.customer) ||
                'Store Counter Pickup',
              deliveryInstructionsSnapshot:
                occ.customer.deliveryInstructions ?? null,
              status: 'PENDING',
              version: 1,
              createdBy: params.actorUserId,
              updatedBy: params.actorUserId,
            };
            const created = (await DeliveryStopModel.create(
              [stopPayload] as never,
              session ? { session } : undefined
            )) as unknown as Array<{
              _id: Types.ObjectId;
              fulfilmentMode?: string;
              toObject?: () => { _id: Types.ObjectId; fulfilmentMode?: string };
            }>;
            const createdDoc = Array.isArray(created) ? created[0] : created;
            const resolvedStop = createdDoc.toObject
              ? createdDoc.toObject()
              : createdDoc;
            stop = resolvedStop;
            stopByCustShift.set(stopKey, resolvedStop);
            createdStops += 1;
          } catch (error) {
            if (isDuplicateKeyError(error)) {
              const refetched = await DeliveryStopModel.findOne({
                shopId: params.shopId,
                customerId: occ.customer._id,
                deliveryDate: targetDate,
                deliveryShift: occ.deliveryShift,
              })
                .session(session ?? null)
                .lean();
              if (!refetched) {
                continue;
              }
              if (
                resolveFulfilmentMode(refetched.fulfilmentMode) ===
                FULFILMENT_MODES.HOME_DELIVERY
              ) {
                const mixedStop = await DeliveryStopModel.findOneAndUpdate(
                  { _id: refetched._id, shopId: params.shopId },
                  {
                    $set: {
                      hasMixedFulfilment: true,
                      ...(refetched.pickupStatus
                        ? {}
                        : { pickupStatus: PICKUP_STOP_STATUS.PENDING }),
                      updatedBy: params.actorUserId,
                    },
                    $inc: { version: 1 },
                  },
                  { new: true, session: session ?? undefined }
                ).lean();
                stop = mixedStop ?? refetched;
                stopByCustShift.set(stopKey, stop);
                attachedToMixedStops += 1;
              } else {
                stop = refetched;
                stopByCustShift.set(stopKey, stop);
              }
            } else {
              throw error;
            }
          }
        }

        if (!stop) continue;

        try {
          const itemPayload = {
            shopId: params.shopId,
            deliveryStopId: stop._id,
            customerId: occ.customer._id,
            deliveryDate: targetDate,
            deliveryShift: occ.deliveryShift,
            fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
            sourceType: DELIVERY_ITEM_SOURCE_TYPES.RECURRING_SUBSCRIPTION,
            subscriptionId: occ.subscriptionId,
            subscriptionRevisionId: occ.subscriptionRevisionId,
            quantityOverrideExceptionId: occ.quantityOverrideExceptionId,
            regularScheduledQuantityBase: occ.regularScheduledQuantityBase,
            productId: occ.product._id,
            productNameSnapshot: occ.product.name,
            baseUnitSnapshot: occ.product.baseUnit,
            displayUnitSnapshot: occ.product.displayUnit,
            occurrenceKey: occ.occurrenceKey,
            scheduledQuantityBase: occ.scheduledQuantityBase,
            deliveredQuantityBase: 0,
            extraQuantityBase: 0,
            pricingModeSnapshot: occ.pricingModeSnapshot,
            productPriceId: occ.productPriceId,
            pricePaiseSnapshot: occ.pricePaiseSnapshot,
            pricingQuantityBaseSnapshot: occ.pricingQuantityBaseSnapshot,
            rateStatus: occ.rateStatus,
            estimatedAmountPaise: occ.estimatedAmountPaise,
            actualAmountPaise: 0,
            status: DELIVERY_ITEM_STATUS.PENDING,
            pickupStatus: PICKUP_ITEM_STATUS.PENDING,
            previousPickupStatus: null,
            collectedAt: null,
            collectedBy: null,
            billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
            version: 1,
            createdBy: params.actorUserId,
            updatedBy: params.actorUserId,
          };
          const createdItemArr = (await DeliveryItemModel.create(
            [itemPayload] as never,
            session ? { session } : undefined
          )) as unknown as Array<{ _id: Types.ObjectId }>;
          const createdItem = Array.isArray(createdItemArr)
            ? createdItemArr[0]
            : createdItemArr;
          existingItemByKey.set(occ.occurrenceKey, {
            _id: createdItem._id,
            occurrenceKey: occ.occurrenceKey,
            fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
          });
          createdItems += 1;

          await DeliveryEventModel.create(
            [
              {
                shopId: params.shopId,
                deliveryStopId: stop._id,
                deliveryItemId: createdItem._id,
                customerId: occ.customer._id,
                actorUserId: params.actorUserId,
                actorRole: params.actorRole,
                eventType: DELIVERY_EVENT_TYPES.PICKUP_GENERATED,
                businessDate: targetDate,
                newValues: {
                  pickupStatus: PICKUP_ITEM_STATUS.PENDING,
                  scheduledQuantityBase: occ.scheduledQuantityBase,
                  deliveryShift: occ.deliveryShift,
                },
                operationId: params.idempotencyKey?.trim() || null,
              },
            ],
            session ? { session } : undefined
          );
        } catch (error) {
          if (isDuplicateKeyError(error)) {
            skippedExisting += 1;
            continue;
          }
          throw error;
        }
      }
    }

    const result: GenerateDailyPickupsResult = {
      date: targetDate,
      shift,
      createdStops,
      createdItems,
      skippedExisting,
      skippedSuppressed,
      skippedShiftDisabled,
      skippedHomeDeliveryConflict,
      skippedHybridConflict,
      attachedToMixedStops,
      totalEligible: eligible.length,
    };

    if (createdItems > 0 || createdStops > 0) {
      await recordAuditLog({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        action: PICKUP_AUDIT_ACTIONS.PICKUP_GENERATED,
        entityType: 'DeliveryStop',
        entityId: `${String(params.shopId)}:${targetDate}:${shift}`,
        metadata: {
          date: targetDate,
          shift,
          createdStops,
          createdItems,
          skippedExisting,
          skippedSuppressed,
          skippedHomeDeliveryConflict,
          skippedHybridConflict,
          attachedToMixedStops,
        },
        session,
      });
    }

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'GENERATE_PICKUPS',
      idempotencyKey: params.idempotencyKey,
      payload: { date: targetDate, shift },
      payloadHash: replay.payloadHash,
      responseBody: result as unknown as Record<string, unknown>,
      session,
    });

    return result;
  });
}

// ---------------------------------------------------------------------------
// 2. Daily Pickup Queue Listing & History
// ---------------------------------------------------------------------------

export async function listDailyPickups(params: {
  shopId: Types.ObjectId | string;
  date?: string;
  shift?: 'ALL' | SubscriptionDeliveryShift;
  status?: 'ALL' | 'COMPLETED' | PickupItemStatus;
  search?: string;
  page: number;
  limit: number;
  includePricing: boolean;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  employeePermissions?: IEmployeePermissions;
}) {
  const date = params.date?.trim() || getIstBusinessDateString();
  if (!isValidBusinessDateString(date)) {
    throw new AppError(
      400,
      'INVALID_PICKUP_DATE',
      'Pickup date must be a valid YYYY-MM-DD business date.'
    );
  }
  const shift: 'ALL' | SubscriptionDeliveryShift = params.shift ?? 'ALL';
  const statusFilter: 'ALL' | 'COMPLETED' | PickupItemStatus =
    params.status ?? 'ALL';

  const stopFilter: Record<string, unknown> = {
    shopId: params.shopId,
    $or: [
      { fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP },
      { hasMixedFulfilment: true },
    ],
    deliveryDate: date,
  };
  if (shift !== 'ALL') {
    stopFilter.deliveryShift = shift;
  }

  const allStops = await DeliveryStopModel.find(stopFilter)
    .sort({ deliveryShift: 1, customerNameSnapshot: 1, _id: 1 })
    .lean();

  const stopIds = allStops.map((s) => s._id);
  const allItems =
    stopIds.length > 0
      ? await DeliveryItemModel.find({
          shopId: params.shopId,
          deliveryStopId: { $in: stopIds },
          fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        })
          .sort({ sourceType: 1, productNameSnapshot: 1, _id: 1 })
          .lean()
      : [];

  const summary = {
    scheduledStopsCount: allStops.length,
    scheduledCount: 0,
    collectedCount: 0,
    partiallyCollectedCount: 0,
    pendingCount: 0,
    notCollectedCount: 0,
    cancelledCount: 0,
  };

  for (const it of allItems) {
    const st = resolvePickupItemStatus({
      pickupStatus: it.pickupStatus ?? null,
      status: it.status,
      scheduledQuantityBase: it.scheduledQuantityBase,
      deliveredQuantityBase: it.deliveredQuantityBase,
    });
    if (st !== PICKUP_ITEM_STATUS.CANCELLED) {
      summary.scheduledCount += 1;
    }
    if (st === PICKUP_ITEM_STATUS.COLLECTED) summary.collectedCount += 1;
    else if (st === PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED)
      summary.partiallyCollectedCount += 1;
    else if (st === PICKUP_ITEM_STATUS.PENDING) summary.pendingCount += 1;
    else if (st === PICKUP_ITEM_STATUS.NOT_COLLECTED)
      summary.notCollectedCount += 1;
    else if (st === PICKUP_ITEM_STATUS.CANCELLED) summary.cancelledCount += 1;
  }

  const customerIds = Array.from(
    new Set(allStops.map((s) => String(s.customerId)))
  ).map((id) => new mongoose.Types.ObjectId(id));
  const customers =
    customerIds.length > 0
      ? await CustomerModel.find({
          shopId: params.shopId,
          _id: { $in: customerIds },
        })
          .select('customerCode fullName mobile')
          .lean()
      : [];
  const customerCodeMap = new Map(
    customers.map((c) => [String(c._id), c.customerCode])
  );

  const actorIdSet = new Set<string>();
  for (const it of allItems) {
    if (it.collectedBy) actorIdSet.add(String(it.collectedBy));
    else if (it.deliveredBy) actorIdSet.add(String(it.deliveredBy));
  }
  const actorIds = Array.from(actorIdSet).map(
    (id) => new mongoose.Types.ObjectId(id)
  );
  const actors =
    actorIds.length > 0
      ? await UserModel.find({ _id: { $in: actorIds } })
          .select('name')
          .lean()
      : [];
  const actorNameMap = new Map(actors.map((u) => [String(u._id), u.name]));

  const itemsByStop = new Map<string, typeof allItems>();
  for (const it of allItems) {
    const key = String(it.deliveryStopId);
    const list = itemsByStop.get(key) ?? [];
    list.push(it);
    itemsByStop.set(key, list);
  }

  const trimmedSearch = params.search?.trim() ?? '';
  const searchRegex = trimmedSearch
    ? new RegExp(escapeRegex(trimmedSearch), 'i')
    : null;
  const searchDigits = trimmedSearch ? normalizeMobile(trimmedSearch) : '';

  const nowMs = Date.now();
  const matchedStops: Array<Record<string, unknown>> = [];

  for (const stop of allStops) {
    const customerCode = customerCodeMap.get(String(stop.customerId)) ?? '';
    if (searchRegex) {
      const mobileDigits = normalizeMobile(stop.customerMobileSnapshot);
      const matchesName = searchRegex.test(stop.customerNameSnapshot);
      const matchesCode = searchRegex.test(customerCode);
      const matchesMobile =
        searchRegex.test(stop.customerMobileSnapshot) ||
        (searchDigits.length > 0 && mobileDigits.includes(searchDigits));
      if (!matchesName && !matchesCode && !matchesMobile) {
        continue;
      }
    }

    const rawStopItems = itemsByStop.get(String(stop._id)) ?? [];
    const serializedItems = rawStopItems.map((it) =>
      serializePickupItem({
        item: it as unknown as Record<string, unknown>,
        includePricing: params.includePricing,
        actorNameMap,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        employeePermissions: params.employeePermissions,
        nowMs,
      })
    );

    const visibleItems =
      statusFilter === 'ALL'
        ? serializedItems
        : statusFilter === 'COMPLETED'
          ? serializedItems.filter(
              (it) => it.pickupStatus !== PICKUP_ITEM_STATUS.PENDING
            )
          : serializedItems.filter((it) => it.pickupStatus === statusFilter);

    if (statusFilter !== 'ALL' && visibleItems.length === 0) {
      continue;
    }

    const derived = derivePickupStopStatus(
      serializedItems.map((it) => it.pickupStatus as PickupItemStatus)
    );

    matchedStops.push({
      _id: String(stop._id),
      customerId: String(stop.customerId),
      customerCode,
      customerNameSnapshot: stop.customerNameSnapshot,
      customerMobileSnapshot: stop.customerMobileSnapshot,
      deliveryDate: stop.deliveryDate,
      deliveryShift: stop.deliveryShift,
      fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
      hasMixedFulfilment: Boolean(stop.hasMixedFulfilment),
      pickupStatus: stop.pickupStatus ?? derived.pickupStatus,
      status: stop.status,
      deliveryInstructionsSnapshot: stop.deliveryInstructionsSnapshot ?? null,
      version: stop.version,
      items: visibleItems,
    });
  }

  const total = matchedStops.length;
  const totalPages = Math.max(1, Math.ceil(total / params.limit));
  const safePage = Math.min(Math.max(1, params.page), totalPages);
  const start = (safePage - 1) * params.limit;
  const pageStops = matchedStops.slice(start, start + params.limit);

  const shop = await ShopModel.findById(params.shopId)
    .select('storePickupSettings')
    .lean();

  return {
    date,
    shift,
    status: statusFilter,
    summary,
    pickupSettings: shop?.storePickupSettings ?? null,
    stops: pageStops,
    pagination: {
      page: safePage,
      limit: params.limit,
      total,
      totalPages,
    },
  };
}

export async function getPickupItemHistory(params: {
  shopId: Types.ObjectId | string;
  itemId: string;
  includePricing: boolean;
}) {
  assertValidObjectId(params.itemId, 'INVALID_PICKUP_ITEM_ID', 'Invalid pickup item ID.');

  const item = await DeliveryItemModel.findOne({
    _id: params.itemId,
    shopId: params.shopId,
    fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
  }).lean();

  if (!item) {
    throw new AppError(404, 'PICKUP_ITEM_NOT_FOUND', 'Store pickup item not found.');
  }

  const events = await DeliveryEventModel.find({
    shopId: params.shopId,
    deliveryItemId: item._id,
  })
    .sort({ createdAt: -1 })
    .lean();

  const actorIds = Array.from(
    new Set(events.map((e) => String(e.actorUserId)))
  ).map((id) => new mongoose.Types.ObjectId(id));
  const actors =
    actorIds.length > 0
      ? await UserModel.find({ _id: { $in: actorIds } })
          .select('name role')
          .lean()
      : [];
  const actorMap = new Map(actors.map((u) => [String(u._id), u]));

  return {
    itemId: String(item._id),
    productNameSnapshot: item.productNameSnapshot,
    baseUnitSnapshot: item.baseUnitSnapshot,
    displayUnitSnapshot: item.displayUnitSnapshot,
    pickupStatus: resolvePickupItemStatus({
      pickupStatus: item.pickupStatus ?? null,
      status: item.status,
      scheduledQuantityBase: item.scheduledQuantityBase,
      deliveredQuantityBase: item.deliveredQuantityBase,
    }),
    events: events.map((ev) => ({
      _id: String(ev._id),
      eventType: ev.eventType,
      businessDate: ev.businessDate,
      actorUserId: String(ev.actorUserId),
      actorName: actorMap.get(String(ev.actorUserId))?.name ?? 'Staff',
      actorRole: ev.actorRole,
      previousValues: params.includePricing
        ? ev.previousValues ?? null
        : stripFinancialKeys(ev.previousValues),
      newValues: params.includePricing
        ? ev.newValues ?? null
        : stripFinancialKeys(ev.newValues),
      reason: ev.reason ?? null,
      createdAt: ev.createdAt,
    })),
  };
}

// ---------------------------------------------------------------------------
// 3. Pickup Confirmation & Mutations
// ---------------------------------------------------------------------------

export async function confirmPickupItem(params: {
  shopId: Types.ObjectId | string;
  itemId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  employeePermissions?: IEmployeePermissions;
  actualQuantityBase?: number;
  extraQuantityBase?: number;
  reason?: string | null;
  notes?: string | null;
  expectedVersion?: number;
  includePricing: boolean;
  idempotencyKey?: string | null;
}): Promise<PickupMutationResult> {
  assertValidObjectId(params.itemId, 'INVALID_PICKUP_ITEM_ID', 'Invalid pickup item ID.');

  return runCapacityTransaction(async (session) => {
    const payload = {
      itemId: params.itemId,
      actualQuantityBase: params.actualQuantityBase ?? null,
      extraQuantityBase: params.extraQuantityBase ?? 0,
      reason: params.reason?.trim() || null,
      notes: params.notes?.trim() || null,
    };
    const replay = await checkIdempotentReplay<PickupMutationResult>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CONFIRM_PICKUP',
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) {
      return { ...replay.response, replayed: true };
    }

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.PICKUP,
      session,
    });

    const item = await DeliveryItemModel.findOne({
      _id: params.itemId,
      shopId: params.shopId,
      fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
    })
      .session(session ?? null)
      .lean();

    if (!item) {
      throw new AppError(404, 'PICKUP_ITEM_NOT_FOUND', 'Store pickup item not found.');
    }

    assertPickupItemUnlocked(item);
    await assertBillingPeriodOpenForMonth(
      params.shopId,
      item.deliveryDate.slice(0, 7),
      session
    );

    const actualQty = params.actualQuantityBase ?? item.scheduledQuantityBase;
    const extraQty = params.extraQuantityBase ?? 0;

    if (
      !Number.isInteger(actualQty) ||
      actualQty < 1 ||
      !Number.isInteger(extraQty) ||
      extraQty < 0 ||
      actualQty + extraQty > MAX_PICKUP_QUANTITY_BASE
    ) {
      throw new AppError(
        400,
        'INVALID_PICKUP_QUANTITY',
        'Actual quantity must be a positive integer and extra quantity must be zero or positive.'
      );
    }

    const isQuantityAdjusted = actualQty !== item.scheduledQuantityBase;
    const hasExtraQuantity = extraQty > 0;

    if (params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE) {
      const perms = params.employeePermissions;
      if (!perms?.canHandleStorePickup || !perms.canConfirmStorePickup) {
        throw new AppError(
          403,
          'PICKUP_PERMISSION_DENIED',
          'You do not have permission to confirm store pickups.'
        );
      }
      if (isQuantityAdjusted && !perms.canAdjustPickupQuantity) {
        throw new AppError(
          403,
          'PICKUP_QUANTITY_ADJUST_DENIED',
          'You do not have permission to adjust store pickup quantities.'
        );
      }
      if (hasExtraQuantity && !perms.canAddExtraPickupItems) {
        throw new AppError(
          403,
          'PICKUP_EXTRA_ITEM_DENIED',
          'You do not have permission to record extra pickup quantities.'
        );
      }
    }

    const currentPickupStatus = resolvePickupItemStatus({
      pickupStatus: item.pickupStatus ?? null,
      status: item.status,
      scheduledQuantityBase: item.scheduledQuantityBase,
      deliveredQuantityBase: item.deliveredQuantityBase,
    });
    if (currentPickupStatus !== PICKUP_ITEM_STATUS.PENDING) {
      throw new AppError(
        409,
        'PICKUP_ALREADY_PROCESSED',
        'This store pickup item has already been processed.'
      );
    }

    if (
      params.expectedVersion !== undefined &&
      params.expectedVersion !== item.version
    ) {
      throw new AppError(
        409,
        'PICKUP_CONCURRENT_MODIFICATION',
        'This store pickup item was updated by another user. Please refresh and try again.'
      );
    }

    const totalCollectedBase = actualQty + extraQty;
    const mapped = mapPickupConfirmationStatuses(
      item.scheduledQuantityBase,
      actualQty
    );

    const actualAmountPaise =
      item.rateStatus === DELIVERY_RATE_STATUS.RESOLVED &&
      typeof item.pricePaiseSnapshot === 'number' &&
      item.pricingQuantityBaseSnapshot > 0
        ? calculateLineAmountPaise(
            totalCollectedBase,
            item.pricePaiseSnapshot,
            item.pricingQuantityBaseSnapshot
          )
        : null;

    const now = new Date();
    const updated = await DeliveryItemModel.findOneAndUpdate(
      {
        _id: item._id,
        shopId: params.shopId,
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        version: item.version,
        status: DELIVERY_ITEM_STATUS.PENDING,
        billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
      },
      {
        $set: {
          status: mapped.deliveryItemStatus,
          pickupStatus: mapped.pickupStatus,
          previousPickupStatus: currentPickupStatus,
          deliveredQuantityBase: totalCollectedBase,
          extraQuantityBase: extraQty,
          actualAmountPaise,
          collectedAt: now,
          collectedBy: params.actorUserId,
          deliveredAt: now,
          deliveredBy: params.actorUserId,
          exceptionCode: null,
          completionReason: params.reason?.trim() || null,
          notes:
            params.notes !== undefined
              ? params.notes?.trim() || null
              : item.notes ?? null,
          updatedBy: params.actorUserId,
        },
        $inc: { version: 1 },
      },
      { new: true, session: session ?? undefined }
    );

    if (!updated) {
      throw new AppError(
        409,
        'PICKUP_CONCURRENT_MODIFICATION',
        'This store pickup item was modified concurrently. Please refresh and try again.'
      );
    }

    const { derived } = await recalculatePickupStopStatus(
      params.shopId,
      item.deliveryStopId,
      params.actorUserId,
      session
    );

    await DeliveryEventModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: item.deliveryStopId,
          deliveryItemId: item._id,
          customerId: item.customerId,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          eventType: DELIVERY_EVENT_TYPES.PICKUP_CONFIRMED,
          businessDate: item.deliveryDate,
          previousValues: {
            pickupStatus: currentPickupStatus,
            deliveredQuantityBase: item.deliveredQuantityBase,
            extraQuantityBase: item.extraQuantityBase ?? 0,
          },
          newValues: {
            pickupStatus: mapped.pickupStatus,
            actualQuantityBase: actualQty,
            extraQuantityBase: extraQty,
            deliveredQuantityBase: totalCollectedBase,
            isQuantityAdjusted,
            hasExtraQuantity,
            actualAmountPaise,
          },
          reason: params.reason?.trim() || null,
          operationId: params.idempotencyKey?.trim() || null,
        },
      ],
      session ? { session } : undefined
    );

    await recordAuditLog({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      action: isQuantityAdjusted
        ? PICKUP_AUDIT_ACTIONS.PICKUP_QUANTITY_ADJUSTED
        : PICKUP_AUDIT_ACTIONS.PICKUP_CONFIRMED,
      entityType: 'DeliveryItem',
      entityId: String(item._id),
      metadata: {
        deliveryDate: item.deliveryDate,
        deliveryShift: item.deliveryShift,
        previousStatus: currentPickupStatus,
        pickupStatus: mapped.pickupStatus,
        scheduledQuantityBase: item.scheduledQuantityBase,
        actualQuantityBase: actualQty,
        extraQuantityBase: extraQty,
        deliveredQuantityBase: totalCollectedBase,
        hasExtraQuantity,
      },
      session,
    });

    const actor = await UserModel.findById(params.actorUserId)
      .select('name')
      .session(session ?? null)
      .lean();
    const actorNameMap = new Map<string, string>();
    if (actor) actorNameMap.set(String(params.actorUserId), actor.name);

    const rawUpdated = updated.toObject
      ? updated.toObject()
      : (updated as unknown as Record<string, unknown>);
    const responseBody = {
      item: serializePickupItem({
        item: rawUpdated as Record<string, unknown>,
        includePricing: params.includePricing,
        actorNameMap,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        employeePermissions: params.employeePermissions,
        nowMs: now.getTime(),
      }),
      stopPickupStatus: derived.pickupStatus,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CONFIRM_PICKUP',
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody,
      session,
    });

    const notifyEvent = buildPickupStopTerminalNotificationEvent({
      shopId: params.shopId,
      stopId: item.deliveryStopId,
      customerId: item.customerId,
      deliveryDate: item.deliveryDate,
      deliveryShift: item.deliveryShift,
      stopPickupStatus: derived.pickupStatus,
    });

    return {
      ...responseBody,
      _notifyEvent: notifyEvent,
    };
  }).then((res) => {
    const { _notifyEvent, ...publicResult } = res as typeof res & {
      _notifyEvent?: EnqueueBusinessNotificationInput | null;
    };
    if (_notifyEvent) {
      void emitCommittedBusinessEvent(_notifyEvent);
    }
    return publicResult;
  });
}

export async function addExtraPickupItem(params: {
  shopId: Types.ObjectId | string;
  stopId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  employeePermissions?: IEmployeePermissions;
  productId: string;
  quantityBase: number;
  markCollectedNow?: boolean;
  notes?: string | null;
  includePricing: boolean;
  operationId: string;
}): Promise<PickupMutationResult> {
  assertValidObjectId(params.stopId, 'INVALID_PICKUP_STOP_ID', 'Invalid pickup stop ID.');
  assertValidObjectId(params.productId, 'INVALID_PRODUCT_ID', 'Invalid product ID.');

  const markCollectedNow = params.markCollectedNow ?? true;

  if (params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE) {
    const perms = params.employeePermissions;
    if (!perms?.canHandleStorePickup || !perms.canAddExtraPickupItems) {
      throw new AppError(
        403,
        'PICKUP_EXTRA_ITEM_DENIED',
        'You do not have permission to add extra store pickup items.'
      );
    }
    if (markCollectedNow && !perms.canConfirmStorePickup) {
      throw new AppError(
        403,
        'PICKUP_PERMISSION_DENIED',
        'You do not have permission to immediately confirm collected items.'
      );
    }
  }

  if (
    !Number.isInteger(params.quantityBase) ||
    params.quantityBase < 1 ||
    params.quantityBase > MAX_PICKUP_QUANTITY_BASE
  ) {
    throw new AppError(
      400,
      'INVALID_PICKUP_QUANTITY',
      'Extra item quantity must be a positive integer.'
    );
  }

  return runCapacityTransaction(async (session) => {
    const payload = {
      stopId: params.stopId,
      productId: params.productId,
      quantityBase: params.quantityBase,
      markCollectedNow,
      notes: params.notes?.trim() || null,
    };
    const replay = await checkIdempotentReplay<PickupMutationResult>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'ADD_EXTRA_PICKUP',
      idempotencyKey: params.operationId,
      payload,
      session,
    });
    if (replay.replayed) {
      return { ...replay.response, replayed: true };
    }

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.PICKUP,
      session,
    });

    const stop = await DeliveryStopModel.findOne({
      _id: params.stopId,
      shopId: params.shopId,
      $or: [
        { fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP },
        { hasMixedFulfilment: true },
      ],
    })
      .session(session ?? null)
      .lean();

    if (!stop) {
      throw new AppError(404, 'PICKUP_STOP_NOT_FOUND', 'Store pickup entry not found.');
    }

    await assertBillingPeriodOpenForMonth(
      params.shopId,
      stop.deliveryDate.slice(0, 7),
      session
    );

    const product = await ProductModel.findOne({
      _id: params.productId,
      shopId: params.shopId,
      status: PRODUCT_STATUS.ACTIVE,
    })
      .session(session ?? null)
      .lean();

    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Active product not found.');
    }

    const prices = await ProductPriceModel.find({
      shopId: params.shopId,
      productId: product._id,
      status: PRODUCT_PRICE_STATUS.ACTIVE,
    })
      .sort({ effectiveFromDate: 1 })
      .session(session ?? null)
      .lean();

    const effectivePrice = resolveEffectiveProductPrice(prices, stop.deliveryDate);
    const rateStatus: DeliveryRateStatus = effectivePrice
      ? DELIVERY_RATE_STATUS.RESOLVED
      : DELIVERY_RATE_STATUS.RATE_UNAVAILABLE;
    const computedAmount = effectivePrice
      ? calculateLineAmountPaise(
          params.quantityBase,
          effectivePrice.pricePaise,
          effectivePrice.pricingQuantityBase
        )
      : null;

    const now = new Date();
    const occurrenceKey = `EXTRA_PICKUP:${String(stop._id)}:${params.operationId.trim()}`;

    const extraItemPayload = {
      shopId: params.shopId,
      deliveryStopId: stop._id,
      customerId: stop.customerId,
      deliveryDate: stop.deliveryDate,
      deliveryShift: stop.deliveryShift,
      fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
      sourceType: DELIVERY_ITEM_SOURCE_TYPES.EXTRA_ORDER,
      subscriptionId: null,
      subscriptionRevisionId: null,
      productId: product._id,
      productNameSnapshot: product.name,
      baseUnitSnapshot: product.baseUnit,
      displayUnitSnapshot: product.displayUnit,
      occurrenceKey,
      scheduledQuantityBase: params.quantityBase,
      deliveredQuantityBase: markCollectedNow ? params.quantityBase : 0,
      extraQuantityBase: 0,
      pricingModeSnapshot: SUBSCRIPTION_PRICING_MODES.STANDARD_RATE,
      productPriceId: effectivePrice?._id ?? null,
      pricePaiseSnapshot: effectivePrice?.pricePaise ?? null,
      pricingQuantityBaseSnapshot:
        effectivePrice?.pricingQuantityBase ?? product.pricingQuantityBase,
      rateStatus,
      estimatedAmountPaise: computedAmount,
      actualAmountPaise: markCollectedNow ? computedAmount : 0,
      status: markCollectedNow
        ? DELIVERY_ITEM_STATUS.DELIVERED
        : DELIVERY_ITEM_STATUS.PENDING,
      pickupStatus: markCollectedNow
        ? PICKUP_ITEM_STATUS.COLLECTED
        : PICKUP_ITEM_STATUS.PENDING,
      previousPickupStatus: null,
      collectedAt: markCollectedNow ? now : null,
      collectedBy: markCollectedNow ? params.actorUserId : null,
      deliveredAt: markCollectedNow ? now : null,
      deliveredBy: markCollectedNow ? params.actorUserId : null,
      notes: params.notes?.trim() || null,
      billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
      version: 1,
      createdBy: params.actorUserId,
      updatedBy: params.actorUserId,
    };
    const createdArr = (await DeliveryItemModel.create(
      [extraItemPayload] as never,
      session ? { session } : undefined
    )) as unknown as Array<{
      _id: Types.ObjectId;
      toObject?: () => Record<string, unknown>;
    }>;
    const created = Array.isArray(createdArr) ? createdArr[0] : createdArr;

    const { derived } = await recalculatePickupStopStatus(
      params.shopId,
      stop._id,
      params.actorUserId,
      session
    );

    await DeliveryEventModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: stop._id,
          deliveryItemId: created._id,
          customerId: stop.customerId,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          eventType: DELIVERY_EVENT_TYPES.PICKUP_EXTRA_ADDED,
          businessDate: stop.deliveryDate,
          newValues: {
            productNameSnapshot: product.name,
            quantityBase: params.quantityBase,
            pickupStatus: markCollectedNow
              ? PICKUP_ITEM_STATUS.COLLECTED
              : PICKUP_ITEM_STATUS.PENDING,
            actualAmountPaise: markCollectedNow ? computedAmount : 0,
          },
          reason: params.notes?.trim() || null,
          operationId: params.operationId.trim(),
        },
      ],
      session ? { session } : undefined
    );

    await recordAuditLog({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      action: PICKUP_AUDIT_ACTIONS.PICKUP_EXTRA_ADDED,
      entityType: 'DeliveryItem',
      entityId: String(created._id),
      metadata: {
        stopId: String(stop._id),
        productId: String(product._id),
        quantityBase: params.quantityBase,
        markCollectedNow,
      },
      session,
    });

    const actor = await UserModel.findById(params.actorUserId)
      .select('name')
      .session(session ?? null)
      .lean();
    const actorNameMap = new Map<string, string>();
    if (actor) actorNameMap.set(String(params.actorUserId), actor.name);

    const rawCreated = created.toObject
      ? created.toObject()
      : (created as unknown as Record<string, unknown>);
    const responseBody = {
      item: serializePickupItem({
        item: rawCreated as Record<string, unknown>,
        includePricing: params.includePricing,
        actorNameMap,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        employeePermissions: params.employeePermissions,
        nowMs: now.getTime(),
      }),
      stopPickupStatus: derived.pickupStatus,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'ADD_EXTRA_PICKUP',
      idempotencyKey: params.operationId,
      payload,
      payloadHash: replay.payloadHash,
      responseStatusCode: 201,
      responseBody,
      session,
    });

    return responseBody;
  });
}

export async function markPickupItemNotCollected(params: {
  shopId: Types.ObjectId | string;
  itemId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  employeePermissions?: IEmployeePermissions;
  exceptionCode?: DeliveryExceptionReason | null;
  reason?: string | null;
  notes?: string | null;
  expectedVersion?: number;
  includePricing: boolean;
  idempotencyKey?: string | null;
}): Promise<PickupMutationResult> {
  assertValidObjectId(params.itemId, 'INVALID_PICKUP_ITEM_ID', 'Invalid pickup item ID.');

  if (params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE) {
    const perms = params.employeePermissions;
    if (!perms?.canHandleStorePickup || !perms.canMarkPickupNotCollected) {
      throw new AppError(
        403,
        'PICKUP_NOT_COLLECTED_DENIED',
        'You do not have permission to mark store pickups as not collected.'
      );
    }
  }

  return runCapacityTransaction(async (session) => {
    const payload = {
      itemId: params.itemId,
      exceptionCode: params.exceptionCode ?? null,
      reason: params.reason?.trim() || null,
      notes: params.notes?.trim() || null,
    };
    const replay = await checkIdempotentReplay<PickupMutationResult>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'MARK_PICKUP_NOT_COLLECTED',
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) {
      return { ...replay.response, replayed: true };
    }

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.PICKUP,
      session,
    });

    const item = await DeliveryItemModel.findOne({
      _id: params.itemId,
      shopId: params.shopId,
      fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
    })
      .session(session ?? null)
      .lean();

    if (!item) {
      throw new AppError(404, 'PICKUP_ITEM_NOT_FOUND', 'Store pickup item not found.');
    }

    assertPickupItemUnlocked(item);
    await assertBillingPeriodOpenForMonth(
      params.shopId,
      item.deliveryDate.slice(0, 7),
      session
    );

    const currentPickupStatus = resolvePickupItemStatus({
      pickupStatus: item.pickupStatus ?? null,
      status: item.status,
      scheduledQuantityBase: item.scheduledQuantityBase,
      deliveredQuantityBase: item.deliveredQuantityBase,
    });
    if (currentPickupStatus !== PICKUP_ITEM_STATUS.PENDING) {
      throw new AppError(
        409,
        'PICKUP_ALREADY_PROCESSED',
        'This store pickup item has already been processed.'
      );
    }

    if (
      params.expectedVersion !== undefined &&
      params.expectedVersion !== item.version
    ) {
      throw new AppError(
        409,
        'PICKUP_CONCURRENT_MODIFICATION',
        'This store pickup item was updated by another user. Please refresh and try again.'
      );
    }

    const now = new Date();
    const updated = await DeliveryItemModel.findOneAndUpdate(
      {
        _id: item._id,
        shopId: params.shopId,
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        version: item.version,
        status: DELIVERY_ITEM_STATUS.PENDING,
        billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
      },
      {
        $set: {
          status: DELIVERY_ITEM_STATUS.NOT_DELIVERED,
          pickupStatus: PICKUP_ITEM_STATUS.NOT_COLLECTED,
          previousPickupStatus: currentPickupStatus,
          deliveredQuantityBase: 0,
          extraQuantityBase: 0,
          actualAmountPaise: 0,
          collectedAt: now,
          collectedBy: params.actorUserId,
          deliveredAt: null,
          deliveredBy: null,
          exceptionCode: params.exceptionCode ?? null,
          completionReason: params.reason?.trim() || null,
          notes:
            params.notes !== undefined
              ? params.notes?.trim() || null
              : item.notes ?? null,
          updatedBy: params.actorUserId,
        },
        $inc: { version: 1 },
      },
      { new: true, session: session ?? undefined }
    );

    if (!updated) {
      throw new AppError(
        409,
        'PICKUP_CONCURRENT_MODIFICATION',
        'This store pickup item was modified concurrently. Please refresh and try again.'
      );
    }

    const { derived } = await recalculatePickupStopStatus(
      params.shopId,
      item.deliveryStopId,
      params.actorUserId,
      session
    );

    await DeliveryEventModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: item.deliveryStopId,
          deliveryItemId: item._id,
          customerId: item.customerId,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          eventType: DELIVERY_EVENT_TYPES.PICKUP_MARKED_NOT_COLLECTED,
          businessDate: item.deliveryDate,
          previousValues: { pickupStatus: currentPickupStatus },
          newValues: {
            pickupStatus: PICKUP_ITEM_STATUS.NOT_COLLECTED,
            deliveredQuantityBase: 0,
            exceptionCode: params.exceptionCode ?? null,
          },
          reason: params.reason?.trim() || null,
          operationId: params.idempotencyKey?.trim() || null,
        },
      ],
      session ? { session } : undefined
    );

    await recordAuditLog({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      action: PICKUP_AUDIT_ACTIONS.PICKUP_MARKED_NOT_COLLECTED,
      entityType: 'DeliveryItem',
      entityId: String(item._id),
      metadata: {
        deliveryDate: item.deliveryDate,
        previousStatus: currentPickupStatus,
        pickupStatus: PICKUP_ITEM_STATUS.NOT_COLLECTED,
        exceptionCode: params.exceptionCode ?? null,
      },
      session,
    });

    const actor = await UserModel.findById(params.actorUserId)
      .select('name')
      .session(session ?? null)
      .lean();
    const actorNameMap = new Map<string, string>();
    if (actor) actorNameMap.set(String(params.actorUserId), actor.name);

    const rawUpdated = updated.toObject
      ? updated.toObject()
      : (updated as unknown as Record<string, unknown>);
    const responseBody = {
      item: serializePickupItem({
        item: rawUpdated as Record<string, unknown>,
        includePricing: params.includePricing,
        actorNameMap,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        employeePermissions: params.employeePermissions,
        nowMs: now.getTime(),
      }),
      stopPickupStatus: derived.pickupStatus,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'MARK_PICKUP_NOT_COLLECTED',
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody,
      session,
    });

    const notifyEvent = buildPickupStopTerminalNotificationEvent({
      shopId: params.shopId,
      stopId: item.deliveryStopId,
      customerId: item.customerId,
      deliveryDate: item.deliveryDate,
      deliveryShift: item.deliveryShift,
      stopPickupStatus: derived.pickupStatus,
    });

    return {
      ...responseBody,
      _notifyEvent: notifyEvent,
    };
  }).then((res) => {
    const { _notifyEvent, ...publicResult } = res as typeof res & {
      _notifyEvent?: EnqueueBusinessNotificationInput | null;
    };
    if (_notifyEvent) {
      void emitCommittedBusinessEvent(_notifyEvent);
    }
    return publicResult;
  });
}

export async function cancelPickupItem(params: {
  shopId: Types.ObjectId | string;
  itemId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  reason?: string | null;
  expectedVersion?: number;
  idempotencyKey?: string | null;
}): Promise<PickupMutationResult> {
  assertValidObjectId(params.itemId, 'INVALID_PICKUP_ITEM_ID', 'Invalid pickup item ID.');

  if (params.actorRole !== USER_ROLES.SHOP_OWNER) {
    throw new AppError(
      403,
      'PICKUP_CANCEL_OWNER_ONLY',
      'Only the shop owner can cancel a scheduled store pickup.'
    );
  }

  return runCapacityTransaction(async (session) => {
    const payload = {
      itemId: params.itemId,
      reason: params.reason?.trim() || null,
    };
    const replay = await checkIdempotentReplay<PickupMutationResult>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CANCEL_PICKUP',
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) {
      return { ...replay.response, replayed: true };
    }

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.PICKUP,
      session,
    });

    const item = await DeliveryItemModel.findOne({
      _id: params.itemId,
      shopId: params.shopId,
      fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
    })
      .session(session ?? null)
      .lean();

    if (!item) {
      throw new AppError(404, 'PICKUP_ITEM_NOT_FOUND', 'Store pickup item not found.');
    }

    assertPickupItemUnlocked(item);
    await assertBillingPeriodOpenForMonth(
      params.shopId,
      item.deliveryDate.slice(0, 7),
      session
    );

    const currentPickupStatus = resolvePickupItemStatus({
      pickupStatus: item.pickupStatus ?? null,
      status: item.status,
      scheduledQuantityBase: item.scheduledQuantityBase,
      deliveredQuantityBase: item.deliveredQuantityBase,
    });
    if (currentPickupStatus !== PICKUP_ITEM_STATUS.PENDING) {
      throw new AppError(
        409,
        'PICKUP_ALREADY_PROCESSED',
        'Only pending store pickup items can be cancelled.'
      );
    }

    if (
      params.expectedVersion !== undefined &&
      params.expectedVersion !== item.version
    ) {
      throw new AppError(
        409,
        'PICKUP_CONCURRENT_MODIFICATION',
        'This store pickup item was updated by another user. Please refresh and try again.'
      );
    }

    const now = new Date();
    const updated = await DeliveryItemModel.findOneAndUpdate(
      {
        _id: item._id,
        shopId: params.shopId,
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        version: item.version,
        status: DELIVERY_ITEM_STATUS.PENDING,
        billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
      },
      {
        $set: {
          status: DELIVERY_ITEM_STATUS.CANCELLED,
          pickupStatus: PICKUP_ITEM_STATUS.CANCELLED,
          previousPickupStatus: currentPickupStatus,
          deliveredQuantityBase: 0,
          extraQuantityBase: 0,
          actualAmountPaise: 0,
          collectedAt: now,
          collectedBy: params.actorUserId,
          deliveredAt: null,
          deliveredBy: null,
          completionReason: params.reason?.trim() || null,
          updatedBy: params.actorUserId,
        },
        $inc: { version: 1 },
      },
      { new: true, session: session ?? undefined }
    );

    if (!updated) {
      throw new AppError(
        409,
        'PICKUP_CONCURRENT_MODIFICATION',
        'This store pickup item was modified concurrently. Please refresh and try again.'
      );
    }

    const { derived } = await recalculatePickupStopStatus(
      params.shopId,
      item.deliveryStopId,
      params.actorUserId,
      session
    );

    await DeliveryEventModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: item.deliveryStopId,
          deliveryItemId: item._id,
          customerId: item.customerId,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          eventType: DELIVERY_EVENT_TYPES.PICKUP_CANCELLED,
          businessDate: item.deliveryDate,
          previousValues: { pickupStatus: currentPickupStatus },
          newValues: { pickupStatus: PICKUP_ITEM_STATUS.CANCELLED },
          reason: params.reason?.trim() || null,
          operationId: params.idempotencyKey?.trim() || null,
        },
      ],
      session ? { session } : undefined
    );

    await recordAuditLog({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      action: PICKUP_AUDIT_ACTIONS.PICKUP_CANCELLED,
      entityType: 'DeliveryItem',
      entityId: String(item._id),
      metadata: {
        deliveryDate: item.deliveryDate,
        previousStatus: currentPickupStatus,
        pickupStatus: PICKUP_ITEM_STATUS.CANCELLED,
      },
      session,
    });

    const actor = await UserModel.findById(params.actorUserId)
      .select('name')
      .session(session ?? null)
      .lean();
    const actorNameMap = new Map<string, string>();
    if (actor) actorNameMap.set(String(params.actorUserId), actor.name);

    const rawUpdated = updated.toObject
      ? updated.toObject()
      : (updated as unknown as Record<string, unknown>);
    const responseBody = {
      item: serializePickupItem({
        item: rawUpdated as Record<string, unknown>,
        includePricing: true,
        actorNameMap,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        nowMs: now.getTime(),
      }),
      stopPickupStatus: derived.pickupStatus,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CANCEL_PICKUP',
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody,
      session,
    });

    const notifyEvent = buildPickupStopTerminalNotificationEvent({
      shopId: params.shopId,
      stopId: item.deliveryStopId,
      customerId: item.customerId,
      deliveryDate: item.deliveryDate,
      deliveryShift: item.deliveryShift,
      stopPickupStatus: derived.pickupStatus,
    });

    return {
      ...responseBody,
      _notifyEvent: notifyEvent,
    };
  }).then((res) => {
    const { _notifyEvent, ...publicResult } = res as typeof res & {
      _notifyEvent?: EnqueueBusinessNotificationInput | null;
    };
    if (_notifyEvent) {
      void emitCommittedBusinessEvent(_notifyEvent);
    }
    return publicResult;
  });
}

export async function undoPickupItem(params: {
  shopId: Types.ObjectId | string;
  itemId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  employeePermissions?: IEmployeePermissions;
  reason?: string | null;
  expectedVersion?: number;
  includePricing: boolean;
  idempotencyKey?: string | null;
}): Promise<PickupMutationResult> {
  assertValidObjectId(params.itemId, 'INVALID_PICKUP_ITEM_ID', 'Invalid pickup item ID.');

  return runCapacityTransaction(async (session) => {
    const payload = {
      itemId: params.itemId,
      reason: params.reason?.trim() || null,
    };
    const replay = await checkIdempotentReplay<PickupMutationResult>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'UNDO_PICKUP',
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) {
      return { ...replay.response, replayed: true };
    }

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.PICKUP,
      session,
    });

    const item = await DeliveryItemModel.findOne({
      _id: params.itemId,
      shopId: params.shopId,
      fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
    })
      .session(session ?? null)
      .lean();

    if (!item) {
      throw new AppError(404, 'PICKUP_ITEM_NOT_FOUND', 'Store pickup item not found.');
    }

    assertPickupItemUnlocked(item);
    await assertBillingPeriodOpenForMonth(
      params.shopId,
      item.deliveryDate.slice(0, 7),
      session
    );

    const currentPickupStatus = resolvePickupItemStatus({
      pickupStatus: item.pickupStatus ?? null,
      status: item.status,
      scheduledQuantityBase: item.scheduledQuantityBase,
      deliveredQuantityBase: item.deliveredQuantityBase,
    });
    if (currentPickupStatus === PICKUP_ITEM_STATUS.PENDING) {
      throw new AppError(
        409,
        'PICKUP_ALREADY_PENDING',
        'This store pickup item is already pending.'
      );
    }

    const now = new Date();
    if (params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE) {
      const eligibility = isUndoEligible({
        item,
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        employeePermissions: params.employeePermissions,
        nowMs: now.getTime(),
      });
      if (!eligibility.canUndo) {
        throw new AppError(
          403,
          'PICKUP_UNDO_NOT_ALLOWED',
          `Employees can only undo their own pickup confirmations within ${DELIVERY_UNDO_WINDOW_MINUTES} minutes.`
        );
      }
    }

    if (
      params.expectedVersion !== undefined &&
      params.expectedVersion !== item.version
    ) {
      throw new AppError(
        409,
        'PICKUP_CONCURRENT_MODIFICATION',
        'This store pickup item was updated by another user. Please refresh and try again.'
      );
    }

    const updated = await DeliveryItemModel.findOneAndUpdate(
      {
        _id: item._id,
        shopId: params.shopId,
        fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
        version: item.version,
        billingLockStatus: DELIVERY_BILLING_LOCK_STATUS.UNLOCKED,
      },
      {
        $set: {
          status: DELIVERY_ITEM_STATUS.PENDING,
          pickupStatus: PICKUP_ITEM_STATUS.PENDING,
          previousPickupStatus: currentPickupStatus,
          deliveredQuantityBase: 0,
          extraQuantityBase: 0,
          actualAmountPaise: 0,
          collectedAt: null,
          collectedBy: null,
          deliveredAt: null,
          deliveredBy: null,
          exceptionCode: null,
          completionReason: null,
          updatedBy: params.actorUserId,
        },
        $inc: { version: 1 },
      },
      { new: true, session: session ?? undefined }
    );

    if (!updated) {
      throw new AppError(
        409,
        'PICKUP_CONCURRENT_MODIFICATION',
        'This store pickup item was modified concurrently. Please refresh and try again.'
      );
    }

    const { derived } = await recalculatePickupStopStatus(
      params.shopId,
      item.deliveryStopId,
      params.actorUserId,
      session
    );

    await DeliveryEventModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: item.deliveryStopId,
          deliveryItemId: item._id,
          customerId: item.customerId,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          eventType: DELIVERY_EVENT_TYPES.PICKUP_UNDONE,
          businessDate: item.deliveryDate,
          previousValues: {
            pickupStatus: currentPickupStatus,
            deliveredQuantityBase: item.deliveredQuantityBase,
            extraQuantityBase: item.extraQuantityBase ?? 0,
          },
          newValues: {
            pickupStatus: PICKUP_ITEM_STATUS.PENDING,
            deliveredQuantityBase: 0,
            extraQuantityBase: 0,
          },
          reason: params.reason?.trim() || null,
          operationId: params.idempotencyKey?.trim() || null,
        },
      ],
      session ? { session } : undefined
    );

    await recordAuditLog({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      action: PICKUP_AUDIT_ACTIONS.PICKUP_UNDONE,
      entityType: 'DeliveryItem',
      entityId: String(item._id),
      metadata: {
        deliveryDate: item.deliveryDate,
        previousStatus: currentPickupStatus,
        pickupStatus: PICKUP_ITEM_STATUS.PENDING,
      },
      session,
    });

    const rawUpdated = updated.toObject
      ? updated.toObject()
      : (updated as unknown as Record<string, unknown>);
    const responseBody = {
      item: serializePickupItem({
        item: rawUpdated as Record<string, unknown>,
        includePricing: params.includePricing,
        actorNameMap: new Map(),
        actorUserId: params.actorUserId,
        actorRole: params.actorRole,
        employeePermissions: params.employeePermissions,
        nowMs: now.getTime(),
      }),
      stopPickupStatus: derived.pickupStatus,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'UNDO_PICKUP',
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody,
      session,
    });

    return responseBody;
  });
}

export interface EmployeeTodayPickupSummary {
  date: string;
  scheduledStopsCount: number;
  scheduledItemsCount: number;
  pendingCount: number;
  collectedCount: number;
  partiallyCollectedCount: number;
  notCollectedCount: number;
  cancelledCount: number;
  handledByEmployeeCount: number;
}

export async function getEmployeeTodayPickupSummary(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  date?: string;
}): Promise<EmployeeTodayPickupSummary> {
  const targetDate = params.date?.trim() || getIstBusinessDateString();
  const actorUserIdStr = String(params.actorUserId);

  const [stopsCount, items] = await Promise.all([
    DeliveryStopModel.countDocuments({
      shopId: params.shopId,
      deliveryDate: targetDate,
      $or: [
        { fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP },
        { hasMixedFulfilment: true },
      ],
    }),
    DeliveryItemModel.find({
      shopId: params.shopId,
      deliveryDate: targetDate,
      fulfilmentMode: FULFILMENT_MODES.STORE_PICKUP,
    })
      .select(
        'status pickupStatus scheduledQuantityBase deliveredQuantityBase collectedBy deliveredBy'
      )
      .lean(),
  ]);

  let pendingCount = 0;
  let collectedCount = 0;
  let partiallyCollectedCount = 0;
  let notCollectedCount = 0;
  let cancelledCount = 0;
  let handledByEmployeeCount = 0;

  for (const item of items) {
    const resolved = resolvePickupItemStatus({
      pickupStatus: item.pickupStatus ?? null,
      status: item.status,
      scheduledQuantityBase: item.scheduledQuantityBase,
      deliveredQuantityBase: item.deliveredQuantityBase,
    });
    if (resolved === PICKUP_ITEM_STATUS.PENDING) pendingCount += 1;
    else if (resolved === PICKUP_ITEM_STATUS.COLLECTED) collectedCount += 1;
    else if (resolved === PICKUP_ITEM_STATUS.PARTIALLY_COLLECTED)
      partiallyCollectedCount += 1;
    else if (resolved === PICKUP_ITEM_STATUS.NOT_COLLECTED)
      notCollectedCount += 1;
    else if (resolved === PICKUP_ITEM_STATUS.CANCELLED) cancelledCount += 1;

    const actorId = item.collectedBy
      ? String(item.collectedBy)
      : item.deliveredBy
        ? String(item.deliveredBy)
        : '';
    if (actorId && actorId === actorUserIdStr && resolved !== PICKUP_ITEM_STATUS.PENDING) {
      handledByEmployeeCount += 1;
    }
  }

  return {
    date: targetDate,
    scheduledStopsCount: stopsCount,
    scheduledItemsCount: items.length,
    pendingCount,
    collectedCount,
    partiallyCollectedCount,
    notCollectedCount,
    cancelledCount,
    handledByEmployeeCount,
  };
}

