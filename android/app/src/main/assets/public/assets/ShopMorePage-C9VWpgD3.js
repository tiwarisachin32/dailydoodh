import { C as ShoppingBag, Dt as CreditCard, F as Receipt, I as ReceiptText, Kt as ChartColumn, N as Repeat, O as Settings, Q as MapPin, S as ShoppingCart, Xt as CalendarDays, Yt as CalendarOff, c as UserCheck, d as Truck, g as Store, jt as ClipboardList, l as Upload, r as Wallet, tn as ArrowRight, v as Sparkles } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as PWAInstallPrompt } from "./PWAInstallPrompt-C72kkFP6.js";
import { n as resolveShopOperationalModules, t as AppShell } from "./AppShell-V2hFjyYb.js";
import { x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
// src/features/shop/ShopMorePage.tsx
var import_jsx_runtime = require_jsx_runtime();
function ShopMorePage() {
	const { t } = useTranslation("shop");
	const { moduleEntitlements, subscriptionState } = useAuth();
	const availableModules = resolveShopOperationalModules({
		moduleEntitlements,
		subscriptionState
	});
	const isDeliveryEntitled = moduleEntitlements ? moduleEntitlements.canUseHomeDelivery : true;
	const isPickupEntitled = moduleEntitlements ? moduleEntitlements.canUseStorePickup : false;
	const isPosEntitled = moduleEntitlements ? moduleEntitlements.canUsePos : false;
	const hasHistoricalDelivery = isDeliveryEntitled || Boolean(moduleEntitlements?.expiredModules?.includes("DELIVERY")) || Boolean(moduleEntitlements?.revokedModules?.includes("DELIVERY"));
	const hasHistoricalPickup = isPickupEntitled || Boolean(moduleEntitlements?.expiredModules?.includes("PICKUP")) || Boolean(moduleEntitlements?.revokedModules?.includes("PICKUP"));
	const hasHistoricalPos = isPosEntitled || Boolean(moduleEntitlements?.expiredModules?.includes("POS")) || Boolean(moduleEntitlements?.revokedModules?.includes("POS"));
	const canSubscriptions = hasHistoricalDelivery || hasHistoricalPickup;
	const posGlobalEnabled = moduleEntitlements?.modules?.POS?.globalFlagEnabled !== false;
	const teamAndCatalogLinks = [
		{
			to: "/shop/employees",
			title: t("dashboard.more.links.employees.title"),
			description: t("dashboard.more.links.employees.description"),
			Icon: UserCheck
		},
		{
			to: "/shop/products",
			title: t("dashboard.more.links.products.title"),
			description: t("dashboard.more.links.products.description"),
			Icon: ShoppingBag
		},
		...canSubscriptions ? [{
			to: "/shop/subscriptions",
			title: t("dashboard.more.links.subscriptions.title"),
			description: t("dashboard.more.links.subscriptions.description"),
			Icon: Repeat
		}] : [],
		...hasHistoricalDelivery ? [{
			to: "/shop/routes",
			title: t("dashboard.more.links.routes.title"),
			description: t("dashboard.more.links.routes.description"),
			Icon: MapPin
		}] : [],
		{
			to: "/shop/customers?import=1",
			title: t("dashboard.more.links.importCsv.title"),
			description: t("dashboard.more.links.importCsv.description"),
			Icon: Upload
		}
	];
	const moneyAndReportsLinks = [
		{
			to: "/shop/payments",
			title: t("dashboard.more.links.payments.title"),
			description: t("dashboard.more.links.payments.description"),
			Icon: Wallet
		},
		{
			to: "/shop/billing",
			title: t("dashboard.more.links.billing.title"),
			description: t("dashboard.more.links.billing.description"),
			Icon: ReceiptText
		},
		{
			to: "/shop/expenses",
			title: t("dashboard.more.links.expenses.title"),
			description: t("dashboard.more.links.expenses.description"),
			Icon: Receipt
		},
		{
			to: "/shop/reports",
			title: t("dashboard.more.links.reports.title"),
			description: t("dashboard.more.links.reports.description"),
			Icon: ChartColumn
		}
	];
	const dailyScheduleLinks = [
		...availableModules.includes("DELIVERY") || hasHistoricalDelivery ? [{
			to: "/shop/deliveries",
			title: t("dashboard.more.links.deliveries.title"),
			description: t("dashboard.more.links.deliveries.description"),
			Icon: Truck
		}] : [],
		...availableModules.includes("PICKUP") || hasHistoricalPickup ? [{
			to: "/shop/pickups",
			title: t("dashboard.more.links.pickups.title"),
			description: t("dashboard.more.links.pickups.description"),
			Icon: Store
		}] : [],
		...availableModules.includes("POS") || hasHistoricalPos && posGlobalEnabled ? [{
			to: "/shop/pos",
			title: t("dashboard.more.links.pos.title"),
			description: t("dashboard.more.links.pos.description"),
			Icon: ShoppingCart
		}] : [],
		...canSubscriptions ? [{
			to: "/shop/requirements",
			title: t("dashboard.more.links.requirements.title"),
			description: t("dashboard.more.links.requirements.description"),
			Icon: ClipboardList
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
	const accountAndSetupLinks = [
		{
			to: "/shop/subscription",
			title: t("dashboard.more.links.subscription.title"),
			description: t("dashboard.more.links.subscription.description"),
			Icon: CreditCard
		},
		{
			to: "/shop/settings",
			title: t("dashboard.more.links.settings.title"),
			description: t("dashboard.more.links.settings.description"),
			Icon: Settings
		},
		{
			to: "/shop/setup",
			title: t("dashboard.more.links.setup.title"),
			description: t("dashboard.more.links.setup.description"),
			Icon: Sparkles
		}
	];
	const sections = [
		{
			id: "team-catalog",
			heading: t("dashboard.more.groups.teamCatalog"),
			items: teamAndCatalogLinks
		},
		{
			id: "money-reports",
			heading: t("dashboard.more.groups.moneyReports"),
			items: moneyAndReportsLinks
		},
		{
			id: "daily-schedules",
			heading: t("dashboard.more.groups.dailySchedules"),
			items: dailyScheduleLinks
		},
		{
			id: "account-setup",
			heading: t("dashboard.more.groups.accountSetup"),
			items: accountAndSetupLinks
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		title: t("dashboard.more.pageTitle"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "max-w-3xl space-y-6",
			children: sections.map((section) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-semibold text-slate-800 px-1",
					children: section.heading
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden",
					children: [section.items.map((item) => {
						const Icon = item.Icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: item.to,
							className: "flex min-h-[60px] items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50 transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700",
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
					}), section.id === "account-setup" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallPrompt, { variant: "menu-row" })]
				})]
			}, section.id))
		})
	});
}
export { ShopMorePage };
