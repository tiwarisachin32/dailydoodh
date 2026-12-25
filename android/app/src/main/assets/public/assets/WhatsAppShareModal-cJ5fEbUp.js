import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { Ct as ExternalLink, D as Share2, M as RotateCcw, Ot as Copy, P as RefreshCw, R as Printer, Tt as Download, V as Phone, Wt as Check, Z as MessageCircle, cn as require_react, f as TriangleAlert, t as X, vt as FileText } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, T as isNativeCapacitorPlatform, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { i as shareAuthenticatedDocument, r as saveAuthenticatedDocument } from "./index-DG8cb_cc.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { p as formatPaiseToInr, y as formatSignedPaiseAccountLabel } from "./formatters-CO7nw2SC.js";
import { r as openWhatsAppConversationSafely, t as buildValidatedWhatsAppUrl } from "./nativeExternalHandoff-CDP4GoHs.js";
import { t as financeApi } from "./financeApi-CW0ol4n2.js";
// src/features/shop/finance/DocumentPdfPreviewModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function DocumentPdfPreviewModal({ title, subtitle, ariaLabel, defaultFilename, loadingText, errorTitle, fallbackErrorText, fetchPdf, downloadFallbackPdf, autoPrint = false, onClose, onPrintFallback }) {
	const { t } = useTranslation([
		"finance",
		"common",
		"pwa"
	]);
	const isNative = isNativeCapacitorPlatform();
	const iframeRef = (0, import_react.useRef)(null);
	const blobUrlRef = (0, import_react.useRef)(null);
	const loadedBlobRef = (0, import_react.useRef)(null);
	const autoPrintedRef = (0, import_react.useRef)(false);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [downloading, setDownloading] = (0, import_react.useState)(false);
	const [sharing, setSharing] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [actionNotice, setActionNotice] = (0, import_react.useState)(null);
	const [blobUrl, setBlobUrl] = (0, import_react.useState)(null);
	const [filename, setFilename] = (0, import_react.useState)(defaultFilename);
	const [iframeLoaded, setIframeLoaded] = (0, import_react.useState)(false);
	const revokeCurrentUrl = (0, import_react.useCallback)(() => {
		if (blobUrlRef.current) {
			URL.revokeObjectURL(blobUrlRef.current);
			blobUrlRef.current = null;
		}
	}, []);
	const loadPdf = (0, import_react.useCallback)(async (signal) => {
		setLoading(true);
		setError(null);
		setActionNotice(null);
		setIframeLoaded(false);
		revokeCurrentUrl();
		setBlobUrl(null);
		loadedBlobRef.current = null;
		try {
			const res = await fetchPdf(signal);
			if (signal?.aborted) return;
			const url = URL.createObjectURL(res.blob);
			blobUrlRef.current = url;
			loadedBlobRef.current = res;
			setBlobUrl(url);
			setFilename(res.filename);
		} catch (err) {
			if (signal?.aborted) return;
			setError(err instanceof ApiClientError ? err.message : fallbackErrorText);
		} finally {
			if (!signal?.aborted) setLoading(false);
		}
	}, [
		fetchPdf,
		fallbackErrorText,
		revokeCurrentUrl
	]);
	(0, import_react.useEffect)(() => {
		const controller = new AbortController();
		loadPdf(controller.signal);
		return () => {
			controller.abort();
			revokeCurrentUrl();
		};
	}, [loadPdf, revokeCurrentUrl]);
	const handleDownload = async () => {
		if (downloading || loading) return;
		setDownloading(true);
		setError(null);
		setActionNotice(null);
		try {
			if (loadedBlobRef.current) {
				const res = await saveAuthenticatedDocument({
					blob: loadedBlobRef.current.blob,
					filename: loadedBlobRef.current.filename || filename,
					kind: "pdf",
					title
				});
				if (res.status === "saved" && isNative) setActionNotice(t("pwa:nativeDocs.savedTo", {
					location: res.locationLabel,
					defaultValue: "Saved to {{location}}"
				}));
				else if (res.status === "fallback_shared") setActionNotice(t("pwa:nativeDocs.sharedFallback", { defaultValue: "Opened device options to save or view this document." }));
				else if (res.status === "failed" && res.reason !== "CANCELLED") setError(res.reason);
			} else await downloadFallbackPdf();
		} catch (err) {
			setError(err instanceof ApiClientError ? err.message : fallbackErrorText);
		} finally {
			setDownloading(false);
		}
	};
	const handleShareOrView = async () => {
		if (sharing || loading || !loadedBlobRef.current) return;
		setSharing(true);
		setActionNotice(null);
		try {
			const res = await shareAuthenticatedDocument({
				blob: loadedBlobRef.current.blob,
				filename: loadedBlobRef.current.filename || filename,
				kind: "pdf",
				title
			});
			if (res.status === "unsupported") setActionNotice(t("pwa:nativeDocs.noViewerOrShare", { defaultValue: "No compatible PDF viewer or share option was found on this device. Try Save to keep a copy." }));
			else if (res.status === "failed") setActionNotice(res.reason);
		} finally {
			setSharing(false);
		}
	};
	const handlePrintA4 = (0, import_react.useCallback)(() => {
		try {
			const frameWin = iframeRef.current?.contentWindow;
			if (frameWin) {
				frameWin.focus();
				frameWin.print();
				return;
			}
		} catch {}
		if (onPrintFallback) onPrintFallback();
		else window.print();
	}, [onPrintFallback]);
	(0, import_react.useEffect)(() => {
		if (!isNative && autoPrint && iframeLoaded && !autoPrintedRef.current) {
			autoPrintedRef.current = true;
			const timer = window.setTimeout(() => {
				handlePrintA4();
			}, 250);
			return () => window.clearTimeout(timer);
		}
	}, [
		isNative,
		autoPrint,
		iframeLoaded,
		handlePrintA4
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": ariaLabel,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex h-[92dvh] sm:h-[88dvh] w-full max-w-4xl flex-col rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden pb-safe",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4 shrink-0 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "truncate text-sm sm:text-base font-bold text-slate-900",
							children: title
						})]
					}), subtitle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 truncate text-xs text-slate-500",
						children: subtitle
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						isNative && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: loading || sharing || !blobUrl,
							onClick: () => void handleShareOrView(),
							className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: sharing ? t("pwa:nativeDocs.opening", { defaultValue: "Opening..." }) : t("pwa:nativeDocs.shareOrOpen", { defaultValue: "View / Share" }) })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: loading || downloading || !blobUrl,
							onClick: () => void handleDownload(),
							className: `inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer ${isNative ? "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50" : "bg-teal-700 text-white hover:bg-teal-800"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: downloading ? t("common:actions.downloading") : isNative ? t("pwa:nativeDocs.save", { defaultValue: "Save" }) : t("finance:shared.pdfModal.downloadPdf") })]
						}),
						!isNative && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: loading || !blobUrl,
							onClick: handlePrintA4,
							className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:shared.pdfModal.printA4") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							"aria-label": t("finance:shared.pdfModal.closeAria"),
							className: "inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 overflow-y-auto bg-slate-100 p-3 sm:p-4 flex flex-col",
				children: [
					loading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-1 flex-col items-center justify-center gap-3 py-12 text-slate-600",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-8 w-8 animate-spin rounded-full border-3 border-teal-700 border-t-transparent" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium",
							children: loadingText
						})]
					}),
					!loading && error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-auto my-auto max-w-md rounded-2xl border border-red-200 bg-white p-5 text-center space-y-3 shadow-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-700",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-5 w-5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-slate-900",
								children: errorTitle
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600",
								children: error
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-center gap-2 pt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void loadPdf(),
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: onClose,
									className: "inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
									children: t("common:actions.close")
								})]
							})
						]
					}),
					!loading && !error && blobUrl && isNative && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-auto my-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-4 shadow-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, {
									className: "h-7 w-7",
									"aria-hidden": "true"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-base font-bold text-slate-900",
										children: t("pwa:nativeDocs.pdfReadyTitle", { defaultValue: "PDF ready on your phone" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-mono text-slate-500 break-all",
										children: filename
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "pt-1 text-xs text-slate-600",
										children: t("pwa:nativeDocs.pdfReadyBody", { defaultValue: "Choose View / Share to open this PDF in a viewer app or send it via WhatsApp, or tap Save to keep a copy on your device." })
									})
								]
							}),
							actionNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								role: "status",
								className: "rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900",
								children: actionNotice
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-2.5 pt-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: sharing,
										onClick: () => void handleShareOrView(),
										className: "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("pwa:nativeDocs.openInViewer", { defaultValue: "View in PDF App" }) })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: sharing,
										onClick: () => void handleShareOrView(),
										className: "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-teal-700 bg-white px-4 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("pwa:nativeDocs.shareDocument", { defaultValue: "Share Document" }) })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: downloading,
										onClick: () => void handleDownload(),
										className: "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: downloading ? t("common:actions.downloading") : t("pwa:nativeDocs.saveToDevice", { defaultValue: "Save to Device" }) })]
									})
								]
							})
						]
					}),
					!loading && !error && blobUrl && !isNative && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-1 flex-col gap-2.5 min-h-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sm:hidden rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900",
							children: [
								t("finance:shared.pdfModal.mobileHintTap"),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold",
									children: t("finance:shared.pdfModal.downloadPdf")
								}),
								" ",
								t("finance:shared.pdfModal.mobileHintToSave"),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono break-all",
									children: filename
								}),
								" ",
								t("finance:shared.pdfModal.mobileHintCleanly")
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
							ref: iframeRef,
							src: blobUrl,
							onLoad: () => setIframeLoaded(true),
							title,
							className: "h-full min-h-[420px] w-full flex-1 rounded-xl border border-slate-200 bg-white"
						})]
					})
				]
			})]
		})
	});
}
// src/features/shop/finance/WhatsAppShareModal.tsx
function buildClientWhatsAppLink(internationalNumber, message) {
	return buildValidatedWhatsAppUrl(internationalNumber, message);
}
function WhatsAppShareModal({ target, onClose }) {
	const { t } = useTranslation(["finance", "common"]);
	const prepareQuery = useQuery({
		queryKey: [
			"whatsapp-share-prepare",
			target.type,
			target.invoiceId ?? null,
			target.paymentId ?? null,
			target.refundId ?? null,
			target.customerId ?? null,
			target.fromDate ?? null,
			target.toDate ?? null
		],
		queryFn: () => financeApi.prepareWhatsAppShare({
			type: target.type,
			invoiceId: target.invoiceId,
			paymentId: target.paymentId,
			refundId: target.refundId,
			customerId: target.customerId,
			fromDate: target.fromDate,
			toDate: target.toDate
		}),
		retry: false
	});
	const share = prepareQuery.data;
	const [messageText, setMessageText] = (0, import_react.useState)("");
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [isDownloadingPdf, setIsDownloadingPdf] = (0, import_react.useState)(false);
	const [isSharingFile, setIsSharingFile] = (0, import_react.useState)(false);
	const [actionNotice, setActionNotice] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (share) {
			setMessageText(share.renderedMessage);
			setActionNotice(null);
		}
	}, [share]);
	const isNative = isNativeCapacitorPlatform();
	const supportsWebShareFiles = (0, import_react.useMemo)(() => {
		return isNative || typeof navigator !== "undefined" && typeof navigator.share === "function" && typeof navigator.canShare === "function";
	}, [isNative]);
	const waLink = (0, import_react.useMemo)(() => {
		if (!share?.phone.valid) return null;
		return buildClientWhatsAppLink(share.phone.internationalNumber, messageText);
	}, [
		share?.phone.valid,
		share?.phone.internationalNumber,
		messageText
	]);
	const handleCopyMessage = async () => {
		if (!messageText.trim()) return;
		setActionNotice(null);
		try {
			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(messageText.trim());
				setCopied(true);
				setTimeout(() => setCopied(false), 2e3);
			} else setActionNotice({
				type: "error",
				text: t("finance:shared.whatsappModal.notices.clipboardUnavailable")
			});
		} catch {
			setActionNotice({
				type: "error",
				text: t("finance:shared.whatsappModal.notices.copyFailed")
			});
		}
	};
	const handleDownloadPdf = async () => {
		if (!share?.document.pdfPath) return;
		setActionNotice(null);
		setIsDownloadingPdf(true);
		try {
			const { blob, filename } = await financeApi.fetchSharePdfBlob({
				pdfPath: share.document.pdfPath,
				fallbackFilename: share.document.pdfSuggestedFilename ?? "DailyDoodh-Document.pdf",
				download: true
			});
			const saveRes = await saveAuthenticatedDocument({
				blob,
				filename,
				kind: "pdf",
				title: share.document.title
			});
			if (saveRes.status === "failed" && saveRes.reason !== "CANCELLED") {
				setActionNotice({
					type: "error",
					text: saveRes.reason
				});
				return;
			}
			setActionNotice({
				type: "info",
				text: t("finance:shared.whatsappModal.notices.downloadedManualAttach", { filename })
			});
		} catch (err) {
			setActionNotice({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("finance:shared.whatsappModal.notices.pdfDownloadError")
			});
		} finally {
			setIsDownloadingPdf(false);
		}
	};
	const handleSharePdfOnDevice = async () => {
		if (!share?.document.pdfPath) return;
		setActionNotice(null);
		setIsSharingFile(true);
		try {
			const { blob, filename } = await financeApi.fetchSharePdfBlob({
				pdfPath: share.document.pdfPath,
				fallbackFilename: share.document.pdfSuggestedFilename ?? "DailyDoodh-Document.pdf"
			});
			const res = await shareAuthenticatedDocument({
				blob,
				filename,
				kind: "pdf",
				title: share.document.title,
				text: messageText.trim()
			});
			if (res.status === "unsupported") setActionNotice({
				type: "info",
				text: t("finance:shared.whatsappModal.notices.directShareUnsupported")
			});
			else if (res.status === "failed") setActionNotice({
				type: "error",
				text: res.reason
			});
		} catch (err) {
			if (err instanceof Error && err.name === "AbortError") return;
			setActionNotice({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("finance:shared.whatsappModal.notices.directShareUnavailable")
			});
		} finally {
			setIsSharingFile(false);
		}
	};
	const handleOpenWhatsApp = async () => {
		if (!waLink) return;
		setActionNotice(null);
		const outcome = await openWhatsAppConversationSafely(waLink);
		if (outcome.status === "unavailable") setActionNotice({
			type: "error",
			text: t("pwa:nativeWhatsApp.unavailableFallback", { defaultValue: "WhatsApp is not available on this device. Copy the message or use Share PDF instead." })
		});
		else if (outcome.status === "invalid") setActionNotice({
			type: "error",
			text: t("pwa:nativeWhatsApp.invalidRecipient", { defaultValue: "The customer WhatsApp number or message could not be validated." })
		});
	};
	const netLabel = share ? formatSignedPaiseAccountLabel(share.amountsSummary.customerNetBalancePaise) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": target.titleHint ?? t("finance:shared.whatsappModal.titleFallback"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 bg-slate-50/70",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
								className: "h-5 w-5",
								"aria-hidden": "true"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm sm:text-base font-semibold text-slate-900 truncate",
								children: share?.document.title ?? target.titleHint ?? t("finance:shared.whatsappModal.titleFallback")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 truncate",
								children: t("finance:shared.whatsappModal.subtitle")
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": t("finance:shared.whatsappModal.closeAria"),
						className: "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/70 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "h-5 w-5",
							"aria-hidden": "true"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-y-auto p-5 space-y-4",
					children: [
						prepareQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:shared.whatsappModal.loading") }),
						prepareQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-red-200 bg-red-50 p-4 space-y-3 text-xs text-red-900",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5 text-red-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold",
										children: t("finance:shared.whatsappModal.loadErrorTitle")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: prepareQuery.error instanceof Error ? prepareQuery.error.message : t("finance:shared.whatsappModal.loadErrorFallback") })]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => void prepareQuery.refetch(),
								className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 font-semibold text-red-800 hover:bg-red-100 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
							})]
						}),
						share && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-slate-900 text-sm",
										children: share.customer.fullName
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-mono text-[11px] text-slate-500",
										children: [
											share.customer.customerCode,
											" · ",
											share.document.statusLabel
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "inline-flex items-center gap-1 font-mono font-semibold text-slate-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
												className: "h-3.5 w-3.5 text-slate-500",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: share.phone.raw || t("finance:shared.whatsappModal.noPhoneSaved") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: share.phone.valid ? t("finance:shared.whatsappModal.phoneMeta", {
												number: share.phone.internationalNumber,
												source: share.phone.sourceField === "whatsappNumber" ? t("finance:shared.whatsappModal.sourceWhatsapp") : t("finance:shared.whatsappModal.sourceMobile")
											}) : t("finance:shared.whatsappModal.invalidPhone")
										})]
									})]
								}), !share.phone.valid && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800 flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										share.phone.error ?? t("finance:shared.whatsappModal.phoneErrorDefault"),
										" ",
										t("finance:shared.whatsappModal.phoneUpdateHint")
									] })]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs",
								children: [
									share.amountsSummary.originalInvoiceAmountPaise !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-white p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:shared.whatsappModal.cards.originalBillAmount")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono font-bold text-slate-900 tabular-nums",
											children: formatPaiseToInr(share.amountsSummary.originalInvoiceAmountPaise)
										})]
									}),
									share.amountsSummary.invoiceRemainingAmountPaise !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-white p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:shared.whatsappModal.cards.remainingOnBill")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono font-bold text-slate-900 tabular-nums",
											children: formatPaiseToInr(share.amountsSummary.invoiceRemainingAmountPaise)
										})]
									}),
									share.amountsSummary.paymentAmountPaise !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-white p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:shared.whatsappModal.cards.paymentReceived")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono font-bold text-emerald-700 tabular-nums",
											children: formatPaiseToInr(share.amountsSummary.paymentAmountPaise)
										})]
									}),
									share.amountsSummary.refundAmountPaise !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-white p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:shared.whatsappModal.cards.refundAmount")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono font-bold text-amber-800 tabular-nums",
											children: formatPaiseToInr(share.amountsSummary.refundAmountPaise)
										})]
									}),
									share.amountsSummary.statementOpeningBalancePaise != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-white p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:shared.whatsappModal.cards.periodOpening")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono font-bold text-slate-900 tabular-nums",
											children: formatSignedPaiseAccountLabel(share.amountsSummary.statementOpeningBalancePaise).text
										})]
									}),
									share.amountsSummary.statementClosingBalancePaise != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-white p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:shared.whatsappModal.cards.periodClosing")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono font-bold text-slate-900 tabular-nums",
											children: formatSignedPaiseAccountLabel(share.amountsSummary.statementClosingBalancePaise).text
										})]
									}),
									netLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-white p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:shared.whatsappModal.cards.currentCustomerBalance")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `mt-1 font-mono font-bold tabular-nums ${netLabel.tone === "due" ? "text-red-700" : netLabel.tone === "advance" ? "text-emerald-700" : "text-slate-900"}`,
											children: netLabel.text
										})]
									}),
									share.amountsSummary.unappliedAdvancePaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-white p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:shared.whatsappModal.cards.availableAdvance")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono font-bold text-emerald-700 tabular-nums",
											children: formatPaiseToInr(share.amountsSummary.unappliedAdvancePaise)
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										htmlFor: "whatsapp-share-message-preview",
										className: "block text-xs font-semibold text-slate-800",
										children: t("finance:shared.whatsappModal.messagePreviewLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setMessageText(share.defaultMessage),
										className: "inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
											className: "h-3 w-3",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:shared.whatsappModal.resetMessage") })]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									id: "whatsapp-share-message-preview",
									rows: 6,
									maxLength: 1500,
									value: messageText,
									onChange: (e) => setMessageText(e.target.value),
									className: "w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								})]
							}),
							share.document.pdfPath && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-teal-200 bg-teal-50/60 p-3.5 space-y-2.5 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2 text-teal-950",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, {
										className: "h-4 w-4 shrink-0 mt-0.5 text-teal-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
										t("finance:shared.whatsappModal.pdfGuidanceBase"),
										" ",
										supportsWebShareFiles ? t("finance:shared.whatsappModal.pdfGuidanceWebShare") : t("finance:shared.whatsappModal.pdfGuidanceManual")
									] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: isDownloadingPdf,
										onClick: () => void handleDownloadPdf(),
										className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isDownloadingPdf ? t("finance:shared.whatsappModal.downloadingPdf") : t("finance:shared.whatsappModal.downloadPdf") })]
									}), supportsWebShareFiles && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: isSharingFile || !messageText.trim(),
										onClick: () => void handleSharePdfOnDevice(),
										className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-700 bg-teal-700 px-3.5 font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isSharingFile ? t("finance:shared.whatsappModal.preparingPdf") : t("finance:shared.whatsappModal.sharePdfViaDevice") })]
									})]
								})]
							}),
							actionNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								role: "status",
								className: `rounded-xl border px-3.5 py-2.5 text-xs ${actionNotice.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`,
								children: actionNotice.text
							})
						] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-t border-slate-200 bg-slate-50/70 px-5 py-3.5 pb-safe flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
						children: t("common:actions.close")
					}), share && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: !messageText.trim(),
							onClick: () => void handleCopyMessage(),
							className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
							children: copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
								className: "h-4 w-4 text-emerald-700",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:shared.whatsappModal.copied") })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:shared.whatsappModal.copyMessage") })] })
						}), waLink ? isNative ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void handleOpenWhatsApp(),
							className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:shared.whatsappModal.openWhatsApp") }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: waLink,
							target: "_blank",
							rel: "noopener noreferrer",
							className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:shared.whatsappModal.openWhatsApp") }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: true,
							className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-300 px-4 text-xs font-semibold text-slate-600 cursor-not-allowed",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:shared.whatsappModal.openWhatsApp") })]
						})]
					})]
				})
			]
		})
	});
}
export { DocumentPdfPreviewModal as n, WhatsAppShareModal as t };
