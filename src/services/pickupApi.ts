import type {
  DailyPickupsResponse,
  DeliveryExceptionReason,
  FulfilmentMode,
  GenerateDailyPickupsResponse,
  PickupItemHistoryResponse,
  PickupItemRecord,
  PickupItemStatus,
  PickupStopStatus,
} from '../types/api';
import { apiRequest } from './apiClient';

export type PickupPortalMode = 'shop' | 'employee';

function basePath(mode: PickupPortalMode): string {
  return mode === 'shop' ? '/api/shop/pickups' : '/api/employee/pickups';
}

export const pickupApi = {
  async generate(
    mode: PickupPortalMode,
    payload: {
      date?: string;
      shift?: 'ALL' | 'MORNING' | 'EVENING';
      operationId?: string;
    }
  ) {
    const endpoint =
      mode === 'shop'
        ? `${basePath(mode)}/generate`
        : `${basePath(mode)}/prepare-today`;
    const res = await apiRequest<GenerateDailyPickupsResponse>(endpoint, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async list(
    mode: PickupPortalMode,
    params: {
      date?: string;
      shift?: 'ALL' | 'MORNING' | 'EVENING';
      status?: 'ALL' | 'COMPLETED' | PickupItemStatus;
      search?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const qs = new URLSearchParams();
    if (params.date) qs.set('date', params.date);
    if (params.shift && params.shift !== 'ALL') qs.set('shift', params.shift);
    if (params.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params.search?.trim()) qs.set('search', params.search.trim());
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<DailyPickupsResponse>(
      `${basePath(mode)}${query}`
    );
    return res.data;
  },

  async getItemHistory(mode: PickupPortalMode, itemId: string) {
    const res = await apiRequest<PickupItemHistoryResponse>(
      `${basePath(mode)}/items/${itemId}/history`
    );
    return res.data;
  },

  async confirmItem(
    mode: PickupPortalMode,
    itemId: string,
    payload: {
      actualQuantityBase?: number;
      extraQuantityBase?: number;
      reason?: string | null;
      notes?: string | null;
      expectedVersion?: number;
      operationId: string;
    }
  ) {
    const res = await apiRequest<{
      item: PickupItemRecord;
      stopPickupStatus: PickupStopStatus;
      replayed?: boolean;
    }>(`${basePath(mode)}/items/${itemId}/confirm`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async markNotCollected(
    mode: PickupPortalMode,
    itemId: string,
    payload: {
      exceptionCode?: DeliveryExceptionReason | null;
      reason?: string | null;
      notes?: string | null;
      expectedVersion?: number;
      operationId: string;
    }
  ) {
    const res = await apiRequest<{
      item: PickupItemRecord;
      stopPickupStatus: PickupStopStatus;
      replayed?: boolean;
    }>(`${basePath(mode)}/items/${itemId}/not-collected`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async cancelItem(
    itemId: string,
    payload: {
      reason?: string | null;
      expectedVersion?: number;
      operationId: string;
    }
  ) {
    const res = await apiRequest<{
      item: PickupItemRecord;
      stopPickupStatus: PickupStopStatus;
      replayed?: boolean;
    }>(`/api/shop/pickups/items/${itemId}/cancel`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async undoItem(
    mode: PickupPortalMode,
    itemId: string,
    payload: {
      reason?: string | null;
      expectedVersion?: number;
      operationId: string;
    }
  ) {
    const res = await apiRequest<{
      item: PickupItemRecord;
      stopPickupStatus: PickupStopStatus;
      replayed?: boolean;
    }>(`${basePath(mode)}/items/${itemId}/undo`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async addExtraItem(
    mode: PickupPortalMode,
    stopId: string,
    payload: {
      productId: string;
      quantityBase: number;
      markCollectedNow?: boolean;
      notes?: string | null;
      operationId: string;
    }
  ) {
    const res = await apiRequest<{
      item: PickupItemRecord;
      stopPickupStatus: PickupStopStatus;
      replayed?: boolean;
    }>(`${basePath(mode)}/stops/${stopId}/extra`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async switchItemFulfilment(
    itemId: string,
    payload: {
      targetFulfilmentMode: FulfilmentMode;
      reason?: string;
      expectedVersion?: number;
      operationId: string;
    }
  ) {
    const res = await apiRequest<{
      item: Record<string, unknown>;
      stop: Record<string, unknown> | null;
      previousFulfilmentMode: FulfilmentMode;
      newFulfilmentMode: FulfilmentMode;
      hasMixedFulfilment: boolean;
    }>(`/api/shop/delivery-items/${itemId}/switch-fulfilment`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },
};
