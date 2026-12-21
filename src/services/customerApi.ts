import type {
  CsvImportPreviewResponse,
  CustomerAssignmentHistoryRecord,
  CustomerRecord,
  CustomerStatus,
  CustomerStatusHistoryRecord,
  CustomerVacationStatus,
  DeliveryRouteSummary,
  DeliveryShift,
  OnboardCustomerPayload,
  OnboardCustomerResponse,
  OpeningBalanceHistoryRecord,
  OpeningBalanceType,
  ShopUsageSummary,
} from '../types/api';
import { ApiClientError, apiRequest } from './apiClient';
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

export async function downloadAuthenticatedCsv(
  url: string,
  filename: string
): Promise<void> {
  const headers = await applyAuthHeadersForFetch(
    new Headers({
      Accept: 'text/csv, application/csv, text/plain',
      'X-Requested-With': 'DailyDoodh',
    }),
    url
  );
  const response = await fetch(resolveApiUrl(url), {
    method: 'GET',
    credentials: getAuthFetchCredentials(),
    headers,
  });

  if (!response.ok) {
    let message = 'Unable to export CSV file.';
    try {
      const json = await response.json();
      if (json?.error?.message) message = json.error.message;
    } catch {
      // ignore non-json error body
    }
    throw new ApiClientError(response.status, 'CSV_EXPORT_FAILED', message);
  }

  const blob = await response.blob();
  const validation = validateDocumentResponse({
    contentType: response.headers.get('content-type'),
    contentLengthHeader: response.headers.get('content-length'),
    sizeBytes: blob.size,
    kind: 'csv',
  });
  if (!validation.valid) {
    throw new ApiClientError(
      response.status,
      validation.reason ?? 'INVALID_CSV_RESPONSE',
      validation.message ?? 'Server did not return a valid CSV report.'
    );
  }

  const rawName = extractFilenameFromContentDisposition(
    response.headers.get('content-disposition')
  );
  const safeName = sanitizeDocumentFilename(rawName, filename, 'csv');
  const saveRes = await saveAuthenticatedDocument({
    blob,
    filename: safeName,
    kind: 'csv',
    title: safeName,
  });
  if (saveRes.status === 'failed' && saveRes.reason !== 'CANCELLED') {
    throw new ApiClientError(500, 'CSV_SAVE_FAILED', saveRes.reason);
  }
}

export interface CustomerListFilters {
  search?: string;
  status?: 'ALL' | CustomerStatus;
  assignedEmployeeId?: string;
  routeId?: string;
  locality?: string;
  unassignedOnly?: boolean;
  sortBy?: 'createdAt' | 'fullName' | 'customerCode' | 'deliverySequence';
  sortDir?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const customerApi = {
  async list(
    filters: CustomerListFilters = {},
    options: { signal?: AbortSignal } = {}
  ) {
    const qs = new URLSearchParams();
    if (filters.search) qs.set('search', filters.search);
    if (filters.status && filters.status !== 'ALL') {
      qs.set('status', filters.status);
    }
    if (filters.assignedEmployeeId) {
      qs.set('assignedEmployeeId', filters.assignedEmployeeId);
    }
    if (filters.routeId) qs.set('routeId', filters.routeId);
    if (filters.locality) qs.set('locality', filters.locality);
    if (filters.unassignedOnly) qs.set('unassignedOnly', 'true');
    if (filters.sortBy) qs.set('sortBy', filters.sortBy);
    if (filters.sortDir) qs.set('sortDir', filters.sortDir);
    if (filters.page) qs.set('page', String(filters.page));
    if (filters.limit) qs.set('limit', String(filters.limit));

    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{
      items: CustomerRecord[];
      localities: string[];
      usage: ShopUsageSummary;
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/api/shop/customers${query}`, { signal: options.signal });
    return res.data;
  },

  async checkDuplicate(params: {
    mobile?: string;
    whatsappNumber?: string;
    fullName?: string;
    addressLine1?: string;
    excludeCustomerId?: string;
  }) {
    const qs = new URLSearchParams();
    if (params.mobile) qs.set('mobile', params.mobile);
    if (params.whatsappNumber) qs.set('whatsappNumber', params.whatsappNumber);
    if (params.fullName) qs.set('fullName', params.fullName);
    if (params.addressLine1) qs.set('addressLine1', params.addressLine1);
    if (params.excludeCustomerId) {
      qs.set('excludeCustomerId', params.excludeCustomerId);
    }
    const res = await apiRequest<{
      activeMatches: Array<{
        _id: string;
        customerCode: string;
        fullName: string;
        mobile: string;
        addressLine1: string;
        status: CustomerStatus;
      }>;
      inactiveMatches: Array<{
        _id: string;
        customerCode: string;
        fullName: string;
        mobile: string;
        addressLine1: string;
        status: CustomerStatus;
        deactivatedAt?: string;
        deactivationReason?: string;
      }>;
    }>(`/api/shop/customers/check-duplicate?${qs.toString()}`);
    return res.data;
  },

  async create(payload: {
    fullName: string;
    mobile: string;
    whatsappNumber?: string | null;
    alternateMobile?: string | null;
    email?: string | null;
    addressLine1: string;
    addressLine2?: string | null;
    flatNumber?: string | null;
    buildingName?: string | null;
    locality?: string | null;
    landmark?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    assignedEmployeeId?: string | null;
    routeId?: string | null;
    deliverySequence?: number | null;
    preferredShift?: DeliveryShift;
    deliveryInstructions?: string | null;
    customerSince?: string;
    openingBalancePaise?: number;
    openingBalanceType?: OpeningBalanceType;
    openingBalanceAsOfDate?: string | null;
    openingBalanceNotes?: string | null;
    notes?: string | null;
    allowSharedMobile?: boolean;
  }) {
    const res = await apiRequest<{ customer: CustomerRecord }>(
      '/api/shop/customers',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data.customer;
  },

  async onboard(payload: OnboardCustomerPayload) {
    const res = await apiRequest<OnboardCustomerResponse>(
      '/api/shop/customers/onboard',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async getDetail(id: string) {
    const res = await apiRequest<{
      customer: CustomerRecord;
      assignedEmployee: {
        _id: string;
        employeeCode: string;
        fullName: string;
        mobile: string;
        status: string;
      } | null;
      route: DeliveryRouteSummary | null;
      vacationStatus?: CustomerVacationStatus;
    }>(`/api/shop/customers/${id}`);
    return res.data;
  },

  async update(id: string, payload: Record<string, unknown>) {
    const res = await apiRequest<{ customer: CustomerRecord }>(
      `/api/shop/customers/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data.customer;
  },

  async updateStatus(
    id: string,
    payload: {
      status: CustomerStatus;
      reason?: string;
      addressLine1?: string;
      locality?: string | null;
      mobile?: string;
      whatsappNumber?: string | null;
      assignedEmployeeId?: string | null;
      routeId?: string | null;
      subscriptionRestartDecision?: 'CONFIRM_RESTART' | 'PAUSE_ON_REACTIVATE';
    }
  ) {
    const res = await apiRequest<{ customer: CustomerRecord }>(
      `/api/shop/customers/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data.customer;
  },

  async assign(
    id: string,
    payload: {
      assignedEmployeeId?: string | null;
      routeId?: string | null;
      deliverySequence?: number | null;
      reason?: string;
    }
  ) {
    const res = await apiRequest<{ customer: CustomerRecord }>(
      `/api/shop/customers/${id}/assignment`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data.customer;
  },

  async bulkAssign(payload: {
    customerIds: string[];
    assignedEmployeeId?: string | null;
    routeId?: string | null;
    reason?: string;
  }) {
    const res = await apiRequest<{ updatedCount: number }>(
      '/api/shop/customers/bulk-assign',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async getStatusHistory(id: string) {
    const res = await apiRequest<{ items: CustomerStatusHistoryRecord[] }>(
      `/api/shop/customers/${id}/status-history`
    );
    return res.data.items;
  },

  async getAssignmentHistory(id: string) {
    const res = await apiRequest<{ items: CustomerAssignmentHistoryRecord[] }>(
      `/api/shop/customers/${id}/assignment-history`
    );
    return res.data.items;
  },

  async getOpeningBalanceHistory(id: string) {
    const res = await apiRequest<{ items: OpeningBalanceHistoryRecord[] }>(
      `/api/shop/customers/${id}/opening-balance-history`
    );
    return res.data.items;
  },

  async previewCsvImport(csvContent: string) {
    const res = await apiRequest<CsvImportPreviewResponse>(
      '/api/shop/customers/import/preview',
      {
        method: 'POST',
        body: JSON.stringify({ csvContent }),
      }
    );
    return res.data;
  },

  async commitCsvImport(payload: {
    csvContent: string;
    idempotencyKey: string;
    allowSharedMobileRows?: number[];
  }) {
    const res = await apiRequest<{
      idempotentReplay: boolean;
      batchId: string;
      totalRows: number;
      importedCount: number;
      skippedCount: number;
      failedCount: number;
      skippedRows: Array<{ rowNumber: number; reason: string }>;
      failedRows: Array<{ rowNumber: number; reason: string }>;
      importedCustomerCodes: string[];
    }>('/api/shop/customers/import/commit', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async exportCsv(filters: CustomerListFilters = {}) {
    const qs = new URLSearchParams();
    if (filters.search) qs.set('search', filters.search);
    if (filters.status && filters.status !== 'ALL') {
      qs.set('status', filters.status);
    }
    if (filters.assignedEmployeeId) {
      qs.set('assignedEmployeeId', filters.assignedEmployeeId);
    }
    if (filters.routeId) qs.set('routeId', filters.routeId);
    if (filters.locality) qs.set('locality', filters.locality);
    if (filters.unassignedOnly) qs.set('unassignedOnly', 'true');
    const query = qs.toString() ? `?${qs.toString()}` : '';
    await downloadAuthenticatedCsv(
      `/api/shop/customers/export${query}`,
      'dailydoodh-customers.csv'
    );
  },

  async downloadTemplate() {
    await downloadAuthenticatedCsv(
      '/api/shop/customers/import/template',
      'dailydoodh-customers-template.csv'
    );
  },
};
