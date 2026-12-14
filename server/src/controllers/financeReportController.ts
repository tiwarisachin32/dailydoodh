import type { Request, Response } from 'express';
import {
  buildAdvancesCsv,
  buildCashMovementCsv,
  buildFulfilmentOperationsCsv,
  buildMonthlyInvoicesCsv,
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
  getFulfilmentOperationsReport,
  getOutstandingDuesReport,
  getUnbilledDeliveriesReport,
  type ReportFulfilmentFilter,
} from '../services/financeReportService.ts';
import { runFinancialReconciliationReport } from '../services/financialReconciliationService.ts';
import { sanitizeDownloadFilename } from '../utils/pdfShared.ts';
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
  const q = getQuery<{
    billingMonth?: string;
    fulfilmentMode?: ReportFulfilmentFilter;
  }>(req);
  const result = await getBillingReport(
    req.tenantShopId!,
    q.billingMonth,
    q.fulfilmentMode
  );
  sendSuccess(res, result);
}

export async function handleExportBillingReportCsv(req: Request, res: Response) {
  const q = getQuery<{
    billingMonth?: string;
    fulfilmentMode?: ReportFulfilmentFilter;
  }>(req);
  const result = await getBillingReport(
    req.tenantShopId!,
    q.billingMonth,
    q.fulfilmentMode
  );
  const csv = buildMonthlyInvoicesCsv(
    result.items as unknown as Array<Record<string, unknown>>
  );
  const safeFilename = sanitizeDownloadFilename(
    `dailydoodh-billing-report-${result.billingMonth}`,
    '.csv',
    'dailydoodh-billing-report'
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${safeFilename}"`
  );
  res.status(200).send(csv);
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
  const q = getQuery<{
    billingMonth?: string;
    fulfilmentMode?: ReportFulfilmentFilter;
  }>(req);
  const result = await getUnbilledDeliveriesReport(
    req.tenantShopId!,
    q.billingMonth,
    q.fulfilmentMode
  );
  sendSuccess(res, result);
}

export async function handleExportUnbilledDeliveriesCsv(
  req: Request,
  res: Response
) {
  const q = getQuery<{
    billingMonth?: string;
    fulfilmentMode?: ReportFulfilmentFilter;
  }>(req);
  const result = await getUnbilledDeliveriesReport(
    req.tenantShopId!,
    q.billingMonth,
    q.fulfilmentMode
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

export async function handleGetFulfilmentOperationsReport(
  req: Request,
  res: Response
) {
  const q = getQuery<{
    fromDate?: string;
    toDate?: string;
    month?: string;
    fulfilmentMode?: ReportFulfilmentFilter;
    shift?: 'ALL' | 'MORNING' | 'EVENING';
    search?: string;
  }>(req);
  const result = await getFulfilmentOperationsReport({
    shopId: req.tenantShopId!,
    fromDate: q.fromDate,
    toDate: q.toDate,
    month: q.month,
    fulfilmentMode: q.fulfilmentMode,
    shift: q.shift,
    search: q.search,
  });
  sendSuccess(res, result);
}

export async function handleExportFulfilmentOperationsCsv(
  req: Request,
  res: Response
) {
  const q = getQuery<{
    fromDate?: string;
    toDate?: string;
    month?: string;
    fulfilmentMode?: ReportFulfilmentFilter;
    shift?: 'ALL' | 'MORNING' | 'EVENING';
    search?: string;
  }>(req);
  const result = await getFulfilmentOperationsReport({
    shopId: req.tenantShopId!,
    fromDate: q.fromDate,
    toDate: q.toDate,
    month: q.month,
    fulfilmentMode: q.fulfilmentMode,
    shift: q.shift,
    search: q.search,
  });
  const csv = buildFulfilmentOperationsCsv(
    result as unknown as Parameters<typeof buildFulfilmentOperationsCsv>[0]
  );
  const safeFilename = sanitizeDownloadFilename(
    `dailydoodh-operations-report-${result.fromDate}-to-${result.toDate}`,
    '.csv',
    'dailydoodh-operations-report'
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${safeFilename}"`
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
