import type { Request, Response } from 'express';
import {
  EMPLOYEE_PROFILE_STATUS,
  PRODUCT_STATUS,
  USER_ROLES,
  type SubscriptionDeliveryShift,
} from '../constants/domain.ts';
import { EmployeeProfileModel } from '../models/EmployeeProfile.ts';
import { ProductModel } from '../models/Product.ts';
import {
  addExtraDeliveryItem,
  bulkCompleteDeliveries,
  cancelDeliveryItem,
  completeDeliveryItem,
  completeDeliveryStop,
  correctDeliveryItem,
  markDeliveryItemNotDelivered,
  reassignDeliveryStops,
  undoEmployeeDeliveryItem,
} from '../services/deliveryActionService.ts';
import {
  generateDailyDeliveries,
  reconcileDailyDeliveries,
} from '../services/deliveryGenerationService.ts';
import {
  getCustomerDeliveryHistory,
  getDeliveryStopHistory,
  getEmployeeDeliveryDetail,
  getEmployeeDeliverySummary,
  getShopDeliveryDetail,
  getShopDeliverySummary,
  listEmployeeDeliveries,
  listShopDeliveries,
} from '../services/deliveryQueryService.ts';
import {
  buildModuleEntitlementError,
  loadResolvedShopModuleEntitlements,
} from '../services/moduleEntitlementService.ts';
import { getIstBusinessDateString } from '../utils/dateTime.ts';
import { AppError } from '../utils/errors.ts';
import { normalizeEmployeePermissions } from '../utils/permissions.ts';
import { sendSuccess } from '../utils/response.ts';

type ReqWithValidatedQuery = Request & { validatedQuery?: Record<string, unknown> };

function getQueryObject(req: Request): Record<string, unknown> {
  return ((req as ReqWithValidatedQuery).validatedQuery ?? req.query) as Record<
    string,
    unknown
  >;
}

// ---------------------------------------------------------------------------
// Shop Owner Delivery Handlers
// ---------------------------------------------------------------------------

export async function handleGenerateShopDeliveries(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    date?: string;
    shift?: 'ALL' | SubscriptionDeliveryShift;
    allowHistoricalBackfill?: boolean;
    reason?: string;
    operationId?: string;
    idempotencyKey?: string;
  };

  const result = await generateDailyDeliveries({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    date: body.date,
    shift: body.shift,
    allowHistoricalBackfill: body.allowHistoricalBackfill,
    reason: body.reason,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });

  sendSuccess(res, result);
}

export async function handleReconcileShopDeliveries(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    date?: string;
    shift?: 'ALL' | SubscriptionDeliveryShift;
    syncPendingAssignments?: boolean;
    reason?: string;
    operationId?: string;
    idempotencyKey?: string;
  };

  const result = await reconcileDailyDeliveries({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    date: body.date,
    shift: body.shift,
    syncPendingAssignments: body.syncPendingAssignments,
    reason: body.reason,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });

  sendSuccess(res, result);
}

export async function handleListShopDeliveries(
  req: Request,
  res: Response
): Promise<void> {
  const q = getQueryObject(req);
  const data = await listShopDeliveries({
    shopId: req.tenantShopId!,
    date: typeof q.date === 'string' ? q.date : undefined,
    shift:
      typeof q.shift === 'string'
        ? (q.shift as 'ALL' | SubscriptionDeliveryShift)
        : undefined,
    employeeId: typeof q.employeeId === 'string' ? q.employeeId : undefined,
    routeId: typeof q.routeId === 'string' ? q.routeId : undefined,
    status: typeof q.status === 'string' ? q.status : undefined,
    search: typeof q.search === 'string' ? q.search : undefined,
    page: q.page ? Number(q.page) : 1,
    limit: q.limit ? Number(q.limit) : 50,
  });

  sendSuccess(res, data);
}

export async function handleGetShopDeliverySummary(
  req: Request,
  res: Response
): Promise<void> {
  const q = getQueryObject(req);
  const data = await getShopDeliverySummary({
    shopId: req.tenantShopId!,
    date: typeof q.date === 'string' ? q.date : undefined,
    shift:
      typeof q.shift === 'string'
        ? (q.shift as 'ALL' | SubscriptionDeliveryShift)
        : undefined,
  });

  sendSuccess(res, data);
}

export async function handleGetShopDeliveryDetail(
  req: Request,
  res: Response
): Promise<void> {
  const stop = await getShopDeliveryDetail({
    shopId: req.tenantShopId!,
    stopId: req.params.id,
  });
  sendSuccess(res, { stop });
}

export async function handleShopCompleteStop(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    expectedVersion?: number;
    notes?: string | null;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await completeDeliveryStop({
    shopId: req.tenantShopId!,
    stopId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    expectedVersion: body.expectedVersion,
    notes: body.notes,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}

export async function handleShopAddExtraItem(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    productId: string;
    quantityBase: number;
    markDelivered: boolean;
    notes?: string | null;
    reason?: string;
    expectedStopVersion?: number;
    operationId: string;
    idempotencyKey?: string;
  };
  const result = await addExtraDeliveryItem({
    shopId: req.tenantShopId!,
    stopId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    productId: body.productId,
    quantityBase: body.quantityBase,
    markDelivered: body.markDelivered,
    notes: body.notes,
    reason: body.reason,
    expectedStopVersion: body.expectedStopVersion,
    operationId: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result, 201);
}

export async function handleShopCompleteItem(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    deliveredQuantityBase?: number;
    reason?: string;
    notes?: string | null;
    expectedVersion?: number;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await completeDeliveryItem({
    shopId: req.tenantShopId!,
    itemId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    deliveredQuantityBase: body.deliveredQuantityBase,
    reason: body.reason,
    notes: body.notes,
    expectedVersion: body.expectedVersion,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}

export async function handleShopNotDeliveredItem(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    exceptionCode: Parameters<typeof markDeliveryItemNotDelivered>[0]['exceptionCode'];
    reason?: string;
    notes?: string | null;
    expectedVersion?: number;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await markDeliveryItemNotDelivered({
    shopId: req.tenantShopId!,
    itemId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    exceptionCode: body.exceptionCode,
    reason: body.reason,
    notes: body.notes,
    expectedVersion: body.expectedVersion,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}

export async function handleShopCancelItem(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    reason: string;
    exceptionCode?: Parameters<typeof cancelDeliveryItem>[0]['exceptionCode'];
    notes?: string | null;
    expectedVersion?: number;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await cancelDeliveryItem({
    shopId: req.tenantShopId!,
    itemId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    reason: body.reason,
    exceptionCode: body.exceptionCode,
    notes: body.notes,
    expectedVersion: body.expectedVersion,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}

export async function handleShopCorrectItem(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    status: Parameters<typeof correctDeliveryItem>[0]['status'];
    deliveredQuantityBase?: number;
    exceptionCode?: Parameters<typeof correctDeliveryItem>[0]['exceptionCode'];
    reason: string;
    notes?: string | null;
    expectedVersion: number;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await correctDeliveryItem({
    shopId: req.tenantShopId!,
    itemId: req.params.id,
    actorUserId: req.auth!.user._id,
    status: body.status,
    deliveredQuantityBase: body.deliveredQuantityBase,
    exceptionCode: body.exceptionCode,
    reason: body.reason,
    notes: body.notes,
    expectedVersion: body.expectedVersion,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}

export async function handleShopReassignStop(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    assignedEmployeeId: string | null;
    stopIds?: string[];
    reason?: string;
    operationId?: string;
    idempotencyKey?: string;
  };
  const stopIds = body.stopIds && body.stopIds.length > 0 ? body.stopIds : [req.params.id];
  const result = await reassignDeliveryStops({
    shopId: req.tenantShopId!,
    stopIds,
    assignedEmployeeId: body.assignedEmployeeId,
    actorUserId: req.auth!.user._id,
    reason: body.reason,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}

export async function handleShopBulkComplete(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    stopIds: string[];
    notes?: string | null;
    operationId: string;
    idempotencyKey?: string;
  };
  const result = await bulkCompleteDeliveries({
    shopId: req.tenantShopId!,
    stopIds: body.stopIds,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    notes: body.notes,
    operationId: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}

export async function handleGetShopStopHistory(
  req: Request,
  res: Response
): Promise<void> {
  const history = await getDeliveryStopHistory({
    shopId: req.tenantShopId!,
    stopId: req.params.id,
  });
  sendSuccess(res, history);
}

export async function handleGetCustomerDeliveryHistory(
  req: Request,
  res: Response
): Promise<void> {
  const q = getQueryObject(req);
  const data = await getCustomerDeliveryHistory({
    shopId: req.tenantShopId!,
    customerId: req.params.id,
    month: typeof q.month === 'string' ? q.month : undefined,
    shift:
      typeof q.shift === 'string'
        ? (q.shift as 'ALL' | SubscriptionDeliveryShift)
        : undefined,
    status: typeof q.status === 'string' ? q.status : undefined,
  });
  sendSuccess(res, data);
}

// ---------------------------------------------------------------------------
// Employee Delivery Handlers (Strictly Non-Financial)
// ---------------------------------------------------------------------------

export async function handleEmployeePrepareToday(
  req: Request,
  res: Response
): Promise<void> {
  const profile = await EmployeeProfileModel.findOne({
    shopId: req.tenantShopId,
    userId: req.auth!.user._id,
  }).lean();
  const permissions = profile
    ? normalizeEmployeePermissions(profile.permissions)
    : null;

  if (
    !profile ||
    profile.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE ||
    (!permissions?.canViewAssignedCustomers && !permissions?.canMarkDelivery)
  ) {
    throw new AppError(
      403,
      'PERMISSION_DENIED',
      'You do not have permission to prepare today deliveries.'
    );
  }

  const body = req.body as {
    shift?: 'ALL' | SubscriptionDeliveryShift;
    operationId?: string;
    idempotencyKey?: string;
  };
  const todayIst = getIstBusinessDateString();

  const result = await generateDailyDeliveries({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    date: todayIst,
    shift: body.shift ?? 'ALL',
    employeeProfileId: profile._id,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });

  sendSuccess(res, result);
}

export async function handleListEmployeeDeliveries(
  req: Request,
  res: Response
): Promise<void> {
  const q = getQueryObject(req);
  const data = await listEmployeeDeliveries({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    shift:
      typeof q.shift === 'string'
        ? (q.shift as 'ALL' | SubscriptionDeliveryShift)
        : undefined,
    status: typeof q.status === 'string' ? q.status : undefined,
    routeId: typeof q.routeId === 'string' ? q.routeId : undefined,
    search: typeof q.search === 'string' ? q.search : undefined,
    page: q.page ? Number(q.page) : 1,
    limit: q.limit ? Number(q.limit) : 50,
  });
  sendSuccess(res, data);
}

export async function handleGetEmployeeDeliverySummary(
  req: Request,
  res: Response
): Promise<void> {
  const q = getQueryObject(req);
  const data = await getEmployeeDeliverySummary({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    shift:
      typeof q.shift === 'string'
        ? (q.shift as 'ALL' | SubscriptionDeliveryShift)
        : undefined,
  });
  sendSuccess(res, data);
}

export async function handleGetEmployeeDeliveryDetail(
  req: Request,
  res: Response
): Promise<void> {
  const stop = await getEmployeeDeliveryDetail({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    stopId: req.params.id,
  });
  sendSuccess(res, { stop });
}

export async function handleListEmployeeProductOptions(
  req: Request,
  res: Response
): Promise<void> {
  const profile = await EmployeeProfileModel.findOne({
    shopId: req.tenantShopId,
    userId: req.auth!.user._id,
  }).lean();
  const permissions = profile
    ? normalizeEmployeePermissions(profile.permissions)
    : null;
  if (!profile || profile.status !== EMPLOYEE_PROFILE_STATUS.ACTIVE) {
    throw new AppError(403, 'EMPLOYEE_INACTIVE', 'Active employee profile required.');
  }
  const hasDeliveryProductAccess = Boolean(
    permissions?.canHandleHomeDelivery &&
      (permissions.canAddExtraDeliveryItems ||
        permissions.canViewAssignedCustomers)
  );
  const hasPickupProductAccess = Boolean(
    permissions?.canHandleStorePickup &&
      (permissions.canViewPickupQueue || permissions.canAddExtraPickupItems)
  );
  if (!hasDeliveryProductAccess && !hasPickupProductAccess) {
    throw new AppError(
      403,
      'PERMISSION_DENIED',
      'You do not have permission to view active products.'
    );
  }

  const resolvedEntitlements =
    req.moduleEntitlements ??
    (await loadResolvedShopModuleEntitlements({
      shopId: req.tenantShopId!,
      subscriptionRecord: req.subscriptionRecord,
      subscriptionState: req.subscriptionState,
      shop: req.auth?.shop,
    }));

  const deliveryAllowed =
    hasDeliveryProductAccess && resolvedEntitlements.modules.DELIVERY.entitled;
  const pickupAllowed =
    hasPickupProductAccess && resolvedEntitlements.modules.PICKUP.entitled;

  if (!deliveryAllowed && !pickupAllowed) {
    const modToReport = hasPickupProductAccess
      ? resolvedEntitlements.modules.PICKUP
      : resolvedEntitlements.modules.DELIVERY;
    throw buildModuleEntitlementError(modToReport);
  }

  // Strictly omit all pricing and rate-card fields for employees
  const products = await ProductModel.find({
    shopId: req.tenantShopId,
    status: PRODUCT_STATUS.ACTIVE,
    availableForSubscriptions: { $ne: false },
  })
    .select(
      '_id productCode name category baseUnit displayUnit minimumQuantityBase quantityStepBase'
    )
    .sort({ name: 1 })
    .lean();

  sendSuccess(res, { items: products });
}

export async function handleEmployeeCompleteStop(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    expectedVersion?: number;
    notes?: string | null;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await completeDeliveryStop({
    shopId: req.tenantShopId!,
    stopId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    expectedVersion: body.expectedVersion,
    notes: body.notes,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}

export async function handleEmployeeAddExtraItem(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    productId: string;
    quantityBase: number;
    markDelivered: boolean;
    notes?: string | null;
    reason?: string;
    expectedStopVersion?: number;
    operationId: string;
    idempotencyKey?: string;
  };
  const result = await addExtraDeliveryItem({
    shopId: req.tenantShopId!,
    stopId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    productId: body.productId,
    quantityBase: body.quantityBase,
    markDelivered: body.markDelivered,
    notes: body.notes,
    reason: body.reason,
    expectedStopVersion: body.expectedStopVersion,
    operationId: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result, 201);
}

export async function handleEmployeeCompleteItem(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    deliveredQuantityBase?: number;
    reason?: string;
    notes?: string | null;
    expectedVersion?: number;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await completeDeliveryItem({
    shopId: req.tenantShopId!,
    itemId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    deliveredQuantityBase: body.deliveredQuantityBase,
    reason: body.reason,
    notes: body.notes,
    expectedVersion: body.expectedVersion,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}

export async function handleEmployeeNotDeliveredItem(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    exceptionCode: Parameters<typeof markDeliveryItemNotDelivered>[0]['exceptionCode'];
    reason?: string;
    notes?: string | null;
    expectedVersion?: number;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await markDeliveryItemNotDelivered({
    shopId: req.tenantShopId!,
    itemId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    exceptionCode: body.exceptionCode,
    reason: body.reason,
    notes: body.notes,
    expectedVersion: body.expectedVersion,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}

export async function handleEmployeeCancelItem(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    reason: string;
    exceptionCode?: Parameters<typeof cancelDeliveryItem>[0]['exceptionCode'];
    notes?: string | null;
    expectedVersion?: number;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await cancelDeliveryItem({
    shopId: req.tenantShopId!,
    itemId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    reason: body.reason,
    exceptionCode: body.exceptionCode,
    notes: body.notes,
    expectedVersion: body.expectedVersion,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}

export async function handleEmployeeUndoItem(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    reason?: string;
    expectedVersion?: number;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await undoEmployeeDeliveryItem({
    shopId: req.tenantShopId!,
    itemId: req.params.id,
    actorUserId: req.auth!.user._id,
    reason: body.reason,
    expectedVersion: body.expectedVersion,
    idempotencyKey: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}

export async function handleEmployeeBulkComplete(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    stopIds: string[];
    notes?: string | null;
    operationId: string;
    idempotencyKey?: string;
  };
  const result = await bulkCompleteDeliveries({
    shopId: req.tenantShopId!,
    stopIds: body.stopIds,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    notes: body.notes,
    operationId: body.idempotencyKey ?? body.operationId,
  });
  sendSuccess(res, result);
}
