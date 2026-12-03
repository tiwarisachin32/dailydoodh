import type { Request, Response } from 'express';
import {
  createRoute,
  getRouteCustomers,
  getRouteDetail,
  listRoutes,
  reorderRouteCustomers,
  updateRoute,
  updateRouteStatus,
} from '../services/routeService.ts';
import { sendSuccess } from '../utils/response.ts';

type ReqWithValidatedQuery = Request & { validatedQuery?: Record<string, unknown> };

export async function handleListRoutes(
  req: Request,
  res: Response
): Promise<void> {
  const query = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as { status?: 'ALL' | 'ACTIVE' | 'INACTIVE' };
  const items = await listRoutes(req.tenantShopId!, query.status);
  sendSuccess(res, { items });
}

export async function handleCreateRoute(
  req: Request,
  res: Response
): Promise<void> {
  const route = await createRoute(
    req.tenantShopId!,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, { route }, 201);
}

export async function handleGetRoute(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getRouteDetail(req.tenantShopId!, req.params.id);
  sendSuccess(res, result);
}

export async function handleUpdateRoute(
  req: Request,
  res: Response
): Promise<void> {
  const route = await updateRoute(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, { route });
}

export async function handleUpdateRouteStatus(
  req: Request,
  res: Response
): Promise<void> {
  const route = await updateRouteStatus(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, { route });
}

export async function handleGetRouteCustomers(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getRouteCustomers(req.tenantShopId!, req.params.id);
  sendSuccess(res, result);
}

export async function handleReorderRouteCustomers(
  req: Request,
  res: Response
): Promise<void> {
  const result = await reorderRouteCustomers(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body.orderedCustomerIds
  );
  sendSuccess(res, result);
}
