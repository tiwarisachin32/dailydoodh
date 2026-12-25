import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { At as Clock, B as Plus, Bt as ChevronUp, M as RotateCcw, P as RefreshCw, Ut as ChevronDown, V as Phone, Wt as Check, b as SlidersHorizontal, cn as require_react, g as Store, j as Search, n as WifiOff, t as X, tt as Lock } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, v as apiRequest } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as employeeApi } from "./employeeApi-BdsvXPkl.js";
import { t as productApi } from "./productApi-WAOosDww.js";
import { C as getTodayIstIsoDate, f as formatMobileDisplay, g as formatQuantityWithUnit, p as formatPaiseToInr, r as buildTelHref, u as formatIstDate } from "./formatters-CO7nw2SC.js";
// src/services/pickupApi.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function basePath(mode) {
	return mode === "shop" ? "/api/shop/pickups" : "/api/employee/pickups";
}
var pickupApi = {
	async generate(mode, payload) {
		const endpoint = mode === "shop" ? `${basePath(mode)}/generate` : `${basePath(mode)}/prepare-today`;
		return (await apiRequest(endpoint, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async list(mode, params) {
		const qs = new URLSearchParams();
		if (params.date) qs.set("date", params.date);
		if (params.shift && params.shift !== "ALL") qs.set("shift", params.shift);
		if (params.status && params.status !== "ALL") qs.set("status", params.status);
		if (params.search?.trim()) qs.set("search", params.search.trim());
		if (params.page) qs.set("page", String(params.page));
		if (params.limit) qs.set("limit", String(params.limit));
		const query = qs.toString() ? `?${qs.toString()}` : "";
		return (await apiRequest(`${basePath(mode)}${query}`)).data;
	},
	async getItemHistory(mode, itemId) {
		return (await apiRequest(`${basePath(mode)}/items/${itemId}/history`)).data;
	},
	async confirmItem(mode, itemId, payload) {
		return (await apiRequest(`${basePath(mode)}/items/${itemId}/confirm`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async markNotCollected(mode, itemId, payload) {
		return (await apiRequest(`${basePath(mode)}/items/${itemId}/not-collected`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async cancelItem(itemId, payload) {
		return (await apiRequest(`/api/shop/pickups/items/${itemId}/cancel`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async undoItem(mode, itemId, payload) {
		return (await apiRequest(`${basePath(mode)}/items/${itemId}/undo`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async addExtraItem(mode, stopId, payload) {
		return (await apiRequest(`${basePath(mode)}/stops/${stopId}/extra`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	},
	async switchItemFulfilment(itemId, payload) {
		return (await apiRequest(`/api/shop/delivery-items/${itemId}/switch-fulfilment`, {
			method: "POST",
			body: JSON.stringify(payload)
		})).data;
	}
};
// src/features/pickups/DailyPickupQueueView.tsx
var import_jsx_runtime = require_jsx_runtime();
var SHIFT_OPTIONS = [
	"ALL",
	"MORNING",
	"EVENING"
];
var DETAILED_STATUS_OPTIONS = [
	"COLLECTED",
	"PARTIALLY_COLLECTED",
	"NOT_COLLECTED",
	"CANCELLED"
];
var NOT_COLLECTED_REASONS = [
	"CUSTOMER_UNAVAILABLE",
	"CUSTOMER_REQUESTED_SKIP",
	"CUSTOMER_ON_VACATION",
	"PRODUCT_UNAVAILABLE",
	"SHOP_CLOSED",
	"OTHER"
];
function createOperationId(prefix) {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return `${prefix}-${crypto.randomUUID()}`;
	return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
function getUnitChoices(baseUnit) {
	if (baseUnit === "ML") return [{
		label: "L",
		factor: 1e3,
		step: "0.25"
	}, {
		label: "ml",
		factor: 1,
		step: "50"
	}];
	if (baseUnit === "GRAM") return [{
		label: "kg",
		factor: 1e3,
		step: "0.25"
	}, {
		label: "g",
		factor: 1,
		step: "50"
	}];
	if (baseUnit === "PACKET") return [{
		label: "pkt",
		factor: 1,
		step: "1"
	}];
	return [{
		label: "pc",
		factor: 1,
		step: "1"
	}];
}
function statusTextClass(status) {
	switch (status) {
		case "COLLECTED": return "text-teal-700";
		case "PARTIALLY_COLLECTED": return "text-amber-700";
		case "NOT_COLLECTED": return "text-rose-700";
		case "CANCELLED": return "text-slate-500";
		default: return "text-slate-700";
	}
}
function DailyPickupQueueView({ mode, permissions }) {
	const { t } = useTranslation(["employee", "common"]);
	const queryClient = useQueryClient();
	const [date, setDate] = (0, import_react.useState)(() => getTodayIstIsoDate());
	const [shift, setShift] = (0, import_react.useState)("ALL");
	const [status, setStatus] = (0, import_react.useState)("PENDING");
	const [showDetailedStatuses, setShowDetailedStatuses] = (0, import_react.useState)(false);
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [page, setPage] = (0, import_react.useState)(1);
	const [isOnline, setIsOnline] = (0, import_react.useState)(() => typeof navigator !== "undefined" ? navigator.onLine : true);
	const [banner, setBanner] = (0, import_react.useState)(null);
	const [adjustItem, setAdjustItem] = (0, import_react.useState)(null);
	const [adjustUnitFactor, setAdjustUnitFactor] = (0, import_react.useState)(1);
	const [adjustActualInput, setAdjustActualInput] = (0, import_react.useState)("");
	const [adjustExtraInput, setAdjustExtraInput] = (0, import_react.useState)("0");
	const [adjustReason, setAdjustReason] = (0, import_react.useState)("");
	const [notCollectedItem, setNotCollectedItem] = (0, import_react.useState)(null);
	const [notCollectedCode, setNotCollectedCode] = (0, import_react.useState)("CUSTOMER_UNAVAILABLE");
	const [notCollectedReason, setNotCollectedReason] = (0, import_react.useState)("");
	const [cancelItem, setCancelItem] = (0, import_react.useState)(null);
	const [cancelReason, setCancelReason] = (0, import_react.useState)("");
	const [switchToDeliveryItem, setSwitchToDeliveryItem] = (0, import_react.useState)(null);
	const [switchReason, setSwitchReason] = (0, import_react.useState)("");
	const [undoItem, setUndoItem] = (0, import_react.useState)(null);
	const [undoReason, setUndoReason] = (0, import_react.useState)("");
	const [extraStop, setExtraStop] = (0, import_react.useState)(null);
	const [extraProductId, setExtraProductId] = (0, import_react.useState)("");
	const [extraQtyInput, setExtraQtyInput] = (0, import_react.useState)("1");
	const [extraUnitFactor, setExtraUnitFactor] = (0, import_react.useState)(1);
	const [extraMarkCollected, setExtraMarkCollected] = (0, import_react.useState)(true);
	const [extraNotes, setExtraNotes] = (0, import_react.useState)("");
	const [historyItemId, setHistoryItemId] = (0, import_react.useState)(null);
	const [busyItemId, setBusyItemId] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const handle = window.setTimeout(() => {
			setDebouncedSearch(searchInput.trim());
			setPage(1);
		}, 220);
		return () => window.clearTimeout(handle);
	}, [searchInput]);
	(0, import_react.useEffect)(() => {
		const onOnline = () => setIsOnline(true);
		const onOffline = () => setIsOnline(false);
		window.addEventListener("online", onOnline);
		window.addEventListener("offline", onOffline);
		return () => {
			window.removeEventListener("online", onOnline);
			window.removeEventListener("offline", onOffline);
		};
	}, []);
	const queryKey = (0, import_react.useMemo)(() => [
		mode,
		"pickups",
		{
			date,
			shift,
			status,
			search: debouncedSearch,
			page
		}
	], [
		mode,
		date,
		shift,
		status,
		debouncedSearch,
		page
	]);
	const pickupsQuery = useQuery({
		queryKey,
		queryFn: () => pickupApi.list(mode, {
			date,
			shift,
			status,
			search: debouncedSearch || void 0,
			page,
			limit: 30
		}),
		retry: 1
	});
	const productsQuery = useQuery({
		queryKey: [mode, "pickup-product-options"],
		queryFn: async () => {
			if (mode === "employee") return (await employeeApi.getProductOptions()).map((p) => ({
				_id: p._id,
				name: p.name,
				baseUnit: p.baseUnit,
				displayUnit: p.displayUnit
			}));
			return (await productApi.list({
				status: "ACTIVE",
				limit: 100
			})).items.map((p) => ({
				_id: p._id,
				name: p.name,
				baseUnit: p.baseUnit,
				displayUnit: p.displayUnit
			}));
		},
		enabled: Boolean(extraStop),
		staleTime: 6e4
	});
	const historyQuery = useQuery({
		queryKey: [
			mode,
			"pickup-history",
			historyItemId
		],
		queryFn: () => pickupApi.getItemHistory(mode, historyItemId),
		enabled: Boolean(historyItemId)
	});
	const canMutate = isOnline && permissions.operationsAvailable;
	const invalidatePickups = async () => {
		await queryClient.invalidateQueries({ queryKey: [mode, "pickups"] });
	};
	const formatErrorMessage = (err) => {
		if (err instanceof ApiClientError) return err.message;
		if (err instanceof Error && err.message) return err.message;
		return t("employee:pickups.actionError");
	};
	const generateMutation = useMutation({
		mutationFn: () => pickupApi.generate(mode, {
			date,
			shift,
			operationId: createOperationId("pickup-gen")
		}),
		onSuccess: async (res) => {
			setBanner({
				tone: "success",
				message: res.createdItems > 0 ? t("employee:pickups.generatedSuccess", { count: res.createdItems }) : t("employee:pickups.generatedUpToDate")
			});
			await invalidatePickups();
		},
		onError: (err) => {
			setBanner({
				tone: "error",
				message: formatErrorMessage(err)
			});
		}
	});
	const confirmMutation = useMutation({
		mutationFn: (vars) => {
			setBusyItemId(vars.item._id);
			return pickupApi.confirmItem(mode, vars.item._id, {
				actualQuantityBase: vars.actualQuantityBase,
				extraQuantityBase: vars.extraQuantityBase,
				reason: vars.reason?.trim() || void 0,
				expectedVersion: vars.item.version,
				operationId: createOperationId("pickup-ok")
			});
		},
		onSuccess: async () => {
			setAdjustItem(null);
			setBanner({
				tone: "success",
				message: t("employee:pickups.confirmedSuccess")
			});
			await invalidatePickups();
		},
		onError: (err) => {
			setBanner({
				tone: "error",
				message: formatErrorMessage(err)
			});
		},
		onSettled: () => setBusyItemId(null)
	});
	const notCollectedMutation = useMutation({
		mutationFn: (vars) => {
			setBusyItemId(vars.item._id);
			return pickupApi.markNotCollected(mode, vars.item._id, {
				exceptionCode: vars.exceptionCode,
				reason: vars.reason.trim() || void 0,
				expectedVersion: vars.item.version,
				operationId: createOperationId("pickup-nc")
			});
		},
		onSuccess: async () => {
			setNotCollectedItem(null);
			setBanner({
				tone: "success",
				message: t("employee:pickups.notCollectedSuccess")
			});
			await invalidatePickups();
		},
		onError: (err) => {
			setBanner({
				tone: "error",
				message: formatErrorMessage(err)
			});
		},
		onSettled: () => setBusyItemId(null)
	});
	const cancelMutation = useMutation({
		mutationFn: (vars) => {
			setBusyItemId(vars.item._id);
			return pickupApi.cancelItem(vars.item._id, {
				reason: vars.reason.trim() || void 0,
				expectedVersion: vars.item.version,
				operationId: createOperationId("pickup-cancel")
			});
		},
		onSuccess: async () => {
			setCancelItem(null);
			setBanner({
				tone: "success",
				message: t("employee:pickups.cancelledSuccess")
			});
			await invalidatePickups();
		},
		onError: (err) => {
			setBanner({
				tone: "error",
				message: formatErrorMessage(err)
			});
		},
		onSettled: () => setBusyItemId(null)
	});
	const switchToDeliveryMutation = useMutation({
		mutationFn: (vars) => {
			setBusyItemId(vars.item._id);
			return pickupApi.switchItemFulfilment(vars.item._id, {
				targetFulfilmentMode: "HOME_DELIVERY",
				reason: vars.reason.trim() || void 0,
				expectedVersion: vars.item.version,
				operationId: createOperationId("pickup-to-delivery")
			});
		},
		onSuccess: async () => {
			setSwitchToDeliveryItem(null);
			setBanner({
				tone: "success",
				message: t("employee:pickups.movedToDeliverySuccess")
			});
			await invalidatePickups();
		},
		onError: (err) => {
			setBanner({
				tone: "error",
				message: formatErrorMessage(err)
			});
		},
		onSettled: () => setBusyItemId(null)
	});
	const undoMutation = useMutation({
		mutationFn: (vars) => {
			setBusyItemId(vars.item._id);
			return pickupApi.undoItem(mode, vars.item._id, {
				reason: vars.reason.trim() || void 0,
				expectedVersion: vars.item.version,
				operationId: createOperationId("pickup-undo")
			});
		},
		onSuccess: async () => {
			setUndoItem(null);
			setBanner({
				tone: "success",
				message: t("employee:pickups.undoneSuccess")
			});
			await invalidatePickups();
		},
		onError: (err) => {
			setBanner({
				tone: "error",
				message: formatErrorMessage(err)
			});
		},
		onSettled: () => setBusyItemId(null)
	});
	const addExtraMutation = useMutation({
		mutationFn: (vars) => pickupApi.addExtraItem(mode, vars.stopId, {
			productId: vars.productId,
			quantityBase: vars.quantityBase,
			markCollectedNow: vars.markCollectedNow,
			notes: vars.notes.trim() || void 0,
			operationId: createOperationId("pickup-extra")
		}),
		onSuccess: async () => {
			setExtraStop(null);
			setBanner({
				tone: "success",
				message: t("employee:pickups.extraAddedSuccess")
			});
			await invalidatePickups();
		},
		onError: (err) => {
			setBanner({
				tone: "error",
				message: formatErrorMessage(err)
			});
		}
	});
	const openAdjustModal = (item) => {
		const choices = getUnitChoices(item.baseUnitSnapshot);
		const defaultChoice = choices.find((c) => item.displayUnitSnapshot === "LITRE" && c.label === "L" || item.displayUnitSnapshot === "KG" && c.label === "kg") ?? choices[0];
		setAdjustUnitFactor(defaultChoice.factor);
		setAdjustActualInput(String(item.scheduledQuantityBase / defaultChoice.factor));
		setAdjustExtraInput("0");
		setAdjustReason("");
		setAdjustItem(item);
	};
	const openExtraModal = (stop) => {
		setExtraProductId("");
		setExtraQtyInput("1");
		setExtraUnitFactor(1);
		setExtraMarkCollected(permissions.canConfirm);
		setExtraNotes("");
		setExtraStop(stop);
	};
	const handleSelectExtraProduct = (productId) => {
		setExtraProductId(productId);
		const prod = productsQuery.data?.find((p) => p._id === productId);
		if (!prod) return;
		const choices = getUnitChoices(prod.baseUnit);
		const defaultChoice = choices.find((c) => prod.displayUnit === "LITRE" && c.label === "L" || prod.displayUnit === "KG" && c.label === "kg") ?? choices[0];
		setExtraUnitFactor(defaultChoice.factor);
		setExtraQtyInput(defaultChoice.factor === 1e3 ? "0.5" : "1");
	};
	const submitAdjust = (e) => {
		e.preventDefault();
		if (!adjustItem) return;
		const parsedActual = permissions.canAdjustQuantity ? Math.round(Number(adjustActualInput) * adjustUnitFactor) : adjustItem.scheduledQuantityBase;
		const parsedExtra = permissions.canAddExtra ? Math.round(Number(adjustExtraInput || "0") * adjustUnitFactor) : 0;
		if (!Number.isInteger(parsedActual) || parsedActual < 1) {
			setBanner({
				tone: "error",
				message: t("employee:pickups.invalidActualQty")
			});
			return;
		}
		if (!Number.isInteger(parsedExtra) || parsedExtra < 0) {
			setBanner({
				tone: "error",
				message: t("employee:pickups.invalidExtraQty")
			});
			return;
		}
		confirmMutation.mutate({
			item: adjustItem,
			actualQuantityBase: parsedActual,
			extraQuantityBase: parsedExtra,
			reason: adjustReason
		});
	};
	const submitExtra = (e) => {
		e.preventDefault();
		if (!extraStop || !extraProductId) return;
		const quantityBase = Math.round(Number(extraQtyInput) * extraUnitFactor);
		if (!Number.isInteger(quantityBase) || quantityBase < 1) {
			setBanner({
				tone: "error",
				message: t("employee:pickups.invalidExtraQty")
			});
			return;
		}
		addExtraMutation.mutate({
			stopId: extraStop._id,
			productId: extraProductId,
			quantityBase,
			markCollectedNow: permissions.canConfirm ? extraMarkCollected : false,
			notes: extraNotes
		});
	};
	const summary = pickupsQuery.data?.summary ?? {
		scheduledStopsCount: 0,
		scheduledCount: 0,
		collectedCount: 0,
		partiallyCollectedCount: 0,
		pendingCount: 0,
		notCollectedCount: 0,
		cancelledCount: 0
	};
	const stops = pickupsQuery.data?.stops ?? [];
	const pagination = pickupsQuery.data?.pagination;
	const selectedExtraProduct = productsQuery.data?.find((p) => p._id === extraProductId);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "max-w-5xl space-y-5",
		children: [
			!isOnline && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				className: "flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, {
					className: "h-4 w-4 shrink-0",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:pickups.offlineNotice") })]
			}),
			!permissions.operationsAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				className: "flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
					className: "h-4 w-4 shrink-0",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:pickupsPlaceholder.readOnlySubscription") })]
			}),
			banner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				className: `flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${banner.tone === "success" ? "border-teal-200 bg-teal-50 text-teal-900" : "border-rose-200 bg-rose-50 text-rose-900"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: banner.message }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setBanner(null),
					"aria-label": t("common:actions.close", { defaultValue: "Close" }),
					className: "p-1 rounded-lg hover:bg-black/5 cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
						className: "h-4 w-4",
						"aria-hidden": "true"
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-lg font-semibold text-slate-900",
					children: mode === "shop" ? t("employee:pickups.shopHeading") : t("employee:pickups.employeeHeading")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-600",
					children: t("employee:pickups.subtitle")
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							value: date,
							onChange: (e) => {
								if (e.target.value) {
									setDate(e.target.value);
									setPage(1);
								}
							},
							"aria-label": t("employee:pickups.dateLabel"),
							className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus:border-teal-600 focus:outline-none"
						}),
						permissions.canGenerate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: !canMutate || generateMutation.isPending,
							onClick: () => generateMutation.mutate(),
							className: "min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: generateMutation.isPending ? t("employee:pickups.generating") : mode === "shop" ? t("employee:pickups.generateQueue") : t("employee:pickups.prepareQueue") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => pickupsQuery.refetch(),
							disabled: pickupsQuery.isFetching,
							"aria-label": t("employee:pickups.refresh"),
							className: "min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
								className: `h-4 w-4 ${pickupsQuery.isFetching ? "animate-spin" : ""}`,
								"aria-hidden": "true"
							})
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
				className: "grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 rounded-2xl border border-slate-200 bg-white",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs font-medium text-slate-500",
							children: t("employee:pickups.stats.scheduled")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "mt-1 text-2xl font-semibold tabular-nums text-slate-900",
							children: summary.scheduledCount
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs font-medium text-slate-500",
							children: t("employee:pickups.stats.collected")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
							className: "mt-1 text-2xl font-semibold tabular-nums text-teal-700",
							children: [summary.collectedCount + summary.partiallyCollectedCount, summary.partiallyCollectedCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "ml-1.5 text-xs font-medium text-amber-700",
								children: [
									"(",
									summary.partiallyCollectedCount,
									" ",
									t("employee:pickups.stats.partialShort"),
									")"
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs font-medium text-slate-500",
							children: t("employee:pickups.stats.pending")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "mt-1 text-2xl font-semibold tabular-nums text-slate-900",
							children: summary.pendingCount
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs font-medium text-slate-500",
							children: t("employee:pickups.stats.notCollected")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "mt-1 text-2xl font-semibold tabular-nums text-rose-700",
							children: summary.notCollectedCount
						})]
					})
				]
			}),
			(() => {
				const handledCount = summary.collectedCount + summary.partiallyCollectedCount + summary.notCollectedCount + summary.cancelledCount;
				const totalItems = handledCount + summary.pendingCount;
				const pct = totalItems > 0 ? Math.min(100, Math.round(handledCount / totalItems * 100)) : 0;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-slate-200 bg-white px-4 py-3 space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-slate-800",
							children: t("employee:pickups.progressTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono font-semibold text-teal-800 tabular-nums",
							children: t("employee:pickups.progressSummary", {
								handled: handledCount,
								total: totalItems,
								pct
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-2.5 w-full overflow-hidden rounded-full bg-slate-200",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-full rounded-full bg-teal-700 transition-[width] duration-300",
							style: { width: `${pct}%` }
						})
					})]
				});
			})(),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-3 sm:flex-row sm:items-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative flex-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
								className: "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400",
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "search",
								enterKeyHint: "search",
								value: searchInput,
								onChange: (e) => setSearchInput(e.target.value),
								placeholder: t("employee:pickups.searchPlaceholder"),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
							}),
							searchInput && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSearchInput(""),
								"aria-label": t("common:actions.clearSearch", { defaultValue: "Clear search" }),
								className: "absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								})
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						role: "group",
						"aria-label": t("employee:pickups.shiftFilterLabel"),
						className: "inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 self-start sm:self-auto",
						children: SHIFT_OPTIONS.map((opt) => {
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setShift(opt);
									setPage(1);
								},
								className: `min-h-[38px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${shift === opt ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
								children: t(`employee:pickups.shifts.${opt}`)
							}, opt);
						})
					})]
				}), (() => {
					const completedCount = summary.collectedCount + summary.partiallyCollectedCount + summary.notCollectedCount + summary.cancelledCount;
					const totalCount = completedCount + summary.pendingCount;
					const isQuick = status === "PENDING" || status === "COMPLETED" || status === "ALL";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-2 sm:flex-row sm:items-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid flex-1 grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1",
								children: [
									{
										value: "PENDING",
										label: t("employee:pickups.quickFilters.pendingCount", { count: summary.pendingCount })
									},
									{
										value: "COMPLETED",
										label: t("employee:pickups.quickFilters.completedCount", { count: completedCount })
									},
									{
										value: "ALL",
										label: t("employee:pickups.quickFilters.allCount", { count: totalCount })
									}
								].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setStatus(opt.value);
										setPage(1);
									},
									className: `min-h-[44px] rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${isQuick && status === opt.value || !isQuick && opt.value === "COMPLETED" ? "bg-white text-teal-800 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
									children: opt.label
								}, opt.value))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-expanded": showDetailedStatuses,
								onClick: () => setShowDetailedStatuses((prev) => !prev),
								className: "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: [showDetailedStatuses ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:pickups.quickFilters.specificStatuses") })]
							})]
						}), showDetailedStatuses && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5",
							children: DETAILED_STATUS_OPTIONS.map((opt) => {
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setStatus(opt);
										setPage(1);
									},
									className: `min-h-[38px] rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${status === opt ? "border-teal-700 bg-teal-50 text-teal-900" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"}`,
									children: t(`employee:pickups.statuses.${opt}`)
								}, opt);
							})
						})]
					});
				})()]
			}),
			pickupsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500",
				children: t("common:actions.loading")
			}),
			pickupsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-rose-200 bg-rose-50 p-6 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium text-rose-900",
					children: formatErrorMessage(pickupsQuery.error)
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => pickupsQuery.refetch(),
					className: "min-h-[40px] rounded-xl border border-rose-300 bg-white px-4 text-sm font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer",
					children: t("employee:pickups.retry")
				})]
			}),
			!pickupsQuery.isLoading && !pickupsQuery.isError && stops.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center space-y-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, {
							className: "h-5 w-5",
							"aria-hidden": "true"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-base font-semibold text-slate-900",
						children: t("employee:pickups.emptyTitle")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mx-auto max-w-md text-sm text-slate-600",
						children: t("employee:pickups.emptyDescription")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mx-auto max-w-md pt-1 text-xs text-slate-500",
						children: t("employee:pickups.billingGateNote")
					})
				]
			}),
			!pickupsQuery.isLoading && !pickupsQuery.isError && stops.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-3",
				children: stops.map((stop) => {
					const telHref = buildTelHref(stop.customerMobileSnapshot);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-base font-semibold text-slate-900 truncate",
									children: stop.customerNameSnapshot
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-0.5 text-xs text-slate-600 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums",
									children: [
										stop.customerCode && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stop.customerCode }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											children: "·"
										})] }),
										telHref ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: telHref,
											className: "inline-flex items-center gap-1 text-teal-700 hover:underline",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
												className: "h-3 w-3",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatMobileDisplay(stop.customerMobileSnapshot) })]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatMobileDisplay(stop.customerMobileSnapshot) }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											children: "·"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`employee:pickups.shifts.${stop.deliveryShift}`) })
									]
								})]
							}), permissions.canAddExtra && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: !canMutate,
								onClick: () => openExtraModal(stop),
								className: "min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:pickups.addExtraProduct") })]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "divide-y divide-slate-100",
							children: stop.items.map((item) => {
								const isLocked = item.billingLockStatus === "LOCKED";
								const isPending = item.pickupStatus === "PENDING";
								const isBusy = busyItemId === item._id;
								const actualBaseOnly = Math.max(0, item.deliveredQuantityBase - (item.extraQuantityBase || 0));
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "px-4 py-3.5 sm:px-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-baseline gap-x-2 gap-y-0.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-sm font-semibold text-slate-900",
														children: item.productNameSnapshot
													}),
													item.sourceType === "EXTRA_ORDER" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-xs font-medium text-slate-500",
														children: [
															"(",
															t("employee:pickups.extraLabel"),
															")"
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `text-xs font-semibold ${statusTextClass(item.pickupStatus)}`,
														children: t(`employee:pickups.statuses.${item.pickupStatus}`)
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-600 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														t("employee:pickups.scheduledQty"),
														":",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "font-semibold text-slate-800",
															children: formatQuantityWithUnit(item.scheduledQuantityBase, item.baseUnitSnapshot, item.displayUnitSnapshot)
														})
													] }),
													(item.pickupStatus === "COLLECTED" || item.pickupStatus === "PARTIALLY_COLLECTED") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															"aria-hidden": "true",
															children: "·"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															t("employee:pickups.collectedQty"),
															":",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "font-semibold text-teal-800",
																children: formatQuantityWithUnit(actualBaseOnly, item.baseUnitSnapshot, item.displayUnitSnapshot)
															})
														] }),
														item.extraQuantityBase > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															"aria-hidden": "true",
															children: "·"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															t("employee:pickups.extraQty"),
															":",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
																className: "font-semibold text-teal-800",
																children: ["+", formatQuantityWithUnit(item.extraQuantityBase, item.baseUnitSnapshot, item.displayUnitSnapshot)]
															})
														] })] })
													] }),
													permissions.showPricing && typeof (isPending ? item.estimatedAmountPaise : item.actualAmountPaise) === "number" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-800",
														children: formatPaiseToInr(isPending ? item.estimatedAmountPaise : item.actualAmountPaise)
													})] })
												]
											}),
											(item.collectedAt || item.completionReason || isLocked) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5",
												children: [
													item.collectedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														item.collectedByName ?? t("employee:pickups.staffFallback"),
														" ",
														"· ",
														formatIstDate(item.collectedAt, true)
													] }),
													item.completionReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [item.collectedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.completionReason })] }),
													isLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1 text-slate-600 font-medium",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
															className: "h-3 w-3",
															"aria-hidden": "true"
														}), t("employee:pickups.lockedForBilling")]
													})
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 shrink-0",
										children: [
											isPending && !isLocked && permissions.canConfirm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: !canMutate || isBusy,
												onClick: () => confirmMutation.mutate({ item }),
												className: "min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:pickups.markCollected") })]
											}),
											isPending && !isLocked && permissions.canConfirm && (permissions.canAdjustQuantity || permissions.canAddExtra) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: !canMutate || isBusy,
												onClick: () => openAdjustModal(item),
												className: "min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:pickups.adjustOrExtra") })]
											}),
											isPending && !isLocked && permissions.canMarkNotCollected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: !canMutate || isBusy,
												onClick: () => {
													setNotCollectedCode("CUSTOMER_UNAVAILABLE");
													setNotCollectedReason("");
													setNotCollectedItem(item);
												},
												className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer",
												children: t("employee:pickups.markNotCollected")
											}),
											mode === "shop" && isPending && !isLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: !canMutate || isBusy,
												onClick: () => {
													setSwitchReason("");
													setSwitchToDeliveryItem(item);
												},
												className: "min-h-[44px] rounded-xl border border-teal-300 bg-white px-3 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50 cursor-pointer",
												children: t("employee:pickups.moveToDelivery")
											}),
											isPending && !isLocked && permissions.canCancel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: !canMutate || isBusy,
												onClick: () => {
													setCancelReason("");
													setCancelItem(item);
												},
												className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
												children: t("employee:pickups.cancelPickup")
											}),
											!isPending && !isLocked && item.canUndo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: !canMutate || isBusy,
												onClick: () => {
													setUndoReason("");
													setUndoItem(item);
												},
												className: "min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:pickups.undo") })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setHistoryItemId(item._id),
												"aria-label": t("employee:pickups.viewHistory"),
												title: t("employee:pickups.viewHistory"),
												className: "min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												})
											})
										]
									})]
								}, item._id);
							})
						})]
					}, stop._id);
				})
			}),
			pagination && pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between pt-2 text-sm text-slate-600",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "tabular-nums",
					children: t("employee:pickups.pageOf", {
						page: pagination.page,
						totalPages: pagination.totalPages
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: pagination.page <= 1,
						onClick: () => setPage((p) => Math.max(1, p - 1)),
						className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer",
						children: t("common:actions.previous", { defaultValue: "Previous" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: pagination.page >= pagination.totalPages,
						onClick: () => setPage((p) => p + 1),
						className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer",
						children: t("common:actions.next", { defaultValue: "Next" })
					})]
				})]
			}),
			adjustItem && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: submitAdjust,
					className: "w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 space-y-4 border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: adjustItem.productNameSnapshot
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-600 mt-0.5",
								children: [
									t("employee:pickups.scheduledQty"),
									":",
									" ",
									formatQuantityWithUnit(adjustItem.scheduledQuantityBase, adjustItem.baseUnitSnapshot, adjustItem.displayUnitSnapshot)
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAdjustItem(null),
								className: "p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								})
							})]
						}),
						getUnitChoices(adjustItem.baseUnitSnapshot).length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center gap-2",
							children: getUnitChoices(adjustItem.baseUnitSnapshot).map((choice) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									const ratio = adjustUnitFactor / choice.factor;
									setAdjustActualInput(String(Number(adjustActualInput || "0") * ratio));
									setAdjustExtraInput(String(Number(adjustExtraInput || "0") * ratio));
									setAdjustUnitFactor(choice.factor);
								},
								className: `min-h-[36px] rounded-lg px-3 text-xs font-semibold border cursor-pointer ${adjustUnitFactor === choice.factor ? "border-teal-700 bg-teal-50 text-teal-800" : "border-slate-300 bg-white text-slate-600"}`,
								children: choice.label
							}, choice.label))
						}),
						permissions.canAdjustQuantity && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-700",
								children: t("employee:pickups.actualQtyLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: adjustUnitFactor === 1e3 ? "0.001" : "1",
								step: "any",
								required: true,
								value: adjustActualInput,
								onChange: (e) => setAdjustActualInput(e.target.value),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
							})]
						}),
						permissions.canAddExtra && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-700",
								children: t("employee:pickups.extraQtyLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: "0",
								step: "any",
								value: adjustExtraInput,
								onChange: (e) => setAdjustExtraInput(e.target.value),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-700",
								children: t("employee:pickups.reasonOptional")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 240,
								value: adjustReason,
								onChange: (e) => setAdjustReason(e.target.value),
								placeholder: t("employee:pickups.reasonPlaceholder"),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-600 focus:outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAdjustItem(null),
								className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.cancel", { defaultValue: "Cancel" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: confirmMutation.isPending,
								className: "min-h-[44px] rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: t("employee:pickups.saveCollection")
							})]
						})
					]
				})
			}),
			extraStop && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: submitExtra,
					className: "w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 space-y-4 border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("employee:pickups.addExtraTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600 mt-0.5",
								children: extraStop.customerNameSnapshot
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setExtraStop(null),
								className: "p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-700",
								children: t("employee:pickups.productLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								required: true,
								value: extraProductId,
								onChange: (e) => handleSelectExtraProduct(e.target.value),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-teal-600 focus:outline-none",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("employee:pickups.selectProductPlaceholder")
								}), (productsQuery.data ?? []).map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: p._id,
									children: p.name
								}, p._id))]
							})]
						}),
						selectedExtraProduct && getUnitChoices(selectedExtraProduct.baseUnit).length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center gap-2",
							children: getUnitChoices(selectedExtraProduct.baseUnit).map((choice) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setExtraUnitFactor(choice.factor),
								className: `min-h-[36px] rounded-lg px-3 text-xs font-semibold border cursor-pointer ${extraUnitFactor === choice.factor ? "border-teal-700 bg-teal-50 text-teal-800" : "border-slate-300 bg-white text-slate-600"}`,
								children: choice.label
							}, choice.label))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-700",
								children: t("employee:pickups.quantityLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: extraUnitFactor === 1e3 ? "0.001" : "1",
								step: "any",
								required: true,
								value: extraQtyInput,
								onChange: (e) => setExtraQtyInput(e.target.value),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
							})]
						}),
						permissions.canConfirm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: extraMarkCollected,
								onChange: (e) => setExtraMarkCollected(e.target.checked),
								className: "h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:pickups.markCollectedImmediately") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-700",
								children: t("employee:pickups.notesOptional")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 500,
								value: extraNotes,
								onChange: (e) => setExtraNotes(e.target.value),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-600 focus:outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setExtraStop(null),
								className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.cancel", { defaultValue: "Cancel" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: addExtraMutation.isPending || !extraProductId,
								className: "min-h-[44px] rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: t("employee:pickups.addExtraSubmit")
							})]
						})
					]
				})
			}),
			notCollectedItem && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						notCollectedMutation.mutate({
							item: notCollectedItem,
							exceptionCode: notCollectedCode,
							reason: notCollectedReason
						});
					},
					className: "w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 space-y-4 border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("employee:pickups.notCollectedTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setNotCollectedItem(null),
								className: "p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-700",
								children: t("employee:pickups.reasonLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: notCollectedCode,
								onChange: (e) => setNotCollectedCode(e.target.value),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-teal-600 focus:outline-none",
								children: NOT_COLLECTED_REASONS.map((code) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: code,
									children: t(`employee:pickups.reasons.${code}`)
								}, code))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-700",
								children: t("employee:pickups.notesOptional")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 240,
								value: notCollectedReason,
								onChange: (e) => setNotCollectedReason(e.target.value),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-600 focus:outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setNotCollectedItem(null),
								className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.cancel", { defaultValue: "Cancel" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: notCollectedMutation.isPending,
								className: "min-h-[44px] rounded-xl bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-50 cursor-pointer",
								children: t("employee:pickups.markNotCollected")
							})]
						})
					]
				})
			}),
			cancelItem && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						cancelMutation.mutate({
							item: cancelItem,
							reason: cancelReason
						});
					},
					className: "w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 space-y-4 border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("employee:pickups.cancelTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCancelItem(null),
								className: "p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-700",
								children: t("employee:pickups.reasonOptional")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 240,
								value: cancelReason,
								onChange: (e) => setCancelReason(e.target.value),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-600 focus:outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCancelItem(null),
								className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.close", { defaultValue: "Close" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: cancelMutation.isPending,
								className: "min-h-[44px] rounded-xl bg-slate-800 px-4 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-50 cursor-pointer",
								children: t("employee:pickups.cancelPickup")
							})]
						})
					]
				})
			}),
			switchToDeliveryItem && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						switchToDeliveryMutation.mutate({
							item: switchToDeliveryItem,
							reason: switchReason
						});
					},
					className: "w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 space-y-4 border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-base font-semibold text-slate-900",
							children: t("employee:pickups.moveToDeliveryTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 text-xs text-slate-600",
							children: [
								switchToDeliveryItem.productNameSnapshot,
								" —",
								" ",
								t("employee:pickups.moveToDeliverySubtitle")
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "mb-1 block text-xs font-semibold text-slate-700",
							children: t("employee:pickups.moveToDeliveryReasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 240,
							value: switchReason,
							onChange: (e) => setSwitchReason(e.target.value),
							placeholder: t("employee:pickups.moveToDeliveryReasonPlaceholder"),
							className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSwitchToDeliveryItem(null),
								className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.close", { defaultValue: "Close" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: switchToDeliveryMutation.isPending,
								className: "min-h-[44px] rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: t("employee:pickups.moveToDeliveryConfirm")
							})]
						})
					]
				})
			}),
			undoItem && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						undoMutation.mutate({
							item: undoItem,
							reason: undoReason
						});
					},
					className: "w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 space-y-4 border border-slate-200",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("employee:pickups.undoTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600 mt-0.5",
								children: undoItem.productNameSnapshot
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setUndoItem(null),
								className: "p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-slate-700",
								children: t("employee:pickups.reasonOptional")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 240,
								value: undoReason,
								onChange: (e) => setUndoReason(e.target.value),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-600 focus:outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setUndoItem(null),
								className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.cancel", { defaultValue: "Cancel" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: undoMutation.isPending,
								className: "min-h-[44px] rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: t("employee:pickups.undoConfirm")
							})]
						})
					]
				})
			}),
			historyItemId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full sm:max-w-lg max-h-[80vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 overflow-hidden",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-base font-semibold text-slate-900",
							children: t("employee:pickups.historyTitle")
						}), historyQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600 mt-0.5",
							children: historyQuery.data.productNameSnapshot
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setHistoryItemId(null),
							className: "p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							})
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 overflow-y-auto px-5 py-4",
						children: [
							historyQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-slate-500",
								children: t("common:actions.loading")
							}),
							historyQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-rose-700",
								children: formatErrorMessage(historyQuery.error)
							}),
							historyQuery.data && historyQuery.data.events.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-slate-500",
								children: t("employee:pickups.historyEmpty")
							}),
							historyQuery.data && historyQuery.data.events.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
								className: "divide-y divide-slate-100",
								children: historyQuery.data.events.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "py-3 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-sm font-semibold text-slate-900",
												children: t(`employee:pickups.events.${ev.eventType}`, { defaultValue: ev.eventType.replace(/_/g, " ") })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs text-slate-500 tabular-nums shrink-0",
												children: formatIstDate(ev.createdAt, true)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-600",
											children: ev.actorName
										}),
										ev.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500",
											children: ev.reason
										})
									]
								}, ev._id))
							})
						]
					})]
				})
			})
		]
	});
}
export { DailyPickupQueueView as t };
