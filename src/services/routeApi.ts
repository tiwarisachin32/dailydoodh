import type {
  CustomerRecord,
  DeliveryRouteRecord,
  RouteStatus,
} from '../types/api';
import { apiRequest } from './apiClient';

export const routeApi = {
  async list(status?: 'ALL' | RouteStatus) {
    const qs = status && status !== 'ALL' ? `?status=${status}` : '';
    const res = await apiRequest<{ items: DeliveryRouteRecord[] }>(
      `/api/shop/routes${qs}`
    );
    return res.data.items;
  },

  async create(payload: {
    routeName: string;
    locality: string;
    description?: string | null;
    assignedEmployeeId?: string | null;
  }) {
    const res = await apiRequest<{ route: DeliveryRouteRecord }>(
      '/api/shop/routes',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data.route;
  },

  async getDetail(id: string) {
    const res = await apiRequest<{
      route: DeliveryRouteRecord;
      assignedEmployee: {
        _id: string;
        employeeCode: string;
        fullName: string;
        mobile: string;
        status: string;
      } | null;
      assignedCustomersCount: number;
    }>(`/api/shop/routes/${id}`);
    return res.data;
  },

  async update(id: string, payload: Record<string, unknown>) {
    const res = await apiRequest<{ route: DeliveryRouteRecord }>(
      `/api/shop/routes/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data.route;
  },

  async updateStatus(
    id: string,
    payload: { status: RouteStatus; unassignCustomers?: boolean }
  ) {
    const res = await apiRequest<{ route: DeliveryRouteRecord }>(
      `/api/shop/routes/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data.route;
  },

  async getCustomers(id: string) {
    const res = await apiRequest<{
      route: DeliveryRouteRecord;
      customers: CustomerRecord[];
    }>(`/api/shop/routes/${id}/customers`);
    return res.data;
  },

  async reorderCustomers(id: string, orderedCustomerIds: string[]) {
    const res = await apiRequest<{ updatedCount: number }>(
      `/api/shop/routes/${id}/reorder-customers`,
      {
        method: 'POST',
        body: JSON.stringify({ orderedCustomerIds }),
      }
    );
    return res.data;
  },
};
