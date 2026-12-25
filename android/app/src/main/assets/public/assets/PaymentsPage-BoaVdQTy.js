import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, Bt as ChevronUp, R as Printer, Tt as Download, Ut as ChevronDown, Z as MessageCircle, cn as require_react, j as Search, xt as Eye } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link, u as useSearchParams } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as financeApi } from "./financeApi-CW0ol4n2.js";
import { m as formatPaymentMethodLabel, p as formatPaiseToInr } from "./formatters-CO7nw2SC.js";
import { t as PaymentFormModal } from "./PaymentFormModal-Dcp3j63K.js";
import { t as ReceiptPdfPreviewModal } from "./ReceiptPdfPreviewModal-BjW0Agcf.js";
import { t as WhatsAppShareModal } from "./WhatsAppShareModal-cJ5fEbUp.js";
// src/features/shop/finance/PaymentsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function PaymentsPage() {
	const { t } = useTranslation(["finance", "common"]);
	const { subscriptionState } = useAuth();
	const isReadOnly = Boolean(subscriptionState?.isReadOnly);
	const [searchParams, setSearchParams] = useSearchParams();
	const [search, setSearch] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [fromDate, setFromDate] = (0, import_react.useState)("");
	const [toDate, setToDate] = (0, import_react.useState)("");
	const [paymentMethod, setPaymentMethod] = (0, import_react.useState)("ALL");
	const [paymentStatus, setPaymentStatus] = (0, import_react.useState)("ALL");
	const [showFiltersPanel, setShowFiltersPanel] = (0, import_react.useState)(false);
	const [page, setPage] = (0, import_react.useState)(1);
	const [modalOpen, setModalOpen] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (searchParams.get("add") === "1" && !isReadOnly) {
			setModalOpen(true);
			const next = new URLSearchParams(searchParams);
			next.delete("add");
			setSearchParams(next, { replace: true });
		}
	}, [
		isReadOnly,
		searchParams,
		setSearchParams
	]);
	const [downloadingId, setDownloadingId] = (0, import_react.useState)(null);
	const [pdfError, setPdfError] = (0, import_react.useState)(null);
	const [previewTarget, setPreviewTarget] = (0, import_react.useState)(null);
	const [whatsappTarget, setWhatsappTarget] = (0, import_react.useState)(null);
	const handleDownloadPdf = async (p) => {
		if (downloadingId) return;
		setDownloadingId(p._id);
		setPdfError(null);
		try {
			await financeApi.downloadPaymentReceiptPdf(p._id);
		} catch (err) {
			setPdfError(err instanceof ApiClientError ? err.message : t("finance:payments.page.pdfError"));
		} finally {
			setDownloadingId(null);
		}
	};
	(0, import_react.useEffect)(() => {
		const t = window.setTimeout(() => {
			setDebouncedSearch(search.trim());
			setPage(1);
		}, 250);
		return () => window.clearTimeout(t);
	}, [search]);
	const paymentsQuery = useQuery({
		queryKey: [
			"shop-payments",
			debouncedSearch,
			fromDate,
			toDate,
			paymentMethod,
			paymentStatus,
			page
		],
		queryFn: () => financeApi.listPayments({
			search: debouncedSearch || void 0,
			fromDate: fromDate || void 0,
			toDate: toDate || void 0,
			paymentMethod: paymentMethod === "ALL" ? void 0 : paymentMethod,
			paymentStatus: paymentStatus === "ALL" ? void 0 : paymentStatus,
			page,
			limit: 25
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("finance:payments.page.pageTitle"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-6",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:payments.page.heading")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600",
								children: t("finance:payments.page.subtitle")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setModalOpen(true),
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.page.recordPayment") })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-expanded": showFiltersPanel,
									onClick: () => setShowFiltersPanel((prev) => !prev),
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer",
									children: [showFiltersPanel ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.page.simplified.filtersAndExport") })]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "search",
								enterKeyHint: "search",
								value: search,
								onChange: (e) => setSearch(e.target.value),
								placeholder: t("finance:payments.page.filters.searchPlaceholder"),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 pl-9 pr-3 text-sm sm:text-xs focus:border-teal-700 focus:outline-none"
							})]
						}),
						showFiltersPanel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: fromDate,
									onChange: (e) => {
										setFromDate(e.target.value);
										setPage(1);
									},
									"aria-label": t("finance:payments.page.filters.fromDateAria"),
									className: "min-h-[42px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: toDate,
									onChange: (e) => {
										setToDate(e.target.value);
										setPage(1);
									},
									"aria-label": t("finance:payments.page.filters.toDateAria"),
									className: "min-h-[42px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: paymentMethod,
									onChange: (e) => {
										setPaymentMethod(e.target.value);
										setPage(1);
									},
									className: "min-h-[42px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "ALL",
											children: t("finance:payments.page.filters.allModes")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "CASH",
											children: t("common:paymentMethods.CASH")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "UPI",
											children: t("common:paymentMethods.UPI")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "BANK_TRANSFER",
											children: t("finance:payments.page.filters.bankShort")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "CHEQUE",
											children: t("common:paymentMethods.CHEQUE")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "OTHER",
											children: t("common:paymentMethods.OTHER")
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: paymentStatus,
									onChange: (e) => {
										setPaymentStatus(e.target.value);
										setPage(1);
									},
									className: "min-h-[42px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "ALL",
											children: t("finance:payments.page.filters.allStatus")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "POSTED",
											children: t("finance:payments.paymentStatus.POSTED")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "REVERSED",
											children: t("finance:payments.paymentStatus.REVERSED")
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void financeApi.exportPaymentsCsv({
										search: debouncedSearch || void 0,
										fromDate: fromDate || void 0,
										toDate: toDate || void 0,
										paymentMethod: paymentMethod === "ALL" ? void 0 : paymentMethod,
										paymentStatus: paymentStatus === "ALL" ? void 0 : paymentStatus
									}),
									className: "inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.page.exportCsv") })]
								})
							]
						}),
						paymentsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:payments.page.loading") }),
						pdfError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
							children: pdfError
						}),
						paymentsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
							children: paymentsQuery.error instanceof Error ? paymentsQuery.error.message : t("finance:payments.page.loadError")
						}),
						paymentsQuery.data && paymentsQuery.data.items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							title: t("finance:payments.page.empty.title"),
							description: t("finance:payments.page.empty.description")
						}),
						paymentsQuery.data && paymentsQuery.data.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-3 md:hidden",
								children: paymentsQuery.data.items.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 bg-white p-4 space-y-3 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: `/shop/payments/${p._id}`,
												className: "font-mono font-bold text-teal-700 hover:underline",
												children: p.paymentNumber
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-semibold text-slate-900 mt-0.5",
												children: p.customer?.fullName ?? t("finance:payments.page.table.customerFallback")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] text-slate-500",
												children: [
													p.paymentDate,
													" · ",
													formatPaymentMethodLabel(p.paymentMethod)
												]
											})
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-right",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono text-base font-bold text-slate-900 tabular-nums",
												children: formatPaiseToInr(p.amountPaise)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: p.paymentStatus === "POSTED" ? "font-semibold text-emerald-700" : "font-semibold text-slate-500",
												children: p.paymentStatus === "POSTED" ? t("finance:payments.paymentStatus.POSTED") : t("finance:payments.paymentStatus.REVERSED")
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setPreviewTarget({
													payment: p,
													autoPrint: false
												}),
												className: "inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-teal-200 bg-teal-50 px-2.5 text-xs font-semibold text-teal-800 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.page.actions.preview") })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: downloadingId === p._id,
												onClick: () => void handleDownloadPdf(p),
												className: "inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-teal-700 px-2.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: downloadingId === p._id ? t("finance:payments.page.actions.saving") : t("finance:payments.page.actions.pdf") })]
											}),
											p.paymentStatus === "POSTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setWhatsappTarget({
													type: "PAYMENT_RECEIPT",
													paymentId: p._id,
													titleHint: t("finance:payments.page.actions.shareHint", { number: p.paymentNumber })
												}),
												className: "inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.page.actions.whatsapp") })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: `/shop/payments/${p._id}`,
												className: "inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700",
												children: t("finance:payments.page.simplified.openReceipt")
											})
										]
									})]
								}, p._id))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hidden md:block overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "min-w-full divide-y divide-slate-200 text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-slate-50 text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("finance:payments.page.table.receiptNumber")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("finance:payments.page.table.date")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("finance:payments.page.table.customer")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("finance:payments.page.table.modeRef")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold text-right",
												children: t("finance:payments.page.table.amount")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold text-right",
												children: t("finance:payments.page.table.allocated")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold text-right",
												children: t("finance:payments.page.table.unapplied")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("finance:payments.page.table.status")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold text-right",
												children: t("finance:payments.page.table.receiptPdf")
											})
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: paymentsQuery.data.items.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "hover:bg-slate-50/70",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5 font-mono",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: `/shop/payments/${p._id}`,
														className: "font-semibold text-teal-700 hover:underline",
														children: p.paymentNumber
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5 font-mono tabular-nums text-slate-700",
													children: p.paymentDate
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3.5 py-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: `/shop/customers/${p.customerId}`,
														className: "font-semibold text-slate-900 hover:text-teal-700",
														children: p.customer?.fullName ?? t("finance:payments.page.table.customerFallback")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-mono text-[11px] text-slate-500",
														children: p.customer?.customerCode ?? ""
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3.5 py-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-800",
														children: formatPaymentMethodLabel(p.paymentMethod)
													}), p.referenceNumber && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-mono text-[11px] text-slate-500",
														children: p.referenceNumber
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900",
													children: formatPaiseToInr(p.amountPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700",
													children: formatPaiseToInr(p.allocatedAmountPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5 text-right font-mono tabular-nums text-sky-800",
													children: formatPaiseToInr(p.unappliedAmountPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: p.paymentStatus === "POSTED" ? "font-semibold text-emerald-700" : "font-semibold text-slate-500",
														children: p.paymentStatus === "POSTED" ? t("finance:payments.paymentStatus.POSTED") : t("finance:payments.paymentStatus.REVERSED")
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5 text-right",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "inline-flex items-center justify-end gap-1.5",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => setPreviewTarget({
																	payment: p,
																	autoPrint: false
																}),
																className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
																	className: "h-3.5 w-3.5",
																	"aria-hidden": "true"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.page.actions.preview") })]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: downloadingId === p._id,
																onClick: () => void handleDownloadPdf(p),
																"aria-label": t("finance:payments.page.actions.downloadAria", { number: p.paymentNumber }),
																className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
																	className: "h-3.5 w-3.5",
																	"aria-hidden": "true"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: downloadingId === p._id ? t("finance:payments.page.actions.saving") : t("finance:payments.page.actions.pdf") })]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => setPreviewTarget({
																	payment: p,
																	autoPrint: true
																}),
																"aria-label": t("finance:payments.page.actions.printAria", { number: p.paymentNumber }),
																className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, {
																	className: "h-3.5 w-3.5",
																	"aria-hidden": "true"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.page.actions.print") })]
															}),
															p.paymentStatus === "POSTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => setWhatsappTarget({
																	type: "PAYMENT_RECEIPT",
																	paymentId: p._id,
																	titleHint: t("finance:payments.page.actions.shareHint", { number: p.paymentNumber })
																}),
																"aria-label": t("finance:payments.page.actions.whatsappAria", { number: p.paymentNumber }),
																className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
																	className: "h-3.5 w-3.5",
																	"aria-hidden": "true"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.page.actions.whatsapp") })]
															})
														]
													})
												})
											]
										}, p._id))
									})]
								})
							}),
							paymentsQuery.data.pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between pt-2 text-xs text-slate-600",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "tabular-nums",
									children: t("finance:payments.page.pagination.summary", {
										page: paymentsQuery.data.pagination.page,
										totalPages: paymentsQuery.data.pagination.totalPages,
										count: paymentsQuery.data.pagination.total
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: page <= 1,
										onClick: () => setPage((p) => Math.max(1, p - 1)),
										className: "min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer",
										children: t("finance:payments.page.pagination.previous")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: page >= paymentsQuery.data.pagination.totalPages,
										onClick: () => setPage((p) => p + 1),
										className: "min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer",
										children: t("finance:payments.page.pagination.next")
									})]
								})]
							})
						] })
					]
				})
			}),
			modalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentFormModal, { onClose: () => setModalOpen(false) }),
			previewTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptPdfPreviewModal, {
				kind: "payment",
				recordId: previewTarget.payment._id,
				receiptNumber: previewTarget.payment.paymentNumber,
				customerName: previewTarget.payment.customer?.fullName ?? null,
				dateLabel: previewTarget.payment.paymentDate,
				autoPrint: previewTarget.autoPrint,
				onClose: () => setPreviewTarget(null)
			}),
			whatsappTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppShareModal, {
				target: whatsappTarget,
				onClose: () => setWhatsappTarget(null)
			})
		]
	});
}
export { PaymentsPage };
