import type { Request, Response } from 'express';
import {
  USER_ROLES,
  type CustomerDeliveryExceptionType,
  type ExceptionApplicableShift,
  type ExceptionScopeType,
  type ExtraRecurrenceMode,
  type WeekdayName,
} from '../constants/domain.ts';
import {
  cancelCustomerDeliveryException,
  createCustomerDeliveryException,
  endCustomerDeliveryExceptionEarly,
  getDeliveryExceptionDetail,
  listCustomerExceptions,
  listShopDeliveryExceptions,
  previewCustomerDeliveryException,
  updateCustomerDeliveryException,
} from '../services/customerDeliveryExceptionService.ts';
import { sendSuccess } from '../utils/response.ts';

type ReqWithValidatedQuery = Request & { validatedQuery?: Record<string, unknown> };

function getQueryObject(req: Request): Record<string, unknown> {
  return ((req as ReqWithValidatedQuery).validatedQuery ?? req.query) as Record<
    string,
    unknown
  >;
}

export async function handleListCustomerExceptions(
  req: Request,
  res: Response
): Promise<void> {
  const q = getQueryObject(req);
  const result = await listCustomerExceptions(req.tenantShopId!, req.params.id, {
    exceptionType: q.exceptionType as
      | 'ALL'
      | CustomerDeliveryExceptionType
      | undefined,
    status: q.status as 'ALL' | 'SCHEDULED' | 'CANCELLED' | undefined,
  });
  sendSuccess(res, result);
}

export async function handleListShopDeliveryExceptions(
  req: Request,
  res: Response
): Promise<void> {
  const q = getQueryObject(req);
  const result = await listShopDeliveryExceptions(req.tenantShopId!, {
    customerId: q.customerId as string | undefined,
    exceptionType: q.exceptionType as
      | 'ALL'
      | CustomerDeliveryExceptionType
      | undefined,
    status: q.status as 'ALL' | 'SCHEDULED' | 'CANCELLED' | undefined,
    fromDate: q.fromDate as string | undefined,
    toDate: q.toDate as string | undefined,
    page: typeof q.page === 'number' ? q.page : 1,
    limit: typeof q.limit === 'number' ? q.limit : 30,
  });
  sendSuccess(res, result);
}

export async function handleGetDeliveryExceptionDetail(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getDeliveryExceptionDetail(
    req.tenantShopId!,
    req.params.id
  );
  sendSuccess(res, result);
}

export async function handlePreviewCustomerDeliveryException(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    customerId: string;
    exceptionType: CustomerDeliveryExceptionType;
    scopeType?: ExceptionScopeType;
    customerSubscriptionId?: string | null;
    productId?: string | null;
    startDate: string;
    endDateInclusive?: string;
    applicableShift?: ExceptionApplicableShift;
    overrideQuantityBase?: number | null;
    extraQuantityBase?: number | null;
    recurrenceMode?: ExtraRecurrenceMode | null;
    selectedWeekdays?: WeekdayName[];
    reason?: string;
    excludeExceptionId?: string;
  };
  const result = await previewCustomerDeliveryException(req.tenantShopId!, {
    ...body,
    customerSubscriptionId: body.customerSubscriptionId || null,
    productId: body.productId || null,
  });
  sendSuccess(res, result);
}

export async function handleCreateCustomerDeliveryException(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    exceptionType: CustomerDeliveryExceptionType;
    scopeType?: ExceptionScopeType;
    customerSubscriptionId?: string | null;
    productId?: string | null;
    startDate: string;
    endDateInclusive?: string;
    applicableShift?: ExceptionApplicableShift;
    overrideQuantityBase?: number | null;
    extraQuantityBase?: number | null;
    overrideFulfilmentMode?: 'HOME_DELIVERY' | 'STORE_PICKUP' | null;
    recurrenceMode?: ExtraRecurrenceMode | null;
    selectedWeekdays?: WeekdayName[];
    reason: string;
    notes?: string | null;
    autoReconcileToday?: boolean;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await createCustomerDeliveryException({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    input: {
      ...body,
      customerId: req.params.id,
      customerSubscriptionId: body.customerSubscriptionId || null,
      productId: body.productId || null,
    },
  });
  sendSuccess(res, result, 201);
}

export async function handleUpdateCustomerDeliveryException(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    startDate?: string;
    endDateInclusive?: string;
    applicableShift?: ExceptionApplicableShift;
    overrideQuantityBase?: number;
    extraQuantityBase?: number;
    reason?: string;
    notes?: string | null;
    expectedVersion?: number;
    autoReconcileToday?: boolean;
  };
  const result = await updateCustomerDeliveryException({
    shopId: req.tenantShopId!,
    exceptionId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    input: body,
  });
  sendSuccess(res, result);
}

export async function handleCancelCustomerDeliveryException(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    reason?: string;
    expectedVersion?: number;
    restorePendingToday?: boolean;
  };
  const result = await cancelCustomerDeliveryException({
    shopId: req.tenantShopId!,
    exceptionId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    reason: body.reason,
    expectedVersion: body.expectedVersion,
    restorePendingToday: body.restorePendingToday,
  });
  sendSuccess(res, result);
}

export async function handleEndCustomerDeliveryExceptionEarly(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    endDateInclusive?: string;
    reason?: string;
    expectedVersion?: number;
  };
  const result = await endCustomerDeliveryExceptionEarly({
    shopId: req.tenantShopId!,
    exceptionId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    endDateInclusive: body.endDateInclusive,
    reason: body.reason,
    expectedVersion: body.expectedVersion,
  });
  sendSuccess(res, result);
}
