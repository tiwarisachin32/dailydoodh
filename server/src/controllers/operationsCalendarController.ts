import type { Request, Response } from 'express';
import {
  getOperationsCalendar,
  getOperationsDailySummary,
  type CalendarEventTypeFilter,
} from '../services/operationsCalendarService.ts';
import { sendSuccess } from '../utils/response.ts';

type ReqWithValidatedQuery = Request & { validatedQuery?: Record<string, unknown> };

function getQueryObject(req: Request): Record<string, unknown> {
  return ((req as ReqWithValidatedQuery).validatedQuery ?? req.query) as Record<
    string,
    unknown
  >;
}

export async function handleGetOperationsCalendar(
  req: Request,
  res: Response
): Promise<void> {
  const q = getQueryObject(req);
  const result = await getOperationsCalendar(req.tenantShopId!, {
    month: q.month as string | undefined,
    startDate: q.startDate as string | undefined,
    endDate: q.endDate as string | undefined,
    customerId: q.customerId as string | undefined,
    employeeId: q.employeeId as string | undefined,
    routeId: q.routeId as string | undefined,
    eventType: q.eventType as CalendarEventTypeFilter | undefined,
  });
  sendSuccess(res, result);
}

export async function handleGetOperationsDailySummary(
  req: Request,
  res: Response
): Promise<void> {
  const q = getQueryObject(req);
  const result = await getOperationsDailySummary(
    req.tenantShopId!,
    q.date as string | undefined
  );
  sendSuccess(res, result);
}
