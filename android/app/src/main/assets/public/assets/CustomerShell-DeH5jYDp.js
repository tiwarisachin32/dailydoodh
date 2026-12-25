import { I as ReceiptText, Pt as CircleUserRound, X as Milk, Xt as CalendarDays, et as LogOut, ft as House } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, n as useAuth, t as DailyDoodhLogo } from "./DailyDoodhLogo-YM8hB7KU.js";
import { r as NavLink } from "./vendor-react-BQlmtC6X.js";
import { t as NotificationBellButton } from "./NotificationCenter-CNZljlvj.js";
import { x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
// src/layouts/CustomerShell.tsx
var import_jsx_runtime = require_jsx_runtime();
var CUSTOMER_NAV_ITEMS = [
	{
		to: "/customer",
		labelKey: "nav:customer.home",
		defaultLabel: "Home",
		Icon: House,
		end: true,
		implemented: true
	},
	{
		to: "/customer/my-milk",
		labelKey: "nav:customer.myMilk",
		defaultLabel: "My Milk",
		Icon: Milk,
		implemented: true
	},
	{
		to: "/customer/calendar",
		labelKey: "nav:customer.calendar",
		defaultLabel: "Calendar",
		Icon: CalendarDays,
		implemented: true
	},
	{
		to: "/customer/bills",
		labelKey: "nav:customer.bills",
		defaultLabel: "Bills",
		Icon: ReceiptText,
		implemented: true
	},
	{
		to: "/customer/profile",
		labelKey: "nav:customer.profile",
		defaultLabel: "Profile",
		Icon: CircleUserRound,
		implemented: true
	}
];
function CustomerShell({ title, children }) {
	const { t } = useTranslation(["nav", "auth"]);
	const { user, shop, logout } = useAuth();
	const visibleItems = CUSTOMER_NAV_ITEMS.filter((item) => item.implemented);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-[100dvh] bg-slate-50 flex flex-col lg:flex-row",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: "hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex shrink-0 items-center justify-center px-5 py-3 border-b border-slate-100",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyDoodhLogo, {
							variant: "full",
							size: "sm"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: "flex-1 overflow-y-auto p-3 space-y-1",
						"aria-label": t("auth:shell.primaryNavigation"),
						children: visibleItems.map((item) => {
							const Icon = item.Icon;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(NavLink, {
								to: item.to,
								end: item.end,
								className: ({ isActive }) => `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors ${isActive ? "bg-teal-50 text-teal-800" : "text-slate-700 hover:bg-slate-100"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
									className: "h-4 w-4 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(item.labelKey, { defaultValue: item.defaultLabel }) })]
							}, item.to);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-t border-slate-100 p-4 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold text-slate-900 truncate",
								children: user?.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-slate-500 truncate",
								children: shop?.shopName
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void logout(),
							className: "w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:shell.signOut") })]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 lg:pl-64 flex flex-col min-h-[100dvh]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
					className: "sticky top-0 z-20 pt-safe border-b border-slate-200 bg-white/95 backdrop-blur-xs",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex h-14 lg:h-16 items-center justify-between gap-2 px-4 lg:px-8",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center shrink-0 lg:hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyDoodhLogo, {
									variant: "icon",
									size: "md",
									alt: "DailyDoodh"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-base lg:text-lg font-bold text-slate-900 truncate",
								children: title
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationBellButton, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => void logout(),
								"aria-label": t("auth:shell.signOut"),
								className: "lg:hidden inline-flex shrink-0 min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:shell.signOut") })]
							})]
						})]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
					className: "flex-1 p-4 pb-24 mobile-main-pb lg:p-8 lg:pb-8 max-w-4xl w-full mx-auto",
					children
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-xs pb-safe",
				"aria-label": t("auth:shell.mobileNavigation"),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-5 h-16",
					children: visibleItems.map((item) => {
						const Icon = item.Icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(NavLink, {
							to: item.to,
							end: item.end,
							className: ({ isActive }) => `flex h-full min-h-[44px] min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[11px] sm:text-xs font-semibold transition-colors ${isActive ? "text-teal-700" : "text-slate-500"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
								className: "h-5 w-5 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "max-w-full truncate leading-tight",
								children: t(item.labelKey, { defaultValue: item.defaultLabel })
							})]
						}, item.to);
					})
				})
			})
		]
	});
}
export { CustomerShell as t };
