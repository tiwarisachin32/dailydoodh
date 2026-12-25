import { v as apiRequest } from "./DailyDoodhLogo-YM8hB7KU.js";
// src/services/deliveryApi.ts
function createOperationId() {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
	return `op-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
var deliveryApi = {
	async generateShopDeliveries(payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest("/api/shop/deliveries/generate", {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async reconcileShopDeliveries(payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest("/api/shop/deliveries/reconcile", {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async listShopDeliveries(params) {
		const qs = new URLSearchParams();
		if (params?.date) qs.set("date", params.date);
		if (params?.shift && params.shift !== "ALL") qs.set("shift", params.shift);
		if (params?.employeeId && params.employeeId !== "ALL") qs.set("employeeId", params.employeeId);
		if (params?.routeId && params.routeId !== "ALL") qs.set("routeId", params.routeId);
		if (params?.status && params.status !== "ALL") qs.set("status", params.status);
		if (params?.search) qs.set("search", params.search);
		if (params?.page) qs.set("page", String(params.page));
		if (params?.limit) qs.set("limit", String(params.limit));
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/deliveries${query}`)).data;
	},
	async getShopDeliverySummary(params) {
		const qs = new URLSearchParams();
		if (params?.date) qs.set("date", params.date);
		if (params?.shift && params.shift !== "ALL") qs.set("shift", params.shift);
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/deliveries/summary${query}`)).data;
	},
	async getShopStopHistory(stopId) {
		return (await apiRequest(`/api/shop/deliveries/${stopId}/history`)).data;
	},
	async completeShopStop(stopId, payload) {
		const opId = payload?.operationId ?? createOperationId();
		return (await apiRequest(`/api/shop/deliveries/${stopId}/complete`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async addShopExtraItem(stopId, payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest(`/api/shop/deliveries/${stopId}/items`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async reassignShopStop(stopId, payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest(`/api/shop/deliveries/${stopId}/reassign`, {
			method: "PATCH",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async bulkCompleteShopDeliveries(payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest("/api/shop/deliveries/bulk-complete", {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async completeShopItem(itemId, payload) {
		const opId = payload?.operationId ?? createOperationId();
		return (await apiRequest(`/api/shop/delivery-items/${itemId}/complete`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async notDeliveredShopItem(itemId, payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest(`/api/shop/delivery-items/${itemId}/not-delivered`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async cancelShopItem(itemId, payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest(`/api/shop/delivery-items/${itemId}/cancel`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async correctShopItem(itemId, payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest(`/api/shop/delivery-items/${itemId}/correct`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async getCustomerDeliveryHistory(customerId, params) {
		const qs = new URLSearchParams();
		if (params?.month) qs.set("month", params.month);
		if (params?.shift && params.shift !== "ALL") qs.set("shift", params.shift);
		if (params?.status && params.status !== "ALL") qs.set("status", params.status);
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/customers/${customerId}/deliveries${query}`)).data;
	},
	async prepareEmployeeTodayDeliveries(payload) {
		const opId = payload?.operationId ?? createOperationId();
		return (await apiRequest("/api/employee/deliveries/prepare-today", {
			method: "POST",
			body: JSON.stringify({
				shift: payload?.shift ?? "ALL",
				operationId: opId
			})
		})).data;
	},
	async listEmployeeDeliveries(params) {
		const qs = new URLSearchParams();
		if (params?.shift && params.shift !== "ALL") qs.set("shift", params.shift);
		if (params?.status && params.status !== "ALL") qs.set("status", params.status);
		if (params?.routeId && params.routeId !== "ALL") qs.set("routeId", params.routeId);
		if (params?.search) qs.set("search", params.search);
		if (params?.page) qs.set("page", String(params.page));
		if (params?.limit) qs.set("limit", String(params.limit));
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/employee/deliveries${query}`)).data;
	},
	async getEmployeeDeliverySummary(params) {
		const qs = new URLSearchParams();
		if (params?.shift && params.shift !== "ALL") qs.set("shift", params.shift);
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/employee/deliveries/summary${query}`)).data;
	},
	async completeEmployeeStop(stopId, payload) {
		const opId = payload?.operationId ?? createOperationId();
		return (await apiRequest(`/api/employee/deliveries/${stopId}/complete`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async addEmployeeExtraItem(stopId, payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest(`/api/employee/deliveries/${stopId}/items`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async completeEmployeeItem(itemId, payload) {
		const opId = payload?.operationId ?? createOperationId();
		return (await apiRequest(`/api/employee/delivery-items/${itemId}/complete`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async notDeliveredEmployeeItem(itemId, payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest(`/api/employee/delivery-items/${itemId}/not-delivered`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async cancelEmployeeItem(itemId, payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest(`/api/employee/delivery-items/${itemId}/cancel`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async undoEmployeeItem(itemId, payload) {
		const opId = payload?.operationId ?? createOperationId();
		return (await apiRequest(`/api/employee/delivery-items/${itemId}/undo`, {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	},
	async bulkCompleteEmployeeDeliveries(payload) {
		const opId = payload.operationId ?? createOperationId();
		return (await apiRequest("/api/employee/deliveries/bulk-complete", {
			method: "POST",
			body: JSON.stringify({
				...payload,
				operationId: opId
			})
		})).data;
	}
};
export { deliveryApi as t };
