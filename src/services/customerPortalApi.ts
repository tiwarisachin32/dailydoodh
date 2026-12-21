import type {
  CustomerBillInvoiceDetailResponse,
  CustomerBillInvoicesListResponse,
  CustomerBillPaymentsListResponse,
  CustomerBillRefundsListResponse,
  CustomerBillStatementResponse,
  CustomerBillsOverviewResponse,
  CustomerMilkRequestDto,
  CustomerMilkRequestListResponse,
  CustomerMilkRequestOptionsResponse,
  CustomerMilkRequestPreviewResponse,
  CustomerMilkRequestStatus,
  CustomerMilkRequestSubmitPayload,
  CustomerMilkRequestType,
  CustomerPortalAccessSummary,
  CustomerPortalCalendarResponse,
  CustomerPortalDashboardResponse,
  CustomerPortalProfileResponse,
  CustomerPortalSubscriptionsResponse,
  ShopCustomerRequestItem,
  ShopCustomerRequestPolicy,
  ShopCustomerRequestPolicyResponse,
  ShopCustomerRequestsListResponse,
  UpdateShopCustomerRequestPolicyPayload,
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
import {
  extractFilenameFromContentDisposition,
  sanitizeDocumentFilename,
  saveAuthenticatedDocument,
  validateDocumentResponse,
} from './nativeDocumentService';

export async function fetchCustomerPdfDocument(params: {
  path: string;
  fallbackFilename: string;
  fallbackError: string;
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
      // ignore non-json error response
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

export function triggerCustomerPdfDownload(blob: Blob, filename: string): void {
  void saveAuthenticatedDocument({
    blob,
    filename,
    kind: 'pdf',
    title: filename,
  });
}

export const customerPortalApi = {
  // Shop Owner management endpoints
  async getAccess(customerId: string): Promise<CustomerPortalAccessSummary> {
    const res = await apiRequest<{ access: CustomerPortalAccessSummary }>(
      `/api/shop/customers/${customerId}/portal-access`
    );
    return res.data.access;
  },

  async enableAccess(customerId: string): Promise<{
    access: CustomerPortalAccessSummary;
    temporaryPassword: string;
  }> {
    const res = await apiRequest<{
      access: CustomerPortalAccessSummary;
      temporaryPassword: string;
    }>(`/api/shop/customers/${customerId}/portal-access/enable`, {
      method: 'POST',
    });
    return res.data;
  },

  async resetPassword(customerId: string): Promise<{
    access: CustomerPortalAccessSummary;
    temporaryPassword: string;
  }> {
    const res = await apiRequest<{
      access: CustomerPortalAccessSummary;
      temporaryPassword: string;
    }>(`/api/shop/customers/${customerId}/portal-access/reset-password`, {
      method: 'POST',
    });
    return res.data;
  },

  async suspendAccess(
    customerId: string,
    reason?: string
  ): Promise<CustomerPortalAccessSummary> {
    const res = await apiRequest<{ access: CustomerPortalAccessSummary }>(
      `/api/shop/customers/${customerId}/portal-access/suspend`,
      {
        method: 'POST',
        body: JSON.stringify({ reason: reason?.trim() || null }),
      }
    );
    return res.data.access;
  },

  async reactivateAccess(
    customerId: string
  ): Promise<CustomerPortalAccessSummary> {
    const res = await apiRequest<{ access: CustomerPortalAccessSummary }>(
      `/api/shop/customers/${customerId}/portal-access/reactivate`,
      {
        method: 'POST',
      }
    );
    return res.data.access;
  },

  // Shop Owner customer milk request approvals & cutoff policy (Phase 8.15.4)
  async listShopRequests(params?: {
    status?: 'ALL' | CustomerMilkRequestStatus;
    requestType?: 'ALL' | CustomerMilkRequestType;
    shift?: 'ALL' | 'ALL_SHIFTS' | 'MORNING' | 'EVENING';
    customerId?: string;
    page?: number;
    limit?: number;
  }): Promise<ShopCustomerRequestsListResponse> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.requestType) qs.set('requestType', params.requestType);
    if (params?.shift) qs.set('shift', params.shift);
    if (params?.customerId) qs.set('customerId', params.customerId);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    const res = await apiRequest<ShopCustomerRequestsListResponse>(
      `/api/shop/customer-requests${query ? `?${query}` : ''}`
    );
    return res.data;
  },

  async getShopRequestPolicy(): Promise<ShopCustomerRequestPolicyResponse> {
    const res = await apiRequest<ShopCustomerRequestPolicyResponse>(
      '/api/shop/customer-requests/policy'
    );
    return res.data;
  },

  async updateShopRequestPolicy(
    payload: UpdateShopCustomerRequestPolicyPayload
  ): Promise<{ policy: ShopCustomerRequestPolicy }> {
    const res = await apiRequest<{ policy: ShopCustomerRequestPolicy }>(
      '/api/shop/customer-requests/policy',
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async approveShopRequest(
    requestId: string,
    note?: string
  ): Promise<{ request: ShopCustomerRequestItem }> {
    const res = await apiRequest<{ request: ShopCustomerRequestItem }>(
      `/api/shop/customer-requests/${encodeURIComponent(requestId)}/approve`,
      {
        method: 'POST',
        body: JSON.stringify(note?.trim() ? { note: note.trim() } : {}),
      }
    );
    return res.data;
  },

  async rejectShopRequest(
    requestId: string,
    rejectionReason: string
  ): Promise<{ request: ShopCustomerRequestItem }> {
    const res = await apiRequest<{ request: ShopCustomerRequestItem }>(
      `/api/shop/customer-requests/${encodeURIComponent(requestId)}/reject`,
      {
        method: 'POST',
        body: JSON.stringify({ rejectionReason: rejectionReason.trim() }),
      }
    );
    return res.data;
  },

  // Customer Portal self-service endpoints (Phases 8.15.1–8.15.3)
  async getProfile(): Promise<CustomerPortalProfileResponse> {
    const res = await apiRequest<CustomerPortalProfileResponse>(
      '/api/customer/profile'
    );
    return res.data;
  },

  async getDashboard(): Promise<CustomerPortalDashboardResponse> {
    const res = await apiRequest<CustomerPortalDashboardResponse>(
      '/api/customer/dashboard'
    );
    return res.data;
  },

  async getSubscriptions(): Promise<CustomerPortalSubscriptionsResponse> {
    const res = await apiRequest<CustomerPortalSubscriptionsResponse>(
      '/api/customer/subscriptions'
    );
    return res.data;
  },

  async getCalendar(month?: string): Promise<CustomerPortalCalendarResponse> {
    const qs = month ? `?month=${encodeURIComponent(month)}` : '';
    const res = await apiRequest<CustomerPortalCalendarResponse>(
      `/api/customer/calendar${qs}`
    );
    return res.data;
  },

  async getRequestOptions(): Promise<CustomerMilkRequestOptionsResponse> {
    const res = await apiRequest<CustomerMilkRequestOptionsResponse>(
      '/api/customer/requests/options'
    );
    return res.data;
  },

  async listRequests(
    status?: 'ALL' | CustomerMilkRequestStatus,
    limit = 50
  ): Promise<CustomerMilkRequestListResponse> {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    params.set('limit', String(limit));
    const res = await apiRequest<CustomerMilkRequestListResponse>(
      `/api/customer/requests?${params.toString()}`
    );
    return res.data;
  },

  async previewRequest(
    payload: CustomerMilkRequestSubmitPayload
  ): Promise<CustomerMilkRequestPreviewResponse> {
    const res = await apiRequest<CustomerMilkRequestPreviewResponse>(
      '/api/customer/requests/preview',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async submitRequest(
    payload: CustomerMilkRequestSubmitPayload
  ): Promise<{
    request: CustomerMilkRequestDto;
    replayed: boolean;
    autoApplied?: boolean;
  }> {
    const res = await apiRequest<{
      request: CustomerMilkRequestDto;
      replayed: boolean;
      autoApplied?: boolean;
    }>('/api/customer/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async cancelRequest(
    requestId: string
  ): Promise<{ request: CustomerMilkRequestDto }> {
    const res = await apiRequest<{ request: CustomerMilkRequestDto }>(
      `/api/customer/requests/${encodeURIComponent(requestId)}/cancel`,
      {
        method: 'POST',
      }
    );
    return res.data;
  },

  // Customer Portal: Strictly read-only Bills, Invoices, Payments & Statements (Phase 8.15.5)
  async getBillsSummary(): Promise<CustomerBillsOverviewResponse> {
    const res = await apiRequest<CustomerBillsOverviewResponse>(
      '/api/customer/bills/summary'
    );
    return res.data;
  },

  async listBillsInvoices(
    page = 1,
    limit = 15
  ): Promise<CustomerBillInvoicesListResponse> {
    const qs = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    const res = await apiRequest<CustomerBillInvoicesListResponse>(
      `/api/customer/bills/invoices?${qs.toString()}`
    );
    return res.data;
  },

  async getBillsInvoiceDetail(
    invoiceId: string
  ): Promise<CustomerBillInvoiceDetailResponse> {
    const res = await apiRequest<CustomerBillInvoiceDetailResponse>(
      `/api/customer/bills/invoices/${encodeURIComponent(invoiceId)}`
    );
    return res.data;
  },

  async fetchInvoicePdf(invoiceId: string, download = false) {
    const qs = download ? '?download=1' : '';
    return fetchCustomerPdfDocument({
      path: `/api/customer/bills/invoices/${encodeURIComponent(invoiceId)}/pdf${qs}`,
      fallbackFilename: `invoice-${invoiceId.slice(-6)}.pdf`,
      fallbackError: 'Unable to load invoice PDF.',
    });
  },

  async listBillsPayments(
    page = 1,
    limit = 15
  ): Promise<CustomerBillPaymentsListResponse> {
    const qs = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    const res = await apiRequest<CustomerBillPaymentsListResponse>(
      `/api/customer/bills/payments?${qs.toString()}`
    );
    return res.data;
  },

  async fetchPaymentReceiptPdf(paymentId: string, download = false) {
    const qs = download ? '?download=1' : '';
    return fetchCustomerPdfDocument({
      path: `/api/customer/bills/payments/${encodeURIComponent(paymentId)}/pdf${qs}`,
      fallbackFilename: `payment-receipt-${paymentId.slice(-6)}.pdf`,
      fallbackError: 'Unable to load payment receipt PDF.',
    });
  },

  async listBillsRefunds(
    page = 1,
    limit = 15
  ): Promise<CustomerBillRefundsListResponse> {
    const qs = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    const res = await apiRequest<CustomerBillRefundsListResponse>(
      `/api/customer/bills/refunds?${qs.toString()}`
    );
    return res.data;
  },

  async fetchRefundReceiptPdf(refundId: string, download = false) {
    const qs = download ? '?download=1' : '';
    return fetchCustomerPdfDocument({
      path: `/api/customer/bills/refunds/${encodeURIComponent(refundId)}/pdf${qs}`,
      fallbackFilename: `refund-receipt-${refundId.slice(-6)}.pdf`,
      fallbackError: 'Unable to load refund receipt PDF.',
    });
  },

  async getBillsStatement(params?: {
    fromDate?: string;
    toDate?: string;
  }): Promise<CustomerBillStatementResponse> {
    const qs = new URLSearchParams();
    if (params?.fromDate) qs.set('fromDate', params.fromDate);
    if (params?.toDate) qs.set('toDate', params.toDate);
    const query = qs.toString();
    const res = await apiRequest<CustomerBillStatementResponse>(
      `/api/customer/bills/statement${query ? `?${query}` : ''}`
    );
    return res.data;
  },

  async fetchStatementPdf(params?: {
    fromDate?: string;
    toDate?: string;
    download?: boolean;
  }) {
    const qs = new URLSearchParams();
    if (params?.fromDate) qs.set('fromDate', params.fromDate);
    if (params?.toDate) qs.set('toDate', params.toDate);
    if (params?.download) qs.set('download', '1');
    const query = qs.toString();
    return fetchCustomerPdfDocument({
      path: `/api/customer/bills/statement/pdf${query ? `?${query}` : ''}`,
      fallbackFilename: 'account-statement.pdf',
      fallbackError: 'Unable to load account statement PDF.',
    });
  },
};
