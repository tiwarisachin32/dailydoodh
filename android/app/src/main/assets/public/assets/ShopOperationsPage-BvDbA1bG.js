import { Q as MapPin, S as ShoppingCart, Xt as CalendarDays, Yt as CalendarOff, d as Truck, g as Store, jt as ClipboardList, tn as ArrowRight } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { n as resolveShopOperationalModules, t as AppShell } from "./AppShell-V2hFjyYb.js";
import { x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
// src/features/shop/ShopOperationsPage.tsx
var import_jsx_runtime = require_jsx_runtime();
function ShopOperationsPage() {
	const { t } = useTranslation("shop");
	const { moduleEntitlements, subscriptionState } = useAuth();
	const availableModules = resolveShopOperationalModules({
		moduleEntitlements,
		subscriptionState
	});
	const canDelivery = moduleEntitlements ? moduleEntitlements.canUseHomeDelivery : true;
	const canPickup = moduleEntitlements ? moduleEntitlements.canUseStorePickup : false;
	const canPos = moduleEntitlements ? moduleEntitlements.canUsePos : false;
	const hasHistoricalDelivery = canDelivery || Boolean(moduleEntitlements?.expiredModules?.includes("DELIVERY"));
	const hasHistoricalPickup = canPickup || Boolean(moduleEntitlements?.expiredModules?.includes("PICKUP"));
	const canSubscriptions = hasHistoricalDelivery || hasHistoricalPickup;
	const primaryActions = [
		availableModules.includes("DELIVERY") || hasHistoricalDelivery ? {
			to: "/shop/deliveries",
			title: t("dashboard.more.links.deliveries.title"),
			description: t("dashboard.more.links.deliveries.description"),
			Icon: Truck,
			active: availableModules.includes("DELIVERY")
		} : null,
		availableModules.includes("PICKUP") || hasHistoricalPickup ? {
			to: "/shop/pickups",
			title: t("dashboard.more.links.pickups.title"),
			description: t("dashboard.more.links.pickups.description"),
			Icon: Store,
			active: availableModules.includes("PICKUP")
		} : null,
		availableModules.includes("POS") || canPos && moduleEntitlements?.modules?.POS?.globalFlagEnabled !== false ? {
			to: "/shop/pos",
			title: t("dashboard.more.links.pos.title"),
			description: t("dashboard.more.links.pos.description"),
			Icon: ShoppingCart,
			active: availableModules.includes("POS")
		} : null
	].filter((item) => item !== null);
	const supportingLinks = [
		...canSubscriptions ? [{
			to: "/shop/requirements",
			title: t("dashboard.more.links.requirements.title"),
			description: t("dashboard.more.links.requirements.description"),
			Icon: ClipboardList
		}] : [],
		...hasHistoricalDelivery ? [{
			to: "/shop/routes",
			title: t("dashboard.more.links.routes.title"),
			description: t("dashboard.more.links.routes.description"),
			Icon: MapPin
		}] : [],
		{
			to: "/shop/operations/calendar",
			title: t("dashboard.more.links.calendar.title"),
			description: t("dashboard.more.links.calendar.description"),
			Icon: CalendarDays
		},
		{
			to: "/shop/holidays",
			title: t("dashboard.more.links.holidays.title"),
			description: t("dashboard.more.links.holidays.description"),
			Icon: CalendarOff
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		title: t("dashboard.operationsHub.pageTitle"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-4xl space-y-6",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold text-slate-900",
					children: t("dashboard.operationsHub.todayHeading")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-xs text-slate-600",
					children: t("dashboard.operationsHub.todaySubtitle")
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3",
					children: primaryActions.map((item) => {
						const Icon = item.Icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: item.to,
							className: "flex min-h-[84px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-700/50 transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
										className: "h-5 w-5",
										"aria-hidden": "true"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
									className: "h-4 w-4 text-slate-400 shrink-0 mt-1",
									"aria-hidden": "true"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold text-slate-900",
									children: item.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-xs text-slate-600",
									children: item.description
								})]
							})]
						}, item.to);
					})
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-semibold text-slate-900",
					children: t("dashboard.operationsHub.planningHeading")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100",
					children: supportingLinks.map((item) => {
						const Icon = item.Icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: item.to,
							className: "flex min-h-[60px] items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50 transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
										className: "h-5 w-5",
										"aria-hidden": "true"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-semibold text-slate-900",
										children: item.title
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 truncate",
										children: item.description
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
								className: "h-4 w-4 text-slate-400 shrink-0",
								"aria-hidden": "true"
							})]
						}, item.to);
					})
				})]
			})]
		})
	});
}
export { ShopOperationsPage };
