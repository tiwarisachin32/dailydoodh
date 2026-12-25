import { v as apiRequest } from "./DailyDoodhLogo-YM8hB7KU.js";
// src/services/employeeApi.ts
var employeeApi = {
	async getDashboard() {
		return (await apiRequest("/api/employee/dashboard")).data;
	},
	async getOwnLeaves() {
		return (await apiRequest("/api/employee/leaves")).data;
	},
	async getTemporaryAssignments() {
		return (await apiRequest("/api/employee/temporary-assignments")).data;
	},
	async getProfile() {
		return (await apiRequest("/api/employee/profile")).data;
	},
	async listAssignedCustomers(params) {
		const qs = new URLSearchParams();
		if (params?.search) qs.set("search", params.search);
		if (params?.routeId) qs.set("routeId", params.routeId);
		if (params?.shift && params.shift !== "ALL") qs.set("shift", params.shift);
		if (params?.page) qs.set("page", String(params.page));
		if (params?.limit) qs.set("limit", String(params.limit));
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/employee/customers${query}`)).data;
	},
	async getAssignedCustomerDetail(id) {
		return (await apiRequest(`/api/employee/customers/${id}`)).data.customer;
	},
	async getCustomerSubscriptions(customerId) {
		return (await apiRequest(`/api/employee/customers/${customerId}/subscriptions`)).data;
	},
	async getDailyRequirements(date) {
		const qs = new URLSearchParams();
		if (date) qs.set("date", date);
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/employee/requirements/daily${query}`)).data;
	},
	async getProductOptions() {
		return (await apiRequest("/api/employee/products")).data.items;
	},
	async getCustomerBalance(customerId) {
		return (await apiRequest(`/api/employee/customers/${customerId}/balance`)).data;
	},
	async collectPayment(payload) {
		return (await apiRequest("/api/employee/payments/collect", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async listCollectedPaymentsByMe() {
		return (await apiRequest("/api/employee/payments/collected-by-me")).data.items;
	},
	async getPickupCapabilities() {
		return (await apiRequest("/api/employee/pickups/capabilities")).data;
	},
	async getPosFoundation() {
		return (await apiRequest("/api/employee/pos/foundation")).data;
	},
	async getPosCatalog(params) {
		const qs = new URLSearchParams();
		if (params?.search) qs.set("search", params.search);
		if (params?.category && params.category !== "ALL") qs.set("category", params.category);
		if (params?.selectableOnly) qs.set("selectableOnly", "true");
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/employee/pos/catalog${query}`)).data;
	},
	async searchPosCustomers(params) {
		const qs = new URLSearchParams();
		if (params?.search) qs.set("search", params.search);
		if (params?.limit) qs.set("limit", String(params.limit));
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/employee/pos/customers${query}`)).data;
	},
	async previewPosBilling(payload) {
		return (await apiRequest("/api/employee/pos/preview", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	}
};
export { employeeApi as t };
