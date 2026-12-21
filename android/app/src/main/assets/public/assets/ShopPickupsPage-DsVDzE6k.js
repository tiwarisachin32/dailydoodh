import { F as useTranslation, l as useAuth } from "./index-YLFgC3iA.js";
import { t as AppShell } from "./AppShell-CnLVdycS.js";
import { t as DailyPickupQueueView } from "./DailyPickupQueueView-6oITA-rV.js";
import { x as require_jsx_runtime } from "./vendor-query-DAcqLUiE.js";
// src/features/shop/ShopPickupsPage.tsx
var import_jsx_runtime = require_jsx_runtime();
function ShopPickupsPage() {
	const { t } = useTranslation(["employee"]);
	const { subscriptionState } = useAuth();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		title: t("employee:pickups.shopPageTitle"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyPickupQueueView, {
			mode: "shop",
			permissions: {
				canConfirm: true,
				canAdjustQuantity: true,
				canAddExtra: true,
				canMarkNotCollected: true,
				canCancel: true,
				canGenerate: true,
				showPricing: true,
				operationsAvailable: subscriptionState?.canMutateBusinessData ?? true
			}
		})
	});
}
export { ShopPickupsPage };
