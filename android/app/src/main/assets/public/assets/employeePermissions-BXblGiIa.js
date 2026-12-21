// src/utils/employeePermissions.ts
var EMPLOYEE_RESPONSIBILITY_OPTIONS = [
	"HOME_DELIVERY_ONLY",
	"STORE_PICKUP_ONLY",
	"POS_ONLY",
	"HOME_DELIVERY_AND_STORE_PICKUP",
	"HOME_DELIVERY_AND_POS",
	"STORE_PICKUP_AND_POS",
	"ALL_OPERATIONS"
];
var HOME_DELIVERY_PERMISSION_KEYS = [
	"canViewAssignedCustomers",
	"canMarkDelivery",
	"canUpdateDeliveredQuantity",
	"canRecordCustomerCancellation",
	"canAddExtraDeliveryItems",
	"canUndoOwnDelivery",
	"canBulkMarkDelivery"
];
var STORE_PICKUP_PERMISSION_KEYS = [
	"canViewPickupQueue",
	"canConfirmStorePickup",
	"canAdjustPickupQuantity",
	"canAddExtraPickupItems",
	"canMarkPickupNotCollected"
];
var POS_PERMISSION_KEYS = [
	"canViewPosCatalog",
	"canCreatePosSale",
	"canApplyPosDiscount",
	"canCancelPosSale",
	"canRefundPosSale",
	"canAccessPosReceipts"
];
var EMPLOYEE_FINANCIAL_PERMISSION_KEYS = ["canCollectPayment", "canViewAssignedCustomerBalance"];
var DEFAULT_EMPLOYEE_PERMISSIONS = {
	canHandleHomeDelivery: true,
	canViewAssignedCustomers: true,
	canMarkDelivery: true,
	canUpdateDeliveredQuantity: false,
	canRecordCustomerCancellation: false,
	canCollectPayment: false,
	canViewAssignedCustomerBalance: false,
	canAddExtraDeliveryItems: false,
	canUndoOwnDelivery: false,
	canBulkMarkDelivery: false,
	canHandleStorePickup: false,
	canViewPickupQueue: false,
	canConfirmStorePickup: false,
	canAdjustPickupQuantity: false,
	canAddExtraPickupItems: false,
	canMarkPickupNotCollected: false,
	canHandlePosSales: false,
	canViewPosCatalog: false,
	canCreatePosSale: false,
	canApplyPosDiscount: false,
	canCancelPosSale: false,
	canRefundPosSale: false,
	canAccessPosReceipts: false
};
function normalizeClientEmployeePermissions(raw) {
	const source = raw ?? {};
	const canHandleHomeDelivery = typeof source.canHandleHomeDelivery === "boolean" ? source.canHandleHomeDelivery : true;
	const canHandleStorePickup = typeof source.canHandleStorePickup === "boolean" ? source.canHandleStorePickup : false;
	const canHandlePosSales = typeof source.canHandlePosSales === "boolean" ? source.canHandlePosSales : false;
	return {
		canHandleHomeDelivery,
		canViewAssignedCustomers: canHandleHomeDelivery ? source.canViewAssignedCustomers ?? true : false,
		canMarkDelivery: canHandleHomeDelivery ? source.canMarkDelivery ?? true : false,
		canUpdateDeliveredQuantity: canHandleHomeDelivery ? source.canUpdateDeliveredQuantity ?? false : false,
		canRecordCustomerCancellation: canHandleHomeDelivery ? source.canRecordCustomerCancellation ?? false : false,
		canCollectPayment: source.canCollectPayment ?? false,
		canViewAssignedCustomerBalance: source.canViewAssignedCustomerBalance ?? false,
		canAddExtraDeliveryItems: canHandleHomeDelivery ? source.canAddExtraDeliveryItems ?? false : false,
		canUndoOwnDelivery: canHandleHomeDelivery ? source.canUndoOwnDelivery ?? false : false,
		canBulkMarkDelivery: canHandleHomeDelivery ? source.canBulkMarkDelivery ?? false : false,
		canHandleStorePickup,
		canViewPickupQueue: canHandleStorePickup ? source.canViewPickupQueue ?? false : false,
		canConfirmStorePickup: canHandleStorePickup ? source.canConfirmStorePickup ?? false : false,
		canAdjustPickupQuantity: canHandleStorePickup ? source.canAdjustPickupQuantity ?? false : false,
		canAddExtraPickupItems: canHandleStorePickup ? source.canAddExtraPickupItems ?? false : false,
		canMarkPickupNotCollected: canHandleStorePickup ? source.canMarkPickupNotCollected ?? false : false,
		canHandlePosSales,
		canViewPosCatalog: canHandlePosSales ? source.canViewPosCatalog ?? false : false,
		canCreatePosSale: canHandlePosSales ? source.canCreatePosSale ?? false : false,
		canApplyPosDiscount: canHandlePosSales ? source.canApplyPosDiscount ?? false : false,
		canCancelPosSale: canHandlePosSales ? source.canCancelPosSale ?? false : false,
		canRefundPosSale: canHandlePosSales ? source.canRefundPosSale ?? false : false,
		canAccessPosReceipts: canHandlePosSales ? source.canAccessPosReceipts ?? false : false
	};
}
function hasAtLeastOneOperationalTrack(raw) {
	const normalized = normalizeClientEmployeePermissions(raw);
	return Boolean(normalized.canHandleHomeDelivery || normalized.canHandleStorePickup || normalized.canHandlePosSales);
}
function deriveClientEmployeeResponsibility(raw) {
	const normalized = normalizeClientEmployeePermissions(raw);
	const d = normalized.canHandleHomeDelivery;
	const p = normalized.canHandleStorePickup;
	const pos = normalized.canHandlePosSales;
	if (d && p && pos) return "ALL_OPERATIONS";
	if (d && p) return "HOME_DELIVERY_AND_STORE_PICKUP";
	if (d && pos) return "HOME_DELIVERY_AND_POS";
	if (p && pos) return "STORE_PICKUP_AND_POS";
	if (p) return "STORE_PICKUP_ONLY";
	if (pos) return "POS_ONLY";
	return "HOME_DELIVERY_ONLY";
}
function buildClientPermissionsForMode(mode, existing) {
	const base = normalizeClientEmployeePermissions(existing);
	const enableDelivery = mode === "HOME_DELIVERY_ONLY" || mode === "HOME_DELIVERY_AND_STORE_PICKUP" || mode === "HOME_DELIVERY_AND_POS" || mode === "ALL_OPERATIONS";
	const enablePickup = mode === "STORE_PICKUP_ONLY" || mode === "HOME_DELIVERY_AND_STORE_PICKUP" || mode === "STORE_PICKUP_AND_POS" || mode === "ALL_OPERATIONS";
	const enablePos = mode === "POS_ONLY" || mode === "HOME_DELIVERY_AND_POS" || mode === "STORE_PICKUP_AND_POS" || mode === "ALL_OPERATIONS";
	return {
		...base,
		canHandleHomeDelivery: enableDelivery,
		canViewAssignedCustomers: enableDelivery ? base.canHandleHomeDelivery ? base.canViewAssignedCustomers : true : false,
		canMarkDelivery: enableDelivery ? base.canHandleHomeDelivery ? base.canMarkDelivery : true : false,
		canUpdateDeliveredQuantity: enableDelivery ? base.canUpdateDeliveredQuantity : false,
		canRecordCustomerCancellation: enableDelivery ? base.canRecordCustomerCancellation : false,
		canAddExtraDeliveryItems: enableDelivery ? base.canAddExtraDeliveryItems : false,
		canUndoOwnDelivery: enableDelivery ? base.canUndoOwnDelivery : false,
		canBulkMarkDelivery: enableDelivery ? base.canBulkMarkDelivery : false,
		canHandleStorePickup: enablePickup,
		canViewPickupQueue: enablePickup ? base.canHandleStorePickup ? base.canViewPickupQueue : true : false,
		canConfirmStorePickup: enablePickup ? base.canHandleStorePickup ? base.canConfirmStorePickup : true : false,
		canAdjustPickupQuantity: enablePickup ? base.canHandleStorePickup ? base.canAdjustPickupQuantity : true : false,
		canAddExtraPickupItems: enablePickup ? base.canHandleStorePickup ? base.canAddExtraPickupItems : true : false,
		canMarkPickupNotCollected: enablePickup ? base.canHandleStorePickup ? base.canMarkPickupNotCollected : true : false,
		canHandlePosSales: enablePos,
		canViewPosCatalog: enablePos ? base.canHandlePosSales ? base.canViewPosCatalog : true : false,
		canCreatePosSale: enablePos ? base.canHandlePosSales ? base.canCreatePosSale : true : false,
		canApplyPosDiscount: enablePos ? base.canApplyPosDiscount : false,
		canCancelPosSale: enablePos ? base.canCancelPosSale : false,
		canRefundPosSale: enablePos ? base.canRefundPosSale : false,
		canAccessPosReceipts: enablePos ? base.canHandlePosSales ? base.canAccessPosReceipts : true : false
	};
}
function toggleClientOperationalTrack(current, track, enabled) {
	const nextDelivery = track === "delivery" ? enabled : current.canHandleHomeDelivery;
	const nextPickup = track === "pickup" ? enabled : current.canHandleStorePickup;
	const nextPos = track === "pos" ? enabled : current.canHandlePosSales;
	if (!nextDelivery && !nextPickup && !nextPos) return {
		...current,
		canHandleHomeDelivery: false,
		canViewAssignedCustomers: false,
		canMarkDelivery: false,
		canUpdateDeliveredQuantity: false,
		canRecordCustomerCancellation: false,
		canAddExtraDeliveryItems: false,
		canUndoOwnDelivery: false,
		canBulkMarkDelivery: false,
		canHandleStorePickup: false,
		canViewPickupQueue: false,
		canConfirmStorePickup: false,
		canAdjustPickupQuantity: false,
		canAddExtraPickupItems: false,
		canMarkPickupNotCollected: false,
		canHandlePosSales: false,
		canViewPosCatalog: false,
		canCreatePosSale: false,
		canApplyPosDiscount: false,
		canCancelPosSale: false,
		canRefundPosSale: false,
		canAccessPosReceipts: false
	};
	let mode = "HOME_DELIVERY_ONLY";
	if (nextDelivery && nextPickup && nextPos) mode = "ALL_OPERATIONS";
	else if (nextDelivery && nextPickup) mode = "HOME_DELIVERY_AND_STORE_PICKUP";
	else if (nextDelivery && nextPos) mode = "HOME_DELIVERY_AND_POS";
	else if (nextPickup && nextPos) mode = "STORE_PICKUP_AND_POS";
	else if (nextPickup) mode = "STORE_PICKUP_ONLY";
	else if (nextPos) mode = "POS_ONLY";
	return buildClientPermissionsForMode(mode, current);
}
function isResponsibilityModeEntitled(mode, entitlements) {
	if (!entitlements) return mode === "HOME_DELIVERY_ONLY";
	const needsDelivery = mode === "HOME_DELIVERY_ONLY" || mode === "HOME_DELIVERY_AND_STORE_PICKUP" || mode === "HOME_DELIVERY_AND_POS" || mode === "ALL_OPERATIONS";
	const needsPickup = mode === "STORE_PICKUP_ONLY" || mode === "HOME_DELIVERY_AND_STORE_PICKUP" || mode === "STORE_PICKUP_AND_POS" || mode === "ALL_OPERATIONS";
	const needsPos = mode === "POS_ONLY" || mode === "HOME_DELIVERY_AND_POS" || mode === "STORE_PICKUP_AND_POS" || mode === "ALL_OPERATIONS";
	if (needsDelivery && !entitlements.canUseHomeDelivery) return false;
	if (needsPickup && !entitlements.canUseStorePickup) return false;
	if (needsPos && !entitlements.canUsePos) return false;
	return true;
}
function getSelectableOperationalModes(entitlements) {
	if (!entitlements) return [...EMPLOYEE_RESPONSIBILITY_OPTIONS];
	return EMPLOYEE_RESPONSIBILITY_OPTIONS.filter((mode) => isResponsibilityModeEntitled(mode, entitlements));
}
function getDefaultPermissionsForEntitledModules(entitlements) {
	return buildClientPermissionsForMode(getSelectableOperationalModes(entitlements)[0] ?? "HOME_DELIVERY_ONLY");
}
export { STORE_PICKUP_PERMISSION_KEYS as a, getSelectableOperationalModes as c, toggleClientOperationalTrack as d, POS_PERMISSION_KEYS as i, hasAtLeastOneOperationalTrack as l, EMPLOYEE_FINANCIAL_PERMISSION_KEYS as n, deriveClientEmployeeResponsibility as o, HOME_DELIVERY_PERMISSION_KEYS as r, getDefaultPermissionsForEntitledModules as s, DEFAULT_EMPLOYEE_PERMISSIONS as t, normalizeClientEmployeePermissions as u };
