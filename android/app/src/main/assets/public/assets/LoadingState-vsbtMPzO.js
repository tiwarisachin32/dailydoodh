import { P as useTranslation, t as DailyDoodhLogo } from "./DailyDoodhLogo-YM8hB7KU.js";
import { x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
// src/components/LoadingState.tsx
var import_jsx_runtime = require_jsx_runtime();
function LoadingState({ label }) {
	const { t } = useTranslation("common");
	const displayLabel = label ?? t("actions.loading");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl border border-slate-200 bg-white p-6",
		role: "status",
		"aria-live": "polite",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 flex items-center gap-2.5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyDoodhLogo, {
				variant: "icon",
				size: "sm",
				alt: "DailyDoodh"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs font-medium text-[#193E52]",
				children: displayLabel
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3 animate-pulse",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-5 w-44 rounded bg-slate-200" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-72 max-w-full rounded bg-slate-100" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-20 rounded-xl bg-slate-100" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-20 rounded-xl bg-slate-100" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-20 rounded-xl bg-slate-100" })
					]
				})
			]
		})]
	});
}
export { LoadingState as t };
