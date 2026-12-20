import type { Request, Response } from 'express';
import { getCustomerCsvTemplate } from '../services/csvService.ts';
import {
  commitCustomerCsvImport,
  previewCustomerCsvImport,
} from '../services/customerImportService.ts';
import {
  assignCustomer,
  bulkAssignCustomers,
  createCustomer,
  exportCustomersCsv,
  findDuplicateCustomersInShop,
  getCustomerAssignmentHistory,
  getCustomerDetail,
  getCustomerOpeningBalanceHistory,
  getCustomerStatusHistory,
  listCustomers,
  transitionCustomerStatus,
  updateCustomer,
} from '../services/customerService.ts';
import { onboardCustomerUnified } from '../services/customerOnboardingService.ts';
import { getShopUsageSummary } from '../services/entitlementService.ts';
import { sendSuccess } from '../utils/response.ts';

type ReqWithValidatedQuery = Request & { validatedQuery?: Record<string, unknown> };

export async function handleListCustomers(
  req: Request,
  res: Response
): Promise<void> {
  const rawQuery = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as Record<string, unknown>;
  const filters = {
    search: rawQuery.search as string | undefined,
    status: rawQuery.status as 'ALL' | 'ACTIVE' | 'PAUSED' | 'INACTIVE' | undefined,
    assignedEmployeeId: rawQuery.assignedEmployeeId as string | undefined,
    routeId: rawQuery.routeId as string | undefined,
    locality: rawQuery.locality as string | undefined,
    unassignedOnly: rawQuery.unassignedOnly === 'true',
    sortBy: rawQuery.sortBy as
      | 'createdAt'
      | 'fullName'
      | 'customerCode'
      | 'deliverySequence'
      | undefined,
    sortDir: rawQuery.sortDir as 'asc' | 'desc' | undefined,
    page: rawQuery.page ? Number(rawQuery.page) : 1,
    limit: rawQuery.limit ? Number(rawQuery.limit) : 20,
  };

  const [data, usage] = await Promise.all([
    listCustomers(req.tenantShopId!, filters),
    getShopUsageSummary(req.tenantShopId!),
  ]);
  sendSuccess(res, { ...data, usage });
}

export async function handleCheckCustomerDuplicate(
  req: Request,
  res: Response
): Promise<void> {
  const rawQuery = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as Record<string, string | undefined>;
  const result = await findDuplicateCustomersInShop(req.tenantShopId!, rawQuery);
  sendSuccess(res, result);
}

export async function handleCreateCustomer(
  req: Request,
  res: Response
): Promise<void> {
  const customer = await createCustomer(
    req.tenantShopId!,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, { customer }, 201);
}

export async function handleOnboardCustomer(
  req: Request,
  res: Response
): Promise<void> {
  const result = await onboardCustomerUnified(
    req.tenantShopId!,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, result, result.idempotentReplay ? 200 : 201);
}

export async function handleGetCustomer(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getCustomerDetail(req.tenantShopId!, req.params.id);
  sendSuccess(res, result);
}

export async function handleUpdateCustomer(
  req: Request,
  res: Response
): Promise<void> {
  const customer = await updateCustomer(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, { customer });
}

export async function handleUpdateCustomerStatus(
  req: Request,
  res: Response
): Promise<void> {
  const customer = await transitionCustomerStatus(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, { customer });
}

export async function handleAssignCustomer(
  req: Request,
  res: Response
): Promise<void> {
  const customer = await assignCustomer(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, { customer });
}

export async function handleBulkAssignCustomers(
  req: Request,
  res: Response
): Promise<void> {
  const result = await bulkAssignCustomers(
    req.tenantShopId!,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleGetCustomerStatusHistory(
  req: Request,
  res: Response
): Promise<void> {
  const items = await getCustomerStatusHistory(req.tenantShopId!, req.params.id);
  sendSuccess(res, { items });
}

export async function handleGetCustomerAssignmentHistory(
  req: Request,
  res: Response
): Promise<void> {
  const items = await getCustomerAssignmentHistory(
    req.tenantShopId!,
    req.params.id
  );
  sendSuccess(res, { items });
}

export async function handleGetCustomerOpeningBalanceHistory(
  req: Request,
  res: Response
): Promise<void> {
  const items = await getCustomerOpeningBalanceHistory(
    req.tenantShopId!,
    req.params.id
  );
  sendSuccess(res, { items });
}

export async function handleDownloadCsvTemplate(
  _req: Request,
  res: Response
): Promise<void> {
  const csv = getCustomerCsvTemplate();
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="dailydoodh-customers-template.csv"'
  );
  res.status(200).send(csv);
}

export async function handlePreviewCustomerCsvImport(
  req: Request,
  res: Response
): Promise<void> {
  const preview = await previewCustomerCsvImport(
    req.tenantShopId!,
    req.body.csvContent
  );
  sendSuccess(res, preview);
}

export async function handleCommitCustomerCsvImport(
  req: Request,
  res: Response
): Promise<void> {
  const result = await commitCustomerCsvImport(
    req.tenantShopId!,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, result, 201);
}

export async function handleExportCustomers(
  req: Request,
  res: Response
): Promise<void> {
  const rawQuery = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as Record<string, unknown>;
  const csv = await exportCustomersCsv(req.tenantShopId!, {
    search: rawQuery.search as string | undefined,
    status: rawQuery.status as 'ALL' | 'ACTIVE' | 'PAUSED' | 'INACTIVE' | undefined,
    assignedEmployeeId: rawQuery.assignedEmployeeId as string | undefined,
    routeId: rawQuery.routeId as string | undefined,
    locality: rawQuery.locality as string | undefined,
    unassignedOnly: rawQuery.unassignedOnly === 'true',
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="dailydoodh-customers.csv"'
  );
  res.status(200).send(csv);
}
