import { v as apiRequest } from "./DailyDoodhLogo-YM8hB7KU.js";
// src/services/customerSubscriptionApi.ts
var customerSubscriptionApi = {
	async listOverview(filters = {}) {
		const qs = new URLSearchParams();
		if (filters.search) qs.set("search", filters.search);
		if (filters.customerId) qs.set("customerId", filters.customerId);
		if (filters.productId) qs.set("productId", filters.productId);
		if (filters.employeeId) qs.set("employeeId", filters.employeeId);
		if (filters.routeId) qs.set("routeId", filters.routeId);
		if (filters.shift && filters.shift !== "ALL") qs.set("shift", filters.shift);
		if (filters.frequency && filters.frequency !== "ALL") qs.set("frequency", filters.frequency);
		if (filters.status && filters.status !== "ALL") qs.set("status", filters.status);
		if (filters.page) qs.set("page", String(filters.page));
		if (filters.limit) qs.set("limit", String(filters.limit));
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/customer-subscriptions${query}`)).data;
	},
	async listForCustomer(customerId, month) {
		const qs = new URLSearchParams();
		if (month) qs.set("month", month);
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/customers/${customerId}/subscriptions${query}`)).data;
	},
	async createForCustomer(customerId, payload) {
		return (await apiRequest(`/api/shop/customers/${customerId}/subscriptions`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async getDetail(subscriptionId) {
		return (await apiRequest(`/api/shop/customer-subscriptions/${subscriptionId}`)).data;
	},
	async update(subscriptionId, payload) {
		return (await apiRequest(`/api/shop/customer-subscriptions/${subscriptionId}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data;
	},
	async updateStatus(subscriptionId, payload) {
		return (await apiRequest(`/api/shop/customer-subscriptions/${subscriptionId}/status`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data;
	},
	async getHistory(subscriptionId) {
		return (await apiRequest(`/api/shop/customer-subscriptions/${subscriptionId}/history`)).data;
	},
	async getMonthlyCalendar(customerId, params = {}) {
		const qs = new URLSearchParams();
		if (params.month) qs.set("month", params.month);
		if (params.productId) qs.set("productId", params.productId);
		if (params.shift && params.shift !== "ALL") qs.set("shift", params.shift);
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/customers/${customerId}/subscription-calendar${query}`)).data;
	},
	async getDailyRequirements(date) {
		const qs = new URLSearchParams();
		if (date) qs.set("date", date);
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/requirements/daily${query}`)).data;
	},
	async previewFulfilmentSchedule(customerId, payload) {
		return (await apiRequest(`/api/shop/customers/${customerId}/fulfilment-preview`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	}
};
export { customerSubscriptionApi as t };
