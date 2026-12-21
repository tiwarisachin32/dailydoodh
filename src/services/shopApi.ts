import type {
  AuthUser,
  DerivedSubscriptionState,
  DocumentSettingsRecord,
  FinanceDashboardResponse,
  ModuleBlockingLayer,
  ModuleRuntimeStatus,
  OnboardingStepKey,
  PlanRecord,
  PlatformModule,
  PlatformUpiDetails,
  PosBillingPreviewRequest,
  PosBillingPreviewResponse,
  PosCatalogResponse,
  PosCustomerSearchResponse,
  ProductBaseUnit,
  ProductCategory,
  ProductDisplayUnit,
  ProductRequirementRow,
  ResolvedShopModuleEntitlements,
  SaaSSubscriptionPaymentRecord,
  ShopDashboardPhase5Summary,
  ShopOnboardingState,
  ShopOperationalAlert,
  ShopPlanOption,
  ShopPosFoundationResponse,
  ShopRecord,
  ShopSubscriptionHistoryRecord,
  ShopSubscriptionRecord,
  ShopUsageSummary,
  SubscriptionQuotation,
  UnitRequirementTotal,
  UpdateDocumentSettingsPayload,
} from '../types/api';
import {
  ApiClientError,
  apiRequest,
  notifyUnauthorizedResponse,
} from './apiClient';
import { resolveApiUrl } from './apiConfig';
import {
  applyAuthHeadersForFetch,
  getAuthFetchCredentials,
} from './nativeAuthSession';
import {
  extractFilenameFromContentDisposition,
  sanitizeDocumentFilename,
  validateDocumentResponse,
} from './nativeDocumentService';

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

export interface ShopDashboardPhase4ProductTotal {
  productId: string;
  productName: string;
  baseUnit: ProductBaseUnit;
  displayUnit: ProductDisplayUnit;
  scheduledQuantityBase: number;
  deliveredQuantityBase: number;
  pickupScheduledQuantityBase: number;
  pickupCollectedQuantityBase: number;
  combinedScheduledQuantityBase: number;
  combinedActualQuantityBase: number;
  extraQuantityBase: number;
  notDeliveredQuantityBase: number;
  notCollectedQuantityBase: number;
  cancelledQuantityBase: number;
  estimatedAmountPaise: number;
  actualAmountPaise: number;
  combinedSupplyValuePaise: number;
}

export interface ShopDashboardPhase4Summary {
  todayDate: string;
  pickupEnabled?: boolean;
  hasPickupActivity?: boolean;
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
  pickup?: {
    stops: {
      total: number;
      pending: number;
      partiallyCollected: number;
      collected: number;
      notCollected: number;
      cancelled: number;
    };
    items: {
      total: number;
      pending: number;
      collected: number;
      partiallyCollected: number;
      notCollected: number;
      cancelled: number;
      extraOrders: number;
      unresolvedRates: number;
    };
  };
  quantities?: {
    homeDeliveryScheduledBase: number;
    homeDeliveryActualBase: number;
    homeDeliveryExtraBase: number;
    homeDeliveryNotDeliveredBase: number;
    homeDeliveryCancelledBase: number;
    pickupScheduledBase: number;
    pickupActualBase: number;
    pickupExtraIncludedBase: number;
    pickupPartialShortfallBase: number;
    pickupNotCollectedBase: number;
    pickupCancelledBase: number;
    combinedScheduledBase: number;
    combinedActualBase: number;
    combinedExtraIncludedBase: number;
    combinedCancelledBase: number;
    combinedNotCollectedOrDeliveredBase: number;
  };
  estimatedAmountPaiseTotal: number;
  actualDeliveredAmountPaiseTotal: number;
  storePickupEstimatedAmountPaiseTotal?: number;
  storePickupActualCollectedAmountPaiseTotal?: number;
  combinedEstimatedAmountPaiseTotal?: number;
  combinedSupplyValuePaiseTotal?: number;
  productTotals?: ShopDashboardPhase4ProductTotal[];
}

export interface ShopDashboardResponse {
  shop: ShopRecord;
  subscription: (ShopSubscriptionRecord & { planId: PlanRecord }) | null;
  subscriptionState: DerivedSubscriptionState;
  moduleEntitlements?: ResolvedShopModuleEntitlements;
  usage: ShopUsageSummary;
  stats: ShopDashboardStats;
  phase3Summary?: ShopDashboardPhase3Summary;
  phase4Summary?: ShopDashboardPhase4Summary;
  phase5Summary?: ShopDashboardPhase5Summary;
  phase6FinanceSummary?: FinanceDashboardResponse;
  posSummary?: {
    featureEnabled: boolean;
    shopPosEnabled: boolean;
    entitled?: boolean;
    entitlementStatus?: ModuleRuntimeStatus;
    blockingLayer?: ModuleBlockingLayer;
    blockingReason?: string | null;
    posEnabled: boolean;
    posStaffCount: number;
    foundationOnly: boolean;
  };
  pendingCustomerRequestsCount?: number;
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

  async getPosFoundation(): Promise<ShopPosFoundationResponse> {
    const res = await apiRequest<ShopPosFoundationResponse>(
      '/api/shop/pos/foundation'
    );
    return res.data;
  },

  async getPosCatalog(params?: {
    search?: string;
    category?: 'ALL' | ProductCategory;
    selectableOnly?: boolean;
  }): Promise<PosCatalogResponse> {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.category && params.category !== 'ALL') {
      qs.set('category', params.category);
    }
    if (params?.selectableOnly) {
      qs.set('selectableOnly', 'true');
    }
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<PosCatalogResponse>(
      `/api/shop/pos/catalog${query}`
    );
    return res.data;
  },

  async searchPosCustomers(params?: {
    search?: string;
    limit?: number;
  }): Promise<PosCustomerSearchResponse> {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<PosCustomerSearchResponse>(
      `/api/shop/pos/customers${query}`
    );
    return res.data;
  },

  async previewPosBilling(
    payload: PosBillingPreviewRequest
  ): Promise<PosBillingPreviewResponse> {
    const res = await apiRequest<PosBillingPreviewResponse>(
      '/api/shop/pos/preview',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async getProfile(): Promise<{
    shop: ShopRecord;
    owner: AuthUser;
    moduleEntitlements?: ResolvedShopModuleEntitlements;
  }> {
    const res = await apiRequest<{
      shop: ShopRecord;
      owner: AuthUser;
      moduleEntitlements?: ResolvedShopModuleEntitlements;
    }>('/api/shop/profile');
    return res.data;
  },

  async updateProfile(payload: Partial<ShopRecord>): Promise<ShopRecord> {
    const res = await apiRequest<{
      shop: ShopRecord;
      moduleEntitlements?: ResolvedShopModuleEntitlements;
    }>('/api/shop/profile', {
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

    const logoPath = '/api/shop/document-settings/logo';
    const headers = await applyAuthHeadersForFetch(
      new Headers({
        Accept: 'application/json',
        'X-Requested-With': 'DailyDoodh',
      }),
      logoPath
    );
    const response = await fetch(resolveApiUrl(logoPath), {
      method: 'POST',
      headers,
      body: formData,
      credentials: getAuthFetchCredentials(),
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

  async downloadUpiQrPng(): Promise<{ blob: Blob; filename: string }> {
    const qrPath = '/api/shop/document-settings/upi-qr/download';
    const headers = await applyAuthHeadersForFetch(
      new Headers({ 'X-Requested-With': 'DailyDoodh' }),
      qrPath
    );
    const response = await fetch(resolveApiUrl(qrPath), {
      method: 'GET',
      headers,
      credentials: getAuthFetchCredentials(),
    });

    if (!response.ok) {
      let code = 'UPI_QR_DOWNLOAD_FAILED';
      let message = 'Unable to download UPI QR PNG.';
      try {
        const json = (await response.json()) as {
          error?: { code?: string; message?: string };
        };
        if (json.error?.code) code = json.error.code;
        if (json.error?.message) message = json.error.message;
      } catch {
        // Ignore JSON parse fallback errors
      }
      notifyUnauthorizedResponse(
        response.status,
        '/api/shop/document-settings/upi-qr/download',
        code
      );
      throw new ApiClientError(response.status, code, message);
    }

    const blob = await response.blob();
    const validation = validateDocumentResponse({
      contentType: response.headers.get('content-type'),
      contentLengthHeader: response.headers.get('content-length'),
      sizeBytes: blob.size,
      kind: 'png',
    });
    if (!validation.valid) {
      throw new ApiClientError(
        response.status,
        validation.reason ?? 'INVALID_UPI_QR_RESPONSE',
        validation.message ?? 'Server did not return a valid UPI QR PNG image.'
      );
    }

    const rawName = extractFilenameFromContentDisposition(
      response.headers.get('content-disposition')
    );
    const filename = sanitizeDocumentFilename(
      rawName,
      'DailyDoodh-Shop-UPI-QR.png',
      'png'
    );
    return { blob, filename };
  },

  async getSubscription() {
    const res = await apiRequest<{
      subscription: (ShopSubscriptionRecord & { planId: PlanRecord }) | null;
      subscriptionState: DerivedSubscriptionState;
      moduleEntitlements?: ResolvedShopModuleEntitlements;
      currentPricingBreakdown?: SubscriptionQuotation | null;
      usage: ShopUsageSummary;
      availablePlans: ShopPlanOption[];
      platformUpi: PlatformUpiDetails;
      paymentHistory: SaaSSubscriptionPaymentRecord[];
      subscriptionHistory: ShopSubscriptionHistoryRecord[];
      supportContact: { email: string; mobile: string };
    }>('/api/shop/subscription');
    return res.data;
  },

  async quoteSubscription(payload: {
    planId?: string;
    selectedModules?: PlatformModule[];
    billingMonths?: number;
  }): Promise<SubscriptionQuotation> {
    const res = await apiRequest<{ quote: SubscriptionQuotation }>(
      '/api/shop/subscription/quote',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data.quote;
  },

  async submitSubscriptionPayment(payload: {
    planId?: string;
    selectedModules?: PlatformModule[];
    billingMonths: number;
    utrReference: string;
    paidDate?: string;
    notes?: string;
    idempotencyKey?: string;
    quotationToken?: string;
    expectedPricingVersion?: number;
    expectedTotalPaise?: number;
  }) {
    const res = await apiRequest<{
      payment: SaaSSubscriptionPaymentRecord;
      idempotentReplay: boolean;
    }>('/api/shop/subscription/payments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async getOnboarding(): Promise<ShopOnboardingState> {
    const res = await apiRequest<{ onboarding: ShopOnboardingState }>(
      '/api/shop/onboarding'
    );
    return res.data.onboarding;
  },

  async updateOnboarding(payload: {
    currentStep?: number;
    confirmProfile?: boolean;
    markSubscriptionReviewed?: boolean;
    skipStep?: OnboardingStepKey;
    unskipStep?: OnboardingStepKey;
    dismissChecklist?: boolean;
    resumeChecklist?: boolean;
    completeOnboarding?: boolean;
  }): Promise<ShopOnboardingState> {
    const res = await apiRequest<{ onboarding: ShopOnboardingState }>(
      '/api/shop/onboarding',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data.onboarding;
  },
};
