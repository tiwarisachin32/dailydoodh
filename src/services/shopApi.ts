import type {
  AuthUser,
  DerivedSubscriptionState,
  DocumentSettingsRecord,
  FinanceDashboardResponse,
  PlanRecord,
  ProductRequirementRow,
  ShopDashboardPhase5Summary,
  ShopOperationalAlert,
  ShopRecord,
  ShopSubscriptionRecord,
  ShopUsageSummary,
  UnitRequirementTotal,
  UpdateDocumentSettingsPayload,
} from '../types/api';
import {
  ApiClientError,
  apiRequest,
  notifyUnauthorizedResponse,
} from './apiClient';

export interface ShopDashboardStats {
  totalRegisteredCustomers: number;
  activeCustomers: number;
  pausedCustomers: number;
  inactiveCustomers: number;
  unassignedActiveCustomers: number;
  totalEmployees: number;
  activeEmployees: number;
  inactiveEmployees: number;
  activeDeliveryRoutes: number;
}

export interface ShopDashboardPhase3Summary {
  todayDate: string;
  activeProductsCount: number;
  inactiveProductsCount: number;
  activeCustomerSubscriptionsCount: number;
  pausedCustomerSubscriptionsCount: number;
  customersWithoutSubscriptionsCount: number;
  todayScheduledCustomersCount: number;
  todayExpectedDeliveryLinesCount: number;
  todayUnassignedDeliveriesCount: number;
  todayExpectedMorningByUnit: UnitRequirementTotal[];
  todayExpectedEveningByUnit: UnitRequirementTotal[];
  todayProductWiseRequirements: ProductRequirementRow[];
}

export interface ShopDashboardPhase4Summary {
  todayDate: string;
  stops: {
    total: number;
    pending: number;
    partiallyCompleted: number;
    delivered: number;
    notDelivered: number;
    cancelled: number;
    completedWithExceptions: number;
    unassignedPending: number;
  };
  items: {
    total: number;
    pending: number;
    delivered: number;
    notDelivered: number;
    cancelled: number;
    extraOrders: number;
    unresolvedRates: number;
  };
  estimatedAmountPaiseTotal: number;
  actualDeliveredAmountPaiseTotal: number;
}

export interface ShopDashboardResponse {
  shop: ShopRecord;
  subscription: (ShopSubscriptionRecord & { planId: PlanRecord }) | null;
  subscriptionState: DerivedSubscriptionState;
  usage: ShopUsageSummary;
  stats: ShopDashboardStats;
  phase3Summary?: ShopDashboardPhase3Summary;
  phase4Summary?: ShopDashboardPhase4Summary;
  phase5Summary?: ShopDashboardPhase5Summary;
  phase6FinanceSummary?: FinanceDashboardResponse;
  operationalAlerts?: ShopOperationalAlert[];
  supportContact: {
    email: string;
    mobile: string;
  };
  upcomingModules: Array<{
    key: string;
    title: string;
    phase: string;
  }>;
}

export const shopApi = {
  async getDashboard(): Promise<ShopDashboardResponse> {
    const res = await apiRequest<ShopDashboardResponse>('/api/shop/dashboard');
    return res.data;
  },

  async getProfile(): Promise<{ shop: ShopRecord; owner: AuthUser }> {
    const res = await apiRequest<{ shop: ShopRecord; owner: AuthUser }>(
      '/api/shop/profile'
    );
    return res.data;
  },

  async updateProfile(payload: Partial<ShopRecord>): Promise<ShopRecord> {
    const res = await apiRequest<{ shop: ShopRecord }>('/api/shop/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data.shop;
  },

  async getDocumentSettings(): Promise<DocumentSettingsRecord> {
    const res = await apiRequest<{ documentSettings: DocumentSettingsRecord }>(
      '/api/shop/document-settings'
    );
    return res.data.documentSettings;
  },

  async updateDocumentSettings(
    payload: UpdateDocumentSettingsPayload
  ): Promise<DocumentSettingsRecord> {
    const res = await apiRequest<{ documentSettings: DocumentSettingsRecord }>(
      '/api/shop/document-settings',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data.documentSettings;
  },

  async uploadDocumentLogo(file: File): Promise<DocumentSettingsRecord> {
    const formData = new FormData();
    formData.append('logo', file);

    const response = await fetch('/api/shop/document-settings/logo', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'DailyDoodh',
      },
      body: formData,
      credentials: 'include',
    });

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new ApiClientError(
        response.status,
        'INVALID_RESPONSE',
        'Received an unexpected response while uploading logo.'
      );
    }

    const payload = (await response.json()) as {
      success: boolean;
      data?: { documentSettings: DocumentSettingsRecord };
      error?: { code: string; message: string; details?: unknown };
    };

    if (!response.ok || !payload.success || !payload.data) {
      const code = payload.error?.code ?? 'LOGO_UPLOAD_FAILED';
      notifyUnauthorizedResponse(
        response.status,
        '/api/shop/document-settings/logo',
        code
      );
      throw new ApiClientError(
        response.status,
        code,
        payload.error?.message ?? 'Unable to upload shop logo.',
        payload.error?.details
      );
    }

    return payload.data.documentSettings;
  },

  async removeDocumentLogo(): Promise<DocumentSettingsRecord> {
    const res = await apiRequest<{ documentSettings: DocumentSettingsRecord }>(
      '/api/shop/document-settings/logo',
      {
        method: 'DELETE',
      }
    );
    return res.data.documentSettings;
  },

  async getSubscription() {
    const res = await apiRequest<{
      subscription: (ShopSubscriptionRecord & { planId: PlanRecord }) | null;
      subscriptionState: DerivedSubscriptionState;
      usage: ShopUsageSummary;
      supportContact: { email: string; mobile: string };
    }>('/api/shop/subscription');
    return res.data;
  },
};
