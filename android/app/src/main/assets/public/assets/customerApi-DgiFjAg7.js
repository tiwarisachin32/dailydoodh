import { E as resolveApiUrl, S as getAuthFetchCredentials, _ as ApiClientError, v as apiRequest, x as applyAuthHeadersForFetch } from "./DailyDoodhLogo-YM8hB7KU.js";
import { a as validateDocumentResponse, n as sanitizeDocumentFilename, r as saveAuthenticatedDocument, t as extractFilenameFromContentDisposition } from "./index-DG8cb_cc.js";
// src/services/customerApi.ts
async function downloadAuthenticatedCsv(url, filename) {
	const headers = await applyAuthHeadersForFetch(new Headers({
		Accept: "text/csv, application/csv, text/plain",
		"X-Requested-With": "DailyDoodh"
	}), url);
	const response = await fetch(resolveApiUrl(url), {
		method: "GET",
		credentials: getAuthFetchCredentials(),
		headers
	});
	if (!response.ok) {
		let message = "Unable to export CSV file.";
		try {
			const json = await response.json();
			if (json?.error?.message) message = json.error.message;
		} catch {}
		throw new ApiClientError(response.status, "CSV_EXPORT_FAILED", message);
	}
	const blob = await response.blob();
	const validation = validateDocumentResponse({
		contentType: response.headers.get("content-type"),
		contentLengthHeader: response.headers.get("content-length"),
		sizeBytes: blob.size,
		kind: "csv"
	});
	if (!validation.valid) throw new ApiClientError(response.status, validation.reason ?? "INVALID_CSV_RESPONSE", validation.message ?? "Server did not return a valid CSV report.");
	const rawName = extractFilenameFromContentDisposition(response.headers.get("content-disposition"));
	const safeName = sanitizeDocumentFilename(rawName, filename, "csv");
	const saveRes = await saveAuthenticatedDocument({
		blob,
		filename: safeName,
		kind: "csv",
		title: safeName
	});
	if (saveRes.status === "failed" && saveRes.reason !== "CANCELLED") throw new ApiClientError(500, "CSV_SAVE_FAILED", saveRes.reason);
}
var customerApi = {
	async list(filters = {}, options = {}) {
		const qs = new URLSearchParams();
		if (filters.search) qs.set("search", filters.search);
		if (filters.status && filters.status !== "ALL") qs.set("status", filters.status);
		if (filters.assignedEmployeeId) qs.set("assignedEmployeeId", filters.assignedEmployeeId);
		if (filters.routeId) qs.set("routeId", filters.routeId);
		if (filters.locality) qs.set("locality", filters.locality);
		if (filters.unassignedOnly) qs.set("unassignedOnly", "true");
		if (filters.sortBy) qs.set("sortBy", filters.sortBy);
		if (filters.sortDir) qs.set("sortDir", filters.sortDir);
		if (filters.page) qs.set("page", String(filters.page));
		if (filters.limit) qs.set("limit", String(filters.limit));
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/customers${query}`, { signal: options.signal })).data;
	},
	async checkDuplicate(params) {
		const qs = new URLSearchParams();
		if (params.mobile) qs.set("mobile", params.mobile);
		if (params.whatsappNumber) qs.set("whatsappNumber", params.whatsappNumber);
		if (params.fullName) qs.set("fullName", params.fullName);
		if (params.addressLine1) qs.set("addressLine1", params.addressLine1);
		if (params.excludeCustomerId) qs.set("excludeCustomerId", params.excludeCustomerId);
		return (await apiRequest(`/api/shop/customers/check-duplicate?${qs.toString()}`)).data;
	},
	async create(payload) {
		return (await apiRequest("/api/shop/customers", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data.customer;
	},
	async onboard(payload) {
		return (await apiRequest("/api/shop/customers/onboard", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async getDetail(id) {
		return (await apiRequest(`/api/shop/customers/${id}`)).data;
	},
	async update(id, payload) {
		return (await apiRequest(`/api/shop/customers/${id}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.customer;
	},
	async updateStatus(id, payload) {
		return (await apiRequest(`/api/shop/customers/${id}/status`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.customer;
	},
	async assign(id, payload) {
		return (await apiRequest(`/api/shop/customers/${id}/assignment`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.customer;
	},
	async bulkAssign(payload) {
		return (await apiRequest("/api/shop/customers/bulk-assign", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async getStatusHistory(id) {
		return (await apiRequest(`/api/shop/customers/${id}/status-history`)).data.items;
	},
	async getAssignmentHistory(id) {
		return (await apiRequest(`/api/shop/customers/${id}/assignment-history`)).data.items;
	},
	async getOpeningBalanceHistory(id) {
		return (await apiRequest(`/api/shop/customers/${id}/opening-balance-history`)).data.items;
	},
	async previewCsvImport(csvContent) {
		return (await apiRequest("/api/shop/customers/import/preview", {
			method: "POST",
			body: JSON.stringify({ csvContent })
		})).data;
	},
	async commitCsvImport(payload) {
		return (await apiRequest("/api/shop/customers/import/commit", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async exportCsv(filters = {}) {
		const qs = new URLSearchParams();
		if (filters.search) qs.set("search", filters.search);
		if (filters.status && filters.status !== "ALL") qs.set("status", filters.status);
		if (filters.assignedEmployeeId) qs.set("assignedEmployeeId", filters.assignedEmployeeId);
		if (filters.routeId) qs.set("routeId", filters.routeId);
		if (filters.locality) qs.set("locality", filters.locality);
		if (filters.unassignedOnly) qs.set("unassignedOnly", "true");
		await downloadAuthenticatedCsv(`/api/shop/customers/export${qs.toString() ? `?${qs.toString()}` : ""}`, "dailydoodh-customers.csv");
	},
	async downloadTemplate() {
		await downloadAuthenticatedCsv("/api/shop/customers/import/template", "dailydoodh-customers-template.csv");
	}
};
export { downloadAuthenticatedCsv as n, customerApi as t };
