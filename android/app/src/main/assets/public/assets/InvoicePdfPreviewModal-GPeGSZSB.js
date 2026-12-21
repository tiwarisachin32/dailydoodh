import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { in as require_react } from "./vendor-icons-XJ-RXiJJ.js";
import { F as useTranslation } from "./index-YLFgC3iA.js";
import { t as financeApi } from "./financeApi--q414UM-.js";
import { n as DocumentPdfPreviewModal } from "./WhatsAppShareModal-DZXoxpe-.js";
import { x as require_jsx_runtime } from "./vendor-query-DAcqLUiE.js";
// src/features/shop/finance/InvoicePdfPreviewModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function InvoicePdfPreviewModal({ invoiceId, invoiceNumber, customerName, billingMonth, autoPrint = false, onClose, onPrintFallback }) {
	const { t } = useTranslation(["finance"]);
	const fetchPdf = (0, import_react.useCallback)((signal) => financeApi.getInvoicePdf(invoiceId, {
		download: false,
		signal
	}), [invoiceId]);
	const downloadFallbackPdf = (0, import_react.useCallback)(() => financeApi.downloadInvoicePdf(invoiceId), [invoiceId]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentPdfPreviewModal, {
		title: t("finance:shared.pdfModal.invoice.title", { label: invoiceNumber ?? t("finance:shared.pdfModal.invoice.defaultTitle") }),
		subtitle: [customerName, billingMonth].filter(Boolean).join(" · ") || null,
		ariaLabel: t("finance:shared.pdfModal.invoice.ariaLabel"),
		defaultFilename: `DailyDoodh-${invoiceNumber ?? invoiceId.slice(-6)}.pdf`,
		loadingText: t("finance:shared.pdfModal.invoice.loadingText"),
		errorTitle: t("finance:shared.pdfModal.invoice.errorTitle"),
		fallbackErrorText: t("finance:shared.pdfModal.invoice.fallbackError"),
		fetchPdf,
		downloadFallbackPdf,
		autoPrint,
		onClose,
		onPrintFallback
	});
}
export { InvoicePdfPreviewModal as t };
