import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { $t as Banknote, B as Plus, Bt as ChevronUp, Gt as CheckCheck, H as PenLine, M as RotateCcw, P as RefreshCw, Q as MapPin, Ut as ChevronDown, V as Phone, Wt as Check, cn as require_react, d as Truck, f as TriangleAlert, j as Search, q as Navigation, r as Wallet, t as X, v as Sparkles } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as deliveryApi } from "./deliveryApi-DzFawalN.js";
import { t as employeeApi } from "./employeeApi-BdsvXPkl.js";
import { C as getTodayIstIsoDate, E as parseNonNegativeRupeesToPaise, T as parseDecimalQuantityToBase, g as formatQuantityWithUnit, m as formatPaymentMethodLabel, n as buildSafeMapDirectionsHref, p as formatPaiseToInr, r as buildTelHref, y as formatSignedPaiseAccountLabel } from "./formatters-CO7nw2SC.js";
// src/features/employee/EmployeeDeliveriesPage.tsx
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
		label: t("employee:deliveries.inputUnits.LITRE")
	}, {
		value: "ML",
		label: t("employee:deliveries.inputUnits.ML")
	}];
	if (baseUnit === "GRAM") return [{
		value: "KG",
		label: t("employee:deliveries.inputUnits.KG")
	}, {
		value: "GRAM",
		label: t("employee:deliveries.inputUnits.GRAM")
	}];
	if (baseUnit === "PIECE") return [{
		value: "PIECE",
		label: t("employee:deliveries.inputUnits.PIECE")
	}];
	return [{
		value: "PACKET",
		label: t("employee:deliveries.inputUnits.PACKET")
	}];
}
function formatBaseForUnitInput(quantityBase, unit) {
	if (unit === "LITRE" || unit === "KG") return String(quantityBase / 1e3);
	return String(quantityBase);
}
function EmployeeDeliveriesPage() {
	const { t } = useTranslation(["employee", "common"]);
	const queryClient = useQueryClient();
	const todayIst = getTodayIstIsoDate();
	const [shiftFilter, setShiftFilter] = (0, import_react.useState)("ALL");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("PENDING");
	const [routeFilter, setRouteFilter] = (0, import_react.useState)("ALL");
	const [showLoadSummary, setShowLoadSummary] = (0, import_react.useState)(false);
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [page, setPage] = (0, import_react.useState)(1);
	const [selectedStopIds, setSelectedStopIds] = (0, import_react.useState)([]);
	const [banner, setBanner] = (0, import_react.useState)(null);
	const [bulkConfirmOpen, setBulkConfirmOpen] = (0, import_react.useState)(false);
	const [bulkNotes, setBulkNotes] = (0, import_react.useState)("");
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
	const [balanceCustomer, setBalanceCustomer] = (0, import_react.useState)(null);
	const [collectTarget, setCollectTarget] = (0, import_react.useState)(null);
	const [collectAmountRupees, setCollectAmountRupees] = (0, import_react.useState)("");
	const [collectMethod, setCollectMethod] = (0, import_react.useState)("CASH");
	const [collectRef, setCollectRef] = (0, import_react.useState)("");
	const [collectNotes, setCollectNotes] = (0, import_react.useState)("");
	const [collectOpId, setCollectOpId] = (0, import_react.useState)(() => crypto.randomUUID());
	const [collectFormError, setCollectFormError] = (0, import_react.useState)(null);
	const [myCollectedOpen, setMyCollectedOpen] = (0, import_react.useState)(false);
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
		shiftFilter,
		statusFilter,
		routeFilter,
		page
	]);
	const dashboardQuery = useQuery({
		queryKey: ["employee-dashboard"],
		queryFn: () => employeeApi.getDashboard()
	});
	const permissions = dashboardQuery.data?.employeeProfile?.permissions;
	const operationsAvailable = dashboardQuery.data?.operationsAvailable ?? false;
	const canMarkDelivery = Boolean(permissions?.canMarkDelivery);
	const canUpdateQty = Boolean(permissions?.canUpdateDeliveredQuantity);
	const canCancel = Boolean(permissions?.canRecordCustomerCancellation);
	const canAddExtra = Boolean(permissions?.canAddExtraDeliveryItems);
	const canUndoOwn = Boolean(permissions?.canUndoOwnDelivery);
	const canBulkMark = Boolean(permissions?.canBulkMarkDelivery);
	const canViewBalance = Boolean(permissions?.canViewAssignedCustomerBalance);
	const canCollectPayment = Boolean(dashboardQuery.data?.paymentCollectionAvailable);
	const canViewMyCollections = Boolean(permissions?.canCollectPayment);
	const customerBalanceQuery = useQuery({
		queryKey: ["employee-customer-balance", balanceCustomer?.customerId],
		queryFn: () => employeeApi.getCustomerBalance(balanceCustomer.customerId),
		enabled: Boolean(balanceCustomer && canViewBalance)
	});
	const myCollectedQuery = useQuery({
		queryKey: ["employee-my-collected-payments"],
		queryFn: () => employeeApi.listCollectedPaymentsByMe(),
		enabled: myCollectedOpen && canViewMyCollections
	});
	const deliveriesQuery = useQuery({
		queryKey: [
			"employee-deliveries",
			shiftFilter,
			statusFilter,
			routeFilter,
			debouncedSearch,
			page
		],
		queryFn: () => deliveryApi.listEmployeeDeliveries({
			shift: shiftFilter,
			status: statusFilter,
			routeId: routeFilter,
			search: debouncedSearch || void 0,
			page,
			limit: 50
		})
	});
	const summaryQuery = useQuery({
		queryKey: ["employee-deliveries-summary", shiftFilter],
		queryFn: () => deliveryApi.getEmployeeDeliverySummary({ shift: shiftFilter })
	});
	const productsQuery = useQuery({
		queryKey: ["employee-product-options"],
		queryFn: () => employeeApi.getProductOptions(),
		enabled: canAddExtra
	});
	const invalidateAll = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: ["employee-deliveries"] }),
			queryClient.invalidateQueries({ queryKey: ["employee-deliveries-summary"] }),
			queryClient.invalidateQueries({ queryKey: ["employee-dashboard"] }),
			queryClient.invalidateQueries({ queryKey: ["employee-customer-balance"] }),
			queryClient.invalidateQueries({ queryKey: ["employee-my-collected-payments"] })
		]);
	};
	const collectPaymentMutation = useMutation({
		mutationFn: (payload) => employeeApi.collectPayment(payload),
		onSuccess: async (res) => {
			setCollectTarget(null);
			setCollectAmountRupees("");
			setCollectRef("");
			setCollectNotes("");
			setCollectFormError(null);
			setBanner({
				type: "success",
				text: t("employee:deliveries.feedback.paymentRecorded", {
					number: res.payment.paymentNumber,
					amount: formatPaiseToInr(res.payment.amountPaise)
				})
			});
			await invalidateAll();
		},
		onError: (err) => {
			setCollectFormError(err instanceof ApiClientError ? err.message : t("employee:deliveries.feedback.collectError"));
		}
	});
	const handleMutationError = (err, fallback) => {
		setBanner({
			type: "error",
			text: err instanceof ApiClientError ? err.message : fallback
		});
	};
	const prepareMutation = useMutation({
		mutationFn: () => deliveryApi.prepareEmployeeTodayDeliveries({ shift: shiftFilter }),
		onSuccess: async (res) => {
			setBanner({
				type: "success",
				text: t("employee:deliveries.feedback.sheetPrepared", {
					created: res.createdStopsCount,
					skipped: res.existingItemsSkippedCount
				})
			});
			await invalidateAll();
		},
		onError: (err) => handleMutationError(err, t("employee:deliveries.feedback.prepareError"))
	});
	const completeStopMutation = useMutation({
		mutationFn: (stop) => deliveryApi.completeEmployeeStop(stop._id, { expectedVersion: stop.version }),
		onSuccess: async () => {
			setBanner({
				type: "success",
				text: t("employee:deliveries.feedback.stopDelivered")
			});
			await invalidateAll();
		},
		onError: (err) => handleMutationError(err, t("employee:deliveries.feedback.stopDeliverError"))
	});
	const completeItemMutation = useMutation({
		mutationFn: (payload) => deliveryApi.completeEmployeeItem(payload.itemId, {
			deliveredQuantityBase: payload.deliveredQuantityBase,
			reason: payload.reason,
			expectedVersion: payload.expectedVersion
		}),
		onSuccess: async () => {
			setAdjustItem(null);
			setAdjustReason("");
			setBanner({
				type: "success",
				text: t("employee:deliveries.feedback.itemUpdated")
			});
			await invalidateAll();
		},
		onError: (err) => handleMutationError(err, t("employee:deliveries.feedback.itemDeliverError"))
	});
	const notDeliveredMutation = useMutation({
		mutationFn: (payload) => deliveryApi.notDeliveredEmployeeItem(payload.itemId, {
			exceptionCode: payload.exceptionCode,
			reason: payload.reason,
			expectedVersion: payload.expectedVersion
		}),
		onSuccess: async () => {
			setExceptionModal(null);
			setExceptionReason("");
			setBanner({
				type: "success",
				text: t("employee:deliveries.feedback.itemNotDelivered")
			});
			await invalidateAll();
		},
		onError: (err) => handleMutationError(err, t("employee:deliveries.feedback.itemUpdateError"))
	});
	const cancelItemMutation = useMutation({
		mutationFn: (payload) => deliveryApi.cancelEmployeeItem(payload.itemId, {
			reason: payload.reason,
			exceptionCode: payload.exceptionCode,
			expectedVersion: payload.expectedVersion
		}),
		onSuccess: async () => {
			setExceptionModal(null);
			setExceptionReason("");
			setBanner({
				type: "success",
				text: t("employee:deliveries.feedback.itemCancelled")
			});
			await invalidateAll();
		},
		onError: (err) => handleMutationError(err, t("employee:deliveries.feedback.itemCancelError"))
	});
	const addExtraMutation = useMutation({
		mutationFn: (payload) => deliveryApi.addEmployeeExtraItem(payload.stopId, {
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
				text: t("employee:deliveries.feedback.extraAdded")
			});
			await invalidateAll();
		},
		onError: (err) => handleMutationError(err, t("employee:deliveries.feedback.extraAddError"))
	});
	const undoItemMutation = useMutation({
		mutationFn: (item) => deliveryApi.undoEmployeeItem(item._id, { expectedVersion: item.version }),
		onSuccess: async () => {
			setBanner({
				type: "success",
				text: t("employee:deliveries.feedback.itemReverted")
			});
			await invalidateAll();
		},
		onError: (err) => handleMutationError(err, t("employee:deliveries.feedback.undoError"))
	});
	const bulkCompleteMutation = useMutation({
		mutationFn: (payload) => deliveryApi.bulkCompleteEmployeeDeliveries(payload),
		onSuccess: async (res) => {
			setBulkConfirmOpen(false);
			setBulkNotes("");
			setSelectedStopIds([]);
			setBanner({
				type: "success",
				text: t("employee:deliveries.feedback.bulkCompleted", {
					stops: res.completedStopsCount,
					items: res.completedItemsCount
				})
			});
			await invalidateAll();
		},
		onError: (err) => handleMutationError(err, t("employee:deliveries.feedback.bulkCompleteError"))
	});
	const isAnySubmitting = prepareMutation.isPending || completeStopMutation.isPending || completeItemMutation.isPending || notDeliveredMutation.isPending || cancelItemMutation.isPending || addExtraMutation.isPending || undoItemMutation.isPending || bulkCompleteMutation.isPending;
	const stops = deliveriesQuery.data?.items ?? [];
	const pagination = deliveriesQuery.data?.pagination;
	const summary = summaryQuery.data;
	const dash = dashboardQuery.data;
	const products = productsQuery.data ?? [];
	const openAdjustModal = (item) => {
		setAdjustItem(item);
		setAdjustUnit(item.displayUnitSnapshot);
		setAdjustQtyInput(formatBaseForUnitInput(item.scheduledQuantityBase, item.displayUnitSnapshot));
		setAdjustReason("");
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
		if (adjustReason.trim().length < 2) {
			setBanner({
				type: "error",
				text: t("employee:deliveries.feedback.adjustReasonRequired")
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
	const openExtraModal = (stop) => {
		setExtraModalStop(stop);
		const first = products[0];
		setExtraProductId(first?._id ?? "");
		setExtraUnit(first?.displayUnit ?? "LITRE");
		setExtraQtyInput(first ? formatBaseForUnitInput(first.minimumQuantityBase, first.displayUnit) : "1");
		setExtraMarkDelivered(canMarkDelivery);
		setExtraNotes("");
	};
	const handleExtraProductChange = (pid) => {
		setExtraProductId(pid);
		const prod = products.find((p) => p._id === pid);
		if (prod) {
			setExtraUnit(prod.displayUnit);
			setExtraQtyInput(formatBaseForUnitInput(prod.minimumQuantityBase, prod.displayUnit));
		}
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
			markDelivered: canMarkDelivery ? extraMarkDelivered : false,
			notes: extraNotes.trim() || null,
			expectedStopVersion: extraModalStop.version
		});
	};
	const handleExceptionSubmit = (e) => {
		e.preventDefault();
		if (!exceptionModal) return;
		if (exceptionModal.mode === "CANCEL") {
			if (exceptionReason.trim().length < 2) {
				setBanner({
					type: "error",
					text: t("employee:deliveries.feedback.cancelReasonRequired")
				});
				return;
			}
			cancelItemMutation.mutate({
				itemId: exceptionModal.item._id,
				reason: exceptionReason.trim(),
				exceptionCode,
				expectedVersion: exceptionModal.item.version
			});
		} else notDeliveredMutation.mutate({
			itemId: exceptionModal.item._id,
			exceptionCode,
			reason: exceptionReason.trim() || void 0,
			expectedVersion: exceptionModal.item.version
		});
	};
	const toggleSelectStop = (stopId) => {
		setSelectedStopIds((prev) => prev.includes(stopId) ? prev.filter((id) => id !== stopId) : [...prev, stopId]);
	};
	const selectablePendingIds = stops.filter((s) => (s.status === "PENDING" || s.status === "PARTIALLY_COMPLETED") && !s.hasUnresolvedRate).map((s) => s._id);
	const toggleSelectAllPending = () => {
		if (selectablePendingIds.length > 0 && selectablePendingIds.every((id) => selectedStopIds.includes(id))) setSelectedStopIds([]);
		else setSelectedStopIds(selectablePendingIds);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("employee:deliveries.pageTitle"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					banner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "status",
						className: `rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${banner.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: banner.text }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setBanner(null),
							"aria-label": t("employee:deliveries.dismissNotificationAria"),
							className: "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-black/5 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
						})]
					}),
					dash && !dash.operationsAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "alert",
						className: "rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 flex items-start gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5 text-amber-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: t("employee:deliveries.readOnlyTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5",
							children: t("employee:deliveries.readOnlyDesc")
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-start justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-mono text-xs font-semibold text-teal-700",
										children: t("employee:deliveries.todayHeader", { date: deliveriesQuery.data?.date ?? todayIst })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "mt-0.5 text-lg font-bold text-slate-900",
										children: dash?.employee.name ?? t("employee:deliveries.fallbackHeading")
									}),
									dash?.shop && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-600",
										children: [
											dash.shop.shopName,
											" (",
											dash.shop.shopCode,
											")"
										]
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void invalidateAll(),
										className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.refreshBtn") })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: !operationsAvailable || isAnySubmitting,
										onClick: () => prepareMutation.mutate(),
										className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: prepareMutation.isPending ? t("employee:deliveries.preparingBtn") : t("employee:deliveries.prepareSheetBtn") })]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1",
								children: [
									"ALL",
									"MORNING",
									"EVENING"
								].map((shift) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setShiftFilter(shift);
										setPage(1);
									},
									className: `min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${shiftFilter === shift ? "bg-white text-teal-800 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
									children: shift === "ALL" ? t("employee:dashboard.shiftAll") : shift === "MORNING" ? t("employee:dashboard.shiftMorning") : t("employee:dashboard.shiftEvening")
								}, shift))
							}),
							summary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [
									(() => {
										const handled = summary.stops.delivered + summary.stops.exceptions;
										const total = summary.stops.total;
										const pct = total > 0 ? Math.min(100, Math.round(handled / total * 100)) : 0;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 space-y-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-slate-800",
													children: t("employee:deliveries.routeCompletion")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono font-semibold text-teal-800 tabular-nums",
													children: t("employee:deliveries.stopsProgress", {
														handled,
														total,
														pct
													})
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "h-2 w-full overflow-hidden rounded-full bg-slate-200",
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
												className: "rounded-xl bg-slate-50 p-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500",
													children: t("employee:deliveries.totalStops")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums",
													children: summary.stops.total
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-sky-50/70 p-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-sky-800",
													children: t("employee:deliveries.pendingStops")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-xl font-bold text-sky-800 tabular-nums",
													children: summary.stops.pending
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-emerald-50/70 p-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-emerald-800",
													children: t("employee:deliveries.completedStops")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-xl font-bold text-emerald-800 tabular-nums",
													children: summary.stops.delivered
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl bg-amber-50/70 p-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-amber-800",
													children: t("employee:deliveries.exceptionsStops")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-xl font-bold text-amber-800 tabular-nums",
													children: summary.stops.exceptions
												})]
											})
										]
									}),
									summary.productTotals.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 overflow-hidden",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											"aria-expanded": showLoadSummary,
											onClick: () => setShowLoadSummary((prev) => !prev),
											className: "flex w-full min-h-[44px] items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.loadSummaryToggle", { count: summary.productTotals.length }) }), showLoadSummary ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
												className: "h-4 w-4 text-slate-500",
												"aria-hidden": "true"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
												className: "h-4 w-4 text-slate-500",
												"aria-hidden": "true"
											})]
										}), showLoadSummary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "border-t border-slate-100 p-3 space-y-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-semibold text-slate-700",
												children: t("employee:deliveries.loadAndDeliveredTitle")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
												children: summary.productTotals.map((pt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-900",
														children: pt.productName
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono font-semibold text-slate-800 tabular-nums",
														children: [
															formatQuantityWithUnit(pt.deliveredQuantityBase, pt.baseUnit, pt.displayUnit),
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-slate-400 font-normal",
																children: "/"
															}),
															" ",
															formatQuantityWithUnit(pt.scheduledQuantityBase, pt.baseUnit, pt.displayUnit)
														]
													})]
												}, pt.productId))
											})]
										})]
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-3",
						children: [
							(() => {
								const pendingCount = summary?.stops.pending ?? 0;
								const completedCount = summary ? summary.stops.delivered + summary.stops.exceptions : 0;
								const totalCount = summary?.stops.total ?? 0;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1",
									children: [
										{
											value: "PENDING",
											label: summary ? t("employee:deliveries.filterPendingCount", { count: pendingCount }) : t("employee:deliveries.filterPending")
										},
										{
											value: "COMPLETED",
											label: summary ? t("employee:deliveries.filterCompletedCount", { count: completedCount }) : t("employee:deliveries.filterCompleted")
										},
										{
											value: "ALL",
											label: summary ? t("employee:deliveries.filterAllStopsCount", { count: totalCount }) : t("employee:deliveries.filterAllStops")
										}
									].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setStatusFilter(opt.value);
											setPage(1);
										},
										className: `min-h-[44px] rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${statusFilter === opt.value ? "bg-white text-teal-800 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
										children: opt.label
									}, opt.value))
								});
							})(),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "search",
											enterKeyHint: "search",
											value: searchInput,
											onChange: (e) => setSearchInput(e.target.value),
											placeholder: t("employee:deliveries.searchPlaceholder"),
											className: "w-full min-h-[44px] rounded-xl border border-slate-300 pl-9 pr-11 py-2 text-base sm:text-sm focus:border-teal-700 focus:outline-none"
										}),
										searchInput && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setSearchInput(""),
											"aria-label": t("employee:deliveries.clearSearchAria"),
											className: "absolute right-0.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
												className: "h-4 w-4",
												"aria-hidden": "true"
											})
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": t("employee:dashboard.filterRouteAria"),
									value: routeFilter,
									onChange: (e) => {
										setRouteFilter(e.target.value);
										setPage(1);
									},
									className: "min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm sm:text-xs font-medium bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL",
										children: t("employee:dashboard.allAssignedRoutes")
									}), dash?.assignedRoutes.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: r._id,
										children: [
											r.routeCode,
											" · ",
											r.routeName
										]
									}, r._id))]
								})]
							}),
							canBulkMark && canMarkDelivery && operationsAvailable && selectablePendingIds.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex min-h-[44px] items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: selectablePendingIds.every((id) => selectedStopIds.includes(id)),
										onChange: toggleSelectAllPending,
										className: "h-5 w-5 rounded border-slate-300 text-teal-700"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.selectPendingStops", { count: selectedStopIds.length }) })]
								}), selectedStopIds.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setBulkConfirmOpen(true),
									disabled: isAnySubmitting,
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckCheck, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.bulkMarkDeliveredBtn", { count: selectedStopIds.length }) })]
								})]
							})
						]
					}),
					deliveriesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("employee:deliveries.loadingStopsLabel") }),
					deliveriesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
						children: deliveriesQuery.error instanceof Error ? deliveriesQuery.error.message : t("employee:deliveries.loadDeliveriesError")
					}),
					deliveriesQuery.data && stops.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						title: t("employee:deliveries.emptyTitle"),
						description: statusFilter === "PENDING" ? t("employee:deliveries.emptyPendingDesc") : t("employee:deliveries.emptyFilteredDesc")
					}),
					stops.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [stops.map((stop) => {
							const telHref = buildTelHref(stop.customerMobileSnapshot);
							const mapHref = buildSafeMapDirectionsHref({
								latitude: stop.latitude,
								longitude: stop.longitude,
								address: stop.deliveryAddressSnapshot
							});
							const hasPendingItems = stop.items.some((it) => it.status === "PENDING");
							const isSelectable = canBulkMark && canMarkDelivery && operationsAvailable && hasPendingItems && !stop.hasUnresolvedRate;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-start justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-start gap-2.5 min-w-0",
											children: [isSelectable && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												"aria-label": t("employee:deliveries.selectCustomerAria", { name: stop.customerNameSnapshot }),
												checked: selectedStopIds.includes(stop._id),
												onChange: () => toggleSelectStop(stop._id),
												className: "mt-1 h-5 w-5 rounded border-slate-300 text-teal-700 cursor-pointer"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-2",
													children: [
														stop.deliverySequence !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "inline-flex h-6 min-w-[28px] items-center justify-center rounded-md bg-teal-50 px-1.5 font-mono text-xs font-bold text-teal-800",
															children: ["#", stop.deliverySequence]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
															className: "text-base font-bold text-slate-900",
															children: stop.customerNameSnapshot
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700",
															children: stop.deliveryShift === "MORNING" ? t("employee:dashboard.shiftMorning") : stop.deliveryShift === "EVENING" ? t("employee:dashboard.shiftEvening") : t("employee:dashboard.shiftBoth")
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-0.5 font-mono text-xs text-slate-500",
													children: [
														stop.customerCode ?? t("employee:deliveries.customerFallback"),
														stop.route ? ` · ${stop.route.routeName}` : "",
														stop.isTemporaryCoverage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "ml-1.5 font-sans font-semibold text-teal-700",
															children: t("employee:deliveries.tempRouteCoverageTag")
														})
													]
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: stop.status })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2 text-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "flex items-start gap-1.5 text-slate-700",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-4 w-4 shrink-0 text-teal-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stop.deliveryAddressSnapshot })]
											}),
											stop.deliveryInstructionsSnapshot && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "rounded-xl border border-amber-200/80 bg-amber-50 px-3 py-2 text-amber-950",
												children: [
													t("employee:deliveries.notePrefix"),
													" ",
													stop.deliveryInstructionsSnapshot
												]
											}),
											stop.hasUnresolvedRate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-800 font-medium",
												children: t("employee:deliveries.rateMissingAlert")
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											telHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: telHref,
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-4 w-4 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.callBtn") })]
											}),
											mapHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: mapHref,
												target: "_blank",
												rel: "noopener noreferrer",
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-900",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigation, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.mapsBtn") })]
											}),
											canViewBalance && !stop.isTemporaryCoverage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setBalanceCustomer({
													customerId: stop.customerId,
													customerName: stop.customerNameSnapshot
												}),
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-4 w-4 text-sky-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.balanceBtn") })]
											}),
											canCollectPayment && !stop.isTemporaryCoverage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: isAnySubmitting,
												onClick: () => {
													setCollectTarget({
														customerId: stop.customerId,
														customerName: stop.customerNameSnapshot
													});
													setCollectAmountRupees("");
													setCollectMethod("CASH");
													setCollectRef("");
													setCollectNotes("");
													setCollectOpId(crypto.randomUUID());
													setCollectFormError(null);
												},
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Banknote, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.collectBtn") })]
											}),
											canAddExtra && operationsAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: isAnySubmitting,
												onClick: () => openExtraModal(stop),
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.extraItemBtn") })]
											}),
											hasPendingItems && canMarkDelivery && operationsAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: isAnySubmitting || Boolean(stop.hasUnresolvedRate),
												onClick: () => completeStopMutation.mutate(stop),
												className: "w-full sm:w-auto sm:ml-auto inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: completeStopMutation.isPending ? t("employee:deliveries.savingBtn") : t("employee:deliveries.markDeliveredBtn") })]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "space-y-2 border-t border-slate-100 pt-3",
										children: stop.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 space-y-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-start justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-sm font-semibold text-slate-900",
															children: item.productNameSnapshot
														}), item.isPlannedExtra ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "rounded-md bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-teal-900",
															children: t("employee:deliveries.plannedExtraBadge")
														}) : item.sourceType === "EXTRA_ORDER" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-900",
															children: t("employee:deliveries.extraBadge")
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "mt-0.5 font-mono text-xs text-slate-700 tabular-nums",
														children: [item.isQuantityOverride && item.regularScheduledQuantityBase !== null && item.regularScheduledQuantityBase !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "text-slate-500",
																children: [
																	t("employee:deliveries.regularQtyLabel"),
																	" ",
																	formatQuantityWithUnit(item.regularScheduledQuantityBase, item.baseUnitSnapshot, item.displayUnitSnapshot)
																]
															}),
															" ",
															"·",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "font-bold text-sky-800",
																children: [
																	t("employee:deliveries.todayQtyLabel"),
																	" ",
																	formatQuantityWithUnit(item.scheduledQuantityBase, item.baseUnitSnapshot, item.displayUnitSnapshot)
																]
															})
														] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
															t("employee:deliveries.scheduledQtyLabel"),
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold",
																children: formatQuantityWithUnit(item.scheduledQuantityBase, item.baseUnitSnapshot, item.displayUnitSnapshot)
															})
														] }), item.status === "DELIVERED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
															" · ",
															t("employee:deliveries.deliveredQtyLabel"),
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-bold text-emerald-800",
																children: formatQuantityWithUnit(item.deliveredQuantityBase, item.baseUnitSnapshot, item.displayUnitSnapshot)
															})
														] })]
													}),
													item.completionReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "mt-1 text-[11px] text-slate-600",
														children: [
															t("employee:deliveries.reasonPrefix"),
															" ",
															item.completionReason
														]
													}),
													item.rateUnavailable && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "mt-1 text-[11px] font-medium text-red-700",
														children: t("employee:deliveries.itemRateMissing")
													})
												] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: item.status })]
											}), operationsAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [
													item.status === "PENDING" && canMarkDelivery && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: isAnySubmitting || item.rateUnavailable,
														onClick: () => completeItemMutation.mutate({
															itemId: item._id,
															expectedVersion: item.version
														}),
														className: "inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.deliverBtn") })]
													}),
													item.status === "PENDING" && canMarkDelivery && canUpdateQty && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: isAnySubmitting || item.rateUnavailable,
														onClick: () => openAdjustModal(item),
														className: "inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.adjustQtyBtn") })]
													}),
													item.status === "PENDING" && (canMarkDelivery || canCancel) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														disabled: isAnySubmitting,
														onClick: () => {
															setExceptionModal({
																mode: "NOT_DELIVERED",
																item
															});
															setExceptionCode("CUSTOMER_UNAVAILABLE");
															setExceptionReason("");
														},
														className: "inline-flex min-h-[44px] items-center rounded-xl border border-red-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer",
														children: t("employee:deliveries.notDeliveredBtn")
													}),
													item.status === "PENDING" && canCancel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														disabled: isAnySubmitting,
														onClick: () => {
															setExceptionModal({
																mode: "CANCEL",
																item
															});
															setExceptionCode("CUSTOMER_REQUESTED_SKIP");
															setExceptionReason("");
														},
														className: "inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer",
														children: t("employee:deliveries.skipCancelBtn")
													}),
													item.canUndo && canUndoOwn && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														disabled: isAnySubmitting,
														onClick: () => undoItemMutation.mutate(item),
														className: "inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.undoBtn") })]
													})
												]
											})]
										}, item._id))
									})
								]
							}, stop._id);
						}), pagination && pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-slate-600 tabular-nums",
								children: t("employee:deliveries.pageSummary", {
									page: pagination.page,
									totalPages: pagination.totalPages,
									total: pagination.total
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: page <= 1,
									onClick: () => setPage((p) => Math.max(1, p - 1)),
									className: "min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-1.5 font-semibold disabled:opacity-40 cursor-pointer",
									children: t("employee:deliveries.previous")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: page >= pagination.totalPages,
									onClick: () => setPage((p) => p + 1),
									className: "min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-1.5 font-semibold disabled:opacity-40 cursor-pointer",
									children: t("employee:deliveries.next")
								})]
							})]
						})]
					}),
					deliveriesQuery.data?.skippedSummary && deliveriesQuery.data.skippedSummary.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: t("employee:deliveries.skippedTodayTitle", { count: deliveriesQuery.data.skippedSummary.length })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600",
								children: t("employee:deliveries.skippedTodayDesc")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50",
								children: deliveriesQuery.data.skippedSummary.map((sk, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-semibold text-slate-900",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-slate-500 mr-1.5",
											children: sk.customerCode
										}), sk.customerName]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-600",
										children: [
											sk.productName,
											" ·",
											" ",
											sk.deliveryShift === "MORNING" ? t("employee:dashboard.shiftMorning") : sk.deliveryShift === "EVENING" ? t("employee:dashboard.shiftEvening") : t("employee:dashboard.shiftBoth")
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-amber-800",
										children: sk.operationalReason
									})]
								}, `${sk.customerId}-${sk.deliveryShift}-${idx}`))
							})
						]
					}),
					canViewMyCollections && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("employee:deliveries.myCollectedTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-600",
									children: t("employee:deliveries.myCollectedSubtitle")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setMyCollectedOpen((v) => !v),
									className: "min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: myCollectedOpen ? t("employee:deliveries.hideBtn") : t("employee:deliveries.viewCollectedBtn")
								})]
							}),
							myCollectedOpen && myCollectedQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("employee:deliveries.loadingCollectionsLabel") }),
							myCollectedOpen && myCollectedQuery.data && myCollectedQuery.data.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("employee:deliveries.noCollectionsYet")
							}),
							myCollectedOpen && myCollectedQuery.data && myCollectedQuery.data.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-slate-100 rounded-xl border border-slate-200",
								children: myCollectedQuery.data.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 text-xs flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-semibold text-slate-900",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono mr-1.5",
											children: p.paymentNumber
										}), p.customer?.fullName ?? t("employee:deliveries.customerFallback")]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-600",
										children: [
											p.paymentDate,
											" · ",
											formatPaymentMethodLabel(p.paymentMethod),
											" ",
											"·",
											" ",
											t(`common:status.${p.paymentStatus}`, { defaultValue: p.paymentStatus })
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-bold text-emerald-700 tabular-nums",
										children: formatPaiseToInr(p.amountPaise)
									})]
								}, p._id))
							})
						]
					})
				]
			}),
			adjustItem && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "emp-adjust-title",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleAdjustSubmit,
					className: "w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 pb-safe space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								id: "emp-adjust-title",
								className: "text-base font-semibold text-slate-900",
								children: t("employee:deliveries.adjustModal.title")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAdjustItem(null),
								"aria-label": t("common:actions.close"),
								className: "flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-600",
							children: [
								adjustItem.productNameSnapshot,
								" ·",
								" ",
								t("employee:deliveries.adjustModal.scheduledLine"),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono font-semibold",
									children: formatQuantityWithUnit(adjustItem.scheduledQuantityBase, adjustItem.baseUnitSnapshot, adjustItem.displayUnitSnapshot)
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("employee:deliveries.adjustModal.deliveredQtyLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								inputMode: "decimal",
								required: true,
								value: adjustQtyInput,
								onChange: (e) => setAdjustQtyInput(e.target.value),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("employee:deliveries.adjustModal.unitLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: adjustUnit,
								onChange: (e) => setAdjustUnit(e.target.value),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
								children: getInputUnitOptions(adjustItem.baseUnitSnapshot, t).map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: opt.value,
									children: opt.label
								}, opt.value))
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("employee:deliveries.adjustModal.reasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							minLength: 2,
							maxLength: 240,
							value: adjustReason,
							onChange: (e) => setAdjustReason(e.target.value),
							placeholder: t("employee:deliveries.adjustModal.reasonPlaceholder"),
							className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAdjustItem(null),
								className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: completeItemMutation.isPending,
								className: "min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: completeItemMutation.isPending ? t("common:actions.saving") : t("employee:deliveries.adjustModal.saveBtn")
							})]
						})
					]
				})
			}),
			exceptionModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "emp-exception-title",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleExceptionSubmit,
					className: "w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 pb-safe space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								id: "emp-exception-title",
								className: "text-base font-semibold text-slate-900",
								children: exceptionModal.mode === "CANCEL" ? t("employee:deliveries.exceptionModal.cancelTitle") : t("employee:deliveries.exceptionModal.notDeliveredTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setExceptionModal(null),
								"aria-label": t("common:actions.close"),
								className: "flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-600",
							children: [
								exceptionModal.item.productNameSnapshot,
								" ·",
								" ",
								t("employee:deliveries.exceptionModal.scheduledPrefix"),
								" ",
								formatQuantityWithUnit(exceptionModal.item.scheduledQuantityBase, exceptionModal.item.baseUnitSnapshot, exceptionModal.item.displayUnitSnapshot)
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("employee:deliveries.exceptionModal.categoryLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: exceptionCode,
							onChange: (e) => setExceptionCode(e.target.value),
							className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
							children: EXCEPTION_CODES.map((code) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: code,
								children: t(`employee:deliveries.exceptionReasons.${code}`)
							}, code))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: [
								t("employee:deliveries.exceptionModal.detailsLabel"),
								" ",
								exceptionModal.mode === "CANCEL" ? "*" : t("employee:deliveries.exceptionModal.detailsOptional")
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: exceptionModal.mode === "CANCEL",
							minLength: exceptionModal.mode === "CANCEL" ? 2 : void 0,
							maxLength: 240,
							value: exceptionReason,
							onChange: (e) => setExceptionReason(e.target.value),
							placeholder: t("employee:deliveries.exceptionModal.detailsPlaceholder"),
							className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setExceptionModal(null),
								className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.back")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: notDeliveredMutation.isPending || cancelItemMutation.isPending,
								className: "min-h-[44px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer",
								children: exceptionModal.mode === "CANCEL" ? t("employee:deliveries.exceptionModal.confirmCancel") : t("employee:deliveries.exceptionModal.confirmNotDelivered")
							})]
						})
					]
				})
			}),
			extraModalStop && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "emp-extra-title",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleExtraSubmit,
					className: "w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 pb-safe space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								id: "emp-extra-title",
								className: "text-base font-semibold text-slate-900",
								children: t("employee:deliveries.extraModal.title", { name: extraModalStop.customerNameSnapshot })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setExtraModalStop(null),
								"aria-label": t("common:actions.close"),
								className: "flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("employee:deliveries.extraModal.subtitle")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("employee:deliveries.extraModal.productLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							required: true,
							value: extraProductId,
							onChange: (e) => handleExtraProductChange(e.target.value),
							className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: t("employee:deliveries.extraModal.selectProductOption")
							}), products.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: p._id,
								children: [
									p.name,
									" (",
									p.productCode,
									")"
								]
							}, p._id))]
						})] }),
						(() => {
							const baseUnit = products.find((p) => p._id === extraProductId)?.baseUnit ?? "ML";
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("employee:deliveries.extraModal.quantityLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									inputMode: "decimal",
									required: true,
									value: extraQtyInput,
									onChange: (e) => setExtraQtyInput(e.target.value),
									className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("employee:deliveries.extraModal.unitLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: extraUnit,
									onChange: (e) => setExtraUnit(e.target.value),
									className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
									children: getInputUnitOptions(baseUnit, t).map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.value,
										children: opt.label
									}, opt.value))
								})] })]
							});
						})(),
						canMarkDelivery && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex min-h-[40px] items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: extraMarkDelivered,
								onChange: (e) => setExtraMarkDelivered(e.target.checked),
								className: "h-4 w-4 rounded border-slate-300 text-teal-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:deliveries.extraModal.markDeliveredNow") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("employee:deliveries.extraModal.notesLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 300,
							value: extraNotes,
							onChange: (e) => setExtraNotes(e.target.value),
							placeholder: t("employee:deliveries.extraModal.notesPlaceholder"),
							className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setExtraModalStop(null),
								className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: addExtraMutation.isPending || !extraProductId,
								className: "min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: addExtraMutation.isPending ? t("employee:deliveries.extraModal.addingBtn") : t("employee:deliveries.extraModal.submitBtn")
							})]
						})
					]
				})
			}),
			bulkConfirmOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "emp-bulk-title",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 pb-safe space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Truck, { className: "h-5 w-5 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									id: "emp-bulk-title",
									className: "text-base font-semibold text-slate-900",
									children: t("employee:deliveries.bulkModal.title")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setBulkConfirmOpen(false),
								"aria-label": t("common:actions.close"),
								className: "flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-700",
							children: [
								t("employee:deliveries.bulkModal.bodyPrefix"),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono font-bold",
									children: selectedStopIds.length
								}),
								" ",
								t("employee:deliveries.bulkModal.bodySuffix")
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("employee:deliveries.bulkModal.noteLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 300,
							value: bulkNotes,
							onChange: (e) => setBulkNotes(e.target.value),
							placeholder: t("employee:deliveries.bulkModal.notePlaceholder"),
							className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setBulkConfirmOpen(false),
								className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: bulkCompleteMutation.isPending,
								onClick: () => bulkCompleteMutation.mutate({
									stopIds: selectedStopIds,
									notes: bulkNotes.trim() || null
								}),
								className: "min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: bulkCompleteMutation.isPending ? t("employee:deliveries.bulkModal.completingBtn") : t("employee:deliveries.bulkModal.confirmBtn")
							})]
						})
					]
				})
			}),
			balanceCustomer && canViewBalance && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 pb-safe space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("employee:deliveries.balanceModal.title", { name: balanceCustomer.customerName })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setBalanceCustomer(null),
								"aria-label": t("common:actions.close"),
								className: "flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						customerBalanceQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("employee:deliveries.balanceModal.checkingLabel") }),
						customerBalanceQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
							children: customerBalanceQuery.error instanceof Error ? customerBalanceQuery.error.message : t("employee:deliveries.balanceModal.fetchError")
						}),
						customerBalanceQuery.data && (() => {
							const bal = customerBalanceQuery.data.balance;
							const signed = formatSignedPaiseAccountLabel(bal.netBalancePaise);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-slate-50 p-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-500",
										children: t("employee:deliveries.balanceModal.netAccountBalance")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `mt-1 font-mono text-xl font-bold tabular-nums ${signed.tone === "due" ? "text-red-700" : signed.tone === "advance" ? "text-emerald-700" : "text-slate-900"}`,
										children: signed.text
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-500",
											children: t("employee:deliveries.balanceModal.openBillsDue")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono font-semibold tabular-nums",
											children: formatPaiseToInr(bal.outstandingInvoicesPaise)
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-500",
											children: t("employee:deliveries.balanceModal.openingDues")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono font-semibold tabular-nums",
											children: formatPaiseToInr(bal.openingDuesRemainingPaise)
										})]
									})]
								})]
							});
						})()
					]
				})
			}),
			collectTarget && canCollectPayment && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						setCollectFormError(null);
						const parsed = parseNonNegativeRupeesToPaise(collectAmountRupees);
						if (!parsed.ok || parsed.paise < 1) {
							setCollectFormError(parsed.ok ? t("employee:deliveries.feedback.paymentGreaterZero") : parsed.error);
							return;
						}
						if (collectMethod === "CHEQUE" && !collectRef.trim()) {
							setCollectFormError(t("employee:deliveries.feedback.chequeRefRequired"));
							return;
						}
						collectPaymentMutation.mutate({
							customerId: collectTarget.customerId,
							amountPaise: parsed.paise,
							paymentMethod: collectMethod,
							referenceNumber: collectRef.trim() || null,
							notes: collectNotes.trim() || null,
							operationId: collectOpId
						});
					},
					className: "w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 pb-safe space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("employee:deliveries.collectModal.title", { name: collectTarget.customerName })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCollectTarget(null),
								"aria-label": t("common:actions.close"),
								className: "flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						collectFormError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
							children: collectFormError
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("employee:deliveries.collectModal.amountLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								inputMode: "decimal",
								required: true,
								value: collectAmountRupees,
								onChange: (e) => setCollectAmountRupees(e.target.value),
								placeholder: t("employee:deliveries.collectModal.amountPlaceholder"),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 font-mono text-sm"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("employee:deliveries.collectModal.modeLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: collectMethod,
								onChange: (e) => setCollectMethod(e.target.value),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "CASH",
										children: t("common:paymentMethods.CASH")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "UPI",
										children: t("common:paymentMethods.UPI")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "BANK_TRANSFER",
										children: t("common:paymentMethods.BANK_TRANSFER")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "CHEQUE",
										children: t("employee:deliveries.collectModal.chequeOption")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "OTHER",
										children: t("common:paymentMethods.OTHER")
									})
								]
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: collectMethod === "CHEQUE" ? t("employee:deliveries.collectModal.chequeRefLabel") : t("employee:deliveries.collectModal.upiRefLabel")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: collectMethod === "CHEQUE",
								maxLength: 120,
								value: collectRef,
								onChange: (e) => setCollectRef(e.target.value),
								placeholder: collectMethod === "CHEQUE" ? t("employee:deliveries.collectModal.chequeRefPlaceholder") : t("employee:deliveries.collectModal.upiRefPlaceholder"),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
							}),
							collectMethod === "CHEQUE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-[11px] text-amber-800",
								children: t("employee:deliveries.collectModal.chequeHint")
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("employee:deliveries.collectModal.notesLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 240,
							value: collectNotes,
							onChange: (e) => setCollectNotes(e.target.value),
							className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCollectTarget(null),
								className: "min-h-[44px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: collectPaymentMutation.isPending,
								className: "min-h-[44px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: collectPaymentMutation.isPending ? t("common:actions.saving") : t("employee:deliveries.collectModal.recordPaymentBtn")
							})]
						})
					]
				})
			})
		]
	});
}
export { EmployeeDeliveriesPage };
