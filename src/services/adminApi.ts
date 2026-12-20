import type {
  AdminAnalyticsOverviewResponse,
  AdminHealthMonitoringSnapshot,
  AdminStorageMonitoringSnapshot,
  AdminSubscriptionRevenueSummary,
  AnalyticsPeriodType,
  AuditLogRecord,
  AuthUser,
  DerivedSubscriptionState,
  ModuleObligationsReport,
  PlanBundleDiscount,
  PlanModulePricing,
  PlanRecord,
  PlatformModule,
  PlatformSettingsRecord,
  ResolvedShopModuleEntitlements,
  SaaSSubscriptionPaymentRecord,
  SaasPaymentStatus,
  ShopModuleGrantInput,
  ShopRecord,
  ShopStatus,
  ShopSubscriptionHistoryRecord,
  ShopSubscriptionRecord,
  ShopUsageSummary,
  SubscriptionQuotation,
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
  revenueSummary?: AdminSubscriptionRevenueSummary;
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
  moduleEntitlements?: ResolvedShopModuleEntitlements;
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
  planId?: string;
  modules?: PlatformModule[];
  moduleEntitlements?: ShopModuleGrantInput[];
  initialPassword: string;
}

export const adminApi = {
  async getDashboard(): Promise<AdminDashboardResponse> {
    const res = await apiRequest<AdminDashboardResponse>('/api/admin/dashboard');
    return res.data;
  },

  async getAnalytics(params?: {
    period?: AnalyticsPeriodType;
    month?: string;
    quarter?: number;
    year?: number;
    refresh?: boolean;
    storageRefresh?: boolean;
  }): Promise<AdminAnalyticsOverviewResponse> {
    const qs = new URLSearchParams();
    if (params?.period) qs.set('period', params.period);
    if (params?.month) qs.set('month', params.month);
    if (params?.quarter) qs.set('quarter', String(params.quarter));
    if (params?.year) qs.set('year', String(params.year));
    if (params?.refresh) qs.set('refresh', 'true');
    if (params?.storageRefresh) qs.set('storageRefresh', 'true');
    const queryString = qs.toString();
    const res = await apiRequest<AdminAnalyticsOverviewResponse>(
      `/api/admin/analytics${queryString ? `?${queryString}` : ''}`
    );
    return res.data;
  },

  async getStorageStats(
    forceRefresh = false
  ): Promise<AdminStorageMonitoringSnapshot> {
    const res = await apiRequest<{ storage: AdminStorageMonitoringSnapshot }>(
      `/api/admin/analytics/storage${forceRefresh ? '?refresh=true' : ''}`
    );
    return res.data.storage;
  },

  async getHealthMonitoring(): Promise<AdminHealthMonitoringSnapshot> {
    const res = await apiRequest<{ health: AdminHealthMonitoringSnapshot }>(
      '/api/admin/analytics/health'
    );
    return res.data.health;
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
      moduleEntitlements?: ResolvedShopModuleEntitlements;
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
      moduleEntitlements?: ResolvedShopModuleEntitlements;
      usage: ShopUsageSummary;
      plans: PlanRecord[];
      subscriptionPayments: SaaSSubscriptionPaymentRecord[];
      subscriptionHistory: ShopSubscriptionHistoryRecord[];
      employeeCount: number;
      auditLogs: AuditLogRecord[];
    }>(`/api/admin/shops/${id}`);
    return res.data;
  },

  async checkShopModuleObligations(
    id: string,
    payload: {
      targetModules: PlatformModule[];
      moduleEntitlements?: ShopModuleGrantInput[];
    }
  ) {
    const res = await apiRequest<{
      currentActiveModules: PlatformModule[];
      resultingActiveModules: PlatformModule[];
      modulesBeingRestricted: PlatformModule[];
      obligations: ModuleObligationsReport;
    }>(`/api/admin/shops/${id}/modules/check-obligations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async updateShopModuleEntitlements(
    id: string,
    payload: {
      moduleEntitlements: ShopModuleGrantInput[];
      reason?: string;
      confirmUnresolvedObligations?: boolean;
    }
  ) {
    const res = await apiRequest<{
      subscription: ShopSubscriptionRecord;
      moduleEntitlements: ResolvedShopModuleEntitlements;
      obligations: ModuleObligationsReport | null;
    }>(`/api/admin/shops/${id}/modules`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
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
    description?: string;
    monthlyPricePaise: number;
    maxCustomers: number;
    maxEmployees: number;
    features: string[];
    includedModules?: PlatformModule[];
    availableModules?: PlatformModule[];
    modulePricing?: Partial<PlanModulePricing>;
    bundleDiscounts?: Array<Partial<PlanBundleDiscount>>;
    pricingEffectiveFrom?: string | null;
    pricingChangeNote?: string | null;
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
      description: string;
      monthlyPricePaise: number;
      maxCustomers: number;
      maxEmployees: number;
      features: string[];
      includedModules: PlatformModule[];
      availableModules: PlatformModule[];
      modulePricing: Partial<PlanModulePricing>;
      bundleDiscounts: Array<Partial<PlanBundleDiscount>>;
      pricingEffectiveFrom: string | null;
      pricingChangeNote: string | null;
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

  async quoteSubscription(payload: {
    planId: string;
    shopId?: string;
    selectedModules?: PlatformModule[];
    billingMonths?: number;
    complimentaryModules?: Array<{
      module: PlatformModule;
      isComplimentary?: boolean;
      reason?: string | null;
      status?: 'ACTIVE' | 'REVOKED';
    }>;
    asOfDate?: string;
  }): Promise<SubscriptionQuotation> {
    const res = await apiRequest<{ quote: SubscriptionQuotation }>(
      '/api/admin/subscriptions/quote',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data.quote;
  },

  async listSubscriptions() {
    const res = await apiRequest<{
      subscriptions: Array<
        ShopSubscriptionRecord & {
          shopId: ShopRecord;
          planId: PlanRecord;
          subscriptionState: DerivedSubscriptionState;
          moduleEntitlements?: ResolvedShopModuleEntitlements;
        }
      >;
      statusBreakdown: {
        total: number;
        trial: number;
        active: number;
        gracePeriod: number;
        expired: number;
        suspended: number;
      };
      revenueSummary: AdminSubscriptionRevenueSummary;
    }>('/api/admin/subscriptions');
    return res.data;
  },

  async updateShopSubscription(
    shopId: string,
    payload: {
      planId?: string;
      status?: SubscriptionStatus;
      extendTrialMonths?: number;
      activateMonths?: number;
      reason?: string;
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

  async listSubscriptionPayments(params?: {
    status?: 'ALL' | SaasPaymentStatus;
    shopId?: string;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.shopId) qs.set('shopId', params.shopId);
    if (params?.limit) qs.set('limit', String(params.limit));
    const queryString = qs.toString();
    const res = await apiRequest<{
      payments: SaaSSubscriptionPaymentRecord[];
      revenueSummary: AdminSubscriptionRevenueSummary;
      pendingCount: number;
    }>(`/api/admin/subscription-payments${queryString ? `?${queryString}` : ''}`);
    return res.data;
  },

  async verifySubscriptionPayment(
    id: string,
    payload: {
      action: 'APPROVE' | 'REJECT';
      verificationNotes?: string;
      rejectionReason?: string;
    }
  ) {
    const res = await apiRequest<{
      payment: SaaSSubscriptionPaymentRecord;
      subscription: ShopSubscriptionRecord;
      subscriptionState: DerivedSubscriptionState;
    }>(`/api/admin/subscription-payments/${id}/verify`, {
      method: 'POST',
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
