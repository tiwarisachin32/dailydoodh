import type {
  AuthUser,
  CustomerPaymentRecord,
  DailyRequirementsForecastResponse,
  DeliveryRouteSummary,
  DeliveryShift,
  EmployeeAssignedCustomer,
  EmployeeCustomerBalanceResponse,
  EmployeeDeliverySummaryResponse,
  EmployeeOwnLeaveItem,
  EmployeePickupCapabilitiesResponse,
  EmployeeProductOption,
  EmployeeProfileRecord,
  EmployeeResponsibilityMode,
  EmployeeSubscriptionSummary,
  EmployeeTemporaryAssignmentItem,
  PaymentMethod,
} from '../types/api';
import { apiRequest } from './apiClient';

export interface EmployeeShopInfo {
  _id: string;
  shopCode: string;
  shopName: string;
  city: string;
  state: string;
  timezone: string;
  status: string;
}

export interface EmployeeTodayPickupSummary {
  date: string;
  scheduledStopsCount: number;
  scheduledItemsCount: number;
  pendingCount: number;
  collectedCount: number;
  partiallyCollectedCount: number;
  notCollectedCount: number;
  cancelledCount: number;
  handledByEmployeeCount: number;
}

export const employeeApi = {
  async getDashboard() {
    const res = await apiRequest<{
      employee: AuthUser;
      employeeProfile: EmployeeProfileRecord | null;
      assignedRoutes: DeliveryRouteSummary[];
      assignedActiveCustomerCount: number;
      assignedPausedCustomerCount: number;
      todayDeliverySummary?: EmployeeDeliverySummaryResponse;
      todayPickupSummary?: EmployeeTodayPickupSummary | null;
      ownUpcomingLeaves?: EmployeeOwnLeaveItem[];
      temporaryAssignmentsTodayCount?: number;
      temporaryAssignmentsUpcoming?: EmployeeTemporaryAssignmentItem[];
      shop: EmployeeShopInfo;
      operationsAvailable: boolean;
      paymentCollectionAvailable?: boolean;
      operationalResponsibility?: EmployeeResponsibilityMode;
      deliveryAccessAvailable?: boolean;
      pickupAccessAvailable?: boolean;
      deliveryModuleStatus: string;
      pickupModuleStatus?: string;
    }>('/api/employee/dashboard');
    return res.data;
  },

  async getOwnLeaves() {
    const res = await apiRequest<{ items: EmployeeOwnLeaveItem[] }>(
      '/api/employee/leaves'
    );
    return res.data;
  },

  async getTemporaryAssignments() {
    const res = await apiRequest<{ items: EmployeeTemporaryAssignmentItem[] }>(
      '/api/employee/temporary-assignments'
    );
    return res.data;
  },

  async getProfile() {
    const res = await apiRequest<{
      employee: AuthUser;
      employeeProfile: EmployeeProfileRecord | null;
      operationalResponsibility?: EmployeeResponsibilityMode;
      assignedRoutes: DeliveryRouteSummary[];
      shop: EmployeeShopInfo;
    }>('/api/employee/profile');
    return res.data;
  },

  async listAssignedCustomers(params?: {
    search?: string;
    routeId?: string;
    shift?: 'ALL' | DeliveryShift;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.routeId) qs.set('routeId', params.routeId);
    if (params?.shift && params.shift !== 'ALL') qs.set('shift', params.shift);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{
      items: EmployeeAssignedCustomer[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/api/employee/customers${query}`);
    return res.data;
  },

  async getAssignedCustomerDetail(id: string) {
    const res = await apiRequest<{ customer: EmployeeAssignedCustomer }>(
      `/api/employee/customers/${id}`
    );
    return res.data.customer;
  },

  async getCustomerSubscriptions(customerId: string) {
    const res = await apiRequest<{
      customer: {
        _id: string;
        customerCode: string;
        fullName: string;
        status: string;
        preferredShift: string;
      };
      items: EmployeeSubscriptionSummary[];
    }>(`/api/employee/customers/${customerId}/subscriptions`);
    return res.data;
  },

  async getDailyRequirements(date?: string) {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<DailyRequirementsForecastResponse>(
      `/api/employee/requirements/daily${query}`
    );
    return res.data;
  },

  async getProductOptions() {
    const res = await apiRequest<{ items: EmployeeProductOption[] }>(
      '/api/employee/products'
    );
    return res.data.items;
  },

  async getCustomerBalance(customerId: string) {
    const res = await apiRequest<EmployeeCustomerBalanceResponse>(
      `/api/employee/customers/${customerId}/balance`
    );
    return res.data;
  },

  async collectPayment(payload: {
    customerId: string;
    amountPaise: number;
    paymentMethod: PaymentMethod;
    referenceNumber?: string | null;
    notes?: string | null;
    operationId: string;
  }) {
    const res = await apiRequest<{
      payment: CustomerPaymentRecord;
      allocatedAmountPaise?: number;
      unappliedAmountPaise?: number;
      customerNetBalancePaise?: number;
    }>('/api/employee/payments/collect', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async listCollectedPaymentsByMe() {
    const res = await apiRequest<{ items: CustomerPaymentRecord[] }>(
      '/api/employee/payments/collected-by-me'
    );
    return res.data.items;
  },

  async getPickupCapabilities() {
    const res = await apiRequest<EmployeePickupCapabilitiesResponse>(
      '/api/employee/pickups/capabilities'
    );
    return res.data;
  },
};

