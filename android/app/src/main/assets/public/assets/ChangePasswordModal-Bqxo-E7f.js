import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { Rt as CircleCheck, cn as require_react, t as X, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { C as isNativeTokenAuthActive, P as useTranslation, _ as ApiClientError, g as authApi, w as nativeAuthSession } from "./DailyDoodhLogo-YM8hB7KU.js";
import { x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
// src/features/auth/ChangePasswordModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ChangePasswordModal({ onClose }) {
	const { t } = useTranslation("auth");
	const [currentPassword, setCurrentPassword] = (0, import_react.useState)("");
	const [newPassword, setNewPassword] = (0, import_react.useState)("");
	const [confirmPassword, setConfirmPassword] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	async function handleSubmit(event) {
		event.preventDefault();
		setError(null);
		setSuccess(null);
		if (!currentPassword || !newPassword) {
			setError(t("changePasswordModal.errors.allRequired"));
			return;
		}
		if (newPassword !== confirmPassword) {
			setError(t("changePasswordModal.errors.mismatch"));
			return;
		}
		setSubmitting(true);
		try {
			const res = await authApi.changePassword(currentPassword, newPassword);
			if (isNativeTokenAuthActive() && res.auth) await nativeAuthSession.setTokens(res.auth);
			setSuccess(res.message);
			setCurrentPassword("");
			setNewPassword("");
			setConfirmPassword("");
		} catch (err) {
			setError(err instanceof ApiClientError ? err.message : t("changePasswordModal.errors.updateFailed"));
		} finally {
			setSubmitting(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "change-password-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 shadow-xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between mb-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "change-password-title",
						className: "text-lg font-semibold text-slate-900",
						children: t("changePasswordModal.title")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": t("common:actions.close"),
						className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "h-5 w-5",
							"aria-hidden": "true"
						})
					})]
				}),
				error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: error })]
				}),
				success && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 flex items-start gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: success })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "modal-current-pw",
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: t("changePasswordModal.currentLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "modal-current-pw",
							type: "password",
							value: currentPassword,
							onChange: (e) => setCurrentPassword(e.target.value),
							className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "modal-new-pw",
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: t("changePasswordModal.newLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "modal-new-pw",
							type: "password",
							value: newPassword,
							onChange: (e) => setNewPassword(e.target.value),
							placeholder: t("changePasswordModal.newPlaceholder"),
							className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "modal-confirm-pw",
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: t("changePasswordModal.confirmLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "modal-confirm-pw",
							type: "password",
							value: confirmPassword,
							onChange: (e) => setConfirmPassword(e.target.value),
							className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-3 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onClose,
								className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.close")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: submitting,
								className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
								children: submitting ? t("changePasswordModal.saving") : t("changePasswordModal.submit")
							})]
						})
					]
				})
			]
		})
	});
}
export { ChangePasswordModal as t };
