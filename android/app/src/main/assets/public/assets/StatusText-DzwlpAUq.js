import { At as Clock, Lt as CirclePause, Nt as CircleX, Rt as CircleCheck, f as TriangleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation } from "./DailyDoodhLogo-YM8hB7KU.js";
import { x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
// src/components/StatusText.tsx
var import_jsx_runtime = require_jsx_runtime();
var STATUS_STYLE = {
	ACTIVE: {
		colorClass: "text-emerald-700",
		Icon: CircleCheck
	},
	TRIAL: {
		colorClass: "text-sky-700",
		Icon: Clock
	},
	GRACE_PERIOD: {
		colorClass: "text-amber-700",
		Icon: TriangleAlert
	},
	EXPIRED: {
		colorClass: "text-red-700",
		Icon: CircleX
	},
	SUSPENDED: {
		colorClass: "text-red-700",
		Icon: CirclePause
	},
	INACTIVE: {
		colorClass: "text-slate-600",
		Icon: CirclePause
	},
	READ_ONLY: {
		colorClass: "text-amber-700",
		Icon: TriangleAlert
	},
	PAUSED: {
		colorClass: "text-amber-700",
		Icon: CirclePause
	},
	STOPPED: {
		colorClass: "text-slate-600",
		Icon: CircleX
	},
	PENDING: {
		colorClass: "text-sky-700",
		Icon: Clock
	},
	PARTIALLY_COMPLETED: {
		colorClass: "text-amber-700",
		Icon: TriangleAlert
	},
	DELIVERED: {
		colorClass: "text-emerald-700",
		Icon: CircleCheck
	},
	NOT_DELIVERED: {
		colorClass: "text-red-700",
		Icon: CircleX
	},
	CANCELLED: {
		colorClass: "text-slate-600",
		Icon: CircleX
	},
	COMPLETED_WITH_EXCEPTIONS: {
		colorClass: "text-amber-700",
		Icon: TriangleAlert
	},
	RESOLVED: {
		colorClass: "text-emerald-700",
		Icon: CircleCheck
	},
	RATE_UNAVAILABLE: {
		colorClass: "text-red-700",
		Icon: TriangleAlert
	},
	UPCOMING: {
		colorClass: "text-sky-700",
		Icon: Clock
	},
	IN_EFFECT: {
		colorClass: "text-amber-700",
		Icon: TriangleAlert
	},
	COMPLETED: {
		colorClass: "text-emerald-700",
		Icon: CircleCheck
	},
	SCHEDULED: {
		colorClass: "text-sky-700",
		Icon: Clock
	},
	PENDING_VERIFICATION: {
		colorClass: "text-amber-700",
		Icon: Clock
	},
	VERIFIED: {
		colorClass: "text-emerald-700",
		Icon: CircleCheck
	},
	REJECTED: {
		colorClass: "text-red-700",
		Icon: CircleX
	}
};
function StatusText({ status }) {
	const { t } = useTranslation("common");
	const style = STATUS_STYLE[status] ?? {
		colorClass: "text-slate-700",
		Icon: Clock
	};
	const Icon = style.Icon;
	const label = t(`status.${status}`, { defaultValue: status });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: `inline-flex items-center gap-1.5 text-sm font-semibold ${style.colorClass}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
			className: "h-4 w-4 shrink-0",
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label })]
	});
}
export { StatusText as t };
