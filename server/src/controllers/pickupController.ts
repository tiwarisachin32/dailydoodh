import type { Request, Response } from 'express';
import {
  USER_ROLES,
  type DeliveryExceptionReason,
  type PickupItemStatus,
  type SubscriptionDeliveryShift,
} from '../constants/domain.ts';
import {
  addExtraPickupItem,
  cancelPickupItem,
  confirmPickupItem,
  generateDailyPickups,
  getPickupItemHistory,
  listDailyPickups,
  markPickupItemNotCollected,
  undoPickupItem,
} from '../services/pickupService.ts';
import {
  previewSubscriptionFulfilmentSchedule,
  switchPendingOccurrenceFulfilment,
} from '../services/fulfilmentSwitchService.ts';
import { sendSuccess } from '../utils/response.ts';

type ReqWithValidatedQuery = Request & {
  validatedQuery?: Record<string, unknown>;
};

function resolveIdempotencyKey(req: Request): string | undefined {
  const bodyKey =
    (typeof req.body?.operationId === 'string' && req.body.operationId) ||
    (typeof req.body?.idempotencyKey === 'string' && req.body.idempotencyKey) ||
    '';
  const headerKey =
    typeof req.headers['x-idempotency-key'] === 'string'
      ? req.headers['x-idempotency-key']
      : '';
  const combined = (bodyKey || headerKey).trim();
  return combined || undefined;
}

// ---------------------------------------------------------------------------
// Shop Owner Handlers (includePricing = true)
// ---------------------------------------------------------------------------

export async function handleShopGeneratePickups(
  req: Request,
  res: Response
): Promise<void> {
  const result = await generateDailyPickups({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    date: req.body?.date,
    shift: req.body?.shift,
    idempotencyKey: resolveIdempotencyKey(req),
  });
  sendSuccess(res, result, 200);
}

export async function handleShopListPickups(
  req: ReqWithValidatedQuery,
  res: Response
): Promise<void> {
  const q = req.validatedQuery ?? (req.query as Record<string, unknown>);
  const result = await listDailyPickups({
    shopId: req.tenantShopId!,
    date: typeof q.date === 'string' ? q.date : undefined,
    shift: (q.shift as 'ALL' | SubscriptionDeliveryShift | undefined) ?? 'ALL',
    status:
      (q.status as 'ALL' | 'COMPLETED' | PickupItemStatus | undefined) ?? 'ALL',
    search: typeof q.search === 'string' ? q.search : undefined,
    page: Number(q.page ?? 1),
    limit: Number(q.limit ?? 30),
    includePricing: true,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
  });
  sendSuccess(res, result);
}

export async function handleShopGetPickupItemHistory(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getPickupItemHistory({
    shopId: req.tenantShopId!,
    itemId: String(req.params.id),
    includePricing: true,
  });
  sendSuccess(res, result);
}

export async function handleShopConfirmPickupItem(
  req: Request,
  res: Response
): Promise<void> {
  const result = await confirmPickupItem({
    shopId: req.tenantShopId!,
    itemId: String(req.params.id),
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    actualQuantityBase: req.body?.actualQuantityBase,
    extraQuantityBase: req.body?.extraQuantityBase,
    reason: req.body?.reason,
    notes: req.body?.notes,
    expectedVersion: req.body?.expectedVersion,
    includePricing: true,
    idempotencyKey: resolveIdempotencyKey(req),
  });
  sendSuccess(res, result);
}

export async function handleShopMarkPickupNotCollected(
  req: Request,
  res: Response
): Promise<void> {
  const result = await markPickupItemNotCollected({
    shopId: req.tenantShopId!,
    itemId: String(req.params.id),
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    exceptionCode: req.body?.exceptionCode as DeliveryExceptionReason | undefined,
    reason: req.body?.reason,
    notes: req.body?.notes,
    expectedVersion: req.body?.expectedVersion,
    includePricing: true,
    idempotencyKey: resolveIdempotencyKey(req),
  });
  sendSuccess(res, result);
}

export async function handleShopCancelPickupItem(
  req: Request,
  res: Response
): Promise<void> {
  const result = await cancelPickupItem({
    shopId: req.tenantShopId!,
    itemId: String(req.params.id),
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    reason: req.body?.reason,
    expectedVersion: req.body?.expectedVersion,
    idempotencyKey: resolveIdempotencyKey(req),
  });
  sendSuccess(res, result);
}

export async function handleShopUndoPickupItem(
  req: Request,
  res: Response
): Promise<void> {
  const result = await undoPickupItem({
    shopId: req.tenantShopId!,
    itemId: String(req.params.id),
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    reason: req.body?.reason,
    expectedVersion: req.body?.expectedVersion,
    includePricing: true,
    idempotencyKey: resolveIdempotencyKey(req),
  });
  sendSuccess(res, result);
}

export async function handleShopAddExtraPickupItem(
  req: Request,
  res: Response
): Promise<void> {
  const result = await addExtraPickupItem({
    shopId: req.tenantShopId!,
    stopId: String(req.params.id),
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    productId: req.body.productId,
    quantityBase: req.body.quantityBase,
    markCollectedNow: req.body.markCollectedNow,
    notes: req.body.notes,
    includePricing: true,
    operationId: req.body.operationId,
  });
  sendSuccess(res, result, result.replayed ? 200 : 201);
}

// ---------------------------------------------------------------------------
// Employee Handlers (includePricing = ALWAYS false, strict capability gating)
// ---------------------------------------------------------------------------

export async function handleEmployeePrepareTodayPickups(
  req: Request,
  res: Response
): Promise<void> {
  const result = await generateDailyPickups({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    date: req.body?.date,
    shift: req.body?.shift,
    idempotencyKey: resolveIdempotencyKey(req),
  });
  sendSuccess(res, result, 200);
}

export async function handleEmployeeListPickups(
  req: ReqWithValidatedQuery,
  res: Response
): Promise<void> {
  const q = req.validatedQuery ?? (req.query as Record<string, unknown>);
  const result = await listDailyPickups({
    shopId: req.tenantShopId!,
    date: typeof q.date === 'string' ? q.date : undefined,
    shift: (q.shift as 'ALL' | SubscriptionDeliveryShift | undefined) ?? 'ALL',
    status:
      (q.status as 'ALL' | 'COMPLETED' | PickupItemStatus | undefined) ?? 'ALL',
    search: typeof q.search === 'string' ? q.search : undefined,
    page: Number(q.page ?? 1),
    limit: Number(q.limit ?? 30),
    includePricing: false,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    employeePermissions: req.employeeContext!.permissions,
  });
  sendSuccess(res, result);
}

export async function handleEmployeeGetPickupItemHistory(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getPickupItemHistory({
    shopId: req.tenantShopId!,
    itemId: String(req.params.id),
    includePricing: false,
  });
  sendSuccess(res, result);
}

export async function handleEmployeeConfirmPickupItem(
  req: Request,
  res: Response
): Promise<void> {
  const result = await confirmPickupItem({
    shopId: req.tenantShopId!,
    itemId: String(req.params.id),
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    employeePermissions: req.employeeContext!.permissions,
    actualQuantityBase: req.body?.actualQuantityBase,
    extraQuantityBase: req.body?.extraQuantityBase,
    reason: req.body?.reason,
    notes: req.body?.notes,
    expectedVersion: req.body?.expectedVersion,
    includePricing: false,
    idempotencyKey: resolveIdempotencyKey(req),
  });
  sendSuccess(res, result);
}

export async function handleEmployeeMarkPickupNotCollected(
  req: Request,
  res: Response
): Promise<void> {
  const result = await markPickupItemNotCollected({
    shopId: req.tenantShopId!,
    itemId: String(req.params.id),
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    employeePermissions: req.employeeContext!.permissions,
    exceptionCode: req.body?.exceptionCode as DeliveryExceptionReason | undefined,
    reason: req.body?.reason,
    notes: req.body?.notes,
    expectedVersion: req.body?.expectedVersion,
    includePricing: false,
    idempotencyKey: resolveIdempotencyKey(req),
  });
  sendSuccess(res, result);
}

export async function handleEmployeeUndoPickupItem(
  req: Request,
  res: Response
): Promise<void> {
  const result = await undoPickupItem({
    shopId: req.tenantShopId!,
    itemId: String(req.params.id),
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    employeePermissions: req.employeeContext!.permissions,
    reason: req.body?.reason,
    expectedVersion: req.body?.expectedVersion,
    includePricing: false,
    idempotencyKey: resolveIdempotencyKey(req),
  });
  sendSuccess(res, result);
}

export async function handleEmployeeAddExtraPickupItem(
  req: Request,
  res: Response
): Promise<void> {
  const result = await addExtraPickupItem({
    shopId: req.tenantShopId!,
    stopId: String(req.params.id),
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    employeePermissions: req.employeeContext!.permissions,
    productId: req.body.productId,
    quantityBase: req.body.quantityBase,
    markCollectedNow: req.body.markCollectedNow,
    notes: req.body.notes,
    includePricing: false,
    operationId: req.body.operationId,
  });
  sendSuccess(res, result, result.replayed ? 200 : 201);
}

export async function handleShopPreviewFulfilmentSchedule(
  req: Request,
  res: Response
): Promise<void> {
  const result = await previewSubscriptionFulfilmentSchedule({
    shopId: req.tenantShopId!,
    customerId: String(req.params.id),
    subscriptionId: req.body.subscriptionId || null,
    productId: req.body.productId || null,
    frequency: req.body.frequency,
    selectedWeekdays: req.body.selectedWeekdays,
    intervalDays: req.body.intervalDays ?? null,
    recurrenceAnchorDate: req.body.recurrenceAnchorDate ?? null,
    deliveryShift: req.body.deliveryShift,
    fulfilmentMode: req.body.fulfilmentMode,
    hybridFulfilmentSchedule: req.body.hybridFulfilmentSchedule ?? null,
    startDate: req.body.startDate,
    endDateExclusive: req.body.endDateExclusive || null,
    days: req.body.days,
  });
  sendSuccess(res, result);
}

export async function handleShopSwitchOccurrenceFulfilment(
  req: Request,
  res: Response
): Promise<void> {
  const result = await switchPendingOccurrenceFulfilment({
    shopId: req.tenantShopId!,
    itemId: String(req.params.id),
    actorUserId: req.auth!.user._id,
    targetFulfilmentMode: req.body.targetFulfilmentMode,
    reason: req.body.reason,
    expectedVersion: req.body.expectedVersion,
    operationId: req.body.operationId,
    idempotencyKey: resolveIdempotencyKey(req),
  });
  sendSuccess(res, result);
}
