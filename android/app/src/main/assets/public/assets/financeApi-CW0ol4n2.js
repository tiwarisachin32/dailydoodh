import { E as resolveApiUrl, S as getAuthFetchCredentials, _ as ApiClientError, v as apiRequest, x as applyAuthHeadersForFetch, y as notifyUnauthorizedResponse } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as downloadAuthenticatedCsv } from "./customerApi-DgiFjAg7.js";
import { a as validateDocumentResponse, n as sanitizeDocumentFilename, r as saveAuthenticatedDocument, t as extractFilenameFromContentDisposition } from "./index-DG8cb_cc.js";
// src/services/financeApi.ts
function buildQs(params) {
	const qs = new URLSearchParams();
	for (const [k, v] of Object.entries(params)) if (v !== void 0 && v !== "" && v !== null) qs.set(k, String(v));
	const str = qs.toString();
	return str ? `?${str}` : "";
}
async function fetchPdfDocument(params) {
	const headers = await applyAuthHeadersForFetch(new Headers({
		Accept: "application/pdf",
		"X-Requested-With": "DailyDoodh"
	}), params.path);
	const response = await fetch(resolveApiUrl(params.path), {
		method: "GET",
		credentials: getAuthFetchCredentials(),
		signal: params.signal,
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
function triggerBlobDownload(blob, filename, kind = "pdf") {
	saveAuthenticatedDocument({
		blob,
		filename,
		kind,
		title: filename
	});
}
var financeApi = {
	async listBillingPeriods() {
		return (await apiRequest("/api/shop/billing-periods")).data.items;
	},
	async closeBillingPeriod(month, payload) {
		return (await apiRequest(`/api/shop/billing-periods/${month}/close`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data.billingPeriod;
	},
	async reopenBillingPeriod(month, payload) {
		return (await apiRequest(`/api/shop/billing-periods/${month}/reopen`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data.billingPeriod;
	},
	async getBillingSummary(billingMonth) {
		const q = buildQs({ billingMonth });
		return (await apiRequest(`/api/shop/billing/summary${q}`)).data;
	},
	async getBillingCompleteness(month, customerId) {
		const q = buildQs({ customerId });
		return (await apiRequest(`/api/shop/billing-periods/${month}/completeness${q}`)).data;
	},
	async previewInvoice(payload) {
		return (await apiRequest("/api/shop/invoices/preview", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async generateInvoice(payload) {
		return (await apiRequest("/api/shop/invoices/generate", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async startBulkBillingJob(payload) {
		return (await apiRequest("/api/shop/invoices/bulk-generate", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data.job;
	},
	async listBulkBillingJobs(billingMonth) {
		const q = buildQs({ billingMonth });
		return (await apiRequest(`/api/shop/invoices/bulk-jobs${q}`)).data.items;
	},
	async getBulkBillingJob(id) {
		return (await apiRequest(`/api/shop/invoices/bulk-jobs/${id}`)).data.job;
	},
	async retryBulkBillingJob(id, maxCustomers) {
		return (await apiRequest(`/api/shop/invoices/bulk-jobs/${id}/retry`, {
			method: "POST",
			body: JSON.stringify(maxCustomers ? { maxCustomers } : {})
		})).data.job;
	},
	async listInvoices(params) {
		const q = buildQs({
			billingMonth: params?.billingMonth,
			customerId: params?.customerId,
			invoiceStatus: params?.invoiceStatus,
			paymentStatus: params?.paymentStatus,
			fulfilmentMode: params?.fulfilmentMode,
			overdueOnly: params?.overdueOnly ? "true" : void 0,
			search: params?.search,
			page: params?.page,
			limit: params?.limit
		});
		return (await apiRequest(`/api/shop/invoices${q}`)).data;
	},
	async exportInvoicesCsv(params) {
		const q = buildQs({
			billingMonth: params?.billingMonth,
			customerId: params?.customerId,
			invoiceStatus: params?.invoiceStatus,
			paymentStatus: params?.paymentStatus,
			fulfilmentMode: params?.fulfilmentMode,
			overdueOnly: params?.overdueOnly ? "true" : void 0,
			search: params?.search
		});
		await downloadAuthenticatedCsv(`/api/shop/invoices/export${q}`, `dailydoodh-invoices-${params?.billingMonth || "all"}.csv`);
	},
	async getInvoiceDetail(id) {
		return (await apiRequest(`/api/shop/invoices/${id}`)).data;
	},
	async getInvoicePdf(id, options) {
		const query = options?.download ? "?download=1" : "";
		return fetchPdfDocument({
			path: `/api/shop/invoices/${encodeURIComponent(id)}/pdf${query}`,
			fallbackFilename: `DailyDoodh-Invoice-${id.slice(-6)}.pdf`,
			fallbackError: "Unable to generate monthly invoice PDF.",
			signal: options?.signal
		});
	},
	async downloadInvoicePdf(id, options) {
		const { blob, filename } = await financeApi.getInvoicePdf(id, {
			download: true,
			signal: options?.signal
		});
		triggerBlobDownload(blob, filename);
		return { filename };
	},
	async bulkDownloadInvoices(payload, options) {
		const endpoint = "/api/shop/invoices/bulk-download";
		const expectedExt = payload.format === "ZIP" ? ".zip" : ".pdf";
		const expectedMime = payload.format === "ZIP" ? "application/zip" : "application/pdf";
		const headers = await applyAuthHeadersForFetch(new Headers({
			"Content-Type": "application/json",
			Accept: expectedMime,
			"X-Requested-With": "DailyDoodh"
		}), endpoint);
		const response = await fetch(resolveApiUrl(endpoint), {
			method: "POST",
			credentials: getAuthFetchCredentials(),
			signal: options?.signal,
			headers,
			body: JSON.stringify(payload)
		});
		if (!response.ok) {
			let message = "Unable to download selected invoices.";
			let code = "BULK_PDF_DOWNLOAD_FAILED";
			try {
				const json = await response.json();
				if (json?.error?.message) message = json.error.message;
				if (json?.error?.code) code = json.error.code;
			} catch {}
			notifyUnauthorizedResponse(response.status, endpoint, code);
			throw new ApiClientError(response.status, code, message);
		}
		const kind = payload.format === "ZIP" ? "zip" : "pdf";
		const blob = await response.blob();
		const validation = validateDocumentResponse({
			contentType: response.headers.get("content-type"),
			contentLengthHeader: response.headers.get("content-length"),
			sizeBytes: blob.size,
			kind
		});
		if (!validation.valid) throw new ApiClientError(response.status, validation.reason ?? "INVALID_BULK_DOWNLOAD_RESPONSE", payload.format === "ZIP" ? validation.message ?? "Server did not return a valid ZIP archive." : validation.message ?? "Server did not return a valid combined PDF document.");
		const rawName = extractFilenameFromContentDisposition(response.headers.get("content-disposition"));
		return {
			blob,
			filename: sanitizeDocumentFilename(rawName, `DailyDoodh-Invoices${expectedExt}`, kind)
		};
	},
	async downloadBulkInvoices(payload, options) {
		const { blob, filename } = await financeApi.bulkDownloadInvoices(payload, options);
		triggerBlobDownload(blob, filename, payload.format === "ZIP" ? "zip" : "pdf");
		return {
			filename,
			sizeBytes: blob.size
		};
	},
	async voidInvoice(id, payload) {
		return (await apiRequest(`/api/shop/invoices/${id}/void`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async reissueInvoice(id, payload) {
		return (await apiRequest(`/api/shop/invoices/${id}/reissue`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async previewPayment(payload) {
		return (await apiRequest("/api/shop/payments/preview", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async recordPayment(payload) {
		return (await apiRequest("/api/shop/payments", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async listPayments(params) {
		const q = buildQs({ ...params });
		return (await apiRequest(`/api/shop/payments${q}`)).data;
	},
	async exportPaymentsCsv(params) {
		const q = buildQs({ ...params });
		await downloadAuthenticatedCsv(`/api/shop/payments/export${q}`, "dailydoodh-payments.csv");
	},
	async getPaymentDetail(id) {
		return (await apiRequest(`/api/shop/payments/${id}`)).data;
	},
	async getPaymentReceiptPdf(id, options) {
		const query = options?.download ? "?download=1" : "";
		return fetchPdfDocument({
			path: `/api/shop/payments/${encodeURIComponent(id)}/pdf${query}`,
			fallbackFilename: `DailyDoodh-Payment-${id.slice(-6)}.pdf`,
			fallbackError: "Unable to generate payment receipt PDF.",
			signal: options?.signal
		});
	},
	async downloadPaymentReceiptPdf(id, options) {
		const { blob, filename } = await financeApi.getPaymentReceiptPdf(id, {
			download: true,
			signal: options?.signal
		});
		triggerBlobDownload(blob, filename);
		return { filename };
	},
	async allocatePayment(id, payload) {
		return (await apiRequest(`/api/shop/payments/${id}/allocate`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async unallocatePayment(id, payload) {
		return (await apiRequest(`/api/shop/payments/${id}/unallocate`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async reversePayment(id, payload) {
		return (await apiRequest(`/api/shop/payments/${id}/reverse`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async getCustomerAccount(customerId) {
		return (await apiRequest(`/api/shop/customers/${customerId}/account`)).data;
	},
	async getCustomerLedger(customerId, params) {
		const q = buildQs({ ...params });
		return (await apiRequest(`/api/shop/customers/${customerId}/ledger${q}`)).data;
	},
	async exportCustomerLedgerCsv(customerId, customerCode, params) {
		const q = buildQs({ ...params });
		await downloadAuthenticatedCsv(`/api/shop/customers/${customerId}/ledger/export${q}`, `dailydoodh-ledger-${customerCode}.csv`);
	},
	async getCustomerAccountStatement(customerId, params) {
		const q = buildQs({ ...params });
		return (await apiRequest(`/api/shop/customers/${encodeURIComponent(customerId)}/statement${q}`)).data;
	},
	async getCustomerAccountStatementPdf(customerId, params) {
		const q = buildQs({
			fromDate: params?.fromDate,
			toDate: params?.toDate,
			download: params?.download ? "1" : void 0
		});
		return fetchPdfDocument({
			path: `/api/shop/customers/${encodeURIComponent(customerId)}/statement/pdf${q}`,
			fallbackFilename: `DailyDoodh-Statement-${customerId.slice(-6)}.pdf`,
			fallbackError: "Unable to generate customer account statement PDF.",
			signal: params?.signal
		});
	},
	async downloadCustomerAccountStatementPdf(customerId, params) {
		const { blob, filename } = await financeApi.getCustomerAccountStatementPdf(customerId, {
			fromDate: params?.fromDate,
			toDate: params?.toDate,
			download: true,
			signal: params?.signal
		});
		triggerBlobDownload(blob, filename);
		return { filename };
	},
	async previewOpeningBalancesMigration() {
		return (await apiRequest("/api/shop/opening-balances/preview")).data;
	},
	async initializeOpeningBalances(payload) {
		return (await apiRequest("/api/shop/opening-balances/initialize", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async listFinancialAdjustments(params) {
		const q = buildQs({ ...params });
		return (await apiRequest(`/api/shop/financial-adjustments${q}`)).data.items;
	},
	async createFinancialAdjustment(payload) {
		return (await apiRequest("/api/shop/financial-adjustments", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async reverseFinancialAdjustment(id, payload) {
		return (await apiRequest(`/api/shop/financial-adjustments/${id}/reverse`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async listCustomerRefunds(customerId) {
		const q = buildQs({ customerId });
		return (await apiRequest(`/api/shop/customer-refunds${q}`)).data.items;
	},
	async createCustomerRefund(payload) {
		return (await apiRequest("/api/shop/customer-refunds", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async getRefundReceiptPdf(id, options) {
		const query = options?.download ? "?download=1" : "";
		return fetchPdfDocument({
			path: `/api/shop/customer-refunds/${encodeURIComponent(id)}/pdf${query}`,
			fallbackFilename: `DailyDoodh-Refund-${id.slice(-6)}.pdf`,
			fallbackError: "Unable to generate refund receipt PDF.",
			signal: options?.signal
		});
	},
	async downloadRefundReceiptPdf(id, options) {
		const { blob, filename } = await financeApi.getRefundReceiptPdf(id, {
			download: true,
			signal: options?.signal
		});
		triggerBlobDownload(blob, filename);
		return { filename };
	},
	async listExpenseCategories() {
		return (await apiRequest("/api/shop/expense-categories")).data.items;
	},
	async initializeDefaultExpenseCategories() {
		return (await apiRequest("/api/shop/expense-categories/initialize-defaults", {
			method: "POST",
			body: JSON.stringify({})
		})).data.items;
	},
	async createExpenseCategory(name) {
		return (await apiRequest("/api/shop/expense-categories", {
			method: "POST",
			body: JSON.stringify({ name })
		})).data.category;
	},
	async updateExpenseCategory(id, payload) {
		return (await apiRequest(`/api/shop/expense-categories/${id}`, {
			method: "PATCH",
			body: JSON.stringify(payload)
		})).data.category;
	},
	async listExpenses(params) {
		const q = buildQs({ ...params });
		return (await apiRequest(`/api/shop/expenses${q}`)).data;
	},
	async exportExpensesCsv(params) {
		const q = buildQs({ ...params });
		await downloadAuthenticatedCsv(`/api/shop/expenses/export${q}`, "dailydoodh-expenses.csv");
	},
	async createExpense(payload) {
		return (await apiRequest("/api/shop/expenses", {
			method: "POST",
			body: JSON.stringify(payload)
		})).data.expense;
	},
	async reverseExpense(id, payload) {
		return (await apiRequest(`/api/shop/expenses/${id}/reverse`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data.expense;
	},
	async getFinanceDashboard(month) {
		const q = buildQs({ month });
		return (await apiRequest(`/api/shop/finance/dashboard${q}`)).data;
	},
	async getReconciliationReport() {
		return (await apiRequest("/api/shop/finance/reconciliation")).data;
	},
	async getBillingReport(billingMonth, fulfilmentMode) {
		const q = buildQs({
			billingMonth,
			fulfilmentMode
		});
		return (await apiRequest(`/api/shop/reports/billing${q}`)).data;
	},
	async exportBillingReportCsv(billingMonth, fulfilmentMode) {
		const q = buildQs({
			billingMonth,
			fulfilmentMode
		});
		await downloadAuthenticatedCsv(`/api/shop/reports/billing/export${q}`, `dailydoodh-billing-report-${billingMonth || "current"}.csv`);
	},
	async getOutstandingDuesReport() {
		return (await apiRequest("/api/shop/reports/outstanding-dues")).data;
	},
	async exportOutstandingDuesCsv() {
		await downloadAuthenticatedCsv("/api/shop/reports/outstanding-dues/export", "dailydoodh-outstanding-dues.csv");
	},
	async getCollectionsReport(params) {
		const q = buildQs({ ...params });
		return (await apiRequest(`/api/shop/reports/collections${q}`)).data;
	},
	async getAdvancesReport() {
		return (await apiRequest("/api/shop/reports/advances")).data;
	},
	async exportAdvancesCsv() {
		await downloadAuthenticatedCsv("/api/shop/reports/advances/export", "dailydoodh-advances.csv");
	},
	async getExpensesReport(params) {
		const q = buildQs({ ...params });
		return (await apiRequest(`/api/shop/reports/expenses${q}`)).data;
	},
	async getCashMovementReport(params) {
		const q = buildQs({ ...params });
		return (await apiRequest(`/api/shop/reports/cash-movement${q}`)).data;
	},
	async exportCashMovementCsv(params) {
		const q = buildQs({ ...params });
		await downloadAuthenticatedCsv(`/api/shop/reports/cash-movement/export${q}`, "dailydoodh-cash-movement.csv");
	},
	async getUnbilledDeliveriesReport(billingMonth, fulfilmentMode) {
		const q = buildQs({
			billingMonth,
			fulfilmentMode
		});
		return (await apiRequest(`/api/shop/reports/unbilled-deliveries${q}`)).data;
	},
	async exportUnbilledDeliveriesCsv(billingMonth, fulfilmentMode) {
		const q = buildQs({
			billingMonth,
			fulfilmentMode
		});
		await downloadAuthenticatedCsv(`/api/shop/reports/unbilled-deliveries/export${q}`, "dailydoodh-unbilled-deliveries.csv");
	},
	async getFulfilmentOperationsReport(params) {
		const q = buildQs({ ...params });
		return (await apiRequest(`/api/shop/reports/fulfilment-operations${q}`)).data;
	},
	async exportFulfilmentOperationsCsv(params) {
		const q = buildQs({ ...params });
		await downloadAuthenticatedCsv(`/api/shop/reports/fulfilment-operations/export${q}`, `dailydoodh-operations-report-${params?.fromDate || "from"}-to-${params?.toDate || "to"}.csv`);
	},
	async prepareWhatsAppShare(params) {
		const q = buildQs({ ...params });
		return (await apiRequest(`/api/shop/whatsapp-share/prepare${q}`)).data.share;
	},
	async fetchSharePdfBlob(params) {
		if (!params.pdfPath.startsWith("/api/shop/")) throw new ApiClientError(400, "INVALID_PDF_PATH", "PDF download path must be a valid shop endpoint.");
		const separator = params.pdfPath.includes("?") ? "&" : "?";
		return fetchPdfDocument({
			path: params.download ? `${params.pdfPath}${separator}download=1` : params.pdfPath,
			fallbackFilename: params.fallbackFilename,
			fallbackError: "Unable to download PDF for sharing.",
			signal: params.signal
		});
	},
	triggerPdfBlobDownload(blob, filename) {
		triggerBlobDownload(blob, filename);
	}
};
export { financeApi as t };
