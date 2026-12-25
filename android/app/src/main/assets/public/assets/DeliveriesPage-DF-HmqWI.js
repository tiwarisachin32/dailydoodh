import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, Bt as ChevronUp, Gt as CheckCheck, H as PenLine, P as RefreshCw, Q as MapPin, Ut as ChevronDown, V as Phone, Wt as Check, c as UserCheck, cn as require_react, f as TriangleAlert, j as Search, pt as History, t as X, v as Sparkles } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as deliveryApi } from "./deliveryApi-DzFawalN.js";
import { t as productApi } from "./productApi-WAOosDww.js";
import { n as routeApi, t as shopEmployeeApi } from "./shopEmployeeApi-CTuiSdWQ.js";
import { C as getTodayIstIsoDate, T as parseDecimalQuantityToBase, g as formatQuantityWithUnit, o as formatCancellationSourceLabel, p as formatPaiseToInr, r as buildTelHref, u as formatIstDate } from "./formatters-CO7nw2SC.js";
// src/features/shop/DeliveriesPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var EXCEPTION_CODES = [
	"CUSTOMER_UNAVAILABLE",
	"CUSTOMER_REQUESTED_SKIP",
	"CUSTOMER_ON_VACATION",
	"SHOP_CLOSED",
	"ADDRESS_UNREACHABLE",
	"PRODUCT_UNAVAILABLE",
	"DELIVERY_FAILED",
	"OTHER"
];
function getInputUnitOptions(baseUnit, t) {
	if (baseUnit === "ML") return [{
		value: "LITRE",
		label: t("shop:operations.deliveries.units.litre")
	}, {
		value: "ML",
		label: t("shop:operations.deliveries.units.ml")
	}];
	if (baseUnit === "GRAM") return [{
		value: "KG",
		label: t("shop:operations.deliveries.units.kg")
	}, {
		value: "GRAM",
		label: t("shop:operations.deliveries.units.gram")
	}];
	if (baseUnit === "PIECE") return [{
		value: "PIECE",
		label: t("shop:operations.deliveries.units.piece")
	}];
	return [{
		value: "PACKET",
		label: t("shop:operations.deliveries.units.packet")
	}];
}
function formatBaseForUnitInput(quantityBase, unit) {
	if (unit === "LITRE" || unit === "KG") return String(quantityBase / 1e3);
	return String(quantityBase);
}
function DeliveriesPage() {
	const { t } = useTranslation(["shop", "common"]);
	const { subscriptionState } = useAuth();
	const isReadOnly = subscriptionState?.isReadOnly ?? false;
	const queryClient = useQueryClient();
	const todayIst = getTodayIstIsoDate();
	const [selectedDate, setSelectedDate] = (0, import_react.useState)(todayIst);
	const [shiftFilter, setShiftFilter] = (0, import_react.useState)("ALL");
	const [employeeFilter, setEmployeeFilter] = (0, import_react.useState)("ALL");
	const [routeFilter, setRouteFilter] = (0, import_react.useState)("ALL");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("PENDING");
	const [showAdvancedFilters, setShowAdvancedFilters] = (0, import_react.useState)(false);
	const [showProductTotals, setShowProductTotals] = (0, import_react.useState)(false);
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [page, setPage] = (0, import_react.useState)(1);
	const [selectedStopIds, setSelectedStopIds] = (0, import_react.useState)([]);
	const [banner, setBanner] = (0, import_react.useState)(null);
	const [historicalConfirmOpen, setHistoricalConfirmOpen] = (0, import_react.useState)(false);
	const [historicalReason, setHistoricalReason] = (0, import_react.useState)("");
	const [bulkCompleteConfirmOpen, setBulkCompleteConfirmOpen] = (0, import_react.useState)(false);
	const [bulkNotes, setBulkNotes] = (0, import_react.useState)("");
	const [reassignModal, setReassignModal] = (0, import_react.useState)(null);
	const [reassignEmpId, setReassignEmpId] = (0, import_react.useState)("");
	const [reassignReason, setReassignReason] = (0, import_react.useState)("");
	const [extraModalStop, setExtraModalStop] = (0, import_react.useState)(null);
	const [extraProductId, setExtraProductId] = (0, import_react.useState)("");
	const [extraUnit, setExtraUnit] = (0, import_react.useState)("LITRE");
	const [extraQtyInput, setExtraQtyInput] = (0, import_react.useState)("1");
	const [extraMarkDelivered, setExtraMarkDelivered] = (0, import_react.useState)(true);
	const [extraNotes, setExtraNotes] = (0, import_react.useState)("");
	const [adjustItem, setAdjustItem] = (0, import_react.useState)(null);
	const [adjustUnit, setAdjustUnit] = (0, import_react.useState)("LITRE");
	const [adjustQtyInput, setAdjustQtyInput] = (0, import_react.useState)("1");
	const [adjustReason, setAdjustReason] = (0, import_react.useState)("");
	const [exceptionModal, setExceptionModal] = (0, import_react.useState)(null);
	const [exceptionCode, setExceptionCode] = (0, import_react.useState)("CUSTOMER_UNAVAILABLE");
	const [exceptionReason, setExceptionReason] = (0, import_react.useState)("");
	const [correctItem, setCorrectItem] = (0, import_react.useState)(null);
	const [correctStatus, setCorrectStatus] = (0, import_react.useState)("DELIVERED");
	const [correctUnit, setCorrectUnit] = (0, import_react.useState)("LITRE");
	const [correctQtyInput, setCorrectQtyInput] = (0, import_react.useState)("1");
	const [correctExceptionCode, setCorrectExceptionCode] = (0, import_react.useState)("CUSTOMER_UNAVAILABLE");
	const [correctReason, setCorrectReason] = (0, import_react.useState)("");
	const [historyStopId, setHistoryStopId] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const t = window.setTimeout(() => {
			setDebouncedSearch(searchInput.trim());
			setPage(1);
		}, 250);
		return () => window.clearTimeout(t);
	}, [searchInput]);
	(0, import_react.useEffect)(() => {
		setSelectedStopIds([]);
	}, [
		selectedDate,
		shiftFilter,
		employeeFilter,
		routeFilter,
		statusFilter,
		page
	]);
	const deliveriesQuery = useQuery({
		queryKey: [
			"shop-deliveries",
			selectedDate,
			shiftFilter,
			employeeFilter,
			routeFilter,
			statusFilter,
			debouncedSearch,
			page
		],
		queryFn: () => deliveryApi.listShopDeliveries({
			date: selectedDate,
			shift: shiftFilter,
			employeeId: employeeFilter,
			routeId: routeFilter,
			status: statusFilter,
			search: debouncedSearch || void 0,
			page,
			limit: 40
		}),
		enabled: /^\d{4}-\d{2}-\d{2}$/.test(selectedDate)
	});
	const summaryQuery = useQuery({
		queryKey: [
			"shop-deliveries-summary",
			selectedDate,
			shiftFilter
		],
		queryFn: () => deliveryApi.getShopDeliverySummary({
			date: selectedDate,
			shift: shiftFilter
		}),
		enabled: /^\d{4}-\d{2}-\d{2}$/.test(selectedDate)
	});
	const employeesQuery = useQuery({
		queryKey: [
			"shop-employees",
			"ALL",
			"delivery-sheet"
		],
		queryFn: () => shopEmployeeApi.list({
			status: "ALL",
			limit: 100
		})
	});
	const routesQuery = useQuery({
		queryKey: ["shop-routes", "ALL"],
		queryFn: () => routeApi.list("ALL")
	});
	const productsQuery = useQuery({
		queryKey: ["shop-products", "ACTIVE"],
		queryFn: () => productApi.list({
			status: "ACTIVE",
			limit: 100
		})
	});
	const stopHistoryQuery = useQuery({
		queryKey: ["shop-delivery-stop-history", historyStopId],
		queryFn: () => deliveryApi.getShopStopHistory(historyStopId),
		enabled: Boolean(historyStopId)
	});
	const invalidateDeliveries = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: ["shop-deliveries"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-deliveries-summary"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
			queryClient.invalidateQueries({ queryKey: ["customer-delivery-history"] })
		]);
	};
	const handleMutationError = (err, fallback) => {
		setBanner({
			type: "error",
			text: err instanceof ApiClientError ? err.message : fallback
		});
	};
	const generateMutation = useMutation({
		mutationFn: (opts) => deliveryApi.generateShopDeliveries({
			date: selectedDate,
			shift: shiftFilter,
			allowHistoricalBackfill: opts?.allowHistoricalBackfill,
			reason: opts?.reason
		}),
		onSuccess: async (res) => {
			setHistoricalConfirmOpen(false);
			setHistoricalReason("");
			setBanner({
				type: "success",
				text: t("shop:operations.deliveries.banners.generated", {
					stops: res.createdStopsCount,
					items: res.createdItemsCount,
					unresolvedSuffix: res.unresolvedRateItemsCount > 0 ? t("shop:operations.deliveries.banners.generatedUnresolvedSuffix", { count: res.unresolvedRateItemsCount }) : ""
				})
			});
			await invalidateDeliveries();
		},
		onError: (err) => handleMutationError(err, t("shop:operations.deliveries.banners.generateError"))
	});
	const reconcileMutation = useMutation({
		mutationFn: () => deliveryApi.reconcileShopDeliveries({
			date: selectedDate,
			shift: shiftFilter,
			syncPendingAssignments: true,
			reason: selectedDate < todayIst ? t("shop:operations.deliveries.banners.historicalReconcileReason") : void 0
		}),
		onSuccess: async (res) => {
			setBanner({
				type: "success",
				text: t("shop:operations.deliveries.banners.reconciled", {
					added: res.addedItemsCount,
					updated: res.updatedPendingItemsCount,
					cancelled: res.cancelledPendingItemsCount,
					assignments: res.updatedStopAssignmentsCount,
					preserved: res.preservedCompletedItemsCount
				})
			});
			await invalidateDeliveries();
		},
		onError: (err) => handleMutationError(err, t("shop:operations.deliveries.banners.reconcileError"))
	});
	const completeStopMutation = useMutation({
		mutationFn: (stop) => deliveryApi.completeShopStop(stop._id, { expectedVersion: stop.version }),
		onSuccess: async () => {
			setBanner({
				type: "success",
				text: t("shop:operations.deliveries.banners.stopDelivered")
			});
			await invalidateDeliveries();
		},
		onError: (err) => handleMutationError(err, t("shop:operations.deliveries.banners.stopDeliverError"))
	});
	const completeItemMutation = useMutation({
		mutationFn: (payload) => deliveryApi.completeShopItem(payload.itemId, {
			deliveredQuantityBase: payload.deliveredQuantityBase,
			reason: payload.reason,
			expectedVersion: payload.expectedVersion
		}),
		onSuccess: async () => {
			setAdjustItem(null);
			setAdjustReason("");
			setBanner({
				type: "success",
				text: t("shop:operations.deliveries.banners.itemDelivered")
			});
			await invalidateDeliveries();
		},
		onError: (err) => handleMutationError(err, t("shop:operations.deliveries.banners.itemDeliverError"))
	});
	const exceptionMutation = useMutation({
		mutationFn: (payload) => payload.mode === "NOT_DELIVERED" ? deliveryApi.notDeliveredShopItem(payload.itemId, {
			exceptionCode: payload.exceptionCode,
			reason: payload.reason || void 0,
			expectedVersion: payload.expectedVersion
		}) : deliveryApi.cancelShopItem(payload.itemId, {
			exceptionCode: payload.exceptionCode,
			reason: payload.reason,
			expectedVersion: payload.expectedVersion
		}),
		onSuccess: async () => {
			setExceptionModal(null);
			setExceptionReason("");
			setBanner({
				type: "success",
				text: t("shop:operations.deliveries.banners.itemStatusUpdated")
			});
			await invalidateDeliveries();
		},
		onError: (err) => handleMutationError(err, t("shop:operations.deliveries.banners.itemStatusError"))
	});
	const addExtraMutation = useMutation({
		mutationFn: (payload) => deliveryApi.addShopExtraItem(payload.stopId, {
			productId: payload.productId,
			quantityBase: payload.quantityBase,
			markDelivered: payload.markDelivered,
			notes: payload.notes,
			expectedStopVersion: payload.expectedStopVersion
		}),
		onSuccess: async () => {
			setExtraModalStop(null);
			setExtraNotes("");
			setBanner({
				type: "success",
				text: t("shop:operations.deliveries.banners.extraAdded")
			});
			await invalidateDeliveries();
		},
		onError: (err) => handleMutationError(err, t("shop:operations.deliveries.banners.extraAddError"))
	});
	const correctItemMutation = useMutation({
		mutationFn: (payload) => deliveryApi.correctShopItem(payload.itemId, {
			status: payload.status,
			deliveredQuantityBase: payload.deliveredQuantityBase,
			exceptionCode: payload.exceptionCode,
			reason: payload.reason,
			expectedVersion: payload.expectedVersion
		}),
		onSuccess: async () => {
			setCorrectItem(null);
			setCorrectReason("");
			setBanner({
				type: "success",
				text: t("shop:operations.deliveries.banners.correctionSaved")
			});
			await invalidateDeliveries();
		},
		onError: (err) => handleMutationError(err, t("shop:operations.deliveries.banners.correctionError"))
	});
	const reassignMutation = useMutation({
		mutationFn: (payload) => deliveryApi.reassignShopStop(payload.stopIds[0], {
			stopIds: payload.stopIds,
			assignedEmployeeId: payload.assignedEmployeeId,
			reason: payload.reason
		}),
		onSuccess: async (res) => {
			setReassignModal(null);
			setReassignReason("");
			setSelectedStopIds([]);
			setBanner({
				type: "success",
				text: t("shop:operations.deliveries.banners.reassigned", { count: res.updatedCount })
			});
			await invalidateDeliveries();
		},
		onError: (err) => handleMutationError(err, t("shop:operations.deliveries.banners.reassignError"))
	});
	const bulkCompleteMutation = useMutation({
		mutationFn: () => deliveryApi.bulkCompleteShopDeliveries({
			stopIds: selectedStopIds,
			notes: bulkNotes.trim() || null
		}),
		onSuccess: async (res) => {
			setBulkCompleteConfirmOpen(false);
			setBulkNotes("");
			setSelectedStopIds([]);
			setBanner({
				type: "success",
				text: t("shop:operations.deliveries.banners.bulkCompleted", {
					stops: res.completedStopsCount,
					items: res.completedItemsCount
				})
			});
			await invalidateDeliveries();
		},
		onError: (err) => handleMutationError(err, t("shop:operations.deliveries.banners.bulkCompleteError"))
	});
	const stops = deliveriesQuery.data?.items ?? [];
	const pagination = deliveriesQuery.data?.pagination;
	const summary = summaryQuery.data;
	const activeEmployees = (employeesQuery.data?.items ?? []).filter((e) => e.status === "ACTIVE");
	const allEmployees = employeesQuery.data?.items ?? [];
	const routes = routesQuery.data ?? [];
	const activeProducts = productsQuery.data?.items ?? [];
	const isFutureDate = selectedDate > todayIst;
	const isHistoricalDate = selectedDate < todayIst;
	const isMutating = generateMutation.isPending || reconcileMutation.isPending || completeStopMutation.isPending || completeItemMutation.isPending || exceptionMutation.isPending || addExtraMutation.isPending || correctItemMutation.isPending || reassignMutation.isPending || bulkCompleteMutation.isPending;
	const toggleSelectStop = (stopId) => {
		setSelectedStopIds((prev) => prev.includes(stopId) ? prev.filter((id) => id !== stopId) : prev.length >= 50 ? prev : [...prev, stopId]);
	};
	const pendingStopsOnPage = stops.filter((s) => s.items.some((i) => i.status === "PENDING"));
	const openExtraModal = (stop) => {
		const firstProd = activeProducts[0];
		setExtraModalStop(stop);
		setExtraProductId(firstProd?._id ?? "");
		const defaultUnit = firstProd?.displayUnit ?? "LITRE";
		setExtraUnit(defaultUnit);
		setExtraQtyInput(firstProd ? formatBaseForUnitInput(firstProd.minimumQuantityBase, defaultUnit) : "1");
		setExtraMarkDelivered(true);
		setExtraNotes("");
	};
	const openAdjustModal = (item) => {
		setAdjustItem(item);
		setAdjustUnit(item.displayUnitSnapshot);
		setAdjustQtyInput(formatBaseForUnitInput(item.scheduledQuantityBase, item.displayUnitSnapshot));
		setAdjustReason("");
	};
	const openCorrectModal = (item) => {
		setCorrectItem(item);
		setCorrectStatus(item.status === "PENDING" ? "DELIVERED" : item.status);
		setCorrectUnit(item.displayUnitSnapshot);
		const baseVal = item.deliveredQuantityBase > 0 ? item.deliveredQuantityBase : item.scheduledQuantityBase;
		setCorrectQtyInput(formatBaseForUnitInput(baseVal, item.displayUnitSnapshot));
		setCorrectExceptionCode(item.exceptionCode ?? "CUSTOMER_UNAVAILABLE");
		setCorrectReason("");
	};
	const handleExtraSubmit = (e) => {
		e.preventDefault();
		if (!extraModalStop || !extraProductId) return;
		const parsed = parseDecimalQuantityToBase(extraQtyInput, extraUnit);
		if (!parsed.ok) {
			setBanner({
				type: "error",
				text: parsed.error
			});
			return;
		}
		addExtraMutation.mutate({
			stopId: extraModalStop._id,
			productId: extraProductId,
			quantityBase: parsed.quantityBase,
			markDelivered: extraMarkDelivered,
			notes: extraNotes.trim() || null,
			expectedStopVersion: extraModalStop.version
		});
	};
	const handleAdjustSubmit = (e) => {
		e.preventDefault();
		if (!adjustItem) return;
		const parsed = parseDecimalQuantityToBase(adjustQtyInput, adjustUnit);
		if (!parsed.ok) {
			setBanner({
				type: "error",
				text: parsed.error
			});
			return;
		}
		completeItemMutation.mutate({
			itemId: adjustItem._id,
			deliveredQuantityBase: parsed.quantityBase,
			reason: adjustReason.trim(),
			expectedVersion: adjustItem.version
		});
	};
	const handleCorrectSubmit = (e) => {
		e.preventDefault();
		if (!correctItem) return;
		let qtyBase = void 0;
		if (correctStatus === "DELIVERED") {
			const parsed = parseDecimalQuantityToBase(correctQtyInput, correctUnit);
			if (!parsed.ok) {
				setBanner({
					type: "error",
					text: parsed.error
				});
				return;
			}
			qtyBase = parsed.quantityBase;
		}
		correctItemMutation.mutate({
			itemId: correctItem._id,
			status: correctStatus,
			deliveredQuantityBase: qtyBase,
			exceptionCode: correctStatus === "NOT_DELIVERED" || correctStatus === "CANCELLED" ? correctExceptionCode : null,
			reason: correctReason.trim(),
			expectedVersion: correctItem.version
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("shop:operations.deliveries.pageTitle"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950",
						role: "alert",
						children: t("shop:operations.deliveries.readOnlyBanner")
					}),
					banner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-2xl border p-3.5 text-xs font-medium flex items-center justify-between gap-3 ${banner.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`,
						role: "status",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: banner.text }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setBanner(null),
							className: "cursor-pointer",
							"aria-label": t("shop:operations.deliveries.dismissAria"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											"aria-label": t("shop:operations.deliveries.dateAria"),
											value: selectedDate,
											onChange: (e) => {
												setSelectedDate(e.target.value);
												setPage(1);
											},
											className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-1.5 font-mono text-sm bg-white"
										}),
										selectedDate !== todayIst && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setSelectedDate(todayIst);
												setPage(1);
											},
											className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
											children: t("shop:operations.deliveries.jumpToToday", { date: todayIst })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1",
											children: [
												"ALL",
												"MORNING",
												"EVENING"
											].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													setShiftFilter(s);
													setPage(1);
												},
												className: `min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${shiftFilter === s ? "bg-teal-700 text-white" : "text-slate-700 hover:text-slate-900"}`,
												children: s === "ALL" ? t("shop:operations.deliveries.allShifts") : t(`shop:staff.shifts.${s}`)
											}, s))
										})
									]
								}), !isReadOnly && !isFutureDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: isMutating,
										onClick: () => {
											if (isHistoricalDate) setHistoricalConfirmOpen(true);
											else generateMutation.mutate({});
										},
										className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: generateMutation.isPending ? t("shop:operations.deliveries.generating") : t("shop:operations.deliveries.generateDeliveries") })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: isMutating,
										onClick: () => reconcileMutation.mutate(),
										className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-4 w-4 text-sky-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reconcileMutation.isPending ? t("shop:operations.deliveries.reconciling") : t("shop:operations.deliveries.reconcilePending") })]
									})]
								})]
							}),
							isFutureDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs text-sky-950 flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.deliveries.futureNotice") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/shop/requirements",
									className: "font-semibold text-teal-800 underline",
									children: t("shop:operations.deliveries.openForecastLink")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col gap-2.5 sm:flex-row sm:items-center",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative flex-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "search",
													enterKeyHint: "search",
													value: searchInput,
													onChange: (e) => setSearchInput(e.target.value),
													placeholder: t("shop:operations.deliveries.searchPlaceholder"),
													className: "w-full min-h-[44px] rounded-xl border border-slate-300 pl-9 pr-10 py-2 text-sm sm:text-xs focus:border-teal-700 focus:outline-none"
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
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											"aria-expanded": showAdvancedFilters,
											onClick: () => setShowAdvancedFilters((prev) => !prev),
											className: "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
											children: [showAdvancedFilters ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
												className: "h-4 w-4",
												"aria-hidden": "true"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
												className: "h-4 w-4",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAdvancedFilters ? t("shop:operations.deliveries.simplified.hideFilters") : t("shop:operations.deliveries.simplified.moreFilters") })]
										})]
									}),
									(() => {
										const pendingCount = summary ? summary.stops.pending + summary.stops.partiallyCompleted : 0;
										const completedCount = summary ? summary.stops.delivered + summary.stops.notDelivered + summary.stops.cancelled + summary.stops.completedWithExceptions : 0;
										const totalCount = summary?.stops.total ?? 0;
										const isQuickTab = statusFilter === "PENDING" || statusFilter === "COMPLETED" || statusFilter === "ALL";
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1",
											children: [
												{
													value: "PENDING",
													label: summary ? t("shop:operations.deliveries.simplified.tabPendingCount", { count: pendingCount }) : t("shop:operations.deliveries.simplified.tabPending")
												},
												{
													value: "COMPLETED",
													label: summary ? t("shop:operations.deliveries.simplified.tabCompletedCount", { count: completedCount }) : t("shop:operations.deliveries.simplified.tabCompleted")
												},
												{
													value: "ALL",
													label: summary ? t("shop:operations.deliveries.simplified.tabAllCount", { count: totalCount }) : t("shop:operations.deliveries.simplified.tabAll")
												}
											].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													setStatusFilter(opt.value);
													setPage(1);
												},
												className: `min-h-[44px] rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${isQuickTab && statusFilter === opt.value || !isQuickTab && opt.value === "ALL" ? "bg-white text-teal-800 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
												children: opt.label
											}, opt.value))
										});
									})(),
									showAdvancedFilters && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												"aria-label": t("shop:operations.deliveries.filterEmployeeAria"),
												value: employeeFilter,
												onChange: (e) => {
													setEmployeeFilter(e.target.value);
													setPage(1);
												},
												className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "ALL",
														children: t("shop:operations.deliveries.allEmployees")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "UNASSIGNED",
														children: t("shop:operations.deliveries.unassignedStopsOnly")
													}),
													allEmployees.map((emp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
														value: emp._id,
														children: [
															emp.employeeCode,
															" · ",
															emp.fullName
														]
													}, emp._id))
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												"aria-label": t("shop:operations.deliveries.filterRouteAria"),
												value: routeFilter,
												onChange: (e) => {
													setRouteFilter(e.target.value);
													setPage(1);
												},
												className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "ALL",
														children: t("shop:operations.deliveries.allRoutes")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "UNASSIGNED",
														children: t("shop:operations.deliveries.noRoute")
													}),
													routes.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
														value: r._id,
														children: [
															r.routeCode,
															" · ",
															r.routeName
														]
													}, r._id))
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												"aria-label": t("shop:operations.deliveries.filterStatusAria"),
												value: statusFilter,
												onChange: (e) => {
													setStatusFilter(e.target.value);
													setPage(1);
												},
												className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "ALL",
														children: t("shop:operations.deliveries.allStopStatuses")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "PENDING",
														children: t("common:status.PENDING")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "COMPLETED",
														children: t("shop:operations.deliveries.simplified.tabCompleted")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "PARTIALLY_COMPLETED",
														children: t("common:status.PARTIALLY_COMPLETED")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "DELIVERED",
														children: t("common:status.DELIVERED")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "NOT_DELIVERED",
														children: t("common:status.NOT_DELIVERED")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "CANCELLED",
														children: t("common:status.CANCELLED")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "COMPLETED_WITH_EXCEPTIONS",
														children: t("common:status.COMPLETED_WITH_EXCEPTIONS")
													})
												]
											})
										]
									})
								]
							})
						]
					}),
					summary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [
							(() => {
								const handled = summary.stops.delivered + summary.stops.notDelivered + summary.stops.cancelled + summary.stops.completedWithExceptions;
								const total = summary.stops.total;
								const pct = total > 0 ? Math.min(100, Math.round(handled / total * 100)) : 0;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-900",
											children: t("shop:operations.deliveries.simplified.progressTitle")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-semibold text-teal-800 tabular-nums",
											children: t("shop:operations.deliveries.simplified.progressSummary", {
												handled,
												total,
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
								className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-2xl border border-slate-200 bg-white p-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-500",
												children: t("shop:operations.deliveries.kpi.totalStops")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums",
												children: summary.stops.total
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-600 tabular-nums",
												children: t("shop:operations.deliveries.kpi.stopsSummary", {
													pending: summary.stops.pending + summary.stops.partiallyCompleted,
													delivered: summary.stops.delivered
												})
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-2xl border border-slate-200 bg-white p-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-500",
												children: t("shop:operations.deliveries.kpi.deliveryItems")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "mt-1 font-mono text-2xl font-bold text-teal-700 tabular-nums",
												children: [summary.items.delivered, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-sm font-normal text-slate-500",
													children: [
														" ",
														"/ ",
														summary.items.total
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-600 tabular-nums",
												children: t("shop:operations.deliveries.kpi.itemsSummary", {
													missed: summary.items.notDelivered,
													cancelled: summary.items.cancelled,
													extra: summary.items.extraOrders
												})
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-2xl border border-slate-200 bg-white p-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-500",
												children: t("shop:operations.deliveries.kpi.actualDeliveredValue")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums",
												children: formatPaiseToInr(summary.actualDeliveredAmountPaiseTotal)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-600 tabular-nums",
												children: t("shop:operations.deliveries.kpi.expectedValuePrefix", { amount: formatPaiseToInr(summary.estimatedAmountPaiseTotal) })
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-2xl border border-slate-200 bg-white p-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-500",
												children: t("shop:operations.deliveries.kpi.attentionNeeded")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: `mt-1 font-mono text-2xl font-bold tabular-nums ${summary.stops.unassignedPending + summary.items.unresolvedRates > 0 ? "text-amber-700" : "text-slate-900"}`,
												children: summary.stops.unassignedPending + summary.items.unresolvedRates
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[11px] text-slate-600 tabular-nums",
												children: t("shop:operations.deliveries.kpi.attentionSummary", {
													unassigned: summary.stops.unassignedPending,
													missingRate: summary.items.unresolvedRates
												})
											})
										]
									})
								]
							}),
							summary.stops.unassignedPending > 0 && employeeFilter !== "UNASSIGNED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-amber-200 bg-amber-50 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 text-amber-700 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: summary.stops.unassignedPending }),
										" ",
										t("shop:operations.deliveries.unassignedBannerPrefix")
									] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setEmployeeFilter("UNASSIGNED");
										setPage(1);
									},
									className: "rounded-xl border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-950 hover:bg-amber-100/50 cursor-pointer",
									children: t("shop:operations.deliveries.filterUnassignedBtn")
								})]
							}),
							summary.productTotals.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 bg-white overflow-hidden",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-expanded": showProductTotals,
									onClick: () => setShowProductTotals((prev) => !prev),
									className: "flex w-full min-h-[44px] items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.deliveries.simplified.productTotalsToggle", { count: summary.productTotals.length }) }), showProductTotals ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
										className: "h-4 w-4 text-slate-500",
										"aria-hidden": "true"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
										className: "h-4 w-4 text-slate-500",
										"aria-hidden": "true"
									})]
								}), showProductTotals && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "border-t border-slate-100 p-4 overflow-x-auto",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
										className: "min-w-full divide-y divide-slate-200 text-left text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
											className: "text-slate-500",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 pr-4 font-semibold",
													children: t("shop:operations.deliveries.productTable.product")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 pr-4 font-semibold",
													children: t("shop:operations.deliveries.productTable.scheduled")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 pr-4 font-semibold",
													children: t("shop:operations.deliveries.productTable.delivered")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-1.5 text-right font-semibold",
													children: t("shop:operations.deliveries.productTable.actualValue")
												})
											] })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-slate-100",
											children: summary.productTotals.map((pt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-1.5 pr-4 font-medium text-slate-900",
													children: pt.productName
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-1.5 pr-4 font-mono text-slate-700 tabular-nums",
													children: formatQuantityWithUnit(pt.scheduledQuantityBase, pt.baseUnit, pt.displayUnit)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-1.5 pr-4 font-mono font-semibold text-emerald-700 tabular-nums",
													children: formatQuantityWithUnit(pt.deliveredQuantityBase, pt.baseUnit, pt.displayUnit)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-1.5 font-mono font-semibold text-right text-slate-900 tabular-nums",
													children: formatPaiseToInr(pt.actualAmountPaise)
												})
											] }, pt.productId))
										})]
									})
								})]
							})
						]
					}),
					!isReadOnly && stops.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-3 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									if (selectedStopIds.length > 0) setSelectedStopIds([]);
									else setSelectedStopIds(pendingStopsOnPage.slice(0, 50).map((s) => s._id));
								},
								className: "rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
								children: selectedStopIds.length > 0 ? t("shop:operations.deliveries.bulk.clearSelection", { count: selectedStopIds.length }) : t("shop:operations.deliveries.bulk.selectPendingStops", { count: Math.min(50, pendingStopsOnPage.length) })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-slate-600",
								children: t("shop:operations.deliveries.bulk.showingStops", {
									shown: stops.length,
									total: pagination?.total ?? stops.length
								})
							})]
						}), selectedStopIds.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: isMutating,
								onClick: () => setBulkCompleteConfirmOpen(true),
								className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckCheck, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.deliveries.bulk.bulkMarkDelivered", { count: selectedStopIds.length }) })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: isMutating,
								onClick: () => {
									setReassignEmpId("");
									setReassignModal({
										stopIds: selectedStopIds,
										title: t("shop:operations.deliveries.bulk.reassignTitle", { count: selectedStopIds.length }),
										currentEmployeeId: ""
									});
								},
								className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-4 w-4 text-sky-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.deliveries.bulk.bulkReassign") })]
							})]
						})]
					}),
					deliveriesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:operations.deliveries.loadingSheet") }),
					deliveriesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
						children: deliveriesQuery.error instanceof Error ? deliveriesQuery.error.message : t("shop:operations.deliveries.loadError")
					}),
					deliveriesQuery.data && stops.length === 0 && !isFutureDate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						title: t("shop:operations.deliveries.emptyTitle"),
						description: t("shop:operations.deliveries.emptyDescription")
					}),
					stops.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [stops.map((stop) => {
							const isSelected = selectedStopIds.includes(stop._id);
							const hasPending = stop.items.some((i) => i.status === "PENDING");
							const canReassign = stop.status === "PENDING" || stop.status === "PARTIALLY_COMPLETED";
							const telHref = buildTelHref(stop.customerMobileSnapshot);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: `rounded-2xl border bg-white p-4 sm:p-5 space-y-4 transition-colors ${isSelected ? "border-teal-700 ring-1 ring-teal-700/20" : "border-slate-200"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-3 min-w-0",
										children: [!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											"aria-label": t("shop:operations.deliveries.stopCard.selectStopAria", { name: stop.customerNameSnapshot }),
											checked: isSelected,
											onChange: () => toggleSelectStop(stop._id),
											className: "mt-1 h-4 w-4 rounded text-teal-700 cursor-pointer"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-2",
													children: [
														stop.deliverySequence && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "inline-flex h-6 min-w-[26px] items-center justify-center rounded-md bg-slate-100 px-1.5 font-mono text-xs font-bold text-slate-800",
															children: ["#", stop.deliverySequence]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: `/shop/customers/${stop.customerId}`,
															className: "text-base font-bold text-slate-900 hover:text-teal-700",
															children: stop.customerNameSnapshot
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-mono text-xs text-slate-500",
															children: [
																stop.customerCode ?? "",
																" ·",
																" ",
																t(`shop:staff.shifts.${stop.deliveryShift}`, { defaultValue: stop.deliveryShift })
															]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-1 text-xs text-slate-600 flex items-start gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3.5 w-3.5 shrink-0 text-slate-400 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stop.deliveryAddressSnapshot })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															t("shop:operations.deliveries.stopCard.staffLabel"),
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: stop.assignedEmployee ? "text-slate-900" : "text-amber-700",
																children: stop.assignedEmployee ? `${stop.assignedEmployee.employeeCode} · ${stop.assignedEmployee.fullName}` : t("shop:operations.deliveries.stopCard.unassigned")
															})
														] }),
														stop.isTemporaryCoverage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-semibold text-teal-700",
															children: t("shop:operations.deliveries.stopCard.tempCoverage")
														}),
														stop.route && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
															t("shop:operations.deliveries.stopCard.routeLabel"),
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																className: "text-slate-800",
																children: stop.route.routeName
															})
														] }),
														telHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
															href: telHref,
															className: "inline-flex items-center gap-1 font-mono text-teal-700 hover:underline",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3 w-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stop.customerMobileSnapshot })]
														})
													]
												}),
												stop.deliveryInstructionsSnapshot && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-2 rounded-xl bg-amber-50 border border-amber-200/80 px-3 py-1.5 text-xs text-amber-950",
													children: t("shop:operations.deliveries.stopCard.instructions", { text: stop.deliveryInstructionsSnapshot })
												})
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: stop.status }),
											!isReadOnly && hasPending && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: isMutating || stop.hasUnresolvedRate,
												onClick: () => completeStopMutation.mutate(stop),
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.deliveries.stopCard.markStopDelivered") })]
											}),
											!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: isMutating,
												onClick: () => openExtraModal(stop),
												className: "inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.deliveries.stopCard.extraItem") })]
											}),
											!isReadOnly && canReassign && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: isMutating,
												onClick: () => {
													setReassignEmpId(stop.assignedEmployeeId ?? "");
													setReassignModal({
														stopIds: [stop._id],
														title: t("shop:operations.deliveries.stopCard.reassignTitleSingle", { name: stop.customerNameSnapshot }),
														currentEmployeeId: stop.assignedEmployeeId ?? ""
													});
												},
												className: "inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.deliveries.stopCard.reassign") })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setHistoryStopId(stop._id),
												className: "inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.deliveries.stopCard.history") })]
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/40",
									children: stop.items.map((item) => {
										const isLocked = item.billingLockStatus === "LOCKED";
										const isPending = item.status === "PENDING";
										const rateMissing = item.rateStatus === "RATE_UNAVAILABLE";
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3.5 flex flex-wrap items-center justify-between gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-0.5 min-w-0",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-2",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-sm font-semibold text-slate-900",
																children: item.productNameSnapshot
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] font-medium text-slate-500",
																children: item.isPlannedExtra ? t("shop:operations.deliveries.itemRow.plannedExtra") : item.sourceType === "EXTRA_ORDER" ? t("shop:operations.deliveries.itemRow.extraOrder") : t("shop:operations.deliveries.itemRow.recurring")
															}),
															isLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[11px] font-semibold text-amber-800",
																children: t("shop:operations.deliveries.itemRow.billingLocked")
															})
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-700",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
																t("shop:operations.deliveries.itemRow.scheduledLabel"),
																" ",
																item.isQuantityOverride && item.regularScheduledQuantityBase !== null && item.regularScheduledQuantityBase !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "text-slate-400 mr-1",
																	children: [
																		t("shop:operations.deliveries.itemRow.regularPrefix"),
																		" ",
																		formatQuantityWithUnit(item.regularScheduledQuantityBase, item.baseUnitSnapshot, item.displayUnitSnapshot),
																		" ",
																		"→"
																	]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																	className: "font-mono tabular-nums text-sky-800",
																	children: formatQuantityWithUnit(item.scheduledQuantityBase, item.baseUnitSnapshot, item.displayUnitSnapshot)
																})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																	className: "font-mono tabular-nums",
																	children: formatQuantityWithUnit(item.scheduledQuantityBase, item.baseUnitSnapshot, item.displayUnitSnapshot)
																})
															] }),
															item.status === "DELIVERED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "text-emerald-800",
																children: [
																	t("shop:operations.deliveries.itemRow.deliveredLabel"),
																	" ",
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
																		className: "font-mono tabular-nums",
																		children: formatQuantityWithUnit(item.deliveredQuantityBase, item.baseUnitSnapshot, item.displayUnitSnapshot)
																	})
																]
															}),
															rateMissing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
																to: "/shop/products",
																className: "font-semibold text-red-700 underline",
																children: t("shop:operations.deliveries.itemRow.rateUnavailableLink")
															}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono text-slate-600 tabular-nums",
																children: item.status === "DELIVERED" ? t("shop:operations.deliveries.itemRow.actualPrefix", { amount: formatPaiseToInr(item.actualAmountPaise) }) : item.estimatedAmountPaise !== null ? t("shop:operations.deliveries.itemRow.estPrefix", { amount: formatPaiseToInr(item.estimatedAmountPaise) }) : ""
															})
														]
													}),
													item.status === "CANCELLED" && item.cancellationSource || item.completionReason || item.notes ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-500",
														children: [
															item.status === "CANCELLED" && item.cancellationSource ? t("shop:operations.deliveries.itemRow.cancelledPrefix", { source: formatCancellationSourceLabel(item.cancellationSource, item.cancelledByExceptionType) }) : null,
															item.completionReason,
															item.notes
														].filter(Boolean).join(" · ")
													}) : null
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: item.status }),
													!isReadOnly && !isLocked && isPending && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															disabled: isMutating || rateMissing,
															onClick: () => completeItemMutation.mutate({
																itemId: item._id,
																expectedVersion: item.version
															}),
															className: "inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.deliveries.itemRow.deliver") })]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															disabled: isMutating || rateMissing,
															onClick: () => openAdjustModal(item),
															className: "inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.deliveries.itemRow.adjustQty") })]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															disabled: isMutating,
															onClick: () => {
																setExceptionCode("CUSTOMER_UNAVAILABLE");
																setExceptionReason("");
																setExceptionModal({
																	mode: "NOT_DELIVERED",
																	item
																});
															},
															className: "min-h-[44px] rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-50 cursor-pointer",
															children: t("shop:operations.deliveries.itemRow.notDelivered")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															disabled: isMutating,
															onClick: () => {
																setExceptionCode("CUSTOMER_REQUESTED_SKIP");
																setExceptionReason("");
																setExceptionModal({
																	mode: "CANCEL",
																	item
																});
															},
															className: "min-h-[44px] rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
															children: t("shop:operations.deliveries.itemRow.cancel")
														})
													] }),
													!isReadOnly && !isLocked && !isPending && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: isMutating,
														onClick: () => openCorrectModal(item),
														className: "inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.deliveries.itemRow.correct") })]
													})
												]
											})]
										}, item._id);
									})
								})]
							}, stop._id);
						}), pagination && pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-slate-600",
								children: t("shop:operations.deliveries.pagination.summary", {
									page: pagination.page,
									totalPages: pagination.totalPages
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: page <= 1,
									onClick: () => setPage((p) => Math.max(1, p - 1)),
									className: "min-h-[36px] rounded-xl border border-slate-300 px-3 py-1 font-semibold disabled:opacity-50 cursor-pointer",
									children: t("shop:operations.deliveries.pagination.previous")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: page >= pagination.totalPages,
									onClick: () => setPage((p) => Math.min(pagination.totalPages, p + 1)),
									className: "min-h-[36px] rounded-xl border border-slate-300 px-3 py-1 font-semibold disabled:opacity-50 cursor-pointer",
									children: t("shop:operations.deliveries.pagination.next")
								})]
							})]
						})]
					})
				]
			}),
			historicalConfirmOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:operations.deliveries.modals.historical.title", { date: selectedDate })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("shop:operations.deliveries.modals.historical.description")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							value: historicalReason,
							onChange: (e) => setHistoricalReason(e.target.value),
							placeholder: t("shop:operations.deliveries.modals.historical.placeholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setHistoricalConfirmOpen(false),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: !historicalReason.trim() || generateMutation.isPending,
								onClick: () => generateMutation.mutate({
									allowHistoricalBackfill: true,
									reason: historicalReason.trim()
								}),
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer",
								children: t("shop:operations.deliveries.modals.historical.confirm")
							})]
						})
					]
				})
			}),
			bulkCompleteConfirmOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:operations.deliveries.modals.bulkComplete.title")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-600",
							children: [
								t("shop:operations.deliveries.modals.bulkComplete.descriptionPrefix"),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: selectedStopIds.length }),
								t("shop:operations.deliveries.modals.bulkComplete.descriptionSuffix")
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: bulkNotes,
							onChange: (e) => setBulkNotes(e.target.value),
							placeholder: t("shop:operations.deliveries.modals.bulkComplete.notesPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setBulkCompleteConfirmOpen(false),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: bulkCompleteMutation.isPending,
								onClick: () => bulkCompleteMutation.mutate(),
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: bulkCompleteMutation.isPending ? t("shop:operations.deliveries.modals.bulkComplete.completing") : t("shop:operations.deliveries.modals.bulkComplete.confirm")
							})]
						})
					]
				})
			}),
			reassignModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: reassignModal.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:operations.deliveries.modals.reassign.assignToLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: reassignEmpId,
								onChange: (e) => setReassignEmpId(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("shop:operations.deliveries.modals.reassign.unassignedOption")
								}), activeEmployees.map((emp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: emp._id,
									children: [
										emp.employeeCode,
										" · ",
										emp.fullName
									]
								}, emp._id))]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:operations.deliveries.modals.reassign.reasonLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: reassignReason,
								onChange: (e) => setReassignReason(e.target.value),
								placeholder: t("shop:operations.deliveries.modals.reassign.reasonPlaceholder"),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setReassignModal(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: reassignMutation.isPending,
								onClick: () => reassignMutation.mutate({
									stopIds: reassignModal.stopIds,
									assignedEmployeeId: reassignEmpId || null,
									reason: reassignReason.trim() || void 0
								}),
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: t("shop:operations.deliveries.modals.reassign.saveAssignment")
							})]
						})
					]
				})
			}),
			extraModalStop && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleExtraSubmit,
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: t("shop:operations.deliveries.modals.extra.title", { name: extraModalStop.customerNameSnapshot })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setExtraModalStop(null),
								"aria-label": t("common:actions.close"),
								className: "cursor-pointer text-slate-500",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:operations.deliveries.modals.extra.productLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									required: true,
									value: extraProductId,
									onChange: (e) => {
										const p = activeProducts.find((x) => x._id === e.target.value);
										setExtraProductId(e.target.value);
										if (p) {
											setExtraUnit(p.displayUnit);
											setExtraQtyInput(formatBaseForUnitInput(p.minimumQuantityBase, p.displayUnit));
										}
									},
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
									children: activeProducts.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: p._id,
										children: [
											p.name,
											" (",
											p.productCode,
											")"
										]
									}, p._id))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:operations.deliveries.modals.extra.quantityLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										required: true,
										value: extraQtyInput,
										onChange: (e) => setExtraQtyInput(e.target.value),
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:operations.deliveries.modals.extra.unitLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: extraUnit,
										onChange: (e) => setExtraUnit(e.target.value),
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
										children: getInputUnitOptions(activeProducts.find((p) => p._id === extraProductId)?.baseUnit ?? "ML", t).map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: opt.value,
											children: opt.label
										}, opt.value))
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: extraMarkDelivered,
										onChange: (e) => setExtraMarkDelivered(e.target.checked),
										className: "h-4 w-4 rounded text-teal-700"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.deliveries.modals.extra.markDeliveredLabel") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:operations.deliveries.modals.extra.noteLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: extraNotes,
									onChange: (e) => setExtraNotes(e.target.value),
									placeholder: t("shop:operations.deliveries.modals.extra.notePlaceholder"),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setExtraModalStop(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: addExtraMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: addExtraMutation.isPending ? t("shop:operations.deliveries.modals.extra.adding") : t("shop:operations.deliveries.modals.extra.submit")
							})]
						})
					]
				})
			}),
			adjustItem && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleAdjustSubmit,
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:operations.deliveries.modals.adjust.title", { product: adjustItem.productNameSnapshot })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-600",
							children: [
								t("shop:operations.deliveries.modals.adjust.scheduledPrefix"),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "font-mono",
									children: formatQuantityWithUnit(adjustItem.scheduledQuantityBase, adjustItem.baseUnitSnapshot, adjustItem.displayUnitSnapshot)
								}),
								t("shop:operations.deliveries.modals.adjust.descriptionSuffix")
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:operations.deliveries.modals.adjust.deliveredQtyLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								value: adjustQtyInput,
								onChange: (e) => setAdjustQtyInput(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:operations.deliveries.modals.adjust.unitLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: adjustUnit,
								onChange: (e) => setAdjustUnit(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
								children: getInputUnitOptions(adjustItem.baseUnitSnapshot, t).map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: opt.value,
									children: opt.label
								}, opt.value))
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:operations.deliveries.modals.adjust.reasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							minLength: 2,
							value: adjustReason,
							onChange: (e) => setAdjustReason(e.target.value),
							placeholder: t("shop:operations.deliveries.modals.adjust.reasonPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAdjustItem(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: completeItemMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: t("shop:operations.deliveries.modals.adjust.submit")
							})]
						})
					]
				})
			}),
			exceptionModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						exceptionMutation.mutate({
							mode: exceptionModal.mode,
							itemId: exceptionModal.item._id,
							exceptionCode,
							reason: exceptionReason.trim(),
							expectedVersion: exceptionModal.item.version
						});
					},
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: exceptionModal.mode === "NOT_DELIVERED" ? t("shop:operations.deliveries.modals.exception.titleNotDelivered") : t("shop:operations.deliveries.modals.exception.titleCancel")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("shop:operations.deliveries.modals.exception.description", { product: exceptionModal.item.productNameSnapshot })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:operations.deliveries.modals.exception.reasonCategoryLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: exceptionCode,
							onChange: (e) => setExceptionCode(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
							children: EXCEPTION_CODES.map((code) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: code,
								children: t(`shop:operations.deliveries.exceptions.${code}`)
							}, code))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: [
								t("shop:operations.deliveries.modals.exception.detailsLabel"),
								" ",
								exceptionModal.mode === "CANCEL" ? t("shop:operations.deliveries.modals.exception.requiredSuffix") : t("shop:operations.deliveries.modals.exception.optionalSuffix")
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: exceptionModal.mode === "CANCEL",
							minLength: exceptionModal.mode === "CANCEL" ? 2 : void 0,
							value: exceptionReason,
							onChange: (e) => setExceptionReason(e.target.value),
							placeholder: t("shop:operations.deliveries.modals.exception.placeholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setExceptionModal(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("common:actions.close")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: exceptionMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: t("common:actions.confirm")
							})]
						})
					]
				})
			}),
			correctItem && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleCorrectSubmit,
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:operations.deliveries.modals.correct.title", { product: correctItem.productNameSnapshot })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("shop:operations.deliveries.modals.correct.description")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:operations.deliveries.modals.correct.statusLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: correctStatus,
							onChange: (e) => setCorrectStatus(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "DELIVERED",
									children: t("shop:operations.deliveries.modals.correct.statusDelivered")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "NOT_DELIVERED",
									children: t("shop:operations.deliveries.modals.correct.statusNotDelivered")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "CANCELLED",
									children: t("shop:operations.deliveries.modals.correct.statusCancelled")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "PENDING",
									children: t("shop:operations.deliveries.modals.correct.statusPending")
								})
							]
						})] }),
						correctStatus === "DELIVERED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:operations.deliveries.modals.correct.deliveredQtyLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								value: correctQtyInput,
								onChange: (e) => setCorrectQtyInput(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:operations.deliveries.modals.correct.unitLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: correctUnit,
								onChange: (e) => setCorrectUnit(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
								children: getInputUnitOptions(correctItem.baseUnitSnapshot, t).map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: opt.value,
									children: opt.label
								}, opt.value))
							})] })]
						}),
						(correctStatus === "NOT_DELIVERED" || correctStatus === "CANCELLED") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:operations.deliveries.modals.correct.reasonCategoryLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: correctExceptionCode,
							onChange: (e) => setCorrectExceptionCode(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
							children: EXCEPTION_CODES.map((code) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: code,
								children: t(`shop:operations.deliveries.exceptions.${code}`)
							}, code))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:operations.deliveries.modals.correct.auditReasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							minLength: 2,
							value: correctReason,
							onChange: (e) => setCorrectReason(e.target.value),
							placeholder: t("shop:operations.deliveries.modals.correct.auditReasonPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCorrectItem(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: correctItemMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: t("shop:operations.deliveries.modals.correct.submit")
							})]
						})
					]
				})
			}),
			historyStopId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:operations.deliveries.modals.history.title")
						}), stopHistoryQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-500",
							children: [
								stopHistoryQuery.data.customerName,
								" ·",
								" ",
								stopHistoryQuery.data.deliveryDate,
								" (",
								t(`shop:staff.shifts.${stopHistoryQuery.data.deliveryShift}`, { defaultValue: stopHistoryQuery.data.deliveryShift }),
								")"
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setHistoryStopId(null),
							"aria-label": t("common:actions.close"),
							className: "flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-5 space-y-2.5",
						children: [
							stopHistoryQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:operations.deliveries.modals.history.loading") }),
							stopHistoryQuery.data && stopHistoryQuery.data.events.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("shop:operations.deliveries.modals.history.empty")
							}),
							stopHistoryQuery.data?.events.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 p-3 text-xs space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-900",
											children: ev.eventType.replace(/_/g, " ")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-[11px] text-slate-500",
											children: formatIstDate(ev.createdAt, true)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-600",
										children: t("shop:operations.deliveries.modals.history.actorPrefix", {
											name: ev.actorName,
											role: t(`common:roles.${ev.actorRole}`, { defaultValue: ev.actorRole.replace(/_/g, " ") })
										})
									}),
									ev.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-700",
										children: t("shop:operations.deliveries.modals.history.reasonPrefix", { reason: ev.reason })
									})
								]
							}, ev._id))
						]
					})]
				})
			})
		]
	});
}
export { DeliveriesPage };
