import { v as apiRequest } from "./DailyDoodhLogo-YM8hB7KU.js";
// src/services/adminApi.ts
var adminApi = {
	async getDashboard() {
		return (await apiRequest("/api/admin/dashboard")).data;
	},
	async getAnalytics(params) {
		const qs = new URLSearchParams();
		if (params?.period) qs.set("period", params.period);
		if (params?.month) qs.set("month", params.month);
		if (params?.quarter) qs.set("quarter", String(params.quarter));
		if (params?.year) qs.set("year", String(params.year));
		if (params?.refresh) qs.set("refresh", "true");
		if (params?.storageRefresh) qs.set("storageRefresh", "true");
		const queryString = qs.toString();
		return (await apiRequest(`/api/admin/analytics${queryString ? `?${queryString}` : ""}`)).data;
	},
	async getStorageStats(forceRefresh = false) {
		return (await apiRequest(`/api/admin/analytics/storage${forceRefresh ? "?refresh=true" : ""}`)).data.storage;
	},
	async getHealthMonitoring() {
		return (await apiRequest("/api/admin/analytics/health")).data.health;
	},
	async listShops(params) {
		const qs = new URLSearchParams();
		if (params.search) qs.set("search", params.search);
		if (params.status) qs.set("status", params.status);
		if (params.page) qs.set("page", String(params.page));
		if (params.limit) qs.set("limit", String(params.limit));
		const res = await apiRequest(`/api/admin/shops?${qs.toString()}`);
		return {
			shops: res.data.shops,
			meta: res.meta
		};
	},
	async createShop(payload) {
		return (await apiRequest("/api/admin/shops", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async getShopDetail(id) {
		return (await apiRequest(`/api/admin/shops/${id}`)).data;
	},
	async checkShopModuleObligations(id, payload) {
		return (await apiRequest(`/api/admin/shops/${id}/modules/check-obligations`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async updateShopModuleEntitlements(id, payload) {
		return (await apiRequest(`/api/admin/shops/${id}/modules`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data;
	},
	async updateShop(id, payload) {
		return (await apiRequest(`/api/admin/shops/${id}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.shop;
	},
	async updateShopStatus(id, status, reason) {
		return (await apiRequest(`/api/admin/shops/${id}/status`, {
			method: "PATCH",
			body: JSON.stringify({
				status,
				reason
			})
		})).data.shop;
	},
	async resetOwnerAccess(id, temporaryPassword) {
		return (await apiRequest(`/api/admin/shops/${id}/reset-owner-access`, {
			method: "POST",
			body: JSON.stringify({ temporaryPassword })
		})).data;
	},
	async listPlans() {
		return (await apiRequest("/api/admin/plans")).data.plans;
	},
	async createPlan(payload) {
		return (await apiRequest("/api/admin/plans", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data.plan;
	},
	async updatePlan(id, payload) {
		return (await apiRequest(`/api/admin/plans/${id}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.plan;
	},
	async quoteSubscription(payload) {
		return (await apiRequest("/api/admin/subscriptions/quote", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data.quote;
	},
	async listSubscriptions() {
		return (await apiRequest("/api/admin/subscriptions")).data;
	},
	async updateShopSubscription(shopId, payload) {
		return (await apiRequest(`/api/admin/subscriptions/${shopId}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data;
	},
	async listSubscriptionPayments(params) {
		const qs = new URLSearchParams();
		if (params?.status) qs.set("status", params.status);
		if (params?.shopId) qs.set("shopId", params.shopId);
		if (params?.limit) qs.set("limit", String(params.limit));
		const queryString = qs.toString();
		return (await apiRequest(`/api/admin/subscription-payments${queryString ? `?${queryString}` : ""}`)).data;
	},
	async verifySubscriptionPayment(id, payload) {
		return (await apiRequest(`/api/admin/subscription-payments/${id}/verify`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async getSettings() {
		return (await apiRequest("/api/admin/settings")).data.settings;
	},
	async updateSettings(payload) {
		return (await apiRequest("/api/admin/settings", {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.settings;
	}
};
export { adminApi as t };
