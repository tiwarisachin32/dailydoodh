import { PassThrough } from 'node:stream';
import type { Request, Response } from 'express';
import { env } from '../config/env.ts';
import {
  closeBillingPeriod,
  generateCustomerInvoice,
  getBillingSummary,
  getBulkBillingJobDetail,
  getInvoiceDetail,
  getMonthlyBillingCompleteness,
  listBillingPeriods,
  listBulkBillingJobs,
  listInvoices,
  previewCustomerMonthlyInvoice,
  reissueInvoice,
  reopenBillingPeriod,
  retryBulkMonthlyBillingJob,
  startBulkMonthlyBillingJob,
  voidInvoice,
} from '../services/billingService.ts';
import { buildMonthlyInvoicesCsv } from '../services/financeCsvService.ts';
import {
  acquireShopBulkExportSlot,
  type BulkInvoiceDownloadFormat,
  generateInvoicePdfBuffer,
  streamBulkCombinedInvoicesPdf,
  streamBulkInvoicesZip,
  validateBulkInvoiceExportSelection,
} from '../services/invoicePdfService.ts';
import { sanitizeDownloadFilename } from '../utils/pdfShared.ts';
import { sendSuccess } from '../utils/response.ts';

function getQuery<T>(req: Request): T {
  return ((req as Request & { validatedQuery?: unknown }).validatedQuery ??
    req.query) as T;
}

export async function handleListBillingPeriods(req: Request, res: Response) {
  const periods = await listBillingPeriods(req.tenantShopId!);
  sendSuccess(res, { items: periods });
}

export async function handleGetBillingSummary(req: Request, res: Response) {
  const query = getQuery<{ billingMonth?: string }>(req);
  const summary = await getBillingSummary(req.tenantShopId!, query.billingMonth);
  sendSuccess(res, summary);
}

export async function handleGetBillingCompleteness(req: Request, res: Response) {
  const query = getQuery<{ customerId?: string }>(req);
  const completeness = await getMonthlyBillingCompleteness(
    req.tenantShopId!,
    req.params.month,
    query.customerId
  );
  sendSuccess(res, completeness);
}

export async function handlePreviewInvoice(req: Request, res: Response) {
  const preview = await previewCustomerMonthlyInvoice(
    req.tenantShopId!,
    req.body
  );
  sendSuccess(res, preview);
}

export async function handleGenerateInvoice(req: Request, res: Response) {
  const result = await generateCustomerInvoice(
    req.tenantShopId!,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result, 201);
}

export async function handleBulkGenerateInvoices(req: Request, res: Response) {
  const result = await startBulkMonthlyBillingJob(
    req.tenantShopId!,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result, 201);
}

export async function handleListBulkBillingJobs(req: Request, res: Response) {
  const query = getQuery<{ billingMonth?: string }>(req);
  const items = await listBulkBillingJobs(req.tenantShopId!, query.billingMonth);
  sendSuccess(res, { items });
}

export async function handleGetBulkBillingJob(req: Request, res: Response) {
  const job = await getBulkBillingJobDetail(req.tenantShopId!, req.params.id);
  sendSuccess(res, { job });
}

export async function handleRetryBulkBillingJob(req: Request, res: Response) {
  const result = await retryBulkMonthlyBillingJob(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleListInvoices(req: Request, res: Response) {
  const q = getQuery<{
    billingMonth?: string;
    customerId?: string;
    invoiceStatus?: string;
    paymentStatus?: string;
    fulfilmentMode?: 'ALL' | 'HOME_DELIVERY' | 'STORE_PICKUP';
    overdueOnly?: string;
    search?: string;
    page?: number;
    limit?: number;
  }>(req);
  const result = await listInvoices({
    shopId: req.tenantShopId!,
    billingMonth: q.billingMonth,
    customerId: q.customerId,
    invoiceStatus: q.invoiceStatus,
    paymentStatus: q.paymentStatus,
    fulfilmentMode: q.fulfilmentMode,
    overdueOnly: q.overdueOnly === 'true',
    search: q.search,
    page: q.page ? Number(q.page) : undefined,
    limit: q.limit ? Number(q.limit) : undefined,
    includeAllItems: false,
  });
  sendSuccess(res, {
    items: result.items,
    pagination: result.pagination,
    bulkDownloadLimit: env.bulkInvoiceMaxBatch,
  });
}

export async function handleExportInvoicesCsv(req: Request, res: Response) {
  const q = getQuery<{
    billingMonth?: string;
    customerId?: string;
    invoiceStatus?: string;
    paymentStatus?: string;
    fulfilmentMode?: 'ALL' | 'HOME_DELIVERY' | 'STORE_PICKUP';
    overdueOnly?: string;
    search?: string;
  }>(req);
  const result = await listInvoices({
    shopId: req.tenantShopId!,
    billingMonth: q.billingMonth,
    customerId: q.customerId,
    invoiceStatus: q.invoiceStatus,
    paymentStatus: q.paymentStatus,
    fulfilmentMode: q.fulfilmentMode,
    overdueOnly: q.overdueOnly === 'true',
    search: q.search,
    page: 1,
    limit: 5000,
  });
  const csv = buildMonthlyInvoicesCsv(
    result.allItems as unknown as Array<Record<string, unknown>>
  );
  const safeFilename = sanitizeDownloadFilename(
    `dailydoodh-invoices-${q.billingMonth || 'all'}`,
    '.csv',
    'dailydoodh-invoices'
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${safeFilename}"`
  );
  res.status(200).send(csv);
}

export async function handleGetInvoiceDetail(req: Request, res: Response) {
  const detail = await getInvoiceDetail(req.tenantShopId!, req.params.id);
  sendSuccess(res, detail);
}

export async function handleDownloadInvoicePdf(req: Request, res: Response) {
  const q = getQuery<{ download?: string }>(req);
  const isDownload = q.download === '1' || q.download === 'true';
  const { buffer, filename } = await generateInvoicePdfBuffer(
    req.tenantShopId!,
    req.params.id
  );
  const safeFilename = sanitizeDownloadFilename(filename, '.pdf', 'invoice');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${isDownload ? 'attachment' : 'inline'}; filename="${safeFilename}"`
  );
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.status(200).send(buffer);
}

export async function handleBulkDownloadInvoicesPdf(
  req: Request,
  res: Response
) {
  const { invoiceIds, format } = req.body as {
    invoiceIds: string[];
    format: BulkInvoiceDownloadFormat;
  };
  const shopId = req.tenantShopId!;

  // Validate tenant ownership & batch cap BEFORE acquiring slot or sending headers
  const batch = await validateBulkInvoiceExportSelection(
    shopId,
    invoiceIds,
    format
  );

  const releaseSlot = acquireShopBulkExportSlot(shopId);
  const abortController = new AbortController();
  const timeoutHandle = setTimeout(() => {
    abortController.abort();
  }, 90_000);
  timeoutHandle.unref?.();

  const onResClose = () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  };
  res.on('close', onResClose);

  try {
    res.setHeader(
      'Content-Type',
      format === 'ZIP' ? 'application/zip' : 'application/pdf'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${batch.archiveFilename}"`
    );
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200);

    if (format === 'COMBINED_PDF') {
      const pass = new PassThrough();
      pass.pipe(res);
      await streamBulkCombinedInvoicesPdf({
        shopId,
        orderedInvoiceIds: batch.orderedInvoiceIds,
        billingMonthTag: batch.billingMonthTag,
        outputStream: pass,
        signal: abortController.signal,
      });
    } else {
      await streamBulkInvoicesZip({
        shopId,
        orderedInvoiceIds: batch.orderedInvoiceIds,
        outputStream: res,
        signal: abortController.signal,
      });
      if (!res.writableEnded && !res.destroyed) {
        res.end();
      }
    }
  } finally {
    clearTimeout(timeoutHandle);
    res.off('close', onResClose);
    releaseSlot();
  }
}

export async function handleVoidInvoice(req: Request, res: Response) {
  const result = await voidInvoice(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleReissueInvoice(req: Request, res: Response) {
  const result = await reissueInvoice(
    req.tenantShopId!,
    req.params.id,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result, 201);
}

export async function handleCloseBillingPeriod(req: Request, res: Response) {
  const result = await closeBillingPeriod(
    req.tenantShopId!,
    req.params.month,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result);
}

export async function handleReopenBillingPeriod(req: Request, res: Response) {
  const result = await reopenBillingPeriod(
    req.tenantShopId!,
    req.params.month,
    req.auth!.user._id,
    req.auth!.user.role,
    req.body
  );
  sendSuccess(res, result);
}
