import type { Request, Response } from 'express';
import {
  createEmployee,
  exportEmployeesCsv,
  getEmployeeAssignedCustomers,
  getEmployeeDetail,
  getEmployeeHistory,
  listEmployees,
  resetEmployeePassword,
  updateEmployee,
  updateEmployeePermissions,
  updateEmployeeStatus,
} from '../services/employeeService.ts';
import { getShopUsageSummary } from '../services/entitlementService.ts';
import { sendSuccess } from '../utils/response.ts';

type ReqWithValidatedQuery = Request & { validatedQuery?: Record<string, unknown> };

export async function handleListEmployees(
  req: Request,
  res: Response
): Promise<void> {
  const query = ((req as ReqWithValidatedQuery).validatedQuery ??
    req.query) as Parameters<typeof listEmployees>[1];
  const [data, usage] = await Promise.all([
    listEmployees(req.tenantShopId!, query),
    getShopUsageSummary(req.tenantShopId!),
  ]);
  sendSuccess(res, {
    ...data,
    usage,
    moduleEntitlements: req.moduleEntitlements ?? null,
  });
}

export async function handleCreateEmployee(
  req: Request,
  res: Response
): Promise<void> {
  const result = await createEmployee(
    req.tenantShopId!,
    req.auth!.user._id,
    req.body,
    {
      subscriptionRecord: req.subscriptionRecord,
      moduleEntitlements: req.moduleEntitlements,
    }
  );
  sendSuccess(res, result, 201);
}

export async function handleGetEmployee(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getEmployeeDetail(req.tenantShopId!, req.params.id);
  sendSuccess(res, {
    ...result,
    moduleEntitlements: req.moduleEntitlements ?? null,
  });
}

export async function handleUpdateEmployee(
  req: Request,
  res: Response
): Promise<void> {
  const employee = await updateEmployee(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, { employee });
}

export async function handleUpdateEmployeeStatus(
  req: Request,
  res: Response
): Promise<void> {
  const result = await updateEmployeeStatus(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleUpdateEmployeePermissions(
  req: Request,
  res: Response
): Promise<void> {
  const employee = await updateEmployeePermissions(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body,
    {
      subscriptionRecord: req.subscriptionRecord,
      moduleEntitlements: req.moduleEntitlements,
    }
  );
  sendSuccess(res, { employee });
}

export async function handleResetEmployeePassword(
  req: Request,
  res: Response
): Promise<void> {
  const result = await resetEmployeePassword(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleGetEmployeeCustomers(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getEmployeeAssignedCustomers(
    req.tenantShopId!,
    req.params.id
  );
  sendSuccess(res, result);
}

export async function handleGetEmployeeHistory(
  req: Request,
  res: Response
): Promise<void> {
  const result = await getEmployeeHistory(req.tenantShopId!, req.params.id);
  sendSuccess(res, result);
}

export async function handleExportEmployees(
  req: Request,
  res: Response
): Promise<void> {
  const csv = await exportEmployeesCsv(req.tenantShopId!);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="dailydoodh-employees.csv"'
  );
  res.status(200).send(csv);
}
