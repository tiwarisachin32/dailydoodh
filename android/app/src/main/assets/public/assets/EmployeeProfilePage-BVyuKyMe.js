import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Bt as ChevronUp, Ut as ChevronDown, cn as require_react } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as LanguageSelector } from "./LanguageSelector-nDh-PXXU.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as NotificationPreferencesCard } from "./NotificationPreferencesCard-f9DdbjQI.js";
import { t as PWAInstallPrompt } from "./PWAInstallPrompt-C72kkFP6.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as employeeApi } from "./employeeApi-BdsvXPkl.js";
import { o as deriveClientEmployeeResponsibility, u as normalizeClientEmployeePermissions } from "./employeePermissions-BXblGiIa.js";
import { f as formatMobileDisplay, u as formatIstDate } from "./formatters-CO7nw2SC.js";
// src/features/employee/EmployeeProfilePage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function EmployeeProfilePage() {
	const { t } = useTranslation(["employee", "common"]);
	const { moduleEntitlements } = useAuth();
	const [showPermissions, setShowPermissions] = (0, import_react.useState)(false);
	const { data, isLoading, isError, error } = useQuery({
		queryKey: ["employee-profile"],
		queryFn: () => employeeApi.getProfile()
	});
	const profile = data?.employeeProfile;
	const permissions = profile ? normalizeClientEmployeePermissions(profile.permissions) : null;
	const preservedBlockedTracks = [];
	if (moduleEntitlements && permissions) {
		if (permissions.canHandleHomeDelivery && !moduleEntitlements.canUseHomeDelivery) preservedBlockedTracks.push({
			module: "DELIVERY",
			status: moduleEntitlements.modules.DELIVERY.entitlementStatus
		});
		if (permissions.canHandleStorePickup && !moduleEntitlements.canUseStorePickup) preservedBlockedTracks.push({
			module: "PICKUP",
			status: moduleEntitlements.modules.PICKUP.entitlementStatus
		});
		if (permissions.canHandlePosSales && !moduleEntitlements.canUsePos) preservedBlockedTracks.push({
			module: "POS",
			status: moduleEntitlements.modules.POS.entitlementStatus
		});
	}
	const responsibility = data?.operationalResponsibility ?? profile?.operationalResponsibility ?? (profile ? deriveClientEmployeeResponsibility(profile.permissions) : null);
	const translateShift = (shift) => {
		if (shift === "MORNING") return t("employee:dashboard.shiftMorning");
		if (shift === "EVENING") return t("employee:dashboard.shiftEvening");
		if (shift === "BOTH") return t("employee:dashboard.shiftBoth");
		return shift ?? "";
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("employee:profile.pageTitle"),
		children: [
			isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("employee:profile.loadingLabel") }),
			isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
				children: error instanceof Error ? error.message : t("employee:profile.loadError")
			}),
			data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-2xl space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-4 border-b border-slate-100 pb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-lg font-bold text-slate-900",
								children: data.employee.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: [t("employee:profile.roleSubtitle"), profile ? ` · ${profile.employeeCode}` : ""]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: data.employee.status })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: t("employee:profile.registeredMobile")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-1 font-mono font-semibold text-slate-900 tabular-nums",
									children: formatMobileDisplay(data.employee.mobile)
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: t("employee:profile.email")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-1 text-slate-900",
									children: data.employee.email || "—"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-xs text-slate-500",
										children: t("employee:profile.milkShop")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-1 font-semibold text-slate-900",
										children: data.shop.shopName
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "font-mono text-xs text-slate-500",
										children: data.shop.shopCode
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: t("employee:profile.lastSignIn")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-1 font-mono text-xs text-slate-800 tabular-nums",
									children: formatIstDate(data.employee.lastLoginAt, true)
								})] }),
								profile && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									responsibility && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-xs text-slate-500",
										children: t("employee:profile.responsibility")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-1 font-medium text-slate-900",
										children: t(`employee:responsibilities.${responsibility}`)
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-xs text-slate-500",
										children: t("employee:profile.preferredShift")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-1 font-medium text-slate-900",
										children: translateShift(profile.preferredShift)
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-xs text-slate-500",
										children: t("employee:profile.joiningDate")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-1 font-mono text-xs text-slate-900",
										children: profile.joiningDate
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-xs text-slate-500",
										children: t("employee:profile.locality")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-1 text-slate-900",
										children: profile.locality || "—"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-xs text-slate-500",
										children: t("employee:profile.assignedRoutes")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-1 text-slate-900",
										children: data.assignedRoutes.length > 0 ? data.assignedRoutes.map((r) => `${r.routeCode} (${r.routeName})`).join(", ") : !permissions?.canHandleHomeDelivery ? t("employee:profile.routeNotRequired") : "—"
									})] })
								] })
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanguageSelector, { idPrefix: "employee-profile-lang" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationPreferencesCard, {}),
					permissions && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("employee:profile.permissionsTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-expanded": showPermissions,
									onClick: () => setShowPermissions((prev) => !prev),
									className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
									children: [showPermissions ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showPermissions ? t("employee:profile.hidePermissionsBtn") : t("employee:profile.viewPermissionsBtn") })]
								})]
							}),
							preservedBlockedTracks.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold",
									children: t("employee:modules.preservedNoticeTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: preservedBlockedTracks.map((item) => t("employee:modules.preservedTrackItem", {
									module: t(`employee:modules.names.${item.module}`),
									status: t(`employee:modules.statuses.${item.status}`)
								})).join(" · ") })]
							}),
							showPermissions && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
								className: "grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-slate-700 pt-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permHandleHomeDelivery"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canHandleHomeDelivery ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permViewCustomers"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canViewAssignedCustomers ? t("employee:profile.allowed") : t("employee:profile.restricted") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permMarkDelivery"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canMarkDelivery ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permUpdateQty"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canUpdateDeliveredQuantity ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permCancel"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canRecordCustomerCancellation ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permAddExtra"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canAddExtraDeliveryItems ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permUndoOwn"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canUndoOwnDelivery ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permBulkMark"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canBulkMarkDelivery ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permHandleStorePickup"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canHandleStorePickup ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permViewPickupQueue"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canViewPickupQueue ? t("employee:profile.allowed") : t("employee:profile.restricted") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permConfirmStorePickup"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canConfirmStorePickup ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permAdjustPickupQuantity"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canAdjustPickupQuantity ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permAddExtraPickupItems"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canAddExtraPickupItems ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permMarkPickupNotCollected"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canMarkPickupNotCollected ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permHandlePosSales"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canHandlePosSales ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permViewPosCatalog"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canViewPosCatalog ? t("employee:profile.allowed") : t("employee:profile.restricted") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permCreatePosSale"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canCreatePosSale ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permApplyPosDiscount"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canApplyPosDiscount ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permCancelPosSale"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canCancelPosSale ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permRefundPosSale"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canRefundPosSale ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permAccessPosReceipts"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canAccessPosReceipts ? t("employee:profile.allowed") : t("employee:profile.restricted") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permViewBalance"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canViewAssignedCustomerBalance ? t("employee:profile.allowed") : t("employee:profile.restricted") })
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
										t("employee:profile.permCollectPayment"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: permissions.canCollectPayment ? t("employee:profile.enabled") : t("employee:profile.disabled") })
									] })
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "rounded-2xl border border-slate-200 bg-white overflow-hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallPrompt, { variant: "menu-row" })
					})
				]
			})
		]
	});
}
export { EmployeeProfilePage };
