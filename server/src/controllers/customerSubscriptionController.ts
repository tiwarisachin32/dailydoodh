import type { Request, Response } from 'express';
import {
  createCustomerSubscription,
  getCustomerSubscriptionDetail,
  listCustomerSubscriptions,
  listShopCustomerSubscriptions,
  transitionCustomerSubscriptionStatus,
  updateCustomerSubscription,
} from '../services/customerSubscriptionService.ts';
import {
  getCustomerMonthlyCalendar,
  getCustomerMonthlyEstimate,
  getDailyRequirementsForecast,
} from '../services/subscriptionScheduleService.ts';
import { sendSuccess } from '../utils/response.ts';

type ReqWithValidatedQuery = Request & { validatedQuery?: Record<string, unknown> };

export async function handleListShopCustomerSubscriptions(
  req: Request,
  res: Response
): Promise<void> {
  const query = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as Parameters<typeof listShopCustomerSubscriptions>[1];
  const data = await listShopCustomerSubscriptions(req.tenantShopId!, query);
  sendSuccess(res, data);
}

export async function handleListCustomerSubscriptions(
  req: Request,
  res: Response
): Promise<void> {
  const query = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as { month?: string };
  const data = await listCustomerSubscriptions(
    req.tenantShopId!,
    req.params.id,
    query
  );
  sendSuccess(res, data);
}

export async function handleCreateCustomerSubscription(
  req: Request,
  res: Response
): Promise<void> {
  const result = await createCustomerSubscription(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, result, 201);
}

export async function handleGetCustomerSubscriptionDetail(
  req: Request,
  res: Response
): Promise<void> {
  const data = await getCustomerSubscriptionDetail(
    req.tenantShopId!,
    req.params.id
  );
  sendSuccess(res, data);
}

export async function handleUpdateCustomerSubscription(
  req: Request,
  res: Response
): Promise<void> {
  const result = await updateCustomerSubscription(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleTransitionCustomerSubscriptionStatus(
  req: Request,
  res: Response
): Promise<void> {
  const result = await transitionCustomerSubscriptionStatus(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleGetCustomerSubscriptionHistory(
  req: Request,
  res: Response
): Promise<void> {
  const data = await getCustomerSubscriptionDetail(
    req.tenantShopId!,
    req.params.id
  );
  sendSuccess(res, {
    subscription: data.subscription,
    revisions: data.revisions,
    auditLogs: data.auditLogs,
  });
}

export async function handleGetCustomerMonthlyCalendar(
  req: Request,
  res: Response
): Promise<void> {
  const query = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as Parameters<typeof getCustomerMonthlyCalendar>[2];
  const data = await getCustomerMonthlyCalendar(
    req.tenantShopId!,
    req.params.id,
    query
  );
  sendSuccess(res, data);
}

export async function handleGetCustomerMonthlyEstimate(
  req: Request,
  res: Response
): Promise<void> {
  const query = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as Parameters<typeof getCustomerMonthlyEstimate>[2];
  const data = await getCustomerMonthlyEstimate(
    req.tenantShopId!,
    req.params.id,
    query
  );
  sendSuccess(res, data);
}

export async function handleGetShopDailyRequirements(
  req: Request,
  res: Response
): Promise<void> {
  const query = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as { date?: string };
  const data = await getDailyRequirementsForecast(
    req.tenantShopId!,
    query.date,
    { includePricing: true }
  );
  sendSuccess(res, data);
}
