import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { Dt as CreditCard, I as ReceiptText, K as Package, O as Settings, S as ShoppingCart, U as PanelLeftOpen, W as PanelLeftClose, at as LayoutDashboard, cn as require_react, d as Truck, et as LogOut, ft as House, g as Store, i as Users, jt as ClipboardList, st as KeyRound, wt as Ellipsis } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, k as i18n, n as useAuth, t as DailyDoodhLogo } from "./DailyDoodhLogo-YM8hB7KU.js";
import { r as NavLink, s as useLocation } from "./vendor-react-BQlmtC6X.js";
import { n as AppStatusBanners, t as PWAInstallPrompt } from "./PWAInstallPrompt-C72kkFP6.js";
import { t as NotificationBellButton } from "./NotificationCenter-CNZljlvj.js";
import { t as ChangePasswordModal } from "./ChangePasswordModal-Bqxo-E7f.js";
import { x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
// src/layouts/navConfig.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function isModuleStateOperationallyAvailable(entitlements, mod) {
	const modState = entitlements.modules?.[mod];
	if (modState) return modState.entitled === true && modState.globalFlagEnabled !== false && modState.subscriptionWritable !== false;
	if (mod === "DELIVERY") return Boolean(entitlements.canUseHomeDelivery);
	if (mod === "PICKUP") return Boolean(entitlements.canUseStorePickup);
	return Boolean(entitlements.canUsePos);
}
/**
* Resolves which business modules are currently operationally available for primary navigation:
* requires platform entitlement, global rollout gate, and writable subscription status.
*/
function resolveShopOperationalModules(options) {
	if (options?.subscriptionState?.isReadOnly) return [];
	const entitlements = options?.moduleEntitlements;
	if (!entitlements) return ["DELIVERY"];
	const available = [];
	for (const mod of [
		"DELIVERY",
		"PICKUP",
		"POS"
	]) if (isModuleStateOperationallyAvailable(entitlements, mod)) available.push(mod);
	return available;
}
function getNavItemsForRole(role, translate, options) {
	const tr = translate ?? ((key, opts) => opts?.defaultValue !== void 0 ? i18n.t(key, { defaultValue: opts.defaultValue }) : i18n.t(key));
	if (role === "SUPER_ADMIN") return [
		{
			to: "/admin",
			label: tr("nav:admin.overview", { defaultValue: "Overview" }),
			shortLabel: tr("nav:admin.overviewShort", { defaultValue: "Overview" }),
			Icon: LayoutDashboard,
			end: true
		},
		{
			to: "/admin/shops",
			label: tr("nav:admin.shops", { defaultValue: "Milk Shops" }),
			shortLabel: tr("nav:admin.shopsShort", { defaultValue: "Shops" }),
			Icon: Store
		},
		{
			to: "/admin/plans",
			label: tr("nav:admin.plans", { defaultValue: "Plans" }),
			shortLabel: tr("nav:admin.plansShort", { defaultValue: "Plans" }),
			Icon: Package
		},
		{
			to: "/admin/subscriptions",
			label: tr("nav:admin.subscriptions", { defaultValue: "Subscriptions" }),
			shortLabel: tr("nav:admin.subscriptionsShort", { defaultValue: "Billing" }),
			Icon: CreditCard
		},
		{
			to: "/admin/settings",
			label: tr("nav:admin.settings", { defaultValue: "Platform Settings" }),
			shortLabel: tr("nav:admin.settingsShort", { defaultValue: "Settings" }),
			Icon: Settings
		}
	];
	if (role === "SHOP_OWNER") {
		const availableModules = resolveShopOperationalModules(options);
		const shopItems = [{
			to: "/shop",
			label: tr("nav:shop.overviewShort", { defaultValue: "Home" }),
			shortLabel: tr("nav:shop.overviewShort", { defaultValue: "Home" }),
			Icon: House,
			end: true,
			mobileOrder: 1
		}, {
			to: "/shop/customers",
			label: tr("nav:shop.customers", { defaultValue: "Customers" }),
			shortLabel: tr("nav:shop.customersShort", { defaultValue: "Customers" }),
			Icon: Users,
			mobileOrder: 2
		}];
		if (availableModules.length === 1) {
			const single = availableModules[0];
			if (single === "DELIVERY") shopItems.push({
				to: "/shop/deliveries",
				label: tr("nav:shop.deliverySingle", { defaultValue: "Delivery" }),
				shortLabel: tr("nav:shop.deliverySingle", { defaultValue: "Delivery" }),
				Icon: Truck,
				mobileOrder: 3
			});
			else if (single === "PICKUP") shopItems.push({
				to: "/shop/pickups",
				label: tr("nav:shop.pickupSingle", { defaultValue: "Pickup" }),
				shortLabel: tr("nav:shop.pickupSingle", { defaultValue: "Pickup" }),
				Icon: Store,
				mobileOrder: 3
			});
			else shopItems.push({
				to: "/shop/pos",
				label: tr("nav:shop.posSingle", { defaultValue: "POS" }),
				shortLabel: tr("nav:shop.posSingle", { defaultValue: "POS" }),
				Icon: ShoppingCart,
				mobileOrder: 3
			});
		} else if (availableModules.length > 1) shopItems.push({
			to: "/shop/operations",
			label: tr("nav:shop.operations", { defaultValue: "Operations" }),
			shortLabel: tr("nav:shop.operationsShort", { defaultValue: "Operations" }),
			Icon: ClipboardList,
			mobileOrder: 3
		});
		shopItems.push({
			to: "/shop/billing",
			label: tr("nav:shop.billingShort", { defaultValue: "Billing" }),
			shortLabel: tr("nav:shop.billingShort", { defaultValue: "Billing" }),
			Icon: ReceiptText,
			mobileOrder: 4
		}, {
			to: "/shop/more",
			label: tr("nav:shop.more", { defaultValue: "More" }),
			shortLabel: tr("nav:shop.moreShort", { defaultValue: "More" }),
			Icon: Ellipsis,
			mobileOrder: 5
		});
		return shopItems;
	}
	const perms = options?.employeePermissions;
	const entitlements = options?.moduleEntitlements;
	const isReadOnly = Boolean(options?.subscriptionState?.isReadOnly);
	const shopAllowsDelivery = entitlements ? isModuleStateOperationallyAvailable(entitlements, "DELIVERY") : true;
	const shopAllowsPickup = entitlements ? isModuleStateOperationallyAvailable(entitlements, "PICKUP") : true;
	const shopAllowsPos = entitlements ? isModuleStateOperationallyAvailable(entitlements, "POS") : true;
	const canHomeDelivery = (perms == null ? true : perms.canHandleHomeDelivery !== false) && shopAllowsDelivery && !isReadOnly;
	const canStorePickup = perms?.canHandleStorePickup === true && shopAllowsPickup && !isReadOnly;
	const canPosSales = perms?.canHandlePosSales === true && shopAllowsPos && !isReadOnly;
	const employeeItems = [];
	if (canHomeDelivery) employeeItems.push({
		to: "/employee",
		label: tr("nav:employee.homeShort", { defaultValue: "Home" }),
		shortLabel: tr("nav:employee.homeShort", { defaultValue: "Home" }),
		Icon: House,
		end: true
	}, {
		to: "/employee/deliveries",
		label: tr("nav:employee.deliveriesShort", { defaultValue: "Deliveries" }),
		shortLabel: tr("nav:employee.deliveriesShort", { defaultValue: "Deliveries" }),
		Icon: Truck
	});
	if (canStorePickup) employeeItems.push({
		to: "/employee/pickups",
		label: tr("nav:employee.pickups", { defaultValue: "Store Pickup" }),
		shortLabel: tr("nav:employee.pickupsShort", { defaultValue: "Pickups" }),
		Icon: Store
	});
	if (canPosSales) employeeItems.push({
		to: "/employee/pos",
		label: tr("nav:employee.pos", { defaultValue: "Walk-in POS" }),
		shortLabel: tr("nav:employee.posShort", { defaultValue: "POS" }),
		Icon: ShoppingCart
	});
	employeeItems.push({
		to: "/employee/profile",
		label: tr("nav:employee.profile", { defaultValue: "My Profile" }),
		shortLabel: tr("nav:employee.profileShort", { defaultValue: "Profile" }),
		Icon: Users
	});
	return employeeItems;
}
function getMobileBottomNavItemsForRole(role, translate, options) {
	return getNavItemsForRole(role, translate ?? ((key, opts) => opts?.defaultValue !== void 0 ? i18n.t(key, { defaultValue: opts.defaultValue }) : i18n.t(key)), options).slice(0, 5);
}
// src/layouts/AppShell.tsx
var import_jsx_runtime = require_jsx_runtime();
function AppShell({ title, children }) {
	const { t } = useTranslation([
		"auth",
		"common",
		"nav"
	]);
	const { user, shop, moduleEntitlements, employeePermissions, subscriptionState, logout } = useAuth();
	const location = useLocation();
	const [passwordModalOpen, setPasswordModalOpen] = (0, import_react.useState)(false);
	const [sidebarCollapsed, setSidebarCollapsed] = (0, import_react.useState)(false);
	if (!user || user.role === "CUSTOMER") return null;
	const translateKey = (key, opts) => opts?.defaultValue !== void 0 ? t(key, { defaultValue: opts.defaultValue }) : t(key);
	const navOptions = user.role === "DELIVERY_EMPLOYEE" ? {
		employeePermissions,
		moduleEntitlements,
		subscriptionState
	} : user.role === "SHOP_OWNER" ? {
		moduleEntitlements,
		subscriptionState
	} : void 0;
	const navItems = getNavItemsForRole(user.role, translateKey, navOptions);
	const mobileBottomItems = getMobileBottomNavItemsForRole(user.role, translateKey, navOptions);
	const roleLabel = user.role === "SUPER_ADMIN" ? t("common:roles.SUPER_ADMIN") : user.role === "SHOP_OWNER" ? t("common:roles.SHOP_OWNER") : t("common:roles.DELIVERY_EMPLOYEE");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-[100dvh] bg-slate-50 text-slate-900 lg:flex",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
				className: `hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:border-r lg:border-slate-200 lg:bg-white transition-[width] duration-200 ${sidebarCollapsed ? "lg:w-20" : "lg:w-64"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `flex shrink-0 items-center border-b border-slate-200 ${sidebarCollapsed ? "h-16 justify-center px-2" : "justify-between gap-2 px-4 py-3"}`,
						children: sidebarCollapsed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyDoodhLogo, {
							variant: "icon",
							size: "sm",
							alt: "DailyDoodh"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "w-8 shrink-0",
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-1 justify-center min-w-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyDoodhLogo, {
									variant: "full",
									size: "sm"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSidebarCollapsed(true),
								"aria-label": t("auth:shell.collapseSidebar"),
								title: t("auth:shell.collapseSidebar"),
								className: "flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#193E52] transition-colors cursor-pointer shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PanelLeftClose, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								})
							})
						] })
					}),
					sidebarCollapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex justify-center border-b border-slate-100 py-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setSidebarCollapsed(false),
							"aria-label": t("auth:shell.expandSidebar"),
							title: t("auth:shell.expandSidebar"),
							className: "flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#193E52] transition-colors cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PanelLeftOpen, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							})
						})
					}),
					shop && !sidebarCollapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-b border-slate-100 px-5 py-3.5 bg-[#F8F1E3]/45",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-[#193E52] truncate",
							children: shop.shopName
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 font-mono text-xs text-slate-600 tabular-nums",
							children: shop.shopCode
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: `flex-1 space-y-1 overflow-y-auto py-4 ${sidebarCollapsed ? "px-2" : "px-3"}`,
						"aria-label": t("auth:shell.primaryNavigation"),
						children: navItems.map((item) => {
							const Icon = item.Icon;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavLink, {
								to: item.to,
								end: item.end,
								title: sidebarCollapsed ? item.label : void 0,
								"aria-label": sidebarCollapsed ? item.label : void 0,
								className: ({ isActive }) => `flex min-h-[42px] items-center rounded-xl py-2 text-sm font-medium transition-colors whitespace-nowrap ${sidebarCollapsed ? "justify-center px-2" : "justify-between gap-2 px-3.5"} ${isActive ? "bg-teal-700 text-white" : item.comingSoon ? "text-slate-500 hover:bg-slate-100 hover:text-slate-800" : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"}`,
								children: ({ isActive }) => sidebarCollapsed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
									className: "h-4 w-4 shrink-0",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "flex items-center gap-3 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
										className: "h-4 w-4 shrink-0",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate",
										children: item.label
									})]
								}), item.comingSoon && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `text-[10px] font-medium uppercase tracking-wide shrink-0 ${isActive ? "text-teal-100" : "text-slate-400"}`,
									children: t("common:actions.soon")
								})] })
							}, item.to);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `border-t border-slate-200 space-y-2 ${sidebarCollapsed ? "p-2.5 flex flex-col items-center" : "p-4"}`,
						children: [
							!sidebarCollapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "px-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold text-slate-900 truncate",
									children: user.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 truncate",
									children: roleLabel
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setPasswordModalOpen(true),
								title: sidebarCollapsed ? t("auth:shell.changePassword") : void 0,
								"aria-label": t("auth:shell.changePassword"),
								className: `flex min-h-[40px] items-center rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer ${sidebarCollapsed ? "w-11 justify-center px-0" : "w-full gap-2.5 px-3 py-2"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, {
									className: "h-4 w-4 text-slate-500 shrink-0",
									"aria-hidden": "true"
								}), !sidebarCollapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:shell.changePassword") })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => void logout(),
								title: sidebarCollapsed ? t("auth:shell.signOut") : void 0,
								"aria-label": t("auth:shell.signOut"),
								className: `flex min-h-[40px] items-center rounded-xl text-xs font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer ${sidebarCollapsed ? "w-11 justify-center px-0" : "w-full gap-2.5 px-3 py-2"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
									className: "h-4 w-4 shrink-0",
									"aria-hidden": "true"
								}), !sidebarCollapsed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:shell.signOut") })]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `flex-1 flex flex-col min-h-[100dvh] transition-[padding] duration-200 ${sidebarCollapsed ? "lg:pl-20" : "lg:pl-64"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
						className: "sticky top-0 z-30 pt-safe border-b border-slate-200 bg-white/95 backdrop-blur-sm lg:hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex h-14 items-center justify-between gap-2 px-3 sm:px-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyDoodhLogo, {
								variant: "compact",
								size: "md"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1 shrink-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationBellButton, {}),
									user.role === "SHOP_OWNER" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavLink, {
										to: "/shop/settings",
										"aria-label": t("auth:shell.shopSettings"),
										className: `flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${location.pathname === "/shop/settings" ? "bg-teal-50 text-teal-700" : "text-slate-600 hover:bg-slate-100"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, {
											className: "h-5 w-5",
											"aria-hidden": "true"
										})
									}),
									user.role === "SUPER_ADMIN" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavLink, {
										to: "/admin/settings",
										"aria-label": t("nav:admin.settings"),
										className: `flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${location.pathname === "/admin/settings" ? "bg-teal-50 text-teal-700" : "text-slate-600 hover:bg-slate-100"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, {
											className: "h-5 w-5",
											"aria-hidden": "true"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setPasswordModalOpen(true),
										"aria-label": t("auth:shell.changePassword"),
										className: "flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, {
											className: "h-5 w-5",
											"aria-hidden": "true"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => void logout(),
										"aria-label": t("auth:shell.signOut"),
										className: "flex h-11 w-11 items-center justify-center rounded-xl text-red-700 hover:bg-red-50 transition-colors cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
											className: "h-5 w-5",
											"aria-hidden": "true"
										})
									})
								]
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "hidden lg:flex h-16 items-center justify-between gap-6 border-b border-slate-200 bg-white px-8",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "min-w-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-lg font-semibold text-slate-900 truncate",
								children: title
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-4 text-sm text-slate-600 shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationBellButton, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: user.name }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									className: "text-slate-300",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-xs text-slate-500",
									children: user.mobile
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
						className: "flex-1 px-3.5 py-4 pb-24 mobile-main-pb sm:px-6 lg:px-8 lg:py-7 lg:pb-10",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mx-auto max-w-7xl",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppStatusBanners, {}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-4 flex items-center justify-between gap-3 lg:hidden",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
										className: "text-xl font-bold text-slate-900 min-w-0 truncate",
										children: title
									}), shop && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "shrink-0 truncate max-w-[130px] text-xs font-medium text-slate-500",
										children: shop.shopName
									})]
								}),
								(location.pathname === "/shop" || location.pathname === "/employee" || location.pathname === "/admin") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mb-4",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallPrompt, { variant: "banner" })
								}),
								children
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						"aria-label": t("auth:shell.mobileNavigation"),
						className: "fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe lg:hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `grid h-14 items-center ${mobileBottomItems.length <= 1 ? "grid-cols-1" : mobileBottomItems.length === 2 ? "grid-cols-2" : mobileBottomItems.length === 3 ? "grid-cols-3" : mobileBottomItems.length === 4 ? "grid-cols-4" : "grid-cols-5"}`,
							children: mobileBottomItems.map((item) => {
								const Icon = item.Icon;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(NavLink, {
									to: item.to,
									end: item.end,
									className: ({ isActive }) => `flex h-full min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors ${isActive ? "text-teal-700" : "text-slate-500 hover:text-slate-900"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
										className: "h-5 w-5 shrink-0",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate max-w-full",
										children: item.shortLabel
									})]
								}, item.to);
							})
						})
					})
				]
			}),
			passwordModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChangePasswordModal, { onClose: () => setPasswordModalOpen(false) })
		]
	});
}
export { resolveShopOperationalModules as n, AppShell as t };
