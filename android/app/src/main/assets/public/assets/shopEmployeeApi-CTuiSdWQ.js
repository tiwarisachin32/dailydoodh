import { v as apiRequest } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as downloadAuthenticatedCsv } from "./customerApi-DgiFjAg7.js";
// src/services/routeApi.ts
var routeApi = {
	async list(status) {
		const qs = status && status !== "ALL" ? `?status=${status}` : "";
		return (await apiRequest(`/api/shop/routes${qs}`)).data.items;
	},
	async create(payload) {
		return (await apiRequest("/api/shop/routes", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data.route;
	},
	async getDetail(id) {
		return (await apiRequest(`/api/shop/routes/${id}`)).data;
	},
	async update(id, payload) {
		return (await apiRequest(`/api/shop/routes/${id}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.route;
	},
	async updateStatus(id, payload) {
		return (await apiRequest(`/api/shop/routes/${id}/status`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.route;
	},
	async getCustomers(id) {
		return (await apiRequest(`/api/shop/routes/${id}/customers`)).data;
	},
	async reorderCustomers(id, orderedCustomerIds) {
		return (await apiRequest(`/api/shop/routes/${id}/reorder-customers`, {
			method: "POST",
			body: JSON.stringify({ orderedCustomerIds })
		})).data;
	}
};
// src/services/shopEmployeeApi.ts
var shopEmployeeApi = {
	async list(params) {
		const qs = new URLSearchParams();
		if (params?.search) qs.set("search", params.search);
		if (params?.status && params.status !== "ALL") qs.set("status", params.status);
		if (params?.shift && params.shift !== "ALL") qs.set("shift", params.shift);
		if (params?.responsibility && params.responsibility !== "ALL") qs.set("responsibility", params.responsibility);
		if (params?.page) qs.set("page", String(params.page));
		if (params?.limit) qs.set("limit", String(params.limit));
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/employees${query}`)).data;
	},
	async create(payload) {
		return (await apiRequest("/api/shop/employees", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async getDetail(id) {
		return (await apiRequest(`/api/shop/employees/${id}`)).data;
	},
	async update(id, payload) {
		return (await apiRequest(`/api/shop/employees/${id}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.employee;
	},
	async updateStatus(id, payload) {
		return (await apiRequest(`/api/shop/employees/${id}/status`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data;
	},
	async updatePermissions(id, permissions) {
		return (await apiRequest(`/api/shop/employees/${id}/permissions`, {
			method: "PATCH",
			body: JSON.stringify(permissions)
		})).data.employee;
	},
	async resetPassword(id, payload) {
		return (await apiRequest(`/api/shop/employees/${id}/reset-password`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async getCustomers(id) {
		return (await apiRequest(`/api/shop/employees/${id}/customers`)).data;
	},
	async getHistory(id) {
		return (await apiRequest(`/api/shop/employees/${id}/history`)).data;
	},
	async exportCsv() {
		await downloadAuthenticatedCsv("/api/shop/employees/export", "dailydoodh-employees.csv");
	}
};
export { routeApi as n, shopEmployeeApi as t };
