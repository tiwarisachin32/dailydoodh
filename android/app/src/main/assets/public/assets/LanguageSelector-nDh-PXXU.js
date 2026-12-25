import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { cn as require_react, ht as Globe } from "./vendor-icons-DttWO4B1.js";
import { D as changeAppLanguage, M as LOCALE_DISPLAY_META, N as SUPPORTED_LOCALES, P as useTranslation, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
// src/components/LanguageSelector.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function LanguageSelector({ variant = "card", idPrefix = "app-lang" }) {
	const { t, i18n } = useTranslation("common");
	const { isAuthenticated, updatePreferredLocale } = useAuth();
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const currentLocale = SUPPORTED_LOCALES.includes(i18n.language) ? i18n.language : "en-IN";
	async function handleSelectLocale(nextLocale) {
		if (nextLocale === currentLocale || saving) return;
		setSaving(true);
		setFeedback(null);
		try {
			if (isAuthenticated) {
				const result = await updatePreferredLocale(nextLocale);
				setFeedback({
					type: result.synced ? "success" : "error",
					message: result.synced ? t("language.saved") : t("language.saveError")
				});
			} else await changeAppLanguage(nextLocale, { explicitGuestChoice: true });
		} catch {
			setFeedback({
				type: "error",
				message: t("language.saveError")
			});
		} finally {
			setSaving(false);
		}
	}
	if (variant === "compact") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center justify-between gap-2",
			role: "group",
			"aria-labelledby": `${idPrefix}-label`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				id: `${idPrefix}-label`,
				className: "inline-flex items-center gap-1.5 text-xs font-medium text-slate-600",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, {
					className: "h-3.5 w-3.5 text-teal-700 shrink-0",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("language.label") })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-3 gap-1.5 w-full sm:w-auto",
				children: SUPPORTED_LOCALES.map((code) => {
					const meta = LOCALE_DISPLAY_META[code];
					const active = currentLocale === code;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: saving,
						onClick: () => void handleSelectLocale(code),
						"aria-pressed": active,
						className: `min-h-[44px] rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 ${active ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`,
						children: meta.nativeLabel
					}, code);
				})
			})]
		}), feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: `text-xs ${feedback.type === "success" ? "text-emerald-700" : "text-amber-700"}`,
			role: "status",
			children: feedback.message
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				id: `${idPrefix}-label`,
				className: "flex items-center gap-2 text-sm font-semibold text-slate-900",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, {
					className: "h-4 w-4 text-teal-700 shrink-0",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("language.label") })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-xs text-slate-600",
				children: t("language.helper")
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 gap-2 sm:grid-cols-3",
				role: "group",
				"aria-labelledby": `${idPrefix}-label`,
				children: SUPPORTED_LOCALES.map((code) => {
					const meta = LOCALE_DISPLAY_META[code];
					const active = currentLocale === code;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: saving,
						onClick: () => void handleSelectLocale(code),
						"aria-pressed": active,
						className: `flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left transition-colors cursor-pointer disabled:opacity-60 ${active ? "border-teal-700 bg-teal-50/70 text-teal-900" : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm font-semibold",
							children: meta.nativeLabel
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `text-xs font-medium ${active ? "text-teal-700" : "text-slate-500"}`,
							children: meta.englishName
						})]
					}, code);
				})
			}),
			saving && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-slate-500",
				role: "status",
				children: t("language.saving")
			}),
			feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: `text-xs font-medium ${feedback.type === "success" ? "text-emerald-700" : "text-amber-700"}`,
				role: "status",
				children: feedback.message
			})
		]
	});
}
export { LanguageSelector as t };
