import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { At as Clock, B as Plus, Ht as ChevronLeft, Vt as ChevronRight, Yt as CalendarOff, b as SlidersHorizontal, cn as require_react, ct as Info, h as Sun, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as CustomerShell } from "./CustomerShell-DeH5jYDp.js";
import { t as customerPortalApi } from "./customerPortalApi-BlubOeQA.js";
import { g as formatQuantityWithUnit, p as formatPaiseToInr, x as getCurrentIstMonth } from "./formatters-CO7nw2SC.js";
import { a as formatMonthHeading, n as formatBusinessDateShort, o as shiftMonthString, r as formatCalendarStatusLabel, t as CALENDAR_STATUS_STYLES } from "./customerPortalDisplay-D7q_uQBe.js";
import { t as CustomerMilkRequestModal } from "./CustomerMilkRequestModal-CyARVUux.js";
// src/features/customer/CustomerCalendarPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var WEEKDAY_HEADERS = [
	"MON",
	"TUE",
	"WED",
	"THU",
	"FRI",
	"SAT",
	"SUN"
];
var LEGEND_STATUSES = [
	"DELIVERED",
	"COLLECTED",
	"PARTIALLY_FULFILLED",
	"PENDING",
	"SCHEDULED",
	"PLANNED_EXTRA",
	"SKIPPED",
	"CANCELLED",
	"VACATION",
	"HOLIDAY",
	"UNSCHEDULED"
];
function getMondayStartOffset(firstDateStr) {
	const [y, m, d] = firstDateStr.split("-").map(Number);
	return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}
function CustomerCalendarPage() {
	const { t, i18n } = useTranslation([
		"nav",
		"auth",
		"common"
	]);
	const [month, setMonth] = (0, import_react.useState)(() => getCurrentIstMonth());
	const [selectedDate, setSelectedDate] = (0, import_react.useState)(null);
	const [requestModalOpen, setRequestModalOpen] = (0, import_react.useState)(false);
	const [requestPrefill, setRequestPrefill] = (0, import_react.useState)(null);
	const calendarQuery = useQuery({
		queryKey: ["customer-portal-calendar", month],
		queryFn: () => customerPortalApi.getCalendar(month)
	});
	const pendingRequestsQuery = useQuery({
		queryKey: ["customer-portal-requests", "PENDING"],
		queryFn: () => customerPortalApi.listRequests("PENDING", 50)
	});
	const data = calendarQuery.data;
	const pendingRequests = pendingRequestsQuery.data?.requests ?? [];
	(0, import_react.useEffect)(() => {
		if (!data) return;
		if (selectedDate && data.days.some((d) => d.date === selectedDate)) return;
		const todayInMonth = data.days.find((d) => d.isToday);
		setSelectedDate(todayInMonth?.date ?? data.days[0]?.date ?? null);
	}, [data, selectedDate]);
	const leadingBlanks = (0, import_react.useMemo)(() => {
		if (!data || data.days.length === 0) return 0;
		return getMondayStartOffset(data.days[0].date);
	}, [data]);
	const selectedDay = (0, import_react.useMemo)(() => {
		if (!data || !selectedDate) return null;
		return data.days.find((d) => d.date === selectedDate) ?? null;
	}, [data, selectedDate]);
	const pendingForSelectedDate = (0, import_react.useMemo)(() => {
		if (!selectedDay) return [];
		return pendingRequests.filter((req) => req.startDate <= selectedDay.date && req.endDateInclusive >= selectedDay.date);
	}, [pendingRequests, selectedDay]);
	const canRequestForSelectedDate = Boolean(data && selectedDay && selectedDay.date >= data.todayIst && !data.subscriptionState.isReadOnly && data.customer.status === "ACTIVE" && (pendingRequestsQuery.data?.canSubmitRequests ?? true));
	const openDateRequest = (requestType) => {
		if (!selectedDay) return;
		setRequestPrefill({
			requestType,
			startDate: selectedDay.date
		});
		setRequestModalOpen(true);
	};
	const canGoPrev = data ? month > data.minMonth : true;
	const canGoNext = data ? month < data.maxMonth : true;
	const currentIstMonth = getCurrentIstMonth();
	const intlLocale = i18n.language;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CustomerShell, {
		title: t("nav:customer.calendar", { defaultValue: "Calendar" }),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 flex items-center justify-between gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: !canGoPrev,
							onClick: () => setMonth((m) => shiftMonthString(m, -1)),
							"aria-label": t("auth:customerPortal.calendar.prevMonth"),
							className: "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, {
								className: "h-5 w-5",
								"aria-hidden": "true"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base sm:text-lg font-bold text-slate-900",
								children: formatMonthHeading(month, i18n.language)
							}), month !== currentIstMonth && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setMonth(currentIstMonth),
								className: "mt-0.5 text-xs font-semibold text-teal-700 hover:underline cursor-pointer",
								children: t("auth:customerPortal.calendar.jumpToToday")
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: !canGoNext,
							onClick: () => setMonth((m) => shiftMonthString(m, 1)),
							"aria-label": t("auth:customerPortal.calendar.nextMonth"),
							className: "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
								className: "h-5 w-5",
								"aria-hidden": "true"
							})
						})
					]
				}),
				calendarQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("auth:customerPortal.calendar.loading", { defaultValue: "Loading milk calendar..." }) }),
				calendarQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2.5",
					role: "alert",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: calendarQuery.error instanceof Error ? calendarQuery.error.message : t("auth:customerPortal.loadError") })]
				}),
				data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					data.subscriptionState.isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
							className: "h-4 w-4 shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.readOnlyShopNotice") })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-semibold text-slate-500",
								children: WEEKDAY_HEADERS.map((wd) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "py-1",
									children: t(`common:weekdaysShort.${wd}`, { defaultValue: wd })
								}, wd))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-7 gap-1 sm:gap-2",
								children: [Array.from({ length: leadingBlanks }).map((_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { "aria-hidden": "true" }, `blank-${idx}`)), data.days.map((day) => {
									const dayNum = Number(day.date.slice(8, 10));
									const meta = CALENDAR_STATUS_STYLES[day.dayStatus];
									const isSelected = selectedDate === day.date;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setSelectedDate(day.date),
										"aria-label": `${formatBusinessDateShort(day.date, i18n.language)} — ${formatCalendarStatusLabel(t, day.dayStatus)}`,
										"aria-pressed": isSelected,
										className: `min-h-[48px] sm:min-h-[58px] rounded-xl border p-1 sm:p-1.5 flex flex-col items-center justify-between transition-all cursor-pointer tabular-nums ${meta.cellClass} ${isSelected ? "ring-2 ring-teal-700 ring-offset-1" : "hover:border-teal-400"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `text-xs sm:text-sm font-bold leading-none ${day.isToday ? "rounded-full bg-teal-700 text-white px-1.5 py-0.5" : ""}`,
											children: dayNum
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `h-2 w-2 rounded-full ${meta.dotClass}`,
											"aria-hidden": "true"
										})]
									}, day.date);
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-3 border-t border-slate-100 space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("auth:customerPortal.calendar.legendHint")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate-700",
									children: LEGEND_STATUSES.map((st) => {
										const meta = CALENDAR_STATUS_STYLES[st];
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `h-2.5 w-2.5 rounded-full ${meta.dotClass}`,
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatCalendarStatusLabel(t, st) })]
										}, st);
									})
								})]
							})
						]
					}),
					selectedDay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-base font-bold text-slate-900",
									children: formatBusinessDateShort(selectedDay.date, i18n.language)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: selectedDay.hasActualRecords && selectedDay.hasProjectedRecords ? t("auth:customerPortal.calendar.mixedDayHint") : selectedDay.hasActualRecords ? t("auth:customerPortal.calendar.actualDayHint") : selectedDay.hasProjectedRecords ? t("auth:customerPortal.calendar.projectedDayHint") : t("auth:customerPortal.calendar.unscheduledDayHint")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${CALENDAR_STATUS_STYLES[selectedDay.dayStatus].labelClass}`,
									children: formatCalendarStatusLabel(t, selectedDay.dayStatus)
								})]
							}),
							pendingForSelectedDate.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-dashed border-amber-300 bg-amber-50/70 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5 font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
										className: "h-4 w-4 shrink-0",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.pendingForDateNotice", { count: pendingForSelectedDate.length }) })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/customer/my-milk#my-requests",
									className: "font-semibold underline hover:text-amber-950",
									children: t("auth:customerPortal.requests.viewRequestsLink")
								})]
							}),
							canRequestForSelectedDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openDateRequest("SKIP_DELIVERY"),
										className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarOff, {
											className: "h-4 w-4 text-teal-700",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.actions.skip") })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openDateRequest("QUANTITY_OVERRIDE"),
										className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, {
											className: "h-4 w-4 text-teal-700",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.actions.changeQty") })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openDateRequest("EXTRA_MILK"),
										className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
											className: "h-4 w-4 text-teal-700",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.actions.extraMilk") })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openDateRequest("VACATION"),
										className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
											className: "h-4 w-4 text-teal-700",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.actions.vacation") })]
									})
								]
							}),
							selectedDay.lines.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600",
								children: t("auth:customerPortal.calendar.noEntriesForDate")
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-3",
								children: selectedDay.lines.map((line) => {
									const meta = CALENDAR_STATUS_STYLES[line.status];
									const isActual = line.recordKind === "ACTUAL";
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `rounded-xl border p-4 space-y-3 ${isActual ? "border-slate-200 bg-white" : "border-dashed border-teal-300 bg-teal-50/20"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-start justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-bold text-slate-900",
												children: line.productName
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "mt-0.5 text-xs text-slate-600",
												children: [
													t(`auth:customerPortal.shifts.${line.deliveryShift}`),
													" ",
													"·",
													" ",
													t(`auth:customerPortal.fulfilment.${line.fulfilmentMode}`),
													" ",
													"·",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-semibold",
														children: isActual ? t("auth:customerPortal.recordKindActual") : t("auth:customerPortal.recordKindProjected")
													})
												]
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-semibold ${meta.labelClass}`,
												children: formatCalendarStatusLabel(t, line.status)
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2.5 border-t border-slate-100 text-xs tabular-nums",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-500",
													children: t("auth:customerPortal.scheduledQtyLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 font-semibold text-slate-900",
													children: formatQuantityWithUnit(line.scheduledQuantityBase, line.baseUnit, line.displayUnit)
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-500",
													children: t("auth:customerPortal.actualQtyLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 font-semibold text-slate-900",
													children: isActual && (line.actualQuantityBase > 0 || line.status === "DELIVERED" || line.status === "COLLECTED") ? formatQuantityWithUnit(line.actualQuantityBase, line.baseUnit, line.displayUnit) : "—"
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-500",
													children: t("auth:customerPortal.extraQtyLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 font-semibold text-slate-900",
													children: line.extraQuantityBase > 0 ? formatQuantityWithUnit(line.extraQuantityBase, line.baseUnit, line.displayUnit) : "—"
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-500",
													children: line.isActualAmount ? t("auth:customerPortal.actualChargeLabel") : t("auth:customerPortal.estimatedChargeLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 font-semibold text-slate-900",
													children: line.rateStatus === "RATE_UNAVAILABLE" ? t("auth:customerPortal.ratePending") : line.amountPaise !== null ? formatPaiseToInr(line.amountPaise, intlLocale) : "—"
												})] })
											]
										})]
									}, line.id);
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-bold text-slate-900",
								children: t("auth:customerPortal.calendar.monthSummaryTitle")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 p-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500",
										children: t("auth:customerPortal.calendar.actualMonthCharges")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-lg font-bold text-slate-900 tabular-nums",
										children: formatPaiseToInr(data.summary.actualChargesPaise, intlLocale)
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-dashed border-teal-300 bg-teal-50/20 p-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-600",
										children: t("auth:customerPortal.calendar.projectedRemainingCharges")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-lg font-bold text-teal-900 tabular-nums",
										children: formatPaiseToInr(data.summary.projectedEstimatedPaise, intlLocale)
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600",
								children: t("auth:customerPortal.provisionalChargesNote")
							}),
							data.summary.hasMissingRates && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-rose-700",
								children: t("auth:customerPortal.missingRatesNote")
							})
						]
					})
				] })
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerMilkRequestModal, {
			open: requestModalOpen,
			onClose: () => setRequestModalOpen(false),
			prefill: requestPrefill
		})]
	});
}
export { CustomerCalendarPage };
