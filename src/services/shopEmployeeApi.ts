import type {
  AuditLogRecord,
  CustomerAssignmentHistoryRecord,
  CustomerRecord,
  DeliveryShift,
  EmployeePermissions,
  EmployeeProfileRecord,
  EmployeeProfileStatus,
  EmployeeResponsibilityMode,
  ResolvedShopModuleEntitlements,
  ShopUsageSummary,
} from '../types/api';
import { apiRequest } from './apiClient';
import { downloadAuthenticatedCsv } from './customerApi';

export const shopEmployeeApi = {
  async list(params?: {
    search?: string;
    status?: 'ALL' | EmployeeProfileStatus;
    shift?: 'ALL' | DeliveryShift;
    responsibility?: 'ALL' | EmployeeResponsibilityMode;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params?.shift && params.shift !== 'ALL') qs.set('shift', params.shift);
    if (params?.responsibility && params.responsibility !== 'ALL') {
      qs.set('responsibility', params.responsibility);
    }
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{
      items: EmployeeProfileRecord[];
      usage: ShopUsageSummary;
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
      moduleEntitlements?: ResolvedShopModuleEntitlements | null;
    }>(`/api/shop/employees${query}`);
    return res.data;
  },

  async create(payload: {
    fullName: string;
    mobile: string;
    email?: string | null;
    whatsappNumber?: string | null;
    address?: string | null;
    locality?: string | null;
    joiningDate?: string;
    preferredShift: DeliveryShift;
    assignedRouteIds?: string[];
    notes?: string | null;
    operationalResponsibility?: EmployeeResponsibilityMode;
    permissions?: Partial<EmployeePermissions>;
    initialPassword?: string;
    generateTempPassword?: boolean;
  }) {
    const res = await apiRequest<{
      employee: EmployeeProfileRecord;
      temporaryPassword: string | null;
    }>('/api/shop/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async getDetail(id: string) {
    const res = await apiRequest<{
      employee: EmployeeProfileRecord;
      account: {
        name: string;
        email?: string | null;
        mobile: string;
        status: string;
        mustChangePassword: boolean;
        lastLoginAt: string | null;
      } | null;
      assignedRoutes: Array<{
        _id: string;
        routeCode: string;
        routeName: string;
        locality: string;
        status: string;
      }>;
      assignedCustomersCount: number;
      activeCustomersCount: number;
      moduleEntitlements?: ResolvedShopModuleEntitlements | null;
    }>(`/api/shop/employees/${id}`);
    return res.data;
  },

  async update(id: string, payload: Record<string, unknown>) {
    const res = await apiRequest<{ employee: EmployeeProfileRecord }>(
      `/api/shop/employees/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data.employee;
  },

  async updateStatus(
    id: string,
    payload: {
      status: EmployeeProfileStatus;
      reason?: string;
      reassignmentAction?: 'REASSIGN' | 'UNASSIGN';
      targetEmployeeId?: string;
    }
  ) {
    const res = await apiRequest<{
      employee: EmployeeProfileRecord;
      reassignedCustomersCount: number;
    }>(`/api/shop/employees/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async updatePermissions(
    id: string,
    permissions: Partial<EmployeePermissions> & {
      operationalResponsibility?: EmployeeResponsibilityMode;
    }
  ) {
    const res = await apiRequest<{ employee: EmployeeProfileRecord }>(
      `/api/shop/employees/${id}/permissions`,
      {
        method: 'PATCH',
        body: JSON.stringify(permissions),
      }
    );
    return res.data.employee;
  },

  async resetPassword(
    id: string,
    payload: { temporaryPassword?: string; generateTempPassword?: boolean }
  ) {
    const res = await apiRequest<{
      message: string;
      temporaryPassword: string | null;
    }>(`/api/shop/employees/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async getCustomers(id: string) {
    const res = await apiRequest<{
      employee: EmployeeProfileRecord;
      customers: CustomerRecord[];
    }>(`/api/shop/employees/${id}/customers`);
    return res.data;
  },

  async getHistory(id: string) {
    const res = await apiRequest<{
      assignmentEvents: CustomerAssignmentHistoryRecord[];
      auditLogs: AuditLogRecord[];
    }>(`/api/shop/employees/${id}/history`);
    return res.data;
  },

  async exportCsv() {
    await downloadAuthenticatedCsv(
      '/api/shop/employees/export',
      'dailydoodh-employees.csv'
    );
  },
};
