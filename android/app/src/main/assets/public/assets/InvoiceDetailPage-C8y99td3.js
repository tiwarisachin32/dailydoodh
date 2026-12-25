import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { $t as Banknote, M as RotateCcw, R as Printer, Tt as Download, Z as MessageCircle, bt as FilePlus2, cn as require_react, f as TriangleAlert, m as Trash2, nn as ArrowLeft, t as X, xt as Eye } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { c as useNavigate, l as useParams, n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as financeApi } from "./financeApi-CW0ol4n2.js";
import { f as formatMobileDisplay, g as formatQuantityWithUnit, p as formatPaiseToInr, u as formatIstDate } from "./formatters-CO7nw2SC.js";
import { t as InvoicePdfPreviewModal } from "./InvoicePdfPreviewModal-BSqbAxNm.js";
import { t as InvoicePreviewModal } from "./InvoicePreviewModal-fBPdVUts.js";
import { t as PaymentFormModal } from "./PaymentFormModal-Dcp3j63K.js";
import { t as WhatsAppShareModal } from "./WhatsAppShareModal-cJ5fEbUp.js";
// src/features/shop/finance/InvoiceDetailPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function formatFulfilmentBuckets(buckets) {
	return buckets.map((b) => formatQuantityWithUnit(b.quantityBase, b.baseUnit, b.displayUnit)).join(" + ");
}
function InvoiceDetailPage() {
	const { t } = useTranslation(["finance", "common"]);
	const { id } = useParams();
	const navigate = useNavigate();
	const { subscriptionState } = useAuth();
	const isReadOnly = Boolean(subscriptionState?.isReadOnly);
	const queryClient = useQueryClient();
	const [showSourceDeliveries, setShowSourceDeliveries] = (0, import_react.useState)(false);
	const [paymentModalOpen, setPaymentModalOpen] = (0, import_react.useState)(false);
	const [supplementalOpen, setSupplementalOpen] = (0, import_react.useState)(false);
	const [voidModalOpen, setVoidModalOpen] = (0, import_react.useState)(false);
	const [voidReason, setVoidReason] = (0, import_react.useState)("");
	const [voidConfirm, setVoidConfirm] = (0, import_react.useState)(false);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const [pdfModalOpen, setPdfModalOpen] = (0, import_react.useState)(false);
	const [pdfDownloading, setPdfDownloading] = (0, import_react.useState)(false);
	const [pdfError, setPdfError] = (0, import_react.useState)(null);
	const [whatsappTarget, setWhatsappTarget] = (0, import_react.useState)(null);
	const detailQuery = useQuery({
		queryKey: ["invoice-detail", id],
		queryFn: () => financeApi.getInvoiceDetail(id),
		enabled: Boolean(id)
	});
	const invalidateAll = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: ["invoice-detail", id] }),
			queryClient.invalidateQueries({ queryKey: ["shop-invoices"] }),
			queryClient.invalidateQueries({ queryKey: ["billing-summary"] }),
			queryClient.invalidateQueries({ queryKey: ["billing-completeness"] }),
			queryClient.invalidateQueries({ queryKey: ["customer-account"] }),
			queryClient.invalidateQueries({ queryKey: ["customer-ledger"] }),
			queryClient.invalidateQueries({ queryKey: ["finance-reconciliation"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
			queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] })
		]);
	};
	const voidMutation = useMutation({
		mutationFn: (expectedVersion) => financeApi.voidInvoice(id, {
			expectedVersion,
			reason: voidReason.trim(),
			confirm: true,
			operationId: crypto.randomUUID()
		}),
		onSuccess: async () => {
			setVoidModalOpen(false);
			setVoidReason("");
			setVoidConfirm(false);
			setFeedback(null);
			await invalidateAll();
		},
		onError: (err) => {
			setFeedback(err instanceof ApiClientError ? err.message : t("finance:invoices.detail.voidError"));
			setVoidModalOpen(false);
		}
	});
	const reissueMutation = useMutation({
		mutationFn: () => financeApi.reissueInvoice(id, { operationId: crypto.randomUUID() }),
		onSuccess: async (res) => {
			await invalidateAll();
			navigate(`/shop/invoices/${res.invoice._id}`);
		},
		onError: (err) => {
			setFeedback(err instanceof ApiClientError ? err.message : t("finance:invoices.detail.reissueError"));
		}
	});
	const detail = detailQuery.data;
	const inv = detail?.invoice;
	const isPeriodClosed = detail?.billingPeriod?.status === "CLOSED";
	const handleDownloadPdf = async () => {
		if (!inv || pdfDownloading) return;
		setPdfDownloading(true);
		setPdfError(null);
		try {
			await financeApi.downloadInvoicePdf(inv._id);
		} catch (err) {
			setPdfError(err instanceof ApiClientError ? err.message : t("finance:invoices.detail.pdfDownloadError"));
		} finally {
			setPdfDownloading(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: inv?.invoiceNumber ?? t("finance:invoices.detail.pageTitleFallback"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-4xl space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "no-print flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/shop/billing",
							className: "inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-teal-700",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.backToBills") })]
						}), inv && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setPdfModalOpen(true),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.previewPdf") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: pdfDownloading,
									onClick: () => void handleDownloadPdf(),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: pdfDownloading ? t("common:actions.downloading") : t("finance:invoices.detail.downloadPdf") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => window.print(),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.printA4") })]
								}),
								inv.invoiceStatus === "POSTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setWhatsappTarget({
										type: "MONTHLY_INVOICE",
										invoiceId: inv._id,
										titleHint: t("finance:invoices.detail.shareTitleHint", { bill: inv.invoiceNumber ?? t("finance:invoices.detail.pageTitleFallback") })
									}),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.shareWhatsapp") })]
								}),
								inv.invoiceStatus === "POSTED" && inv.remainingAmountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setWhatsappTarget({
										type: "OUTSTANDING_REMINDER",
										customerId: inv.customerId,
										titleHint: t("finance:invoices.detail.reminderTitleHint", { name: inv.customerSnapshot.fullName })
									}),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.remindDue") })]
								}),
								!isReadOnly && inv.invoiceStatus === "POSTED" && inv.remainingAmountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setPaymentModalOpen(true),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Banknote, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.recordPayment") })]
								}),
								!isReadOnly && !isPeriodClosed && inv.invoiceStatus === "POSTED" && (detail?.unbilledDeliveriesInMonthCount ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setSupplementalOpen(true),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilePlus2, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.supplementalBillBtn", { count: detail?.unbilledDeliveriesInMonthCount ?? 0 }) })]
								}),
								!isReadOnly && !isPeriodClosed && inv.invoiceStatus === "POSTED" && inv.allocatedAmountPaise === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										setVoidReason("");
										setVoidConfirm(false);
										setVoidModalOpen(true);
									},
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.voidBillBtn") })]
								}),
								!isReadOnly && !isPeriodClosed && inv.invoiceStatus === "VOIDED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: reissueMutation.isPending,
									onClick: () => reissueMutation.mutate(),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reissueMutation.isPending ? t("finance:invoices.detail.reissuing") : t("finance:invoices.detail.reissueReplacement") })]
								})
							]
						})]
					}),
					feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "no-print rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: feedback })]
					}),
					pdfError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "no-print rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: pdfError })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: pdfDownloading,
							onClick: () => void handleDownloadPdf(),
							className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
						})]
					}),
					detailQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:invoices.detail.loading") }),
					detailQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
						children: detailQuery.error instanceof Error ? detailQuery.error.message : t("finance:invoices.detail.loadError")
					}),
					detail && inv && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						inv.invoiceStatus === "POSTED" && inv.allocatedAmountPaise > 0 && !isPeriodClosed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "no-print rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600",
							children: [
								t("finance:invoices.detail.activeAllocationsNotePrefix", { amount: formatPaiseToInr(inv.allocatedAmountPaise) }),
								detail.allocations.some((al) => al.allocationStatus === "ACTIVE" && al.creditSourceType === "PAYMENT") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									" ",
									"(",
									detail.allocations.filter((al) => al.allocationStatus === "ACTIVE" && al.creditSourceType === "PAYMENT").map((al, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [idx > 0 ? ", " : "", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: `/shop/payments/${al.creditSourceId}`,
										className: "font-semibold text-teal-700 underline",
										children: t("finance:invoices.detail.openPaymentReceipt")
									})] }, al._id)),
									")"
								] }),
								"."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "print-sheet rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6",
							children: [
								inv.invoiceStatus === "VOIDED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-900",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold",
											children: t("finance:invoices.detail.voidedBannerBadge")
										}),
										" ",
										"—",
										" ",
										inv.voidReason || t("finance:invoices.detail.voidedByOwnerFallback"),
										" ",
										inv.voidedAt ? `(${formatIstDate(inv.voidedAt, true)})` : ""
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold tracking-wide text-teal-800",
											children: inv.invoiceType === "SUPPLEMENTAL" ? t("finance:invoices.detail.supplementalMilkBill") : t("finance:invoices.detail.monthlyMilkBill")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
											className: "mt-1 text-xl font-bold text-slate-900",
											children: inv.shopSnapshot.shopName
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 text-xs text-slate-600",
											children: [
												inv.shopSnapshot.address,
												", ",
												inv.shopSnapshot.city,
												",",
												" ",
												inv.shopSnapshot.state,
												" - ",
												inv.shopSnapshot.postalCode
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-slate-600 font-mono",
											children: [
												formatMobileDisplay(inv.shopSnapshot.mobile),
												" ·",
												" ",
												inv.shopSnapshot.email
											]
										})
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-left sm:text-right text-xs space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono text-base font-bold text-slate-900",
												children: inv.invoiceNumber ?? t("finance:invoices.detail.draftVoided")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-600 font-mono tabular-nums",
												children: t("finance:invoices.detail.monthMeta", { month: inv.billingMonth })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-600 font-mono tabular-nums",
												children: t("finance:invoices.detail.issueDueMeta", {
													issue: inv.issueDate,
													due: inv.dueDate
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-semibold text-slate-900",
												children: t("finance:invoices.detail.statusMeta", { status: inv.invoiceStatus === "VOIDED" ? t("finance:invoices.invoiceStatus.VOIDED") : t(`finance:invoices.paymentStatus.${inv.paymentStatus}`, { defaultValue: inv.paymentStatus.replace(/_/g, " ") }) })
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold text-slate-500",
											children: t("finance:invoices.detail.billedTo")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-sm font-bold text-slate-900",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: `/shop/customers/${inv.customerId}`,
												className: "hover:text-teal-700",
												children: inv.customerSnapshot.fullName
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-mono text-slate-600",
											children: [
												inv.customerSnapshot.customerCode,
												" ·",
												" ",
												formatMobileDisplay(inv.customerSnapshot.mobile)
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-slate-600 mt-0.5",
											children: [
												inv.customerSnapshot.addressLine1,
												inv.customerSnapshot.locality ? `, ${inv.customerSnapshot.locality}` : "",
												", ",
												inv.customerSnapshot.city
											]
										})
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "sm:text-right",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-semibold text-slate-500",
												children: detail.fulfilmentSummary?.hasStorePickup ? t("finance:invoices.fulfilment.summaryTitle") : t("finance:invoices.detail.deliverySummary")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-slate-800 tabular-nums",
												children: t("finance:invoices.detail.daysVisits", {
													days: inv.deliveredCalendarDaysCount,
													visits: inv.deliveredVisitsCount
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono text-slate-600 tabular-nums",
												children: t("finance:invoices.detail.billedItemsCount", { count: inv.sourceDeliveryItemCount })
											}),
											detail.fulfilmentSummary?.hasStorePickup && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-1 space-y-0.5 text-[11px] font-mono text-slate-600 tabular-nums",
												children: [detail.fulfilmentSummary.hasHomeDelivery && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
													t("finance:invoices.fulfilment.homeDelivery"),
													":",
													" ",
													formatFulfilmentBuckets(detail.fulfilmentSummary.homeDeliveryQuantityByUnit)
												] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
													t("finance:invoices.fulfilment.storePickup"),
													":",
													" ",
													formatFulfilmentBuckets(detail.fulfilmentSummary.storePickupQuantityByUnit)
												] })]
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-x-auto",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
										className: "min-w-full divide-y divide-slate-200 text-left text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
											className: "bg-slate-50 text-slate-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3.5 py-2.5 font-semibold",
													children: t("finance:invoices.detail.linesTable.itemDescription")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3.5 py-2.5 font-semibold text-right",
													children: t("finance:invoices.detail.linesTable.qty")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3.5 py-2.5 font-semibold text-right",
													children: t("finance:invoices.detail.linesTable.rate")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3.5 py-2.5 font-semibold text-right",
													children: t("finance:invoices.detail.linesTable.amount")
												})
											] })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-slate-100",
											children: detail.lines.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3.5 py-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-semibold text-slate-900",
														children: line.description
													}), (line.lineType === "DELIVERY" || line.lineType === "DELIVERY_GROUP") && line.deliveredOccurrenceCount !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-500",
														children: detail.fulfilmentSummary?.hasStorePickup ? line.fulfilmentMode === "STORE_PICKUP" ? `${t("finance:invoices.fulfilment.storePickup")} · ${t("finance:invoices.fulfilment.pickupItemsSub", { count: line.deliveredOccurrenceCount })}` : `${t("finance:invoices.fulfilment.homeDelivery")} · ${t("finance:invoices.detail.linesTable.deliveryItemsSub", { count: line.deliveredOccurrenceCount })}` : t("finance:invoices.detail.linesTable.deliveryItemsSub", { count: line.deliveredOccurrenceCount })
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700",
													children: line.quantityBase != null && line.baseUnit ? formatQuantityWithUnit(line.quantityBase, line.baseUnit, line.displayUnit ?? void 0) : "—"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700",
													children: line.ratePaise != null ? formatPaiseToInr(line.ratePaise) : "—"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900",
													children: line.lineAmountPaise < 0 ? `-${formatPaiseToInr(Math.abs(line.lineAmountPaise))}` : formatPaiseToInr(line.lineAmountPaise)
												})
											] }, line._id))
										})]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-200 pt-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2 text-xs text-slate-600",
										children: [inv.shopSnapshot.showPaymentInstructionsOnInvoice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-slate-800",
													children: t("finance:invoices.detail.paymentInstructions")
												}),
												inv.shopSnapshot.upiId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-mono text-slate-800",
													children: [t("finance:invoices.detail.upiPrefix", { upiId: inv.shopSnapshot.upiId }), inv.shopSnapshot.upiDisplayName ? ` (${inv.shopSnapshot.upiDisplayName})` : ""]
												}),
												inv.shopSnapshot.bankPaymentInstructions && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "whitespace-pre-line",
													children: inv.shopSnapshot.bankPaymentInstructions
												})
											]
										}), inv.shopSnapshot.invoiceFooterNote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-500 pt-1",
											children: inv.shopSnapshot.invoiceFooterNote
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-4 space-y-1.5 text-xs",
										children: [
											detail.fulfilmentSummary?.isMixedFulfilment && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between text-slate-600",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.fulfilment.homeDeliverySubtotal") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono tabular-nums",
													children: formatPaiseToInr(detail.fulfilmentSummary.homeDeliverySubtotalPaise)
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between text-slate-600",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.fulfilment.storePickupSubtotal") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono tabular-nums",
													children: formatPaiseToInr(detail.fulfilmentSummary.storePickupSubtotalPaise)
												})]
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-slate-600",
													children: detail.fulfilmentSummary?.isMixedFulfilment ? t("finance:invoices.fulfilment.combinedSubtotal") : detail.fulfilmentSummary?.hasStorePickup ? t("finance:invoices.fulfilment.storePickupSubtotal") : t("finance:invoices.detail.totals.deliverySubtotal")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono font-semibold tabular-nums",
													children: formatPaiseToInr(inv.deliverySubtotalPaise)
												})]
											}),
											inv.additionalChargePaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-slate-600",
													children: t("finance:invoices.detail.totals.additionalCharge")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono tabular-nums",
													children: ["+", formatPaiseToInr(inv.additionalChargePaise)]
												})]
											}),
											inv.discountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-slate-600",
													children: t("finance:invoices.detail.totals.discount")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono text-emerald-700 tabular-nums",
													children: ["-", formatPaiseToInr(inv.discountPaise)]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between border-t border-slate-200 pt-1.5 text-sm font-bold text-slate-900",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.totals.currentBillTotal") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono tabular-nums",
													children: formatPaiseToInr(inv.invoiceTotalPaise)
												})]
											}),
											inv.shopSnapshot.showPreviousBalanceOnInvoice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between text-slate-600",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.totals.previousUnpaidDues") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono tabular-nums",
													children: formatPaiseToInr(inv.previousBalanceSnapshotPaise)
												})]
											}),
											inv.advanceAppliedPaiseAtIssue > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between text-emerald-700",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.totals.advanceCreditApplied") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono tabular-nums",
													children: ["-", formatPaiseToInr(inv.advanceAppliedPaiseAtIssue)]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between border-t border-slate-200 pt-1.5 font-semibold text-teal-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.totals.remainingBalance") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono tabular-nums",
													children: inv.invoiceStatus === "VOIDED" ? formatPaiseToInr(0) : formatPaiseToInr(inv.remainingAmountPaise)
												})]
											})
										]
									})]
								})
							]
						}),
						detail.supplementalInvoices.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "no-print rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-slate-900",
								children: t("finance:invoices.detail.linkedSupplemental")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-1.5 text-xs",
								children: detail.supplementalInvoices.map((sup) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: `/shop/invoices/${sup._id}`,
										className: "font-mono font-semibold text-teal-700 hover:underline",
										children: sup.invoiceNumber ?? sup._id.slice(-6)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono tabular-nums",
										children: [
											sup.issueDate,
											" · ",
											formatPaiseToInr(sup.invoiceTotalPaise),
											" ·",
											" ",
											t(`finance:invoices.invoiceStatus.${sup.invoiceStatus}`, { defaultValue: sup.invoiceStatus })
										]
									})]
								}, sup._id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "no-print rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-slate-900",
								children: t("finance:invoices.detail.allocations.title", { count: detail.allocations.length })
							}), detail.allocations.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("finance:invoices.detail.allocations.empty")
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "min-w-full divide-y divide-slate-200 text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-slate-50 text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:invoices.detail.allocations.date")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:invoices.detail.allocations.source")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold text-right",
												children: t("finance:invoices.detail.allocations.amount")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:invoices.detail.allocations.status")
											})
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: detail.allocations.map((al) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 font-mono tabular-nums",
												children: al.allocationDate
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2",
												children: al.creditSourceType === "PAYMENT" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: `/shop/payments/${al.creditSourceId}`,
													className: "font-semibold text-teal-700 hover:underline",
													children: t("finance:invoices.detail.allocations.paymentReceipt")
												}) : t(`finance:invoices.creditSourceType.${al.creditSourceType}`, { defaultValue: al.creditSourceType.replace(/_/g, " ") })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
												children: formatPaiseToInr(al.allocatedAmountPaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: al.allocationStatus === "ACTIVE" ? "text-emerald-700 font-semibold" : "text-slate-500",
													children: t(`finance:invoices.allocationStatus.${al.allocationStatus}`, { defaultValue: al.allocationStatus })
												})
											})
										] }, al._id))
									})]
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "no-print rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-semibold text-slate-900",
									children: t("finance:invoices.detail.sourceDeliveries.title", { count: detail.sourceDeliveries.length })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setShowSourceDeliveries((v) => !v),
									className: "text-xs font-semibold text-teal-700 hover:underline cursor-pointer",
									children: showSourceDeliveries ? t("finance:invoices.detail.sourceDeliveries.hideItems") : t("finance:invoices.detail.sourceDeliveries.showAllItems")
								})]
							}), showSourceDeliveries && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "min-w-full divide-y divide-slate-200 text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-slate-50 text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:invoices.detail.sourceDeliveries.dateShift")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:invoices.detail.sourceDeliveries.product")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:invoices.detail.sourceDeliveries.type")
											}),
											detail.fulfilmentSummary?.hasStorePickup && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:invoices.fulfilment.modeCol")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold text-right",
												children: t("finance:invoices.detail.sourceDeliveries.deliveredQty")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold text-right",
												children: t("finance:invoices.detail.sourceDeliveries.amount")
											})
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: detail.sourceDeliveries.map((src) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-3 py-2 font-mono tabular-nums",
												children: [
													src.deliveryDate,
													" ·",
													" ",
													t(`common:shifts.${src.deliveryShift}`, { defaultValue: src.deliveryShift })
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 font-medium text-slate-900",
												children: src.productNameSnapshot
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-slate-600",
												children: src.sourceType === "EXTRA_ORDER" ? t("finance:invoices.detail.sourceDeliveries.extraOrder") : t("finance:invoices.detail.sourceDeliveries.recurring")
											}),
											detail.fulfilmentSummary?.hasStorePickup && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-slate-600",
												children: src.fulfilmentMode === "STORE_PICKUP" ? t("finance:invoices.fulfilment.storePickup") : t("finance:invoices.fulfilment.homeDelivery")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-3 py-2 text-right font-mono tabular-nums",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatQuantityWithUnit(src.deliveredQuantityBase, src.baseUnitSnapshot, src.displayUnitSnapshot) }), (src.extraQuantityBase ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "block text-[11px] text-teal-800",
													children: t("finance:invoices.fulfilment.includesExtra", { qty: formatQuantityWithUnit(src.extraQuantityBase, src.baseUnitSnapshot, src.displayUnitSnapshot) })
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
												children: formatPaiseToInr(src.actualAmountPaise)
											})
										] }, src._id))
									})]
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "no-print rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-slate-900",
								children: t("finance:invoices.detail.auditTrail")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2 text-xs",
								children: detail.auditHistory.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold text-slate-900",
										children: ev.eventType
									}), ev.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-600",
										children: [" · ", ev.reason]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-[11px] text-slate-500",
										children: formatIstDate(ev.createdAt, true)
									})]
								}, ev._id))
							})]
						})
					] })
				]
			}),
			paymentModalOpen && inv && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentFormModal, {
				initialCustomerId: inv.customerId,
				initialCustomerName: inv.customerSnapshot.fullName,
				initialAmountPaise: inv.remainingAmountPaise,
				initialTargetInvoiceId: inv._id,
				onClose: () => setPaymentModalOpen(false),
				onSuccess: () => void invalidateAll()
			}),
			supplementalOpen && inv && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoicePreviewModal, {
				customerId: inv.customerId,
				customerName: inv.customerSnapshot.fullName,
				billingMonth: inv.billingMonth,
				invoiceType: "SUPPLEMENTAL",
				supplementsInvoiceId: inv._id,
				onClose: () => setSupplementalOpen(false),
				onGenerated: (newId) => {
					setSupplementalOpen(false);
					navigate(`/shop/invoices/${newId}`);
				}
			}),
			voidModalOpen && inv && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						if (!voidConfirm) return;
						voidMutation.mutate(inv.version);
					},
					className: "w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:invoices.detail.voidModal.title", { bill: inv.invoiceNumber ?? "" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setVoidModalOpen(false),
								className: "p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("finance:invoices.detail.voidModal.description")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:invoices.detail.voidModal.reasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							minLength: 3,
							maxLength: 300,
							value: voidReason,
							onChange: (e) => setVoidReason(e.target.value),
							placeholder: t("finance:invoices.detail.voidModal.reasonPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-2 text-xs text-slate-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: voidConfirm,
								onChange: (e) => setVoidConfirm(e.target.checked),
								className: "mt-0.5 h-4 w-4 accent-red-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.detail.voidModal.confirmLabel") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setVoidModalOpen(false),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: !voidConfirm || voidReason.trim().length < 3 || voidMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer",
								children: voidMutation.isPending ? t("finance:invoices.detail.voidModal.voiding") : t("finance:invoices.detail.voidModal.confirmVoid")
							})]
						})
					]
				})
			}),
			pdfModalOpen && inv && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoicePdfPreviewModal, {
				invoiceId: inv._id,
				invoiceNumber: inv.invoiceNumber,
				customerName: inv.customerSnapshot.fullName,
				billingMonth: inv.billingMonth,
				onClose: () => setPdfModalOpen(false),
				onPrintFallback: () => {
					setPdfModalOpen(false);
					window.setTimeout(() => window.print(), 150);
				}
			}),
			whatsappTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppShareModal, {
				target: whatsappTarget,
				onClose: () => setWhatsappTarget(null)
			})
		]
	});
}
export { InvoiceDetailPage };
