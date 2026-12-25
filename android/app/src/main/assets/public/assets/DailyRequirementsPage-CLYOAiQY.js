import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Xt as CalendarDays, cn as require_react, f as TriangleAlert, jt as ClipboardList, qt as Calendar } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as customerSubscriptionApi } from "./customerSubscriptionApi-BCqvUk2F.js";
import { C as getTodayIstIsoDate, b as formatUnitTotalsSummary, g as formatQuantityWithUnit, l as formatFrequencyLabel, p as formatPaiseToInr } from "./formatters-CO7nw2SC.js";
// src/features/shop/DailyRequirementsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function DailyRequirementsPage() {
	const { t } = useTranslation(["shop", "common"]);
	const [date, setDate] = (0, import_react.useState)(getTodayIstIsoDate());
	const reqQuery = useQuery({
		queryKey: ["daily-requirements", date],
		queryFn: () => customerSubscriptionApi.getDailyRequirements(date),
		enabled: /^\d{4}-\d{2}-\d{2}$/.test(date)
	});
	const data = reqQuery.data;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		title: t("shop:operations.dailyRequirements.pageTitle"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, {
							className: "h-4 w-4 text-teal-700",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:operations.dailyRequirements.headerTitle")
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-slate-600",
						children: t("shop:operations.dailyRequirements.headerSubtitle")
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, {
							className: "h-4 w-4 text-slate-500",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							"aria-label": t("shop:operations.dailyRequirements.forecastDateAria"),
							value: date,
							onChange: (e) => setDate(e.target.value),
							className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs bg-white"
						})]
					})]
				}),
				reqQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:operations.dailyRequirements.loading") }),
				reqQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
					children: reqQuery.error instanceof Error ? reqQuery.error.message : t("shop:operations.dailyRequirements.loadError")
				}),
				data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 bg-white p-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-medium text-slate-500",
										children: [
											data.label,
											" (",
											data.date,
											" ·",
											" ",
											t(`common:weekdaysShort.${data.weekday.slice(0, 3)}`),
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-mono text-lg font-bold text-slate-900 tabular-nums",
										children: formatUnitTotalsSummary(data.totalsByUnit)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-600 tabular-nums",
										children: t("shop:operations.dailyRequirements.kpi.customersLinesSummary", {
											customers: data.scheduledCustomersCount,
											lines: data.expectedDeliveryLinesCount
										})
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 bg-white p-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: t("shop:operations.dailyRequirements.kpi.morningTitle")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-mono text-lg font-bold text-teal-700 tabular-nums",
										children: formatUnitTotalsSummary(data.morningTotalsByUnit)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-600 tabular-nums",
										children: t("shop:operations.dailyRequirements.kpi.morningLinesCount", { count: data.morningTotalsByUnit.reduce((acc, r) => acc + r.linesCount, 0) })
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 bg-white p-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: t("shop:operations.dailyRequirements.kpi.eveningTitle")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-mono text-lg font-bold text-sky-700 tabular-nums",
										children: formatUnitTotalsSummary(data.eveningTotalsByUnit)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-600 tabular-nums",
										children: t("shop:operations.dailyRequirements.kpi.eveningLinesCount", { count: data.eveningTotalsByUnit.reduce((acc, r) => acc + r.linesCount, 0) })
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 bg-white p-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: t("shop:operations.dailyRequirements.kpi.unassignedTitle")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `mt-2 font-mono text-2xl font-bold tabular-nums ${data.unassignedDeliveriesCount > 0 ? "text-amber-700" : "text-slate-900"}`,
										children: data.unassignedDeliveriesCount
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-600 tabular-nums",
										children: t("shop:operations.dailyRequirements.kpi.unassignedSummary", { count: data.unassignedSummary.customersCount })
									})
								]
							})
						]
					}),
					data.warnings.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-1 text-xs text-amber-950",
						children: data.warnings.map((w, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: w })]
						}, idx))
					}),
					(data.phase5Summary || data.breakdownByUnit && data.breakdownByUnit.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, {
										className: "h-4 w-4 text-teal-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-semibold text-slate-900",
										children: t("shop:operations.dailyRequirements.adjustments.title")
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/shop/operations/calendar",
									className: "text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap",
									children: t("shop:operations.dailyRequirements.adjustments.openCalendarLink")
								})]
							}),
							data.phase5Summary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("shop:operations.dailyRequirements.adjustments.suppressed")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 font-mono text-base font-bold text-amber-800 tabular-nums",
												children: data.phase5Summary.suppressedOccurrencesCount
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] text-slate-500",
												children: t("shop:operations.dailyRequirements.adjustments.suppressedBreakdown", {
													vac: data.phase5Summary.vacationSuppressedCount,
													skip: data.phase5Summary.skipSuppressedCount,
													hol: data.phase5Summary.holidaySuppressedCount
												})
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("shop:operations.dailyRequirements.adjustments.qtyOverrides")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 font-mono text-base font-bold text-sky-800 tabular-nums",
											children: data.phase5Summary.quantityOverrideLinesCount
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("shop:operations.dailyRequirements.adjustments.plannedExtras")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 font-mono text-base font-bold text-teal-800 tabular-nums",
											children: data.phase5Summary.plannedExtraLinesCount
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("shop:operations.dailyRequirements.adjustments.staffOnLeave")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 font-mono text-base font-bold text-slate-900 tabular-nums",
											children: data.phase5Summary.employeesOnLeaveCount
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("shop:operations.dailyRequirements.adjustments.tempCoverage")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 font-mono text-base font-bold text-teal-700 tabular-nums",
											children: data.phase5Summary.temporaryCoverageLinesCount
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("shop:operations.dailyRequirements.adjustments.coverageGaps")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `mt-0.5 font-mono text-base font-bold tabular-nums ${data.phase5Summary.coverageIssuesCount > 0 ? "text-red-700" : "text-slate-700"}`,
											children: data.phase5Summary.coverageIssuesCount
										})]
									})
								]
							}),
							data.breakdownByUnit && data.breakdownByUnit.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5",
								children: data.breakdownByUnit.map((bu) => {
									const du = bu.baseUnit === "ML" ? "LITRE" : bu.baseUnit === "GRAM" ? "KG" : bu.baseUnit;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-slate-700",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												t("shop:operations.dailyRequirements.adjustments.baseRecurring"),
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: formatQuantityWithUnit(bu.originalRecurringQuantityBase, bu.baseUnit, du) })
											] }),
											bu.vacationReductionBase > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-amber-800",
												children: [
													t("shop:operations.dailyRequirements.adjustments.vacation"),
													" ",
													formatQuantityWithUnit(bu.vacationReductionBase, bu.baseUnit, du)
												]
											}),
											bu.skipReductionBase > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-slate-600",
												children: [
													t("shop:operations.dailyRequirements.adjustments.skips"),
													" ",
													formatQuantityWithUnit(bu.skipReductionBase, bu.baseUnit, du)
												]
											}),
											bu.holidayReductionBase > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-amber-900",
												children: [
													t("shop:operations.dailyRequirements.adjustments.holiday"),
													" ",
													formatQuantityWithUnit(bu.holidayReductionBase, bu.baseUnit, du)
												]
											}),
											bu.overrideDeltaBase !== 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-sky-800",
												children: [
													bu.overrideDeltaBase > 0 ? t("shop:operations.dailyRequirements.adjustments.plusOverride") : t("shop:operations.dailyRequirements.adjustments.minusOverride"),
													" ",
													formatQuantityWithUnit(Math.abs(bu.overrideDeltaBase), bu.baseUnit, du)
												]
											}),
											bu.plannedExtraQuantityBase > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-teal-800",
												children: [
													t("shop:operations.dailyRequirements.adjustments.extras"),
													" ",
													formatQuantityWithUnit(bu.plannedExtraQuantityBase, bu.baseUnit, du)
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-bold text-slate-900",
												children: [
													t("shop:operations.dailyRequirements.adjustments.finalExpected"),
													" ",
													formatQuantityWithUnit(bu.finalExpectedQuantityBase, bu.baseUnit, du)
												]
											})
										]
									}, bu.baseUnit);
								})
							})
						]
					}),
					data.expectedDeliveryLinesCount === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						title: t("shop:operations.dailyRequirements.emptyTitle", { date: data.date }),
						description: t("shop:operations.dailyRequirements.emptyDescription")
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: t("shop:operations.dailyRequirements.productTotals.title")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto rounded-xl border border-slate-200",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "min-w-full divide-y divide-slate-200 text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-slate-50 text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("shop:operations.dailyRequirements.productTotals.product")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("shop:operations.dailyRequirements.productTotals.morning")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("shop:operations.dailyRequirements.productTotals.evening")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold text-right",
												children: t("shop:operations.dailyRequirements.productTotals.totalExpected")
											})
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: data.productTotals.map((pt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-3.5 py-2.5 font-medium text-slate-900",
												children: [
													pt.productName,
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono text-[11px] text-slate-500",
														children: [
															"(",
															pt.productCode,
															")"
														]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5 font-mono tabular-nums text-slate-700",
												children: pt.morningQuantityBase > 0 ? `${formatQuantityWithUnit(pt.morningQuantityBase, pt.baseUnit, pt.displayUnit)} (${pt.morningLinesCount})` : "—"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5 font-mono tabular-nums text-slate-700",
												children: pt.eveningQuantityBase > 0 ? `${formatQuantityWithUnit(pt.eveningQuantityBase, pt.baseUnit, pt.displayUnit)} (${pt.eveningLinesCount})` : "—"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-3.5 py-2.5 font-mono font-bold tabular-nums text-right text-slate-900",
												children: [
													formatQuantityWithUnit(pt.totalQuantityBase, pt.baseUnit, pt.displayUnit),
													" ",
													"(",
													pt.totalLinesCount,
													")"
												]
											})
										] }, pt.productId))
									})]
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-5 lg:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("shop:operations.dailyRequirements.employeeTotals.title", { count: data.employeeTotals.length })
								}), data.employeeTotals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("shop:operations.dailyRequirements.employeeTotals.empty")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-2.5",
									children: data.employeeTotals.map((emp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 p-3.5 text-xs space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-slate-900",
												children: [
													emp.employeeCode,
													" · ",
													emp.employeeName
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-slate-600 tabular-nums",
												children: t("shop:operations.dailyRequirements.employeeTotals.customersLines", {
													customers: emp.scheduledCustomersCount,
													lines: emp.expectedDeliveryLinesCount
												})
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-700 font-mono tabular-nums",
											children: emp.productTotals.map((pt) => `${pt.productName}: ${formatQuantityWithUnit(pt.totalQuantityBase, pt.baseUnit, pt.displayUnit)}`).join(" · ")
										})]
									}, emp.employeeId))
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("shop:operations.dailyRequirements.routeTotals.title", { count: data.routeTotals.length })
								}), data.routeTotals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("shop:operations.dailyRequirements.routeTotals.empty")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-2.5",
									children: data.routeTotals.map((rt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 p-3.5 text-xs space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-slate-900",
												children: [
													rt.routeCode,
													" · ",
													rt.routeName
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-slate-600 tabular-nums",
												children: t("shop:operations.dailyRequirements.routeTotals.customersLines", {
													customers: rt.scheduledCustomersCount,
													lines: rt.expectedDeliveryLinesCount
												})
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-700 font-mono tabular-nums",
											children: rt.productTotals.map((pt) => `${pt.productName}: ${formatQuantityWithUnit(pt.totalQuantityBase, pt.baseUnit, pt.displayUnit)}`).join(" · ")
										})]
									}, rt.routeId))
								})]
							})]
						}),
						data.unassignedSummary.customersCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-amber-950",
									children: t("shop:operations.dailyRequirements.unassigned.title", {
										date: data.date,
										count: data.unassignedSummary.customersCount
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/shop/customers?unassigned=1",
									className: "text-xs font-semibold text-teal-700 hover:underline",
									children: t("shop:operations.dailyRequirements.unassigned.assignStaffLink")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 gap-2.5 sm:grid-cols-2",
								children: data.unassignedSummary.customers.map((uc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-amber-200 bg-white p-3 text-xs space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: `/shop/customers/${uc.customerId}`,
											className: "font-semibold text-teal-700 hover:underline",
											children: [
												uc.customerCode,
												" · ",
												uc.fullName
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-600",
											children: uc.addressLine1
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-slate-800",
											children: uc.lines.map((l) => `${l.productName} ${formatQuantityWithUnit(l.quantityBase, l.baseUnit, l.displayUnit)} (${l.deliveryShift})`).join(" · ")
										})
									]
								}, uc.customerId))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: t("shop:operations.dailyRequirements.customerLines.title", { count: data.customerLines.length })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto rounded-xl border border-slate-200",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "min-w-full divide-y divide-slate-200 text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-slate-50 text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("shop:operations.dailyRequirements.customerLines.customer")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("shop:operations.dailyRequirements.customerLines.product")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("shop:operations.dailyRequirements.customerLines.shift")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("shop:operations.dailyRequirements.customerLines.qty")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("shop:operations.dailyRequirements.customerLines.employeeRoute")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold text-right",
												children: t("shop:operations.dailyRequirements.customerLines.estCharge")
											})
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: data.customerLines.map((line, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "hover:bg-slate-50/70",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3.5 py-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: `/shop/customers/${line.customerId}`,
														className: "font-semibold text-teal-700 hover:underline",
														children: line.customerName
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-mono text-[11px] text-slate-500",
														children: [line.customerCode, line.deliverySequence ? ` · #${line.deliverySequence}` : ""]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3.5 py-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "font-medium text-slate-900",
														children: [line.productName, line.isPlannedExtra && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "ml-1.5 text-[11px] font-semibold text-teal-700",
															children: t("shop:operations.dailyRequirements.customerLines.plannedExtraDot")
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-500",
														children: line.frequency === "PLANNED_EXTRA" ? t("shop:operations.dailyRequirements.customerLines.plannedExtra") : formatFrequencyLabel(line.frequency)
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5 text-slate-700",
													children: t(`shop:staff.shifts.${line.deliveryShift}`, { defaultValue: line.deliveryShift })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5 font-mono font-semibold tabular-nums text-slate-900",
													children: line.isQuantityOverride && line.regularQuantityBase !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-slate-400 font-normal mr-1",
														children: [
															t("shop:operations.dailyRequirements.customerLines.regularPrefix"),
															" ",
															formatQuantityWithUnit(line.regularQuantityBase, line.baseUnit, line.displayUnit),
															" ",
															"→"
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-sky-800",
														children: formatQuantityWithUnit(line.quantityBase, line.baseUnit, line.displayUnit)
													})] }) : formatQuantityWithUnit(line.quantityBase, line.baseUnit, line.displayUnit)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3.5 py-2.5 text-slate-700",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: line.assignedEmployeeName ?? t("shop:operations.dailyRequirements.customerLines.unassigned") }),
														line.isTemporaryCoverage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] font-medium text-teal-700",
															children: t("shop:operations.dailyRequirements.customerLines.temporaryCoverage", { name: line.originalEmployeeName ?? t("shop:operations.dailyRequirements.customerLines.regularStaffFallback") })
														}),
														line.coverageIssue && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] font-medium text-amber-800",
															children: line.coverageIssue
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] text-slate-500",
															children: line.routeName ?? t("shop:operations.dailyRequirements.customerLines.noRoute")
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-2.5 font-mono font-semibold tabular-nums text-right text-slate-900",
													children: line.estimatedAmountPaise !== null && line.estimatedAmountPaise !== void 0 ? formatPaiseToInr(line.estimatedAmountPaise) : t("shop:operations.dailyRequirements.customerLines.rateMissing")
												})
											]
										}, `${line.subscriptionId}-${line.deliveryShift}-${idx}`))
									})]
								})
							})]
						})
					] })
				] })
			]
		})
	});
}
export { DailyRequirementsPage };
