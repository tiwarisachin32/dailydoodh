import { E as resolveApiUrl, S as getAuthFetchCredentials, _ as ApiClientError, v as apiRequest, x as applyAuthHeadersForFetch, y as notifyUnauthorizedResponse } from "./DailyDoodhLogo-YM8hB7KU.js";
import { a as validateDocumentResponse, n as sanitizeDocumentFilename, t as extractFilenameFromContentDisposition } from "./index-DG8cb_cc.js";
// src/services/shopApi.ts
var shopApi = {
	async getDashboard() {
		return (await apiRequest("/api/shop/dashboard")).data;
	},
	async getPosFoundation() {
		return (await apiRequest("/api/shop/pos/foundation")).data;
	},
	async getPosCatalog(params) {
		const qs = new URLSearchParams();
		if (params?.search) qs.set("search", params.search);
		if (params?.category && params.category !== "ALL") qs.set("category", params.category);
		if (params?.selectableOnly) qs.set("selectableOnly", "true");
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/pos/catalog${query}`)).data;
	},
	async searchPosCustomers(params) {
		const qs = new URLSearchParams();
		if (params?.search) qs.set("search", params.search);
		if (params?.limit) qs.set("limit", String(params.limit));
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`/api/shop/pos/customers${query}`)).data;
	},
	async previewPosBilling(payload) {
		return (await apiRequest("/api/shop/pos/preview", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async getProfile() {
		return (await apiRequest("/api/shop/profile")).data;
	},
	async updateProfile(payload) {
		return (await apiRequest("/api/shop/profile", {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.shop;
	},
	async getDocumentSettings() {
		return (await apiRequest("/api/shop/document-settings")).data.documentSettings;
	},
	async updateDocumentSettings(payload) {
		return (await apiRequest("/api/shop/document-settings", {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.documentSettings;
	},
	async uploadDocumentLogo(file) {
		const formData = new FormData();
		formData.append("logo", file);
		const logoPath = "/api/shop/document-settings/logo";
		const headers = await applyAuthHeadersForFetch(new Headers({
			Accept: "application/json",
			"X-Requested-With": "DailyDoodh"
		}), logoPath);
		const response = await fetch(resolveApiUrl(logoPath), {
			method: "POST",
			headers,
			body: formData,
			credentials: getAuthFetchCredentials()
		});
		if (!(response.headers.get("content-type") ?? "").includes("application/json")) throw new ApiClientError(response.status, "INVALID_RESPONSE", "Received an unexpected response while uploading logo.");
		const payload = await response.json();
		if (!response.ok || !payload.success || !payload.data) {
			const code = payload.error?.code ?? "LOGO_UPLOAD_FAILED";
			notifyUnauthorizedResponse(response.status, "/api/shop/document-settings/logo", code);
			throw new ApiClientError(response.status, code, payload.error?.message ?? "Unable to upload shop logo.", payload.error?.details);
		}
		return payload.data.documentSettings;
	},
	async removeDocumentLogo() {
		return (await apiRequest("/api/shop/document-settings/logo", { method: "DELETE" })).data.documentSettings;
	},
	async downloadUpiQrPng() {
		const qrPath = "/api/shop/document-settings/upi-qr/download";
		const headers = await applyAuthHeadersForFetch(new Headers({ "X-Requested-With": "DailyDoodh" }), qrPath);
		const response = await fetch(resolveApiUrl(qrPath), {
			method: "GET",
			headers,
			credentials: getAuthFetchCredentials()
		});
		if (!response.ok) {
			let code = "UPI_QR_DOWNLOAD_FAILED";
			let message = "Unable to download UPI QR PNG.";
			try {
				const json = await response.json();
				if (json.error?.code) code = json.error.code;
				if (json.error?.message) message = json.error.message;
			} catch {}
			notifyUnauthorizedResponse(response.status, "/api/shop/document-settings/upi-qr/download", code);
			throw new ApiClientError(response.status, code, message);
		}
		const blob = await response.blob();
		const validation = validateDocumentResponse({
			contentType: response.headers.get("content-type"),
			contentLengthHeader: response.headers.get("content-length"),
			sizeBytes: blob.size,
			kind: "png"
		});
		if (!validation.valid) throw new ApiClientError(response.status, validation.reason ?? "INVALID_UPI_QR_RESPONSE", validation.message ?? "Server did not return a valid UPI QR PNG image.");
		const rawName = extractFilenameFromContentDisposition(response.headers.get("content-disposition"));
		return {
			blob,
			filename: sanitizeDocumentFilename(rawName, "DailyDoodh-Shop-UPI-QR.png", "png")
		};
	},
	async getSubscription() {
		return (await apiRequest("/api/shop/subscription")).data;
	},
	async quoteSubscription(payload) {
		return (await apiRequest("/api/shop/subscription/quote", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data.quote;
	},
	async submitSubscriptionPayment(payload) {
		return (await apiRequest("/api/shop/subscription/payments", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async getOnboarding() {
		return (await apiRequest("/api/shop/onboarding")).data.onboarding;
	},
	async updateOnboarding(payload) {
		return (await apiRequest("/api/shop/onboarding", {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.onboarding;
	}
};
export { shopApi as t };
