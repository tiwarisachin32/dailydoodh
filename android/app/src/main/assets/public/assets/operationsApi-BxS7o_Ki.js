import { v as apiRequest } from "./DailyDoodhLogo-YM8hB7KU.js";
// src/services/operationsApi.ts
function createOperationId() {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
	return `op-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
var operationsApi = {
	async previewCustomerDeliveryException(payload) {
		return (await apiRequest("/api/shop/delivery-exceptions/preview", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async listCustomerExceptions(customerId, params) {
		const qs = new URLSearchParams();
		if (params?.exceptionType && params.exceptionType !== "ALL") qs.set("exceptionType", params.exceptionType);
		if (params?.status && params.status !== "ALL") qs.set("status", params.status);
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/customers/${customerId}/delivery-exceptions${query}`)).data;
	},
	async listShopDeliveryExceptions(params) {
		const qs = new URLSearchParams();
		if (params?.customerId) qs.set("customerId", params.customerId);
		if (params?.exceptionType && params.exceptionType !== "ALL") qs.set("exceptionType", params.exceptionType);
		if (params?.status && params.status !== "ALL") qs.set("status", params.status);
		if (params?.fromDate) qs.set("fromDate", params.fromDate);
		if (params?.toDate) qs.set("toDate", params.toDate);
		if (params?.page) qs.set("page", String(params.page));
		if (params?.limit) qs.set("limit", String(params.limit));
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/delivery-exceptions${query}`)).data;
	},
	async getDeliveryExceptionDetail(exceptionId) {
		return (await apiRequest(`/api/shop/delivery-exceptions/${exceptionId}`)).data;
	},
	async createCustomerDeliveryException(customerId, payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest(`/api/shop/customers/${customerId}/delivery-exceptions`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId,
				idempotencyKey: payload.idempotencyKey ?? opId
			})
		})).data;
	},
	async updateCustomerDeliveryException(exceptionId, payload) {
		return (await apiRequest(`/api/shop/delivery-exceptions/${exceptionId}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data;
	},
	async cancelCustomerDeliveryException(exceptionId, payload) {
		return (await apiRequest(`/api/shop/delivery-exceptions/${exceptionId}/cancel`, {
			method: "POST",
			body: JSON.stringify(payload ?? {})
		})).data;
	},
	async endCustomerExceptionEarly(exceptionId, payload) {
		return (await apiRequest(`/api/shop/delivery-exceptions/${exceptionId}/end-early`, {
			method: "POST",
			body: JSON.stringify(payload ?? {})
		})).data;
	},
	async previewEmployeeLeave(payload) {
		return (await apiRequest("/api/shop/employee-leaves/preview", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async listEmployeeLeaves(employeeId, params) {
		const qs = new URLSearchParams();
		if (params?.status && params.status !== "ALL") qs.set("status", params.status);
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/employees/${employeeId}/leaves${query}`)).data;
	},
	async listShopEmployeeLeaves(params) {
		const qs = new URLSearchParams();
		if (params?.employeeId) qs.set("employeeId", params.employeeId);
		if (params?.status && params.status !== "ALL") qs.set("status", params.status);
		if (params?.fromDate) qs.set("fromDate", params.fromDate);
		if (params?.toDate) qs.set("toDate", params.toDate);
		if (params?.page) qs.set("page", String(params.page));
		if (params?.limit) qs.set("limit", String(params.limit));
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/employee-leaves${query}`)).data;
	},
	async getEmployeeLeaveDetail(leaveId) {
		return (await apiRequest(`/api/shop/employee-leaves/${leaveId}`)).data;
	},
	async createEmployeeLeave(employeeId, payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest(`/api/shop/employees/${employeeId}/leaves`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId,
				idempotencyKey: payload.idempotencyKey ?? opId
			})
		})).data;
	},
	async updateEmployeeLeave(leaveId, payload) {
		return (await apiRequest(`/api/shop/employee-leaves/${leaveId}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data;
	},
	async cancelEmployeeLeave(leaveId, payload) {
		return (await apiRequest(`/api/shop/employee-leaves/${leaveId}/cancel`, {
			method: "POST",
			body: JSON.stringify(payload ?? {})
		})).data;
	},
	async endEmployeeLeaveEarly(leaveId, payload) {
		return (await apiRequest(`/api/shop/employee-leaves/${leaveId}/end-early`, {
			method: "POST",
			body: JSON.stringify(payload ?? {})
		})).data;
	},
	async assignLeaveCoverage(leaveId, payload) {
		return (await apiRequest(`/api/shop/employee-leaves/${leaveId}/coverage`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async updateTemporaryAssignment(assignmentId, payload) {
		return (await apiRequest(`/api/shop/temporary-assignments/${assignmentId}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data;
	},
	async cancelTemporaryAssignment(assignmentId, payload) {
		return (await apiRequest(`/api/shop/temporary-assignments/${assignmentId}/cancel`, {
			method: "POST",
			body: JSON.stringify(payload ?? {})
		})).data;
	},
	async previewShopHoliday(payload) {
		return (await apiRequest("/api/shop/holidays/preview", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async listShopHolidays(params) {
		const qs = new URLSearchParams();
		if (params?.status && params.status !== "ALL") qs.set("status", params.status);
		if (params?.fromDate) qs.set("fromDate", params.fromDate);
		if (params?.toDate) qs.set("toDate", params.toDate);
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/holidays${query}`)).data;
	},
	async getShopHolidayDetail(holidayId) {
		return (await apiRequest(`/api/shop/holidays/${holidayId}`)).data;
	},
	async createShopHoliday(payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest("/api/shop/holidays", {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId,
				idempotencyKey: payload.idempotencyKey ?? opId
			})
		})).data;
	},
	async updateShopHoliday(holidayId, payload) {
		return (await apiRequest(`/api/shop/holidays/${holidayId}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data;
	},
	async cancelShopHoliday(holidayId, payload) {
		return (await apiRequest(`/api/shop/holidays/${holidayId}/cancel`, {
			method: "POST",
			body: JSON.stringify(payload ?? {})
		})).data;
	},
	async getOperationsCalendar(params) {
		const qs = new URLSearchParams();
		if (params?.month) qs.set("month", params.month);
		if (params?.startDate) qs.set("startDate", params.startDate);
		if (params?.endDate) qs.set("endDate", params.endDate);
		if (params?.customerId) qs.set("customerId", params.customerId);
		if (params?.employeeId) qs.set("employeeId", params.employeeId);
		if (params?.routeId) qs.set("routeId", params.routeId);
		if (params?.eventType && params.eventType !== "ALL") qs.set("eventType", params.eventType);
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/operations/calendar${query}`)).data;
	},
	async getOperationsDailySummary(date) {
		const qs = new URLSearchParams();
		if (date) qs.set("date", date);
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/operations/summary${query}`)).data;
	}
};
export { operationsApi as n, createOperationId as t };
