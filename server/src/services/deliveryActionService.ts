import mongoose, { type Types } from 'mongoose';
import {
  CANCELLATION_SOURCES,
  DELIVERY_BILLING_LOCK_STATUS,
  DELIVERY_EVENT_TYPES,
  DELIVERY_ITEM_SOURCE_TYPES,
  DELIVERY_ITEM_STATUS,
  DELIVERY_RATE_STATUS,
  DELIVERY_STOP_STATUS,
  DELIVERY_UNDO_WINDOW_MINUTES,
  EMPLOYEE_PROFILE_STATUS,
  FULFILMENT_MODES,
  MAX_DELIVERY_BULK_BATCH_SIZE,
  PLATFORM_MODULES,
  PRODUCT_PRICE_STATUS,
  PRODUCT_STATUS,
  USER_ROLES,
  type DeliveryExceptionReason,
  type DeliveryItemStatus,
  type DeliveryRateStatus,
  type UserRole,
} from '../constants/domain.ts';
import { DeliveryEventModel } from '../models/DeliveryEvent.ts';
import { DeliveryItemModel, type IDeliveryItem } from '../models/DeliveryItem.ts';
import { DeliveryStopModel, type IDeliveryStop } from '../models/DeliveryStop.ts';
import {
  EmployeeProfileModel,
  type IEmployeePermissions,
} from '../models/EmployeeProfile.ts';
import { ProductModel } from '../models/Product.ts';
import { ProductPriceModel } from '../models/ProductPrice.ts';
import { getIstBusinessDateString } from '../utils/dateTime.ts';
import {
  computeStopCompletionMetadata,
  deriveDeliveryStopStatus,
  isTerminalStopStatus,
} from '../utils/deliveryMath.ts';
import { AppError } from '../utils/errors.ts';
import { normalizeEmployeePermissions } from '../utils/permissions.ts';
import {
  calculateLineAmountPaise,
  resolveEffectiveProductPrice,
  validateQuantityBaseForProduct,
} from '../utils/scheduleMath.ts';
import {
  checkIdempotentReplay,
  saveIdempotentResponse,
} from './deliveryIdempotencyService.ts';
import { assertBillingPeriodOpenForMonth } from './financialCoreService.ts';
import { assertShopModuleEntitlement } from './moduleEntitlementService.ts';
import { runCapacityTransaction } from './shopCounterService.ts';
import {
  BUSINESS_NOTIFICATION_EVENTS,
  emitCommittedBusinessEvent,
  emitCommittedBusinessEventsBatch,
  type EnqueueBusinessNotificationInput,
} from './notificationEventService.ts';

function buildStopTerminalNotificationEvent(params: {
  shopId: Types.ObjectId | string;
  stop: Pick<IDeliveryStop, '_id' | 'customerId' | 'deliveryDate' | 'deliveryShift' | 'status'>;
}): EnqueueBusinessNotificationInput | null {
  const { stop } = params;
  const stopId = String(stop._id);
  if (
    stop.status === DELIVERY_STOP_STATUS.DELIVERED ||
    stop.status === DELIVERY_STOP_STATUS.COMPLETED_WITH_EXCEPTIONS
  ) {
    return {
      eventId: `del_stop:${stopId}:done`,
      eventType: BUSINESS_NOTIFICATION_EVENTS.DELIVERY_STOP_COMPLETED,
      shopId: String(params.shopId),
      payload: {
        stopId,
        customerId: String(stop.customerId),
        businessDate: stop.deliveryDate,
        shift: stop.deliveryShift,
      },
    };
  }
  if (stop.status === DELIVERY_STOP_STATUS.NOT_DELIVERED) {
    return {
      eventId: `del_stop:${stopId}:miss`,
      eventType: BUSINESS_NOTIFICATION_EVENTS.DELIVERY_STOP_NOT_DELIVERED,
      shopId: String(params.shopId),
      payload: {
        stopId,
        customerId: String(stop.customerId),
        businessDate: stop.deliveryDate,
        shift: stop.deliveryShift,
      },
    };
  }
  if (stop.status === DELIVERY_STOP_STATUS.CANCELLED) {
    return {
      eventId: `del_stop:${stopId}:cxl`,
      eventType: BUSINESS_NOTIFICATION_EVENTS.DELIVERY_STOP_CANCELLED,
      shopId: String(params.shopId),
      payload: {
        stopId,
        customerId: String(stop.customerId),
        businessDate: stop.deliveryDate,
        shift: stop.deliveryShift,
      },
    };
  }
  return null;
}

interface EmployeeActorContext {
  profileId: Types.ObjectId;
  permissions: IEmployeePermissions;
}

async function resolveEmployeeActorContext(params: {
  shopId: Types.ObjectId | string;
  actorUserId: Types.ObjectId | string;
  session: mongoose.ClientSession | undefined;
}): Promise<EmployeeActorContext> {
  const profile = await EmployeeProfileModel.findOne({
    shopId: params.shopId,
    userId: params.actorUserId,
  })
    .session(params.session ?? null)
    .lean();

  if (!profile || profile.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE) {
    throw new AppError(
      403,
      'EMPLOYEE_INACTIVE',
      'Active employee profile is required to perform delivery actions.'
    );
  }

  return {
    profileId: profile._id,
    permissions: normalizeEmployeePermissions(profile.permissions),
  };
}

function assertEmployeeStopAccess(
  stop: IDeliveryStop,
  ctx: EmployeeActorContext,
  todayIst: string
): void {
  if (String(stop.assignedEmployeeId ?? '') !== String(ctx.profileId)) {
    throw new AppError(
      403,
      'DELIVERY_NOT_ASSIGNED_TO_EMPLOYEE',
      'You can only manage delivery stops assigned to you.'
    );
  }
  if (stop.deliveryDate !== todayIst) {
    throw new AppError(
      403,
      'EMPLOYEE_DATE_RESTRICTED',
      'Employees can only update deliveries for today.'
    );
  }
}

async function recomputeAndSaveStopStatus(params: {
  shopId: Types.ObjectId | string;
  stop: IDeliveryStop;
  actorUserId: Types.ObjectId | string;
  session: mongoose.ClientSession | undefined;
}): Promise<IDeliveryStop> {
  const items = await DeliveryItemModel.find({
    shopId: params.shopId,
    deliveryStopId: params.stop._id,
    fulfilmentMode: { $ne: FULFILMENT_MODES.STORE_PICKUP },
  })
    .select('status')
    .session(params.session ?? null)
    .lean();

  const derivedStatus = deriveDeliveryStopStatus(items.map((i) => i.status));
  const completionMeta = computeStopCompletionMetadata(
    derivedStatus,
    params.actorUserId
  );

  params.stop.status = derivedStatus;
  params.stop.completedAt = completionMeta.completedAt;
  params.stop.completedBy = completionMeta.completedBy
    ? new mongoose.Types.ObjectId(String(completionMeta.completedBy))
    : null;
  params.stop.version += 1;
  await params.stop.save(params.session ? { session: params.session } : undefined);
  return params.stop;
}

export async function completeDeliveryStop(params: {
  shopId: Types.ObjectId | string;
  stopId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  expectedVersion?: number;
  notes?: string | null;
  idempotencyKey?: string;
}) {
  const todayIst = getIstBusinessDateString();
  const payload = {
    stopId: params.stopId,
    expectedVersion: params.expectedVersion ?? null,
    notes: params.notes?.trim() ?? null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'COMPLETE_DELIVERY_STOP',
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) return replay.response;

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.DELIVERY,
      session,
    });

    let empCtx: EmployeeActorContext | null = null;
    if (params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE) {
      empCtx = await resolveEmployeeActorContext({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        session,
      });
      if (!empCtx.permissions.canMarkDelivery) {
        throw new AppError(
          403,
          'PERMISSION_DENIED',
          'You do not have permission to mark deliveries.'
        );
      }
    }

    const stop = await DeliveryStopModel.findOne({
      _id: params.stopId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!stop) {
      throw new AppError(404, 'DELIVERY_STOP_NOT_FOUND', 'Delivery stop not found.');
    }

    if (empCtx) {
      assertEmployeeStopAccess(stop, empCtx, todayIst);
    }

    await assertBillingPeriodOpenForMonth(
      params.shopId,
      stop.deliveryDate.slice(0, 7),
      session,
      'complete delivery stops'
    );

    if (
      params.expectedVersion !== undefined &&
      stop.version !== params.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Delivery stop was modified by someone else. Please refresh and retry.'
      );
    }

    const items = await DeliveryItemModel.find({
      shopId: params.shopId,
      deliveryStopId: stop._id,
    }).session(session ?? null);

    const pendingItems = items.filter(
      (i) => i.status === DELIVERY_ITEM_STATUS.PENDING
    );
    if (pendingItems.length === 0) {
      throw new AppError(
        409,
        'NO_PENDING_ITEMS',
        'No pending delivery items remain on this stop.'
      );
    }

    for (const item of pendingItems) {
      if (item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED) {
        throw new AppError(
          409,
          'DELIVERY_BILLING_LOCKED',
          'Locked billing items cannot be modified.'
        );
      }
      if (
        item.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE ||
        !item.pricePaiseSnapshot
      ) {
        throw new AppError(
          409,
          'RATE_UNAVAILABLE_CANNOT_COMPLETE',
          `Product rate is unavailable for ${item.productNameSnapshot}. Configure an effective rate and reconcile deliveries before completing.`
        );
      }
    }

    const now = new Date();
    const actorObjId = new mongoose.Types.ObjectId(String(params.actorUserId));
    const trimmedNotes = params.notes?.trim() || null;

    for (const item of pendingItems) {
      const previousValues = {
        status: item.status,
        deliveredQuantityBase: item.deliveredQuantityBase,
        actualAmountPaise: item.actualAmountPaise,
      };
      const amount = calculateLineAmountPaise(
        item.scheduledQuantityBase,
        item.pricePaiseSnapshot!,
        item.pricingQuantityBaseSnapshot
      );

      item.status = DELIVERY_ITEM_STATUS.DELIVERED;
      item.deliveredQuantityBase = item.scheduledQuantityBase;
      item.actualAmountPaise = amount;
      item.deliveredAt = now;
      item.deliveredBy = actorObjId;
      if (trimmedNotes !== null) {
        item.notes = trimmedNotes;
      }
      item.version += 1;
      item.updatedBy = actorObjId;
      await item.save(session ? { session } : undefined);

      await DeliveryEventModel.create(
        [
          {
            shopId: params.shopId,
            deliveryStopId: stop._id,
            deliveryItemId: item._id,
            customerId: stop.customerId,
            actorUserId: params.actorUserId,
            actorRole: params.actorRole,
            eventType: DELIVERY_EVENT_TYPES.DELIVERY_MARKED_DELIVERED,
            businessDate: stop.deliveryDate,
            previousValues,
            newValues: {
              status: item.status,
              deliveredQuantityBase: item.deliveredQuantityBase,
              actualAmountPaise: item.actualAmountPaise,
            },
            reason: trimmedNotes ?? 'Marked delivered via stop completion',
            operationId: params.idempotencyKey?.trim() || null,
          },
        ],
        session ? { session } : undefined
      );
    }

    await recomputeAndSaveStopStatus({
      shopId: params.shopId,
      stop,
      actorUserId: params.actorUserId,
      session,
    });

    const result = {
      stopId: String(stop._id),
      stopStatus: stop.status,
      stopVersion: stop.version,
      completedItemsCount: pendingItems.length,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'COMPLETE_DELIVERY_STOP',
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody: result,
      session,
    });

    const notifyEvent = buildStopTerminalNotificationEvent({
      shopId: params.shopId,
      stop,
    });

    return {
      ...result,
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

export async function completeDeliveryItem(params: {
  shopId: Types.ObjectId | string;
  itemId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  deliveredQuantityBase?: number;
  reason?: string;
  notes?: string | null;
  expectedVersion?: number;
  idempotencyKey?: string;
}) {
  const todayIst = getIstBusinessDateString();
  const payload = {
    itemId: params.itemId,
    deliveredQuantityBase: params.deliveredQuantityBase ?? null,
    reason: params.reason?.trim() ?? null,
    notes: params.notes?.trim() ?? null,
    expectedVersion: params.expectedVersion ?? null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'COMPLETE_DELIVERY_ITEM',
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) return replay.response;

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.DELIVERY,
      session,
    });

    let empCtx: EmployeeActorContext | null = null;
    if (params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE) {
      empCtx = await resolveEmployeeActorContext({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        session,
      });
      if (!empCtx.permissions.canMarkDelivery) {
        throw new AppError(
          403,
          'PERMISSION_DENIED',
          'You do not have permission to mark deliveries.'
        );
      }
    }

    const item = await DeliveryItemModel.findOne({
      _id: params.itemId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!item) {
      throw new AppError(404, 'DELIVERY_ITEM_NOT_FOUND', 'Delivery item not found.');
    }

    const stop = await DeliveryStopModel.findOne({
      _id: item.deliveryStopId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!stop) {
      throw new AppError(404, 'DELIVERY_STOP_NOT_FOUND', 'Delivery stop not found.');
    }

    if (empCtx) {
      assertEmployeeStopAccess(stop, empCtx, todayIst);
    }

    await assertBillingPeriodOpenForMonth(
      params.shopId,
      stop.deliveryDate.slice(0, 7),
      session,
      'complete delivery items'
    );

    if (item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED) {
      throw new AppError(
        409,
        'DELIVERY_BILLING_LOCKED',
        'Locked billing items cannot be modified.'
      );
    }
    if (
      params.expectedVersion !== undefined &&
      item.version !== params.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Delivery item was modified by someone else. Please refresh and retry.'
      );
    }
    if (item.status !== DELIVERY_ITEM_STATUS.PENDING) {
      throw new AppError(
        409,
        'ITEM_NOT_PENDING',
        'Only pending delivery items can be marked delivered.'
      );
    }
    if (
      item.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE ||
      !item.pricePaiseSnapshot
    ) {
      throw new AppError(
        409,
        'RATE_UNAVAILABLE_CANNOT_COMPLETE',
        `Product rate is unavailable for ${item.productNameSnapshot}. Configure an effective rate and reconcile deliveries before completing.`
      );
    }

    const targetQty = params.deliveredQuantityBase ?? item.scheduledQuantityBase;
    const isQuantityAdjusted = targetQty !== item.scheduledQuantityBase;

    if (isQuantityAdjusted) {
      if (empCtx && !empCtx.permissions.canUpdateDeliveredQuantity) {
        throw new AppError(
          403,
          'PERMISSION_DENIED',
          'You do not have permission to adjust delivered quantity.'
        );
      }
      if (!params.reason?.trim() || params.reason.trim().length < 2) {
        throw new AppError(
          400,
          'REASON_REQUIRED',
          'Please provide a reason when delivered quantity differs from scheduled quantity.'
        );
      }
      const product = await ProductModel.findOne({
        _id: item.productId,
        shopId: params.shopId,
      })
        .session(session ?? null)
        .lean();
      if (!product) {
        throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
      }
      validateQuantityBaseForProduct(targetQty, product);
    }

    const previousValues = {
      status: item.status,
      scheduledQuantityBase: item.scheduledQuantityBase,
      deliveredQuantityBase: item.deliveredQuantityBase,
      actualAmountPaise: item.actualAmountPaise,
    };

    const actualAmountPaise = calculateLineAmountPaise(
      targetQty,
      item.pricePaiseSnapshot!,
      item.pricingQuantityBaseSnapshot
    );
    const now = new Date();
    const actorObjId = new mongoose.Types.ObjectId(String(params.actorUserId));

    item.status = DELIVERY_ITEM_STATUS.DELIVERED;
    item.deliveredQuantityBase = targetQty;
    item.actualAmountPaise = actualAmountPaise;
    item.completionReason = params.reason?.trim() || null;
    if (params.notes !== undefined) {
      item.notes = params.notes?.trim() || null;
    }
    item.deliveredAt = now;
    item.deliveredBy = actorObjId;
    item.version += 1;
    item.updatedBy = actorObjId;
    await item.save(session ? { session } : undefined);

    await DeliveryEventModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: stop._id,
          deliveryItemId: item._id,
          customerId: stop.customerId,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          eventType: isQuantityAdjusted
            ? DELIVERY_EVENT_TYPES.DELIVERY_QUANTITY_ADJUSTED
            : DELIVERY_EVENT_TYPES.DELIVERY_MARKED_DELIVERED,
          businessDate: stop.deliveryDate,
          previousValues,
          newValues: {
            status: item.status,
            deliveredQuantityBase: item.deliveredQuantityBase,
            actualAmountPaise: item.actualAmountPaise,
          },
          reason:
            params.reason?.trim() ||
            (isQuantityAdjusted ? 'Delivered quantity adjusted' : 'Marked delivered'),
          operationId: params.idempotencyKey?.trim() || null,
        },
      ],
      session ? { session } : undefined
    );

    await recomputeAndSaveStopStatus({
      shopId: params.shopId,
      stop,
      actorUserId: params.actorUserId,
      session,
    });

    const result = {
      itemId: String(item._id),
      itemStatus: item.status,
      itemVersion: item.version,
      deliveredQuantityBase: item.deliveredQuantityBase,
      stopId: String(stop._id),
      stopStatus: stop.status,
      stopVersion: stop.version,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'COMPLETE_DELIVERY_ITEM',
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody: result,
      session,
    });

    const notifyEvent = buildStopTerminalNotificationEvent({
      shopId: params.shopId,
      stop,
    });

    return {
      ...result,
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

export async function markDeliveryItemNotDelivered(params: {
  shopId: Types.ObjectId | string;
  itemId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  exceptionCode: DeliveryExceptionReason;
  reason?: string;
  notes?: string | null;
  expectedVersion?: number;
  idempotencyKey?: string;
}) {
  const todayIst = getIstBusinessDateString();
  const payload = {
    itemId: params.itemId,
    exceptionCode: params.exceptionCode,
    reason: params.reason?.trim() ?? null,
    notes: params.notes?.trim() ?? null,
    expectedVersion: params.expectedVersion ?? null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'MARK_DELIVERY_ITEM_NOT_DELIVERED',
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) return replay.response;

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.DELIVERY,
      session,
    });

    let empCtx: EmployeeActorContext | null = null;
    if (params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE) {
      empCtx = await resolveEmployeeActorContext({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        session,
      });
      if (
        !empCtx.permissions.canMarkDelivery &&
        !empCtx.permissions.canRecordCustomerCancellation
      ) {
        throw new AppError(
          403,
          'PERMISSION_DENIED',
          'You do not have permission to mark delivery exceptions.'
        );
      }
    }

    const item = await DeliveryItemModel.findOne({
      _id: params.itemId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!item) {
      throw new AppError(404, 'DELIVERY_ITEM_NOT_FOUND', 'Delivery item not found.');
    }

    const stop = await DeliveryStopModel.findOne({
      _id: item.deliveryStopId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!stop) {
      throw new AppError(404, 'DELIVERY_STOP_NOT_FOUND', 'Delivery stop not found.');
    }

    if (empCtx) {
      assertEmployeeStopAccess(stop, empCtx, todayIst);
    }

    await assertBillingPeriodOpenForMonth(
      params.shopId,
      stop.deliveryDate.slice(0, 7),
      session,
      'update delivery items'
    );

    if (item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED) {
      throw new AppError(
        409,
        'DELIVERY_BILLING_LOCKED',
        'Locked billing items cannot be modified.'
      );
    }
    if (
      params.expectedVersion !== undefined &&
      item.version !== params.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Delivery item was modified by someone else. Please refresh and retry.'
      );
    }
    if (item.status !== DELIVERY_ITEM_STATUS.PENDING) {
      throw new AppError(
        409,
        'ITEM_NOT_PENDING',
        'Only pending delivery items can be marked not delivered.'
      );
    }

    const previousValues = {
      status: item.status,
      deliveredQuantityBase: item.deliveredQuantityBase,
      actualAmountPaise: item.actualAmountPaise,
    };

    const now = new Date();
    const actorObjId = new mongoose.Types.ObjectId(String(params.actorUserId));

    item.status = DELIVERY_ITEM_STATUS.NOT_DELIVERED;
    item.deliveredQuantityBase = 0;
    item.actualAmountPaise = 0;
    item.exceptionCode = params.exceptionCode;
    item.completionReason = params.reason?.trim() || params.exceptionCode;
    if (params.notes !== undefined) {
      item.notes = params.notes?.trim() || null;
    }
    item.deliveredAt = now;
    item.deliveredBy = actorObjId;
    item.version += 1;
    item.updatedBy = actorObjId;
    await item.save(session ? { session } : undefined);

    await DeliveryEventModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: stop._id,
          deliveryItemId: item._id,
          customerId: stop.customerId,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          eventType: DELIVERY_EVENT_TYPES.DELIVERY_NOT_COMPLETED,
          businessDate: stop.deliveryDate,
          previousValues,
          newValues: {
            status: item.status,
            exceptionCode: item.exceptionCode,
            deliveredQuantityBase: 0,
            actualAmountPaise: 0,
          },
          reason: item.completionReason,
          operationId: params.idempotencyKey?.trim() || null,
        },
      ],
      session ? { session } : undefined
    );

    await recomputeAndSaveStopStatus({
      shopId: params.shopId,
      stop,
      actorUserId: params.actorUserId,
      session,
    });

    const result = {
      itemId: String(item._id),
      itemStatus: item.status,
      itemVersion: item.version,
      stopId: String(stop._id),
      stopStatus: stop.status,
      stopVersion: stop.version,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'MARK_DELIVERY_ITEM_NOT_DELIVERED',
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody: result,
      session,
    });

    const notifyEvent = buildStopTerminalNotificationEvent({
      shopId: params.shopId,
      stop,
    });

    return {
      ...result,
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

export async function cancelDeliveryItem(params: {
  shopId: Types.ObjectId | string;
  itemId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  reason: string;
  exceptionCode?: DeliveryExceptionReason;
  notes?: string | null;
  expectedVersion?: number;
  idempotencyKey?: string;
}) {
  const todayIst = getIstBusinessDateString();
  const payload = {
    itemId: params.itemId,
    reason: params.reason.trim(),
    exceptionCode: params.exceptionCode ?? 'CUSTOMER_REQUESTED_SKIP',
    notes: params.notes?.trim() ?? null,
    expectedVersion: params.expectedVersion ?? null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CANCEL_DELIVERY_ITEM',
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) return replay.response;

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.DELIVERY,
      session,
    });

    let empCtx: EmployeeActorContext | null = null;
    if (params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE) {
      empCtx = await resolveEmployeeActorContext({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        session,
      });
      if (!empCtx.permissions.canRecordCustomerCancellation) {
        throw new AppError(
          403,
          'PERMISSION_DENIED',
          'You do not have permission to record customer cancellations.'
        );
      }
    }

    const item = await DeliveryItemModel.findOne({
      _id: params.itemId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!item) {
      throw new AppError(404, 'DELIVERY_ITEM_NOT_FOUND', 'Delivery item not found.');
    }

    const stop = await DeliveryStopModel.findOne({
      _id: item.deliveryStopId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!stop) {
      throw new AppError(404, 'DELIVERY_STOP_NOT_FOUND', 'Delivery stop not found.');
    }

    if (empCtx) {
      assertEmployeeStopAccess(stop, empCtx, todayIst);
    }

    await assertBillingPeriodOpenForMonth(
      params.shopId,
      stop.deliveryDate.slice(0, 7),
      session,
      'cancel delivery items'
    );

    if (item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED) {
      throw new AppError(
        409,
        'DELIVERY_BILLING_LOCKED',
        'Locked billing items cannot be modified.'
      );
    }
    if (
      params.expectedVersion !== undefined &&
      item.version !== params.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Delivery item was modified by someone else. Please refresh and retry.'
      );
    }
    if (item.status !== DELIVERY_ITEM_STATUS.PENDING) {
      throw new AppError(
        409,
        'ITEM_NOT_PENDING',
        'Only pending delivery items can be cancelled.'
      );
    }

    const previousValues = {
      status: item.status,
      deliveredQuantityBase: item.deliveredQuantityBase,
      actualAmountPaise: item.actualAmountPaise,
    };

    const now = new Date();
    const actorObjId = new mongoose.Types.ObjectId(String(params.actorUserId));

    item.status = DELIVERY_ITEM_STATUS.CANCELLED;
    item.deliveredQuantityBase = 0;
    item.actualAmountPaise = 0;
    item.exceptionCode = params.exceptionCode ?? 'CUSTOMER_REQUESTED_SKIP';
    item.completionReason = params.reason.trim();
    item.cancellationSource =
      params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE ||
      item.exceptionCode === 'CUSTOMER_REQUESTED_SKIP'
        ? CANCELLATION_SOURCES.CUSTOMER_MANUAL
        : CANCELLATION_SOURCES.SHOP_MANUAL;
    item.cancelledByExceptionId = null;
    item.cancelledByExceptionType = null;
    if (params.notes !== undefined) {
      item.notes = params.notes?.trim() || null;
    }
    item.deliveredAt = now;
    item.deliveredBy = actorObjId;
    item.version += 1;
    item.updatedBy = actorObjId;
    await item.save(session ? { session } : undefined);

    await DeliveryEventModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: stop._id,
          deliveryItemId: item._id,
          customerId: stop.customerId,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          eventType: DELIVERY_EVENT_TYPES.DELIVERY_CANCELLED,
          businessDate: stop.deliveryDate,
          previousValues,
          newValues: {
            status: item.status,
            exceptionCode: item.exceptionCode,
            deliveredQuantityBase: 0,
            actualAmountPaise: 0,
          },
          reason: item.completionReason,
          operationId: params.idempotencyKey?.trim() || null,
        },
      ],
      session ? { session } : undefined
    );

    await recomputeAndSaveStopStatus({
      shopId: params.shopId,
      stop,
      actorUserId: params.actorUserId,
      session,
    });

    const result = {
      itemId: String(item._id),
      itemStatus: item.status,
      itemVersion: item.version,
      stopId: String(stop._id),
      stopStatus: stop.status,
      stopVersion: stop.version,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CANCEL_DELIVERY_ITEM',
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody: result,
      session,
    });

    const notifyEvent = buildStopTerminalNotificationEvent({
      shopId: params.shopId,
      stop,
    });

    return {
      ...result,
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

export async function addExtraDeliveryItem(params: {
  shopId: Types.ObjectId | string;
  stopId: string;
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  productId: string;
  quantityBase: number;
  markDelivered: boolean;
  notes?: string | null;
  reason?: string;
  expectedStopVersion?: number;
  operationId: string;
}) {
  const todayIst = getIstBusinessDateString();
  const payload = {
    stopId: params.stopId,
    productId: params.productId,
    quantityBase: params.quantityBase,
    markDelivered: params.markDelivered,
    notes: params.notes?.trim() ?? null,
    reason: params.reason?.trim() ?? null,
    expectedStopVersion: params.expectedStopVersion ?? null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'ADD_EXTRA_DELIVERY_ITEM',
      idempotencyKey: params.operationId,
      payload,
      session,
    });
    if (replay.replayed) return replay.response;

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.DELIVERY,
      session,
    });

    let empCtx: EmployeeActorContext | null = null;
    if (params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE) {
      empCtx = await resolveEmployeeActorContext({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        session,
      });
      if (!empCtx.permissions.canAddExtraDeliveryItems) {
        throw new AppError(
          403,
          'PERMISSION_DENIED',
          'You do not have permission to add extra delivery items.'
        );
      }
      if (params.markDelivered && !empCtx.permissions.canMarkDelivery) {
        throw new AppError(
          403,
          'PERMISSION_DENIED',
          'You do not have permission to mark extra items as delivered.'
        );
      }
    }

    const stop = await DeliveryStopModel.findOne({
      _id: params.stopId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!stop) {
      throw new AppError(404, 'DELIVERY_STOP_NOT_FOUND', 'Delivery stop not found.');
    }

    if (empCtx) {
      assertEmployeeStopAccess(stop, empCtx, todayIst);
    }

    await assertBillingPeriodOpenForMonth(
      params.shopId,
      stop.deliveryDate.slice(0, 7),
      session,
      'add extra delivery items'
    );

    if (
      params.expectedStopVersion !== undefined &&
      stop.version !== params.expectedStopVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Delivery stop was modified by someone else. Please refresh and retry.'
      );
    }

    const product = await ProductModel.findOne({
      _id: params.productId,
      shopId: params.shopId,
    })
      .session(session ?? null)
      .lean();
    if (!product || product.status !== PRODUCT_STATUS.ACTIVE) {
      throw new AppError(
        400,
        'PRODUCT_INACTIVE_OR_NOT_FOUND',
        'Active product not found for this shop.'
      );
    }

    validateQuantityBaseForProduct(params.quantityBase, product);

    const prices = await ProductPriceModel.find({
      shopId: params.shopId,
      productId: product._id,
      status: PRODUCT_PRICE_STATUS.ACTIVE,
    })
      .sort({ effectiveFromDate: 1 })
      .session(session ?? null)
      .lean();

    const effectivePrice = resolveEffectiveProductPrice(prices, stop.deliveryDate);
    let productPriceId: Types.ObjectId | null = null;
    let pricePaiseSnapshot: number | null = null;
    let pricingQuantityBaseSnapshot = product.pricingQuantityBase;
    let rateStatus: DeliveryRateStatus = DELIVERY_RATE_STATUS.RATE_UNAVAILABLE;
    let estimatedAmountPaise: number | null = null;

    if (effectivePrice) {
      productPriceId = effectivePrice._id;
      pricePaiseSnapshot = effectivePrice.pricePaise;
      pricingQuantityBaseSnapshot = effectivePrice.pricingQuantityBase;
      rateStatus = DELIVERY_RATE_STATUS.RESOLVED;
      estimatedAmountPaise = calculateLineAmountPaise(
        params.quantityBase,
        effectivePrice.pricePaise,
        effectivePrice.pricingQuantityBase
      );
    } else if (params.markDelivered) {
      throw new AppError(
        409,
        'RATE_UNAVAILABLE_CANNOT_COMPLETE',
        `Product rate is unavailable for ${product.name} on ${stop.deliveryDate}. Configure an effective rate before completing.`
      );
    }

    const now = new Date();
    const actorObjId = new mongoose.Types.ObjectId(String(params.actorUserId));
    const status = params.markDelivered
      ? DELIVERY_ITEM_STATUS.DELIVERED
      : DELIVERY_ITEM_STATUS.PENDING;

    const createdItems = await DeliveryItemModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: stop._id,
          customerId: stop.customerId,
          deliveryDate: stop.deliveryDate,
          deliveryShift: stop.deliveryShift,
          productId: product._id,
          customerSubscriptionId: null,
          subscriptionRevisionId: null,
          productPriceId,
          sourceType: DELIVERY_ITEM_SOURCE_TYPES.EXTRA_ORDER,
          occurrenceKey: `EXTRA:${params.operationId}`,
          operationId: params.operationId,
          productNameSnapshot: product.name,
          baseUnitSnapshot: product.baseUnit,
          displayUnitSnapshot: product.displayUnit,
          scheduledQuantityBase: params.quantityBase,
          deliveredQuantityBase: params.markDelivered ? params.quantityBase : 0,
          pricingModeSnapshot: 'STANDARD_RATE',
          pricePaiseSnapshot,
          pricingQuantityBaseSnapshot,
          rateStatus,
          estimatedAmountPaise,
          actualAmountPaise:
            params.markDelivered && estimatedAmountPaise !== null
              ? estimatedAmountPaise
              : 0,
          status,
          completionReason: params.reason?.trim() || null,
          notes: params.notes?.trim() || null,
          version: 1,
          deliveredAt: params.markDelivered ? now : null,
          deliveredBy: params.markDelivered ? actorObjId : null,
          createdBy: actorObjId,
          updatedBy: actorObjId,
        },
      ],
      session ? { session } : undefined
    );
    const createdItem = Array.isArray(createdItems) ? createdItems[0] : createdItems;

    await DeliveryEventModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: stop._id,
          deliveryItemId: createdItem._id,
          customerId: stop.customerId,
          actorUserId: params.actorUserId,
          actorRole: params.actorRole,
          eventType: DELIVERY_EVENT_TYPES.DELIVERY_ITEM_ADDED,
          businessDate: stop.deliveryDate,
          previousValues: null,
          newValues: {
            sourceType: createdItem.sourceType,
            productName: createdItem.productNameSnapshot,
            scheduledQuantityBase: createdItem.scheduledQuantityBase,
            status: createdItem.status,
            estimatedAmountPaise: createdItem.estimatedAmountPaise,
          },
          reason: params.reason?.trim() || 'Extra ad-hoc item added to delivery stop',
          operationId: params.operationId,
        },
      ],
      session ? { session } : undefined
    );

    await recomputeAndSaveStopStatus({
      shopId: params.shopId,
      stop,
      actorUserId: params.actorUserId,
      session,
    });

    const result = {
      itemId: String(createdItem._id),
      itemStatus: createdItem.status,
      stopId: String(stop._id),
      stopStatus: stop.status,
      stopVersion: stop.version,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'ADD_EXTRA_DELIVERY_ITEM',
      idempotencyKey: params.operationId,
      payload,
      payloadHash: replay.payloadHash,
      responseStatusCode: 201,
      responseBody: result,
      session,
    });

    return result;
  });
}

export async function undoEmployeeDeliveryItem(params: {
  shopId: Types.ObjectId | string;
  itemId: string;
  actorUserId: Types.ObjectId | string;
  reason?: string;
  expectedVersion?: number;
  idempotencyKey?: string;
}) {
  const todayIst = getIstBusinessDateString();
  const payload = {
    itemId: params.itemId,
    reason: params.reason?.trim() ?? null,
    expectedVersion: params.expectedVersion ?? null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'UNDO_EMPLOYEE_DELIVERY_ITEM',
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) return replay.response;

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.DELIVERY,
      session,
    });

    const empCtx = await resolveEmployeeActorContext({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      session,
    });
    if (!empCtx.permissions.canUndoOwnDelivery) {
      throw new AppError(
        403,
        'PERMISSION_DENIED',
        'You do not have permission to undo deliveries.'
      );
    }

    const item = await DeliveryItemModel.findOne({
      _id: params.itemId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!item) {
      throw new AppError(404, 'DELIVERY_ITEM_NOT_FOUND', 'Delivery item not found.');
    }

    const stop = await DeliveryStopModel.findOne({
      _id: item.deliveryStopId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!stop) {
      throw new AppError(404, 'DELIVERY_STOP_NOT_FOUND', 'Delivery stop not found.');
    }

    assertEmployeeStopAccess(stop, empCtx, todayIst);

    await assertBillingPeriodOpenForMonth(
      params.shopId,
      stop.deliveryDate.slice(0, 7),
      session,
      'undo a delivery item'
    );

    if (item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED) {
      throw new AppError(
        409,
        'DELIVERY_BILLING_LOCKED',
        'Locked billing items cannot be undone.'
      );
    }
    if (
      params.expectedVersion !== undefined &&
      item.version !== params.expectedVersion
    ) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Delivery item was modified by someone else. Please refresh and retry.'
      );
    }
    if (item.status === DELIVERY_ITEM_STATUS.PENDING) {
      throw new AppError(
        409,
        'ITEM_ALREADY_PENDING',
        'Pending delivery items do not need to be undone.'
      );
    }
    if (String(item.deliveredBy ?? '') !== String(params.actorUserId)) {
      throw new AppError(
        403,
        'UNDO_OWN_DELIVERY_ONLY',
        'You can only undo deliveries that you recorded yourself.'
      );
    }
    if (
      !item.deliveredAt ||
      Date.now() - item.deliveredAt.getTime() >
        DELIVERY_UNDO_WINDOW_MINUTES * 60 * 1000
    ) {
      throw new AppError(
        409,
        'UNDO_WINDOW_EXPIRED',
        `Undo window of ${DELIVERY_UNDO_WINDOW_MINUTES} minutes has expired. Contact the shop owner for corrections.`
      );
    }

    const previousValues = {
      status: item.status,
      deliveredQuantityBase: item.deliveredQuantityBase,
      actualAmountPaise: item.actualAmountPaise,
      exceptionCode: item.exceptionCode ?? null,
    };

    const actorObjId = new mongoose.Types.ObjectId(String(params.actorUserId));
    item.status = DELIVERY_ITEM_STATUS.PENDING;
    item.deliveredQuantityBase = 0;
    item.actualAmountPaise = 0;
    item.exceptionCode = null;
    item.completionReason = null;
    item.cancellationSource = null;
    item.cancelledByExceptionId = null;
    item.cancelledByExceptionType = null;
    item.deliveredAt = null;
    item.deliveredBy = null;
    item.version += 1;
    item.updatedBy = actorObjId;
    await item.save(session ? { session } : undefined);

    await DeliveryEventModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: stop._id,
          deliveryItemId: item._id,
          customerId: stop.customerId,
          actorUserId: params.actorUserId,
          actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
          eventType: DELIVERY_EVENT_TYPES.DELIVERY_UNDONE,
          businessDate: stop.deliveryDate,
          previousValues,
          newValues: {
            status: item.status,
            deliveredQuantityBase: 0,
            actualAmountPaise: 0,
          },
          reason: params.reason?.trim() || 'Employee undid recent delivery action',
          operationId: params.idempotencyKey?.trim() || null,
        },
      ],
      session ? { session } : undefined
    );

    await recomputeAndSaveStopStatus({
      shopId: params.shopId,
      stop,
      actorUserId: params.actorUserId,
      session,
    });

    const result = {
      itemId: String(item._id),
      itemStatus: item.status,
      itemVersion: item.version,
      stopId: String(stop._id),
      stopStatus: stop.status,
      stopVersion: stop.version,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'UNDO_EMPLOYEE_DELIVERY_ITEM',
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody: result,
      session,
    });

    return result;
  });
}

export async function correctDeliveryItem(params: {
  shopId: Types.ObjectId | string;
  itemId: string;
  actorUserId: Types.ObjectId | string;
  status: DeliveryItemStatus;
  deliveredQuantityBase?: number;
  exceptionCode?: DeliveryExceptionReason | null;
  reason: string;
  notes?: string | null;
  expectedVersion: number;
  idempotencyKey?: string;
}) {
  const payload = {
    itemId: params.itemId,
    status: params.status,
    deliveredQuantityBase: params.deliveredQuantityBase ?? null,
    exceptionCode: params.exceptionCode ?? null,
    reason: params.reason.trim(),
    notes: params.notes?.trim() ?? null,
    expectedVersion: params.expectedVersion,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CORRECT_DELIVERY_ITEM',
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) return replay.response;

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.DELIVERY,
      session,
    });

    const item = await DeliveryItemModel.findOne({
      _id: params.itemId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!item) {
      throw new AppError(404, 'DELIVERY_ITEM_NOT_FOUND', 'Delivery item not found.');
    }

    const stop = await DeliveryStopModel.findOne({
      _id: item.deliveryStopId,
      shopId: params.shopId,
    }).session(session ?? null);
    if (!stop) {
      throw new AppError(404, 'DELIVERY_STOP_NOT_FOUND', 'Delivery stop not found.');
    }

    await assertBillingPeriodOpenForMonth(
      params.shopId,
      stop.deliveryDate.slice(0, 7),
      session,
      'correct delivery items'
    );

    if (item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED) {
      throw new AppError(
        409,
        'DELIVERY_BILLING_LOCKED',
        'Locked billing items cannot be corrected.'
      );
    }
    if (item.version !== params.expectedVersion) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Delivery item was modified by someone else. Please refresh and retry.'
      );
    }

    const previousValues = {
      status: item.status,
      deliveredQuantityBase: item.deliveredQuantityBase,
      actualAmountPaise: item.actualAmountPaise,
      exceptionCode: item.exceptionCode ?? null,
      completionReason: item.completionReason ?? null,
    };

    const now = new Date();
    const actorObjId = new mongoose.Types.ObjectId(String(params.actorUserId));

    if (params.status === DELIVERY_ITEM_STATUS.DELIVERED) {
      if (
        item.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE ||
        !item.pricePaiseSnapshot
      ) {
        throw new AppError(
          409,
          'RATE_UNAVAILABLE_CANNOT_COMPLETE',
          `Product rate is unavailable for ${item.productNameSnapshot}. Reconcile or configure a rate before marking delivered.`
        );
      }

      const targetQty =
        params.deliveredQuantityBase !== undefined &&
        params.deliveredQuantityBase > 0
          ? params.deliveredQuantityBase
          : item.deliveredQuantityBase > 0
          ? item.deliveredQuantityBase
          : item.scheduledQuantityBase;

      const product = await ProductModel.findOne({
        _id: item.productId,
        shopId: params.shopId,
      })
        .session(session ?? null)
        .lean();
      if (!product) {
        throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
      }
      validateQuantityBaseForProduct(targetQty, product);

      item.status = DELIVERY_ITEM_STATUS.DELIVERED;
      item.deliveredQuantityBase = targetQty;
      item.actualAmountPaise = calculateLineAmountPaise(
        targetQty,
        item.pricePaiseSnapshot,
        item.pricingQuantityBaseSnapshot
      );
      item.exceptionCode = null;
      item.completionReason = params.reason.trim();
      item.cancellationSource = null;
      item.cancelledByExceptionId = null;
      item.cancelledByExceptionType = null;
      item.deliveredAt = item.deliveredAt ?? now;
      item.deliveredBy = item.deliveredBy ?? actorObjId;
    } else if (params.status === DELIVERY_ITEM_STATUS.NOT_DELIVERED) {
      item.status = DELIVERY_ITEM_STATUS.NOT_DELIVERED;
      item.deliveredQuantityBase = 0;
      item.actualAmountPaise = 0;
      item.exceptionCode = params.exceptionCode ?? 'OTHER';
      item.completionReason = params.reason.trim();
      item.cancellationSource = null;
      item.cancelledByExceptionId = null;
      item.cancelledByExceptionType = null;
      item.deliveredAt = now;
      item.deliveredBy = actorObjId;
    } else if (params.status === DELIVERY_ITEM_STATUS.CANCELLED) {
      item.status = DELIVERY_ITEM_STATUS.CANCELLED;
      item.deliveredQuantityBase = 0;
      item.actualAmountPaise = 0;
      item.exceptionCode = params.exceptionCode ?? 'CUSTOMER_REQUESTED_SKIP';
      item.completionReason = params.reason.trim();
      item.cancellationSource =
        item.exceptionCode === 'CUSTOMER_REQUESTED_SKIP'
          ? CANCELLATION_SOURCES.CUSTOMER_MANUAL
          : CANCELLATION_SOURCES.SHOP_MANUAL;
      item.cancelledByExceptionId = null;
      item.cancelledByExceptionType = null;
      item.deliveredAt = now;
      item.deliveredBy = actorObjId;
    } else {
      item.status = DELIVERY_ITEM_STATUS.PENDING;
      item.deliveredQuantityBase = 0;
      item.actualAmountPaise = 0;
      item.exceptionCode = null;
      item.completionReason = params.reason.trim();
      item.cancellationSource = null;
      item.cancelledByExceptionId = null;
      item.cancelledByExceptionType = null;
      item.deliveredAt = null;
      item.deliveredBy = null;
    }

    if (params.notes !== undefined) {
      item.notes = params.notes?.trim() || null;
    }
    item.version += 1;
    item.updatedBy = actorObjId;
    await item.save(session ? { session } : undefined);

    await DeliveryEventModel.create(
      [
        {
          shopId: params.shopId,
          deliveryStopId: stop._id,
          deliveryItemId: item._id,
          customerId: stop.customerId,
          actorUserId: params.actorUserId,
          actorRole: USER_ROLES.SHOP_OWNER,
          eventType: DELIVERY_EVENT_TYPES.DELIVERY_CORRECTED,
          businessDate: stop.deliveryDate,
          previousValues,
          newValues: {
            status: item.status,
            deliveredQuantityBase: item.deliveredQuantityBase,
            actualAmountPaise: item.actualAmountPaise,
            exceptionCode: item.exceptionCode ?? null,
          },
          reason: params.reason.trim(),
          operationId: params.idempotencyKey?.trim() || null,
        },
      ],
      session ? { session } : undefined
    );

    await recomputeAndSaveStopStatus({
      shopId: params.shopId,
      stop,
      actorUserId: params.actorUserId,
      session,
    });

    const result = {
      itemId: String(item._id),
      itemStatus: item.status,
      itemVersion: item.version,
      deliveredQuantityBase: item.deliveredQuantityBase,
      actualAmountPaise: item.actualAmountPaise,
      stopId: String(stop._id),
      stopStatus: stop.status,
      stopVersion: stop.version,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'CORRECT_DELIVERY_ITEM',
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody: result,
      session,
    });

    return result;
  });
}

export async function reassignDeliveryStops(params: {
  shopId: Types.ObjectId | string;
  stopIds: string[];
  assignedEmployeeId: string | null;
  actorUserId: Types.ObjectId | string;
  reason?: string;
  idempotencyKey?: string;
}) {
  const uniqueStopIds = Array.from(new Set(params.stopIds));
  if (
    uniqueStopIds.length === 0 ||
    uniqueStopIds.length > MAX_DELIVERY_BULK_BATCH_SIZE
  ) {
    throw new AppError(
      400,
      'INVALID_REASSIGN_BATCH',
      `Select between 1 and ${MAX_DELIVERY_BULK_BATCH_SIZE} stops to reassign.`
    );
  }

  const payload = {
    stopIds: [...uniqueStopIds].sort(),
    assignedEmployeeId: params.assignedEmployeeId ?? null,
    reason: params.reason?.trim() ?? null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'REASSIGN_DELIVERY_STOPS',
      idempotencyKey: params.idempotencyKey,
      payload,
      session,
    });
    if (replay.replayed) return replay.response;

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.DELIVERY,
      session,
    });

    let targetEmployeeObjId: Types.ObjectId | null = null;
    if (params.assignedEmployeeId) {
      const targetEmp = await EmployeeProfileModel.findOne({
        _id: params.assignedEmployeeId,
        shopId: params.shopId,
        status: EMPLOYEE_PROFILE_STATUS.ACTIVE,
      })
        .session(session ?? null)
        .lean();
      if (!targetEmp) {
        throw new AppError(
          400,
          'INVALID_TARGET_EMPLOYEE',
          'Target delivery employee must be active and belong to your shop.'
        );
      }
      targetEmployeeObjId = targetEmp._id;
    }

    const checkedMonths = new Set<string>();
    const removedProfileIds = new Set<string>();
    let updatedCount = 0;
    for (const stopId of uniqueStopIds) {
      const stop = await DeliveryStopModel.findOne({
        _id: stopId,
        shopId: params.shopId,
      }).session(session ?? null);
      if (!stop) {
        throw new AppError(404, 'DELIVERY_STOP_NOT_FOUND', 'Delivery stop not found.');
      }
      if (isTerminalStopStatus(stop.status)) {
        throw new AppError(
          409,
          'STOP_ALREADY_FINALIZED',
          `Completed or finalized delivery stop for ${stop.customerNameSnapshot} cannot be reassigned.`
        );
      }

      const stopMonth = stop.deliveryDate.slice(0, 7);
      if (!checkedMonths.has(stopMonth)) {
        await assertBillingPeriodOpenForMonth(
          params.shopId,
          stopMonth,
          session,
          'reassign a delivery stop'
        );
        checkedMonths.add(stopMonth);
      }

      const previousEmployeeId = stop.assignedEmployeeId
        ? String(stop.assignedEmployeeId)
        : null;
      const nextEmployeeId = targetEmployeeObjId
        ? String(targetEmployeeObjId)
        : null;

      if (previousEmployeeId === nextEmployeeId) continue;

      if (previousEmployeeId) {
        removedProfileIds.add(previousEmployeeId);
      }
      stop.assignedEmployeeId = targetEmployeeObjId;
      stop.version += 1;
      await stop.save(session ? { session } : undefined);
      updatedCount += 1;

      await DeliveryEventModel.create(
        [
          {
            shopId: params.shopId,
            deliveryStopId: stop._id,
            deliveryItemId: null,
            customerId: stop.customerId,
            actorUserId: params.actorUserId,
            actorRole: USER_ROLES.SHOP_OWNER,
            eventType: DELIVERY_EVENT_TYPES.DELIVERY_REASSIGNED,
            businessDate: stop.deliveryDate,
            previousValues: { assignedEmployeeId: previousEmployeeId },
            newValues: { assignedEmployeeId: nextEmployeeId },
            reason:
              params.reason?.trim() ||
              (nextEmployeeId
                ? 'Reassigned delivery stop to employee'
                : 'Unassigned delivery stop'),
            operationId: params.idempotencyKey?.trim() || null,
          },
        ],
        session ? { session } : undefined
      );
    }

    const result = {
      updatedCount,
      assignedEmployeeId: params.assignedEmployeeId,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'REASSIGN_DELIVERY_STOPS',
      idempotencyKey: params.idempotencyKey,
      payload,
      payloadHash: replay.payloadHash,
      responseBody: result,
      session,
    });

    const assignDate = getIstBusinessDateString();
    const notifyEvent: EnqueueBusinessNotificationInput | null =
      updatedCount > 0 &&
      (targetEmployeeObjId || removedProfileIds.size > 0)
        ? {
            eventId: `reassign_stops:${String(params.shopId)}:${assignDate}:${targetEmployeeObjId ? String(targetEmployeeObjId) : 'none'}:${uniqueStopIds.slice().sort().join(',').slice(0, 24)}:${updatedCount}`,
            eventType: BUSINESS_NOTIFICATION_EVENTS.CUSTOMER_ASSIGNMENT_CHANGED,
            shopId: String(params.shopId),
            payload: {
              assignmentKey: `stops:${assignDate}:${uniqueStopIds.slice().sort().join(',').slice(0, 24)}`,
              customerCount: updatedCount,
              addedEmployeeProfileIds: targetEmployeeObjId
                ? [String(targetEmployeeObjId)]
                : [],
              removedEmployeeProfileIds: Array.from(removedProfileIds),
            },
          }
        : null;

    return {
      ...result,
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

export async function bulkCompleteDeliveries(params: {
  shopId: Types.ObjectId | string;
  stopIds: string[];
  actorUserId: Types.ObjectId | string;
  actorRole: UserRole;
  notes?: string | null;
  operationId: string;
}) {
  const uniqueStopIds = Array.from(new Set(params.stopIds));
  if (
    uniqueStopIds.length === 0 ||
    uniqueStopIds.length > MAX_DELIVERY_BULK_BATCH_SIZE
  ) {
    throw new AppError(
      400,
      'INVALID_BULK_BATCH',
      `Bulk completion supports 1 to ${MAX_DELIVERY_BULK_BATCH_SIZE} stops per request.`
    );
  }

  const todayIst = getIstBusinessDateString();
  const payload = {
    stopIds: [...uniqueStopIds].sort(),
    notes: params.notes?.trim() ?? null,
  };

  return runCapacityTransaction(async (session) => {
    const replay = await checkIdempotentReplay<Record<string, unknown>>({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'BULK_COMPLETE_DELIVERIES',
      idempotencyKey: params.operationId,
      payload,
      session,
    });
    if (replay.replayed) return replay.response;

    await assertShopModuleEntitlement({
      shopId: params.shopId,
      module: PLATFORM_MODULES.DELIVERY,
      session,
    });

    let empCtx: EmployeeActorContext | null = null;
    if (params.actorRole === USER_ROLES.DELIVERY_EMPLOYEE) {
      empCtx = await resolveEmployeeActorContext({
        shopId: params.shopId,
        actorUserId: params.actorUserId,
        session,
      });
      if (
        !empCtx.permissions.canBulkMarkDelivery ||
        !empCtx.permissions.canMarkDelivery
      ) {
        throw new AppError(
          403,
          'PERMISSION_DENIED',
          'You do not have permission to bulk mark deliveries.'
        );
      }
    }

    const stops: IDeliveryStop[] = [];
    const itemsByStop = new Map<string, IDeliveryItem[]>();

    // Phase 1: Validate every stop and item upfront so transaction rolls back atomically on any failure
    for (const stopId of uniqueStopIds) {
      const stop = await DeliveryStopModel.findOne({
        _id: stopId,
        shopId: params.shopId,
      }).session(session ?? null);
      if (!stop) {
        throw new AppError(
          404,
          'DELIVERY_STOP_NOT_FOUND',
          'One or more selected delivery stops could not be found.'
        );
      }

      if (empCtx) {
        assertEmployeeStopAccess(stop, empCtx, todayIst);
      }

      await assertBillingPeriodOpenForMonth(
        params.shopId,
        stop.deliveryDate.slice(0, 7),
        session,
        'bulk complete deliveries'
      );

      const items = await DeliveryItemModel.find({
        shopId: params.shopId,
        deliveryStopId: stop._id,
      }).session(session ?? null);

      const pendingItems = items.filter(
        (i) => i.status === DELIVERY_ITEM_STATUS.PENDING
      );
      for (const item of pendingItems) {
        if (item.billingLockStatus === DELIVERY_BILLING_LOCK_STATUS.LOCKED) {
          throw new AppError(
            409,
            'DELIVERY_BILLING_LOCKED',
            'One or more selected stops contain billing-locked items.'
          );
        }
        if (
          item.rateStatus === DELIVERY_RATE_STATUS.RATE_UNAVAILABLE ||
          !item.pricePaiseSnapshot
        ) {
          throw new AppError(
            409,
            'RATE_UNAVAILABLE_CANNOT_COMPLETE',
            `Cannot bulk complete: product rate is unavailable for ${stop.customerNameSnapshot} (${item.productNameSnapshot}).`
          );
        }
      }

      stops.push(stop);
      itemsByStop.set(String(stop._id), items);
    }

    const now = new Date();
    const actorObjId = new mongoose.Types.ObjectId(String(params.actorUserId));
    const trimmedNotes = params.notes?.trim() || null;
    let completedStopsCount = 0;
    let completedItemsCount = 0;
    let skippedAlreadyCompletedCount = 0;
    const bulkNotifyEvents: EnqueueBusinessNotificationInput[] = [];

    for (const stop of stops) {
      const items = itemsByStop.get(String(stop._id)) ?? [];
      const pendingItems = items.filter(
        (i) => i.status === DELIVERY_ITEM_STATUS.PENDING
      );
      if (pendingItems.length === 0) {
        skippedAlreadyCompletedCount += 1;
        continue;
      }

      for (const item of pendingItems) {
        const previousValues = {
          status: item.status,
          deliveredQuantityBase: item.deliveredQuantityBase,
          actualAmountPaise: item.actualAmountPaise,
        };
        const amount = calculateLineAmountPaise(
          item.scheduledQuantityBase,
          item.pricePaiseSnapshot!,
          item.pricingQuantityBaseSnapshot
        );
        item.status = DELIVERY_ITEM_STATUS.DELIVERED;
        item.deliveredQuantityBase = item.scheduledQuantityBase;
        item.actualAmountPaise = amount;
        item.deliveredAt = now;
        item.deliveredBy = actorObjId;
        if (trimmedNotes !== null) {
          item.notes = trimmedNotes;
        }
        item.version += 1;
        item.updatedBy = actorObjId;
        await item.save(session ? { session } : undefined);

        await DeliveryEventModel.create(
          [
            {
              shopId: params.shopId,
              deliveryStopId: stop._id,
              deliveryItemId: item._id,
              customerId: stop.customerId,
              actorUserId: params.actorUserId,
              actorRole: params.actorRole,
              eventType: DELIVERY_EVENT_TYPES.BULK_DELIVERY_COMPLETED,
              businessDate: stop.deliveryDate,
              previousValues,
              newValues: {
                status: item.status,
                deliveredQuantityBase: item.deliveredQuantityBase,
                actualAmountPaise: item.actualAmountPaise,
              },
              reason: trimmedNotes ?? 'Bulk delivery completion',
              operationId: params.operationId,
            },
          ],
          session ? { session } : undefined
        );

        completedItemsCount += 1;
      }

      await recomputeAndSaveStopStatus({
        shopId: params.shopId,
        stop,
        actorUserId: params.actorUserId,
        session,
      });
      const stopNotify = buildStopTerminalNotificationEvent({
        shopId: params.shopId,
        stop,
      });
      if (stopNotify) {
        bulkNotifyEvents.push(stopNotify);
      }
      completedStopsCount += 1;
    }

    const result = {
      completedStopsCount,
      completedItemsCount,
      skippedAlreadyCompletedCount,
    };

    await saveIdempotentResponse({
      shopId: params.shopId,
      actorUserId: params.actorUserId,
      operationType: 'BULK_COMPLETE_DELIVERIES',
      idempotencyKey: params.operationId,
      payload,
      payloadHash: replay.payloadHash,
      responseBody: result,
      session,
    });

    return {
      ...result,
      _bulkNotifyEvents: bulkNotifyEvents,
    };
  }).then((res) => {
    const { _bulkNotifyEvents, ...publicResult } = res as typeof res & {
      _bulkNotifyEvents?: EnqueueBusinessNotificationInput[];
    };
    if (_bulkNotifyEvents && _bulkNotifyEvents.length > 0) {
      void emitCommittedBusinessEventsBatch(_bulkNotifyEvents);
    }
    return publicResult;
  });
}
