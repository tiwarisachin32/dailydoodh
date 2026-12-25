import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { cn as require_react, j as Search, tn as ArrowRight } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as customerSubscriptionApi } from "./customerSubscriptionApi-BCqvUk2F.js";
import { t as productApi } from "./productApi-WAOosDww.js";
import { n as routeApi, t as shopEmployeeApi } from "./shopEmployeeApi-CTuiSdWQ.js";
import { _ as formatRatePerUnit, g as formatQuantityWithUnit, l as formatFrequencyLabel } from "./formatters-CO7nw2SC.js";
// src/features/shop/CustomerSubscriptionsOverviewPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function CustomerSubscriptionsOverviewPage() {
	const { t } = useTranslation(["shop", "common"]);
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [productId, setProductId] = (0, import_react.useState)("");
	const [employeeId, setEmployeeId] = (0, import_react.useState)("");
	const [routeId, setRouteId] = (0, import_react.useState)("");
	const [shift, setShift] = (0, import_react.useState)("ALL");
	const [frequency, setFrequency] = (0, import_react.useState)("ALL");
	const [status, setStatus] = (0, import_react.useState)("ALL");
	const [page, setPage] = (0, import_react.useState)(1);
	(0, import_react.useEffect)(() => {
		const t = window.setTimeout(() => {
			setDebouncedSearch(searchInput.trim());
			setPage(1);
		}, 250);
		return () => window.clearTimeout(t);
	}, [searchInput]);
	const productsQuery = useQuery({
		queryKey: ["products", "overview-filter"],
		queryFn: () => productApi.list({
			status: "ALL",
			limit: 100
		})
	});
	const employeesQuery = useQuery({
		queryKey: ["shop-employees", "overview-filter"],
		queryFn: () => shopEmployeeApi.list({
			status: "ALL",
			limit: 100
		})
	});
	const routesQuery = useQuery({
		queryKey: ["shop-routes", "ALL"],
		queryFn: () => routeApi.list("ALL")
	});
	const subsQuery = useQuery({
		queryKey: [
			"shop-subscriptions-overview",
			debouncedSearch,
			productId,
			employeeId,
			routeId,
			shift,
			frequency,
			status,
			page
		],
		queryFn: () => customerSubscriptionApi.listOverview({
			search: debouncedSearch || void 0,
			productId: productId || void 0,
			employeeId: employeeId || void 0,
			routeId: routeId || void 0,
			shift,
			frequency,
			status,
			page,
			limit: 30
		})
	});
	const items = subsQuery.data?.items ?? [];
	const pagination = subsQuery.data?.pagination;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		title: t("shop:subscriptions.overview.title"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-semibold text-slate-900",
						children: t("shop:subscriptions.overview.headerTitle")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-slate-600",
						children: t("shop:subscriptions.overview.headerSubtitle")
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/shop/requirements",
						className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.overview.dailyForecast") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
							className: "h-4 w-4",
							"aria-hidden": "true"
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-3",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "search",
									value: searchInput,
									onChange: (e) => setSearchInput(e.target.value),
									placeholder: t("shop:subscriptions.overview.searchPlaceholder"),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								"aria-label": t("shop:subscriptions.overview.filterProductAria"),
								value: productId,
								onChange: (e) => {
									setProductId(e.target.value);
									setPage(1);
								},
								className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("shop:subscriptions.overview.allProducts")
								}), (productsQuery.data?.items ?? []).map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: p._id,
									children: [
										p.name,
										" (",
										p.productCode,
										")"
									]
								}, p._id))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								"aria-label": t("shop:subscriptions.overview.filterEmployeeAria"),
								value: employeeId,
								onChange: (e) => {
									setEmployeeId(e.target.value);
									setPage(1);
								},
								className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("shop:subscriptions.overview.allEmployees")
								}), (employeesQuery.data?.items ?? []).map((emp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: emp._id,
									children: [
										emp.employeeCode,
										" · ",
										emp.fullName
									]
								}, emp._id))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								"aria-label": t("shop:subscriptions.overview.filterRouteAria"),
								value: routeId,
								onChange: (e) => {
									setRouteId(e.target.value);
									setPage(1);
								},
								className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("shop:subscriptions.overview.allRoutes")
								}), (routesQuery.data ?? []).map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: r._id,
									children: [
										r.routeCode,
										" · ",
										r.routeName
									]
								}, r._id))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								"aria-label": t("shop:subscriptions.overview.filterShiftAria"),
								value: shift,
								onChange: (e) => {
									setShift(e.target.value);
									setPage(1);
								},
								className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL",
										children: t("shop:subscriptions.overview.allShifts")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "MORNING",
										children: t("shop:staff.shifts.MORNING")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "EVENING",
										children: t("shop:staff.shifts.EVENING")
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								"aria-label": t("shop:subscriptions.overview.filterFrequencyAria"),
								value: frequency,
								onChange: (e) => {
									setFrequency(e.target.value);
									setPage(1);
								},
								className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL",
										children: t("shop:subscriptions.overview.allFrequencies")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "DAILY",
										children: t("common:frequencies.DAILY")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALTERNATE_DAYS",
										children: t("common:frequencies.ALTERNATE_DAYS")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SELECTED_WEEKDAYS",
										children: t("common:frequencies.SELECTED_WEEKDAYS")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "WEEKDAYS",
										children: t("common:frequencies.WEEKDAYS")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "WEEKENDS",
										children: t("common:frequencies.WEEKENDS")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "EVERY_N_DAYS",
										children: t("common:frequencies.EVERY_N_DAYS_GENERIC")
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								"aria-label": t("shop:subscriptions.overview.filterStatusAria"),
								value: status,
								onChange: (e) => {
									setStatus(e.target.value);
									setPage(1);
								},
								className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL",
										children: t("shop:subscriptions.overview.allStatuses")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ACTIVE",
										children: t("common:status.ACTIVE")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "PAUSED",
										children: t("common:status.PAUSED")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "STOPPED",
										children: t("common:status.STOPPED")
									})
								]
							})
						]
					})
				}),
				subsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:subscriptions.overview.loading") }),
				subsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
					children: subsQuery.error instanceof Error ? subsQuery.error.message : t("shop:subscriptions.overview.loadError")
				}),
				subsQuery.data && items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					title: t("shop:subscriptions.overview.emptyTitle"),
					description: t("shop:subscriptions.overview.emptyDescription"),
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/shop/customers",
						className: "inline-flex min-h-[44px] items-center rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800",
						children: t("shop:subscriptions.overview.goToCustomers")
					})
				}),
				items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hidden lg:block overflow-hidden rounded-2xl border border-slate-200 bg-white",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "min-w-full divide-y divide-slate-200 text-left text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-slate-50 text-slate-600",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:subscriptions.overview.table.customer")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:subscriptions.overview.table.product")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:subscriptions.overview.table.qtyShift")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:subscriptions.overview.table.frequency")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:subscriptions.overview.table.rate")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:subscriptions.overview.table.staffRoute")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:subscriptions.overview.table.status")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold text-right",
										children: t("shop:subscriptions.overview.table.profile")
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: items.map((sub) => {
									const rev = sub.currentRevision;
									const prod = sub.product;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-slate-50/70",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-4 py-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: `/shop/customers/${sub.customerId}`,
													className: "font-semibold text-teal-700 hover:underline",
													children: sub.customer?.fullName ?? t("shop:subscriptions.overview.fallbacks.customer")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-mono text-[11px] text-slate-500",
													children: [
														sub.customer?.customerCode ?? "",
														" ·",
														" ",
														sub.subscriptionCode
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 font-medium text-slate-900",
												children: prod?.name ?? t("shop:subscriptions.overview.fallbacks.product")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-4 py-3 font-mono tabular-nums text-slate-800",
												children: [
													rev && prod ? formatQuantityWithUnit(rev.quantityBase, prod.baseUnit, prod.displayUnit) : "—",
													" ",
													"· ",
													t(`shop:staff.shifts.${sub.deliveryShift}`, { defaultValue: sub.deliveryShift })
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 text-slate-700",
												children: rev ? formatFrequencyLabel(rev.frequency, rev.selectedWeekdays, rev.intervalDays) : "—"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 font-mono tabular-nums text-slate-800",
												children: sub.effectiveRate && prod ? formatRatePerUnit(sub.effectiveRate.pricePaise, prod.baseUnit) : t("shop:subscriptions.overview.fallbacks.notSet")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-4 py-3 text-slate-700",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: sub.customer?.assignedEmployee?.fullName ?? t("shop:subscriptions.overview.fallbacks.unassigned") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500",
													children: sub.customer?.route?.routeName ?? t("shop:subscriptions.overview.fallbacks.noRoute")
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: sub.status })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 text-right",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: `/shop/customers/${sub.customerId}`,
													className: "inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50",
													children: t("shop:subscriptions.overview.table.manage")
												})
											})
										]
									}, sub._id);
								})
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-3 lg:hidden",
						children: items.map((sub) => {
							const rev = sub.currentRevision;
							const prod = sub.product;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											to: `/shop/customers/${sub.customerId}`,
											className: "text-sm font-bold text-teal-700 hover:underline",
											children: sub.customer?.fullName ?? t("shop:subscriptions.overview.fallbacks.customer")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-mono text-xs text-slate-500",
											children: [
												sub.customer?.customerCode ?? "",
												" ·",
												" ",
												sub.subscriptionCode
											]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: sub.status })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-medium text-slate-900",
										children: [
											prod?.name ?? t("shop:subscriptions.overview.fallbacks.product"),
											" ·",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono",
												children: rev && prod ? formatQuantityWithUnit(rev.quantityBase, prod.baseUnit, prod.displayUnit) : "—"
											}),
											" ",
											"· ",
											t(`shop:staff.shifts.${sub.deliveryShift}`, { defaultValue: sub.deliveryShift })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-600",
										children: [
											rev ? formatFrequencyLabel(rev.frequency, rev.selectedWeekdays, rev.intervalDays) : "—",
											" ",
											"·",
											" ",
											sub.effectiveRate && prod ? formatRatePerUnit(sub.effectiveRate.pricePaise, prod.baseUnit) : t("shop:subscriptions.overview.fallbacks.rateNotSet")
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between pt-1 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500",
											children: sub.customer?.assignedEmployee?.fullName ?? t("shop:subscriptions.overview.fallbacks.unassigned")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											to: `/shop/customers/${sub.customerId}`,
											className: "font-semibold text-teal-700 hover:underline",
											children: t("shop:subscriptions.overview.manageSchedule")
										})]
									})
								]
							}, sub._id);
						})
					}),
					pagination && pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-slate-600 tabular-nums",
							children: t("shop:subscriptions.overview.paginationSummary", {
								page: pagination.page,
								totalPages: pagination.totalPages,
								total: pagination.total
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: page <= 1,
								onClick: () => setPage((p) => Math.max(1, p - 1)),
								className: "min-h-[36px] rounded-lg border border-slate-300 px-3 py-1 font-semibold disabled:opacity-50 cursor-pointer",
								children: t("shop:subscriptions.overview.previous")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: page >= pagination.totalPages,
								onClick: () => setPage((p) => p + 1),
								className: "min-h-[36px] rounded-lg border border-slate-300 px-3 py-1 font-semibold disabled:opacity-50 cursor-pointer",
								children: t("shop:subscriptions.overview.next")
							})]
						})]
					})
				] })
			]
		})
	});
}
export { CustomerSubscriptionsOverviewPage };
