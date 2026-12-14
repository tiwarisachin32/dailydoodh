import type {
  AuditLogRecord,
  CustomerMonthlyCalendarResponse,
  CustomerRecord,
  CustomerSubscriptionRecord,
  CustomerSubscriptionRevisionRecord,
  CustomerSubscriptionStatus,
  DailyRequirementsForecastResponse,
  FulfilmentPreviewResponse,
  HybridFulfilmentSchedule,
  ProductRecord,
  SubscriptionDeliveryShift,
  SubscriptionFrequency,
  SubscriptionFulfilmentMode,
  SubscriptionPricingMode,
  WeekdayName,
} from '../types/api';
import { apiRequest } from './apiClient';

export interface ShopSubscriptionOverviewFilters {
  search?: string;
  customerId?: string;
  productId?: string;
  employeeId?: string;
  routeId?: string;
  shift?: 'ALL' | SubscriptionDeliveryShift;
  frequency?: 'ALL' | SubscriptionFrequency;
  status?: 'ALL' | CustomerSubscriptionStatus;
  page?: number;
  limit?: number;
}

export const customerSubscriptionApi = {
  async listOverview(filters: ShopSubscriptionOverviewFilters = {}) {
    const qs = new URLSearchParams();
    if (filters.search) qs.set('search', filters.search);
    if (filters.customerId) qs.set('customerId', filters.customerId);
    if (filters.productId) qs.set('productId', filters.productId);
    if (filters.employeeId) qs.set('employeeId', filters.employeeId);
    if (filters.routeId) qs.set('routeId', filters.routeId);
    if (filters.shift && filters.shift !== 'ALL') qs.set('shift', filters.shift);
    if (filters.frequency && filters.frequency !== 'ALL') {
      qs.set('frequency', filters.frequency);
    }
    if (filters.status && filters.status !== 'ALL') {
      qs.set('status', filters.status);
    }
    if (filters.page) qs.set('page', String(filters.page));
    if (filters.limit) qs.set('limit', String(filters.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{
      items: CustomerSubscriptionRecord[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/api/shop/customer-subscriptions${query}`);
    return res.data;
  },

  async listForCustomer(customerId: string, month?: string) {
    const qs = new URLSearchParams();
    if (month) qs.set('month', month);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{
      customer: CustomerRecord;
      items: CustomerSubscriptionRecord[];
    }>(`/api/shop/customers/${customerId}/subscriptions${query}`);
    return res.data;
  },

  async createForCustomer(
    customerId: string,
    payload: {
      productId: string;
      quantityBase: number;
      frequency: SubscriptionFrequency;
      selectedWeekdays?: WeekdayName[];
      intervalDays?: number | null;
      recurrenceAnchorDate?: string;
      deliveryShift: SubscriptionDeliveryShift;
      fulfilmentMode?: SubscriptionFulfilmentMode;
      hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
      pricingMode: SubscriptionPricingMode;
      fixedPricePaise?: number | null;
      startDate?: string;
      endDateExclusive?: string | null;
      notes?: string | null;
      changeReason?: string;
    }
  ) {
    const res = await apiRequest<{
      subscription: CustomerSubscriptionRecord;
      revision: CustomerSubscriptionRevisionRecord;
      rateWarning: string | null;
    }>(`/api/shop/customers/${customerId}/subscriptions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async getDetail(subscriptionId: string) {
    const res = await apiRequest<{
      subscription: CustomerSubscriptionRecord;
      customer: CustomerRecord | null;
      product: ProductRecord | null;
      currentRevision: CustomerSubscriptionRevisionRecord | null;
      revisions: CustomerSubscriptionRevisionRecord[];
      auditLogs: AuditLogRecord[];
    }>(`/api/shop/customer-subscriptions/${subscriptionId}`);
    return res.data;
  },

  async update(
    subscriptionId: string,
    payload: {
      effectiveFromDate?: string;
      endDateExclusive?: string | null;
      quantityBase?: number;
      frequency?: SubscriptionFrequency;
      selectedWeekdays?: WeekdayName[];
      intervalDays?: number | null;
      recurrenceAnchorDate?: string;
      deliveryShift?: SubscriptionDeliveryShift;
      fulfilmentMode?: SubscriptionFulfilmentMode;
      hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
      pricingMode?: SubscriptionPricingMode;
      fixedPricePaise?: number | null;
      notes?: string | null;
      changeReason?: string;
      expectedVersion?: number;
    }
  ) {
    const res = await apiRequest<{
      subscription: CustomerSubscriptionRecord;
      revision: CustomerSubscriptionRevisionRecord;
    }>(`/api/shop/customer-subscriptions/${subscriptionId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async updateStatus(
    subscriptionId: string,
    payload: {
      status: CustomerSubscriptionStatus;
      effectiveDate?: string;
      reason?: string;
      expectedVersion?: number;
    }
  ) {
    const res = await apiRequest<{
      subscription: CustomerSubscriptionRecord;
      revision: CustomerSubscriptionRevisionRecord | null;
    }>(`/api/shop/customer-subscriptions/${subscriptionId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async getHistory(subscriptionId: string) {
    const res = await apiRequest<{
      subscription: CustomerSubscriptionRecord;
      revisions: CustomerSubscriptionRevisionRecord[];
      auditLogs: AuditLogRecord[];
    }>(`/api/shop/customer-subscriptions/${subscriptionId}/history`);
    return res.data;
  },

  async getMonthlyCalendar(
    customerId: string,
    params: {
      month?: string;
      productId?: string;
      shift?: 'ALL' | SubscriptionDeliveryShift;
    } = {}
  ) {
    const qs = new URLSearchParams();
    if (params.month) qs.set('month', params.month);
    if (params.productId) qs.set('productId', params.productId);
    if (params.shift && params.shift !== 'ALL') qs.set('shift', params.shift);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<CustomerMonthlyCalendarResponse>(
      `/api/shop/customers/${customerId}/subscription-calendar${query}`
    );
    return res.data;
  },

  async getDailyRequirements(date?: string) {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<DailyRequirementsForecastResponse>(
      `/api/shop/requirements/daily${query}`
    );
    return res.data;
  },

  async previewFulfilmentSchedule(
    customerId: string,
    payload: {
      subscriptionId?: string | null;
      productId?: string | null;
      frequency: SubscriptionFrequency;
      selectedWeekdays?: WeekdayName[];
      intervalDays?: number | null;
      recurrenceAnchorDate?: string | null;
      deliveryShift: SubscriptionDeliveryShift;
      fulfilmentMode: SubscriptionFulfilmentMode;
      hybridFulfilmentSchedule?: HybridFulfilmentSchedule | null;
      startDate?: string;
      endDateExclusive?: string | null;
      days?: number;
    }
  ) {
    const res = await apiRequest<FulfilmentPreviewResponse>(
      `/api/shop/customers/${customerId}/fulfilment-preview`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },
};
