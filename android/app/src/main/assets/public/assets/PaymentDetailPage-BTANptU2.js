import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Bt as ChevronUp, M as RotateCcw, R as Printer, Rt as CircleCheck, Tt as Download, Ut as ChevronDown, Z as MessageCircle, cn as require_react, f as TriangleAlert, gt as GitMerge, nn as ArrowLeft, t as X, xt as Eye } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { l as useParams, n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as financeApi } from "./financeApi-CW0ol4n2.js";
import { E as parseNonNegativeRupeesToPaise, m as formatPaymentMethodLabel, p as formatPaiseToInr, u as formatIstDate } from "./formatters-CO7nw2SC.js";
import { t as ReceiptPdfPreviewModal } from "./ReceiptPdfPreviewModal-BjW0Agcf.js";
import { t as WhatsAppShareModal } from "./WhatsAppShareModal-cJ5fEbUp.js";
// src/features/shop/finance/PaymentDetailPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function PaymentDetailPage() {
	const { t } = useTranslation(["finance", "common"]);
	const { id } = useParams();
	const { subscriptionState } = useAuth();
	const isReadOnly = Boolean(subscriptionState?.isReadOnly);
	const queryClient = useQueryClient();
	const [allocateOpen, setAllocateOpen] = (0, import_react.useState)(false);
	const [strategy, setStrategy] = (0, import_react.useState)("OLDEST_DUE_FIRST");
	const [manualAmounts, setManualAmounts] = (0, import_react.useState)({});
	const [unallocateOpen, setUnallocateOpen] = (0, import_react.useState)(false);
	const [unallocateReason, setUnallocateReason] = (0, import_react.useState)("");
	const [unallocateConfirm, setUnallocateConfirm] = (0, import_react.useState)(false);
	const [selectedAllocationIds, setSelectedAllocationIds] = (0, import_react.useState)([]);
	const [reverseOpen, setReverseOpen] = (0, import_react.useState)(false);
	const [reverseReason, setReverseReason] = (0, import_react.useState)("");
	const [reverseConfirm, setReverseConfirm] = (0, import_react.useState)(false);
	const [showAdvancedAccounting, setShowAdvancedAccounting] = (0, import_react.useState)(false);
	const [pdfDownloadingId, setPdfDownloadingId] = (0, import_react.useState)(null);
	const [receiptPreview, setReceiptPreview] = (0, import_react.useState)(null);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const [whatsappTarget, setWhatsappTarget] = (0, import_react.useState)(null);
	const detailQuery = useQuery({
		queryKey: ["payment-detail", id],
		queryFn: () => financeApi.getPaymentDetail(id),
		enabled: Boolean(id)
	});
	const invalidateAll = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: ["payment-detail", id] }),
			queryClient.invalidateQueries({ queryKey: ["shop-payments"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-invoices"] }),
			queryClient.invalidateQueries({ queryKey: ["invoice-detail"] }),
			queryClient.invalidateQueries({ queryKey: ["billing-summary"] }),
			queryClient.invalidateQueries({ queryKey: ["customer-account"] }),
			queryClient.invalidateQueries({ queryKey: ["customer-ledger"] }),
			queryClient.invalidateQueries({ queryKey: ["finance-reconciliation"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
			queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] })
		]);
	};
	const allocateMutation = useMutation({
		mutationFn: () => {
			let manualAllocations;
			if (strategy === "MANUAL") {
				manualAllocations = [];
				for (const ob of detailQuery.data?.customerAccount.obligations ?? []) {
					const parsed = parseNonNegativeRupeesToPaise(manualAmounts[ob.targetId] ?? "");
					if (!parsed.ok) throw new Error(parsed.error);
					if (parsed.paise > 0) manualAllocations.push({
						targetType: ob.targetType,
						targetId: ob.targetId,
						amountPaise: parsed.paise
					});
				}
			}
			return financeApi.allocatePayment(id, {
				allocationStrategy: strategy,
				manualAllocations,
				operationId: crypto.randomUUID()
			});
		},
		onSuccess: async (res) => {
			setAllocateOpen(false);
			setFeedback({
				type: "success",
				text: t("finance:payments.detail.feedback.allocated", {
					allocated: formatPaiseToInr(res.allocatedAmountPaise),
					remaining: formatPaiseToInr(res.remainingUnappliedPaise)
				})
			});
			await invalidateAll();
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				text: err instanceof ApiClientError || err instanceof Error ? err.message : t("finance:payments.detail.feedback.allocateError")
			});
			setAllocateOpen(false);
		}
	});
	const reverseMutation = useMutation({
		mutationFn: (expectedVersion) => financeApi.reversePayment(id, {
			expectedVersion,
			reason: reverseReason.trim(),
			confirm: true,
			operationId: crypto.randomUUID()
		}),
		onSuccess: async () => {
			setReverseOpen(false);
			setReverseReason("");
			setReverseConfirm(false);
			setFeedback({
				type: "success",
				text: t("finance:payments.detail.feedback.reversed")
			});
			await invalidateAll();
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("finance:payments.detail.feedback.reverseError")
			});
			setReverseOpen(false);
		}
	});
	const unallocateMutation = useMutation({
		mutationFn: (expectedVersion) => financeApi.unallocatePayment(id, {
			allocationIds: selectedAllocationIds.length > 0 ? selectedAllocationIds : void 0,
			reason: unallocateReason.trim(),
			expectedVersion,
			confirm: true,
			operationId: crypto.randomUUID()
		}),
		onSuccess: async (res) => {
			setUnallocateOpen(false);
			setUnallocateReason("");
			setUnallocateConfirm(false);
			setSelectedAllocationIds([]);
			setFeedback({
				type: "success",
				text: t("finance:payments.detail.feedback.unallocated", {
					count: res.unallocatedCount,
					amount: formatPaiseToInr(res.unallocatedAmountPaise)
				})
			});
			await invalidateAll();
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("finance:payments.detail.feedback.unallocateError")
			});
			setUnallocateOpen(false);
		}
	});
	const detail = detailQuery.data;
	const p = detail?.payment;
	const activeAllocations = (detail?.allocations ?? []).filter((al) => al.allocationStatus === "ACTIVE");
	const handleDownloadPdf = async (kind, recordId) => {
		if (pdfDownloadingId) return;
		setPdfDownloadingId(recordId);
		setFeedback(null);
		try {
			if (kind === "refund") await financeApi.downloadRefundReceiptPdf(recordId);
			else await financeApi.downloadPaymentReceiptPdf(recordId);
		} catch (err) {
			setFeedback({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("finance:payments.detail.feedback.pdfError")
			});
		} finally {
			setPdfDownloadingId(null);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: p?.paymentNumber ?? t("finance:payments.detail.pageTitleFallback"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-4xl space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/shop/payments",
							className: "inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-teal-700",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.detail.backLink") })]
						}), detail && p && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setReceiptPreview({
										kind: "payment",
										recordId: p._id,
										receiptNumber: p.paymentNumber,
										dateLabel: p.paymentDate,
										autoPrint: false
									}),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.detail.actions.previewReceipt") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: pdfDownloadingId === p._id,
									onClick: () => void handleDownloadPdf("payment", p._id),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: pdfDownloadingId === p._id ? t("finance:payments.detail.actions.downloading") : t("finance:payments.detail.actions.downloadPdf") })]
								}),
								p.paymentStatus === "POSTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setWhatsappTarget({
										type: "PAYMENT_RECEIPT",
										paymentId: p._id,
										titleHint: t("finance:payments.detail.actions.shareHint", { number: p.paymentNumber })
									}),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.detail.actions.shareWhatsapp") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setReceiptPreview({
										kind: "payment",
										recordId: p._id,
										receiptNumber: p.paymentNumber,
										dateLabel: p.paymentDate,
										autoPrint: true
									}),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.detail.actions.printA4") })]
								}),
								!isReadOnly && p.paymentStatus === "POSTED" && p.unappliedAmountPaise > 0 && detail.customerAccount.obligations.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										setStrategy("OLDEST_DUE_FIRST");
										setManualAmounts({});
										setAllocateOpen(true);
									},
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitMerge, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.detail.actions.allocateCredit") })]
								})
							]
						})]
					}),
					detail && p && !isReadOnly && p.paymentStatus === "POSTED" && (p.allocatedAmountPaise > 0 && activeAllocations.length > 0 || p.refundedAmountPaise === 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-white overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-expanded": showAdvancedAccounting,
							onClick: () => setShowAdvancedAccounting((prev) => !prev),
							className: "flex w-full min-h-[42px] items-center justify-between gap-2 px-4 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.detail.advancedControlsToggle") }), showAdvancedAccounting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
								className: "h-4 w-4 text-slate-500",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
								className: "h-4 w-4 text-slate-500",
								"aria-hidden": "true"
							})]
						}), showAdvancedAccounting && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3",
							children: [p.allocatedAmountPaise > 0 && activeAllocations.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setUnallocateReason("");
									setUnallocateConfirm(false);
									setSelectedAllocationIds([]);
									setUnallocateOpen(true);
								},
								className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.detail.actions.unallocate") })]
							}), p.refundedAmountPaise === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setReverseReason("");
									setReverseConfirm(false);
									setReverseOpen(true);
								},
								className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap shrink-0 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.detail.actions.reversePayment") })]
							})]
						})]
					}),
					feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-xl border p-3 text-xs flex items-center gap-2 ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`,
						children: [feedback.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: feedback.text })]
					}),
					detailQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:payments.detail.loading") }),
					detailQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
						children: detailQuery.error instanceof Error ? detailQuery.error.message : t("finance:payments.detail.loadError")
					}),
					detail && p && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						p.paymentStatus === "POSTED" && p.refundedAmountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600",
							children: t("finance:payments.detail.linkedRefundNote", { amount: formatPaiseToInr(p.refundedAmountPaise) })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-6 space-y-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-mono text-lg font-bold text-slate-900",
										children: p.paymentNumber
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-slate-600",
										children: [
											t("finance:payments.detail.customerPrefix"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: `/shop/customers/${p.customerId}`,
												className: "font-semibold text-teal-700 hover:underline",
												children: [
													detail.customer?.fullName ?? t("finance:payments.detail.customerFallback"),
													" ",
													"(",
													detail.customer?.customerCode ?? "",
													")"
												]
											})
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `font-semibold ${p.paymentStatus === "POSTED" ? "text-emerald-700" : "text-red-700"}`,
											children: t(`finance:payments.paymentStatus.${p.paymentStatus}`, { defaultValue: p.paymentStatus })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-slate-600 mt-0.5",
											children: t("finance:payments.detail.datePrefix", { date: p.paymentDate })
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-medium text-slate-500",
												children: t("finance:payments.detail.kpi.receiptAmount")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
												children: formatPaiseToInr(p.amountPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-medium text-slate-500",
												children: t("finance:payments.detail.kpi.allocated")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums",
												children: formatPaiseToInr(p.allocatedAmountPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-medium text-slate-500",
												children: t("finance:payments.detail.kpi.refunded")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums",
												children: formatPaiseToInr(p.refundedAmountPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-medium text-slate-500",
												children: t("finance:payments.detail.kpi.unappliedAdvance")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-sky-700 tabular-nums",
												children: formatPaiseToInr(p.unappliedAmountPaise)
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
									className: "grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs pt-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-500",
											children: t("finance:payments.detail.meta.paymentMethod")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "mt-0.5 font-semibold text-slate-900",
											children: formatPaymentMethodLabel(p.paymentMethod)
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-500",
											children: t("finance:payments.detail.meta.referenceNumber")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "mt-0.5 font-mono text-slate-900",
											children: p.referenceNumber || "—"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-500",
											children: t("finance:payments.detail.meta.notes")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "mt-0.5 text-slate-700",
											children: p.notes || "—"
										})] })
									]
								}),
								p.paymentStatus === "REVERSED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900",
									children: t("finance:payments.detail.reversedBanner", {
										reason: p.reversalReason || t("finance:payments.detail.reversedFallback"),
										date: formatIstDate(p.reversedAt, true)
									})
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-slate-900",
								children: t("finance:payments.detail.allocations.heading", { count: detail.allocations.length })
							}), detail.allocations.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("finance:payments.detail.allocations.empty")
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "min-w-full divide-y divide-slate-200 text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-slate-50 text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:payments.detail.allocations.date")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:payments.detail.allocations.appliedTo")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold text-right",
												children: t("finance:payments.detail.allocations.amount")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:payments.detail.allocations.status")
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
												children: al.targetType === "INVOICE" && al.invoice ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
													to: `/shop/invoices/${al.targetId}`,
													className: "font-mono font-semibold text-teal-700 hover:underline",
													children: [
														al.invoice.invoiceNumber ?? al.targetId,
														" (",
														al.invoice.billingMonth,
														")"
													]
												}) : t(`finance:payments.targetTypes.${al.targetType}`, { defaultValue: al.targetType.replace(/_/g, " ") })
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
						detail.refunds.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-slate-900",
								children: t("finance:payments.detail.refunds.heading", { count: detail.refunds.length })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2 text-xs",
								children: detail.refunds.map((rf) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold text-slate-900",
										children: rf.refundNumber
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-600",
										children: [
											" ",
											"· ",
											formatPaymentMethodLabel(rf.refundMethod),
											" · ",
											rf.reason
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono font-semibold tabular-nums text-slate-900",
												children: [
													rf.refundDate,
													" · ",
													formatPaiseToInr(rf.amountPaise)
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setReceiptPreview({
													kind: "refund",
													recordId: rf._id,
													receiptNumber: rf.refundNumber,
													dateLabel: rf.refundDate,
													autoPrint: false
												}),
												className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.detail.refunds.viewReceipt") })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: pdfDownloadingId === rf._id,
												onClick: () => void handleDownloadPdf("refund", rf._id),
												className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: pdfDownloadingId === rf._id ? t("finance:payments.detail.refunds.saving") : t("finance:payments.detail.refunds.pdf") })]
											}),
											rf.refundStatus === "POSTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setWhatsappTarget({
													type: "REFUND_RECEIPT",
													refundId: rf._id,
													titleHint: t("finance:payments.detail.actions.shareHint", { number: rf.refundNumber })
												}),
												"aria-label": t("finance:payments.detail.refunds.whatsappAria", { number: rf.refundNumber }),
												className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.detail.refunds.whatsapp") })]
											})
										]
									})]
								}, rf._id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-slate-900",
								children: t("finance:payments.detail.auditTrail")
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
			allocateOpen && detail && p && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						allocateMutation.mutate();
					},
					className: "w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:payments.detail.allocateModal.title", { amount: formatPaiseToInr(p.unappliedAmountPaise) })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAllocateOpen(false),
								className: "p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:payments.detail.allocateModal.strategyLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: strategy,
							onChange: (e) => setStrategy(e.target.value),
							className: "w-full min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "OLDEST_DUE_FIRST",
								children: t("finance:payments.detail.allocateModal.strategyAuto")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "MANUAL",
								children: t("finance:payments.detail.allocateModal.strategyManual")
							})]
						})] }),
						strategy === "MANUAL" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2",
							children: detail.customerAccount.obligations.map((ob) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900",
									children: ob.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-mono text-slate-500",
									children: t("finance:payments.detail.allocateModal.openAmount", { amount: formatPaiseToInr(ob.remainingAmountPaise) })
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									inputMode: "decimal",
									placeholder: "0.00",
									value: manualAmounts[ob.targetId] ?? "",
									onChange: (e) => setManualAmounts((prev) => ({
										...prev,
										[ob.targetId]: e.target.value
									})),
									className: "w-28 min-h-[36px] rounded-lg border border-slate-300 px-2.5 text-right font-mono text-xs"
								})]
							}, `${ob.targetType}-${ob.targetId}`))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAllocateOpen(false),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: allocateMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: allocateMutation.isPending ? t("finance:payments.detail.allocateModal.submitting") : t("finance:payments.detail.allocateModal.submit")
							})]
						})
					]
				})
			}),
			reverseOpen && p && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						if (!reverseConfirm) return;
						reverseMutation.mutate(p.version);
					},
					className: "w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:payments.detail.reverseModal.title", { number: p.paymentNumber })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setReverseOpen(false),
								className: "p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("finance:payments.detail.reverseModal.description")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:payments.detail.reverseModal.reasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							minLength: 3,
							maxLength: 300,
							value: reverseReason,
							onChange: (e) => setReverseReason(e.target.value),
							placeholder: t("finance:payments.detail.reverseModal.reasonPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-2 text-xs text-slate-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: reverseConfirm,
								onChange: (e) => setReverseConfirm(e.target.checked),
								className: "mt-0.5 h-4 w-4 accent-red-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.detail.reverseModal.confirmLabel") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setReverseOpen(false),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: !reverseConfirm || reverseReason.trim().length < 3 || reverseMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer",
								children: reverseMutation.isPending ? t("finance:payments.detail.reverseModal.submitting") : t("finance:payments.detail.reverseModal.submit")
							})]
						})
					]
				})
			}),
			unallocateOpen && p && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						if (!unallocateConfirm) return;
						unallocateMutation.mutate(p.version);
					},
					className: "w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:payments.detail.unallocateModal.title", { number: p.paymentNumber })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setUnallocateOpen(false),
								className: "p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("finance:payments.detail.unallocateModal.description")
						}),
						activeAllocations.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5 rounded-xl border border-slate-200 p-3 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold text-slate-800",
								children: t("finance:payments.detail.unallocateModal.selectPrompt")
							}), activeAllocations.map((al) => {
								const checked = selectedAllocationIds.includes(al._id);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center justify-between gap-2 py-1 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked,
											onChange: (e) => setSelectedAllocationIds((prev) => e.target.checked ? [...prev, al._id] : prev.filter((x) => x !== al._id)),
											className: "h-4 w-4 accent-teal-700"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: al.targetType === "INVOICE" && al.invoice ? `${al.invoice.invoiceNumber ?? al.targetId} (${al.invoice.billingMonth})` : t(`finance:payments.targetTypes.${al.targetType}`, { defaultValue: al.targetType.replace(/_/g, " ") }) })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold tabular-nums",
										children: formatPaiseToInr(al.allocatedAmountPaise)
									})]
								}, al._id);
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:payments.detail.unallocateModal.reasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							minLength: 3,
							maxLength: 300,
							value: unallocateReason,
							onChange: (e) => setUnallocateReason(e.target.value),
							placeholder: t("finance:payments.detail.unallocateModal.reasonPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-2 text-xs text-slate-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: unallocateConfirm,
								onChange: (e) => setUnallocateConfirm(e.target.checked),
								className: "mt-0.5 h-4 w-4 accent-amber-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.detail.unallocateModal.confirmLabel", { scope: selectedAllocationIds.length > 0 ? t("finance:payments.detail.unallocateModal.scopeSelected", { count: selectedAllocationIds.length }) : t("finance:payments.detail.unallocateModal.scopeAll") }) })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setUnallocateOpen(false),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: !unallocateConfirm || unallocateReason.trim().length < 3 || unallocateMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-amber-700 px-4 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50 cursor-pointer",
								children: unallocateMutation.isPending ? t("finance:payments.detail.unallocateModal.submitting") : t("finance:payments.detail.unallocateModal.submit")
							})]
						})
					]
				})
			}),
			receiptPreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptPdfPreviewModal, {
				kind: receiptPreview.kind,
				recordId: receiptPreview.recordId,
				receiptNumber: receiptPreview.receiptNumber,
				customerName: detail?.customer?.fullName ?? null,
				dateLabel: receiptPreview.dateLabel,
				autoPrint: receiptPreview.autoPrint,
				onClose: () => setReceiptPreview(null)
			}),
			whatsappTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppShareModal, {
				target: whatsappTarget,
				onClose: () => setWhatsappTarget(null)
			})
		]
	});
}
export { PaymentDetailPage };
