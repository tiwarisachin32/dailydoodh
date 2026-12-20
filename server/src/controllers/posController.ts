import type { Request, Response } from 'express';
import { USER_ROLES } from '../constants/domain.ts';
import {
  previewPosBilling,
  searchPosCustomers,
  type PosPreviewRequestInput,
} from '../services/posBillingService.ts';
import {
  getEmployeePosCatalog,
  getEmployeePosFoundation,
  getShopPosCatalog,
  getShopPosFoundation,
} from '../services/posFoundationService.ts';
import { sendSuccess } from '../utils/response.ts';

type ReqWithValidatedQuery = Request & { validatedQuery?: Record<string, unknown> };

export async function handleGetShopPosFoundation(
  req: Request,
  res: Response
): Promise<void> {
  const data = await getShopPosFoundation(req.tenantShopId!, {
    subscriptionRecord: req.subscriptionRecord,
    subscriptionState: req.subscriptionState,
  });
  sendSuccess(res, data);
}

export async function handleGetShopPosCatalog(
  req: Request,
  res: Response
): Promise<void> {
  const query = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as { search?: string; category?: string; selectableOnly?: string };
  const data = await getShopPosCatalog(req.tenantShopId!, query, {
    subscriptionRecord: req.subscriptionRecord,
    subscriptionState: req.subscriptionState,
  });
  sendSuccess(res, data);
}

export async function handleSearchShopPosCustomers(
  req: Request,
  res: Response
): Promise<void> {
  const query = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as { search?: string; limit?: number };
  const data = await searchPosCustomers(req.tenantShopId!, query, {
    subscriptionRecord: req.subscriptionRecord,
    subscriptionState: req.subscriptionState,
  });
  sendSuccess(res, data);
}

export async function handlePreviewShopPosBilling(
  req: Request,
  res: Response
): Promise<void> {
  const data = await previewPosBilling({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.SHOP_OWNER,
    payload: req.body as PosPreviewRequestInput,
    subscriptionRecord: req.subscriptionRecord,
    subscriptionState: req.subscriptionState,
  });
  sendSuccess(res, data);
}

export async function handleGetEmployeePosFoundation(
  req: Request,
  res: Response
): Promise<void> {
  const ctx = req.employeeContext!;
  const data = await getEmployeePosFoundation(
    ctx,
    req.tenantShopId!,
    Boolean(req.subscriptionState?.canMutateBusinessData),
    {
      subscriptionRecord: req.subscriptionRecord,
      subscriptionState: req.subscriptionState,
    }
  );
  sendSuccess(res, data);
}

export async function handleGetEmployeePosCatalog(
  req: Request,
  res: Response
): Promise<void> {
  const query = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as { search?: string; category?: string; selectableOnly?: string };
  const data = await getEmployeePosCatalog(req.tenantShopId!, query, {
    subscriptionRecord: req.subscriptionRecord,
    subscriptionState: req.subscriptionState,
  });
  sendSuccess(res, data);
}

export async function handleSearchEmployeePosCustomers(
  req: Request,
  res: Response
): Promise<void> {
  const query = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as { search?: string; limit?: number };
  const data = await searchPosCustomers(req.tenantShopId!, query, {
    subscriptionRecord: req.subscriptionRecord,
    subscriptionState: req.subscriptionState,
  });
  sendSuccess(res, data);
}

export async function handlePreviewEmployeePosBilling(
  req: Request,
  res: Response
): Promise<void> {
  const data = await previewPosBilling({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    actorRole: USER_ROLES.DELIVERY_EMPLOYEE,
    employeeContext: req.employeeContext!,
    payload: req.body as PosPreviewRequestInput,
    subscriptionRecord: req.subscriptionRecord,
    subscriptionState: req.subscriptionState,
  });
  sendSuccess(res, data);
}
