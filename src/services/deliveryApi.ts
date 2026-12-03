import type {
  CustomerDeliveryHistoryResponse,
  DeliveryEventRecord,
  DeliveryExceptionReason,
  DeliveryItemStatus,
  EmployeeDeliveryStopRecord,
  EmployeeDeliverySummaryResponse,
  EmployeeSkippedTodayItem,
  GenerateDeliveriesResponse,
  ReconcileDeliveriesResponse,
  ShopDeliveryStopRecord,
  ShopDeliverySummaryResponse,
  SubscriptionDeliveryShift,
} from '../types/api';
import { apiRequest } from './apiClient';

function createOperationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `op-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const deliveryApi = {
  // -------------------------------------------------------------------------
  // Shop Owner Delivery Endpoints
  // -------------------------------------------------------------------------

  async generateShopDeliveries(payload: {
    date?: string;
    shift?: 'ALL' | SubscriptionDeliveryShift;
    allowHistoricalBackfill?: boolean;
    reason?: string;
    operationId?: string;
  }): Promise<GenerateDeliveriesResponse> {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest<GenerateDeliveriesResponse>(
      '/api/shop/deliveries/generate',
      {
        method: 'POST',
        body: JSON.stringify({ ...payload, operationId: opId }),
      }
    );
    return res.data;
  },

  async reconcileShopDeliveries(payload: {
    date?: string;
    shift?: 'ALL' | SubscriptionDeliveryShift;
    syncPendingAssignments?: boolean;
    reason?: string;
    operationId?: string;
  }): Promise<ReconcileDeliveriesResponse> {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest<ReconcileDeliveriesResponse>(
      '/api/shop/deliveries/reconcile',
      {
        method: 'POST',
        body: JSON.stringify({ ...payload, operationId: opId }),
      }
    );
    return res.data;
  },

  async listShopDeliveries(params?: {
    date?: string;
    shift?: 'ALL' | SubscriptionDeliveryShift;
    employeeId?: string;
    routeId?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.date) qs.set('date', params.date);
    if (params?.shift && params.shift !== 'ALL') qs.set('shift', params.shift);
    if (params?.employeeId && params.employeeId !== 'ALL')
      qs.set('employeeId', params.employeeId);
    if (params?.routeId && params.routeId !== 'ALL')
      qs.set('routeId', params.routeId);
    if (params?.status && params.status !== 'ALL')
      qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{
      date: string;
      items: ShopDeliveryStopRecord[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/api/shop/deliveries${query}`);
    return res.data;
  },

  async getShopDeliverySummary(params?: {
    date?: string;
    shift?: 'ALL' | SubscriptionDeliveryShift;
  }) {
    const qs = new URLSearchParams();
    if (params?.date) qs.set('date', params.date);
    if (params?.shift && params.shift !== 'ALL') qs.set('shift', params.shift);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<ShopDeliverySummaryResponse>(
      `/api/shop/deliveries/summary${query}`
    );
    return res.data;
  },

  async getShopStopHistory(stopId: string) {
    const res = await apiRequest<{
      stopId: string;
      deliveryDate: string;
      deliveryShift: SubscriptionDeliveryShift;
      customerName: string;
      events: DeliveryEventRecord[];
    }>(`/api/shop/deliveries/${stopId}/history`);
    return res.data;
  },

  async completeShopStop(
    stopId: string,
    payload?: { expectedVersion?: number; notes?: string | null; operationId?: string }
  ) {
    const opId = payload?.operationId ?? createOperationId();
    const res = await apiRequest<{
      stopId: string;
      stopStatus: string;
      stopVersion: number;
      completedItemsCount: number;
    }>(`/api/shop/deliveries/${stopId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ ...payload, operationId: opId }),
    });
    return res.data;
  },

  async addShopExtraItem(
    stopId: string,
    payload: {
      productId: string;
      quantityBase: number;
      markDelivered: boolean;
      notes?: string | null;
      reason?: string;
      expectedStopVersion?: number;
      operationId?: string;
    }
  ) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest<{
      itemId: string;
      itemStatus: string;
      stopId: string;
      stopStatus: string;
      stopVersion: number;
    }>(`/api/shop/deliveries/${stopId}/items`, {
      method: 'POST',
      body: JSON.stringify({ ...payload, operationId: opId }),
    });
    return res.data;
  },

  async reassignShopStop(
    stopId: string,
    payload: {
      assignedEmployeeId: string | null;
      stopIds?: string[];
      reason?: string;
      operationId?: string;
    }
  ) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest<{
      updatedCount: number;
      assignedEmployeeId: string | null;
    }>(`/api/shop/deliveries/${stopId}/reassign`, {
      method: 'PATCH',
      body: JSON.stringify({ ...payload, operationId: opId }),
    });
    return res.data;
  },

  async bulkCompleteShopDeliveries(payload: {
    stopIds: string[];
    notes?: string | null;
    operationId?: string;
  }) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest<{
      completedStopsCount: number;
      completedItemsCount: number;
      skippedAlreadyCompletedCount: number;
    }>('/api/shop/deliveries/bulk-complete', {
      method: 'POST',
      body: JSON.stringify({ ...payload, operationId: opId }),
    });
    return res.data;
  },

  async completeShopItem(
    itemId: string,
    payload?: {
      deliveredQuantityBase?: number;
      reason?: string;
      notes?: string | null;
      expectedVersion?: number;
      operationId?: string;
    }
  ) {
    const opId = payload?.operationId ?? createOperationId();
    const res = await apiRequest(`/api/shop/delivery-items/${itemId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ ...payload, operationId: opId }),
    });
    return res.data;
  },

  async notDeliveredShopItem(
    itemId: string,
    payload: {
      exceptionCode: DeliveryExceptionReason;
      reason?: string;
      notes?: string | null;
      expectedVersion?: number;
      operationId?: string;
    }
  ) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest(
      `/api/shop/delivery-items/${itemId}/not-delivered`,
      {
        method: 'POST',
        body: JSON.stringify({ ...payload, operationId: opId }),
      }
    );
    return res.data;
  },

  async cancelShopItem(
    itemId: string,
    payload: {
      reason: string;
      exceptionCode?: DeliveryExceptionReason;
      notes?: string | null;
      expectedVersion?: number;
      operationId?: string;
    }
  ) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest(`/api/shop/delivery-items/${itemId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ ...payload, operationId: opId }),
    });
    return res.data;
  },

  async correctShopItem(
    itemId: string,
    payload: {
      status: DeliveryItemStatus;
      deliveredQuantityBase?: number;
      exceptionCode?: DeliveryExceptionReason | null;
      reason: string;
      notes?: string | null;
      expectedVersion: number;
      operationId?: string;
    }
  ) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest(`/api/shop/delivery-items/${itemId}/correct`, {
      method: 'POST',
      body: JSON.stringify({ ...payload, operationId: opId }),
    });
    return res.data;
  },

  async getCustomerDeliveryHistory(
    customerId: string,
    params?: {
      month?: string;
      shift?: 'ALL' | SubscriptionDeliveryShift;
      status?: string;
    }
  ) {
    const qs = new URLSearchParams();
    if (params?.month) qs.set('month', params.month);
    if (params?.shift && params.shift !== 'ALL') qs.set('shift', params.shift);
    if (params?.status && params.status !== 'ALL')
      qs.set('status', params.status);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<CustomerDeliveryHistoryResponse>(
      `/api/shop/customers/${customerId}/deliveries${query}`
    );
    return res.data;
  },

  // -------------------------------------------------------------------------
  // Employee Delivery Endpoints (Strictly Non-Financial)
  // -------------------------------------------------------------------------

  async prepareEmployeeTodayDeliveries(payload?: {
    shift?: 'ALL' | SubscriptionDeliveryShift;
    operationId?: string;
  }) {
    const opId = payload?.operationId ?? createOperationId();
    const res = await apiRequest<GenerateDeliveriesResponse>(
      '/api/employee/deliveries/prepare-today',
      {
        method: 'POST',
        body: JSON.stringify({
          shift: payload?.shift ?? 'ALL',
          operationId: opId,
        }),
      }
    );
    return res.data;
  },

  async listEmployeeDeliveries(params?: {
    shift?: 'ALL' | SubscriptionDeliveryShift;
    status?: string;
    routeId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.shift && params.shift !== 'ALL') qs.set('shift', params.shift);
    if (params?.status && params.status !== 'ALL')
      qs.set('status', params.status);
    if (params?.routeId && params.routeId !== 'ALL')
      qs.set('routeId', params.routeId);
    if (params?.search) qs.set('search', params.search);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{
      date: string;
      items: EmployeeDeliveryStopRecord[];
      skippedSummary?: EmployeeSkippedTodayItem[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/api/employee/deliveries${query}`);
    return res.data;
  },

  async getEmployeeDeliverySummary(params?: {
    shift?: 'ALL' | SubscriptionDeliveryShift;
  }) {
    const qs = new URLSearchParams();
    if (params?.shift && params.shift !== 'ALL') qs.set('shift', params.shift);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<EmployeeDeliverySummaryResponse>(
      `/api/employee/deliveries/summary${query}`
    );
    return res.data;
  },

  async completeEmployeeStop(
    stopId: string,
    payload?: { expectedVersion?: number; notes?: string | null; operationId?: string }
  ) {
    const opId = payload?.operationId ?? createOperationId();
    const res = await apiRequest<{
      stopId: string;
      stopStatus: string;
      stopVersion: number;
      completedItemsCount: number;
    }>(`/api/employee/deliveries/${stopId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ ...payload, operationId: opId }),
    });
    return res.data;
  },

  async addEmployeeExtraItem(
    stopId: string,
    payload: {
      productId: string;
      quantityBase: number;
      markDelivered: boolean;
      notes?: string | null;
      reason?: string;
      expectedStopVersion?: number;
      operationId?: string;
    }
  ) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest(
      `/api/employee/deliveries/${stopId}/items`,
      {
        method: 'POST',
        body: JSON.stringify({ ...payload, operationId: opId }),
      }
    );
    return res.data;
  },

  async completeEmployeeItem(
    itemId: string,
    payload?: {
      deliveredQuantityBase?: number;
      reason?: string;
      notes?: string | null;
      expectedVersion?: number;
      operationId?: string;
    }
  ) {
    const opId = payload?.operationId ?? createOperationId();
    const res = await apiRequest(
      `/api/employee/delivery-items/${itemId}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ ...payload, operationId: opId }),
      }
    );
    return res.data;
  },

  async notDeliveredEmployeeItem(
    itemId: string,
    payload: {
      exceptionCode: DeliveryExceptionReason;
      reason?: string;
      notes?: string | null;
      expectedVersion?: number;
      operationId?: string;
    }
  ) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest(
      `/api/employee/delivery-items/${itemId}/not-delivered`,
      {
        method: 'POST',
        body: JSON.stringify({ ...payload, operationId: opId }),
      }
    );
    return res.data;
  },

  async cancelEmployeeItem(
    itemId: string,
    payload: {
      reason: string;
      exceptionCode?: DeliveryExceptionReason;
      notes?: string | null;
      expectedVersion?: number;
      operationId?: string;
    }
  ) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest(
      `/api/employee/delivery-items/${itemId}/cancel`,
      {
        method: 'POST',
        body: JSON.stringify({ ...payload, operationId: opId }),
      }
    );
    return res.data;
  },

  async undoEmployeeItem(
    itemId: string,
    payload?: {
      reason?: string;
      expectedVersion?: number;
      operationId?: string;
    }
  ) {
    const opId = payload?.operationId ?? createOperationId();
    const res = await apiRequest(
      `/api/employee/delivery-items/${itemId}/undo`,
      {
        method: 'POST',
        body: JSON.stringify({ ...payload, operationId: opId }),
      }
    );
    return res.data;
  },

  async bulkCompleteEmployeeDeliveries(payload: {
    stopIds: string[];
    notes?: string | null;
    operationId?: string;
  }) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest<{
      completedStopsCount: number;
      completedItemsCount: number;
      skippedAlreadyCompletedCount: number;
    }>('/api/employee/deliveries/bulk-complete', {
      method: 'POST',
      body: JSON.stringify({ ...payload, operationId: opId }),
    });
    return res.data;
  },
};
