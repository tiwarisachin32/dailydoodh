import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { tt as Lock } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as employeeApi } from "./employeeApi-BdsvXPkl.js";
import { t as DailyPickupQueueView } from "./DailyPickupQueueView-BRm7Y-hL.js";
// src/features/employee/EmployeePickupsPage.tsx
var import_jsx_runtime = require_jsx_runtime();
function EmployeePickupsPage() {
	const { t } = useTranslation(["employee", "common"]);
	const capabilitiesQuery = useQuery({
		queryKey: ["employee", "pickup-capabilities"],
		queryFn: () => employeeApi.getPickupCapabilities(),
		retry: false
	});
	const isForbidden = capabilitiesQuery.error instanceof ApiClientError && capabilitiesQuery.error.statusCode === 403;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("employee:pickupsPlaceholder.pageTitle"),
		children: [
			capabilitiesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "max-w-5xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500",
				children: t("common:actions.loading")
			}),
			capabilitiesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-3xl rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800 flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
					className: "h-4 w-4 mt-0.5 shrink-0",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: isForbidden ? t("employee:pickupsPlaceholder.accessDenied") : t("employee:pickupsPlaceholder.loadError") })]
			}),
			capabilitiesQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyPickupQueueView, {
				mode: "employee",
				permissions: {
					canConfirm: capabilitiesQuery.data.permissions.canConfirmStorePickup,
					canAdjustQuantity: capabilitiesQuery.data.permissions.canAdjustPickupQuantity,
					canAddExtra: capabilitiesQuery.data.permissions.canAddExtraPickupItems,
					canMarkNotCollected: capabilitiesQuery.data.permissions.canMarkPickupNotCollected,
					canCancel: false,
					canGenerate: capabilitiesQuery.data.permissions.canViewPickupQueue,
					showPricing: false,
					operationsAvailable: capabilitiesQuery.data.operationsAvailable
				}
			})
		]
	});
}
export { EmployeePickupsPage };
