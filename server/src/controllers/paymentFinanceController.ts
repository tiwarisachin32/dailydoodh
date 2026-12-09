import type { Request, Response } from 'express';
import {
  getCustomerAccountOverview,
  getCustomerLedgerEntries,
  initializeOpeningBalances,
  previewOpeningBalancesMigration,
} from '../services/customerAccountService.ts';
import {
  buildCustomerLedgerCsv,
  buildPaymentsHistoryCsv,
} from '../services/financeCsvService.ts';
import {
  allocatePaymentCredits,
  createCustomerRefund,
  createFinancialAdjustment,
  getPaymentDetail,
  listCustomerRefunds,
  listFinancialAdjustments,
  listPayments,
  previewCustomerPayment,
  recordCustomerPayment,
  reverseCustomerPayment,
  reverseFinancialAdjustment,
  unallocateCustomerPayment,
} from '../services/paymentService.ts';
import {
  generatePaymentReceiptPdfBuffer,
  generateRefundReceiptPdfBuffer,
} from '../services/receiptPdfService.ts';
import { getCustomerAccountStatement } from '../services/customerAccountStatementService.ts';
import { generateCustomerAccountStatementPdfBuffer } from '../services/customerAccountStatementPdfService.ts';
import { sanitizeDownloadFilename } from '../utils/pdfShared.ts';
import { sendSuccess } from '../utils/response.ts';

function getQuery<T>(req: Request): T {
  return ((req as Request & { validatedQuery?: unknown }).validatedQuery ??
    req.query) as T;
}

export async function handlePreviewPayment(req: Request, res: Response) {
  const preview = await previewCustomerPayment(req.tenantShopId!, req.body);
  sendSuccess(res, preview);
}

export async function handleRecordPayment(req: Request, res: Response) {
  const result = await recordCustomerPayment(
    req.tenantShopId!,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result, 201);
}

export async function handleListPayments(req: Request, res: Response) {
  const q = getQuery<{
    customerId?: string;
    fromDate?: string;
    toDate?: string;
    paymentMethod?: string;
    paymentStatus?: string;
    collectedByEmployeeId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }>(req);
  const result = await listPayments({
    shopId: req.tenantShopId!,
    ...q,
    page: q.page ? Number(q.page) : undefined,
    limit: q.limit ? Number(q.limit) : undefined,
  });
  sendSuccess(res, {
    items: result.items,
    pagination: result.pagination,
  });
}

export async function handleExportPaymentsCsv(req: Request, res: Response) {
  const q = getQuery<{
    customerId?: string;
    fromDate?: string;
    toDate?: string;
    paymentMethod?: string;
    paymentStatus?: string;
    collectedByEmployeeId?: string;
    search?: string;
  }>(req);
  const result = await listPayments({
    shopId: req.tenantShopId!,
    ...q,
    page: 1,
    limit: 5000,
  });
  const csv = buildPaymentsHistoryCsv(
    result.allItems as unknown as Array<Record<string, unknown>>
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="dailydoodh-payments.csv"'
  );
  res.status(200).send(csv);
}

export async function handleGetPaymentDetail(req: Request, res: Response) {
  const detail = await getPaymentDetail(req.tenantShopId!, req.params.id);
  sendSuccess(res, detail);
}

export async function handleDownloadPaymentPdf(req: Request, res: Response) {
  const q = getQuery<{ download?: string }>(req);
  const isDownload = q.download === '1' || q.download === 'true';
  const { buffer, filename } = await generatePaymentReceiptPdfBuffer(
    req.tenantShopId!,
    req.params.id
  );
  const safeFilename = sanitizeDownloadFilename(filename, '.pdf', 'payment-receipt');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${isDownload ? 'attachment' : 'inline'}; filename="${safeFilename}"`
  );
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.status(200).send(buffer);
}

export async function handleAllocatePayment(req: Request, res: Response) {
  const result = await allocatePaymentCredits(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleUnallocatePayment(req: Request, res: Response) {
  const result = await unallocateCustomerPayment(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleReversePayment(req: Request, res: Response) {
  const result = await reverseCustomerPayment(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleGetCustomerAccountOverview(
  req: Request,
  res: Response
) {
  const overview = await getCustomerAccountOverview(
    req.tenantShopId!,
    req.params.id
  );
  sendSuccess(res, overview);
}

export async function handleGetCustomerLedger(req: Request, res: Response) {
  const q = getQuery<{
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
  }>(req);
  const result = await getCustomerLedgerEntries({
    shopId: req.tenantShopId!,
    customerId: req.params.id,
    fromDate: q.fromDate,
    toDate: q.toDate,
    page: q.page ? Number(q.page) : undefined,
    limit: q.limit ? Number(q.limit) : undefined,
  });
  sendSuccess(res, {
    customer: result.customer,
    fromDate: result.fromDate,
    toDate: result.toDate,
    openingBalanceBeforeRangePaise: result.openingBalanceBeforeRangePaise,
    openingBalanceBeforeRangeLabel: result.openingBalanceBeforeRangeLabel,
    periodDebitsPaise: result.periodDebitsPaise,
    periodCreditsPaise: result.periodCreditsPaise,
    closingBalancePaise: result.closingBalancePaise,
    items: result.items,
    pagination: result.pagination,
  });
}

export async function handleExportCustomerLedgerCsv(
  req: Request,
  res: Response
) {
  const q = getQuery<{ fromDate?: string; toDate?: string }>(req);
  const result = await getCustomerLedgerEntries({
    shopId: req.tenantShopId!,
    customerId: req.params.id,
    fromDate: q.fromDate,
    toDate: q.toDate,
    page: 1,
    limit: 500,
  });
  const csv = buildCustomerLedgerCsv({
    customer: result.customer as unknown as Record<string, unknown>,
    openingBalanceBeforeRangePaise: result.openingBalanceBeforeRangePaise,
    items: result.allFilteredItems as unknown as Array<Record<string, unknown>>,
  });
  const safeFilename = sanitizeDownloadFilename(
    `dailydoodh-ledger-${result.customer.customerCode}`,
    '.csv',
    'dailydoodh-ledger'
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${safeFilename}"`
  );
  res.status(200).send(csv);
}

export async function handleGetCustomerAccountStatement(
  req: Request,
  res: Response
) {
  const q = getQuery<{ fromDate?: string; toDate?: string }>(req);
  const statement = await getCustomerAccountStatement({
    shopId: req.tenantShopId!,
    customerId: req.params.id,
    fromDate: q.fromDate,
    toDate: q.toDate,
  });
  sendSuccess(res, statement);
}

export async function handleDownloadCustomerAccountStatementPdf(
  req: Request,
  res: Response
) {
  const q = getQuery<{
    fromDate?: string;
    toDate?: string;
    download?: string;
  }>(req);
  const isDownload = q.download === '1' || q.download === 'true';
  const { buffer, filename } = await generateCustomerAccountStatementPdfBuffer({
    shopId: req.tenantShopId!,
    customerId: req.params.id,
    fromDate: q.fromDate,
    toDate: q.toDate,
  });
  const safeFilename = sanitizeDownloadFilename(filename, '.pdf', 'account-statement');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${isDownload ? 'attachment' : 'inline'}; filename="${safeFilename}"`
  );
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.status(200).send(buffer);
}

export async function handleListFinancialAdjustments(
  req: Request,
  res: Response
) {
  const q = getQuery<{ customerId?: string; status?: string }>(req);
  const items = await listFinancialAdjustments({
    shopId: req.tenantShopId!,
    customerId: q.customerId,
    status: q.status,
  });
  sendSuccess(res, { items });
}

export async function handleCreateFinancialAdjustment(
  req: Request,
  res: Response
) {
  const result = await createFinancialAdjustment(
    req.tenantShopId!,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result, 201);
}

export async function handleReverseFinancialAdjustment(
  req: Request,
  res: Response
) {
  const result = await reverseFinancialAdjustment(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleListCustomerRefunds(req: Request, res: Response) {
  const q = getQuery<{ customerId?: string }>(req);
  const items = await listCustomerRefunds({
    shopId: req.tenantShopId!,
    customerId: q.customerId,
  });
  sendSuccess(res, { items });
}

export async function handleCreateCustomerRefund(req: Request, res: Response) {
  const result = await createCustomerRefund(
    req.tenantShopId!,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result, 201);
}

export async function handleDownloadCustomerRefundPdf(
  req: Request,
  res: Response
) {
  const q = getQuery<{ download?: string }>(req);
  const isDownload = q.download === '1' || q.download === 'true';
  const { buffer, filename } = await generateRefundReceiptPdfBuffer(
    req.tenantShopId!,
    req.params.id
  );
  const safeFilename = sanitizeDownloadFilename(filename, '.pdf', 'refund-receipt');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${isDownload ? 'attachment' : 'inline'}; filename="${safeFilename}"`
  );
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.status(200).send(buffer);
}

export async function handlePreviewOpeningBalancesMigration(
  req: Request,
  res: Response
) {
  const result = await previewOpeningBalancesMigration(req.tenantShopId!);
  sendSuccess(res, result);
}

export async function handleInitializeOpeningBalances(
  req: Request,
  res: Response
) {
  const result = await initializeOpeningBalances({
    shopId: req.tenantShopId!,
    actorUserId: req.auth!.user._id,
    actorRole: req.auth!.user.role,
    customerIds: req.body.customerIds,
    confirm: req.body.confirm,
    operationId: req.body.operationId,
  });
  sendSuccess(res, result);
}
