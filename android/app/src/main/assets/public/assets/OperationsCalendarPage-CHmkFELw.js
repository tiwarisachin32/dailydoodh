import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, Ht as ChevronLeft, Vt as ChevronRight, Xt as CalendarDays, Yt as CalendarOff, b as SlidersHorizontal, c as UserCheck, cn as require_react, o as UserMinus, p as TreePalm } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { n as operationsApi } from "./operationsApi-BxS7o_Ki.js";
import { n as routeApi, t as shopEmployeeApi } from "./shopEmployeeApi-CTuiSdWQ.js";
import { C as getTodayIstIsoDate, b as formatUnitTotalsSummary, t as addDaysToIsoDate, v as formatShiftScopeLabel, x as getCurrentIstMonth } from "./formatters-CO7nw2SC.js";
// src/features/shop/OperationsCalendarPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function getEventBadgeStyle(eventType, t) {
	switch (eventType) {
		case "VACATION": return {
			label: t("shop:operations.calendar.eventTypes.VACATION"),
			classes: "border-amber-200 bg-amber-50 text-amber-900",
			Icon: TreePalm
		};
		case "SKIP_DELIVERY": return {
			label: t("shop:operations.calendar.eventTypes.SKIP_DELIVERY"),
			classes: "border-slate-300 bg-slate-100 text-slate-800",
			Icon: CalendarOff
		};
		case "QUANTITY_OVERRIDE": return {
			label: t("shop:operations.calendar.eventTypes.QUANTITY_OVERRIDE"),
			classes: "border-sky-200 bg-sky-50 text-sky-900",
			Icon: SlidersHorizontal
		};
		case "EXTRA_REQUIREMENT": return {
			label: t("shop:operations.calendar.eventTypes.EXTRA_REQUIREMENT"),
			classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
			Icon: Plus
		};
		case "FULFILMENT_OVERRIDE": return {
			label: t("shop:subscriptions.fulfilment.tempSwitchButton"),
			classes: "border-indigo-200 bg-indigo-50 text-indigo-900",
			Icon: SlidersHorizontal
		};
		case "EMPLOYEE_LEAVE": return {
			label: t("shop:operations.calendar.eventTypes.EMPLOYEE_LEAVE"),
			classes: "border-red-200 bg-red-50 text-red-900",
			Icon: UserMinus
		};
		case "TEMPORARY_COVERAGE": return {
			label: t("shop:operations.calendar.eventTypes.TEMPORARY_COVERAGE"),
			classes: "border-teal-200 bg-teal-50 text-teal-900",
			Icon: UserCheck
		};
		case "SHOP_HOLIDAY": return {
			label: t("shop:operations.calendar.eventTypes.SHOP_HOLIDAY"),
			classes: "border-amber-300 bg-amber-100 text-amber-950",
			Icon: CalendarOff
		};
	}
}
function shiftMonth(month, delta) {
	const [y, m] = month.split("-").map(Number);
	const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
	return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
}
var GRID_WEEKDAYS = [
	"MON",
	"TUE",
	"WED",
	"THU",
	"FRI",
	"SAT",
	"SUN"
];
function OperationsCalendarPage() {
	const { t } = useTranslation(["shop", "common"]);
	const todayIst = getTodayIstIsoDate();
	const [viewMode, setViewMode] = (0, import_react.useState)("MONTH");
	const [month, setMonth] = (0, import_react.useState)(getCurrentIstMonth());
	const [weekAnchorDate, setWeekAnchorDate] = (0, import_react.useState)(todayIst);
	const [selectedDate, setSelectedDate] = (0, import_react.useState)(todayIst);
	const [eventTypeFilter, setEventTypeFilter] = (0, import_react.useState)("ALL");
	const [employeeIdFilter, setEmployeeIdFilter] = (0, import_react.useState)("");
	const [routeIdFilter, setRouteIdFilter] = (0, import_react.useState)("");
	const weekStartDate = weekAnchorDate;
	const weekEndDate = addDaysToIsoDate(weekAnchorDate, 6);
	const calendarQuery = useQuery({
		queryKey: [
			"operations-calendar",
			viewMode,
			month,
			weekStartDate,
			weekEndDate,
			eventTypeFilter,
			employeeIdFilter,
			routeIdFilter
		],
		queryFn: () => operationsApi.getOperationsCalendar(viewMode === "MONTH" ? {
			month,
			eventType: eventTypeFilter,
			employeeId: employeeIdFilter || void 0,
			routeId: routeIdFilter || void 0
		} : {
			startDate: weekStartDate,
			endDate: weekEndDate,
			eventType: eventTypeFilter,
			employeeId: employeeIdFilter || void 0,
			routeId: routeIdFilter || void 0
		})
	});
	const summaryQuery = useQuery({
		queryKey: ["operations-summary", selectedDate],
		queryFn: () => operationsApi.getOperationsDailySummary(selectedDate),
		enabled: /^\d{4}-\d{2}-\d{2}$/.test(selectedDate)
	});
	const employeesQuery = useQuery({
		queryKey: ["shop-employees", "for-calendar"],
		queryFn: () => shopEmployeeApi.list({
			status: "ALL",
			limit: 100
		})
	});
	const routesQuery = useQuery({
		queryKey: ["shop-routes", "for-calendar"],
		queryFn: () => routeApi.list("ALL")
	});
	const days = (0, import_react.useMemo)(() => calendarQuery.data?.days ?? [], [calendarQuery.data?.days]);
	const leadingPaddingSlots = (0, import_react.useMemo)(() => {
		if (viewMode !== "MONTH" || days.length === 0) return 0;
		return ((/* @__PURE__ */ new Date(`${days[0].date}T00:00:00Z`)).getUTCDay() + 6) % 7;
	}, [days, viewMode]);
	const navigatePrev = () => {
		if (viewMode === "MONTH") {
			const next = shiftMonth(month, -1);
			setMonth(next);
			setSelectedDate(`${next}-01`);
		} else {
			const nextStart = addDaysToIsoDate(weekAnchorDate, -7);
			setWeekAnchorDate(nextStart);
			setSelectedDate(nextStart);
		}
	};
	const navigateNext = () => {
		if (viewMode === "MONTH") {
			const next = shiftMonth(month, 1);
			setMonth(next);
			setSelectedDate(`${next}-01`);
		} else {
			const nextStart = addDaysToIsoDate(weekAnchorDate, 7);
			setWeekAnchorDate(nextStart);
			setSelectedDate(nextStart);
		}
	};
	const navigateToday = () => {
		setMonth(getCurrentIstMonth());
		setWeekAnchorDate(todayIst);
		setSelectedDate(todayIst);
	};
	const renderEventLink = (ev) => {
		if (ev.customerId) return `/shop/customers/${ev.customerId}`;
		if (ev.employeeId) return `/shop/employees/${ev.employeeId}`;
		if (ev.eventType === "SHOP_HOLIDAY") return "/shop/holidays";
		return "/shop/deliveries";
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		title: t("shop:operations.calendar.pageTitle"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, {
								className: "h-4 w-4 text-teal-700",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: t("shop:operations.calendar.headerTitle")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-slate-600",
							children: t("shop:operations.calendar.headerSubtitle")
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "inline-flex rounded-xl bg-slate-100 p-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setViewMode("MONTH"),
										className: `min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${viewMode === "MONTH" ? "bg-white text-teal-800 shadow-xs" : "text-slate-600"}`,
										children: t("shop:operations.calendar.monthly")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setViewMode("WEEK"),
										className: `min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${viewMode === "WEEK" ? "bg-white text-teal-800 shadow-xs" : "text-slate-600"}`,
										children: t("shop:operations.calendar.weekly")
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: navigatePrev,
											"aria-label": t("shop:operations.calendar.prevPeriodAria"),
											className: "flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-4 w-4" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: navigateToday,
											className: "min-h-[36px] rounded-xl border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
											children: t("shop:operations.calendar.today")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: navigateNext,
											"aria-label": t("shop:operations.calendar.nextPeriodAria"),
											className: "flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4" })
										})
									]
								}),
								viewMode === "MONTH" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "month",
									"aria-label": t("shop:operations.calendar.selectMonthAria"),
									value: month,
									onChange: (e) => {
										setMonth(e.target.value);
										setSelectedDate(`${e.target.value}-01`);
									},
									className: "min-h-[38px] rounded-xl border border-slate-300 px-3 py-1 font-mono text-xs bg-white"
								})
							]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3 sm:grid-cols-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								"aria-label": t("shop:operations.calendar.filterEventTypeAria"),
								value: eventTypeFilter,
								onChange: (e) => setEventTypeFilter(e.target.value),
								className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL",
										children: t("shop:operations.calendar.allEvents")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "VACATION",
										children: t("shop:operations.calendar.filterOptions.VACATION")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SKIP_DELIVERY",
										children: t("shop:operations.calendar.filterOptions.SKIP_DELIVERY")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "QUANTITY_OVERRIDE",
										children: t("shop:operations.calendar.filterOptions.QUANTITY_OVERRIDE")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "EXTRA_REQUIREMENT",
										children: t("shop:operations.calendar.filterOptions.EXTRA_REQUIREMENT")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "EMPLOYEE_LEAVE",
										children: t("shop:operations.calendar.filterOptions.EMPLOYEE_LEAVE")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "TEMPORARY_COVERAGE",
										children: t("shop:operations.calendar.filterOptions.TEMPORARY_COVERAGE")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SHOP_HOLIDAY",
										children: t("shop:operations.calendar.filterOptions.SHOP_HOLIDAY")
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								"aria-label": t("shop:operations.calendar.filterEmployeeAria"),
								value: employeeIdFilter,
								onChange: (e) => setEmployeeIdFilter(e.target.value),
								className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("shop:operations.calendar.allEmployees")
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
								"aria-label": t("shop:operations.calendar.filterRouteAria"),
								value: routeIdFilter,
								onChange: (e) => setRouteIdFilter(e.target.value),
								className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("shop:operations.calendar.allRoutes")
								}), (routesQuery.data ?? []).map((rt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: rt._id,
									children: [
										rt.routeCode,
										" · ",
										rt.routeName
									]
								}, rt._id))]
							})
						]
					})]
				}),
				calendarQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:operations.calendar.loading") }),
				calendarQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
					children: calendarQuery.error instanceof Error ? calendarQuery.error.message : t("shop:operations.calendar.loadError")
				}),
				calendarQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 gap-5 lg:grid-cols-12",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-4 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-xs text-slate-600",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono font-semibold",
									children: [
										calendarQuery.data.startDate,
										" → ",
										calendarQuery.data.endDate
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.calendar.scheduledItemsCount", { count: calendarQuery.data.events.length }) })]
							}),
							viewMode === "MONTH" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hidden md:grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-500",
								children: GRID_WEEKDAYS.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "py-1",
									children: t(`common:weekdaysShort.${d}`)
								}, d))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: viewMode === "MONTH" ? "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-7 gap-2" : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5",
								children: [viewMode === "MONTH" && Array.from({ length: leadingPaddingSlots }).map((_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "hidden md:block" }, `pad-${idx}`)), days.map((day) => {
									const isToday = day.date === todayIst;
									const isSelected = day.date === selectedDate;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setSelectedDate(day.date),
										className: `text-left rounded-xl border p-2.5 min-h-[96px] flex flex-col gap-1.5 transition-colors cursor-pointer ${isSelected ? "border-teal-700 bg-teal-50/40 ring-1 ring-teal-700/20" : isToday ? "border-sky-300 bg-sky-50/40" : "border-slate-200 bg-white hover:bg-slate-50"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-xs font-bold text-slate-900 tabular-nums",
												children: day.date.slice(8)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[10px] font-medium text-slate-500",
												children: t(`common:weekdaysShort.${day.weekday.slice(0, 3)}`)
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [day.events.slice(0, 3).map((ev) => {
												const meta = getEventBadgeStyle(ev.eventType, t);
												const Icon = meta.Icon;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: `flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium truncate ${meta.classes}`,
													title: `${meta.label}: ${ev.title}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
														className: "h-2.5 w-2.5 shrink-0",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "truncate",
														children: ev.title
													})]
												}, ev.id);
											}), day.events.length > 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[10px] font-semibold text-teal-700",
												children: t("shop:operations.calendar.moreCount", { count: day.events.length - 3 })
											})]
										})]
									}, day.date);
								})]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
						className: "lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-mono text-xs font-semibold text-teal-700",
									children: t("shop:operations.calendar.drawer.selectedDateLabel", { date: selectedDate })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("shop:operations.calendar.drawer.title")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/shop/deliveries",
									className: "text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap",
									children: t("shop:operations.calendar.drawer.openDeliveriesLink")
								})]
							}),
							summaryQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:operations.calendar.drawer.loading") }),
							summaryQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2.5 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("shop:operations.calendar.drawer.expectedTotal")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums",
											children: formatUnitTotalsSummary(summaryQuery.data.forecast.totalsByUnit)
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("shop:operations.calendar.drawer.customersLines")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 font-mono text-sm font-bold text-teal-800 tabular-nums",
											children: [
												summaryQuery.data.forecast.scheduledCustomersCount,
												" /",
												" ",
												summaryQuery.data.forecast.expectedDeliveryLinesCount
											]
										})]
									})]
								}),
								summaryQuery.data.forecast.phase5Summary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold text-slate-800",
											children: t("shop:operations.calendar.drawer.phase5Title")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-[11px] text-slate-700 tabular-nums",
											children: t("shop:operations.calendar.drawer.phase5Line1", {
												suppressed: summaryQuery.data.forecast.phase5Summary.suppressedOccurrencesCount,
												overrides: summaryQuery.data.forecast.phase5Summary.quantityOverrideLinesCount,
												extras: summaryQuery.data.forecast.phase5Summary.plannedExtraLinesCount
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-[11px] text-slate-700 tabular-nums",
											children: t("shop:operations.calendar.drawer.phase5Line2", {
												leave: summaryQuery.data.forecast.phase5Summary.employeesOnLeaveCount,
												coverage: summaryQuery.data.forecast.phase5Summary.temporaryCoverageLinesCount
											})
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-semibold text-slate-800",
										children: t("shop:operations.calendar.drawer.eventsTitle", {
											date: selectedDate,
											count: summaryQuery.data.events.length
										})
									}), summaryQuery.data.events.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500",
										children: t("shop:operations.calendar.drawer.noEvents")
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "space-y-2 max-h-[360px] overflow-y-auto",
										children: summaryQuery.data.events.map((ev) => {
											const meta = getEventBadgeStyle(ev.eventType, t);
											const Icon = meta.Icon;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
												to: renderEventLink(ev),
												className: "block rounded-xl border border-slate-200 p-3 hover:border-teal-700/40 hover:bg-slate-50 transition-colors space-y-1",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: `inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${meta.classes}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
																className: "h-3 w-3",
																"aria-hidden": "true"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: meta.label })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: ev.displayState })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-semibold text-slate-900",
														children: ev.title
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] text-slate-600",
														children: [
															ev.subtitle,
															" · ",
															formatShiftScopeLabel(ev.applicableShift)
														]
													})
												]
											}, ev.id);
										})
									})]
								})
							] })
						]
					})]
				})
			]
		})
	});
}
export { OperationsCalendarPage };
