import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { cn as require_react } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as financeApi } from "./financeApi-CW0ol4n2.js";
import { n as DocumentPdfPreviewModal } from "./WhatsAppShareModal-cJ5fEbUp.js";
import { x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
// src/features/shop/finance/ReceiptPdfPreviewModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ReceiptPdfPreviewModal({ kind, recordId, receiptNumber, customerName, dateLabel, autoPrint = false, onClose, onPrintFallback }) {
	const { t } = useTranslation(["finance"]);
	const isRefund = kind === "refund";
	const fetchPdf = (0, import_react.useCallback)((signal) => isRefund ? financeApi.getRefundReceiptPdf(recordId, {
		download: false,
		signal
	}) : financeApi.getPaymentReceiptPdf(recordId, {
		download: false,
		signal
	}), [isRefund, recordId]);
	const downloadFallbackPdf = (0, import_react.useCallback)(() => isRefund ? financeApi.downloadRefundReceiptPdf(recordId) : financeApi.downloadPaymentReceiptPdf(recordId), [isRefund, recordId]);
	const fallbackLabel = isRefund ? t("finance:shared.pdfModal.receipt.refundFallback") : t("finance:shared.pdfModal.receipt.paymentFallback");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentPdfPreviewModal, {
		title: t("finance:shared.pdfModal.receipt.title", { label: receiptNumber ?? fallbackLabel }),
		subtitle: [customerName, dateLabel].filter(Boolean).join(" · ") || null,
		ariaLabel: isRefund ? t("finance:shared.pdfModal.receipt.refundAriaLabel") : t("finance:shared.pdfModal.receipt.paymentAriaLabel"),
		defaultFilename: `DailyDoodh-${receiptNumber ?? recordId.slice(-6)}.pdf`,
		loadingText: isRefund ? t("finance:shared.pdfModal.receipt.refundLoadingText") : t("finance:shared.pdfModal.receipt.paymentLoadingText"),
		errorTitle: isRefund ? t("finance:shared.pdfModal.receipt.refundErrorTitle") : t("finance:shared.pdfModal.receipt.paymentErrorTitle"),
		fallbackErrorText: isRefund ? t("finance:shared.pdfModal.receipt.refundFallbackError") : t("finance:shared.pdfModal.receipt.paymentFallbackError"),
		fetchPdf,
		downloadFallbackPdf,
		autoPrint,
		onClose,
		onPrintFallback
	});
}
export { ReceiptPdfPreviewModal as t };
