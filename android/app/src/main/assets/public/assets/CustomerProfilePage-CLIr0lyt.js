import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Pt as CircleUserRound, Q as MapPin, cn as require_react, et as LogOut, g as Store, st as KeyRound, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as LanguageSelector } from "./LanguageSelector-nDh-PXXU.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as NotificationPreferencesCard } from "./NotificationPreferencesCard-f9DdbjQI.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as ChangePasswordModal } from "./ChangePasswordModal-Bqxo-E7f.js";
import { t as CustomerShell } from "./CustomerShell-DeH5jYDp.js";
import { t as customerPortalApi } from "./customerPortalApi-BlubOeQA.js";
import { f as formatMobileDisplay, u as formatIstDate } from "./formatters-CO7nw2SC.js";
// src/features/customer/CustomerProfilePage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function CustomerProfilePage() {
	const { t } = useTranslation(["nav", "auth"]);
	const { logout } = useAuth();
	const [changePwOpen, setChangePwOpen] = (0, import_react.useState)(false);
	const profileQuery = useQuery({
		queryKey: ["customer-portal-profile"],
		queryFn: () => customerPortalApi.getProfile()
	});
	const data = profileQuery.data;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CustomerShell, {
		title: t("nav:customer.profile", { defaultValue: "Profile" }),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				profileQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("auth:customerPortal.loading") }),
				profileQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2.5",
					role: "alert",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: profileQuery.error instanceof Error ? profileQuery.error.message : t("auth:customerPortal.loadError") })]
				}),
				data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleUserRound, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-bold text-slate-900",
									children: data.customer.fullName
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-mono text-slate-500",
									children: data.customer.customerCode
								})] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: data.customer.status })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: t("auth:customerPortal.fields.mobile")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 font-mono font-semibold text-slate-900 tabular-nums",
									children: formatMobileDisplay(data.customer.mobile)
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: t("auth:customerPortal.fields.email")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 text-slate-800",
									children: data.customer.email || "—"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: t("auth:customerPortal.fields.preferredShift")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 text-slate-800",
									children: t(`auth:customerPortal.shifts.${data.customer.preferredShift}`)
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: t("auth:customerPortal.fields.customerSince")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 text-slate-800 tabular-nums",
									children: data.customer.customerSince
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dt", {
										className: "text-xs text-slate-500 flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {
											className: "h-3.5 w-3.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.fields.address") })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-0.5 text-slate-900",
										children: [
											data.customer.flatNumber,
											data.customer.buildingName,
											data.customer.addressLine1,
											data.customer.addressLine2,
											data.customer.landmark,
											data.customer.locality,
											`${data.customer.city}, ${data.customer.state}`,
											data.customer.postalCode
										].filter(Boolean).join(", ")
									})]
								}),
								data.customer.portalLastLoginAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-xs text-slate-500",
										children: t("auth:customerPortal.fields.lastLogin")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-0.5 text-xs text-slate-600 tabular-nums",
										children: formatIstDate(data.customer.portalLastLoginAt, true)
									})]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 text-sm font-semibold text-slate-900",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, {
									className: "h-4 w-4 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.linkedShopTitle") })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm text-slate-800",
								children: [
									data.shop.shopName,
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-xs text-slate-500",
										children: [
											"(",
											data.shop.shopCode,
											")"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600 font-mono tabular-nums",
								children: formatMobileDisplay(data.shop.mobile)
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: t("auth:customerPortal.preferencesTitle")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanguageSelector, {
								variant: "compact",
								idPrefix: "customer-lang"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-3 pt-2 border-t border-slate-100",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setChangePwOpen(true),
									className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, {
										className: "h-4 w-4 text-teal-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:shell.changePassword") })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void logout(),
									className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:shell.signOut") })]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationPreferencesCard, {})
				] })
			]
		}), changePwOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChangePasswordModal, { onClose: () => setChangePwOpen(false) })]
	});
}
export { CustomerProfilePage };
