import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Bt as ChevronUp, P as RefreshCw, Rt as CircleCheck, Tt as Download, Ut as ChevronDown, Z as MessageCircle, cn as require_react, f as TriangleAlert, vt as FileText } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link, u as useSearchParams } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as financeApi } from "./financeApi-CW0ol4n2.js";
import { C as getTodayIstIsoDate, S as getPreviousIstMonth, g as formatQuantityWithUnit, m as formatPaymentMethodLabel, p as formatPaiseToInr, x as getCurrentIstMonth } from "./formatters-CO7nw2SC.js";
import { t as AccountStatementModal } from "./AccountStatementModal-zyutWDmh.js";
import { t as WhatsAppShareModal } from "./WhatsAppShareModal-cJ5fEbUp.js";
// src/features/shop/finance/FinanceReportsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var PRIMARY_REPORT_TABS = [
	"outstanding-dues",
	"collections",
	"billing",
	"expenses",
	"unbilled"
];
var ADVANCED_REPORT_TABS = [
	"advances",
	"cash-movement",
	"fulfilment-operations",
	"opening-balances",
	"reconciliation"
];
var TAB_KEYS = [...PRIMARY_REPORT_TABS, ...ADVANCED_REPORT_TABS];
function ReportErrorAlert({ error, fallbackMessage, onRetry }) {
	const { t } = useTranslation(["common"]);
	const message = error instanceof ApiClientError ? error.message : error instanceof Error && error.message ? error.message : fallbackMessage;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "alert",
		className: "rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
				className: "h-4 w-4 shrink-0 text-red-600",
				"aria-hidden": "true"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: message })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: onRetry,
			className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
				className: "h-3.5 w-3.5",
				"aria-hidden": "true"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
		})]
	});
}
function FinanceReportsPage() {
	const { t } = useTranslation(["finance", "common"]);
	const { subscriptionState } = useAuth();
	const isReadOnly = Boolean(subscriptionState?.isReadOnly);
	const queryClient = useQueryClient();
	const [searchParams] = useSearchParams();
	const initialTabParam = searchParams.get("tab");
	const [tab, setTab] = (0, import_react.useState)(initialTabParam && TAB_KEYS.includes(initialTabParam) ? initialTabParam : "outstanding-dues");
	const [showAdvancedTabs, setShowAdvancedTabs] = (0, import_react.useState)(() => Boolean(initialTabParam && ADVANCED_REPORT_TABS.includes(initialTabParam)));
	const currentMonth = getCurrentIstMonth();
	const [billingMonth, setBillingMonth] = (0, import_react.useState)(getPreviousIstMonth());
	const [whatsappTarget, setWhatsappTarget] = (0, import_react.useState)(null);
	const [statementCustomer, setStatementCustomer] = (0, import_react.useState)(null);
	const [unbilledMonth, setUnbilledMonth] = (0, import_react.useState)("");
	const [billingFulfilmentMode, setBillingFulfilmentMode] = (0, import_react.useState)("ALL");
	const [unbilledFulfilmentMode, setUnbilledFulfilmentMode] = (0, import_react.useState)("ALL");
	const [opsFulfilmentMode, setOpsFulfilmentMode] = (0, import_react.useState)("ALL");
	const [opsShift, setOpsShift] = (0, import_react.useState)("ALL");
	const [opsSearch, setOpsSearch] = (0, import_react.useState)("");
	const [fromDate, setFromDate] = (0, import_react.useState)(`${currentMonth}-01`);
	const [toDate, setToDate] = (0, import_react.useState)(getTodayIstIsoDate());
	const [migrationConfirm, setMigrationConfirm] = (0, import_react.useState)(false);
	const [migrationFeedback, setMigrationFeedback] = (0, import_react.useState)(null);
	const billingReportQuery = useQuery({
		queryKey: [
			"report-billing",
			billingMonth,
			billingFulfilmentMode
		],
		queryFn: () => financeApi.getBillingReport(billingMonth, billingFulfilmentMode),
		enabled: tab === "billing"
	});
	const opsReportQuery = useQuery({
		queryKey: [
			"report-fulfilment-operations",
			fromDate,
			toDate,
			opsFulfilmentMode,
			opsShift,
			opsSearch
		],
		queryFn: () => financeApi.getFulfilmentOperationsReport({
			fromDate,
			toDate,
			fulfilmentMode: opsFulfilmentMode,
			shift: opsShift,
			search: opsSearch.trim() || void 0
		}),
		enabled: tab === "fulfilment-operations"
	});
	const duesQuery = useQuery({
		queryKey: ["report-dues"],
		queryFn: () => financeApi.getOutstandingDuesReport(),
		enabled: tab === "outstanding-dues"
	});
	const collectionsQuery = useQuery({
		queryKey: [
			"report-collections",
			fromDate,
			toDate
		],
		queryFn: () => financeApi.getCollectionsReport({
			fromDate,
			toDate
		}),
		enabled: tab === "collections"
	});
	const advancesQuery = useQuery({
		queryKey: ["report-advances"],
		queryFn: () => financeApi.getAdvancesReport(),
		enabled: tab === "advances"
	});
	const expensesReportQuery = useQuery({
		queryKey: [
			"report-expenses",
			fromDate,
			toDate
		],
		queryFn: () => financeApi.getExpensesReport({
			fromDate,
			toDate
		}),
		enabled: tab === "expenses"
	});
	const cashQuery = useQuery({
		queryKey: [
			"report-cash-movement",
			fromDate,
			toDate
		],
		queryFn: () => financeApi.getCashMovementReport({
			fromDate,
			toDate
		}),
		enabled: tab === "cash-movement"
	});
	const unbilledQuery = useQuery({
		queryKey: [
			"report-unbilled",
			unbilledMonth,
			unbilledFulfilmentMode
		],
		queryFn: () => financeApi.getUnbilledDeliveriesReport(unbilledMonth || void 0, unbilledFulfilmentMode),
		enabled: tab === "unbilled"
	});
	const openingPreviewQuery = useQuery({
		queryKey: ["opening-balances-preview"],
		queryFn: () => financeApi.previewOpeningBalancesMigration(),
		enabled: tab === "opening-balances"
	});
	const reconciliationQuery = useQuery({
		queryKey: ["finance-reconciliation"],
		queryFn: () => financeApi.getReconciliationReport(),
		enabled: tab === "reconciliation"
	});
	const initializeOpeningMutation = useMutation({
		mutationFn: () => financeApi.initializeOpeningBalances({
			confirm: true,
			operationId: crypto.randomUUID()
		}),
		onSuccess: async (res) => {
			setMigrationConfirm(false);
			setMigrationFeedback({
				type: "success",
				text: t("finance:expensesReports.reports.openingBalances.importSuccess", {
					initialized: res.initializedCount,
					skipped: res.skippedCount
				})
			});
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["opening-balances-preview"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-reconciliation"] })
			]);
		},
		onError: (err) => {
			setMigrationFeedback({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("finance:expensesReports.reports.openingBalances.importError")
			});
		}
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("finance:expensesReports.reports.pageTitle"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2 border-b border-slate-200 pb-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-1.5",
							children: [PRIMARY_REPORT_TABS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setTab(key),
								className: `min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${tab === key ? "bg-teal-700 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"}`,
								children: t(`finance:expensesReports.reports.tabs.${key}`)
							}, key)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-expanded": showAdvancedTabs,
								onClick: () => setShowAdvancedTabs((prev) => !prev),
								className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer",
								children: [showAdvancedTabs ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAdvancedTabs ? t("finance:expensesReports.reports.simplified.moreReportsHide") : t("finance:expensesReports.reports.simplified.moreReportsShow", { count: ADVANCED_REPORT_TABS.length }) })]
							})]
						}), showAdvancedTabs && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-1.5 pt-1",
							children: ADVANCED_REPORT_TABS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setTab(key),
								className: `min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${tab === key ? "bg-teal-700 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"}`,
								children: t(`finance:expensesReports.reports.tabs.${key}`)
							}, key))
						})]
					}),
					tab === "billing" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-900",
									children: t("finance:expensesReports.reports.billing.heading")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											"aria-label": t("finance:expensesReports.reports.fulfilmentFilterAria"),
											value: billingFulfilmentMode,
											onChange: (e) => setBillingFulfilmentMode(e.target.value),
											className: "min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-medium bg-white",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "ALL",
													children: t("finance:expensesReports.reports.fulfilmentModes.ALL")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "HOME_DELIVERY",
													children: t("finance:expensesReports.reports.fulfilmentModes.HOME_DELIVERY")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "STORE_PICKUP",
													children: t("finance:expensesReports.reports.fulfilmentModes.STORE_PICKUP")
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "month",
											value: billingMonth,
											onChange: (e) => {
												if (e.target.value) setBillingMonth(e.target.value);
											},
											className: "min-h-[38px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => void financeApi.exportBillingReportCsv(billingMonth, billingFulfilmentMode),
											className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.reports.exportCsv") })]
										})
									]
								})]
							}),
							billingReportQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:expensesReports.reports.billing.loading") }),
							billingReportQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportErrorAlert, {
								error: billingReportQuery.error,
								fallbackMessage: t("finance:expensesReports.reports.billing.loadError"),
								onRetry: () => void billingReportQuery.refetch()
							}),
							billingReportQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3 sm:grid-cols-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.billing.postedBills")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
												children: billingReportQuery.data.summary.postedCount
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.billing.voidedBills")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-slate-700 tabular-nums",
												children: billingReportQuery.data.summary.voidedCount
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.billing.totalBilled")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
												children: formatPaiseToInr(billingReportQuery.data.summary.totalBilledPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.billing.collectedApplied")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums",
												children: formatPaiseToInr(billingReportQuery.data.summary.totalAllocatedPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.billing.remainingDue")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-red-700 tabular-nums",
												children: formatPaiseToInr(billingReportQuery.data.summary.totalRemainingPaise)
											})]
										})
									]
								}),
								billingReportQuery.data.fulfilmentBreakdown && (billingReportQuery.data.fulfilmentBreakdown.storePickupSubtotalPaise > 0 || billingReportQuery.data.fulfilmentBreakdown.storePickupInvoicesCount > 0 || billingReportQuery.data.fulfilmentBreakdown.mixedInvoicesCount > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-3 sm:grid-cols-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500",
													children: t("finance:expensesReports.reports.billing.homeDeliverySubtotal")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-base font-bold text-slate-900 tabular-nums",
													children: formatPaiseToInr(billingReportQuery.data.fulfilmentBreakdown.homeDeliverySubtotalPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500 tabular-nums",
													children: t("finance:expensesReports.reports.billing.invoicesCountSub", { count: billingReportQuery.data.fulfilmentBreakdown.homeDeliveryInvoicesCount })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-teal-200 bg-teal-50/40 p-3.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-600",
													children: t("finance:expensesReports.reports.billing.storePickupSubtotal")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-base font-bold text-teal-800 tabular-nums",
													children: formatPaiseToInr(billingReportQuery.data.fulfilmentBreakdown.storePickupSubtotalPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-600 tabular-nums",
													children: t("finance:expensesReports.reports.billing.pickupMixedCountSub", {
														pickup: billingReportQuery.data.fulfilmentBreakdown.storePickupInvoicesCount,
														mixed: billingReportQuery.data.fulfilmentBreakdown.mixedInvoicesCount
													})
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.billing.mixedInvoices")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-base font-bold text-slate-900 tabular-nums",
												children: billingReportQuery.data.fulfilmentBreakdown.mixedInvoicesCount
											})]
										})
									]
								}),
								billingReportQuery.data.items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
									title: t("finance:expensesReports.reports.billing.emptyTitle", { month: billingReportQuery.data.billingMonth }),
									description: t("finance:expensesReports.reports.billing.emptyDescription")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-x-auto",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
										className: "min-w-full divide-y divide-slate-200 text-left text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
											className: "bg-slate-50 text-slate-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold",
													children: t("finance:expensesReports.reports.billing.table.billNumber")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold",
													children: t("finance:expensesReports.reports.billing.table.customer")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold",
													children: t("finance:expensesReports.reports.billing.table.fulfilment")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold text-right",
													children: t("finance:expensesReports.reports.billing.table.total")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold text-right",
													children: t("finance:expensesReports.reports.billing.table.remaining")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold",
													children: t("finance:expensesReports.reports.billing.table.status")
												})
											] })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-slate-100",
											children: billingReportQuery.data.items.map((inv) => {
												const resolvedPaymentStatus = inv.paymentStatus ?? (Number(inv.remainingAmountPaise ?? 0) === 0 ? "PAID" : Number(inv.allocatedAmountPaise ?? 0) > 0 ? "PARTIALLY_PAID" : "UNPAID");
												const composition = inv.fulfilmentComposition ?? "HOME_DELIVERY";
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-3 py-2 font-mono",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: `/shop/invoices/${inv._id}`,
															className: "font-semibold text-teal-700 hover:underline",
															children: inv.invoiceNumber ?? inv._id.slice(-6)
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-3 py-2",
														children: inv.customerSnapshot?.fullName ?? t("finance:expensesReports.reports.customerFallback")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "px-3 py-2 text-[11px] text-slate-700",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: t(`finance:expensesReports.reports.fulfilmentModes.${composition}`, { defaultValue: composition }) }), (inv.storePickupItemCount ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "font-mono text-[10px] text-slate-500 tabular-nums",
															children: [
																inv.homeDeliveryItemCount ?? 0,
																"H /",
																" ",
																inv.storePickupItemCount ?? 0,
																"P"
															]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-3 py-2 text-right font-mono tabular-nums",
														children: formatPaiseToInr(inv.invoiceTotalPaise)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-3 py-2 text-right font-mono tabular-nums",
														children: inv.invoiceStatus === "VOIDED" ? "—" : formatPaiseToInr(inv.remainingAmountPaise)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-3 py-2",
														children: inv.invoiceStatus === "VOIDED" ? t("finance:invoices.invoiceStatus.VOIDED") : t(`finance:invoices.paymentStatus.${resolvedPaymentStatus}`, { defaultValue: resolvedPaymentStatus.replace(/_/g, " ") })
													})
												] }, inv._id);
											})
										})]
									})
								})
							] })
						]
					}),
					tab === "fulfilment-operations" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-900",
									children: t("finance:expensesReports.reports.operations.heading")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-600",
									children: t("finance:expensesReports.reports.operations.subtitle")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											"aria-label": t("finance:expensesReports.expenses.page.filters.fromDateAria"),
											value: fromDate,
											onChange: (e) => setFromDate(e.target.value),
											className: "min-h-[38px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											"aria-label": t("finance:expensesReports.expenses.page.filters.toDateAria"),
											value: toDate,
											onChange: (e) => setToDate(e.target.value),
											className: "min-h-[38px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											"aria-label": t("finance:expensesReports.reports.fulfilmentFilterAria"),
											value: opsFulfilmentMode,
											onChange: (e) => setOpsFulfilmentMode(e.target.value),
											className: "min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-medium bg-white",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "ALL",
													children: t("finance:expensesReports.reports.fulfilmentModes.ALL")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "HOME_DELIVERY",
													children: t("finance:expensesReports.reports.fulfilmentModes.HOME_DELIVERY")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "STORE_PICKUP",
													children: t("finance:expensesReports.reports.fulfilmentModes.STORE_PICKUP")
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											"aria-label": t("finance:expensesReports.reports.operations.shiftFilterAria"),
											value: opsShift,
											onChange: (e) => setOpsShift(e.target.value),
											className: "min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-medium bg-white",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "ALL",
													children: t("finance:expensesReports.reports.operations.shifts.ALL")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "MORNING",
													children: t("finance:expensesReports.reports.operations.shifts.MORNING")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "EVENING",
													children: t("finance:expensesReports.reports.operations.shifts.EVENING")
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "search",
											value: opsSearch,
											onChange: (e) => setOpsSearch(e.target.value),
											placeholder: t("finance:expensesReports.reports.operations.searchPlaceholder"),
											className: "min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => void financeApi.exportFulfilmentOperationsCsv({
												fromDate,
												toDate,
												fulfilmentMode: opsFulfilmentMode,
												shift: opsShift,
												search: opsSearch.trim() || void 0
											}),
											className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.reports.exportCsv") })]
										})
									]
								})]
							}),
							opsReportQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:expensesReports.reports.operations.loading") }),
							opsReportQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportErrorAlert, {
								error: opsReportQuery.error,
								fallbackMessage: t("finance:expensesReports.reports.operations.loadError"),
								onRetry: () => void opsReportQuery.refetch()
							}),
							opsReportQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-6",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-slate-50 p-3.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-500",
														children: t("finance:expensesReports.reports.operations.homeSummaryCard")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
														children: [
															opsReportQuery.data.summary.homeDeliveryDeliveredCount,
															" /",
															" ",
															opsReportQuery.data.summary.homeDeliveryScheduledCount
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-500 tabular-nums",
														children: t("finance:expensesReports.reports.operations.homeSummarySub", {
															pending: opsReportQuery.data.summary.homeDeliveryPendingCount,
															notDeliv: opsReportQuery.data.summary.homeDeliveryNotDeliveredCount
														})
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-teal-50/50 p-3.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-600",
														children: t("finance:expensesReports.reports.operations.pickupSummaryCard")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "mt-1 font-mono text-lg font-bold text-teal-800 tabular-nums",
														children: [
															opsReportQuery.data.summary.pickupCollectedCount + opsReportQuery.data.summary.pickupPartiallyCollectedCount,
															" ",
															"/ ",
															opsReportQuery.data.summary.pickupScheduledCount
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-600 tabular-nums",
														children: t("finance:expensesReports.reports.operations.pickupSummarySub", {
															partial: opsReportQuery.data.summary.pickupPartiallyCollectedCount,
															pending: opsReportQuery.data.summary.pickupPendingCount,
															notColl: opsReportQuery.data.summary.pickupNotCollectedCount
														})
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-slate-50 p-3.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-500",
														children: t("finance:expensesReports.reports.operations.supplyValueCard")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums",
														children: formatPaiseToInr(opsReportQuery.data.summary.combinedMilkSupplyValuePaise)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-500 tabular-nums",
														children: t("finance:expensesReports.reports.operations.supplyValueSub", {
															home: formatPaiseToInr(opsReportQuery.data.summary.homeDeliverySupplyValuePaise),
															pickup: formatPaiseToInr(opsReportQuery.data.summary.storePickupSupplyValuePaise)
														})
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-amber-50/50 p-3.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-600",
														children: t("finance:expensesReports.reports.operations.subsModeCard")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
														children: opsReportQuery.data.subscriptionModes.totals.totalActiveOrPaused
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-600 tabular-nums",
														children: t("finance:expensesReports.reports.operations.subsModeSub", {
															home: opsReportQuery.data.subscriptionModes.totals.homeDeliveryCount,
															pickup: opsReportQuery.data.subscriptionModes.totals.storePickupCount,
															hybrid: opsReportQuery.data.subscriptionModes.totals.hybridCount
														})
													})
												]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-semibold text-slate-900",
											children: t("finance:expensesReports.reports.operations.productConsumptionTitle")
										}), opsReportQuery.data.productConsumption.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500",
											children: t("finance:expensesReports.reports.operations.noRecords")
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "overflow-x-auto rounded-xl border border-slate-200",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
												className: "min-w-full divide-y divide-slate-200 text-left text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
													className: "bg-slate-50 text-slate-600",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.product")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.scheduled")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.homeDelivered")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.pickupCollected")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.combinedActual")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.extraIncluded")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.uncollectedCancelled")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold text-right",
															children: t("finance:expensesReports.reports.operations.cols.supplyValue")
														})
													] })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
													className: "divide-y divide-slate-100",
													children: opsReportQuery.data.productConsumption.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 font-medium text-slate-900",
															children: p.productName
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 font-mono tabular-nums",
															children: formatQuantityWithUnit(p.scheduledQuantityBase, p.baseUnit, p.displayUnit)
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 font-mono tabular-nums",
															children: formatQuantityWithUnit(p.homeDeliveredQuantityBase, p.baseUnit, p.displayUnit)
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 font-mono tabular-nums",
															children: formatQuantityWithUnit(p.pickupCollectedQuantityBase, p.baseUnit, p.displayUnit)
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 font-mono font-semibold text-emerald-800 tabular-nums",
															children: formatQuantityWithUnit(p.combinedActualQuantityBase, p.baseUnit, p.displayUnit)
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 font-mono tabular-nums",
															children: p.extraIncludedQuantityBase > 0 ? formatQuantityWithUnit(p.extraIncludedQuantityBase, p.baseUnit, p.displayUnit) : "—"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3 py-2 font-mono text-[11px] tabular-nums",
															children: [
																formatQuantityWithUnit(p.notDeliveredQuantityBase + p.notCollectedQuantityBase, p.baseUnit, p.displayUnit),
																" ",
																"/",
																" ",
																formatQuantityWithUnit(p.cancelledQuantityBase, p.baseUnit, p.displayUnit)
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
															children: formatPaiseToInr(p.supplyValuePaise)
														})
													] }, p.productId))
												})]
											})
										})]
									}),
									opsReportQuery.data.dailySeries.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-semibold text-slate-900",
											children: t("finance:expensesReports.reports.operations.dailySeriesTitle")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "overflow-x-auto rounded-xl border border-slate-200",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
												className: "min-w-full divide-y divide-slate-200 text-left text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
													className: "bg-slate-50 text-slate-600",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.date")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.homeCounts")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.pickupCounts")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.pendingExcCanc")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold text-right",
															children: t("finance:expensesReports.reports.operations.cols.supplyValue")
														})
													] })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
													className: "divide-y divide-slate-100",
													children: opsReportQuery.data.dailySeries.map((day) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 font-mono",
															children: day.date
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3 py-2 font-mono tabular-nums",
															children: [
																day.homeDeliveryDeliveredCount,
																" /",
																" ",
																day.homeDeliveryScheduledCount
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3 py-2 font-mono tabular-nums",
															children: [
																day.pickupCollectedCount + day.pickupPartiallyCollectedCount,
																" ",
																"/ ",
																day.pickupScheduledCount,
																" (",
																day.pickupPartiallyCollectedCount,
																")"
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3 py-2 font-mono tabular-nums",
															children: [
																day.pendingCount,
																" /",
																" ",
																day.notCollectedOrDeliveredCount,
																" /",
																" ",
																day.cancelledCount
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
															children: formatPaiseToInr(day.supplyValuePaise)
														})
													] }, day.date))
												})]
											})
										})]
									}),
									opsReportQuery.data.employeeActivity.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-semibold text-slate-900",
											children: t("finance:expensesReports.reports.operations.employeeActivityTitle")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "overflow-x-auto rounded-xl border border-slate-200",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
												className: "min-w-full divide-y divide-slate-200 text-left text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
													className: "bg-slate-50 text-slate-600",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.staff")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.responsibility")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.homeActivity")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.pickupActivity")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold text-right",
															children: t("finance:expensesReports.reports.operations.cols.totalActions")
														})
													] })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
													className: "divide-y divide-slate-100",
													children: opsReportQuery.data.employeeActivity.map((emp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3 py-2",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "font-medium text-slate-900",
																	children: emp.fullName
																}),
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono text-[11px] text-slate-500",
																	children: [
																		"(",
																		emp.employeeCode,
																		")"
																	]
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 text-[11px] text-slate-700",
															children: emp.operationalResponsibility.replace(/_/g, " ")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3 py-2 font-mono tabular-nums",
															children: [
																emp.homeDeliveryCompletedCount,
																" deliv ·",
																" ",
																emp.homeDeliveryNotDeliveredCount,
																" exc"
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3 py-2 font-mono tabular-nums",
															children: [
																emp.pickupCollectedCount,
																" coll ·",
																" ",
																emp.pickupPartiallyCollectedCount,
																" part ·",
																" ",
																emp.pickupNotCollectedCount,
																" missed"
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
															children: emp.totalActionsCount
														})
													] }, emp.userId))
												})]
											})
										})]
									}),
									opsReportQuery.data.pendingAndUncollected.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-semibold text-slate-900",
											children: t("finance:expensesReports.reports.operations.pendingUncollectedTitle")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "overflow-x-auto rounded-xl border border-slate-200",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
												className: "min-w-full divide-y divide-slate-200 text-left text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
													className: "bg-slate-50 text-slate-600",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.unbilled.table.dateShift")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.unbilled.table.customer")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.unbilled.table.product")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.billing.table.fulfilment")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.billing.table.status")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold text-right",
															children: t("finance:expensesReports.reports.operations.cols.pendingQty")
														})
													] })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
													className: "divide-y divide-slate-100",
													children: opsReportQuery.data.pendingAndUncollected.slice(0, 100).map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3 py-2 font-mono",
															children: [
																row.deliveryDate,
																" ·",
																" ",
																t(`common:shifts.${row.deliveryShift}`, { defaultValue: row.deliveryShift })
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3 py-2",
															children: [
																row.customerName,
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono text-[11px] text-slate-500",
																	children: [
																		"(",
																		row.customerCode,
																		")"
																	]
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2",
															children: row.productName
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 text-[11px]",
															children: t(`finance:expensesReports.reports.fulfilmentModes.${row.fulfilmentMode}`, { defaultValue: row.fulfilmentMode })
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 font-mono text-[11px]",
															children: row.pickupStatus ?? row.status
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
															children: formatQuantityWithUnit(row.uncollectedOrPendingQuantityBase, row.baseUnit, row.displayUnit)
														})
													] }, row.itemId))
												})]
											})
										})]
									}),
									opsReportQuery.data.subscriptionModes.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-semibold text-slate-900",
											children: t("finance:expensesReports.reports.operations.subscriptionModesTitle")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "overflow-x-auto rounded-xl border border-slate-200",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
												className: "min-w-full divide-y divide-slate-200 text-left text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
													className: "bg-slate-50 text-slate-600",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.unbilled.table.customer")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.unbilled.table.product")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.operations.cols.qtyShift")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.billing.table.fulfilment")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2 font-semibold",
															children: t("finance:expensesReports.reports.billing.table.status")
														})
													] })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
													className: "divide-y divide-slate-100",
													children: opsReportQuery.data.subscriptionModes.items.slice(0, 100).map((sub) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3 py-2",
															children: [
																sub.customerName,
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono text-[11px] text-slate-500",
																	children: [
																		"(",
																		sub.customerCode,
																		")"
																	]
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2",
															children: sub.productName
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3 py-2 font-mono tabular-nums",
															children: [
																formatQuantityWithUnit(sub.quantityBase, sub.baseUnit, sub.displayUnit),
																" ",
																"·",
																" ",
																t(`common:shifts.${sub.deliveryShift}`, { defaultValue: sub.deliveryShift })
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-3 py-2 font-mono text-[11px]",
															children: [sub.fulfilmentMode, sub.hybridDefaultMode ? ` (${sub.hybridDefaultMode})` : ""]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-3 py-2 font-mono text-[11px]",
															children: sub.status
														})
													] }, sub.subscriptionId))
												})]
											})
										})]
									})
								]
							})
						]
					}),
					tab === "outstanding-dues" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-900",
									children: t("finance:expensesReports.reports.dues.heading")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-600",
									children: t("finance:expensesReports.reports.dues.subtitle")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void financeApi.exportOutstandingDuesCsv(),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.reports.exportCsv") })]
								})]
							}),
							duesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:expensesReports.reports.dues.loading") }),
							duesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportErrorAlert, {
								error: duesQuery.error,
								fallbackMessage: t("finance:expensesReports.reports.dues.loadError"),
								onRetry: () => void duesQuery.refetch()
							}),
							duesQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3 sm:grid-cols-6",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:expensesReports.reports.dues.aging.openingDues")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums",
											children: formatPaiseToInr(duesQuery.data.aging.openingDuesPaise)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:expensesReports.reports.dues.aging.notYetDue")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums",
											children: formatPaiseToInr(duesQuery.data.aging.notYetDuePaise)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:expensesReports.reports.dues.aging.overdue1to30")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-sm font-bold text-amber-800 tabular-nums",
											children: formatPaiseToInr(duesQuery.data.aging.overdue1to30Paise)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:expensesReports.reports.dues.aging.overdue31to60")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-sm font-bold text-amber-900 tabular-nums",
											children: formatPaiseToInr(duesQuery.data.aging.overdue31to60Paise)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:expensesReports.reports.dues.aging.overdue61to90")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-sm font-bold text-red-700 tabular-nums",
											children: formatPaiseToInr(duesQuery.data.aging.overdue61to90Paise)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("finance:expensesReports.reports.dues.aging.overdueOver90")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-sm font-bold text-red-800 tabular-nums",
											children: formatPaiseToInr(duesQuery.data.aging.overdueOver90Paise)
										})]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "min-w-full divide-y divide-slate-200 text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-slate-50 text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:expensesReports.reports.dues.table.customer")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold text-right",
												children: t("finance:expensesReports.reports.dues.table.openingDue")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold text-right",
												children: t("finance:expensesReports.reports.dues.table.notYetDue")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold text-right",
												children: t("finance:expensesReports.reports.dues.table.overdue")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold text-right",
												children: t("finance:expensesReports.reports.dues.table.netDue")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold text-right",
												children: t("finance:expensesReports.reports.dues.table.action")
											})
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: duesQuery.data.items.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-3 py-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: `/shop/customers/${row.customerId}`,
													className: "font-semibold text-teal-700 hover:underline",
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
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-right font-mono tabular-nums",
												children: formatPaiseToInr(row.openingDuePaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-right font-mono tabular-nums",
												children: formatPaiseToInr(row.notYetDuePaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-3 py-2 text-right font-mono tabular-nums text-red-700",
												children: [formatPaiseToInr(row.overduePaise), row.maxDaysOverdue > 0 ? ` ${t("finance:expensesReports.reports.dues.daysShort", { days: row.maxDaysOverdue })}` : ""]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
												children: formatPaiseToInr(row.netBalancePaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-right",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "inline-flex items-center justify-end gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setStatementCustomer({
															_id: row.customerId,
															customerCode: row.customerCode,
															fullName: row.fullName,
															status: row.status,
															mobile: row.mobile
														}),
														className: "inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, {
															className: "h-3.5 w-3.5 text-teal-700",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.reports.dues.statement") })]
													}), row.netBalancePaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setWhatsappTarget({
															type: "OUTSTANDING_REMINDER",
															customerId: row.customerId,
															titleHint: t("finance:expensesReports.reports.dues.reminderHint", { name: row.fullName })
														}),
														className: "inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
															className: "h-3.5 w-3.5",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.reports.dues.remind") })]
													})]
												})
											})
										] }, row.customerId))
									})]
								})
							})] })
						]
					}),
					tab === "collections" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-900",
									children: t("finance:expensesReports.reports.collections.heading")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										value: fromDate,
										onChange: (e) => setFromDate(e.target.value),
										className: "min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										value: toDate,
										onChange: (e) => setToDate(e.target.value),
										className: "min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
									})]
								})]
							}),
							collectionsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:expensesReports.reports.collections.loading") }),
							collectionsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportErrorAlert, {
								error: collectionsQuery.error,
								fallbackMessage: t("finance:expensesReports.reports.collections.loadError"),
								onRetry: () => void collectionsQuery.refetch()
							}),
							collectionsQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								collectionsQuery.data.historyNote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600",
									children: collectionsQuery.data.historyNote
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.collections.totalCollected")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums",
												children: formatPaiseToInr(collectionsQuery.data.summary.totalCollectedPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.collections.previousDues")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
												children: formatPaiseToInr(collectionsQuery.data.summary.previousMonthDuesCollectedPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.collections.currentDues")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
												children: formatPaiseToInr(collectionsQuery.data.summary.currentPeriodDuesCollectedPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.collections.advanceUnapplied")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-sky-700 tabular-nums",
												children: formatPaiseToInr(collectionsQuery.data.summary.advanceOrUnappliedCollectedPaise)
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-2 gap-2.5 sm:grid-cols-5",
									children: collectionsQuery.data.byMethod.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 p-3 text-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-500",
												children: formatPaymentMethodLabel(m.method)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono font-bold text-slate-900 tabular-nums",
												children: formatPaiseToInr(m.amountPaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500 tabular-nums",
												children: t("finance:expensesReports.reports.collections.receiptsCount", { count: m.count })
											})
										]
									}, m.method))
								})
							] })
						]
					}),
					tab === "advances" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-900",
									children: t("finance:expensesReports.reports.advances.heading")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-600",
									children: t("finance:expensesReports.reports.advances.subtitle")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void financeApi.exportAdvancesCsv(),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.reports.exportCsv") })]
								})]
							}),
							advancesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:expensesReports.reports.advances.loading") }),
							advancesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportErrorAlert, {
								error: advancesQuery.error,
								fallbackMessage: t("finance:expensesReports.reports.advances.loadError"),
								onRetry: () => void advancesQuery.refetch()
							}),
							advancesQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-slate-50 p-3.5 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-600",
										children: [t("finance:expensesReports.reports.advances.totalLiability"), " "]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-base font-bold text-emerald-700 tabular-nums",
										children: formatPaiseToInr(advancesQuery.data.totalAdvanceBalancePaise)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500 ml-2 tabular-nums",
										children: t("finance:expensesReports.reports.advances.customersCount", { count: advancesQuery.data.customersCount })
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "min-w-full divide-y divide-slate-200 text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-slate-50 text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:expensesReports.reports.advances.table.customer")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold text-right",
												children: t("finance:expensesReports.reports.advances.table.unappliedAdvance")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:expensesReports.reports.advances.table.sources")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold text-right",
												children: t("finance:expensesReports.reports.advances.table.action")
											})
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: advancesQuery.data.items.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-3 py-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: `/shop/customers/${row.customerId}`,
													className: "font-semibold text-teal-700 hover:underline",
													children: row.fullName
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-mono text-[11px] text-slate-500",
													children: row.customerCode
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-right font-mono font-semibold tabular-nums text-emerald-700",
												children: formatPaiseToInr(row.unappliedAdvancePaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-slate-600",
												children: row.creditSources.map((cs) => `${cs.label}${cs.isRefundable === false ? t("finance:expensesReports.reports.advances.promoTag") : ""}: ${formatPaiseToInr(cs.availableAmountPaise)}`).join(" · ")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-right",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "inline-flex items-center justify-end gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setStatementCustomer({
															_id: row.customerId,
															customerCode: row.customerCode,
															fullName: row.fullName,
															status: row.status,
															mobile: row.mobile
														}),
														className: "inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, {
															className: "h-3.5 w-3.5 text-teal-700",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.reports.advances.statement") })]
													}), row.unappliedAdvancePaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setWhatsappTarget({
															type: "ADVANCE_BALANCE",
															customerId: row.customerId,
															titleHint: t("finance:expensesReports.reports.advances.advanceHint", { name: row.fullName })
														}),
														className: "inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
															className: "h-3.5 w-3.5",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.reports.advances.notify") })]
													})]
												})
											})
										] }, row.customerId))
									})]
								})
							})] })
						]
					}),
					tab === "expenses" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-900",
									children: t("finance:expensesReports.reports.expensesSummary.heading")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										value: fromDate,
										onChange: (e) => setFromDate(e.target.value),
										className: "min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										value: toDate,
										onChange: (e) => setToDate(e.target.value),
										className: "min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
									})]
								})]
							}),
							expensesReportQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:expensesReports.reports.expensesSummary.loading") }),
							expensesReportQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportErrorAlert, {
								error: expensesReportQuery.error,
								fallbackMessage: t("finance:expensesReports.reports.expensesSummary.loadError"),
								onRetry: () => void expensesReportQuery.refetch()
							}),
							expensesReportQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-slate-50 p-3.5 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-600",
										children: [t("finance:expensesReports.reports.expensesSummary.totalPosted"), " "]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-base font-bold text-slate-900 tabular-nums",
										children: formatPaiseToInr(expensesReportQuery.data.summary.totalExpensesPaise)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500 ml-2 tabular-nums",
										children: t("finance:expensesReports.reports.expensesSummary.entriesCount", { count: expensesReportQuery.data.summary.expensesCount })
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 p-4 space-y-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-semibold text-slate-900",
										children: t("finance:expensesReports.reports.expensesSummary.byCategory")
									}), expensesReportQuery.data.byCategory.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between py-1 border-b border-slate-100 last:border-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											c.categoryName,
											" (",
											c.count,
											")"
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-semibold tabular-nums",
											children: formatPaiseToInr(c.amountPaise)
										})]
									}, c.categoryName))]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 p-4 space-y-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-semibold text-slate-900",
										children: t("finance:expensesReports.reports.expensesSummary.byMethod")
									}), expensesReportQuery.data.byMethod.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between py-1 border-b border-slate-100 last:border-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											formatPaymentMethodLabel(m.method),
											" (",
											m.count,
											")"
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-semibold tabular-nums",
											children: formatPaiseToInr(m.amountPaise)
										})]
									}, m.method))]
								})]
							})] })
						]
					}),
					tab === "cash-movement" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-900",
									children: t("finance:expensesReports.reports.cashMovement.heading")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											value: fromDate,
											onChange: (e) => setFromDate(e.target.value),
											className: "min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											value: toDate,
											onChange: (e) => setToDate(e.target.value),
											className: "min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => void financeApi.exportCashMovementCsv({
												fromDate,
												toDate
											}),
											className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.reports.exportCsv") })]
										})
									]
								})]
							}),
							cashQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:expensesReports.reports.cashMovement.loading") }),
							cashQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportErrorAlert, {
								error: cashQuery.error,
								fallbackMessage: t("finance:expensesReports.reports.cashMovement.loadError"),
								onRetry: () => void cashQuery.refetch()
							}),
							cashQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								cashQuery.data.historyNote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600",
									children: cashQuery.data.historyNote
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.cashMovement.totalInflow")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums",
												children: formatPaiseToInr(cashQuery.data.summary.totalInflowPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.cashMovement.expensesOutflow")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
												children: formatPaiseToInr(cashQuery.data.summary.totalExpensesOutflowPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.cashMovement.refundsOutflow")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums",
												children: formatPaiseToInr(cashQuery.data.summary.totalRefundsOutflowPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.cashMovement.netMovement")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-teal-800 tabular-nums",
												children: formatPaiseToInr(cashQuery.data.summary.netRecordedCashMovementPaise ?? cashQuery.data.summary.netCashFlowPaise)
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-x-auto",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
										className: "min-w-full divide-y divide-slate-200 text-left text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
											className: "bg-slate-50 text-slate-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold",
													children: t("finance:expensesReports.reports.cashMovement.table.paymentMode")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold text-right",
													children: t("finance:expensesReports.reports.cashMovement.table.inflow")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold text-right",
													children: t("finance:expensesReports.reports.cashMovement.table.outflow")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold text-right",
													children: t("finance:expensesReports.reports.cashMovement.table.net")
												})
											] })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-slate-100",
											children: cashQuery.data.byMethod.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 font-semibold text-slate-900",
													children: formatPaymentMethodLabel(row.method)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 text-right font-mono tabular-nums text-emerald-700",
													children: formatPaiseToInr(row.inflowPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 text-right font-mono tabular-nums text-red-700",
													children: formatPaiseToInr(row.outflowPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
													children: formatPaiseToInr(row.netPaise)
												})
											] }, row.method))
										})]
									})
								})
							] })
						]
					}),
					tab === "unbilled" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-900",
									children: t("finance:expensesReports.reports.unbilled.heading")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											"aria-label": t("finance:expensesReports.reports.fulfilmentFilterAria"),
											value: unbilledFulfilmentMode,
											onChange: (e) => setUnbilledFulfilmentMode(e.target.value),
											className: "min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-medium bg-white",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "ALL",
													children: t("finance:expensesReports.reports.fulfilmentModes.ALL")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "HOME_DELIVERY",
													children: t("finance:expensesReports.reports.fulfilmentModes.HOME_DELIVERY")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "STORE_PICKUP",
													children: t("finance:expensesReports.reports.fulfilmentModes.STORE_PICKUP")
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "month",
											value: unbilledMonth,
											onChange: (e) => setUnbilledMonth(e.target.value),
											className: "min-h-[38px] rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => void financeApi.exportUnbilledDeliveriesCsv(unbilledMonth || void 0, unbilledFulfilmentMode),
											className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.reports.exportCsv") })]
										})
									]
								})]
							}),
							unbilledQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:expensesReports.reports.unbilled.loading") }),
							unbilledQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportErrorAlert, {
								error: unbilledQuery.error,
								fallbackMessage: t("finance:expensesReports.reports.unbilled.loadError"),
								onRetry: () => void unbilledQuery.refetch()
							}),
							unbilledQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3 sm:grid-cols-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.unbilled.billableUnbilled")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums",
												children: formatPaiseToInr(unbilledQuery.data.summary.billablePaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500 tabular-nums",
												children: t("finance:expensesReports.reports.unbilled.itemsCount", { count: unbilledQuery.data.summary.billableCount })
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.unbilled.preCutoverExcluded")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-slate-700 tabular-nums",
												children: formatPaiseToInr(unbilledQuery.data.summary.preCutoverPaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500 tabular-nums",
												children: t("finance:expensesReports.reports.unbilled.itemsCount", { count: unbilledQuery.data.summary.preCutoverCount })
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3.5 col-span-2 sm:col-span-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.unbilled.totalUnlocked")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
												children: formatPaiseToInr(unbilledQuery.data.summary.totalUnbilledPaise)
											}),
											(unbilledQuery.data.summary.storePickupCount ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500 tabular-nums",
												children: t("finance:expensesReports.reports.unbilled.fulfilmentSplit", {
													home: formatPaiseToInr(unbilledQuery.data.summary.homeDeliveryPaise ?? 0),
													pickup: formatPaiseToInr(unbilledQuery.data.summary.storePickupPaise ?? 0)
												})
											})
										]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "min-w-full divide-y divide-slate-200 text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-slate-50 text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:expensesReports.reports.unbilled.table.dateShift")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:expensesReports.reports.unbilled.table.customer")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:expensesReports.reports.unbilled.table.product")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:expensesReports.reports.billing.table.fulfilment")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold",
												children: t("finance:expensesReports.reports.unbilled.table.cutover")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-2 font-semibold text-right",
												children: t("finance:expensesReports.reports.unbilled.table.amount")
											})
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: unbilledQuery.data.items.slice(0, 100).map((it) => {
											const mode = it.fulfilmentMode ?? "HOME_DELIVERY";
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3 py-2 font-mono",
													children: [
														it.deliveryDate,
														" ·",
														" ",
														t(`common:shifts.${it.deliveryShift}`, { defaultValue: it.deliveryShift })
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2",
													children: it.customer?.fullName ?? t("finance:expensesReports.reports.customerFallback")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2",
													children: it.productNameSnapshot
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 text-[11px] text-slate-700",
													children: t(`finance:expensesReports.reports.fulfilmentModes.${mode}`, { defaultValue: mode })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2",
													children: it.isPreCutover ? t("finance:expensesReports.reports.unbilled.preCutoverBadge") : t("finance:expensesReports.reports.unbilled.billableBadge")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
													children: formatPaiseToInr(it.actualAmountPaise)
												})
											] }, it._id);
										})
									})]
								})
							})] })
						]
					}),
					tab === "opening-balances" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:expensesReports.reports.openingBalances.heading")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600",
								children: t("finance:expensesReports.reports.openingBalances.subtitle")
							})] }),
							migrationFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `rounded-xl border p-3 text-xs flex items-center gap-2 ${migrationFeedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`,
								children: [migrationFeedback.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: migrationFeedback.text })]
							}),
							openingPreviewQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:expensesReports.reports.openingBalances.loading") }),
							openingPreviewQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportErrorAlert, {
								error: openingPreviewQuery.error,
								fallbackMessage: t("finance:expensesReports.reports.openingBalances.loadError"),
								onRetry: () => void openingPreviewQuery.refetch()
							}),
							openingPreviewQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500",
													children: t("finance:expensesReports.reports.openingBalances.pendingDues")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-lg font-bold text-red-700 tabular-nums",
													children: formatPaiseToInr(openingPreviewQuery.data.summary.totalPendingDuesPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500 tabular-nums",
													children: t("finance:expensesReports.reports.openingBalances.customersCount", { count: openingPreviewQuery.data.summary.pendingDuesCount })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500",
													children: t("finance:expensesReports.reports.openingBalances.pendingAdvances")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums",
													children: formatPaiseToInr(openingPreviewQuery.data.summary.totalPendingAdvancesPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500 tabular-nums",
													children: t("finance:expensesReports.reports.openingBalances.customersCount", { count: openingPreviewQuery.data.summary.pendingAdvancesCount })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.openingBalances.alreadyImported")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
												children: openingPreviewQuery.data.summary.alreadyConsumedCount
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:expensesReports.reports.openingBalances.preCutoverOverlaps")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums",
												children: openingPreviewQuery.data.summary.overlapCount
											})]
										})
									]
								}),
								!isReadOnly && openingPreviewQuery.data.summary.pendingDuesCount + openingPreviewQuery.data.summary.pendingAdvancesCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-start gap-2 text-xs text-slate-800 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: migrationConfirm,
											onChange: (e) => setMigrationConfirm(e.target.checked),
											className: "mt-0.5 h-4 w-4 accent-teal-700"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.reports.openingBalances.confirmCheckbox", { convention: openingPreviewQuery.data.cutoverConvention }) })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: !migrationConfirm || initializeOpeningMutation.isPending,
										onClick: () => initializeOpeningMutation.mutate(),
										className: "min-h-[40px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
										children: initializeOpeningMutation.isPending ? t("finance:expensesReports.reports.openingBalances.importing") : t("finance:expensesReports.reports.openingBalances.initializeButton")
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
													className: "px-3 py-2 font-semibold",
													children: t("finance:expensesReports.reports.openingBalances.table.customer")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold",
													children: t("finance:expensesReports.reports.openingBalances.table.type")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold text-right",
													children: t("finance:expensesReports.reports.openingBalances.table.amount")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold",
													children: t("finance:expensesReports.reports.openingBalances.table.asOfDate")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold",
													children: t("finance:expensesReports.reports.openingBalances.table.status")
												})
											] })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-slate-100",
											children: openingPreviewQuery.data.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3 py-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: `/shop/customers/${item.customerId}`,
														className: "font-semibold text-teal-700 hover:underline",
														children: item.fullName
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-mono text-[11px] text-slate-500",
														children: item.customerCode
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2",
													children: t(`finance:expensesReports.reports.openingBalances.types.${item.openingBalanceType}`, { defaultValue: item.openingBalanceType })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
													children: formatPaiseToInr(item.openingBalancePaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 font-mono",
													children: item.openingBalanceAsOfDate ?? "—"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2",
													children: item.openingBalanceConsumed ? t("finance:expensesReports.reports.openingBalances.statusImported", { entry: item.ledgerEntryNumber ?? t("finance:expensesReports.reports.openingBalances.statusDoneFallback") }) : item.preCutoverUnbilledDeliveriesCount > 0 ? t("finance:expensesReports.reports.openingBalances.statusPendingOverlap", { count: item.preCutoverUnbilledDeliveriesCount }) : t("finance:expensesReports.reports.openingBalances.statusPendingImport")
												})
											] }, item.customerId))
										})]
									})
								})
							] })
						]
					}),
					tab === "reconciliation" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-900",
									children: t("finance:expensesReports.reports.reconciliation.heading")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-600",
									children: t("finance:expensesReports.reports.reconciliation.subtitle")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void reconciliationQuery.refetch(),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.reports.reconciliation.rerunButton") })]
								})]
							}),
							reconciliationQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:expensesReports.reports.reconciliation.loading") }),
							reconciliationQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportErrorAlert, {
								error: reconciliationQuery.error,
								fallbackMessage: t("finance:expensesReports.reports.reconciliation.loadError"),
								onRetry: () => void reconciliationQuery.refetch()
							}),
							reconciliationQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `rounded-xl border p-4 text-xs flex items-center gap-2.5 ${reconciliationQuery.data.healthy ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900"}`,
								children: [reconciliationQuery.data.healthy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-5 w-5 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-5 w-5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold",
									children: reconciliationQuery.data.healthy ? t("finance:expensesReports.reports.reconciliation.healthy") : t("finance:expensesReports.reports.reconciliation.unhealthy", {
										errors: reconciliationQuery.data.summary.errorCount,
										warnings: reconciliationQuery.data.summary.warningCount
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-mono text-[11px] mt-0.5",
									children: t("finance:expensesReports.reports.reconciliation.checkedSummary", {
										customers: reconciliationQuery.data.summary.customersChecked,
										invoices: reconciliationQuery.data.summary.invoicesChecked,
										payments: reconciliationQuery.data.summary.paymentsChecked,
										deliveries: reconciliationQuery.data.summary.lockedDeliveryItemsChecked
									})
								})] })]
							}), reconciliationQuery.data.anomalies.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2 text-xs",
								children: reconciliationQuery.data.anomalies.map((an, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 p-3 flex items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-mono font-semibold text-slate-900",
										children: [
											"[",
											an.severity,
											"] ",
											an.invariantCode,
											" (",
											an.entityType,
											")"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-700 mt-0.5",
										children: an.message
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-[11px] text-slate-500",
										children: an.entityId
									})]
								}, `${an.invariantCode}-${an.entityId}-${idx}`))
							})] })
						]
					})
				]
			}),
			whatsappTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppShareModal, {
				target: whatsappTarget,
				onClose: () => setWhatsappTarget(null)
			}),
			statementCustomer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccountStatementModal, {
				customer: statementCustomer,
				onClose: () => setStatementCustomer(null)
			})
		]
	});
}
export { FinanceReportsPage };
