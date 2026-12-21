// src/utils/moduleEntitlements.ts
var PLATFORM_MODULES = {
	DELIVERY: "DELIVERY",
	PICKUP: "PICKUP",
	POS: "POS"
};
var ALL_PLATFORM_MODULES = [
	PLATFORM_MODULES.DELIVERY,
	PLATFORM_MODULES.PICKUP,
	PLATFORM_MODULES.POS
];
function deduplicateClientModules(modules) {
	const seen = /* @__PURE__ */ new Set();
	const result = [];
	for (const mod of ALL_PLATFORM_MODULES) if (modules.includes(mod) && !seen.has(mod)) {
		seen.add(mod);
		result.push(mod);
	}
	return result;
}
function getShopModuleState(entitlements, mod) {
	return entitlements?.modules?.[mod] ?? null;
}
function isModuleEntitled(entitlements, mod) {
	if (!entitlements) return mod === PLATFORM_MODULES.DELIVERY;
	return Boolean(entitlements.modules?.[mod]?.entitled);
}
function isHybridEntitled(entitlements) {
	if (!entitlements) return false;
	return Boolean(entitlements.canUseHybrid || entitlements.canUseHomeDelivery && entitlements.canUseStorePickup);
}
function getModuleStatusBadgeTone(status) {
	switch (status) {
		case "ACTIVE": return "emerald";
		case "UPCOMING": return "sky";
		case "EXPIRED": return "amber";
		case "REVOKED": return "red";
		default: return "slate";
	}
}
function toIstDateInputValue(iso) {
	if (!iso) return "";
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Kolkata",
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).format(date);
}
export { getShopModuleState as a, toIstDateInputValue as c, getModuleStatusBadgeTone as i, PLATFORM_MODULES as n, isHybridEntitled as o, deduplicateClientModules as r, isModuleEntitled as s, ALL_PLATFORM_MODULES as t };
