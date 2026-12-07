import type { Request, Response } from 'express';
import {
  buildAdvancesCsv,
  buildCashMovementCsv,
  buildOutstandingDuesCsv,
  buildUnbilledDeliveriesCsv,
} from '../services/financeCsvService.ts';
import {
  getAdvancesReport,
  getBillingReport,
  getCashMovementReport,
  getCollectionsReport,
  getExpensesReport,
  getFinanceDashboard,
  getOutstandingDuesReport,
  getUnbilledDeliveriesReport,
} from '../services/financeReportService.ts';
import { runFinancialReconciliationReport } from '../services/financialReconciliationService.ts';
import { sendSuccess } from '../utils/response.ts';

function getQuery<T>(req: Request): T {
  return ((req as Request & { validatedQuery?: unknown }).validatedQuery ??
    req.query) as T;
}

export async function handleGetFinanceDashboard(req: Request, res: Response) {
  const q = getQuery<{ month?: string }>(req);
  const result = await getFinanceDashboard(req.tenantShopId!, q.month);
  sendSuccess(res, result);
}

export async function handleGetBillingReport(req: Request, res: Response) {
  const q = getQuery<{ billingMonth?: string }>(req);
  const result = await getBillingReport(req.tenantShopId!, q.billingMonth);
  sendSuccess(res, result);
}

export async function handleGetOutstandingDuesReport(
  req: Request,
  res: Response
) {
  const result = await getOutstandingDuesReport(req.tenantShopId!);
  sendSuccess(res, result);
}

export async function handleExportOutstandingDuesCsv(
  req: Request,
  res: Response
) {
  const result = await getOutstandingDuesReport(req.tenantShopId!);
  const csv = buildOutstandingDuesCsv(
    result.items as unknown as Array<Record<string, unknown>>
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="dailydoodh-outstanding-dues.csv"'
  );
  res.status(200).send(csv);
}

export async function handleGetCollectionsReport(req: Request, res: Response) {
  const q = getQuery<{ fromDate?: string; toDate?: string }>(req);
  const result = await getCollectionsReport({
    shopId: req.tenantShopId!,
    fromDate: q.fromDate,
    toDate: q.toDate,
  });
  sendSuccess(res, result);
}

export async function handleGetAdvancesReport(req: Request, res: Response) {
  const result = await getAdvancesReport(req.tenantShopId!);
  sendSuccess(res, result);
}

export async function handleExportAdvancesCsv(req: Request, res: Response) {
  const result = await getAdvancesReport(req.tenantShopId!);
  const csv = buildAdvancesCsv(
    result.items as unknown as Array<Record<string, unknown>>
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="dailydoodh-advances.csv"'
  );
  res.status(200).send(csv);
}

export async function handleGetExpensesReport(req: Request, res: Response) {
  const q = getQuery<{ fromDate?: string; toDate?: string }>(req);
  const result = await getExpensesReport({
    shopId: req.tenantShopId!,
    fromDate: q.fromDate,
    toDate: q.toDate,
  });
  sendSuccess(res, result);
}

export async function handleGetCashMovementReport(req: Request, res: Response) {
  const q = getQuery<{ fromDate?: string; toDate?: string }>(req);
  const result = await getCashMovementReport({
    shopId: req.tenantShopId!,
    fromDate: q.fromDate,
    toDate: q.toDate,
  });
  sendSuccess(res, result);
}

export async function handleExportCashMovementCsv(req: Request, res: Response) {
  const q = getQuery<{ fromDate?: string; toDate?: string }>(req);
  const result = await getCashMovementReport({
    shopId: req.tenantShopId!,
    fromDate: q.fromDate,
    toDate: q.toDate,
  });
  const csv = buildCashMovementCsv(
    result.byMethod as unknown as Array<Record<string, unknown>>,
    result.fromDate,
    result.toDate
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="dailydoodh-cash-movement.csv"'
  );
  res.status(200).send(csv);
}

export async function handleGetUnbilledDeliveriesReport(
  req: Request,
  res: Response
) {
  const q = getQuery<{ billingMonth?: string }>(req);
  const result = await getUnbilledDeliveriesReport(
    req.tenantShopId!,
    q.billingMonth
  );
  sendSuccess(res, result);
}

export async function handleExportUnbilledDeliveriesCsv(
  req: Request,
  res: Response
) {
  const q = getQuery<{ billingMonth?: string }>(req);
  const result = await getUnbilledDeliveriesReport(
    req.tenantShopId!,
    q.billingMonth
  );
  const csv = buildUnbilledDeliveriesCsv(
    result.items as unknown as Array<Record<string, unknown>>
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="dailydoodh-unbilled-deliveries.csv"'
  );
  res.status(200).send(csv);
}

export async function handleGetFinancialReconciliation(
  req: Request,
  res: Response
) {
  const report = await runFinancialReconciliationReport(req.tenantShopId!);
  sendSuccess(res, report);
}
