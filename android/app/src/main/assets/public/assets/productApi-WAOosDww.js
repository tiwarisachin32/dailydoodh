import { v as apiRequest } from "./DailyDoodhLogo-YM8hB7KU.js";
// src/services/productApi.ts
var productApi = {
	async list(filters = {}) {
		const qs = new URLSearchParams();
		if (filters.search) qs.set("search", filters.search);
		if (filters.category && filters.category !== "ALL") qs.set("category", filters.category);
		if (filters.status && filters.status !== "ALL") qs.set("status", filters.status);
		if (filters.salesChannel && filters.salesChannel !== "ALL") qs.set("salesChannel", filters.salesChannel);
		if (filters.page) qs.set("page", String(filters.page));
		if (filters.limit) qs.set("limit", String(filters.limit));
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/products${query}`)).data;
	},
	async getDetail(id) {
		return (await apiRequest(`/api/shop/products/${id}`)).data;
	},
	async create(payload) {
		return (await apiRequest("/api/shop/products", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async update(id, payload) {
		return (await apiRequest(`/api/shop/products/${id}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.product;
	},
	async updateStatus(id, payload) {
		return (await apiRequest(`/api/shop/products/${id}/status`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data;
	},
	async listPrices(productId) {
		return (await apiRequest(`/api/shop/products/${productId}/prices`)).data;
	},
	async createPrice(productId, payload) {
		return (await apiRequest(`/api/shop/products/${productId}/prices`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async cancelFuturePrice(productId, priceId, reason) {
		return (await apiRequest(`/api/shop/products/${productId}/prices/${priceId}/cancel`, {
			method: "POST",
			body: JSON.stringify({ reason })
		})).data;
	}
};
export { productApi as t };
