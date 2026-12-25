import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, M as RotateCcw, P as RefreshCw, Rt as CircleCheck, S as ShoppingCart, Y as Minus, a as UserX, c as UserCheck, cn as require_react, f as TriangleAlert, i as Users, j as Search, m as Trash2, n as WifiOff, tn as ArrowRight, tt as Lock, w as ShieldCheck } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, a as createEmptyPosDraftCart, i as clearPosDraftCart, n as useAuth, o as loadPosDraftCart, s as savePosDraftCart } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as employeeApi } from "./employeeApi-BdsvXPkl.js";
import { t as shopApi } from "./shopApi-C2AvVoVk.js";
import { i as POS_PERMISSION_KEYS } from "./employeePermissions-BXblGiIa.js";
import { E as parseNonNegativeRupeesToPaise, T as parseDecimalQuantityToBase, _ as formatRatePerUnit, g as formatQuantityWithUnit, h as formatPricingUnitLabel, p as formatPaiseToInr, u as formatIstDate } from "./formatters-CO7nw2SC.js";
import { s as useOnlineStatus } from "./index-DG8cb_cc.js";
// src/features/pos/PosCounterBillingPanel.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var PRODUCT_CATEGORIES$1 = [
	"ALL",
	"MILK",
	"CURD",
	"PANEER",
	"GHEE",
	"BUTTERMILK",
	"OTHER"
];
function baseQuantityToInputString(quantityBase, displayUnit) {
	if (displayUnit === "LITRE" || displayUnit === "KG") {
		const scaled = quantityBase / 1e3;
		return Number.isInteger(scaled) ? String(scaled) : scaled.toFixed(3).replace(/\.?0+$/, "");
	}
	return String(quantityBase);
}
function validateLineQuantity(quantityBase, line, t) {
	if (!Number.isInteger(quantityBase) || quantityBase < 1) return t("shop:pos.counter.errors.invalidQty");
	if (quantityBase < line.minimumQuantityBase) return t("shop:pos.counter.errors.belowMin", { min: formatQuantityWithUnit(line.minimumQuantityBase, line.baseUnit, line.displayUnit) });
	if ((quantityBase - line.minimumQuantityBase) % line.quantityStepBase !== 0) return t("shop:pos.counter.errors.invalidStep", {
		step: formatQuantityWithUnit(line.quantityStepBase, line.baseUnit, line.displayUnit),
		min: formatQuantityWithUnit(line.minimumQuantityBase, line.baseUnit, line.displayUnit)
	});
	return null;
}
function PosCounterBillingPanel({ mode, shopId, userId, posEnabled, canViewCatalog, canCreateSale, canApplyDiscount, counterRules }) {
	const { t } = useTranslation([
		"shop",
		"employee",
		"common"
	]);
	const queryClient = useQueryClient();
	const { isOnline } = useOnlineStatus();
	const billPreviewSectionRef = (0, import_react.useRef)(null);
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [categoryFilter, setCategoryFilter] = (0, import_react.useState)("ALL");
	const [cart, setCart] = (0, import_react.useState)(() => loadPosDraftCart(shopId, userId));
	const [qtyInputs, setQtyInputs] = (0, import_react.useState)(() => {
		const initial = loadPosDraftCart(shopId, userId);
		const map = {};
		for (const item of initial.items) map[item.productId] = baseQuantityToInputString(item.quantityBase, item.displayUnit);
		return map;
	});
	const [customerSearchInput, setCustomerSearchInput] = (0, import_react.useState)("");
	const [debouncedCustomerSearch, setDebouncedCustomerSearch] = (0, import_react.useState)("");
	const [previewResult, setPreviewResult] = (0, import_react.useState)(null);
	const [previewLoading, setPreviewLoading] = (0, import_react.useState)(false);
	const [previewError, setPreviewError] = (0, import_react.useState)(null);
	const [priceNotices, setPriceNotices] = (0, import_react.useState)([]);
	const [refreshTick, setRefreshTick] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		const loaded = loadPosDraftCart(shopId, userId);
		setCart(loaded);
		const map = {};
		for (const item of loaded.items) map[item.productId] = baseQuantityToInputString(item.quantityBase, item.displayUnit);
		setQtyInputs(map);
		setPreviewResult(null);
		setPreviewError(null);
		setPriceNotices([]);
	}, [shopId, userId]);
	(0, import_react.useEffect)(() => {
		if (!shopId || !userId) return;
		savePosDraftCart(shopId, userId, cart);
	}, [
		cart,
		shopId,
		userId
	]);
	(0, import_react.useEffect)(() => {
		const timer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 220);
		return () => window.clearTimeout(timer);
	}, [searchInput]);
	(0, import_react.useEffect)(() => {
		const timer = window.setTimeout(() => setDebouncedCustomerSearch(customerSearchInput.trim()), 220);
		return () => window.clearTimeout(timer);
	}, [customerSearchInput]);
	const catalogQueryKey = mode === "shop" ? "shop-pos-catalog" : "employee-pos-catalog";
	const catalogQuery = useQuery({
		queryKey: [
			catalogQueryKey,
			debouncedSearch,
			categoryFilter
		],
		queryFn: () => mode === "shop" ? shopApi.getPosCatalog({
			search: debouncedSearch || void 0,
			category: categoryFilter
		}) : employeeApi.getPosCatalog({
			search: debouncedSearch || void 0,
			category: categoryFilter
		}),
		enabled: posEnabled && canViewCatalog
	});
	const activeCounterRules = catalogQuery.data?.counterRules ?? counterRules;
	const canLookupCustomers = Boolean(posEnabled && canCreateSale && activeCounterRules.allowRegisteredCustomerAssociation && cart.customerMode === "REGISTERED");
	const customerSearchQuery = useQuery({
		queryKey: [
			"pos-customers",
			mode,
			shopId,
			debouncedCustomerSearch
		],
		queryFn: () => mode === "shop" ? shopApi.searchPosCustomers({
			search: debouncedCustomerSearch || void 0,
			limit: 15
		}) : employeeApi.searchPosCustomers({
			search: debouncedCustomerSearch || void 0,
			limit: 15
		}),
		enabled: canLookupCustomers && isOnline
	});
	const lineValidationErrors = (0, import_react.useMemo)(() => {
		const errors = {};
		for (const item of cart.items) {
			const rawText = qtyInputs[item.productId] ?? baseQuantityToInputString(item.quantityBase, item.displayUnit);
			const parsed = parseDecimalQuantityToBase(rawText, item.displayUnit);
			if (!parsed.ok) {
				errors[item.productId] = parsed.error;
				continue;
			}
			const stepError = validateLineQuantity(parsed.quantityBase, item, t);
			if (stepError) errors[item.productId] = stepError;
		}
		return errors;
	}, [
		cart.items,
		qtyInputs,
		t
	]);
	const parsedDiscount = (0, import_react.useMemo)(() => {
		if (cart.discountMode === "NONE") return {
			ok: true,
			mode: "NONE",
			value: 0
		};
		if (!activeCounterRules.allowDiscounts || !canApplyDiscount) return {
			ok: true,
			mode: "NONE",
			value: 0
		};
		const trimmed = cart.discountInputValue.trim();
		if (!trimmed) return {
			ok: true,
			mode: cart.discountMode,
			value: 0
		};
		if (cart.discountMode === "FIXED_PAISE") {
			const parsed = parseNonNegativeRupeesToPaise(trimmed);
			if (!parsed.ok) return {
				ok: false,
				error: parsed.error
			};
			return {
				ok: true,
				mode: "FIXED_PAISE",
				value: parsed.paise
			};
		}
		if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return {
			ok: false,
			error: t("shop:pos.counter.errors.invalidDiscountPercent")
		};
		const num = Number(trimmed);
		if (!Number.isFinite(num) || num < 0 || num > 100) return {
			ok: false,
			error: t("shop:pos.counter.errors.invalidDiscountPercent")
		};
		if (num > activeCounterRules.maxDiscountPercent) return {
			ok: false,
			error: t("shop:pos.counter.errors.discountExceedsCap", { percent: activeCounterRules.maxDiscountPercent })
		};
		return {
			ok: true,
			mode: "PERCENT",
			value: num
		};
	}, [
		activeCounterRules.allowDiscounts,
		activeCounterRules.maxDiscountPercent,
		canApplyDiscount,
		cart.discountInputValue,
		cart.discountMode,
		t
	]);
	const hasLineValidationErrors = Object.keys(lineValidationErrors).length > 0;
	const needsCustomerSelection = cart.customerMode === "REGISTERED" && !cart.customer;
	(0, import_react.useEffect)(() => {
		if (!posEnabled || !canCreateSale || cart.items.length === 0 || !isOnline || hasLineValidationErrors || !parsedDiscount.ok || needsCustomerSelection) {
			if (cart.items.length === 0) {
				setPreviewResult(null);
				setPreviewError(null);
			}
			return;
		}
		let cancelled = false;
		const timer = window.setTimeout(async () => {
			setPreviewLoading(true);
			setPreviewError(null);
			try {
				const requestPayload = {
					items: cart.items.map((item) => ({
						productId: item.productId,
						quantityBase: item.quantityBase,
						expectedUnitPricePaise: item.expectedUnitPricePaise,
						...item.expectedPriceRecordId ? { expectedPriceRecordId: item.expectedPriceRecordId } : {}
					})),
					customerMode: cart.customerMode,
					...cart.customerMode === "REGISTERED" && cart.customer ? { customerId: cart.customer._id } : {},
					...cart.customerMode === "WALK_IN" && cart.walkInLabel.trim() ? { walkInLabel: cart.walkInLabel.trim() } : {},
					discount: {
						mode: parsedDiscount.mode,
						value: parsedDiscount.value
					}
				};
				const result = mode === "shop" ? await shopApi.previewPosBilling(requestPayload) : await employeeApi.previewPosBilling(requestPayload);
				if (cancelled) return;
				setPreviewResult(result);
				if (result.hasPriceChanges && result.priceChangeNotices.length > 0) {
					setPriceNotices(result.priceChangeNotices);
					const updatedMap = new Map(result.items.map((line) => [line.productId, line]));
					setCart((prev) => ({
						...prev,
						items: prev.items.map((line) => {
							const latest = updatedMap.get(line.productId);
							if (!latest) return line;
							return {
								...line,
								pricingQuantityBase: latest.pricingQuantityBaseSnapshot,
								expectedUnitPricePaise: latest.unitPricePaiseSnapshot,
								expectedPriceRecordId: latest.priceRecordIdSnapshot
							};
						})
					}));
					queryClient.invalidateQueries({ queryKey: [catalogQueryKey] });
				}
			} catch (err) {
				if (cancelled) return;
				setPreviewError(err instanceof ApiClientError || err instanceof Error ? err.message : t("shop:pos.counter.errors.previewFailed"));
			} finally {
				if (!cancelled) setPreviewLoading(false);
			}
		}, 180);
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [
		canCreateSale,
		cart.customer,
		cart.customerMode,
		cart.items,
		cart.walkInLabel,
		catalogQueryKey,
		hasLineValidationErrors,
		isOnline,
		mode,
		needsCustomerSelection,
		parsedDiscount,
		posEnabled,
		queryClient,
		refreshTick,
		t
	]);
	const handleAddProduct = (item) => {
		if (!canCreateSale || item.sellingPricePaise === null) return;
		if (item.isSelectableForPos === false) return;
		setCart((prev) => {
			const existing = prev.items.find((line) => line.productId === item._id);
			if (existing) {
				const nextQty = existing.quantityBase + item.quantityStepBase;
				setQtyInputs((q) => ({
					...q,
					[item._id]: baseQuantityToInputString(nextQty, existing.displayUnit)
				}));
				return {
					...prev,
					items: prev.items.map((line) => line.productId === item._id ? {
						...line,
						quantityBase: nextQty,
						expectedUnitPricePaise: item.sellingPricePaise,
						expectedPriceRecordId: item.priceRecordId ?? null
					} : line)
				};
			}
			const initialQty = item.minimumQuantityBase;
			setQtyInputs((q) => ({
				...q,
				[item._id]: baseQuantityToInputString(initialQty, item.displayUnit)
			}));
			const newLine = {
				productId: item._id,
				productCode: item.productCode,
				name: item.name,
				category: item.category,
				baseUnit: item.baseUnit,
				displayUnit: item.displayUnit,
				pricingQuantityBase: item.pricingQuantityBase,
				minimumQuantityBase: item.minimumQuantityBase,
				quantityStepBase: item.quantityStepBase,
				quantityBase: initialQty,
				expectedUnitPricePaise: item.sellingPricePaise,
				expectedPriceRecordId: item.priceRecordId ?? null
			};
			return {
				...prev,
				items: [...prev.items, newLine]
			};
		});
	};
	const handleStepQuantity = (productId, deltaMultiplier) => {
		setCart((prev) => {
			const target = prev.items.find((l) => l.productId === productId);
			if (!target) return prev;
			const nextQty = target.quantityBase + deltaMultiplier * target.quantityStepBase;
			if (nextQty < target.minimumQuantityBase) return prev;
			setQtyInputs((q) => ({
				...q,
				[productId]: baseQuantityToInputString(nextQty, target.displayUnit)
			}));
			return {
				...prev,
				items: prev.items.map((line) => line.productId === productId ? {
					...line,
					quantityBase: nextQty
				} : line)
			};
		});
	};
	const handleQuantityInputChange = (line, rawValue) => {
		setQtyInputs((q) => ({
			...q,
			[line.productId]: rawValue
		}));
		const parsed = parseDecimalQuantityToBase(rawValue, line.displayUnit);
		if (!parsed.ok) return;
		if (validateLineQuantity(parsed.quantityBase, line, t) !== null) return;
		setCart((prev) => ({
			...prev,
			items: prev.items.map((item) => item.productId === line.productId ? {
				...item,
				quantityBase: parsed.quantityBase
			} : item)
		}));
	};
	const handleRemoveLine = (productId) => {
		setCart((prev) => ({
			...prev,
			items: prev.items.filter((item) => item.productId !== productId)
		}));
		setQtyInputs((prev) => {
			const next = { ...prev };
			delete next[productId];
			return next;
		});
	};
	const handleClearDraft = () => {
		clearPosDraftCart(shopId, userId);
		setCart(createEmptyPosDraftCart(shopId, userId));
		setQtyInputs({});
		setCustomerSearchInput("");
		setPreviewResult(null);
		setPreviewError(null);
		setPriceNotices([]);
	};
	const handleCustomerModeChange = (nextMode) => {
		setCart((prev) => ({
			...prev,
			customerMode: nextMode,
			...nextMode === "WALK_IN" ? { customer: null } : {}
		}));
	};
	const handleSelectCustomer = (customer) => {
		setCart((prev) => ({
			...prev,
			customerMode: "REGISTERED",
			customer
		}));
	};
	const handleDiscountModeChange = (nextMode) => {
		setCart((prev) => ({
			...prev,
			discountMode: nextMode,
			discountInputValue: nextMode === "NONE" ? "" : prev.discountInputValue
		}));
	};
	if (!posEnabled || !canViewCatalog) return null;
	const cartQtyMap = new Map(cart.items.map((item) => [item.productId, item]));
	const previewLineMap = new Map((previewResult?.items ?? []).map((item) => [item.productId, item]));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": t("shop:pos.counter.sectionAria"),
		className: "space-y-4 pb-20 lg:pb-0",
		children: [
			!isOnline && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				className: "rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, {
					className: "h-4 w-4 text-amber-700 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:pos.counter.offlineNotice") })]
			}),
			!canCreateSale && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700",
				children: t("shop:pos.counter.viewOnlyCatalogNotice")
			}),
			priceNotices.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				className: "rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
							className: "h-4 w-4 text-amber-700 shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: t("shop:pos.counter.priceChangedTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-amber-900",
							children: t("shop:pos.counter.priceChangedBody")
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setPriceNotices([]),
						className: "text-xs font-semibold text-amber-900 underline cursor-pointer shrink-0",
						children: t("shop:pos.counter.dismissBtn")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "list-disc pl-6 space-y-0.5 font-mono tabular-nums",
					children: priceNotices.map((notice) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
						notice.productName,
						":",
						" ",
						notice.previousUnitPricePaise !== null ? formatPaiseToInr(notice.previousUnitPricePaise) : "—",
						" ",
						"→ ",
						formatPaiseToInr(notice.currentUnitPricePaise)
					] }, notice.productId))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 gap-5 lg:grid-cols-12 items-start",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-bold text-slate-900",
								children: t("shop:pos.counter.catalogTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-slate-600",
								children: t("shop:pos.counter.catalogSubtitle")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => void catalogQuery.refetch(),
								disabled: catalogQuery.isFetching || !isOnline,
								className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
									className: `h-3.5 w-3.5 ${catalogQuery.isFetching ? "animate-spin" : ""}`,
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.refresh") })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
								className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "search",
								value: searchInput,
								onChange: (e) => setSearchInput(e.target.value),
								placeholder: t("shop:pos.counter.searchPlaceholder"),
								"aria-label": t("shop:pos.counter.searchPlaceholder"),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-1.5",
							role: "tablist",
							"aria-label": t("shop:pos.counter.categoryFilterAria"),
							children: PRODUCT_CATEGORIES$1.map((cat) => {
								const active = categoryFilter === cat;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									role: "tab",
									"aria-selected": active,
									onClick: () => setCategoryFilter(cat),
									className: `min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${active ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`,
									children: cat === "ALL" ? t("shop:catalog.products.allCategories") : t(`shop:catalog.products.categories.${cat}`)
								}, cat);
							})
						}),
						catalogQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:pos.counter.loadingCatalog") }),
						catalogQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "alert",
							className: "rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: catalogQuery.error instanceof Error ? catalogQuery.error.message : t("shop:pos.counter.catalogError") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => void catalogQuery.refetch(),
								className: "rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 cursor-pointer",
								children: t("common:actions.retry")
							})]
						}),
						catalogQuery.data && catalogQuery.data.items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							title: t("shop:pos.counter.emptyCatalogTitle"),
							description: t("shop:pos.counter.emptyCatalogDesc")
						}),
						catalogQuery.data && catalogQuery.data.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
							children: catalogQuery.data.items.map((item) => {
								const inCart = cartQtyMap.get(item._id);
								const hasPrice = item.sellingPricePaise !== null && item.isSelectableForPos !== false;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition ${inCart ? "border-teal-600 bg-teal-50/30" : "border-slate-200 bg-white"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-bold text-slate-900",
													children: item.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-mono text-[11px] text-slate-500",
													children: [
														item.productCode,
														" ·",
														" ",
														t(`shop:catalog.products.categories.${item.category}`)
													]
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-right shrink-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-mono text-sm font-bold text-slate-900 tabular-nums",
														children: item.sellingPricePaise !== null ? formatRatePerUnit(item.sellingPricePaise, item.baseUnit) : t("shop:pos.counter.rateMissing")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] text-slate-500 tabular-nums",
														children: [
															t("shop:pos.counter.minLabel"),
															" ",
															formatQuantityWithUnit(item.minimumQuantityBase, item.baseUnit, item.displayUnit)
														]
													})]
												})]
											}),
											inCart && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-semibold text-teal-800 tabular-nums",
												children: t("shop:pos.counter.inBillQty", { qty: formatQuantityWithUnit(inCart.quantityBase, inCart.baseUnit, inCart.displayUnit) })
											}),
											!hasPrice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-amber-800",
												children: t("shop:pos.counter.unpricedItemHint")
											})
										]
									}), canCreateSale && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: !hasPrice,
										onClick: () => handleAddProduct(item),
										className: `min-h-[44px] w-full rounded-xl px-3 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${hasPrice ? inCart ? "border border-teal-700 bg-white text-teal-800 hover:bg-teal-50" : "bg-teal-700 text-white hover:bg-teal-800" : "border border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inCart ? t("shop:pos.counter.addStepBtn", { step: formatQuantityWithUnit(item.quantityStepBase, item.baseUnit, item.displayUnit) }) : t("shop:pos.counter.addToBillBtn") })]
									})]
								}, item._id);
							})
						})
					]
				}), canCreateSale && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					ref: billPreviewSectionRef,
					id: "pos-bill-preview-section",
					className: "lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 lg:sticky lg:top-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-3 border-b border-slate-100 pb-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingCart, {
									className: "h-4 w-4 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-base font-bold text-slate-900",
									children: t("shop:pos.counter.billPreviewTitle")
								})]
							}), cart.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleClearDraft,
								className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:pos.counter.clearBillBtn") })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-semibold text-slate-800",
									children: t("shop:pos.counter.customerHeading")
								}), activeCounterRules.allowRegisteredCustomerAssociation ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => handleCustomerModeChange("WALK_IN"),
										className: `min-h-[34px] rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer ${cart.customerMode === "WALK_IN" ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700"}`,
										children: t("shop:pos.counter.walkInMode")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => handleCustomerModeChange("REGISTERED"),
										className: `min-h-[34px] rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer ${cart.customerMode === "REGISTERED" ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700"}`,
										children: t("shop:pos.counter.registeredMode")
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-slate-500",
									children: t("shop:pos.counter.walkInOnlyRule")
								})]
							}), cart.customerMode === "WALK_IN" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 80,
								value: cart.walkInLabel,
								onChange: (e) => setCart((prev) => ({
									...prev,
									walkInLabel: e.target.value
								})),
								placeholder: t("shop:pos.counter.walkInLabelPlaceholder"),
								"aria-label": t("shop:pos.counter.walkInLabelPlaceholder"),
								className: "w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-teal-700 focus:outline-none"
							}) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: cart.customer ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, {
											className: "h-4 w-4 text-teal-700 shrink-0",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "truncate",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-semibold text-slate-900 truncate",
												children: cart.customer.fullName
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-mono text-[11px] text-slate-500",
												children: [
													cart.customer.customerCode,
													" · ",
													cart.customer.mobile
												]
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setCart((prev) => ({
											...prev,
											customer: null
										})),
										"aria-label": t("shop:pos.counter.clearCustomerAria"),
										className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserX, {
											className: "h-3.5 w-3.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:pos.counter.changeCustomerBtn") })]
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
											className: "pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "search",
											value: customerSearchInput,
											onChange: (e) => setCustomerSearchInput(e.target.value),
											placeholder: t("shop:pos.counter.searchCustomerPlaceholder"),
											"aria-label": t("shop:pos.counter.searchCustomerPlaceholder"),
											className: "w-full min-h-[40px] rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-teal-700 focus:outline-none"
										})]
									}),
									customerSearchQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: t("shop:pos.counter.searchingCustomers")
									}),
									customerSearchQuery.data && customerSearchQuery.data.items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: t("shop:pos.counter.noMatchingCustomers")
									}),
									customerSearchQuery.data && customerSearchQuery.data.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100",
										children: customerSearchQuery.data.items.map((cust) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => handleSelectCustomer(cust),
											className: "w-full px-3 py-2 text-left text-xs hover:bg-teal-50/60 flex items-center justify-between gap-2 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-900",
												children: cust.fullName
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-[11px] text-slate-500 shrink-0",
												children: [
													cust.customerCode,
													" · ",
													cust.mobile
												]
											})]
										}, cust._id))
									})
								] })
							})]
						}),
						cart.items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-dashed border-slate-300 p-6 text-center space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-slate-700",
								children: t("shop:pos.counter.emptyCartTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("shop:pos.counter.emptyCartDesc")
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "divide-y divide-slate-100 rounded-xl border border-slate-200",
									children: cart.items.map((line) => {
										const lineErr = lineValidationErrors[line.productId];
										const previewLine = previewLineMap.get(line.productId);
										const unitRate = previewLine?.unitPricePaiseSnapshot ?? line.expectedUnitPricePaise;
										const canDecrement = line.quantityBase - line.quantityStepBase >= line.minimumQuantityBase;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "p-3 space-y-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-start justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "min-w-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-sm font-semibold text-slate-900 truncate",
															children: line.name
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "font-mono text-[11px] text-slate-500 tabular-nums",
															children: [
																formatRatePerUnit(unitRate, line.baseUnit),
																" ·",
																" ",
																t("shop:pos.counter.pricedPerUnit", { unit: formatPricingUnitLabel(line.baseUnit) })
															]
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center gap-2 shrink-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono text-sm font-bold text-slate-900 tabular-nums",
															children: previewLine ? formatPaiseToInr(previewLine.grossLineAmountPaise) : "—"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => handleRemoveLine(line.productId),
															"aria-label": t("shop:pos.counter.removeItemAria", { name: line.name }),
															className: "flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
																className: "h-4 w-4",
																"aria-hidden": "true"
															})
														})]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															disabled: !canDecrement,
															onClick: () => handleStepQuantity(line.productId, -1),
															"aria-label": t("shop:pos.counter.decreaseQtyAria", { name: line.name }),
															className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, {
																className: "h-4 w-4",
																"aria-hidden": "true"
															})
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex-1 flex items-center gap-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																inputMode: "decimal",
																value: qtyInputs[line.productId] ?? baseQuantityToInputString(line.quantityBase, line.displayUnit),
																onChange: (e) => handleQuantityInputChange(line, e.target.value),
																"aria-label": t("shop:pos.counter.qtyInputAria", {
																	name: line.name,
																	unit: line.displayUnit
																}),
																className: "w-full min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-center font-mono text-sm font-semibold tabular-nums focus:border-teal-700 focus:outline-none"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-xs font-semibold text-slate-600 shrink-0",
																children: t(`shop:catalog.products.displayUnits.${line.displayUnit}`)
															})]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => handleStepQuantity(line.productId, 1),
															"aria-label": t("shop:pos.counter.increaseQtyAria", { name: line.name }),
															className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
																className: "h-4 w-4",
																"aria-hidden": "true"
															})
														})
													]
												}),
												lineErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-red-700",
													role: "alert",
													children: lineErr
												})
											]
										}, line.productId);
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-semibold text-slate-800",
											children: t("shop:pos.counter.discountHeading")
										}), activeCounterRules.allowDiscounts && canApplyDiscount && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] text-slate-500 tabular-nums",
											children: t("shop:pos.counter.discountMaxHint", { percent: activeCounterRules.maxDiscountPercent })
										})]
									}), !activeCounterRules.allowDiscounts ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-600",
										children: t("shop:pos.counter.discountsDisabledByShop")
									}) : !canApplyDiscount ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-600",
										children: t("shop:pos.counter.discountsPermissionRestricted")
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-3 gap-1.5",
										children: [
											{
												value: "NONE",
												label: t("shop:pos.counter.discountNone")
											},
											{
												value: "FIXED_PAISE",
												label: t("shop:pos.counter.discountFixed")
											},
											{
												value: "PERCENT",
												label: t("shop:pos.counter.discountPercent")
											}
										].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => handleDiscountModeChange(opt.value),
											className: `min-h-[38px] rounded-xl border px-2 py-1 text-[11px] font-semibold cursor-pointer ${cart.discountMode === opt.value ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`,
											children: opt.label
										}, opt.value))
									}), cart.discountMode !== "NONE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										inputMode: "decimal",
										value: cart.discountInputValue,
										onChange: (e) => setCart((prev) => ({
											...prev,
											discountInputValue: e.target.value
										})),
										placeholder: cart.discountMode === "FIXED_PAISE" ? t("shop:pos.counter.discountFixedPlaceholder") : t("shop:pos.counter.discountPercentPlaceholder"),
										"aria-label": t("shop:pos.counter.discountValueAria"),
										className: "w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tabular-nums focus:border-teal-700 focus:outline-none"
									}), !parsedDiscount.ok && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-[11px] text-red-700",
										role: "alert",
										children: parsedDiscount.error
									})] })] })]
								}),
								previewError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									role: "alert",
									className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: previewError }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setRefreshTick((v) => v + 1),
										className: "rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 cursor-pointer shrink-0",
										children: t("common:actions.retry")
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-600",
												children: t("shop:pos.counter.subtotalLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-semibold text-slate-900 tabular-nums",
												children: previewResult ? formatPaiseToInr(previewResult.subtotalPaise) : "—"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-600",
												children: t("shop:pos.counter.discountLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-semibold text-slate-900 tabular-nums",
												children: previewResult ? `- ${formatPaiseToInr(previewResult.discount.appliedDiscountPaise)}` : "—"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "border-t border-slate-200 pt-2 flex items-center justify-between gap-2 text-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-bold text-slate-900",
												children: t("shop:pos.counter.totalPayableLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-lg font-bold text-teal-800 tabular-nums",
												children: previewLoading ? t("shop:pos.counter.calculatingShort") : previewResult ? formatPaiseToInr(previewResult.totalPayablePaise) : "—"
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-center justify-between gap-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: previewLoading || !isOnline,
										onClick: () => setRefreshTick((v) => v + 1),
										className: "min-h-[44px] w-full rounded-xl border border-teal-700 bg-white px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
											className: `h-3.5 w-3.5 ${previewLoading ? "animate-spin" : ""}`,
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:pos.counter.refreshPreviewBtn") })]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-slate-500",
									children: t("shop:pos.counter.previewOnlyDisclaimer")
								})
							]
						})
					]
				})]
			}),
			canCreateSale && cart.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white px-4 py-2.5 shadow-sm lg:hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-2xl items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-600 tabular-nums",
							children: t("shop:pos.counter.mobileBarItems", { count: cart.items.length })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-sm font-bold text-slate-900 tabular-nums",
							children: previewResult ? formatPaiseToInr(previewResult.totalPayablePaise) : t("shop:pos.counter.calculatingShort")
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => billPreviewSectionRef.current?.scrollIntoView({ behavior: "smooth" }),
						className: "min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 shrink-0 cursor-pointer",
						children: t("shop:pos.counter.viewBillBtn")
					})]
				})
			})
		]
	});
}
// src/features/pos/PosFoundationPage.tsx
var PRODUCT_CATEGORIES = [
	"ALL",
	"MILK",
	"CURD",
	"PANEER",
	"GHEE",
	"BUTTERMILK",
	"OTHER"
];
function PosFoundationPage({ mode }) {
	const { t } = useTranslation([
		"shop",
		"employee",
		"common"
	]);
	if (mode === "shop") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopPosFoundationView, { t });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmployeePosFoundationView, { t });
}
function ShopPosFoundationView({ t }) {
	const { user, shop } = useAuth();
	const query = useQuery({
		queryKey: ["shop-pos-foundation"],
		queryFn: () => shopApi.getPosFoundation()
	});
	const data = query.data;
	const scopedShopId = shop?._id ?? user?.shopId ?? "";
	const scopedUserId = user?._id ?? "";
	const isPlatformEntitled = data ? data.entitled !== false : true;
	const entitlementStatus = data?.entitlementStatus ?? (isPlatformEntitled ? "ACTIVE" : "NOT_ENTITLED");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		title: t("shop:pos.pageTitle"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-6",
			children: [
				query.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:pos.loadingLabel") }),
				query.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					role: "alert",
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
					children: query.error instanceof Error ? query.error.message : t("shop:pos.loadError")
				}),
				data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-start justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "max-w-2xl",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 text-teal-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingCart, {
										className: "h-5 w-5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-lg font-bold text-slate-900",
										children: t("shop:pos.shopHeading")
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm text-slate-600",
									children: t("shop:pos.shopSubtitle")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/shop/settings",
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:pos.configureSettingsBtn") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
										className: "h-3.5 w-3.5",
										"aria-hidden": "true"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/shop/employees",
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
										className: "h-3.5 w-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:pos.manageStaffBtn") })]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 flex flex-wrap items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2.5",
								children: [data.posEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
									className: "h-4 w-4 text-emerald-700 shrink-0 mt-0.5",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
									className: "h-4 w-4 text-amber-700 shrink-0 mt-0.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: !isPlatformEntitled ? t("shop:pos.entitlement.blockedNotice", {
										status: t(`shop:modules.statuses.${entitlementStatus}`),
										reason: data.blockingReason || t("shop:pos.entitlement.defaultBlockedReason")
									}) : !data.featureEnabled ? t("shop:pos.platformGateClosedNotice") : !data.shopPosEnabled ? t("shop:pos.shopOptInDisabledNotice") : t("shop:pos.foundationReadyNotice") }), data.upcomingEntitlement && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-sky-800",
										children: t("shop:pos.entitlement.upcomingNotice", { date: formatIstDate(data.upcomingEntitlement.effectiveFrom) })
									})]
								})]
							}), !isPlatformEntitled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/shop/subscription",
								className: "inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1 text-[11px] font-semibold text-slate-900 hover:bg-slate-100 whitespace-nowrap",
								children: t("shop:pos.entitlement.viewSubscriptionLink")
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 bg-white p-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: t("shop:pos.cards.platformGate")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `mt-2 text-base font-bold ${isPlatformEntitled && data.featureEnabled ? "text-emerald-700" : "text-amber-800"}`,
										children: !isPlatformEntitled ? t(`shop:modules.statuses.${entitlementStatus}`) : data.featureEnabled ? t("shop:pos.statusEnabled") : t("shop:pos.statusPaused")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-[11px] text-slate-600",
										children: [t("shop:pos.entitlement.platformModuleLine", { status: t(`shop:modules.statuses.${entitlementStatus}`) }), data.expiresAt ? ` · ${t("shop:pos.entitlement.expiresShort", { date: formatIstDate(data.expiresAt) })}` : ""]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-0.5 font-mono text-[11px] text-slate-500",
										children: ["ENABLE_POS_SALES=", String(data.featureEnabled)]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 bg-white p-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: t("shop:pos.cards.shopOptIn")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `mt-2 text-base font-bold ${data.shopPosEnabled ? "text-emerald-700" : "text-slate-700"}`,
										children: data.shopPosEnabled ? t("shop:pos.statusEnabled") : t("shop:pos.statusDisabled")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-[11px] text-slate-500",
										children: [
											t("shop:pos.cards.effectivePrefix"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-slate-800",
												children: data.posEnabled ? t("shop:pos.statusActive") : t("shop:pos.statusLocked")
											})
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/shop/products",
								className: "rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: t("shop:pos.cards.catalogReadiness")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums",
										children: [
											data.catalogReadiness.pricedTodayCount,
											" /",
											" ",
											data.catalogReadiness.activeProductsCount
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-600 tabular-nums",
										children: t("shop:pos.cards.catalogSub", {
											unpriced: data.catalogReadiness.unpricedTodayCount,
											date: data.catalogReadiness.todayDate
										})
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/shop/employees",
								className: "rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: t("shop:pos.cards.teamReadiness")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-2 font-mono text-2xl font-bold text-teal-700 tabular-nums",
										children: [
											data.teamReadiness.posEnabledEmployeesCount,
											" /",
											" ",
											data.teamReadiness.totalActiveEmployees
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-600",
										children: t("shop:pos.cards.teamSub")
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-5 lg:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("shop:pos.rulesHeading")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/shop/settings",
									className: "text-xs font-semibold text-teal-700 hover:underline",
									children: t("shop:pos.editRulesLink")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
								className: "divide-y divide-slate-100 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-2.5 flex items-center justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-600",
											children: t("shop:pos.rules.receiptPrefix")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "font-mono font-semibold text-slate-900",
											children: data.posSettings.defaultReceiptPrefix
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-2.5 flex items-center justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-600",
											children: t("shop:pos.rules.allowDiscounts")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "font-semibold text-slate-900 tabular-nums",
											children: data.posSettings.allowDiscounts ? t("shop:pos.rules.discountsAllowedWithCap", { percent: data.posSettings.maxDiscountPercent }) : t("shop:pos.statusDisabled")
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-2.5 flex items-center justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-600",
											children: t("shop:pos.rules.customerAssociation")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "font-semibold text-slate-900",
											children: data.posSettings.allowRegisteredCustomerAssociation ? t("shop:pos.statusEnabled") : t("shop:pos.statusDisabled")
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-2.5 flex items-center justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-600",
											children: t("shop:pos.rules.walkInCredit")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "font-semibold text-slate-900",
											children: data.posSettings.allowWalkInCredit ? t("shop:pos.statusEnabled") : t("shop:pos.statusDisabled")
										})]
									}),
									data.posSettings.posNotes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "pt-2.5 space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-600",
											children: t("shop:pos.rules.counterNotes")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "text-slate-800",
											children: data.posSettings.posNotes
										})]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
										className: "h-4 w-4 text-teal-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-semibold text-slate-900",
										children: t("shop:pos.isolationHeading")
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-600",
									children: t("shop:pos.isolationDesc")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
									className: "space-y-2 text-xs text-slate-700",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "flex items-center justify-between border-b border-slate-100 pb-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:pos.isolation.subscriptions") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-emerald-700",
												children: t("shop:pos.isolatedTag")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "flex items-center justify-between border-b border-slate-100 pb-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:pos.isolation.invoices") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-emerald-700",
												children: t("shop:pos.isolatedTag")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "flex items-center justify-between border-b border-slate-100 pb-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:pos.isolation.ledger") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-emerald-700",
												children: t("shop:pos.isolatedTag")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:pos.isolation.deliveries") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-emerald-700",
												children: t("shop:pos.isolatedTag")
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-t border-slate-100 pt-3 space-y-1.5 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold text-slate-800",
											children: t("shop:pos.architectureSummaryTitle")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-mono text-[11px] text-slate-600",
											children: [
												t("shop:pos.statusesLine"),
												":",
												" ",
												data.lifecycle.saleStatuses.join(", ")
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-mono text-[11px] text-slate-600",
											children: [
												t("shop:pos.paymentMethodsLine"),
												":",
												" ",
												data.lifecycle.paymentMethods.join(", ")
											]
										})
									]
								})
							]
						})]
					}),
					data.posEnabled && scopedShopId && scopedUserId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PosCounterBillingPanel, {
						mode: "shop",
						shopId: scopedShopId,
						userId: scopedUserId,
						posEnabled: data.posEnabled,
						canViewCatalog: true,
						canCreateSale: true,
						canApplyDiscount: true,
						counterRules: {
							allowDiscounts: data.posSettings.allowDiscounts,
							maxDiscountPercent: data.posSettings.maxDiscountPercent,
							allowRegisteredCustomerAssociation: data.posSettings.allowRegisteredCustomerAssociation,
							allowWalkInCredit: data.posSettings.allowWalkInCredit,
							defaultReceiptPrefix: data.posSettings.defaultReceiptPrefix
						}
					})
				] })
			]
		})
	});
}
function EmployeePosFoundationView({ t }) {
	const { user } = useAuth();
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [categoryFilter, setCategoryFilter] = (0, import_react.useState)("ALL");
	(0, import_react.useEffect)(() => {
		const timer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
		return () => window.clearTimeout(timer);
	}, [searchInput]);
	const foundationQuery = useQuery({
		queryKey: ["employee-pos-foundation"],
		queryFn: () => employeeApi.getPosFoundation()
	});
	const foundation = foundationQuery.data;
	const canQueryCatalog = Boolean(foundation?.posEnabled && foundation?.permissions.canViewPosCatalog);
	const canInteractiveCounter = Boolean(canQueryCatalog && foundation?.permissions.canCreatePosSale);
	const catalogQuery = useQuery({
		queryKey: [
			"employee-pos-catalog",
			debouncedSearch,
			categoryFilter
		],
		queryFn: () => employeeApi.getPosCatalog({
			search: debouncedSearch || void 0,
			category: categoryFilter
		}),
		enabled: canQueryCatalog && !canInteractiveCounter
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		title: t("employee:pos.pageTitle"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				foundationQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("employee:pos.loadingLabel") }),
				foundationQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					role: "alert",
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
					children: foundationQuery.error instanceof Error ? foundationQuery.error.message : t("employee:pos.loadError")
				}),
				foundation && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-start justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 text-teal-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingCart, {
										className: "h-5 w-5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-base font-bold text-slate-900",
										children: t("employee:pos.heading")
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs text-slate-600",
									children: t("employee:pos.subtitle")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-xs font-semibold text-slate-600",
									children: [
										foundation.employeeCode,
										" ·",
										" ",
										t(`employee:responsibilities.${foundation.operationalResponsibility}`)
									]
								})]
							}),
							!foundation.posEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
									className: "h-4 w-4 text-amber-700 shrink-0 mt-0.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold",
									children: foundation.entitled === false ? t("employee:pos.entitlement.blockedTitle", { status: t(`employee:modules.statuses.${foundation.entitlementStatus ?? "NOT_ENTITLED"}`) }) : !foundation.featureEnabled ? t("employee:pos.gatePlatformClosedTitle") : t("employee:pos.gateShopDisabledTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 opacity-90",
									children: foundation.entitled === false ? foundation.blockingReason || t("employee:pos.entitlement.blockedBody") : !foundation.featureEnabled ? t("employee:pos.gatePlatformClosedBody") : t("employee:pos.gateShopDisabledBody")
								})] })]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950 flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
									className: "h-4 w-4 text-emerald-700 shrink-0 mt-0.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("employee:pos.gateActiveNotice") })]
							}),
							!foundation.operationsAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-amber-800",
								children: t("employee:pos.readOnlySubscription")
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-4 lg:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: t("employee:pos.permissionsHeading")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "divide-y divide-slate-100 text-xs",
								children: ["canHandlePosSales", ...POS_PERMISSION_KEYS].map((key) => {
									const allowed = foundation.permissions[key];
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "py-2 flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-700",
											children: t(`employee:pos.perms.${key}`)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: allowed ? "text-emerald-700" : "text-slate-500",
											children: allowed ? t("employee:profile.allowed") : t("employee:profile.restricted")
										})]
									}, key);
								})
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("employee:pos.counterRulesHeading")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
									className: "divide-y divide-slate-100 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "py-2 flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-600",
												children: t("employee:pos.rules.receiptPrefix")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-mono font-semibold text-slate-900",
												children: foundation.counterRules.defaultReceiptPrefix
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "py-2 flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-600",
												children: t("employee:pos.rules.discounts")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-900 tabular-nums",
												children: foundation.counterRules.allowDiscounts ? t("employee:pos.rules.discountsWithMax", { percent: foundation.counterRules.maxDiscountPercent }) : t("employee:profile.disabled")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "py-2 flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-600",
												children: t("employee:pos.rules.customerAssociation")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-900",
												children: foundation.counterRules.allowRegisteredCustomerAssociation ? t("employee:profile.enabled") : t("employee:profile.disabled")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "py-2 flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-600",
												children: t("employee:pos.rules.walkInCredit")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-900",
												children: foundation.counterRules.allowWalkInCredit ? t("employee:profile.enabled") : t("employee:profile.disabled")
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "border-t border-slate-100 pt-2.5 text-xs text-slate-500",
									children: t("employee:pos.safeguardsNote")
								})
							]
						})]
					}),
					canInteractiveCounter && user?._id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PosCounterBillingPanel, {
						mode: "employee",
						shopId: foundation.shopId,
						userId: user._id,
						posEnabled: foundation.posEnabled,
						canViewCatalog: foundation.permissions.canViewPosCatalog,
						canCreateSale: foundation.permissions.canCreatePosSale,
						canApplyDiscount: foundation.permissions.canApplyPosDiscount,
						counterRules: foundation.counterRules
					}) : canQueryCatalog && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900",
									children: t("employee:pos.catalogHeading")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-xs text-slate-500",
									children: t("employee:pos.catalogSubtitle")
								})] })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "search",
										value: searchInput,
										onChange: (e) => setSearchInput(e.target.value),
										placeholder: t("employee:pos.searchCatalogPlaceholder"),
										className: "w-full min-h-[44px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									"aria-label": t("employee:pos.filterCategoryAria"),
									value: categoryFilter,
									onChange: (e) => setCategoryFilter(e.target.value),
									className: "min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
									children: PRODUCT_CATEGORIES.map((cat) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: cat,
										children: cat === "ALL" ? t("employee:pos.allCategories") : cat
									}, cat))
								})]
							}),
							catalogQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("employee:pos.loadingCatalogLabel") }),
							catalogQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
								children: catalogQuery.error instanceof Error ? catalogQuery.error.message : t("employee:pos.catalogError")
							}),
							catalogQuery.data && catalogQuery.data.items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
								title: t("employee:pos.emptyCatalogTitle"),
								description: t("employee:pos.emptyCatalogDesc")
							}),
							catalogQuery.data && catalogQuery.data.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "overflow-x-auto rounded-xl border border-slate-200",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "min-w-full divide-y divide-slate-200 text-left text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "bg-slate-50 text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("employee:pos.colCode")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("employee:pos.colProduct")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("employee:pos.colCategory")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold",
												children: t("employee:pos.colPricingUnit")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3.5 py-2.5 font-semibold text-right",
												children: t("employee:pos.colStandardRate")
											})
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: catalogQuery.data.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5 font-mono text-slate-600",
												children: item.productCode
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5 font-medium text-slate-900",
												children: item.name
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5 text-slate-600",
												children: item.category
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5 font-mono tabular-nums text-slate-700",
												children: formatQuantityWithUnit(item.pricingQuantityBase, item.baseUnit, item.displayUnit)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900",
												children: item.sellingPricePaise !== null ? formatPaiseToInr(item.sellingPricePaise) : t("employee:pos.rateMissing")
											})
										] }, item._id))
									})]
								})
							})
						]
					})
				] })
			]
		})
	});
}
export { PosFoundationPage };
