import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { $ as Mail, At as Clock, B as Plus, I as ReceiptText, Pt as CircleUserRound, Q as MapPin, V as Phone, Vt as ChevronRight, X as Milk, Xt as CalendarDays, Yt as CalendarOff, Z as MessageCircle, b as SlidersHorizontal, cn as require_react, ct as Info, g as Store, h as Sun, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as CustomerShell } from "./CustomerShell-DeH5jYDp.js";
import { t as customerPortalApi } from "./customerPortalApi-BlubOeQA.js";
import { f as formatMobileDisplay, g as formatQuantityWithUnit, i as buildWhatsAppHref, l as formatFrequencyLabel, p as formatPaiseToInr, r as buildTelHref } from "./formatters-CO7nw2SC.js";
import { a as formatMonthHeading, n as formatBusinessDateShort, r as formatCalendarStatusLabel, t as CALENDAR_STATUS_STYLES } from "./customerPortalDisplay-D7q_uQBe.js";
import { t as CustomerMilkRequestModal } from "./CustomerMilkRequestModal-CyARVUux.js";
// src/features/customer/CustomerHomePage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function CustomerHomePage() {
	const { t, i18n } = useTranslation([
		"nav",
		"auth",
		"common"
	]);
	const [requestModalOpen, setRequestModalOpen] = (0, import_react.useState)(false);
	const [requestPrefill, setRequestPrefill] = (0, import_react.useState)(null);
	const dashboardQuery = useQuery({
		queryKey: ["customer-portal-dashboard"],
		queryFn: () => customerPortalApi.getDashboard()
	});
	const requestsQuery = useQuery({
		queryKey: ["customer-portal-requests", "PENDING"],
		queryFn: () => customerPortalApi.listRequests("PENDING", 20)
	});
	const data = dashboardQuery.data;
	const pendingCount = requestsQuery.data?.counts.pending ?? 0;
	const canSubmitRequests = Boolean(data && !data.subscriptionState.isReadOnly && data.customer.status === "ACTIVE" && (requestsQuery.data?.canSubmitRequests ?? true));
	const openRequest = (requestType) => {
		setRequestPrefill({
			requestType,
			startDate: data?.today.date
		});
		setRequestModalOpen(true);
	};
	const shopTel = buildTelHref(data?.shop.mobile);
	const shopWa = buildWhatsAppHref(data?.shop.whatsappNumber || data?.shop.mobile);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CustomerShell, {
		title: t("nav:customer.home", { defaultValue: "Home" }),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				dashboardQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("auth:customerPortal.loading", { defaultValue: "Loading your account..." }) }),
				dashboardQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2.5",
					role: "alert",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: dashboardQuery.error instanceof Error ? dashboardQuery.error.message : t("auth:customerPortal.loadError") })]
				}),
				data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-mono font-semibold text-teal-700",
									children: [
										data.customer.customerCode,
										" · ",
										data.shop.shopCode
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "mt-1 text-xl font-bold text-slate-900",
									children: t("auth:customerPortal.welcomeTitle", { name: data.customer.fullName })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-sm text-slate-600",
									children: t("auth:customerPortal.welcomeSubtitle", { shopName: data.shop.shopName })
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: data.customer.status })]
						}), data.subscriptionState.isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
								className: "h-4 w-4 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.readOnlyShopNotice") })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"aria-label": t("auth:customerPortal.quickAccessTitle"),
						className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/customer/my-milk",
								className: "flex min-h-[68px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-teal-300 hover:bg-teal-50/30 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Milk, {
									className: "h-5 w-5 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "mt-2 flex items-center justify-between text-xs font-semibold text-slate-900",
									children: [t("nav:customer.myMilk"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
										className: "h-3.5 w-3.5 text-slate-400",
										"aria-hidden": "true"
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/customer/calendar",
								className: "flex min-h-[68px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-teal-300 hover:bg-teal-50/30 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, {
									className: "h-5 w-5 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "mt-2 flex items-center justify-between text-xs font-semibold text-slate-900",
									children: [t("nav:customer.calendar"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
										className: "h-3.5 w-3.5 text-slate-400",
										"aria-hidden": "true"
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/customer/bills",
								className: "flex min-h-[68px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-teal-300 hover:bg-teal-50/30 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptText, {
									className: "h-5 w-5 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "mt-2 flex items-center justify-between text-xs font-semibold text-slate-900",
									children: [t("nav:customer.bills", { defaultValue: "Bills" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
										className: "h-3.5 w-3.5 text-slate-400",
										"aria-hidden": "true"
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/customer/profile",
								className: "flex min-h-[68px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-teal-300 hover:bg-teal-50/30 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleUserRound, {
									className: "h-5 w-5 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "mt-2 flex items-center justify-between text-xs font-semibold text-slate-900",
									children: [t("nav:customer.profile"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
										className: "h-3.5 w-3.5 text-slate-400",
										"aria-hidden": "true"
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								href: "#contact-shop",
								className: "flex min-h-[68px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-teal-300 hover:bg-teal-50/30 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
									className: "h-5 w-5 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "mt-2 flex items-center justify-between text-xs font-semibold text-slate-900",
									children: [t("auth:customerPortal.contactShopShort"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
										className: "h-3.5 w-3.5 text-slate-400",
										"aria-hidden": "true"
									})]
								})]
							})
						]
					}),
					canSubmitRequests && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"aria-label": t("auth:customerPortal.requests.manageMilkTitle"),
						className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-bold text-slate-900",
								children: t("auth:customerPortal.requests.manageMilkTitle")
							}), pendingCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/customer/my-milk#my-requests",
								className: "inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-200/80",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.pendingCountBadge", { count: pendingCount }) })]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:grid-cols-4 gap-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openRequest("SKIP_DELIVERY"),
									className: "min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarOff, {
										className: "h-4 w-4 text-teal-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.actions.skip") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openRequest("QUANTITY_OVERRIDE"),
									className: "min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, {
										className: "h-4 w-4 text-teal-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.actions.changeQty") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openRequest("EXTRA_MILK"),
									className: "min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
										className: "h-4 w-4 text-teal-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.actions.extraMilk") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openRequest("VACATION"),
									className: "min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
										className: "h-4 w-4 text-teal-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.actions.vacation") })]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-bold text-slate-900",
								children: t("auth:customerPortal.todayMilkTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: formatBusinessDateShort(data.today.date, i18n.language)
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${CALENDAR_STATUS_STYLES[data.today.dayStatus].labelClass}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `h-2 w-2 rounded-full ${CALENDAR_STATUS_STYLES[data.today.dayStatus].dotClass}`,
									"aria-hidden": "true"
								}), formatCalendarStatusLabel(t, data.today.dayStatus)]
							})]
						}), data.today.lines.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600",
							children: t("auth:customerPortal.noMilkToday")
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2.5",
							children: data.today.lines.map((line) => {
								const styleMeta = CALENDAR_STATUS_STYLES[line.status];
								const hasActual = line.recordKind === "ACTUAL";
								const isFulfilled = line.status === "DELIVERED" || line.status === "COLLECTED" || line.status === "PARTIALLY_FULFILLED";
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `rounded-xl border p-3.5 ${hasActual ? "border-slate-200 bg-white" : "border-dashed border-teal-300 bg-teal-50/20"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-start justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-semibold text-slate-900",
											children: line.productName
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-0.5 text-xs text-slate-600",
											children: [
												t(`auth:customerPortal.shifts.${line.deliveryShift}`),
												" ",
												"·",
												" ",
												t(`auth:customerPortal.fulfilment.${line.fulfilmentMode}`),
												" · ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-medium",
													children: hasActual ? t("auth:customerPortal.recordKindActual") : t("auth:customerPortal.recordKindProjected")
												})
											]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ${styleMeta.labelClass}`,
											children: formatCalendarStatusLabel(t, line.status)
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap gap-x-6 gap-y-1.5 text-xs tabular-nums",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-slate-500",
											children: [
												t("auth:customerPortal.scheduledQtyLabel"),
												":",
												" "
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-900",
											children: formatQuantityWithUnit(line.scheduledQuantityBase, line.baseUnit, line.displayUnit)
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-slate-500",
											children: [
												t("auth:customerPortal.actualQtyLabel"),
												":",
												" "
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-900",
											children: hasActual && (isFulfilled || line.actualQuantityBase > 0) ? formatQuantityWithUnit(line.actualQuantityBase, line.baseUnit, line.displayUnit) : "—"
										})] })]
									})]
								}, line.id);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-bold text-slate-900",
								children: t("auth:customerPortal.nextMilkTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/customer/calendar",
								className: "text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1",
								children: [t("auth:customerPortal.openCalendarAction"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								})]
							})]
						}), !data.nextScheduledOccurrence ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-slate-600",
							children: t("auth:customerPortal.noNextOccurrence")
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-dashed border-teal-300 bg-teal-50/20 p-4 space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-slate-900",
								children: formatBusinessDateShort(data.nextScheduledOccurrence.date, i18n.language)
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-1.5",
								children: data.nextScheduledOccurrence.lines.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-900",
											children: line.productName
										}),
										" ",
										"· ",
										t(`auth:customerPortal.shifts.${line.deliveryShift}`),
										" ·",
										" ",
										t(`auth:customerPortal.fulfilment.${line.fulfilmentMode}`)
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold tabular-nums text-teal-800",
										children: formatQuantityWithUnit(line.scheduledQuantityBase, line.baseUnit, line.displayUnit)
									})]
								}, line.id))
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-base font-bold text-slate-900",
									children: t("auth:customerPortal.thisMonthTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: formatMonthHeading(data.currentMonth.month, i18n.language)
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-right",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500",
										children: t("auth:customerPortal.monthChargesLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xl font-bold text-slate-900 tabular-nums",
										children: formatPaiseToInr(data.currentMonth.summary.actualChargesPaise, i18n.language)
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs text-amber-900 flex items-start gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
									className: "h-4 w-4 shrink-0 mt-0.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.provisionalChargesNote") })]
							}),
							data.currentMonth.summary.hasMissingRates && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-rose-700 font-medium",
								children: t("auth:customerPortal.missingRatesNote")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-slate-700 mb-2",
								children: t("auth:customerPortal.fulfilledByProductTitle")
							}), data.currentMonth.summary.fulfilledByProduct.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-slate-500",
								children: t("auth:customerPortal.noFulfilledThisMonth")
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden",
								children: data.currentMonth.summary.fulfilledByProduct.map((prod) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-sm bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-slate-900",
										children: prod.productName
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 tabular-nums",
										children: t("auth:customerPortal.fulfilledEntriesCount", { count: prod.fulfilledLinesCount })
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right tabular-nums",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-bold text-teal-800",
											children: formatQuantityWithUnit(prod.totalFulfilledQuantityBase, prod.baseUnit, prod.displayUnit)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-600",
											children: prod.missingRateCount > 0 && prod.actualChargesPaise === 0 ? t("auth:customerPortal.ratePending") : formatPaiseToInr(prod.actualChargesPaise, i18n.language)
										})]
									})]
								}, prod.productId))
							})] })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "text-base font-bold text-slate-900",
								children: [
									t("auth:customerPortal.activeSubscriptionsTitle"),
									" (",
									data.subscriptionCounts.active,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/customer/my-milk",
								className: "text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1",
								children: [t("auth:customerPortal.viewAllMilkAction"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								})]
							})]
						}), data.activeSubscriptions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-slate-600",
							children: t("auth:customerPortal.noActiveSubscriptions")
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [data.activeSubscriptions.slice(0, 3).map((sub) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-3 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900",
									children: sub.productName
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-600",
									children: [
										formatFrequencyLabel(sub.frequency, sub.selectedWeekdays, sub.intervalDays),
										" ",
										"· ",
										t(`auth:customerPortal.shifts.${sub.deliveryShift}`),
										" ·",
										" ",
										t(`auth:customerPortal.fulfilment.${sub.fulfilmentMode}`)
									]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-bold text-teal-800 tabular-nums",
									children: formatQuantityWithUnit(sub.quantityBase, sub.baseUnit, sub.displayUnit)
								})]
							}, sub._id)), data.activeSubscriptions.length > 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/customer/my-milk",
								className: "block pt-1 text-center text-xs font-semibold text-teal-700 hover:underline",
								children: t("auth:customerPortal.moreSubscriptionsLink", { count: data.activeSubscriptions.length - 3 })
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						id: "contact-shop",
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 scroll-mt-20",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("auth:customerPortal.shopContactTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-500",
									children: [
										data.shop.shopName,
										" ·",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono",
											children: data.shop.shopCode
										})
									]
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2 text-slate-700",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
											className: "h-4 w-4 shrink-0 text-slate-400 mt-0.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono tabular-nums",
											children: formatMobileDisplay(data.shop.mobile)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2 text-slate-700",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, {
											className: "h-4 w-4 shrink-0 text-slate-400 mt-0.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "break-all",
											children: data.shop.email
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "sm:col-span-2 flex items-start gap-2 text-slate-700",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {
											className: "h-4 w-4 shrink-0 text-slate-400 mt-0.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: [
											data.shop.address,
											data.shop.locality,
											`${data.shop.city}, ${data.shop.state}`,
											data.shop.postalCode
										].filter(Boolean).join(", ") })]
									}),
									(data.shop.businessOpeningTime || data.shop.businessClosingTime) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "sm:col-span-2 flex items-start gap-2 text-slate-700",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
											className: "h-4 w-4 shrink-0 text-slate-400 mt-0.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "tabular-nums",
											children: t("auth:customerPortal.shopHours", {
												open: data.shop.businessOpeningTime || "—",
												close: data.shop.businessClosingTime || "—"
											})
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-2.5 pt-1",
								children: [shopTel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: shopTel,
									className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.call") })]
								}), shopWa && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: shopWa,
									target: "_blank",
									rel: "noopener noreferrer",
									className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.whatsapp") })]
								})]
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
export { CustomerHomePage };
