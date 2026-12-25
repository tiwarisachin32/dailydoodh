import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Bt as ChevronUp, N as Repeat, Q as MapPin, S as ShoppingCart, Ut as ChevronDown, V as Phone, Yt as CalendarOff, Z as MessageCircle, c as UserCheck, cn as require_react, d as Truck, g as Store, j as Search, jt as ClipboardList, q as Navigation, qt as Calendar, t as X, tn as ArrowRight } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as employeeApi } from "./employeeApi-BdsvXPkl.js";
import { C as getTodayIstIsoDate, b as formatUnitTotalsSummary, d as formatLeaveTypeLabel, f as formatMobileDisplay, g as formatQuantityWithUnit, i as buildWhatsAppHref, l as formatFrequencyLabel, n as buildSafeMapDirectionsHref, p as formatPaiseToInr, r as buildTelHref, v as formatShiftScopeLabel } from "./formatters-CO7nw2SC.js";
// src/features/employee/EmployeeDashboardPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function EmployeeDashboardPage() {
	const { t } = useTranslation(["employee", "common"]);
	const { moduleEntitlements: authModuleEntitlements, employeePermissions } = useAuth();
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [routeFilter, setRouteFilter] = (0, import_react.useState)("");
	const [shiftFilter, setShiftFilter] = (0, import_react.useState)("ALL");
	const [selectedDate, setSelectedDate] = (0, import_react.useState)(getTodayIstIsoDate());
	const [showExpectedForecast, setShowExpectedForecast] = (0, import_react.useState)(false);
	const [selectedCustomerForSubs, setSelectedCustomerForSubs] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const tTimer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
		return () => window.clearTimeout(tTimer);
	}, [searchInput]);
	const dashboardQuery = useQuery({
		queryKey: ["employee-dashboard"],
		queryFn: () => employeeApi.getDashboard()
	});
	const dash = dashboardQuery.data;
	const effectiveEntitlements = dash?.moduleEntitlements ?? authModuleEntitlements;
	const effectivePerms = dash?.employeeProfile?.permissions ?? employeePermissions;
	const hasDeliveryAccess = dash ? dash.deliveryAccessAvailable !== false : true;
	const hasPickupAccess = Boolean(dash?.pickupAccessAvailable);
	const preservedBlockedTracks = [];
	if (effectiveEntitlements && effectivePerms) {
		if (effectivePerms.canHandleHomeDelivery && !effectiveEntitlements.canUseHomeDelivery) preservedBlockedTracks.push({
			module: "DELIVERY",
			status: effectiveEntitlements.modules.DELIVERY.entitlementStatus
		});
		if (effectivePerms.canHandleStorePickup && !effectiveEntitlements.canUseStorePickup) preservedBlockedTracks.push({
			module: "PICKUP",
			status: effectiveEntitlements.modules.PICKUP.entitlementStatus
		});
		if (effectivePerms.canHandlePosSales && !effectiveEntitlements.canUsePos) preservedBlockedTracks.push({
			module: "POS",
			status: effectiveEntitlements.modules.POS.entitlementStatus
		});
	}
	const requirementsQuery = useQuery({
		queryKey: ["employee-daily-requirements", selectedDate],
		queryFn: () => employeeApi.getDailyRequirements(selectedDate),
		enabled: Boolean(dash) && hasDeliveryAccess && showExpectedForecast && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate)
	});
	const customersQuery = useQuery({
		queryKey: [
			"employee-assigned-customers",
			debouncedSearch,
			routeFilter,
			shiftFilter
		],
		queryFn: () => employeeApi.listAssignedCustomers({
			search: debouncedSearch || void 0,
			routeId: routeFilter || void 0,
			shift: shiftFilter,
			limit: 100
		}),
		enabled: Boolean(dash) && hasDeliveryAccess
	});
	const customerSubsQuery = useQuery({
		queryKey: ["employee-customer-subs", selectedCustomerForSubs?._id],
		queryFn: () => employeeApi.getCustomerSubscriptions(selectedCustomerForSubs._id),
		enabled: Boolean(selectedCustomerForSubs?._id)
	});
	const translateShift = (shift) => {
		if (shift === "MORNING") return t("employee:dashboard.shiftMorning");
		if (shift === "EVENING") return t("employee:dashboard.shiftEvening");
		if (shift === "BOTH") return t("employee:dashboard.shiftBoth");
		return shift ?? "";
	};
	const customers = customersQuery.data?.items ?? [];
	const req = requirementsQuery.data;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("employee:dashboard.pageTitle"),
		children: [
			dashboardQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("employee:dashboard.loadingLabel") }),
			dashboardQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
				children: dashboardQuery.error instanceof Error ? dashboardQuery.error.message : t("employee:dashboard.loadError")
			}),
			dash && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-medium text-sky-700",
										children: [
											dash.shop.shopName,
											" (",
											dash.shop.shopCode,
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "mt-1 text-xl font-bold text-slate-900",
										children: t("employee:dashboard.welcome", { name: dash.employee.name })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-600",
										children: dash.employeeProfile ? t("employee:dashboard.preferredShiftLine", {
											code: dash.employeeProfile.employeeCode,
											shift: translateShift(dash.employeeProfile.preferredShift)
										}) : formatMobileDisplay(dash.employee.mobile)
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, {
										className: "h-5 w-5",
										"aria-hidden": "true"
									})
								})]
							}),
							hasDeliveryAccess ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-4 grid grid-cols-3 gap-2.5 text-center sm:text-left",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("employee:dashboard.assignedActiveCount")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
											children: dash.assignedActiveCustomerCount
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("employee:dashboard.pausedCount")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums",
											children: dash.assignedPausedCustomerCount
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl bg-slate-50 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("employee:dashboard.assignedRoutes")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs font-semibold text-slate-900 truncate",
											children: dash.assignedRoutes.length > 0 ? dash.assignedRoutes.map((r) => r.routeName).join(", ") : t("employee:dashboard.noSpecificRoute")
										})]
									})
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-slate-50 p-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: t("employee:profile.responsibility")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs font-semibold text-slate-900",
										children: dash.operationalResponsibility ? t(`employee:responsibilities.${dash.operationalResponsibility}`) : "—"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-slate-50 p-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: t("employee:profile.assignedRoutes")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs font-semibold text-slate-900",
										children: t("employee:profile.routeNotRequired")
									})]
								})]
							}),
							(hasDeliveryAccess || hasPickupAccess || dash.posAccessAvailable) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap",
								children: [
									hasDeliveryAccess && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/employee/deliveries",
										className: "inline-flex min-h-[48px] items-center justify-between gap-3 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Truck, {
												className: "h-4 w-4 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:dashboard.openDailySheetBtn") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-xs opacity-90 tabular-nums",
											children: dash.todayDeliverySummary ? `${dash.todayDeliverySummary.stops.pending} ${t("employee:dashboard.pendingStops")}` : "→"
										})]
									}),
									hasPickupAccess && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/employee/pickups",
										className: `inline-flex min-h-[48px] items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap ${hasDeliveryAccess ? "border border-teal-700 bg-teal-50 text-teal-900 hover:bg-teal-100/70" : "bg-teal-700 text-white hover:bg-teal-800"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, {
												className: "h-4 w-4 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:dashboard.openPickupQueueBtn") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-xs opacity-90 tabular-nums",
											children: dash.todayPickupSummary ? `${dash.todayPickupSummary.pendingCount} ${t("employee:dashboard.pickupPendingItems")}` : "→"
										})]
									}),
									dash.posAccessAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/employee/pos",
										className: `inline-flex min-h-[48px] items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap ${hasDeliveryAccess || hasPickupAccess ? "border border-slate-300 bg-white text-slate-900 hover:bg-slate-50" : "bg-teal-700 text-white hover:bg-teal-800"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingCart, {
												className: "h-4 w-4 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:dashboard.openPosBtn") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
											className: "h-4 w-4 shrink-0",
											"aria-hidden": "true"
										})]
									})
								]
							})
						]
					}),
					preservedBlockedTracks.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						role: "status",
						className: "rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: t("employee:modules.preservedNoticeTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: preservedBlockedTracks.map((item) => t("employee:modules.preservedTrackItem", {
							module: t(`employee:modules.names.${item.module}`),
							status: t(`employee:modules.statuses.${item.status}`)
						})).join(" · ") })]
					}),
					(dash.ownUpcomingLeaves && dash.ownUpcomingLeaves.length > 0 || dash.temporaryAssignmentsUpcoming && dash.temporaryAssignmentsUpcoming.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-4 lg:grid-cols-2",
						children: [dash.ownUpcomingLeaves && dash.ownUpcomingLeaves.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-amber-200 bg-white p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarOff, {
									className: "h-4 w-4 text-amber-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("employee:dashboard.scheduledLeavesTitle")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: dash.ownUpcomingLeaves.map((lv) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-900",
												children: formatLeaveTypeLabel(lv.leaveType)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: lv.displayState ?? lv.status })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-mono text-slate-700 tabular-nums",
											children: [
												lv.startDate === lv.endDateInclusive ? lv.startDate : `${lv.startDate} → ${lv.endDateInclusive}`,
												" ",
												"· ",
												formatShiftScopeLabel(lv.applicableShift)
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-600",
											children: lv.reason
										})
									]
								}, lv._id))
							})]
						}), dash.temporaryAssignmentsUpcoming && dash.temporaryAssignmentsUpcoming.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-teal-200 bg-white p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, {
										className: "h-4 w-4 text-teal-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-semibold text-slate-900",
										children: t("employee:dashboard.temporaryCoverageTitle")
									})]
								}), typeof dash.temporaryAssignmentsTodayCount === "number" && dash.temporaryAssignmentsTodayCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-xs font-semibold text-teal-800",
									children: t("employee:dashboard.activeTodayCount", { count: dash.temporaryAssignmentsTodayCount })
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: dash.temporaryAssignmentsUpcoming.map((asg) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 bg-teal-50/40 p-3 text-xs space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-teal-900",
												children: asg.label
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-slate-700 tabular-nums",
												children: t("employee:dashboard.coveredCustomersCount", { count: asg.coveredCustomersCount })
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-mono text-slate-700 tabular-nums",
											children: [
												asg.startDate === asg.endDateInclusive ? asg.startDate : `${asg.startDate} → ${asg.endDateInclusive}`,
												" ",
												"· ",
												formatShiftScopeLabel(asg.applicableShift)
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-600",
											children: asg.route ? t("employee:dashboard.routeCoverageLine", {
												name: asg.route.routeName,
												locality: asg.route.locality
											}) : asg.customer ? t("employee:dashboard.customerCoverageLine", {
												code: asg.customer.customerCode,
												name: asg.customer.fullName
											}) : t("employee:dashboard.assignedCoverageRoute")
										})
									]
								}, asg._id))
							})]
						})]
					}),
					hasPickupAccess && dash.todayPickupSummary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-teal-200 bg-white p-5 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, {
									className: "h-4 w-4 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("employee:dashboard.pickupQueueTitle", { date: dash.todayPickupSummary.date ?? getTodayIstIsoDate() })
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-slate-600",
								children: t("employee:dashboard.pickupQueueSubtitle")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/employee/pickups",
								className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:dashboard.openPickupQueueBtn") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-slate-50 p-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: t("employee:dashboard.pickupScheduledItems")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
											children: dash.todayPickupSummary.scheduledItemsCount
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500 tabular-nums",
											children: t("employee:dashboard.pickupStopsSub", { count: dash.todayPickupSummary.scheduledStopsCount })
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-sky-50/70 p-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-sky-800",
										children: t("employee:dashboard.pickupPendingItems")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-lg font-bold text-sky-800 tabular-nums",
										children: dash.todayPickupSummary.pendingCount
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-emerald-50/70 p-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-emerald-800",
											children: t("employee:dashboard.pickupCollectedPartial")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-lg font-bold text-emerald-800 tabular-nums",
											children: dash.todayPickupSummary.collectedCount + dash.todayPickupSummary.partiallyCollectedCount
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-emerald-800/80 tabular-nums",
											children: t("employee:dashboard.pickupPartialSub", {
												count: dash.todayPickupSummary.partiallyCollectedCount,
												cancelled: dash.todayPickupSummary.cancelledCount
											})
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-amber-50/70 p-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-amber-800",
										children: t("employee:dashboard.pickupNotCollectedHandled", { count: dash.todayPickupSummary.handledByEmployeeCount })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums",
										children: dash.todayPickupSummary.notCollectedCount
									})]
								})
							]
						})]
					}),
					dash.posAccessAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingCart, {
									className: "h-4 w-4 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("employee:dashboard.posWorkspaceTitle")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-slate-600",
								children: dash.posEnabled ? t("employee:dashboard.posWorkspaceActiveSub") : !dash.posFeatureEnabled ? t("employee:dashboard.posWorkspacePausedSub") : t("employee:dashboard.posWorkspaceShopDisabledSub")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/employee/pos",
								className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:dashboard.openPosBtn") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								})]
							})]
						})
					}),
					hasDeliveryAccess && dash.todayDeliverySummary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-teal-200 bg-white p-5 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Truck, {
									className: "h-4 w-4 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("employee:dashboard.todaySheetTitle", { date: dash.todayDeliverySummary.date ?? getTodayIstIsoDate() })
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-slate-600",
								children: t("employee:dashboard.todaySheetSubtitle")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/employee/deliveries",
								className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:dashboard.openDailySheetBtn") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-slate-50 p-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: t("employee:dashboard.assignedStops")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
										children: dash.todayDeliverySummary.stops.total
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-sky-50/70 p-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-sky-800",
										children: t("employee:dashboard.pendingStops")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-lg font-bold text-sky-800 tabular-nums",
										children: dash.todayDeliverySummary.stops.pending
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-emerald-50/70 p-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-emerald-800",
										children: t("employee:dashboard.completedStops")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-lg font-bold text-emerald-800 tabular-nums",
										children: dash.todayDeliverySummary.stops.delivered
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-amber-50/70 p-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-amber-800",
										children: t("employee:dashboard.exceptionsStops")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-lg font-bold text-amber-800 tabular-nums",
										children: dash.todayDeliverySummary.stops.exceptions
									})]
								})
							]
						})]
					}),
					hasDeliveryAccess && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, {
									className: "h-4 w-4 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("employee:dashboard.expectedReqTitle")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-slate-600",
								children: t("employee:dashboard.expectedReqSubtitle")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-expanded": showExpectedForecast,
								onClick: () => setShowExpectedForecast((prev) => !prev),
								className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
								children: [showExpectedForecast ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showExpectedForecast ? t("employee:dashboard.simplified.hideForecastBtn") : t("employee:dashboard.simplified.showForecastBtn") })]
							})]
						}), showExpectedForecast && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4 pt-1 border-t border-slate-100",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-end gap-2 pt-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, {
										className: "h-4 w-4 text-slate-500",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										"aria-label": t("employee:dashboard.selectReqDateAria"),
										value: selectedDate,
										onChange: (e) => setSelectedDate(e.target.value),
										className: "min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm sm:text-xs bg-white"
									})]
								}),
								requirementsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("employee:dashboard.loadingReqLabel") }),
								requirementsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
									children: requirementsQuery.error instanceof Error ? requirementsQuery.error.message : t("employee:dashboard.reqLoadError")
								}),
								req && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 gap-3 sm:grid-cols-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-slate-50 p-3.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-500",
														children: t("employee:dashboard.scheduledCustomersDate", { date: req.date })
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
														children: req.scheduledCustomersCount
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-500 tabular-nums",
														children: t("employee:dashboard.deliveryLinesCount", { count: req.expectedDeliveryLinesCount })
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-slate-50 p-3.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500",
													children: t("employee:dashboard.morningShiftQty")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-base font-bold text-teal-700 tabular-nums",
													children: formatUnitTotalsSummary(req.morningTotalsByUnit)
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-slate-50 p-3.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500",
													children: t("employee:dashboard.eveningShiftQty")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-base font-bold text-sky-700 tabular-nums",
													children: formatUnitTotalsSummary(req.eveningTotalsByUnit)
												})]
											})
										]
									}),
									req.phase5Summary && (req.phase5Summary.temporaryCoverageLinesCount > 0 || req.phase5Summary.quantityOverrideLinesCount > 0 || req.phase5Summary.plannedExtraLinesCount > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "rounded-xl border border-teal-200 bg-teal-50/50 px-3 py-2 text-xs text-teal-900",
										children: [
											t("employee:dashboard.adjustmentsSummaryPrefix"),
											" ",
											[
												req.phase5Summary.temporaryCoverageLinesCount > 0 ? t("employee:dashboard.tempCoverageLines", { count: req.phase5Summary.temporaryCoverageLinesCount }) : "",
												req.phase5Summary.quantityOverrideLinesCount > 0 ? t("employee:dashboard.qtyOverrideLines", { count: req.phase5Summary.quantityOverrideLinesCount }) : "",
												req.phase5Summary.plannedExtraLinesCount > 0 ? t("employee:dashboard.plannedExtraLines", { count: req.phase5Summary.plannedExtraLinesCount }) : ""
											].filter(Boolean).join(" · ")
										]
									}),
									req.productTotals.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "overflow-x-auto rounded-xl border border-slate-200",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
											className: "min-w-full divide-y divide-slate-200 text-left text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
												className: "bg-slate-50 text-slate-600",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "px-3 py-2 font-semibold",
														children: t("employee:dashboard.colProduct")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "px-3 py-2 font-semibold",
														children: t("employee:dashboard.colMorning")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "px-3 py-2 font-semibold",
														children: t("employee:dashboard.colEvening")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "px-3 py-2 font-semibold text-right",
														children: t("employee:dashboard.colTotalExpected")
													})
												] })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
												className: "divide-y divide-slate-100",
												children: req.productTotals.map((pt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-3 py-2 font-medium text-slate-900",
														children: pt.productName
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-3 py-2 font-mono tabular-nums text-slate-700",
														children: pt.morningQuantityBase > 0 ? formatQuantityWithUnit(pt.morningQuantityBase, pt.baseUnit, pt.displayUnit) : "—"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-3 py-2 font-mono tabular-nums text-slate-700",
														children: pt.eveningQuantityBase > 0 ? formatQuantityWithUnit(pt.eveningQuantityBase, pt.baseUnit, pt.displayUnit) : "—"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-3 py-2 font-mono font-bold tabular-nums text-right text-slate-900",
														children: formatQuantityWithUnit(pt.totalQuantityBase, pt.baseUnit, pt.displayUnit)
													})
												] }, pt.productId))
											})]
										})
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500",
										children: t("employee:dashboard.noScheduledDeliveriesDate", { date: req.date })
									})
								] })
							]
						})]
					}),
					hasDeliveryAccess && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: t("employee:dashboard.myAssignedCustomersTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-3 sm:grid-cols-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "search",
											enterKeyHint: "search",
											value: searchInput,
											onChange: (e) => setSearchInput(e.target.value),
											placeholder: t("employee:dashboard.searchCustomersPlaceholder"),
											className: "w-full min-h-[44px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-base sm:text-sm focus:border-teal-700 focus:outline-none"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										"aria-label": t("employee:dashboard.filterRouteAria"),
										value: routeFilter,
										onChange: (e) => setRouteFilter(e.target.value),
										className: "min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm sm:text-xs font-medium bg-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: t("employee:dashboard.allAssignedRoutes")
										}), dash.assignedRoutes.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: r._id,
											children: [
												r.routeCode,
												" · ",
												r.routeName
											]
										}, r._id))]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										"aria-label": t("employee:dashboard.filterShiftAria"),
										value: shiftFilter,
										onChange: (e) => setShiftFilter(e.target.value),
										className: "min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm sm:text-xs font-medium bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "ALL",
												children: t("employee:dashboard.shiftAll")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "MORNING",
												children: t("employee:dashboard.shiftMorning")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "EVENING",
												children: t("employee:dashboard.shiftEvening")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "BOTH",
												children: t("employee:dashboard.shiftBoth")
											})
										]
									})
								]
							})]
						}),
						customersQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("employee:dashboard.loadingCustomersLabel") }),
						customersQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
							children: customersQuery.error instanceof Error ? customersQuery.error.message : t("employee:dashboard.customersLoadError")
						}),
						customersQuery.data && customers.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							title: t("employee:dashboard.noCustomersTitle"),
							description: t("employee:dashboard.noCustomersDesc")
						}),
						customers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 gap-3.5 md:grid-cols-2",
							children: customers.map((c) => {
								const fullAddress = [
									c.flatNumber,
									c.buildingName,
									c.addressLine1,
									c.addressLine2,
									c.landmark ? t("employee:dashboard.nearLandmark", { landmark: c.landmark }) : null,
									c.locality,
									`${c.city}, ${c.state}`,
									c.postalCode
								].filter(Boolean).join(", ");
								const telHref = buildTelHref(c.mobile);
								const waHref = buildWhatsAppHref(c.whatsappNumber || c.mobile);
								const mapHref = buildSafeMapDirectionsHref({
									latitude: c.latitude,
									longitude: c.longitude,
									address: fullAddress
								});
								const customerSubs = c.subscriptions ?? [];
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
									className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-3 flex flex-col justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2",
													children: [c.deliverySequence && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex h-6 min-w-[24px] items-center justify-center rounded-md bg-teal-50 px-1.5 font-mono text-xs font-bold text-teal-800",
														children: ["#", c.deliverySequence]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
														className: "text-sm font-bold text-slate-900",
														children: c.fullName
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-0.5 font-mono text-xs text-slate-500 tabular-nums",
													children: [
														c.customerCode,
														" · ",
														translateShift(c.preferredShift),
														c.route ? ` · ${c.route.routeName}` : ""
													]
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: c.status })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-700 flex items-start gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3.5 w-3.5 shrink-0 text-teal-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: fullAddress })]
											}),
											customerSubs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "rounded-xl bg-slate-50 p-2.5 space-y-1 text-xs",
												children: customerSubs.map((sub) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center justify-between gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-medium text-slate-900",
														children: [
															sub.product?.name ?? t("employee:dashboard.milkFallback"),
															":",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono font-bold",
																children: sub.quantityBase && sub.product ? formatQuantityWithUnit(sub.quantityBase, sub.product.baseUnit, sub.product.displayUnit) : "—"
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-[11px] text-slate-600",
														children: [
															translateShift(sub.deliveryShift),
															" ·",
															" ",
															sub.frequency ? formatFrequencyLabel(sub.frequency, sub.selectedWeekdays, sub.intervalDays) : "",
															" ",
															"·",
															" ",
															t(`common:status.${sub.status}`, { defaultValue: sub.status })
														]
													})]
												}, sub._id))
											}),
											c.deliveryInstructions && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "rounded-xl bg-amber-50 border border-amber-200/80 px-3 py-2 text-xs text-amber-950",
												children: [
													t("employee:dashboard.notePrefix"),
													" ",
													c.deliveryInstructions
												]
											}),
											c.openingBalanceType && c.openingBalanceType !== "NONE" && c.openingBalancePaise !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-mono text-xs font-semibold text-slate-800",
												children: [
													t("employee:dashboard.openingBalanceLabel"),
													" ",
													formatPaiseToInr(c.openingBalancePaise),
													" (",
													c.openingBalanceType,
													")"
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap gap-2 pt-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setSelectedCustomerForSubs(c),
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Repeat, { className: "h-3.5 w-3.5 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:dashboard.viewSubscriptionsBtn") })]
											}),
											telHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: telHref,
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.call") })]
											}),
											waHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: waHref,
												target: "_blank",
												rel: "noopener noreferrer",
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.whatsapp") })]
											}),
											mapHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: mapHref,
												target: "_blank",
												rel: "noopener noreferrer",
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-800",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigation, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.directions") })]
											})
										]
									})]
								}, c._id);
							})
						})
					] })
				]
			}),
			selectedCustomerForSubs && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "emp-cust-subs-title",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 pb-safe",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "emp-cust-subs-title",
							className: "text-base font-semibold text-slate-900",
							children: t("employee:dashboard.subsModalTitle", { name: selectedCustomerForSubs.fullName })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-mono text-xs text-slate-500",
							children: [
								selectedCustomerForSubs.customerCode,
								" ·",
								" ",
								t("employee:dashboard.scheduleViewOnly")
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setSelectedCustomerForSubs(null),
							"aria-label": t("common:actions.close"),
							className: "flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-5 space-y-3",
						children: [
							customerSubsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("employee:dashboard.loadingSchedulesLabel") }),
							customerSubsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
								children: customerSubsQuery.error instanceof Error ? customerSubsQuery.error.message : t("employee:dashboard.subsLoadError")
							}),
							customerSubsQuery.data && customerSubsQuery.data.items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("employee:dashboard.noRecurringSubs")
							}),
							customerSubsQuery.data && customerSubsQuery.data.items.map((sub) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 p-3.5 text-xs space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-semibold text-slate-900",
											children: [
												sub.product?.name ?? t("employee:dashboard.productFallback"),
												" ",
												"· ",
												translateShift(sub.deliveryShift)
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: sub.status })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-800",
										children: [
											t("employee:dashboard.quantityLabel"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-bold",
												children: sub.quantityBase && sub.product ? formatQuantityWithUnit(sub.quantityBase, sub.product.baseUnit, sub.product.displayUnit) : "—"
											}),
											" ",
											"· ",
											t("employee:dashboard.frequencyLabel"),
											" ",
											sub.frequency ? formatFrequencyLabel(sub.frequency, sub.selectedWeekdays, sub.intervalDays) : "—"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-mono text-[11px] text-slate-500",
										children: [
											sub.subscriptionCode,
											" ·",
											" ",
											t("employee:dashboard.effectiveFromLabel", { date: sub.effectiveFromDate ?? "—" }),
											sub.effectiveToDateExclusive ? ` ${t("employee:dashboard.untilBeforeLabel", { date: sub.effectiveToDateExclusive })}` : ""
										]
									})
								]
							}, sub._id))
						]
					})]
				})
			})
		]
	});
}
export { EmployeeDashboardPage };
