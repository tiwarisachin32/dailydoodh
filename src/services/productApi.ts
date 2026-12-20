import type {
  AuditLogRecord,
  ProductBaseUnit,
  ProductCategory,
  ProductDisplayUnit,
  ProductPriceRecord,
  ProductRecord,
  ProductSalesChannel,
  ProductStatus,
} from '../types/api';
import { apiRequest } from './apiClient';

export interface ProductListFilters {
  search?: string;
  category?: 'ALL' | ProductCategory;
  status?: 'ALL' | ProductStatus;
  salesChannel?: 'ALL' | ProductSalesChannel;
  page?: number;
  limit?: number;
}

export const productApi = {
  async list(filters: ProductListFilters = {}) {
    const qs = new URLSearchParams();
    if (filters.search) qs.set('search', filters.search);
    if (filters.category && filters.category !== 'ALL') {
      qs.set('category', filters.category);
    }
    if (filters.status && filters.status !== 'ALL') {
      qs.set('status', filters.status);
    }
    if (filters.salesChannel && filters.salesChannel !== 'ALL') {
      qs.set('salesChannel', filters.salesChannel);
    }
    if (filters.page) qs.set('page', String(filters.page));
    if (filters.limit) qs.set('limit', String(filters.limit));

    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{
      items: ProductRecord[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/api/shop/products${query}`);
    return res.data;
  },

  async getDetail(id: string) {
    const res = await apiRequest<{
      product: ProductRecord;
      currentRate: ProductPriceRecord | null;
      prices: ProductPriceRecord[];
      subscriptionCounts: {
        active: number;
        paused: number;
        stopped: number;
        affected: number;
        total: number;
      };
      hasHistory: boolean;
      auditLogs: AuditLogRecord[];
    }>(`/api/shop/products/${id}`);
    return res.data;
  },

  async create(payload: {
    name: string;
    description?: string | null;
    category: ProductCategory;
    baseUnit: ProductBaseUnit;
    displayUnit: ProductDisplayUnit;
    minimumQuantityBase: number;
    quantityStepBase: number;
    availableForSubscriptions?: boolean;
    availableForPos?: boolean;
    initialPricePaise?: number;
    initialPriceEffectiveFromDate?: string;
    initialPriceReason?: string;
  }) {
    const res = await apiRequest<{
      product: ProductRecord;
      currentRate: ProductPriceRecord | null;
    }>('/api/shop/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async update(
    id: string,
    payload: {
      name?: string;
      description?: string | null;
      category?: ProductCategory;
      baseUnit?: ProductBaseUnit;
      displayUnit?: ProductDisplayUnit;
      minimumQuantityBase?: number;
      quantityStepBase?: number;
      availableForSubscriptions?: boolean;
      availableForPos?: boolean;
      expectedVersion?: number;
      changeReason?: string;
    }
  ) {
    const res = await apiRequest<{ product: ProductRecord }>(
      `/api/shop/products/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data.product;
  },

  async updateStatus(
    id: string,
    payload: {
      status: ProductStatus;
      reason?: string;
      stopAffectedSubscriptions?: boolean;
      effectiveDate?: string;
    }
  ) {
    const res = await apiRequest<{
      product: ProductRecord;
      stoppedSubscriptionsCount: number;
    }>(`/api/shop/products/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async listPrices(productId: string) {
    const res = await apiRequest<{
      product: ProductRecord;
      todayIst: string;
      currentRate: ProductPriceRecord | null;
      items: ProductPriceRecord[];
    }>(`/api/shop/products/${productId}/prices`);
    return res.data;
  },

  async createPrice(
    productId: string,
    payload: {
      pricePaise: number;
      effectiveFromDate?: string;
      effectiveToDateExclusive?: string | null;
      changeReason?: string;
      expectedProductVersion?: number;
    }
  ) {
    const res = await apiRequest<{
      price: ProductPriceRecord;
      productVersion: number;
    }>(`/api/shop/products/${productId}/prices`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async cancelFuturePrice(
    productId: string,
    priceId: string,
    reason?: string
  ) {
    const res = await apiRequest<{
      price: ProductPriceRecord;
      productVersion: number;
    }>(`/api/shop/products/${productId}/prices/${priceId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    return res.data;
  },
};
