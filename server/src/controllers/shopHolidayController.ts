import type { Request, Response } from 'express';
import {
  USER_ROLES,
  type ExceptionApplicableShift,
} from '../constants/domain.ts';
import {
  cancelShopHoliday,
  createShopHoliday,
  getShopHolidayDetail,
  listShopHolidays,
  previewShopHoliday,
  updateShopHoliday,
} from '../services/shopHolidayService.ts';
import { sendSuccess } from '../utils/response.ts';

type ReqWithValidatedQuery = Request & { validatedQuery?: Record<string, unknown> };

function getQueryObject(req: Request): Record<string, unknown> {
  return ((req as ReqWithValidatedQuery).validatedQuery ?? req.query) as Record<
    string,
    unknown
  >;
}

export async function handleListShopHolidays(
  req: Request,
  res: Response
): Promise<void> {
  const q = getQueryObject(req);
  const result = await listShopHolidays(req.tenantShopId!, {
    status: q.status as 'ALL' | 'SCHEDULED' | 'CANCELLED' | undefined,
    fromDate: q.fromDate as string | undefined,
    toDate: q.toDate as string | undefined,
  });
  sendSuccess(res, result);
}

export async function handleGetShopHolidayDetail(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getShopHolidayDetail(req.tenantShopId!, req.params.id);
  sendSuccess(res, result);
}

export async function handlePreviewShopHoliday(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    startDate: string;
    endDateInclusive: string;
    applicableShift?: ExceptionApplicableShift;
    excludeHolidayId?: string;
  };
  const result = await previewShopHoliday(req.tenantShopId!, body);
  sendSuccess(res, result);
}

export async function handleCreateShopHoliday(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    holidayName: string;
    startDate: string;
    endDateInclusive: string;
    applicableShift?: ExceptionApplicableShift;
    reason?: string;
    notes?: string | null;
    autoReconcileToday?: boolean;
    operationId?: string;
    idempotencyKey?: string;
  };
  const result = await createShopHoliday({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    input: body,
  });
  sendSuccess(res, result, 201);
}

export async function handleUpdateShopHoliday(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as {
    holidayName?: string;
    startDate?: string;
    endDateInclusive?: string;
    applicableShift?: ExceptionApplicableShift;
    reason?: string;
    notes?: string | null;
    expectedVersion?: number;
  };
  const result = await updateShopHoliday({
    shopId: req.tenantShopId!,
    holidayId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    input: body,
  });
  sendSuccess(res, result);
}

export async function handleCancelShopHoliday(
  req: Request,
  res: Response
): Promise<void> {
  const body = req.body as { reason?: string; expectedVersion?: number };
  const result = await cancelShopHoliday({
    shopId: req.tenantShopId!,
    holidayId: req.params.id,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    reason: body.reason,
    expectedVersion: body.expectedVersion,
  });
  sendSuccess(res, result);
}
