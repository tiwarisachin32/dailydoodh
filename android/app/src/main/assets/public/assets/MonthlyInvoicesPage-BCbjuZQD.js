import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Bt as ChevronUp, P as RefreshCw, R as Printer, Rt as CircleCheck, Tt as Download, Ut as ChevronDown, Z as MessageCircle, bt as FilePlus2, cn as require_react, f as TriangleAlert, j as Search, nt as LockOpen, on as Archive, ot as Layers, t as X, tt as Lock, v as Sparkles, vt as FileText, xt as Eye } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as financeApi } from "./financeApi-CW0ol4n2.js";
import { C as getTodayIstIsoDate, S as getPreviousIstMonth, p as formatPaiseToInr, u as formatIstDate } from "./formatters-CO7nw2SC.js";
import { n as routeApi, t as shopEmployeeApi } from "./shopEmployeeApi-CTuiSdWQ.js";
import { t as InvoicePdfPreviewModal } from "./InvoicePdfPreviewModal-BSqbAxNm.js";
import { t as InvoicePreviewModal } from "./InvoicePreviewModal-fBPdVUts.js";
import { t as WhatsAppShareModal } from "./WhatsAppShareModal-cJ5fEbUp.js";
// src/features/shop/finance/BulkInvoiceGenerationModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function BulkInvoiceGenerationModal({ billingMonth, eligibleCount, unbilledAmountPaise, blockedCount, onClose }) {
	const { t } = useTranslation(["finance", "common"]);
	const queryClient = useQueryClient();
	const [operationId, setOperationId] = (0, import_react.useState)(() => crypto.randomUUID());
	const [month, setMonth] = (0, import_react.useState)(billingMonth);
	const [routeId, setRouteId] = (0, import_react.useState)("");
	const [employeeId, setEmployeeId] = (0, import_react.useState)("");
	const [includePreCutover, setIncludePreCutover] = (0, import_react.useState)(false);
	const [dueDate, setDueDate] = (0, import_react.useState)("");
	const [showAdvancedFilters, setShowAdvancedFilters] = (0, import_react.useState)(false);
	const [jobResult, setJobResult] = (0, import_react.useState)(null);
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const routesQuery = useQuery({
		queryKey: ["shop-routes", "ACTIVE"],
		queryFn: () => routeApi.list("ACTIVE")
	});
	const employeesQuery = useQuery({
		queryKey: ["shop-employees", "ACTIVE"],
		queryFn: () => shopEmployeeApi.list({
			status: "ACTIVE",
			limit: 100
		})
	});
	const startMutation = useMutation({
		mutationFn: () => financeApi.startBulkBillingJob({
			billingMonth: month,
			routeId: routeId || null,
			assignedEmployeeId: employeeId || null,
			includePreCutoverDeliveries: includePreCutover,
			issueDate: getTodayIstIsoDate(),
			dueDate: dueDate.trim() || void 0,
			operationId
		}),
		onSuccess: async (job) => {
			setErrorMsg(null);
			setJobResult(job);
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["billing-summary"] }),
				queryClient.invalidateQueries({ queryKey: ["billing-completeness"] }),
				queryClient.invalidateQueries({ queryKey: ["bulk-billing-jobs"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-invoices"] }),
				queryClient.invalidateQueries({ queryKey: ["invoices"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-reconciliation"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] })
			]);
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("finance:invoices.bulkModal.runError"));
		}
	});
	const retryMutation = useMutation({
		mutationFn: (jobId) => financeApi.retryBulkBillingJob(jobId),
		onSuccess: async (job) => {
			setErrorMsg(null);
			setJobResult(job);
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["billing-summary"] }),
				queryClient.invalidateQueries({ queryKey: ["billing-completeness"] }),
				queryClient.invalidateQueries({ queryKey: ["bulk-billing-jobs"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-invoices"] }),
				queryClient.invalidateQueries({ queryKey: ["invoices"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-reconciliation"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] })
			]);
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("finance:invoices.bulkModal.retryError"));
		}
	});
	const handleSubmit = (e) => {
		e.preventDefault();
		setErrorMsg(null);
		startMutation.mutate();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "bulk-billing-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					id: "bulk-billing-title",
					className: "text-base font-semibold text-slate-900",
					children: t("finance:invoices.bulkModal.title")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500",
					children: t("finance:invoices.bulkModal.subtitle")
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": t("common:actions.close"),
					className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-5 space-y-4",
				children: [errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
					children: errorMsg
				}), !jobResult ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "space-y-4",
					children: [
						(typeof eligibleCount === "number" || typeof blockedCount === "number") && month === billingMonth && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-slate-900",
									children: t("finance:invoices.bulkModal.previewSummaryTitle", { month })
								}), typeof unbilledAmountPaise === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono font-bold text-teal-800 tabular-nums",
									children: formatPaiseToInr(unbilledAmountPaise)
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-slate-600 tabular-nums",
								children: t("finance:invoices.bulkModal.previewSummaryCounts", {
									eligible: eligibleCount ?? 0,
									blocked: blockedCount ?? 0
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:invoices.bulkModal.completedMonthLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "month",
							required: true,
							value: month,
							onChange: (e) => setMonth(e.target.value),
							className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 overflow-hidden",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-expanded": showAdvancedFilters,
								onClick: () => setShowAdvancedFilters((prev) => !prev),
								className: "flex w-full min-h-[44px] items-center justify-between gap-2 px-3.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.bulkModal.advancedFiltersToggle") }), showAdvancedFilters ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
									className: "h-4 w-4 text-slate-500",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
									className: "h-4 w-4 text-slate-500",
									"aria-hidden": "true"
								})]
							}), showAdvancedFilters && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-t border-slate-100 p-3.5 space-y-3 bg-slate-50/50",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("finance:invoices.bulkModal.dueDateLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										min: getTodayIstIsoDate(),
										value: dueDate,
										onChange: (e) => setDueDate(e.target.value),
										className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("finance:invoices.bulkModal.filterRouteLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: routeId,
											onChange: (e) => setRouteId(e.target.value),
											className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: t("finance:invoices.bulkModal.allRoutes")
											}), (routesQuery.data ?? []).map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: r._id,
												children: [
													r.routeCode,
													" · ",
													r.routeName
												]
											}, r._id))]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("finance:invoices.bulkModal.filterEmployeeLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: employeeId,
											onChange: (e) => setEmployeeId(e.target.value),
											className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: t("finance:invoices.bulkModal.allEmployees")
											}), (employeesQuery.data?.items ?? []).map((emp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: emp._id,
												children: [
													emp.employeeCode,
													" · ",
													emp.fullName
												]
											}, emp._id))]
										})] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: includePreCutover,
											onChange: (e) => setIncludePreCutover(e.target.checked),
											className: "h-4 w-4 rounded accent-teal-700"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.bulkModal.includePreCutover") })]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 border-t border-slate-100 pt-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onClose,
								className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: startMutation.isPending,
								className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: startMutation.isPending ? t("finance:invoices.bulkModal.generating") : t("finance:invoices.bulkModal.runBulkBilling") })]
							})]
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl bg-slate-50 p-4 space-y-2 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono font-bold text-slate-900",
									children: [
										jobResult.jobNumber,
										" · ",
										jobResult.billingMonth
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-teal-800",
									children: t(`finance:invoices.jobStatus.${jobResult.status}`, { defaultValue: jobResult.status })
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 font-mono tabular-nums",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500 block",
										children: t("finance:invoices.bulkModal.stats.generated")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-emerald-700",
										children: jobResult.generatedCount
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500 block",
										children: t("finance:invoices.bulkModal.stats.alreadyBilled")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: jobResult.alreadyGeneratedCount })] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500 block",
										children: t("finance:invoices.bulkModal.stats.skipped")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: jobResult.skippedCount })] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500 block",
										children: t("finance:invoices.bulkModal.stats.failedBlocked")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-red-700",
										children: jobResult.failedCount
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500 block",
										children: t("finance:invoices.bulkModal.stats.remaining")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-amber-700",
										children: jobResult.remainingCount
									})] })
								]
							})]
						}),
						jobResult.items && jobResult.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "max-h-64 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs",
							children: jobResult.items.map((it) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-3 px-3.5 py-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-semibold text-slate-900 truncate",
										children: [
											it.customerCode,
											" · ",
											it.customerName
										]
									}), it.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-600",
										children: it.reason
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-right shrink-0 font-mono tabular-nums",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-800 block",
										children: t(`finance:invoices.jobItemStatus.${it.status}`, { defaultValue: it.status })
									}), it.invoiceNumber && (it.invoiceId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: `/shop/invoices/${it.invoiceId}`,
										onClick: onClose,
										className: "text-[11px] font-semibold text-teal-700 hover:underline",
										children: [it.invoiceNumber, typeof it.invoiceTotalPaise === "number" ? ` (${formatPaiseToInr(it.invoiceTotalPaise)})` : ""]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[11px] text-teal-700",
										children: [it.invoiceNumber, typeof it.invoiceTotalPaise === "number" ? ` (${formatPaiseToInr(it.invoiceTotalPaise)})` : ""]
									}))]
								})]
							}, it.customerId))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2 pt-2",
							children: [(jobResult.remainingCount > 0 || jobResult.failedCount > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: retryMutation.isPending,
								onClick: () => retryMutation.mutate(jobResult._id),
								className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: retryMutation.isPending ? t("finance:invoices.bulkModal.processing") : jobResult.remainingCount > 0 ? t("finance:invoices.bulkModal.resumeRemaining", { count: jobResult.remainingCount }) : t("finance:invoices.bulkModal.retryFailed") })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "ml-auto flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setJobResult(null);
										setOperationId(crypto.randomUUID());
									},
									className: "min-h-[40px] rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer",
									children: t("finance:invoices.bulkModal.newBatch")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: onClose,
									className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
									children: t("common:actions.done")
								})]
							})]
						})
					]
				})]
			})]
		})
	});
}
// src/features/shop/finance/MonthlyInvoicesPage.tsx
function formatEligibilityLabel(status, t) {
	switch (status) {
		case "READY": return {
			label: t("finance:invoices.eligibility.READY"),
			className: "text-emerald-700 font-semibold"
		};
		case "ALREADY_INVOICED": return {
			label: t("finance:invoices.eligibility.ALREADY_INVOICED"),
			className: "text-sky-700 font-semibold"
		};
		case "SUPPLEMENTAL_CANDIDATE": return {
			label: t("finance:invoices.eligibility.SUPPLEMENTAL_CANDIDATE"),
			className: "text-amber-700 font-semibold"
		};
		case "BLOCKED_PENDING": return {
			label: t("finance:invoices.eligibility.BLOCKED_PENDING"),
			className: "text-red-700 font-semibold"
		};
		case "BLOCKED_UNRESOLVED_RATE": return {
			label: t("finance:invoices.eligibility.BLOCKED_UNRESOLVED_RATE"),
			className: "text-red-700 font-semibold"
		};
		default: return {
			label: t("finance:invoices.eligibility.DEFAULT"),
			className: "text-slate-500"
		};
	}
}
function MonthlyInvoicesPage() {
	const { t } = useTranslation(["finance", "common"]);
	const { subscriptionState } = useAuth();
	const isReadOnly = Boolean(subscriptionState?.isReadOnly);
	const queryClient = useQueryClient();
	const [billingMonth, setBillingMonth] = (0, import_react.useState)(getPreviousIstMonth());
	const [readinessSearch, setReadinessSearch] = (0, import_react.useState)("");
	const [readinessFilter, setReadinessFilter] = (0, import_react.useState)("ALL");
	const [invoiceSearch, setInvoiceSearch] = (0, import_react.useState)("");
	const [debouncedInvSearch, setDebouncedInvSearch] = (0, import_react.useState)("");
	const [filterMonthOnly, setFilterMonthOnly] = (0, import_react.useState)(true);
	const [invoiceStatusFilter, setInvoiceStatusFilter] = (0, import_react.useState)("ALL");
	const [paymentStatusFilter, setPaymentStatusFilter] = (0, import_react.useState)("ALL");
	const [overdueOnly, setOverdueOnly] = (0, import_react.useState)(false);
	const [page, setPage] = (0, import_react.useState)(1);
	const [previewTarget, setPreviewTarget] = (0, import_react.useState)(null);
	const [bulkOpen, setBulkOpen] = (0, import_react.useState)(false);
	const [closeModalOpen, setCloseModalOpen] = (0, import_react.useState)(false);
	const [closeConfirm, setCloseConfirm] = (0, import_react.useState)(false);
	const [closeNotes, setCloseNotes] = (0, import_react.useState)("");
	const [reopenModalOpen, setReopenModalOpen] = (0, import_react.useState)(false);
	const [reopenReason, setReopenReason] = (0, import_react.useState)("");
	const [periodFeedback, setPeriodFeedback] = (0, import_react.useState)(null);
	const [pdfModalTarget, setPdfModalTarget] = (0, import_react.useState)(null);
	const [downloadingPdfId, setDownloadingPdfId] = (0, import_react.useState)(null);
	const [pdfError, setPdfError] = (0, import_react.useState)(null);
	const [whatsappTarget, setWhatsappTarget] = (0, import_react.useState)(null);
	const [selectedInvoiceIds, setSelectedInvoiceIds] = (0, import_react.useState)([]);
	const [isSelectingFiltered, setIsSelectingFiltered] = (0, import_react.useState)(false);
	const [bulkSelectionNotice, setBulkSelectionNotice] = (0, import_react.useState)(null);
	const [bulkDownloadFormatInFlight, setBulkDownloadFormatInFlight] = (0, import_react.useState)(null);
	const [bulkDownloadFeedback, setBulkDownloadFeedback] = (0, import_react.useState)(null);
	const bulkDownloadAbortRef = (0, import_react.useRef)(null);
	const [showAdvancedBillingTools, setShowAdvancedBillingTools] = (0, import_react.useState)(false);
	const [showReadinessTable, setShowReadinessTable] = (0, import_react.useState)(false);
	const [showBulkDownloadTools, setShowBulkDownloadTools] = (0, import_react.useState)(false);
	const handleDownloadInvoicePdf = async (invoiceId, invoiceNumber) => {
		if (downloadingPdfId) return;
		setDownloadingPdfId(invoiceId);
		setPdfError(null);
		try {
			await financeApi.downloadInvoicePdf(invoiceId);
		} catch (err) {
			setPdfError({
				invoiceId,
				invoiceNumber,
				message: err instanceof ApiClientError ? err.message : t("finance:invoices.monthly.feedback.pdfDownloadError")
			});
		} finally {
			setDownloadingPdfId(null);
		}
	};
	(0, import_react.useEffect)(() => {
		return () => {
			bulkDownloadAbortRef.current?.abort();
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const t = window.setTimeout(() => {
			setDebouncedInvSearch(invoiceSearch.trim());
			setPage(1);
		}, 250);
		return () => window.clearTimeout(t);
	}, [invoiceSearch]);
	const summaryQuery = useQuery({
		queryKey: ["billing-summary", billingMonth],
		queryFn: () => financeApi.getBillingSummary(billingMonth)
	});
	const completenessQuery = useQuery({
		queryKey: ["billing-completeness", billingMonth],
		queryFn: () => financeApi.getBillingCompleteness(billingMonth)
	});
	const bulkJobsQuery = useQuery({
		queryKey: ["bulk-billing-jobs", billingMonth],
		queryFn: () => financeApi.listBulkBillingJobs(billingMonth)
	});
	const invoicesQuery = useQuery({
		queryKey: [
			"shop-invoices",
			filterMonthOnly ? billingMonth : "ALL",
			invoiceStatusFilter,
			paymentStatusFilter,
			overdueOnly,
			debouncedInvSearch,
			page
		],
		queryFn: () => financeApi.listInvoices({
			billingMonth: filterMonthOnly ? billingMonth : void 0,
			invoiceStatus: invoiceStatusFilter === "ALL" ? void 0 : invoiceStatusFilter,
			paymentStatus: paymentStatusFilter === "ALL" ? void 0 : paymentStatusFilter,
			overdueOnly: overdueOnly || void 0,
			search: debouncedInvSearch || void 0,
			page,
			limit: 25
		})
	});
	const refreshBillingData = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: ["billing-summary"] }),
			queryClient.invalidateQueries({ queryKey: ["billing-completeness"] }),
			queryClient.invalidateQueries({ queryKey: ["bulk-billing-jobs"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-invoices"] }),
			queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] }),
			queryClient.invalidateQueries({ queryKey: ["finance-reconciliation"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] })
		]);
	};
	const closePeriodMutation = useMutation({
		mutationFn: () => financeApi.closeBillingPeriod(billingMonth, {
			notes: closeNotes.trim() || null,
			confirm: true
		}),
		onSuccess: async () => {
			setCloseModalOpen(false);
			setCloseConfirm(false);
			setCloseNotes("");
			setPeriodFeedback({
				type: "success",
				text: t("finance:invoices.monthly.feedback.periodClosed", { month: billingMonth })
			});
			await refreshBillingData();
		},
		onError: (err) => {
			setPeriodFeedback({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("finance:invoices.monthly.feedback.periodCloseError")
			});
			setCloseModalOpen(false);
		}
	});
	const reopenPeriodMutation = useMutation({
		mutationFn: (expectedVersion) => financeApi.reopenBillingPeriod(billingMonth, {
			reason: reopenReason.trim(),
			expectedVersion
		}),
		onSuccess: async () => {
			setReopenModalOpen(false);
			setReopenReason("");
			setPeriodFeedback({
				type: "success",
				text: t("finance:invoices.monthly.feedback.periodReopened", { month: billingMonth })
			});
			await refreshBillingData();
		},
		onError: (err) => {
			setPeriodFeedback({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("finance:invoices.monthly.feedback.periodReopenError")
			});
			setReopenModalOpen(false);
		}
	});
	const retryJobMutation = useMutation({
		mutationFn: (jobId) => financeApi.retryBulkBillingJob(jobId),
		onSuccess: async (job) => {
			setPeriodFeedback({
				type: "success",
				text: t("finance:invoices.monthly.feedback.batchRetried", {
					jobNumber: job.jobNumber,
					generated: job.generatedCount,
					failed: job.failedCount
				})
			});
			await refreshBillingData();
		},
		onError: (err) => {
			setPeriodFeedback({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("finance:invoices.monthly.feedback.batchRetryError")
			});
		}
	});
	const summary = summaryQuery.data;
	const periodStatus = summary?.billingPeriod?.status ?? "OPEN";
	const isPeriodClosed = periodStatus === "CLOSED";
	const filteredCustomers = (summary?.customers ?? []).filter((c) => {
		if (readinessFilter !== "ALL" && c.eligibilityStatus !== readinessFilter) return false;
		if (readinessSearch.trim()) {
			const q = readinessSearch.trim().toLowerCase();
			return String(c.fullName ?? "").toLowerCase().includes(q) || String(c.customerCode ?? "").toLowerCase().includes(q) || String(c.mobile ?? "").includes(q);
		}
		return true;
	});
	const bulkDownloadLimit = invoicesQuery.data?.bulkDownloadLimit ?? 25;
	const pageInvoiceIds = (invoicesQuery.data?.items ?? []).map((inv) => inv._id);
	const selectedIdSet = new Set(selectedInvoiceIds);
	const allPageSelected = pageInvoiceIds.length > 0 && pageInvoiceIds.every((id) => selectedIdSet.has(id));
	const somePageSelected = pageInvoiceIds.some((id) => selectedIdSet.has(id));
	const exceedsBulkLimit = selectedInvoiceIds.length > bulkDownloadLimit;
	const handleToggleInvoiceSelection = (invoiceId) => {
		setBulkSelectionNotice(null);
		setBulkDownloadFeedback(null);
		setSelectedInvoiceIds((prev) => prev.includes(invoiceId) ? prev.filter((id) => id !== invoiceId) : [...prev, invoiceId]);
	};
	const handleToggleSelectPage = () => {
		if (pageInvoiceIds.length === 0) return;
		setBulkSelectionNotice(null);
		setBulkDownloadFeedback(null);
		setSelectedInvoiceIds((prev) => {
			if (allPageSelected) {
				const pageSet = new Set(pageInvoiceIds);
				return prev.filter((id) => !pageSet.has(id));
			}
			const next = [...prev];
			const existing = new Set(prev);
			for (const id of pageInvoiceIds) if (!existing.has(id)) {
				existing.add(id);
				next.push(id);
			}
			return next;
		});
	};
	const handleSelectAllFiltered = async () => {
		if (isSelectingFiltered || bulkDownloadFormatInFlight) return;
		setIsSelectingFiltered(true);
		setBulkDownloadFeedback(null);
		try {
			const res = await financeApi.listInvoices({
				billingMonth: filterMonthOnly ? billingMonth : void 0,
				invoiceStatus: invoiceStatusFilter === "ALL" ? void 0 : invoiceStatusFilter,
				paymentStatus: paymentStatusFilter === "ALL" ? void 0 : paymentStatusFilter,
				overdueOnly: overdueOnly || void 0,
				search: debouncedInvSearch || void 0,
				page: 1,
				limit: bulkDownloadLimit
			});
			const ids = res.items.map((inv) => inv._id);
			setSelectedInvoiceIds(ids);
			if (ids.length === 0) setBulkSelectionNotice(t("finance:invoices.monthly.ledger.bulkDownload.noMatchingNotice"));
			else if (res.pagination.total > bulkDownloadLimit) setBulkSelectionNotice(t("finance:invoices.monthly.ledger.bulkDownload.partialSelectedNotice", {
				selected: ids.length,
				total: res.pagination.total,
				limit: bulkDownloadLimit
			}));
			else setBulkSelectionNotice(t("finance:invoices.monthly.ledger.bulkDownload.allSelectedNotice", { count: ids.length }));
		} catch (err) {
			setBulkDownloadFeedback({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("finance:invoices.monthly.ledger.bulkDownload.selectFilteredError")
			});
		} finally {
			setIsSelectingFiltered(false);
		}
	};
	const handleClearSelection = () => {
		setSelectedInvoiceIds([]);
		setBulkSelectionNotice(null);
		setBulkDownloadFeedback(null);
	};
	const handleTrimSelectionToLimit = () => {
		setSelectedInvoiceIds((prev) => prev.slice(0, bulkDownloadLimit));
		setBulkSelectionNotice(t("finance:invoices.monthly.ledger.bulkDownload.trimmedNotice", { limit: bulkDownloadLimit }));
	};
	const handleStartBulkDownload = async (format) => {
		if (bulkDownloadFormatInFlight || selectedInvoiceIds.length === 0 || exceedsBulkLimit) return;
		bulkDownloadAbortRef.current?.abort();
		const controller = new AbortController();
		bulkDownloadAbortRef.current = controller;
		setBulkDownloadFormatInFlight(format);
		setBulkDownloadFeedback(null);
		try {
			const { filename } = await financeApi.downloadBulkInvoices({
				invoiceIds: selectedInvoiceIds,
				format
			}, { signal: controller.signal });
			setBulkDownloadFeedback({
				type: "success",
				text: t("finance:invoices.monthly.ledger.bulkDownload.downloadedSuccess", {
					filename,
					count: selectedInvoiceIds.length
				})
			});
		} catch (err) {
			if (controller.signal.aborted || err instanceof DOMException && err.name === "AbortError" || err instanceof Error && err.name === "AbortError") setBulkDownloadFeedback({
				type: "info",
				text: t("finance:invoices.monthly.ledger.bulkDownload.cancelledNotice")
			});
			else setBulkDownloadFeedback({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("finance:invoices.monthly.ledger.bulkDownload.downloadError")
			});
		} finally {
			if (bulkDownloadAbortRef.current === controller) bulkDownloadAbortRef.current = null;
			setBulkDownloadFormatInFlight(null);
		}
	};
	const handleCancelBulkDownload = () => {
		bulkDownloadAbortRef.current?.abort();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("finance:invoices.monthly.pageTitle"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "text-base font-semibold text-slate-900",
									children: t("finance:invoices.monthly.simplified.guidedTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-600 mt-0.5",
									children: t("finance:invoices.monthly.simplified.guidedSubtitle")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-expanded": showAdvancedBillingTools,
									onClick: () => setShowAdvancedBillingTools((prev) => !prev),
									className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer",
									children: [showAdvancedBillingTools ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAdvancedBillingTools ? t("finance:invoices.monthly.simplified.advancedPeriodHide") : t("finance:invoices.monthly.simplified.advancedPeriodShow") })]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-4 lg:grid-cols-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 font-mono text-xs font-bold text-white",
													children: "1"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-semibold text-slate-900",
													children: t("finance:invoices.monthly.simplified.step1Title")
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												htmlFor: "billing-month-input",
												className: "block text-xs font-medium text-slate-600 mb-1",
												children: t("finance:invoices.monthly.controls.billingMonthLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												id: "billing-month-input",
												type: "month",
												value: billingMonth,
												onChange: (e) => {
													if (e.target.value) {
														setBillingMonth(e.target.value);
														setPeriodFeedback(null);
													}
												},
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-1.5 font-mono text-sm bg-white"
											})] }),
											summary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono tabular-nums",
														children: t("finance:invoices.monthly.controls.dateRangeSummary", {
															start: summary.periodStartDate,
															end: summary.periodEndDate,
															days: summary.daysInMonth
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: isPeriodClosed ? "font-semibold text-amber-800" : "font-semibold text-emerald-700",
														children: t("finance:invoices.monthly.controls.periodStatusPrefix", { status: t(`finance:invoices.periodStatus.${periodStatus}`, { defaultValue: periodStatus }) })
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: summary.isMonthCompleted ? "font-medium text-teal-800" : "font-medium text-slate-600",
														children: summary.isMonthCompleted ? t("finance:invoices.monthly.controls.monthCompleted") : t("finance:invoices.monthly.controls.monthInProgress")
													})
												]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 font-mono text-xs font-bold text-white",
												children: "2"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-semibold text-slate-900",
												children: t("finance:invoices.monthly.simplified.step2Title")
											})]
										}), summary ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2 text-xs",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-baseline justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-slate-600",
														children: t("finance:invoices.monthly.summary.kpi.readyToBill")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono text-base font-bold text-emerald-700 tabular-nums",
														children: summary.totals.eligibleUninvoicedCustomersCount
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-baseline justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-slate-600",
														children: t("finance:invoices.monthly.summary.kpi.unbilledDelivered")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono text-sm font-bold text-teal-700 tabular-nums",
														children: formatPaiseToInr(summary.totals.totalUnbilledDeliveredAmountPaise)
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-baseline justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-slate-600",
														children: t("finance:invoices.monthly.summary.kpi.postedBills")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono font-semibold text-slate-800 tabular-nums",
														children: [
															summary.totals.postedInvoicesCount,
															" (",
															t("finance:invoices.monthly.summary.kpi.customersBilled", { count: summary.totals.alreadyInvoicedCustomersCount }),
															")"
														]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => {
														setShowReadinessTable(true);
														setReadinessFilter(summary.totals.eligibleUninvoicedCustomersCount > 0 ? "READY" : "ALL");
													},
													className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
														className: "h-3.5 w-3.5",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.simplified.previewEligibleBtn") })]
												})
											]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500",
											children: t("finance:invoices.monthly.summary.loading", { month: billingMonth })
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-teal-200 bg-teal-50/40 p-4 flex flex-col justify-between space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 font-mono text-xs font-bold text-white",
													children: "3"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-semibold text-slate-900",
													children: t("finance:invoices.monthly.simplified.step3Title")
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-600",
												children: summary && !summary.isMonthCompleted ? t("finance:invoices.monthly.controls.bulkGenerateDisabledTitle") : isPeriodClosed ? t("finance:invoices.monthly.simplified.periodClosedNote") : t("finance:invoices.monthly.simplified.step3Helper")
											})]
										}), !isReadOnly && summary && !isPeriodClosed ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: !summary.isMonthCompleted,
											title: !summary.isMonthCompleted ? t("finance:invoices.monthly.controls.bulkGenerateDisabledTitle") : t("finance:invoices.monthly.controls.bulkGenerateEnabledTitle"),
											onClick: () => setBulkOpen(true),
											className: "inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, {
												className: "h-4 w-4",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.controls.bulkGenerate") })]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-medium text-amber-800",
											children: isReadOnly ? t("finance:invoices.monthly.simplified.readOnlyNote") : t("finance:invoices.monthly.simplified.periodClosedNote")
										})]
									})
								]
							}),
							showAdvancedBillingTools && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void financeApi.exportInvoicesCsv({
											billingMonth: filterMonthOnly ? billingMonth : void 0,
											invoiceStatus: invoiceStatusFilter === "ALL" ? void 0 : invoiceStatusFilter,
											paymentStatus: paymentStatusFilter === "ALL" ? void 0 : paymentStatusFilter,
											overdueOnly: overdueOnly || void 0,
											search: debouncedInvSearch || void 0
										}),
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.controls.exportCsv") })]
									}),
									!isReadOnly && summary && !isPeriodClosed && summary.isMonthCompleted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setCloseConfirm(false);
											setCloseNotes("");
											setCloseModalOpen(true);
										},
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.controls.closePeriod") })]
									}),
									!isReadOnly && summary && isPeriodClosed && summary.billingPeriod && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setReopenReason("");
											setReopenModalOpen(true);
										},
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LockOpen, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.controls.reopenPeriod") })]
									})
								]
							}),
							periodFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `rounded-xl border p-3 text-xs flex items-center gap-2 ${periodFeedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`,
								children: [periodFeedback.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: periodFeedback.text })]
							}),
							summaryQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								role: "alert",
								className: "rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
										className: "h-4 w-4 shrink-0 text-red-600",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: summaryQuery.error instanceof Error ? summaryQuery.error.message : t("finance:invoices.monthly.summary.loadError") })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										summaryQuery.refetch();
										completenessQuery.refetch();
									},
									className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
										className: "h-3.5 w-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
								})]
							}),
							summary && (summary.totals.totalPendingItems > 0 || summary.totals.totalRateUnavailableItems > 0 || (completenessQuery.data?.missingOccurrencesCount ?? 0) > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-semibold flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.simplified.blockersTitle") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: [
												summary.totals.totalPendingItems > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														setShowReadinessTable(true);
														setReadinessFilter("BLOCKED_PENDING");
													},
													className: "rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer",
													children: t("finance:invoices.monthly.simplified.showBlockedPendingBtn", { count: summary.totals.totalPendingItems })
												}),
												summary.totals.totalRateUnavailableItems > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														setShowReadinessTable(true);
														setReadinessFilter("BLOCKED_UNRESOLVED_RATE");
													},
													className: "rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer",
													children: t("finance:invoices.monthly.simplified.showBlockedRateBtn", { count: summary.totals.totalRateUnavailableItems })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: "/shop/deliveries",
													className: "font-semibold text-amber-950 underline",
													children: t("finance:invoices.monthly.summary.reconcileDeliveriesLink")
												})
											]
										})]
									}),
									(summary.totals.totalPendingItems > 0 || summary.totals.totalRateUnavailableItems > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-amber-900 tabular-nums",
										children: t("finance:invoices.monthly.simplified.blockersBreakdown", {
											pending: summary.totals.totalPendingItems,
											missingRate: summary.totals.totalRateUnavailableItems
										})
									}),
									completenessQuery.data && completenessQuery.data.missingOccurrencesCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1 border-t border-amber-200/80 pt-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-medium",
											children: t("finance:invoices.monthly.summary.missingTitle", {
												count: completenessQuery.data.missingOccurrencesCount,
												month: billingMonth,
												date: completenessQuery.data.checkedThroughDate
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-amber-900",
											children: [
												t("finance:invoices.monthly.summary.missingBodyPrefix"),
												" ",
												completenessQuery.data.customersWithMissingDeliveries.slice(0, 5).map((c) => `${c.fullName} (${c.missingCount})`).join(", "),
												completenessQuery.data.customersWithMissingDeliveries.length > 5 ? t("finance:invoices.monthly.summary.missingMoreSuffix", { count: completenessQuery.data.customersWithMissingDeliveries.length - 5 }) : "",
												"."
											]
										})]
									})
								]
							}),
							summary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3 sm:grid-cols-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-medium text-slate-500",
												children: t("finance:invoices.monthly.summary.kpi.readyToBill")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums",
												children: summary.totals.eligibleUninvoicedCustomersCount
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
												children: t("finance:invoices.monthly.summary.kpi.supplementalCount", { count: summary.totals.supplementalCandidatesCount })
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-medium text-slate-500",
												children: t("finance:invoices.monthly.summary.kpi.postedBills")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums",
												children: summary.totals.postedInvoicesCount
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
												children: t("finance:invoices.monthly.summary.kpi.customersBilled", { count: summary.totals.alreadyInvoicedCustomersCount })
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-medium text-slate-500",
												children: t("finance:invoices.monthly.summary.kpi.blockedItems")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: `mt-1 font-mono text-xl font-bold tabular-nums ${summary.totals.totalPendingItems + summary.totals.totalRateUnavailableItems > 0 ? "text-red-700" : "text-slate-900"}`,
												children: summary.totals.totalPendingItems + summary.totals.totalRateUnavailableItems
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
												children: t("finance:invoices.monthly.summary.kpi.blockedBreakdown", {
													pending: summary.totals.totalPendingItems,
													missing: summary.totals.totalRateUnavailableItems
												})
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-medium text-slate-500",
												children: t("finance:invoices.monthly.summary.kpi.unbilledDelivered")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums",
												children: formatPaiseToInr(summary.totals.totalUnbilledDeliveredAmountPaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
												children: t("finance:invoices.monthly.summary.kpi.preCutoverExcl", { count: summary.totals.totalPreCutoverExcludedCount })
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3.5 col-span-2 sm:col-span-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-medium text-slate-500",
												children: t("finance:invoices.monthly.summary.kpi.totalBilled")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
												children: formatPaiseToInr(summary.totals.totalPostedInvoiceAmountPaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-500",
												children: t("finance:invoices.monthly.summary.kpi.postedBillsSub", { month: billingMonth })
											})
										]
									})
								]
							}),
							completenessQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								role: "alert",
								className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
										className: "h-4 w-4 shrink-0 text-amber-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: completenessQuery.error instanceof Error ? completenessQuery.error.message : t("finance:invoices.monthly.summary.completenessError") })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void completenessQuery.refetch(),
									className: "inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
										className: "h-3.5 w-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:invoices.monthly.readiness.title", { month: billingMonth })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600 tabular-nums",
								children: summary ? t("finance:invoices.monthly.simplified.readinessCompactMeta", {
									ready: summary.totals.eligibleUninvoicedCustomersCount,
									billed: summary.totals.alreadyInvoicedCustomersCount,
									blocked: summary.totals.totalPendingItems + summary.totals.totalRateUnavailableItems
								}) : t("finance:invoices.monthly.readiness.subtitle")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-expanded": showReadinessTable,
								onClick: () => setShowReadinessTable((prev) => !prev),
								className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
								children: [showReadinessTable ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showReadinessTable ? t("finance:invoices.monthly.simplified.readinessHide") : t("finance:invoices.monthly.simplified.readinessShow", { count: filteredCustomers.length }) })]
							})]
						}), showReadinessTable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "search",
										value: readinessSearch,
										onChange: (e) => setReadinessSearch(e.target.value),
										placeholder: t("finance:invoices.monthly.readiness.searchPlaceholder"),
										className: "min-h-[40px] rounded-xl border border-slate-300 pl-9 pr-3 text-xs w-52"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: readinessFilter,
									onChange: (e) => setReadinessFilter(e.target.value),
									className: "min-h-[40px] rounded-xl border border-slate-300 px-3 text-xs bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "ALL",
											children: t("finance:invoices.monthly.readiness.filters.ALL")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "READY",
											children: t("finance:invoices.monthly.readiness.filters.READY")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "SUPPLEMENTAL_CANDIDATE",
											children: t("finance:invoices.monthly.readiness.filters.SUPPLEMENTAL_CANDIDATE")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "ALREADY_INVOICED",
											children: t("finance:invoices.monthly.readiness.filters.ALREADY_INVOICED")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "BLOCKED_PENDING",
											children: t("finance:invoices.monthly.readiness.filters.BLOCKED_PENDING")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "BLOCKED_UNRESOLVED_RATE",
											children: t("finance:invoices.monthly.readiness.filters.BLOCKED_UNRESOLVED_RATE")
										})
									]
								})]
							}),
							summaryQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:invoices.monthly.readiness.loading") }),
							summaryQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								role: "alert",
								className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: summaryQuery.error instanceof Error ? summaryQuery.error.message : t("finance:invoices.monthly.readiness.loadError") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void summaryQuery.refetch(),
									className: "inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
										className: "h-3.5 w-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
								})]
							}),
							summary && filteredCustomers.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
								title: t("finance:invoices.monthly.readiness.emptyTitle"),
								description: t("finance:invoices.monthly.readiness.emptyDescription")
							}),
							summary && filteredCustomers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "min-w-full divide-y divide-slate-200 text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-slate-50 text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("finance:invoices.monthly.readiness.table.customer")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("finance:invoices.monthly.readiness.table.status")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold text-right",
												children: t("finance:invoices.monthly.readiness.table.deliveredBlocked")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold text-right",
												children: t("finance:invoices.monthly.readiness.table.unbilledValue")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("finance:invoices.monthly.readiness.table.regularBill")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold text-right",
												children: t("finance:invoices.monthly.readiness.table.actions")
											})
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: filteredCustomers.map((row) => {
											const meta = formatEligibilityLabel(row.eligibilityStatus, t);
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
												className: "hover:bg-slate-50/70",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "px-3.5 py-2.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: `/shop/customers/${row.customerId}`,
															className: "font-semibold text-slate-900 hover:text-teal-700",
															children: row.fullName
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "font-mono text-[11px] text-slate-500",
															children: [
																row.customerCode,
																" · ",
																row.mobile
															]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "px-3.5 py-2.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: meta.className,
															children: meta.label
														}), row.preCutoverExcludedCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] text-slate-500 tabular-nums",
															children: t("finance:invoices.monthly.readiness.preCutoverRow", { count: row.preCutoverExcludedCount })
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: t("finance:invoices.monthly.readiness.unbilledRow", { count: row.unlockedDeliveredCount }) }), (row.pendingCount > 0 || row.rateUnavailableCount > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-[11px] text-red-700",
															children: t("finance:invoices.monthly.readiness.blockedRow", {
																pending: row.pendingCount,
																noRate: row.rateUnavailableCount
															})
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900",
														children: formatPaiseToInr(row.unlockedDeliveredPaise)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "px-3.5 py-2.5 font-mono",
														children: [row.regularInvoiceId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: `/shop/invoices/${row.regularInvoiceId}`,
															className: "text-teal-700 font-semibold hover:underline",
															children: row.regularInvoiceNumber ?? t("finance:invoices.monthly.readiness.viewBill")
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-slate-400",
															children: "—"
														}), row.supplementalInvoicesCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] text-slate-500",
															children: t("finance:invoices.monthly.readiness.suppSuffix", { count: row.supplementalInvoicesCount })
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-3.5 py-2.5 text-right",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "inline-flex items-center justify-end gap-1.5",
															children: [
																!row.regularInvoiceId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	onClick: () => setPreviewTarget({
																		customerId: row.customerId,
																		customerName: row.fullName,
																		invoiceType: "REGULAR_MONTHLY"
																	}),
																	className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: summary.isMonthCompleted && !isReadOnly && !isPeriodClosed ? t("finance:invoices.monthly.readiness.previewBill") : t("finance:invoices.monthly.readiness.preview") })]
																}),
																row.regularInvoiceId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => setPdfModalTarget({
																			invoiceId: row.regularInvoiceId,
																			invoiceNumber: row.regularInvoiceNumber,
																			customerName: row.fullName,
																			billingMonth
																		}),
																		className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.readiness.pdfBtn") })]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		disabled: downloadingPdfId === row.regularInvoiceId,
																		onClick: () => void handleDownloadInvoicePdf(row.regularInvoiceId, row.regularInvoiceNumber),
																		"aria-label": t("finance:invoices.monthly.readiness.downloadPdfAria", { target: row.regularInvoiceNumber ?? row.fullName }),
																		className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-50 whitespace-nowrap cursor-pointer",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: downloadingPdfId === row.regularInvoiceId ? t("finance:invoices.monthly.readiness.savingBtn") : t("finance:invoices.monthly.readiness.saveBtn") })]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => setWhatsappTarget({
																			type: "MONTHLY_INVOICE",
																			invoiceId: row.regularInvoiceId,
																			titleHint: t("finance:invoices.monthly.readiness.shareTitleHint", { target: row.regularInvoiceNumber ?? row.fullName })
																		}),
																		"aria-label": t("finance:invoices.monthly.readiness.shareWhatsappAria", { target: row.regularInvoiceNumber ?? row.fullName }),
																		className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.readiness.whatsappBtn") })]
																	})
																] }),
																row.regularInvoiceId && row.eligibilityStatus === "SUPPLEMENTAL_CANDIDATE" && !isReadOnly && !isPeriodClosed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																	type: "button",
																	onClick: () => setPreviewTarget({
																		customerId: row.customerId,
																		customerName: row.fullName,
																		invoiceType: "SUPPLEMENTAL",
																		supplementsInvoiceId: row.regularInvoiceId
																	}),
																	className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-amber-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap cursor-pointer",
																	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilePlus2, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.readiness.supplementalBtn") })]
																})
															]
														})
													})
												]
											}, row.customerId);
										})
									})]
								})
							})
						] })]
					}),
					bulkJobsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						role: "alert",
						className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: bulkJobsQuery.error instanceof Error ? bulkJobsQuery.error.message : t("finance:invoices.monthly.bulkJobs.loadError") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void bulkJobsQuery.refetch(),
							className: "inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
								className: "h-3.5 w-3.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
						})]
					}),
					bulkJobsQuery.data && bulkJobsQuery.data.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold text-slate-900",
							children: t("finance:invoices.monthly.bulkJobs.title", { month: billingMonth })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-slate-100 rounded-xl border border-slate-200",
							children: bulkJobsQuery.data.map((job) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-mono font-semibold text-slate-900",
									children: [
										job.jobNumber,
										" ·",
										" ",
										t(`finance:invoices.jobStatus.${job.status}`, { defaultValue: job.status })
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-slate-600 tabular-nums mt-0.5",
									children: [t("finance:invoices.monthly.bulkJobs.stats", {
										selected: job.totalSelected,
										generated: job.generatedCount,
										already: job.alreadyGeneratedCount,
										skipped: job.skippedCount,
										failed: job.failedCount
									}), job.remainingCount > 0 ? t("finance:invoices.monthly.bulkJobs.remainingSuffix", { count: job.remainingCount }) : ""]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-[11px] text-slate-500",
										children: formatIstDate(job.createdAt, true)
									}), !isReadOnly && !isPeriodClosed && (job.status === "PARTIAL" || job.status === "FAILED") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: retryJobMutation.isPending,
										onClick: () => retryJobMutation.mutate(job._id),
										className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: job.remainingCount > 0 ? t("finance:invoices.monthly.bulkJobs.resumeBatch") : t("common:actions.retry") })]
									})]
								})]
							}, job._id))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-900",
									children: t("finance:invoices.monthly.ledger.title")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: filterMonthOnly,
												onChange: (e) => {
													setFilterMonthOnly(e.target.checked);
													setPage(1);
												},
												className: "h-4 w-4 accent-teal-700"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.ledger.monthOnly", { month: billingMonth }) })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: overdueOnly,
												onChange: (e) => {
													setOverdueOnly(e.target.checked);
													setPage(1);
												},
												className: "h-4 w-4 accent-teal-700"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.ledger.overdueOnly") })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: invoiceStatusFilter,
											onChange: (e) => {
												setInvoiceStatusFilter(e.target.value);
												setPage(1);
											},
											className: "min-h-[38px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "ALL",
													children: t("finance:invoices.monthly.ledger.docStatus.ALL")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "POSTED",
													children: t("finance:invoices.monthly.ledger.docStatus.POSTED")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "VOIDED",
													children: t("finance:invoices.monthly.ledger.docStatus.VOIDED")
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: paymentStatusFilter,
											onChange: (e) => {
												setPaymentStatusFilter(e.target.value);
												setPage(1);
											},
											className: "min-h-[38px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "ALL",
													children: t("finance:invoices.monthly.ledger.paymentStatus.ALL")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "UNPAID",
													children: t("finance:invoices.monthly.ledger.paymentStatus.UNPAID")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "PARTIALLY_PAID",
													children: t("finance:invoices.monthly.ledger.paymentStatus.PARTIALLY_PAID")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "PAID",
													children: t("finance:invoices.monthly.ledger.paymentStatus.PAID")
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "search",
											value: invoiceSearch,
											onChange: (e) => setInvoiceSearch(e.target.value),
											placeholder: t("finance:invoices.monthly.ledger.searchPlaceholder"),
											className: "min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs w-48"
										})
									]
								})]
							}),
							pdfError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [pdfError.invoiceNumber ? `${pdfError.invoiceNumber}: ` : "", pdfError.message] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: Boolean(downloadingPdfId),
									onClick: () => void handleDownloadInvoicePdf(pdfError.invoiceId, pdfError.invoiceNumber),
									className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
								})]
							}),
							invoicesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:invoices.monthly.ledger.loading") }),
							invoicesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								role: "alert",
								className: "rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
										className: "h-4 w-4 shrink-0 text-red-600",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: invoicesQuery.error instanceof Error ? invoicesQuery.error.message : t("finance:invoices.monthly.ledger.loadError") })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void invoicesQuery.refetch(),
									className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
										className: "h-3.5 w-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
								})]
							}),
							invoicesQuery.data && invoicesQuery.data.items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
								title: t("finance:invoices.monthly.ledger.emptyTitle"),
								description: t("finance:invoices.monthly.ledger.emptyDescription")
							}),
							invoicesQuery.data && invoicesQuery.data.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"aria-expanded": showBulkDownloadTools || selectedInvoiceIds.length > 0,
										onClick: () => setShowBulkDownloadTools((prev) => !prev),
										className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, {
											className: "h-3.5 w-3.5 text-teal-700",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showBulkDownloadTools || selectedInvoiceIds.length > 0 ? t("finance:invoices.monthly.simplified.bulkDownloadHide") : t("finance:invoices.monthly.simplified.bulkDownloadShow") })]
									})
								}),
								(showBulkDownloadTools || selectedInvoiceIds.length > 0 || Boolean(bulkDownloadFeedback)) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2 text-xs",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-semibold text-slate-900 tabular-nums",
														children: t("finance:invoices.monthly.ledger.bulkDownload.selectedCount", { count: selectedInvoiceIds.length })
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-slate-500 tabular-nums",
														children: t("finance:invoices.monthly.ledger.bulkDownload.limitMeta", {
															limit: bulkDownloadLimit,
															total: invoicesQuery.data.pagination.total
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														disabled: isSelectingFiltered || Boolean(bulkDownloadFormatInFlight),
														onClick: handleToggleSelectPage,
														className: "inline-flex min-h-[32px] items-center rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 cursor-pointer",
														children: allPageSelected ? t("finance:invoices.monthly.ledger.bulkDownload.deselectPage") : t("finance:invoices.monthly.ledger.bulkDownload.selectPage")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														disabled: isSelectingFiltered || Boolean(bulkDownloadFormatInFlight),
														onClick: () => void handleSelectAllFiltered(),
														className: "inline-flex min-h-[32px] items-center rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 cursor-pointer",
														children: isSelectingFiltered ? t("finance:invoices.monthly.ledger.bulkDownload.selecting") : invoicesQuery.data.pagination.total > bulkDownloadLimit ? t("finance:invoices.monthly.ledger.bulkDownload.selectFirstFiltered", { limit: bulkDownloadLimit }) : t("finance:invoices.monthly.ledger.bulkDownload.selectAllFiltered", { total: invoicesQuery.data.pagination.total })
													}),
													selectedInvoiceIds.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: Boolean(bulkDownloadFormatInFlight),
														onClick: handleClearSelection,
														className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
															className: "h-3.5 w-3.5",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.clear") })]
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: selectedInvoiceIds.length === 0 || exceedsBulkLimit || Boolean(bulkDownloadFormatInFlight),
														onClick: () => void handleStartBulkDownload("COMBINED_PDF"),
														className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, {
															className: "h-3.5 w-3.5",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: bulkDownloadFormatInFlight === "COMBINED_PDF" ? t("finance:invoices.monthly.ledger.bulkDownload.generatingCombinedPdf") : t("finance:invoices.monthly.ledger.bulkDownload.downloadCombinedPdf") })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: selectedInvoiceIds.length === 0 || exceedsBulkLimit || Boolean(bulkDownloadFormatInFlight),
														onClick: () => void handleStartBulkDownload("ZIP"),
														className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-700 bg-white px-3.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50 whitespace-nowrap cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, {
															className: "h-3.5 w-3.5",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: bulkDownloadFormatInFlight === "ZIP" ? t("finance:invoices.monthly.ledger.bulkDownload.preparingZip") : t("finance:invoices.monthly.ledger.bulkDownload.downloadZip") })]
													}),
													bulkDownloadFormatInFlight && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: handleCancelBulkDownload,
														className: "inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
															className: "h-3.5 w-3.5",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.cancel") })]
													})
												]
											})]
										}),
										exceedsBulkLimit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											role: "alert",
											className: "rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
													className: "h-4 w-4 shrink-0 text-amber-700",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.ledger.bulkDownload.limitWarning", {
													count: selectedInvoiceIds.length,
													limit: bulkDownloadLimit
												}) })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: handleTrimSelectionToLimit,
												className: "inline-flex min-h-[30px] items-center rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer",
												children: t("finance:invoices.monthly.ledger.bulkDownload.trimToLimit", { limit: bulkDownloadLimit })
											})]
										}),
										bulkSelectionNotice && !exceedsBulkLimit && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-600",
											children: bulkSelectionNotice
										}),
										bulkDownloadFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											role: bulkDownloadFeedback.type === "error" ? "alert" : "status",
											className: `rounded-lg border p-2.5 text-xs flex items-center justify-between gap-2 ${bulkDownloadFeedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : bulkDownloadFeedback.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-slate-200 bg-white text-slate-700"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [bulkDownloadFeedback.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
													className: "h-4 w-4 shrink-0",
													"aria-hidden": "true"
												}) : bulkDownloadFeedback.type === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
													className: "h-4 w-4 shrink-0",
													"aria-hidden": "true"
												}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: bulkDownloadFeedback.text })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setBulkDownloadFeedback(null),
												"aria-label": t("finance:invoices.monthly.ledger.bulkDownload.dismissMsgAria"),
												className: "p-1 text-slate-500 hover:text-slate-800 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												})
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "hidden md:block overflow-x-auto",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
										className: "min-w-full divide-y divide-slate-200 text-left text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
											className: "bg-slate-50 text-slate-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "w-10 px-3 py-2.5",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "checkbox",
														checked: allPageSelected,
														ref: (el) => {
															if (el) el.indeterminate = !allPageSelected && somePageSelected;
														},
														onChange: handleToggleSelectPage,
														"aria-label": t("finance:invoices.monthly.ledger.table.selectPageAria"),
														className: "h-4 w-4 accent-teal-700 cursor-pointer"
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3.5 py-2.5 font-semibold",
													children: t("finance:invoices.monthly.ledger.table.billHash")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3.5 py-2.5 font-semibold",
													children: t("finance:invoices.monthly.ledger.table.customer")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3.5 py-2.5 font-semibold",
													children: t("finance:invoices.monthly.ledger.table.month")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3.5 py-2.5 font-semibold",
													children: t("finance:invoices.monthly.ledger.table.dueDate")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3.5 py-2.5 font-semibold text-right",
													children: t("finance:invoices.monthly.ledger.table.total")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3.5 py-2.5 font-semibold text-right",
													children: t("finance:invoices.monthly.ledger.table.remaining")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3.5 py-2.5 font-semibold",
													children: t("finance:invoices.monthly.ledger.table.status")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3.5 py-2.5 font-semibold text-right",
													children: t("finance:invoices.monthly.ledger.table.actions")
												})
											] })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-slate-100",
											children: invoicesQuery.data.items.map((inv) => {
												const isSelected = selectedIdSet.has(inv._id);
												const customerName = inv.customerSnapshot?.fullName ?? t("finance:invoices.monthly.ledger.table.customerFallback");
												const billRef = inv.invoiceNumber ?? inv._id.slice(-6);
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
													className: isSelected ? "bg-teal-50/40 hover:bg-teal-50/70" : "hover:bg-slate-50/70",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2.5",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "checkbox",
																checked: isSelected,
																onChange: () => handleToggleInvoiceSelection(inv._id),
																"aria-label": t("finance:invoices.monthly.ledger.table.selectInvoiceAria", {
																	bill: billRef,
																	customer: customerName
																}),
																className: "h-4 w-4 accent-teal-700 cursor-pointer"
															})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3.5 py-2.5 font-mono",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
																to: `/shop/invoices/${inv._id}`,
																className: "font-semibold text-teal-700 hover:underline",
																children: billRef
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-[11px] text-slate-500",
																children: inv.invoiceType === "SUPPLEMENTAL" ? t("finance:invoices.monthly.ledger.table.supplementalType") : t("finance:invoices.monthly.ledger.table.monthlyBillType")
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3.5 py-2.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
																to: `/shop/customers/${inv.customerId}`,
																className: "font-semibold text-slate-900 hover:text-teal-700",
																children: customerName
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "font-mono text-[11px] text-slate-500",
																children: inv.customerSnapshot?.customerCode ?? "—"
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3.5 py-2.5 font-mono tabular-nums text-slate-700",
															children: inv.billingMonth
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3.5 py-2.5 font-mono tabular-nums",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: inv.isOverdue ? "font-semibold text-red-700" : "text-slate-700",
																children: inv.dueDate
															}), inv.isOverdue && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-[11px] text-red-700",
																children: t("finance:invoices.monthly.ledger.table.daysOverdue", { days: inv.daysOverdue })
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900",
															children: formatPaiseToInr(inv.invoiceTotalPaise)
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900",
															children: inv.invoiceStatus === "VOIDED" ? "—" : formatPaiseToInr(inv.remainingAmountPaise)
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3.5 py-2.5",
															children: inv.invoiceStatus === "VOIDED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-slate-500",
																children: t("finance:invoices.invoiceStatus.VOIDED")
															}) : inv.paymentStatus === "PAID" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-emerald-700",
																children: t("finance:invoices.paymentStatus.PAID")
															}) : inv.paymentStatus === "PARTIALLY_PAID" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-amber-700",
																children: t("finance:invoices.monthly.ledger.table.partialShort")
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-red-700",
																children: t("finance:invoices.paymentStatus.UNPAID")
															})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3.5 py-2.5 text-right",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "inline-flex items-center justify-end gap-1.5",
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => setPdfModalTarget({
																			invoiceId: inv._id,
																			invoiceNumber: inv.invoiceNumber,
																			customerName,
																			billingMonth: inv.billingMonth
																		}),
																		className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.ledger.table.previewPdfBtn") })]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		disabled: Boolean(downloadingPdfId),
																		onClick: () => void handleDownloadInvoicePdf(inv._id, inv.invoiceNumber),
																		className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap cursor-pointer",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: downloadingPdfId === inv._id ? t("common:actions.downloading") : t("finance:invoices.monthly.readiness.pdfBtn") })]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => setPdfModalTarget({
																			invoiceId: inv._id,
																			invoiceNumber: inv.invoiceNumber,
																			customerName,
																			billingMonth: inv.billingMonth,
																			autoPrint: true
																		}),
																		"aria-label": t("finance:invoices.monthly.ledger.table.printAria", { bill: inv.invoiceNumber ?? "" }),
																		className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.ledger.table.printBtn") })]
																	}),
																	inv.invoiceStatus === "POSTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																		type: "button",
																		onClick: () => setWhatsappTarget({
																			type: "MONTHLY_INVOICE",
																			invoiceId: inv._id,
																			titleHint: t("finance:invoices.monthly.readiness.shareTitleHint", { target: inv.invoiceNumber ?? customerName })
																		}),
																		"aria-label": t("finance:invoices.monthly.readiness.shareWhatsappAria", { target: inv.invoiceNumber ?? "" }),
																		className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.readiness.whatsappBtn") })]
																	})
																]
															})
														})
													]
												}, inv._id);
											})
										})]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "md:hidden space-y-3",
									children: invoicesQuery.data.items.map((inv) => {
										const isSelected = selectedIdSet.has(inv._id);
										const customerName = inv.customerSnapshot?.fullName ?? t("finance:invoices.monthly.ledger.table.customerFallback");
										const billRef = inv.invoiceNumber ?? inv._id.slice(-6);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `rounded-xl border p-3.5 space-y-2.5 text-xs ${isSelected ? "border-teal-500 bg-teal-50/30" : "border-slate-200"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-start gap-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "checkbox",
														checked: isSelected,
														onChange: () => handleToggleInvoiceSelection(inv._id),
														"aria-label": t("finance:invoices.monthly.ledger.table.selectInvoiceAria", {
															bill: billRef,
															customer: customerName
														}),
														className: "mt-1 h-4 w-4 accent-teal-700 cursor-pointer shrink-0"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: `/shop/invoices/${inv._id}`,
															className: "font-mono font-bold text-teal-700 hover:underline",
															children: billRef
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-semibold text-slate-900 mt-0.5",
															children: customerName
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "font-mono text-[11px] text-slate-500",
															children: [
																inv.customerSnapshot?.customerCode ?? "—",
																" · ",
																inv.billingMonth
															]
														})
													] })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-right font-mono tabular-nums",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-bold text-slate-900",
															children: formatPaiseToInr(inv.invoiceTotalPaise)
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] text-slate-600",
															children: t("finance:invoices.monthly.ledger.table.dueMobile", { date: inv.dueDate })
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "mt-0.5 font-sans",
															children: inv.invoiceStatus === "VOIDED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-slate-500",
																children: t("finance:invoices.invoiceStatus.VOIDED")
															}) : inv.paymentStatus === "PAID" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-emerald-700",
																children: t("finance:invoices.paymentStatus.PAID")
															}) : inv.paymentStatus === "PARTIALLY_PAID" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-amber-700",
																children: t("finance:invoices.monthly.ledger.table.partialWithAmt", { amount: formatPaiseToInr(inv.remainingAmountPaise) })
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-red-700",
																children: t("finance:invoices.monthly.ledger.table.unpaidWithAmt", { amount: formatPaiseToInr(inv.remainingAmountPaise) })
															})
														})
													]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-2 pt-1",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setPdfModalTarget({
															invoiceId: inv._id,
															invoiceNumber: inv.invoiceNumber,
															customerName,
															billingMonth: inv.billingMonth
														}),
														className: "inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.readiness.preview") })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: Boolean(downloadingPdfId),
														onClick: () => void handleDownloadInvoicePdf(inv._id, inv.invoiceNumber),
														className: "inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg bg-teal-700 px-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: downloadingPdfId === inv._id ? t("common:actions.saving") : t("finance:invoices.monthly.readiness.pdfBtn") })]
													}),
													inv.invoiceStatus === "POSTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setWhatsappTarget({
															type: "MONTHLY_INVOICE",
															invoiceId: inv._id,
															titleHint: t("finance:invoices.monthly.readiness.shareTitleHint", { target: inv.invoiceNumber ?? customerName })
														}),
														className: "inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.readiness.whatsappBtn") })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: `/shop/invoices/${inv._id}`,
														className: "inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.ledger.table.openBill") })
													})
												]
											})]
										}, inv._id);
									})
								}),
								invoicesQuery.data.pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between pt-2 text-xs text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "tabular-nums",
										children: t("finance:invoices.monthly.ledger.table.pagination", {
											page: invoicesQuery.data.pagination.page,
											totalPages: invoicesQuery.data.pagination.totalPages,
											total: invoicesQuery.data.pagination.total
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: page <= 1,
											onClick: () => setPage((p) => Math.max(1, p - 1)),
											className: "min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer",
											children: t("finance:invoices.monthly.ledger.table.previous")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: page >= invoicesQuery.data.pagination.totalPages,
											onClick: () => setPage((p) => p + 1),
											className: "min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer",
											children: t("finance:invoices.monthly.ledger.table.next")
										})]
									})]
								})
							] })
						]
					})
				]
			}),
			previewTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoicePreviewModal, {
				customerId: previewTarget.customerId,
				customerName: previewTarget.customerName,
				billingMonth,
				invoiceType: previewTarget.invoiceType,
				supplementsInvoiceId: previewTarget.supplementsInvoiceId,
				onClose: () => setPreviewTarget(null)
			}),
			bulkOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BulkInvoiceGenerationModal, {
				billingMonth,
				eligibleCount: summary?.totals.eligibleUninvoicedCustomersCount,
				unbilledAmountPaise: summary?.totals.totalUnbilledDeliveredAmountPaise,
				blockedCount: summary ? summary.totals.totalPendingItems + summary.totals.totalRateUnavailableItems : void 0,
				onClose: () => setBulkOpen(false)
			}),
			closeModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						if (!closeConfirm) return;
						closePeriodMutation.mutate();
					},
					className: "w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:invoices.monthly.closeModal.title", { month: billingMonth })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCloseModalOpen(false),
								className: "p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-600",
							children: [
								t("finance:invoices.monthly.closeModal.descriptionPrefix"),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono font-semibold",
									children: billingMonth
								}),
								".",
								" ",
								t("finance:invoices.monthly.closeModal.descriptionSuffix")
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:invoices.monthly.closeModal.notesLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 300,
							value: closeNotes,
							onChange: (e) => setCloseNotes(e.target.value),
							placeholder: t("finance:invoices.monthly.closeModal.notesPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-2 text-xs text-slate-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: closeConfirm,
								onChange: (e) => setCloseConfirm(e.target.checked),
								className: "mt-0.5 h-4 w-4 accent-teal-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.monthly.closeModal.confirmLabel", { month: billingMonth }) })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCloseModalOpen(false),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: !closeConfirm || closePeriodMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-amber-700 px-4 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-50 cursor-pointer",
								children: closePeriodMutation.isPending ? t("finance:invoices.monthly.closeModal.closing") : t("finance:invoices.monthly.closeModal.submit")
							})]
						})
					]
				})
			}),
			reopenModalOpen && summary?.billingPeriod && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						reopenPeriodMutation.mutate(summary.billingPeriod.version);
					},
					className: "w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:invoices.monthly.reopenModal.title", { month: billingMonth })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setReopenModalOpen(false),
								className: "p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:invoices.monthly.reopenModal.reasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							minLength: 3,
							maxLength: 300,
							value: reopenReason,
							onChange: (e) => setReopenReason(e.target.value),
							placeholder: t("finance:invoices.monthly.reopenModal.reasonPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setReopenModalOpen(false),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: reopenReason.trim().length < 3 || reopenPeriodMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: reopenPeriodMutation.isPending ? t("finance:invoices.monthly.reopenModal.reopening") : t("finance:invoices.monthly.reopenModal.submit")
							})]
						})
					]
				})
			}),
			pdfModalTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoicePdfPreviewModal, {
				invoiceId: pdfModalTarget.invoiceId,
				invoiceNumber: pdfModalTarget.invoiceNumber,
				customerName: pdfModalTarget.customerName,
				billingMonth: pdfModalTarget.billingMonth,
				autoPrint: pdfModalTarget.autoPrint,
				onClose: () => setPdfModalTarget(null)
			}),
			whatsappTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppShareModal, {
				target: whatsappTarget,
				onClose: () => setWhatsappTarget(null)
			})
		]
	});
}
export { MonthlyInvoicesPage };
