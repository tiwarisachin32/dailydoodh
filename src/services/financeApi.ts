import type {
  AdjustmentKind,
  AdvancesReportResponse,
  AllocationCreditSourceType,
  AllocationTargetType,
  BillingCompletenessResponse,
  BillingPeriodRecord,
  BillingSummaryResponse,
  BulkBillingJobRecord,
  BulkInvoiceDownloadFormat,
  CashMovementReportResponse,
  CollectionsReportResponse,
  CustomerAccountOverviewResponse,
  CustomerAccountStatementResponse,
  CustomerLedgerResponse,
  CustomerPaymentRecord,
  CustomerRefundRecord,
  ExpenseCategoryRecord,
  ExpenseCategoryStatus,
  ExpenseRecord,
  ExpensesReportResponse,
  FinanceDashboardResponse,
  FinancialAdjustmentRecord,
  FinancialReconciliationReportResponse,
  FulfilmentOperationsReportResponse,
  InvoiceDetailResponse,
  InvoicePreviewResponse,
  InvoiceRecord,
  InvoiceType,
  LedgerDirection,
  OpeningBalanceMigrationPreviewResponse,
  OutstandingDuesReportResponse,
  PaymentAllocationStrategy,
  PaymentDetailResponse,
  PaymentMethod,
  PaymentPreviewResponse,
  ReportFulfilmentModeFilter,
  UnbilledDeliveriesReportResponse,
  WhatsAppSharePrepareResponse,
  WhatsAppShareType,
} from '../types/api';
import {
  ApiClientError,
  apiRequest,
  notifyUnauthorizedResponse,
} from './apiClient';
import { resolveApiUrl } from './apiConfig';
import {
  applyAuthHeadersForFetch,
  getAuthFetchCredentials,
} from './nativeAuthSession';
import { downloadAuthenticatedCsv } from './customerApi';
import {
  extractFilenameFromContentDisposition,
  sanitizeDocumentFilename,
  saveAuthenticatedDocument,
  validateDocumentResponse,
  type SupportedDocumentKind,
} from './nativeDocumentService';

export interface ManualAllocationPayload {
  targetType: AllocationTargetType;
  targetId: string;
  amountPaise: number;
}

function buildQs(params: Record<string, string | number | boolean | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '' && v !== null) {
      qs.set(k, String(v));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

async function fetchPdfDocument(params: {
  path: string;
  fallbackFilename: string;
  fallbackError: string;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; filename: string }> {
  const headers = await applyAuthHeadersForFetch(
    new Headers({
      Accept: 'application/pdf',
      'X-Requested-With': 'DailyDoodh',
    }),
    params.path
  );
  const response = await fetch(resolveApiUrl(params.path), {
    method: 'GET',
    credentials: getAuthFetchCredentials(),
    signal: params.signal,
    headers,
  });

  if (!response.ok) {
    let message = params.fallbackError;
    let code = 'PDF_GENERATION_FAILED';
    try {
      const json = (await response.json()) as {
        error?: { code?: string; message?: string };
      };
      if (json?.error?.message) message = json.error.message;
      if (json?.error?.code) code = json.error.code;
    } catch {
      // ignore non-json error body
    }
    notifyUnauthorizedResponse(response.status, params.path, code);
    throw new ApiClientError(response.status, code, message);
  }

  const blob = await response.blob();
  const validation = validateDocumentResponse({
    contentType: response.headers.get('content-type'),
    contentLengthHeader: response.headers.get('content-length'),
    sizeBytes: blob.size,
    kind: 'pdf',
  });
  if (!validation.valid) {
    throw new ApiClientError(
      response.status,
      validation.reason ?? 'INVALID_PDF_RESPONSE',
      validation.message ?? 'Server did not return a valid PDF document.'
    );
  }

  const rawName = extractFilenameFromContentDisposition(
    response.headers.get('content-disposition')
  );
  const filename = sanitizeDocumentFilename(
    rawName,
    params.fallbackFilename,
    'pdf'
  );
  return { blob, filename };
}

function triggerBlobDownload(
  blob: Blob,
  filename: string,
  kind: SupportedDocumentKind = 'pdf'
) {
  void saveAuthenticatedDocument({
    blob,
    filename,
    kind,
    title: filename,
  });
}

export const financeApi = {
  // Billing periods & summary
  async listBillingPeriods() {
    const res = await apiRequest<{ items: BillingPeriodRecord[] }>(
      '/api/shop/billing-periods'
    );
    return res.data.items;
  },

  async closeBillingPeriod(
    month: string,
    payload: { notes?: string | null; confirm: true }
  ) {
    const res = await apiRequest<{ billingPeriod: BillingPeriodRecord }>(
      `/api/shop/billing-periods/${month}/close`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return res.data.billingPeriod;
  },

  async reopenBillingPeriod(
    month: string,
    payload: { reason: string; expectedVersion: number }
  ) {
    const res = await apiRequest<{ billingPeriod: BillingPeriodRecord }>(
      `/api/shop/billing-periods/${month}/reopen`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return res.data.billingPeriod;
  },

  async getBillingSummary(billingMonth?: string) {
    const q = buildQs({ billingMonth });
    const res = await apiRequest<BillingSummaryResponse>(
      `/api/shop/billing/summary${q}`
    );
    return res.data;
  },

  async getBillingCompleteness(month: string, customerId?: string) {
    const q = buildQs({ customerId });
    const res = await apiRequest<BillingCompletenessResponse>(
      `/api/shop/billing-periods/${month}/completeness${q}`
    );
    return res.data;
  },

  // Invoices
  async previewInvoice(payload: {
    customerId: string;
    billingMonth: string;
    invoiceType?: InvoiceType;
    supplementsInvoiceId?: string | null;
    includePreCutoverDeliveries?: boolean;
    additionalChargePaise?: number;
    discountPaise?: number;
  }) {
    const res = await apiRequest<InvoicePreviewResponse>(
      '/api/shop/invoices/preview',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return res.data;
  },

  async generateInvoice(payload: {
    customerId: string;
    billingMonth: string;
    invoiceType?: InvoiceType;
    supplementsInvoiceId?: string | null;
    includePreCutoverDeliveries?: boolean;
    confirmPreCutoverInclusion?: boolean;
    preCutoverReason?: string | null;
    issueDate?: string;
    dueDate?: string;
    additionalChargePaise?: number;
    additionalChargeDescription?: string | null;
    discountPaise?: number;
    discountDescription?: string | null;
    notes?: string | null;
    operationId: string;
  }) {
    const res = await apiRequest<{ invoice: InvoiceRecord }>(
      '/api/shop/invoices/generate',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return res.data;
  },

  async startBulkBillingJob(payload: {
    billingMonth: string;
    customerIds?: string[];
    routeId?: string | null;
    assignedEmployeeId?: string | null;
    includePreCutoverDeliveries?: boolean;
    issueDate?: string;
    dueDate?: string;
    maxCustomers?: number;
    operationId: string;
  }) {
    const res = await apiRequest<{ job: BulkBillingJobRecord }>(
      '/api/shop/invoices/bulk-generate',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return res.data.job;
  },

  async listBulkBillingJobs(billingMonth?: string) {
    const q = buildQs({ billingMonth });
    const res = await apiRequest<{ items: BulkBillingJobRecord[] }>(
      `/api/shop/invoices/bulk-jobs${q}`
    );
    return res.data.items;
  },

  async getBulkBillingJob(id: string) {
    const res = await apiRequest<{ job: BulkBillingJobRecord }>(
      `/api/shop/invoices/bulk-jobs/${id}`
    );
    return res.data.job;
  },

  async retryBulkBillingJob(id: string, maxCustomers?: number) {
    const res = await apiRequest<{ job: BulkBillingJobRecord }>(
      `/api/shop/invoices/bulk-jobs/${id}/retry`,
      {
        method: 'POST',
        body: JSON.stringify(maxCustomers ? { maxCustomers } : {}),
      }
    );
    return res.data.job;
  },

  async listInvoices(params?: {
    billingMonth?: string;
    customerId?: string;
    invoiceStatus?: string;
    paymentStatus?: string;
    fulfilmentMode?: ReportFulfilmentModeFilter;
    overdueOnly?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const q = buildQs({
      billingMonth: params?.billingMonth,
      customerId: params?.customerId,
      invoiceStatus: params?.invoiceStatus,
      paymentStatus: params?.paymentStatus,
      fulfilmentMode: params?.fulfilmentMode,
      overdueOnly: params?.overdueOnly ? 'true' : undefined,
      search: params?.search,
      page: params?.page,
      limit: params?.limit,
    });
    const res = await apiRequest<{
      items: InvoiceRecord[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
      bulkDownloadLimit?: number;
    }>(`/api/shop/invoices${q}`);
    return res.data;
  },

  async exportInvoicesCsv(params?: {
    billingMonth?: string;
    customerId?: string;
    invoiceStatus?: string;
    paymentStatus?: string;
    fulfilmentMode?: ReportFulfilmentModeFilter;
    overdueOnly?: boolean;
    search?: string;
  }) {
    const q = buildQs({
      billingMonth: params?.billingMonth,
      customerId: params?.customerId,
      invoiceStatus: params?.invoiceStatus,
      paymentStatus: params?.paymentStatus,
      fulfilmentMode: params?.fulfilmentMode,
      overdueOnly: params?.overdueOnly ? 'true' : undefined,
      search: params?.search,
    });
    await downloadAuthenticatedCsv(
      `/api/shop/invoices/export${q}`,
      `dailydoodh-invoices-${params?.billingMonth || 'all'}.csv`
    );
  },

  async getInvoiceDetail(id: string) {
    const res = await apiRequest<InvoiceDetailResponse>(
      `/api/shop/invoices/${id}`
    );
    return res.data;
  },

  async getInvoicePdf(
    id: string,
    options?: { download?: boolean; signal?: AbortSignal }
  ): Promise<{ blob: Blob; filename: string }> {
    const query = options?.download ? '?download=1' : '';
    return fetchPdfDocument({
      path: `/api/shop/invoices/${encodeURIComponent(id)}/pdf${query}`,
      fallbackFilename: `DailyDoodh-Invoice-${id.slice(-6)}.pdf`,
      fallbackError: 'Unable to generate monthly invoice PDF.',
      signal: options?.signal,
    });
  },

  async downloadInvoicePdf(
    id: string,
    options?: { signal?: AbortSignal }
  ): Promise<{ filename: string }> {
    const { blob, filename } = await financeApi.getInvoicePdf(id, {
      download: true,
      signal: options?.signal,
    });
    triggerBlobDownload(blob, filename);
    return { filename };
  },

  async bulkDownloadInvoices(
    payload: {
      invoiceIds: string[];
      format: BulkInvoiceDownloadFormat;
    },
    options?: { signal?: AbortSignal }
  ): Promise<{ blob: Blob; filename: string }> {
    const endpoint = '/api/shop/invoices/bulk-download';
    const expectedExt = payload.format === 'ZIP' ? '.zip' : '.pdf';
    const expectedMime =
      payload.format === 'ZIP' ? 'application/zip' : 'application/pdf';

    const headers = await applyAuthHeadersForFetch(
      new Headers({
        'Content-Type': 'application/json',
        Accept: expectedMime,
        'X-Requested-With': 'DailyDoodh',
      }),
      endpoint
    );
    const response = await fetch(resolveApiUrl(endpoint), {
      method: 'POST',
      credentials: getAuthFetchCredentials(),
      signal: options?.signal,
      headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let message = 'Unable to download selected invoices.';
      let code = 'BULK_PDF_DOWNLOAD_FAILED';
      try {
        const json = (await response.json()) as {
          error?: { code?: string; message?: string };
        };
        if (json?.error?.message) message = json.error.message;
        if (json?.error?.code) code = json.error.code;
      } catch {
        // ignore non-json error body
      }
      notifyUnauthorizedResponse(response.status, endpoint, code);
      throw new ApiClientError(response.status, code, message);
    }

    const kind: SupportedDocumentKind = payload.format === 'ZIP' ? 'zip' : 'pdf';
    const blob = await response.blob();
    const validation = validateDocumentResponse({
      contentType: response.headers.get('content-type'),
      contentLengthHeader: response.headers.get('content-length'),
      sizeBytes: blob.size,
      kind,
    });
    if (!validation.valid) {
      throw new ApiClientError(
        response.status,
        validation.reason ?? 'INVALID_BULK_DOWNLOAD_RESPONSE',
        payload.format === 'ZIP'
          ? validation.message ?? 'Server did not return a valid ZIP archive.'
          : validation.message ??
            'Server did not return a valid combined PDF document.'
      );
    }

    const rawName = extractFilenameFromContentDisposition(
      response.headers.get('content-disposition')
    );
    const filename = sanitizeDocumentFilename(
      rawName,
      `DailyDoodh-Invoices${expectedExt}`,
      kind
    );
    return { blob, filename };
  },

  async downloadBulkInvoices(
    payload: {
      invoiceIds: string[];
      format: BulkInvoiceDownloadFormat;
    },
    options?: { signal?: AbortSignal }
  ): Promise<{ filename: string; sizeBytes: number }> {
    const { blob, filename } = await financeApi.bulkDownloadInvoices(
      payload,
      options
    );
    triggerBlobDownload(blob, filename, payload.format === 'ZIP' ? 'zip' : 'pdf');
    return { filename, sizeBytes: blob.size };
  },

  async voidInvoice(
    id: string,
    payload: {
      expectedVersion: number;
      reason: string;
      confirm: true;
      operationId?: string;
    }
  ) {
    const res = await apiRequest<{
      invoice: InvoiceRecord;
      customerNetBalancePaise: number;
    }>(`/api/shop/invoices/${id}/void`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async reissueInvoice(
    id: string,
    payload: {
      includePreCutoverDeliveries?: boolean;
      confirmPreCutoverInclusion?: boolean;
      preCutoverReason?: string | null;
      issueDate?: string;
      dueDate?: string;
      additionalChargePaise?: number;
      additionalChargeDescription?: string | null;
      discountPaise?: number;
      discountDescription?: string | null;
      notes?: string | null;
      operationId: string;
    }
  ) {
    const res = await apiRequest<{ invoice: InvoiceRecord }>(
      `/api/shop/invoices/${id}/reissue`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return res.data;
  },

  // Payments & Allocations
  async previewPayment(payload: {
    customerId: string;
    amountPaise: number;
    allocationStrategy?: PaymentAllocationStrategy;
    manualAllocations?: ManualAllocationPayload[];
  }) {
    const res = await apiRequest<PaymentPreviewResponse>(
      '/api/shop/payments/preview',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return res.data;
  },

  async recordPayment(payload: {
    customerId: string;
    amountPaise: number;
    paymentDate?: string;
    paymentMethod: PaymentMethod;
    referenceNumber?: string | null;
    notes?: string | null;
    allocationStrategy?: PaymentAllocationStrategy;
    manualAllocations?: ManualAllocationPayload[];
    operationId: string;
  }) {
    const res = await apiRequest<{
      payment: CustomerPaymentRecord;
      allocatedAmountPaise: number;
      unappliedAmountPaise: number;
      customerNetBalancePaise: number;
    }>('/api/shop/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async listPayments(params?: {
    customerId?: string;
    fromDate?: string;
    toDate?: string;
    paymentMethod?: PaymentMethod;
    paymentStatus?: string;
    collectedByEmployeeId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const q = buildQs({ ...params });
    const res = await apiRequest<{
      items: CustomerPaymentRecord[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/api/shop/payments${q}`);
    return res.data;
  },

  async exportPaymentsCsv(params?: {
    customerId?: string;
    fromDate?: string;
    toDate?: string;
    paymentMethod?: PaymentMethod;
    paymentStatus?: string;
    search?: string;
  }) {
    const q = buildQs({ ...params });
    await downloadAuthenticatedCsv(
      `/api/shop/payments/export${q}`,
      'dailydoodh-payments.csv'
    );
  },

  async getPaymentDetail(id: string) {
    const res = await apiRequest<PaymentDetailResponse>(
      `/api/shop/payments/${id}`
    );
    return res.data;
  },

  async getPaymentReceiptPdf(
    id: string,
    options?: { download?: boolean; signal?: AbortSignal }
  ): Promise<{ blob: Blob; filename: string }> {
    const query = options?.download ? '?download=1' : '';
    return fetchPdfDocument({
      path: `/api/shop/payments/${encodeURIComponent(id)}/pdf${query}`,
      fallbackFilename: `DailyDoodh-Payment-${id.slice(-6)}.pdf`,
      fallbackError: 'Unable to generate payment receipt PDF.',
      signal: options?.signal,
    });
  },

  async downloadPaymentReceiptPdf(
    id: string,
    options?: { signal?: AbortSignal }
  ): Promise<{ filename: string }> {
    const { blob, filename } = await financeApi.getPaymentReceiptPdf(id, {
      download: true,
      signal: options?.signal,
    });
    triggerBlobDownload(blob, filename);
    return { filename };
  },

  async allocatePayment(
    id: string,
    payload: {
      allocationStrategy?: PaymentAllocationStrategy;
      manualAllocations?: ManualAllocationPayload[];
      operationId: string;
    }
  ) {
    const res = await apiRequest<{
      paymentNumber: string;
      allocatedAmountPaise: number;
      remainingUnappliedPaise: number;
      customerNetBalancePaise: number;
    }>(`/api/shop/payments/${id}/allocate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async unallocatePayment(
    id: string,
    payload: {
      allocationIds?: string[];
      reason: string;
      expectedVersion?: number;
      confirm: true;
      operationId: string;
    }
  ) {
    const res = await apiRequest<{
      payment: CustomerPaymentRecord;
      unallocatedCount: number;
      unallocatedAmountPaise: number;
      customerNetBalancePaise: number;
    }>(`/api/shop/payments/${id}/unallocate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async reversePayment(
    id: string,
    payload: {
      expectedVersion: number;
      reason: string;
      confirm: true;
      operationId?: string;
    }
  ) {
    const res = await apiRequest<{
      payment: CustomerPaymentRecord;
      customerNetBalancePaise: number;
    }>(`/api/shop/payments/${id}/reverse`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  // Customer account & ledger
  async getCustomerAccount(customerId: string) {
    const res = await apiRequest<CustomerAccountOverviewResponse>(
      `/api/shop/customers/${customerId}/account`
    );
    return res.data;
  },

  async getCustomerLedger(
    customerId: string,
    params?: { fromDate?: string; toDate?: string; page?: number; limit?: number }
  ) {
    const q = buildQs({ ...params });
    const res = await apiRequest<CustomerLedgerResponse>(
      `/api/shop/customers/${customerId}/ledger${q}`
    );
    return res.data;
  },

  async exportCustomerLedgerCsv(
    customerId: string,
    customerCode: string,
    params?: { fromDate?: string; toDate?: string }
  ) {
    const q = buildQs({ ...params });
    await downloadAuthenticatedCsv(
      `/api/shop/customers/${customerId}/ledger/export${q}`,
      `dailydoodh-ledger-${customerCode}.csv`
    );
  },

  async getCustomerAccountStatement(
    customerId: string,
    params?: { fromDate?: string; toDate?: string }
  ) {
    const q = buildQs({ ...params });
    const res = await apiRequest<CustomerAccountStatementResponse>(
      `/api/shop/customers/${encodeURIComponent(customerId)}/statement${q}`
    );
    return res.data;
  },

  async getCustomerAccountStatementPdf(
    customerId: string,
    params?: {
      fromDate?: string;
      toDate?: string;
      download?: boolean;
      signal?: AbortSignal;
    }
  ): Promise<{ blob: Blob; filename: string }> {
    const q = buildQs({
      fromDate: params?.fromDate,
      toDate: params?.toDate,
      download: params?.download ? '1' : undefined,
    });
    return fetchPdfDocument({
      path: `/api/shop/customers/${encodeURIComponent(customerId)}/statement/pdf${q}`,
      fallbackFilename: `DailyDoodh-Statement-${customerId.slice(-6)}.pdf`,
      fallbackError: 'Unable to generate customer account statement PDF.',
      signal: params?.signal,
    });
  },

  async downloadCustomerAccountStatementPdf(
    customerId: string,
    params?: { fromDate?: string; toDate?: string; signal?: AbortSignal }
  ): Promise<{ filename: string }> {
    const { blob, filename } = await financeApi.getCustomerAccountStatementPdf(
      customerId,
      {
        fromDate: params?.fromDate,
        toDate: params?.toDate,
        download: true,
        signal: params?.signal,
      }
    );
    triggerBlobDownload(blob, filename);
    return { filename };
  },

  // Opening Balances Migration
  async previewOpeningBalancesMigration() {
    const res = await apiRequest<OpeningBalanceMigrationPreviewResponse>(
      '/api/shop/opening-balances/preview'
    );
    return res.data;
  },

  async initializeOpeningBalances(payload: {
    customerIds?: string[];
    confirm: true;
    operationId: string;
  }) {
    const res = await apiRequest<{
      initializedCount: number;
      skippedCount: number;
    }>('/api/shop/opening-balances/initialize', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  // Financial Adjustments & Refunds
  async listFinancialAdjustments(params?: { customerId?: string; status?: string }) {
    const q = buildQs({ ...params });
    const res = await apiRequest<{ items: FinancialAdjustmentRecord[] }>(
      `/api/shop/financial-adjustments${q}`
    );
    return res.data.items;
  },

  async createFinancialAdjustment(payload: {
    customerId: string;
    adjustmentKind: AdjustmentKind;
    direction: LedgerDirection;
    amountPaise: number;
    effectiveDate?: string;
    reason: string;
    relatedInvoiceId?: string | null;
    isRefundableCredit?: boolean;
    autoAllocate?: boolean;
    operationId: string;
  }) {
    const res = await apiRequest<{
      adjustment: FinancialAdjustmentRecord;
      allocatedAmountPaise: number;
      customerNetBalancePaise: number;
    }>('/api/shop/financial-adjustments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async reverseFinancialAdjustment(
    id: string,
    payload: { expectedVersion: number; reason: string; confirm: true }
  ) {
    const res = await apiRequest<{
      adjustment: FinancialAdjustmentRecord;
      customerNetBalancePaise: number;
    }>(`/api/shop/financial-adjustments/${id}/reverse`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async listCustomerRefunds(customerId?: string) {
    const q = buildQs({ customerId });
    const res = await apiRequest<{ items: CustomerRefundRecord[] }>(
      `/api/shop/customer-refunds${q}`
    );
    return res.data.items;
  },

  async createCustomerRefund(payload: {
    customerId: string;
    amountPaise: number;
    refundDate?: string;
    refundMethod: PaymentMethod;
    referenceNumber?: string | null;
    reason: string;
    sourceCreditType?: AllocationCreditSourceType;
    sourceCreditId?: string;
    operationId: string;
  }) {
    const res = await apiRequest<{
      refund: CustomerRefundRecord;
      customerNetBalancePaise: number;
    }>('/api/shop/customer-refunds', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async getRefundReceiptPdf(
    id: string,
    options?: { download?: boolean; signal?: AbortSignal }
  ): Promise<{ blob: Blob; filename: string }> {
    const query = options?.download ? '?download=1' : '';
    return fetchPdfDocument({
      path: `/api/shop/customer-refunds/${encodeURIComponent(id)}/pdf${query}`,
      fallbackFilename: `DailyDoodh-Refund-${id.slice(-6)}.pdf`,
      fallbackError: 'Unable to generate refund receipt PDF.',
      signal: options?.signal,
    });
  },

  async downloadRefundReceiptPdf(
    id: string,
    options?: { signal?: AbortSignal }
  ): Promise<{ filename: string }> {
    const { blob, filename } = await financeApi.getRefundReceiptPdf(id, {
      download: true,
      signal: options?.signal,
    });
    triggerBlobDownload(blob, filename);
    return { filename };
  },

  // Expenses & Categories
  async listExpenseCategories() {
    const res = await apiRequest<{ items: ExpenseCategoryRecord[] }>(
      '/api/shop/expense-categories'
    );
    return res.data.items;
  },

  async initializeDefaultExpenseCategories() {
    const res = await apiRequest<{ items: ExpenseCategoryRecord[] }>(
      '/api/shop/expense-categories/initialize-defaults',
      { method: 'POST', body: JSON.stringify({}) }
    );
    return res.data.items;
  },

  async createExpenseCategory(name: string) {
    const res = await apiRequest<{ category: ExpenseCategoryRecord }>(
      '/api/shop/expense-categories',
      { method: 'POST', body: JSON.stringify({ name }) }
    );
    return res.data.category;
  },

  async updateExpenseCategory(
    id: string,
    payload: { name?: string; status?: ExpenseCategoryStatus }
  ) {
    const res = await apiRequest<{ category: ExpenseCategoryRecord }>(
      `/api/shop/expense-categories/${id}`,
      { method: 'PATCH', body: JSON.stringify(payload) }
    );
    return res.data.category;
  },

  async listExpenses(params?: {
    fromDate?: string;
    toDate?: string;
    expenseCategoryId?: string;
    paymentMethod?: PaymentMethod;
    expenseStatus?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const q = buildQs({ ...params });
    const res = await apiRequest<{
      items: ExpenseRecord[];
      totalPostedPaise: number;
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/api/shop/expenses${q}`);
    return res.data;
  },

  async exportExpensesCsv(params?: {
    fromDate?: string;
    toDate?: string;
    expenseCategoryId?: string;
    paymentMethod?: PaymentMethod;
    expenseStatus?: string;
    search?: string;
  }) {
    const q = buildQs({ ...params });
    await downloadAuthenticatedCsv(
      `/api/shop/expenses/export${q}`,
      'dailydoodh-expenses.csv'
    );
  },

  async createExpense(payload: {
    expenseCategoryId: string;
    expenseDate?: string;
    amountPaise: number;
    paymentMethod: PaymentMethod;
    vendorName?: string | null;
    referenceNumber?: string | null;
    description?: string | null;
    operationId: string;
  }) {
    const res = await apiRequest<{ expense: ExpenseRecord }>(
      '/api/shop/expenses',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return res.data.expense;
  },

  async reverseExpense(
    id: string,
    payload: { expectedVersion: number; reason: string; confirm: true }
  ) {
    const res = await apiRequest<{ expense: ExpenseRecord }>(
      `/api/shop/expenses/${id}/reverse`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    return res.data.expense;
  },

  // Dashboard, Reconciliation & Reports
  async getFinanceDashboard(month?: string) {
    const q = buildQs({ month });
    const res = await apiRequest<FinanceDashboardResponse>(
      `/api/shop/finance/dashboard${q}`
    );
    return res.data;
  },

  async getReconciliationReport() {
    const res = await apiRequest<FinancialReconciliationReportResponse>(
      '/api/shop/finance/reconciliation'
    );
    return res.data;
  },

  async getBillingReport(
    billingMonth?: string,
    fulfilmentMode?: ReportFulfilmentModeFilter
  ) {
    const q = buildQs({ billingMonth, fulfilmentMode });
    const res = await apiRequest<{
      billingMonth: string;
      fulfilmentMode?: ReportFulfilmentModeFilter;
      summary: {
        postedCount: number;
        voidedCount: number;
        totalBilledPaise: number;
        totalAllocatedPaise: number;
        totalRemainingPaise: number;
      };
      fulfilmentBreakdown?: {
        homeDeliverySubtotalPaise: number;
        storePickupSubtotalPaise: number;
        homeDeliveryInvoicesCount: number;
        storePickupInvoicesCount: number;
        mixedInvoicesCount: number;
      };
      items: InvoiceRecord[];
    }>(`/api/shop/reports/billing${q}`);
    return res.data;
  },

  async exportBillingReportCsv(
    billingMonth?: string,
    fulfilmentMode?: ReportFulfilmentModeFilter
  ) {
    const q = buildQs({ billingMonth, fulfilmentMode });
    await downloadAuthenticatedCsv(
      `/api/shop/reports/billing/export${q}`,
      `dailydoodh-billing-report-${billingMonth || 'current'}.csv`
    );
  },

  async getOutstandingDuesReport() {
    const res = await apiRequest<OutstandingDuesReportResponse>(
      '/api/shop/reports/outstanding-dues'
    );
    return res.data;
  },

  async exportOutstandingDuesCsv() {
    await downloadAuthenticatedCsv(
      '/api/shop/reports/outstanding-dues/export',
      'dailydoodh-outstanding-dues.csv'
    );
  },

  async getCollectionsReport(params?: { fromDate?: string; toDate?: string }) {
    const q = buildQs({ ...params });
    const res = await apiRequest<CollectionsReportResponse>(
      `/api/shop/reports/collections${q}`
    );
    return res.data;
  },

  async getAdvancesReport() {
    const res = await apiRequest<AdvancesReportResponse>(
      '/api/shop/reports/advances'
    );
    return res.data;
  },

  async exportAdvancesCsv() {
    await downloadAuthenticatedCsv(
      '/api/shop/reports/advances/export',
      'dailydoodh-advances.csv'
    );
  },

  async getExpensesReport(params?: { fromDate?: string; toDate?: string }) {
    const q = buildQs({ ...params });
    const res = await apiRequest<ExpensesReportResponse>(
      `/api/shop/reports/expenses${q}`
    );
    return res.data;
  },

  async getCashMovementReport(params?: { fromDate?: string; toDate?: string }) {
    const q = buildQs({ ...params });
    const res = await apiRequest<CashMovementReportResponse>(
      `/api/shop/reports/cash-movement${q}`
    );
    return res.data;
  },

  async exportCashMovementCsv(params?: { fromDate?: string; toDate?: string }) {
    const q = buildQs({ ...params });
    await downloadAuthenticatedCsv(
      `/api/shop/reports/cash-movement/export${q}`,
      'dailydoodh-cash-movement.csv'
    );
  },

  async getUnbilledDeliveriesReport(
    billingMonth?: string,
    fulfilmentMode?: ReportFulfilmentModeFilter
  ) {
    const q = buildQs({ billingMonth, fulfilmentMode });
    const res = await apiRequest<UnbilledDeliveriesReportResponse>(
      `/api/shop/reports/unbilled-deliveries${q}`
    );
    return res.data;
  },

  async exportUnbilledDeliveriesCsv(
    billingMonth?: string,
    fulfilmentMode?: ReportFulfilmentModeFilter
  ) {
    const q = buildQs({ billingMonth, fulfilmentMode });
    await downloadAuthenticatedCsv(
      `/api/shop/reports/unbilled-deliveries/export${q}`,
      'dailydoodh-unbilled-deliveries.csv'
    );
  },

  async getFulfilmentOperationsReport(params?: {
    fromDate?: string;
    toDate?: string;
    month?: string;
    fulfilmentMode?: ReportFulfilmentModeFilter;
    shift?: 'ALL' | 'MORNING' | 'EVENING';
    search?: string;
  }) {
    const q = buildQs({ ...params });
    const res = await apiRequest<FulfilmentOperationsReportResponse>(
      `/api/shop/reports/fulfilment-operations${q}`
    );
    return res.data;
  },

  async exportFulfilmentOperationsCsv(params?: {
    fromDate?: string;
    toDate?: string;
    month?: string;
    fulfilmentMode?: ReportFulfilmentModeFilter;
    shift?: 'ALL' | 'MORNING' | 'EVENING';
    search?: string;
  }) {
    const q = buildQs({ ...params });
    await downloadAuthenticatedCsv(
      `/api/shop/reports/fulfilment-operations/export${q}`,
      `dailydoodh-operations-report-${params?.fromDate || 'from'}-to-${params?.toDate || 'to'}.csv`
    );
  },

  // WhatsApp Sharing & Payment Reminders
  async prepareWhatsAppShare(params: {
    type: WhatsAppShareType;
    invoiceId?: string;
    paymentId?: string;
    refundId?: string;
    customerId?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<WhatsAppSharePrepareResponse> {
    const q = buildQs({ ...params });
    const res = await apiRequest<{ share: WhatsAppSharePrepareResponse }>(
      `/api/shop/whatsapp-share/prepare${q}`
    );
    return res.data.share;
  },

  async fetchSharePdfBlob(params: {
    pdfPath: string;
    fallbackFilename: string;
    download?: boolean;
    signal?: AbortSignal;
  }): Promise<{ blob: Blob; filename: string }> {
    if (!params.pdfPath.startsWith('/api/shop/')) {
      throw new ApiClientError(
        400,
        'INVALID_PDF_PATH',
        'PDF download path must be a valid shop endpoint.'
      );
    }
    const separator = params.pdfPath.includes('?') ? '&' : '?';
    const path = params.download
      ? `${params.pdfPath}${separator}download=1`
      : params.pdfPath;
    return fetchPdfDocument({
      path,
      fallbackFilename: params.fallbackFilename,
      fallbackError: 'Unable to download PDF for sharing.',
      signal: params.signal,
    });
  },

  triggerPdfBlobDownload(blob: Blob, filename: string): void {
    triggerBlobDownload(blob, filename);
  },
};

