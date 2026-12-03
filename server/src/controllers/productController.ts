import type { Request, Response } from 'express';
import {
  cancelFutureProductPrice,
  createProductPrice,
  listProductPrices,
} from '../services/productPriceService.ts';
import {
  createProduct,
  getProductDetail,
  listProducts,
  updateProduct,
  updateProductStatus,
} from '../services/productService.ts';
import { sendSuccess } from '../utils/response.ts';

type ReqWithValidatedQuery = Request & { validatedQuery?: Record<string, unknown> };

export async function handleListProducts(
  req: Request,
  res: Response
): Promise<void> {
  const query = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as Parameters<typeof listProducts>[1];
  const data = await listProducts(req.tenantShopId!, query);
  sendSuccess(res, data);
}

export async function handleCreateProduct(
  req: Request,
  res: Response
): Promise<void> {
  const result = await createProduct(
    req.tenantShopId!,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, result, 201);
}

export async function handleGetProduct(
  req: Request,
  res: Response
): Promise<void> {
  const data = await getProductDetail(req.tenantShopId!, req.params.id);
  sendSuccess(res, data);
}

export async function handleUpdateProduct(
  req: Request,
  res: Response
): Promise<void> {
  const product = await updateProduct(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, { product });
}

export async function handleUpdateProductStatus(
  req: Request,
  res: Response
): Promise<void> {
  const result = await updateProductStatus(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleListProductPrices(
  req: Request,
  res: Response
): Promise<void> {
  const data = await listProductPrices(req.tenantShopId!, req.params.id);
  sendSuccess(res, data);
}

export async function handleCreateProductPrice(
  req: Request,
  res: Response
): Promise<void> {
  const result = await createProductPrice(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, result, 201);
}

export async function handleCancelFutureProductPrice(
  req: Request,
  res: Response
): Promise<void> {
  const result = await cancelFutureProductPrice(
    req.tenantShopId!,
    req.params.id,
    req.params.priceId,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, result);
}
