import type {
  AuditLogRecord,
  AuthUser,
  DerivedSubscriptionState,
  PlanRecord,
  PlatformSettingsRecord,
  ShopRecord,
  ShopStatus,
  ShopSubscriptionRecord,
  SubscriptionStatus,
} from '../types/api';
import { apiRequest } from './apiClient';

export interface AdminDashboardResponse {
  stats: {
    totalShops: number;
    activeShops: number;
    inactiveShops: number;
    suspendedShops: number;
    trialShops: number;
    paidShops: number;
    gracePeriodShops: number;
    expiredShops: number;
  };
  upcomingRenewals: Array<{
    shopId: string;
    shopCode: string;
    shopName: string;
    ownerName: string;
    planName: string;
    effectiveStatus: SubscriptionStatus;
    activeEndDate: string;
    daysRemaining: number;
  }>;
  plans: PlanRecord[];
}

export interface AdminShopListItem extends ShopRecord {
  subscription: (ShopSubscriptionRecord & { planId: PlanRecord }) | null;
  subscriptionState: DerivedSubscriptionState;
}

export interface CreateShopPayload {
  shopName: string;
  ownerName: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  upiId?: string;
  initialPassword: string;
}

export const adminApi = {
  async getDashboard(): Promise<AdminDashboardResponse> {
    const res = await apiRequest<AdminDashboardResponse>('/api/admin/dashboard');
    return res.data;
  },

  async listShops(params: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.status) qs.set('status', params.status);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));

    const res = await apiRequest<{ shops: AdminShopListItem[] }>(
      `/api/admin/shops?${qs.toString()}`
    );
    return {
      shops: res.data.shops,
      meta: res.meta as {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      },
    };
  },

  async createShop(payload: CreateShopPayload) {
    const res = await apiRequest<{
      shop: ShopRecord;
      owner: AuthUser;
      subscription: ShopSubscriptionRecord;
    }>('/api/admin/shops', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async getShopDetail(id: string) {
    const res = await apiRequest<{
      shop: ShopRecord;
      owner: AuthUser | null;
      subscription: (ShopSubscriptionRecord & { planId: PlanRecord }) | null;
      subscriptionState: DerivedSubscriptionState;
      employeeCount: number;
      auditLogs: AuditLogRecord[];
    }>(`/api/admin/shops/${id}`);
    return res.data;
  },

  async updateShop(id: string, payload: Partial<ShopRecord>) {
    const res = await apiRequest<{ shop: ShopRecord }>(`/api/admin/shops/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data.shop;
  },

  async updateShopStatus(id: string, status: ShopStatus, reason?: string) {
    const res = await apiRequest<{ shop: ShopRecord }>(
      `/api/admin/shops/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, reason }),
      }
    );
    return res.data.shop;
  },

  async resetOwnerAccess(id: string, temporaryPassword: string) {
    const res = await apiRequest<{
      reset: boolean;
      ownerId: string;
      mustChangePassword: boolean;
    }>(`/api/admin/shops/${id}/reset-owner-access`, {
      method: 'POST',
      body: JSON.stringify({ temporaryPassword }),
    });
    return res.data;
  },

  async listPlans(): Promise<PlanRecord[]> {
    const res = await apiRequest<{ plans: PlanRecord[] }>('/api/admin/plans');
    return res.data.plans;
  },

  async createPlan(payload: {
    planCode: string;
    name: string;
    monthlyPricePaise: number;
    maxCustomers: number;
    maxEmployees: number;
    features: string[];
    isActive: boolean;
    sortOrder: number;
  }) {
    const res = await apiRequest<{ plan: PlanRecord }>('/api/admin/plans', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data.plan;
  },

  async updatePlan(
    id: string,
    payload: Partial<{
      name: string;
      monthlyPricePaise: number;
      maxCustomers: number;
      maxEmployees: number;
      features: string[];
      isActive: boolean;
      sortOrder: number;
    }>
  ) {
    const res = await apiRequest<{ plan: PlanRecord }>(`/api/admin/plans/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data.plan;
  },

  async listSubscriptions() {
    const res = await apiRequest<{
      subscriptions: Array<
        ShopSubscriptionRecord & {
          shopId: ShopRecord;
          planId: PlanRecord;
          subscriptionState: DerivedSubscriptionState;
        }
      >;
    }>('/api/admin/subscriptions');
    return res.data.subscriptions;
  },

  async updateShopSubscription(
    shopId: string,
    payload: {
      planId?: string;
      status?: SubscriptionStatus;
      extendTrialMonths?: number;
      activateMonths?: number;
    }
  ) {
    const res = await apiRequest<{
      subscription: ShopSubscriptionRecord;
      subscriptionState: DerivedSubscriptionState;
    }>(`/api/admin/subscriptions/${shopId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async getSettings(): Promise<PlatformSettingsRecord> {
    const res = await apiRequest<{ settings: PlatformSettingsRecord }>(
      '/api/admin/settings'
    );
    return res.data.settings;
  },

  async updateSettings(payload: Partial<PlatformSettingsRecord>) {
    const res = await apiRequest<{ settings: PlatformSettingsRecord }>(
      '/api/admin/settings',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data.settings;
  },
};
