import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Ct as ExternalLink, Rt as CircleCheck, St as EyeOff, V as Phone, c as UserCheck, cn as require_react, g as Store, i as Users, tt as Lock, xt as Eye, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, g as authApi, n as useAuth, t as DailyDoodhLogo } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as AppStatusBanners, t as PWAInstallPrompt } from "./PWAInstallPrompt-C72kkFP6.js";
import { t as LanguageSelector } from "./LanguageSelector-nDh-PXXU.js";
// src/features/auth/LoginPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function isEmbeddedIframe() {
	try {
		return window.self !== window.top;
	} catch {
		return true;
	}
}
function LoginPage() {
	const { t } = useTranslation("auth");
	const { login, customerLogin, sessionStatus, refreshSession } = useAuth();
	const [loginMode, setLoginMode] = (0, import_react.useState)("staff");
	const [shopCode, setShopCode] = (0, import_react.useState)("");
	const [identifier, setIdentifier] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [showPassword, setShowPassword] = (0, import_react.useState)(false);
	const [fieldError, setFieldError] = (0, import_react.useState)(null);
	const [serverError, setServerError] = (0, import_react.useState)(null);
	const [cookieBlocked, setCookieBlocked] = (0, import_react.useState)(false);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const healthQuery = useQuery({
		queryKey: ["system-health"],
		queryFn: () => authApi.getHealth(),
		retry: false,
		staleTime: 3e4
	});
	const dbState = healthQuery.data?.database.state;
	const customerPortalEnabled = healthQuery.data?.features?.customerPortalEnabled;
	function switchMode(nextMode) {
		setLoginMode(nextMode);
		setFieldError(null);
		setServerError(null);
		setCookieBlocked(false);
		setPassword("");
	}
	async function handleSubmit(event) {
		event.preventDefault();
		setFieldError(null);
		setServerError(null);
		setCookieBlocked(false);
		if (loginMode === "customer") {
			const trimmedShopCode = shopCode.trim().toUpperCase();
			const trimmedMobile = identifier.trim();
			if (!trimmedShopCode) {
				setFieldError(t("login.errors.shopCodeRequired"));
				return;
			}
			if (!trimmedMobile) {
				setFieldError(t("login.errors.mobileRequired"));
				return;
			}
			if (!password) {
				setFieldError(t("login.errors.passwordRequired"));
				return;
			}
			setSubmitting(true);
			try {
				await customerLogin(trimmedShopCode, trimmedMobile, password);
			} catch (error) {
				if (error instanceof ApiClientError) {
					if (error.code === "SESSION_COOKIE_BLOCKED") setCookieBlocked(true);
					setServerError(error.message);
				} else setServerError(t("login.errors.signInFailed"));
			} finally {
				setSubmitting(false);
			}
			return;
		}
		const trimmedId = identifier.trim();
		if (!trimmedId) {
			setFieldError(t("login.errors.identifierRequired"));
			return;
		}
		if (!password) {
			setFieldError(t("login.errors.passwordRequired"));
			return;
		}
		setSubmitting(true);
		try {
			await login(trimmedId, password);
		} catch (error) {
			if (error instanceof ApiClientError) {
				if (error.code === "SESSION_COOKIE_BLOCKED") setCookieBlocked(true);
				setServerError(error.message);
			} else setServerError(t("login.errors.signInFailed"));
		} finally {
			setSubmitting(false);
		}
	}
	const inIframe = isEmbeddedIframe();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-[100dvh] bg-slate-50 flex flex-col justify-center px-4 py-8 pb-safe sm:px-6 lg:px-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto w-full max-w-md space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mb-3 flex flex-col items-center text-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyDoodhLogo, {
						variant: "full",
						size: "lg"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppStatusBanners, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mb-5 pb-4 border-b border-slate-100",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanguageSelector, {
								variant: "compact",
								idPrefix: "login-lang"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1",
							role: "tablist",
							"aria-label": t("login.modeSelectorAria"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "tab",
								"aria-selected": loginMode === "staff",
								onClick: () => switchMode("staff"),
								className: `min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors cursor-pointer ${loginMode === "staff" ? "bg-white text-teal-800 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, {
									className: "h-4 w-4 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("login.staffTab") })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "tab",
								"aria-selected": loginMode === "customer",
								onClick: () => switchMode("customer"),
								className: `min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors cursor-pointer ${loginMode === "customer" ? "bg-white text-teal-800 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
									className: "h-4 w-4 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("login.customerTab") })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-xl font-bold text-slate-900",
								children: loginMode === "customer" ? t("login.customerTitle") : t("login.title")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm text-slate-600",
								children: loginMode === "customer" ? t("login.customerSubtitle") : t("login.subtitle")
							})]
						}),
						loginMode === "customer" && customerPortalEnabled === false && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900",
							role: "status",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
									className: "mt-0.5 h-4 w-4 shrink-0 text-amber-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold",
									children: t("login.customerPortalDisabledTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-xs text-amber-800",
									children: t("login.customerPortalDisabledBody")
								})] })]
							})
						}),
						dbState && dbState !== "connected" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900",
							role: "alert",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
									className: "mt-0.5 h-4 w-4 shrink-0 text-amber-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold",
									children: t("login.dbPendingTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-xs text-amber-800",
									children: dbState === "unconfigured" ? t("login.dbUnconfigured") : t("login.dbUnreachable")
								})] })]
							})
						}) : sessionStatus === "service_unavailable" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mb-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900",
							role: "alert",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
										className: "mt-0.5 h-4 w-4 shrink-0 text-amber-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold",
										children: t("login.serverWakingTitle")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-0.5 text-xs text-amber-800",
										children: t("login.serverWakingDescription")
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										refreshSession();
										healthQuery.refetch();
									},
									className: "shrink-0 min-h-[44px] rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer",
									children: t("common:actions.retry")
								})]
							})
						}) : null,
						(fieldError || serverError) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mb-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800",
							role: "alert",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
									className: "mt-0.5 h-4 w-4 shrink-0 text-red-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: fieldError || serverError }), cookieBlocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-xs text-red-700 space-y-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: inIframe ? t("login.errors.cookieIframeHint") : t("login.errors.cookieBrowserHint") }), inIframe && typeof window !== "undefined" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: window.location.href,
											target: "_blank",
											rel: "noopener noreferrer",
											className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 font-semibold text-white hover:bg-red-800 transition-colors",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("login.errors.openStandaloneTab") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											})]
										})]
									})]
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: handleSubmit,
							className: "space-y-4",
							noValidate: true,
							children: [
								loginMode === "customer" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "login-shop-code",
									className: "block text-sm font-medium text-slate-700 mb-1.5",
									children: t("login.shopCodeLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, {
										className: "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										id: "login-shop-code",
										type: "text",
										autoComplete: "organization",
										autoCapitalize: "characters",
										autoCorrect: "off",
										enterKeyHint: "next",
										value: shopCode,
										onChange: (e) => setShopCode(e.target.value.toUpperCase()),
										placeholder: t("login.shopCodePlaceholder"),
										className: "min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-base sm:text-sm font-mono uppercase text-slate-900 placeholder:text-slate-400 placeholder:font-sans placeholder:normal-case focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20",
										disabled: submitting
									})]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "login-identifier",
									className: "block text-sm font-medium text-slate-700 mb-1.5",
									children: loginMode === "customer" ? t("login.mobileLabel") : t("login.identifierLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
										className: "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										id: "login-identifier",
										type: loginMode === "customer" ? "tel" : "text",
										inputMode: loginMode === "customer" ? "tel" : void 0,
										autoComplete: "username",
										autoCapitalize: "none",
										autoCorrect: "off",
										enterKeyHint: "next",
										value: identifier,
										onChange: (e) => setIdentifier(e.target.value),
										placeholder: loginMode === "customer" ? t("login.mobilePlaceholder") : t("login.identifierPlaceholder"),
										className: "min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20",
										disabled: submitting
									})]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "login-password",
									className: "block text-sm font-medium text-slate-700 mb-1.5",
									children: t("login.passwordLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
											className: "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400",
											"aria-hidden": "true"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											id: "login-password",
											type: showPassword ? "text" : "password",
											autoComplete: "current-password",
											enterKeyHint: "done",
											value: password,
											onChange: (e) => setPassword(e.target.value),
											placeholder: t("login.passwordPlaceholder"),
											className: "min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-12 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20",
											disabled: submitting
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setShowPassword((prev) => !prev),
											"aria-label": showPassword ? t("login.hidePassword") : t("login.showPassword"),
											className: "absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer",
											children: showPassword ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, {
												className: "h-4 w-4",
												"aria-hidden": "true"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
												className: "h-4 w-4",
												"aria-hidden": "true"
											})
										})
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									disabled: submitting,
									className: "mt-2 min-h-[48px] w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 disabled:opacity-60 transition-colors cursor-pointer",
									children: submitting ? t("login.submitting") : t("login.submit")
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500 space-y-1.5",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
									className: "h-3.5 w-3.5 text-teal-700 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: loginMode === "customer" ? t("login.customerProvisionedNote") : t("login.provisionedNote") })]
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallPrompt, { variant: "banner" })
			]
		})
	});
}
export { LoginPage };
