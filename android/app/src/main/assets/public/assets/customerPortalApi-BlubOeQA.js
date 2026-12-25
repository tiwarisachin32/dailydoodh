import { E as resolveApiUrl, S as getAuthFetchCredentials, _ as ApiClientError, v as apiRequest, x as applyAuthHeadersForFetch, y as notifyUnauthorizedResponse } from "./DailyDoodhLogo-YM8hB7KU.js";
import { a as validateDocumentResponse, n as sanitizeDocumentFilename, r as saveAuthenticatedDocument, t as extractFilenameFromContentDisposition } from "./index-DG8cb_cc.js";
// src/services/customerPortalApi.ts
async function fetchCustomerPdfDocument(params) {
	const headers = await applyAuthHeadersForFetch(new Headers({
		Accept: "application/pdf",
		"X-Requested-With": "DailyDoodh"
	}), params.path);
	const response = await fetch(resolveApiUrl(params.path), {
		method: "GET",
		credentials: getAuthFetchCredentials(),
		headers
	});
	if (!response.ok) {
		let message = params.fallbackError;
		let code = "PDF_GENERATION_FAILED";
		try {
			const json = await response.json();
			if (json?.error?.message) message = json.error.message;
			if (json?.error?.code) code = json.error.code;
		} catch {}
		notifyUnauthorizedResponse(response.status, params.path, code);
		throw new ApiClientError(response.status, code, message);
	}
	const blob = await response.blob();
	const validation = validateDocumentResponse({
		contentType: response.headers.get("content-type"),
		contentLengthHeader: response.headers.get("content-length"),
		sizeBytes: blob.size,
		kind: "pdf"
	});
	if (!validation.valid) throw new ApiClientError(response.status, validation.reason ?? "INVALID_PDF_RESPONSE", validation.message ?? "Server did not return a valid PDF document.");
	const rawName = extractFilenameFromContentDisposition(response.headers.get("content-disposition"));
	return {
		blob,
		filename: sanitizeDocumentFilename(rawName, params.fallbackFilename, "pdf")
	};
}
function triggerCustomerPdfDownload(blob, filename) {
	saveAuthenticatedDocument({
		blob,
		filename,
		kind: "pdf",
		title: filename
	});
}
var customerPortalApi = {
	async getAccess(customerId) {
		return (await apiRequest(`/api/shop/customers/${customerId}/portal-access`)).data.access;
	},
	async enableAccess(customerId) {
		return (await apiRequest(`/api/shop/customers/${customerId}/portal-access/enable`, { method: "POST" })).data;
	},
	async resetPassword(customerId) {
		return (await apiRequest(`/api/shop/customers/${customerId}/portal-access/reset-password`, { method: "POST" })).data;
	},
	async suspendAccess(customerId, reason) {
		return (await apiRequest(`/api/shop/customers/${customerId}/portal-access/suspend`, {
			method: "POST",
			body: JSON.stringify({ reason: reason?.trim() || null })
		})).data.access;
	},
	async reactivateAccess(customerId) {
		return (await apiRequest(`/api/shop/customers/${customerId}/portal-access/reactivate`, { method: "POST" })).data.access;
	},
	async listShopRequests(params) {
		const qs = new URLSearchParams();
		if (params?.status) qs.set("status", params.status);
		if (params?.requestType) qs.set("requestType", params.requestType);
		if (params?.shift) qs.set("shift", params.shift);
		if (params?.customerId) qs.set("customerId", params.customerId);
		if (params?.page) qs.set("page", String(params.page));
		if (params?.limit) qs.set("limit", String(params.limit));
		const query = qs.toString();
		return (await apiRequest(`/api/shop/customer-requests${query ? `?${query}` : ""}`)).data;
	},
	async getShopRequestPolicy() {
		return (await apiRequest("/api/shop/customer-requests/policy")).data;
	},
	async updateShopRequestPolicy(payload) {
		return (await apiRequest("/api/shop/customer-requests/policy", {
			method: "PUT",
			body: JSON.stringify(payload)
		})).data;
	},
	async approveShopRequest(requestId, note) {
		return (await apiRequest(`/api/shop/customer-requests/${encodeURIComponent(requestId)}/approve`, {
			method: "POST",
			body: JSON.stringify(note?.trim() ? { note: note.trim() } : {})
		})).data;
	},
	async rejectShopRequest(requestId, rejectionReason) {
		return (await apiRequest(`/api/shop/customer-requests/${encodeURIComponent(requestId)}/reject`, {
			method: "POST",
			body: JSON.stringify({ rejectionReason: rejectionReason.trim() })
		})).data;
	},
	async getProfile() {
		return (await apiRequest("/api/customer/profile")).data;
	},
	async getDashboard() {
		return (await apiRequest("/api/customer/dashboard")).data;
	},
	async getSubscriptions() {
		return (await apiRequest("/api/customer/subscriptions")).data;
	},
	async getCalendar(month) {
		const qs = month ? `?month=${encodeURIComponent(month)}` : "";
		return (await apiRequest(`/api/customer/calendar${qs}`)).data;
	},
	async getRequestOptions() {
		return (await apiRequest("/api/customer/requests/options")).data;
	},
	async listRequests(status, limit = 50) {
		const params = new URLSearchParams();
		if (status) params.set("status", status);
		params.set("limit", String(limit));
		return (await apiRequest(`/api/customer/requests?${params.toString()}`)).data;
	},
	async previewRequest(payload) {
		return (await apiRequest("/api/customer/requests/preview", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async submitRequest(payload) {
		return (await apiRequest("/api/customer/requests", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async cancelRequest(requestId) {
		return (await apiRequest(`/api/customer/requests/${encodeURIComponent(requestId)}/cancel`, { method: "POST" })).data;
	},
	async getBillsSummary() {
		return (await apiRequest("/api/customer/bills/summary")).data;
	},
	async listBillsInvoices(page = 1, limit = 15) {
		const qs = new URLSearchParams({
			page: String(page),
			limit: String(limit)
		});
		return (await apiRequest(`/api/customer/bills/invoices?${qs.toString()}`)).data;
	},
	async getBillsInvoiceDetail(invoiceId) {
		return (await apiRequest(`/api/customer/bills/invoices/${encodeURIComponent(invoiceId)}`)).data;
	},
	async fetchInvoicePdf(invoiceId, download = false) {
		return fetchCustomerPdfDocument({
			path: `/api/customer/bills/invoices/${encodeURIComponent(invoiceId)}/pdf${download ? "?download=1" : ""}`,
			fallbackFilename: `invoice-${invoiceId.slice(-6)}.pdf`,
			fallbackError: "Unable to load invoice PDF."
		});
	},
	async listBillsPayments(page = 1, limit = 15) {
		const qs = new URLSearchParams({
			page: String(page),
			limit: String(limit)
		});
		return (await apiRequest(`/api/customer/bills/payments?${qs.toString()}`)).data;
	},
	async fetchPaymentReceiptPdf(paymentId, download = false) {
		return fetchCustomerPdfDocument({
			path: `/api/customer/bills/payments/${encodeURIComponent(paymentId)}/pdf${download ? "?download=1" : ""}`,
			fallbackFilename: `payment-receipt-${paymentId.slice(-6)}.pdf`,
			fallbackError: "Unable to load payment receipt PDF."
		});
	},
	async listBillsRefunds(page = 1, limit = 15) {
		const qs = new URLSearchParams({
			page: String(page),
			limit: String(limit)
		});
		return (await apiRequest(`/api/customer/bills/refunds?${qs.toString()}`)).data;
	},
	async fetchRefundReceiptPdf(refundId, download = false) {
		return fetchCustomerPdfDocument({
			path: `/api/customer/bills/refunds/${encodeURIComponent(refundId)}/pdf${download ? "?download=1" : ""}`,
			fallbackFilename: `refund-receipt-${refundId.slice(-6)}.pdf`,
			fallbackError: "Unable to load refund receipt PDF."
		});
	},
	async getBillsStatement(params) {
		const qs = new URLSearchParams();
		if (params?.fromDate) qs.set("fromDate", params.fromDate);
		if (params?.toDate) qs.set("toDate", params.toDate);
		const query = qs.toString();
		return (await apiRequest(`/api/customer/bills/statement${query ? `?${query}` : ""}`)).data;
	},
	async fetchStatementPdf(params) {
		const qs = new URLSearchParams();
		if (params?.fromDate) qs.set("fromDate", params.fromDate);
		if (params?.toDate) qs.set("toDate", params.toDate);
		if (params?.download) qs.set("download", "1");
		const query = qs.toString();
		return fetchCustomerPdfDocument({
			path: `/api/customer/bills/statement/pdf${query ? `?${query}` : ""}`,
			fallbackFilename: "account-statement.pdf",
			fallbackError: "Unable to load account statement PDF."
		});
	}
};
export { triggerCustomerPdfDownload as n, customerPortalApi as t };
