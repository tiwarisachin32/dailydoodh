import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { St as EyeOff, cn as require_react, et as LogOut, st as KeyRound, xt as Eye, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { C as isNativeTokenAuthActive, P as useTranslation, _ as ApiClientError, g as authApi, n as useAuth, t as DailyDoodhLogo, w as nativeAuthSession } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as LanguageSelector } from "./LanguageSelector-nDh-PXXU.js";
import { x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
// src/features/auth/ForcePasswordChangePage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ForcePasswordChangePage() {
	const { t } = useTranslation("auth");
	const { user, refreshSession, logout } = useAuth();
	const [currentPassword, setCurrentPassword] = (0, import_react.useState)("");
	const [newPassword, setNewPassword] = (0, import_react.useState)("");
	const [confirmPassword, setConfirmPassword] = (0, import_react.useState)("");
	const [showPasswords, setShowPasswords] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	async function handleSubmit(event) {
		event.preventDefault();
		setError(null);
		if (!currentPassword || !newPassword) {
			setError(t("forcePassword.errors.bothRequired"));
			return;
		}
		if (newPassword.length < 8) {
			setError(t("forcePassword.errors.minLength"));
			return;
		}
		if (!/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
			setError(t("forcePassword.errors.letterAndNumber"));
			return;
		}
		if (newPassword !== confirmPassword) {
			setError(t("forcePassword.errors.mismatch"));
			return;
		}
		setSubmitting(true);
		try {
			const res = await authApi.changePassword(currentPassword, newPassword);
			if (isNativeTokenAuthActive() && res.auth) await nativeAuthSession.setTokens(res.auth);
			await refreshSession();
		} catch (err) {
			if (err instanceof ApiClientError) setError(err.message);
			else setError(t("forcePassword.errors.updateFailed"));
		} finally {
			setSubmitting(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-8 sm:px-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto w-full max-w-md",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-6 flex justify-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyDoodhLogo, {
					variant: "full",
					size: "lg"
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mb-5 pb-4 border-b border-slate-100",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanguageSelector, {
							variant: "compact",
							idPrefix: "force-pw-lang"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-5 flex items-start gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, {
								className: "h-5 w-5",
								"aria-hidden": "true"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-lg font-bold text-slate-900",
							children: t("forcePassword.title")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm text-slate-600",
							children: user?.name ? t("forcePassword.subtitleWithName", { name: user.name }) : t("forcePassword.subtitleGeneric")
						})] })]
					}),
					error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 flex items-start gap-2.5",
						role: "alert",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
							className: "h-4 w-4 shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: error })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSubmit,
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "force-current-pw",
								className: "block text-sm font-medium text-slate-700 mb-1.5",
								children: t("forcePassword.currentLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "force-current-pw",
								type: showPasswords ? "text" : "password",
								value: currentPassword,
								onChange: (e) => setCurrentPassword(e.target.value),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20",
								disabled: submitting
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "force-new-pw",
								className: "block text-sm font-medium text-slate-700 mb-1.5",
								children: t("forcePassword.newLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "force-new-pw",
								type: showPasswords ? "text" : "password",
								value: newPassword,
								onChange: (e) => setNewPassword(e.target.value),
								placeholder: t("forcePassword.newPlaceholder"),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20",
								disabled: submitting
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "force-confirm-pw",
								className: "block text-sm font-medium text-slate-700 mb-1.5",
								children: t("forcePassword.confirmLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "force-confirm-pw",
								type: showPasswords ? "text" : "password",
								value: confirmPassword,
								onChange: (e) => setConfirmPassword(e.target.value),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20",
								disabled: submitting
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setShowPasswords((v) => !v),
								className: "inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer",
								children: [showPasswords ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showPasswords ? t("forcePassword.hidePasswords") : t("forcePassword.showPasswords") })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: submitting,
								className: "min-h-[48px] w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer",
								children: submitting ? t("forcePassword.submitting") : t("forcePassword.submit")
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-4 pt-4 border-t border-slate-100 flex justify-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void logout(),
							className: "inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, {
								className: "h-3.5 w-3.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("forcePassword.signOutInstead") })]
						})
					})
				]
			})]
		})
	});
}
export { ForcePasswordChangePage };
