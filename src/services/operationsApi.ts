import type {
  CustomerDeliveryExceptionPreview,
  CustomerDeliveryExceptionRecord,
  CustomerDeliveryExceptionType,
  CustomerVacationStatus,
  EmployeeLeavePreview,
  EmployeeLeaveRecord,
  EmployeeLeaveType,
  ExceptionApplicableShift,
  ExceptionScopeType,
  ExtraRecurrenceMode,
  FulfilmentMode,
  LeaveReplacementStrategy,
  OperationalExceptionEventRecord,
  OperationsCalendarEventType,
  OperationsCalendarResponse,
  OperationsDailySummaryResponse,
  ShopHolidayPreview,
  ShopHolidayRecord,
  TemporaryAssignmentScope,
  TemporaryDeliveryAssignmentRecord,
  WeekdayName,
} from '../types/api';
import { apiRequest } from './apiClient';

export function createOperationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `op-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const operationsApi = {
  // -------------------------------------------------------------------------
  // Customer Delivery Exceptions (Vacations, Skips, Quantity Overrides, Extras)
  // -------------------------------------------------------------------------
  async previewCustomerDeliveryException(payload: {
    customerId: string;
    exceptionType: CustomerDeliveryExceptionType;
    scopeType?: ExceptionScopeType;
    customerSubscriptionId?: string | null;
    productId?: string | null;
    startDate: string;
    endDateInclusive?: string;
    applicableShift?: ExceptionApplicableShift;
    overrideQuantityBase?: number | null;
    extraQuantityBase?: number | null;
    recurrenceMode?: ExtraRecurrenceMode | null;
    selectedWeekdays?: WeekdayName[];
    reason?: string;
    excludeExceptionId?: string;
  }) {
    const res = await apiRequest<CustomerDeliveryExceptionPreview>(
      '/api/shop/delivery-exceptions/preview',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async listCustomerExceptions(
    customerId: string,
    params?: {
      exceptionType?: 'ALL' | CustomerDeliveryExceptionType;
      status?: 'ALL' | 'SCHEDULED' | 'CANCELLED';
    }
  ) {
    const qs = new URLSearchParams();
    if (params?.exceptionType && params.exceptionType !== 'ALL') {
      qs.set('exceptionType', params.exceptionType);
    }
    if (params?.status && params.status !== 'ALL') {
      qs.set('status', params.status);
    }
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{
      customer: {
        _id: string;
        customerCode: string;
        fullName: string;
        status: string;
        preferredShift: string;
      };
      vacationStatus: CustomerVacationStatus;
      items: CustomerDeliveryExceptionRecord[];
    }>(`/api/shop/customers/${customerId}/delivery-exceptions${query}`);
    return res.data;
  },

  async listShopDeliveryExceptions(params?: {
    customerId?: string;
    exceptionType?: 'ALL' | CustomerDeliveryExceptionType;
    status?: 'ALL' | 'SCHEDULED' | 'CANCELLED';
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.customerId) qs.set('customerId', params.customerId);
    if (params?.exceptionType && params.exceptionType !== 'ALL') {
      qs.set('exceptionType', params.exceptionType);
    }
    if (params?.status && params.status !== 'ALL') {
      qs.set('status', params.status);
    }
    if (params?.fromDate) qs.set('fromDate', params.fromDate);
    if (params?.toDate) qs.set('toDate', params.toDate);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{
      items: CustomerDeliveryExceptionRecord[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/api/shop/delivery-exceptions${query}`);
    return res.data;
  },

  async getDeliveryExceptionDetail(exceptionId: string) {
    const res = await apiRequest<{
      exception: CustomerDeliveryExceptionRecord;
      events: OperationalExceptionEventRecord[];
    }>(`/api/shop/delivery-exceptions/${exceptionId}`);
    return res.data;
  },

  async createCustomerDeliveryException(
    customerId: string,
    payload: {
      exceptionType: CustomerDeliveryExceptionType;
      scopeType?: ExceptionScopeType;
      customerSubscriptionId?: string | null;
      productId?: string | null;
      startDate: string;
      endDateInclusive?: string;
      applicableShift?: ExceptionApplicableShift;
      overrideQuantityBase?: number | null;
      extraQuantityBase?: number | null;
      overrideFulfilmentMode?: FulfilmentMode | null;
      recurrenceMode?: ExtraRecurrenceMode | null;
      selectedWeekdays?: WeekdayName[];
      reason: string;
      notes?: string | null;
      autoReconcileToday?: boolean;
      operationId?: string;
      idempotencyKey?: string;
    }
  ) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest<{
      exception: CustomerDeliveryExceptionRecord;
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/customers/${customerId}/delivery-exceptions`, {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        operationId: opId,
        idempotencyKey: payload.idempotencyKey ?? opId,
      }),
    });
    return res.data;
  },

  async updateCustomerDeliveryException(
    exceptionId: string,
    payload: {
      startDate?: string;
      endDateInclusive?: string;
      applicableShift?: ExceptionApplicableShift;
      overrideQuantityBase?: number;
      extraQuantityBase?: number;
      reason?: string;
      notes?: string | null;
      expectedVersion?: number;
      autoReconcileToday?: boolean;
    }
  ) {
    const res = await apiRequest<{
      exception: CustomerDeliveryExceptionRecord;
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/delivery-exceptions/${exceptionId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async cancelCustomerDeliveryException(
    exceptionId: string,
    payload?: {
      reason?: string;
      expectedVersion?: number;
      restorePendingToday?: boolean;
    }
  ) {
    const res = await apiRequest<{
      exception: CustomerDeliveryExceptionRecord;
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/delivery-exceptions/${exceptionId}/cancel`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    });
    return res.data;
  },

  async endCustomerExceptionEarly(
    exceptionId: string,
    payload?: {
      endDateInclusive?: string;
      reason?: string;
      expectedVersion?: number;
    }
  ) {
    const res = await apiRequest<{
      exception: CustomerDeliveryExceptionRecord;
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/delivery-exceptions/${exceptionId}/end-early`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    });
    return res.data;
  },

  // -------------------------------------------------------------------------
  // Employee Leaves & Temporary Route Coverage
  // -------------------------------------------------------------------------
  async previewEmployeeLeave(payload: {
    employeeId: string;
    startDate: string;
    endDateInclusive: string;
    applicableShift?: ExceptionApplicableShift;
    excludeLeaveId?: string;
  }) {
    const res = await apiRequest<EmployeeLeavePreview>(
      '/api/shop/employee-leaves/preview',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async listEmployeeLeaves(
    employeeId: string,
    params?: { status?: 'ALL' | 'SCHEDULED' | 'CANCELLED' }
  ) {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') {
      qs.set('status', params.status);
    }
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{
      employee: {
        _id: string;
        employeeCode: string;
        fullName: string;
        status: string;
        preferredShift: string;
      };
      items: EmployeeLeaveRecord[];
    }>(`/api/shop/employees/${employeeId}/leaves${query}`);
    return res.data;
  },

  async listShopEmployeeLeaves(params?: {
    employeeId?: string;
    status?: 'ALL' | 'SCHEDULED' | 'CANCELLED';
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.employeeId) qs.set('employeeId', params.employeeId);
    if (params?.status && params.status !== 'ALL') {
      qs.set('status', params.status);
    }
    if (params?.fromDate) qs.set('fromDate', params.fromDate);
    if (params?.toDate) qs.set('toDate', params.toDate);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{
      items: EmployeeLeaveRecord[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`/api/shop/employee-leaves${query}`);
    return res.data;
  },

  async getEmployeeLeaveDetail(leaveId: string) {
    const res = await apiRequest<{
      leave: EmployeeLeaveRecord;
      assignments: TemporaryDeliveryAssignmentRecord[];
      affectedCustomers: Array<{
        _id: string;
        customerCode: string;
        fullName: string;
        locality?: string | null;
        routeId?: string | null;
        preferredShift: string;
        status: string;
      }>;
      events: OperationalExceptionEventRecord[];
    }>(`/api/shop/employee-leaves/${leaveId}`);
    return res.data;
  },

  async createEmployeeLeave(
    employeeId: string,
    payload: {
      startDate: string;
      endDateInclusive: string;
      applicableShift?: ExceptionApplicableShift;
      leaveType?: EmployeeLeaveType;
      reason: string;
      notes?: string | null;
      replacementStrategy?: LeaveReplacementStrategy;
      replacementEmployeeId?: string | null;
      customerAssignments?: Array<{
        customerId: string;
        replacementEmployeeId: string | null;
      }>;
      routeAssignments?: Array<{
        routeId: string;
        replacementEmployeeId: string | null;
      }>;
      splitAssignments?: Array<{
        assignmentScope: TemporaryAssignmentScope;
        customerId?: string | null;
        routeId?: string | null;
        replacementEmployeeId: string | null;
      }>;
      autoReconcileToday?: boolean;
      operationId?: string;
      idempotencyKey?: string;
    }
  ) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest<{
      leave: EmployeeLeaveRecord;
      assignments: TemporaryDeliveryAssignmentRecord[];
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/employees/${employeeId}/leaves`, {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        operationId: opId,
        idempotencyKey: payload.idempotencyKey ?? opId,
      }),
    });
    return res.data;
  },

  async updateEmployeeLeave(
    leaveId: string,
    payload: {
      startDate?: string;
      endDateInclusive?: string;
      applicableShift?: ExceptionApplicableShift;
      leaveType?: EmployeeLeaveType;
      reason?: string;
      notes?: string | null;
      expectedVersion?: number;
    }
  ) {
    const res = await apiRequest<{
      leave: EmployeeLeaveRecord;
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/employee-leaves/${leaveId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async cancelEmployeeLeave(
    leaveId: string,
    payload?: { reason?: string; expectedVersion?: number }
  ) {
    const res = await apiRequest<{
      leave: EmployeeLeaveRecord;
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/employee-leaves/${leaveId}/cancel`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    });
    return res.data;
  },

  async endEmployeeLeaveEarly(
    leaveId: string,
    payload?: {
      endDateInclusive?: string;
      reason?: string;
      expectedVersion?: number;
    }
  ) {
    const res = await apiRequest<{
      leave: EmployeeLeaveRecord;
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/employee-leaves/${leaveId}/end-early`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    });
    return res.data;
  },

  async assignLeaveCoverage(
    leaveId: string,
    payload: {
      replacementStrategy: LeaveReplacementStrategy;
      replacementEmployeeId?: string | null;
      customerAssignments?: Array<{
        customerId: string;
        replacementEmployeeId: string | null;
      }>;
      routeAssignments?: Array<{
        routeId: string;
        replacementEmployeeId: string | null;
      }>;
      splitAssignments?: Array<{
        assignmentScope: TemporaryAssignmentScope;
        customerId?: string | null;
        routeId?: string | null;
        replacementEmployeeId: string | null;
      }>;
      replaceExisting?: boolean;
    }
  ) {
    const res = await apiRequest<{
      assignments: TemporaryDeliveryAssignmentRecord[];
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/employee-leaves/${leaveId}/coverage`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async updateTemporaryAssignment(
    assignmentId: string,
    payload: {
      replacementEmployeeId: string | null;
      reason?: string;
      expectedVersion?: number;
    }
  ) {
    const res = await apiRequest<{
      assignment: TemporaryDeliveryAssignmentRecord;
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/temporary-assignments/${assignmentId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async cancelTemporaryAssignment(
    assignmentId: string,
    payload?: { reason?: string }
  ) {
    const res = await apiRequest<{
      assignment: TemporaryDeliveryAssignmentRecord;
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/temporary-assignments/${assignmentId}/cancel`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    });
    return res.data;
  },

  // -------------------------------------------------------------------------
  // Shop Holidays
  // -------------------------------------------------------------------------
  async previewShopHoliday(payload: {
    startDate: string;
    endDateInclusive: string;
    applicableShift?: ExceptionApplicableShift;
    excludeHolidayId?: string;
  }) {
    const res = await apiRequest<ShopHolidayPreview>(
      '/api/shop/holidays/preview',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  async listShopHolidays(params?: {
    status?: 'ALL' | 'SCHEDULED' | 'CANCELLED';
    fromDate?: string;
    toDate?: string;
  }) {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
    if (params?.fromDate) qs.set('fromDate', params.fromDate);
    if (params?.toDate) qs.set('toDate', params.toDate);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<{ items: ShopHolidayRecord[] }>(
      `/api/shop/holidays${query}`
    );
    return res.data;
  },

  async getShopHolidayDetail(holidayId: string) {
    const res = await apiRequest<{
      holiday: ShopHolidayRecord;
      events: OperationalExceptionEventRecord[];
    }>(`/api/shop/holidays/${holidayId}`);
    return res.data;
  },

  async createShopHoliday(payload: {
    holidayName: string;
    startDate: string;
    endDateInclusive: string;
    applicableShift?: ExceptionApplicableShift;
    reason?: string;
    notes?: string | null;
    autoReconcileToday?: boolean;
    operationId?: string;
    idempotencyKey?: string;
  }) {
    const opId = payload.operationId ?? createOperationId();
    const res = await apiRequest<{
      holiday: ShopHolidayRecord;
      reconciliation?: Record<string, unknown> | null;
    }>('/api/shop/holidays', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        operationId: opId,
        idempotencyKey: payload.idempotencyKey ?? opId,
      }),
    });
    return res.data;
  },

  async updateShopHoliday(
    holidayId: string,
    payload: {
      holidayName?: string;
      startDate?: string;
      endDateInclusive?: string;
      applicableShift?: ExceptionApplicableShift;
      reason?: string;
      notes?: string | null;
      expectedVersion?: number;
    }
  ) {
    const res = await apiRequest<{
      holiday: ShopHolidayRecord;
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/holidays/${holidayId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async cancelShopHoliday(
    holidayId: string,
    payload?: { reason?: string; expectedVersion?: number }
  ) {
    const res = await apiRequest<{
      holiday: ShopHolidayRecord;
      reconciliation?: Record<string, unknown> | null;
    }>(`/api/shop/holidays/${holidayId}/cancel`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    });
    return res.data;
  },

  // -------------------------------------------------------------------------
  // Unified Operations Calendar & Daily Summary
  // -------------------------------------------------------------------------
  async getOperationsCalendar(params?: {
    month?: string;
    startDate?: string;
    endDate?: string;
    customerId?: string;
    employeeId?: string;
    routeId?: string;
    eventType?: 'ALL' | OperationsCalendarEventType;
  }) {
    const qs = new URLSearchParams();
    if (params?.month) qs.set('month', params.month);
    if (params?.startDate) qs.set('startDate', params.startDate);
    if (params?.endDate) qs.set('endDate', params.endDate);
    if (params?.customerId) qs.set('customerId', params.customerId);
    if (params?.employeeId) qs.set('employeeId', params.employeeId);
    if (params?.routeId) qs.set('routeId', params.routeId);
    if (params?.eventType && params.eventType !== 'ALL') {
      qs.set('eventType', params.eventType);
    }
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<OperationsCalendarResponse>(
      `/api/shop/operations/calendar${query}`
    );
    return res.data;
  },

  async getOperationsDailySummary(date?: string) {
    const qs = new URLSearchParams();
    if (date) qs.set('date', date);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await apiRequest<OperationsDailySummaryResponse>(
      `/api/shop/operations/summary${query}`
    );
    return res.data;
  },
};
