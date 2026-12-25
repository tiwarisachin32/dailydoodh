import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { cn as require_react, f as TriangleAlert, qt as Calendar, t as X } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as customerSubscriptionApi } from "./customerSubscriptionApi-BCqvUk2F.js";
import { C as getTodayIstIsoDate, D as parseRupeesInputToPaise, T as parseDecimalQuantityToBase, _ as formatRatePerUnit, g as formatQuantityWithUnit, h as formatPricingUnitLabel, p as formatPaiseToInr } from "./formatters-CO7nw2SC.js";
import { o as isHybridEntitled, s as isModuleEntitled } from "./moduleEntitlements-DSASNzZU.js";
import { i as formatPaiseForInput, n as computeLiveSubscriptionEstimate, r as formatBaseQuantityForInput } from "./CustomerFormModal-W9Tk22XQ.js";
// src/features/shop/SubscriptionFormModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var WEEKDAY_OPTIONS = [
	{
		value: "MONDAY",
		shortKey: "MON"
	},
	{
		value: "TUESDAY",
		shortKey: "TUE"
	},
	{
		value: "WEDNESDAY",
		shortKey: "WED"
	},
	{
		value: "THURSDAY",
		shortKey: "THU"
	},
	{
		value: "FRIDAY",
		shortKey: "FRI"
	},
	{
		value: "SATURDAY",
		shortKey: "SAT"
	},
	{
		value: "SUNDAY",
		shortKey: "SUN"
	}
];
function SubscriptionFormModal({ customerId, customerName, customerPreferredShift, products, productsLoading = false, productsError = null, onRetryProducts, subscription, onClose }) {
	const { t } = useTranslation(["shop", "common"]);
	const { moduleEntitlements } = useAuth();
	const isEdit = Boolean(subscription);
	const queryClient = useQueryClient();
	const todayIst = getTodayIstIsoDate();
	const canHomeDelivery = isModuleEntitled(moduleEntitlements, "DELIVERY");
	const canStorePickup = isModuleEntitled(moduleEntitlements, "PICKUP");
	const canHybrid = isHybridEntitled(moduleEntitlements);
	const selectableProducts = (0, import_react.useMemo)(() => {
		if (isEdit && subscription?.product) return products.some((p) => p._id === subscription.productId) ? products : [subscription.product, ...products];
		return products.filter((p) => p.status === "ACTIVE" && p.availableForSubscriptions !== false);
	}, [
		isEdit,
		products,
		subscription
	]);
	const initialProduct = (0, import_react.useMemo)(() => selectableProducts.find((p) => p._id === subscription?.productId) ?? selectableProducts[0] ?? null, [selectableProducts, subscription?.productId]);
	const currentRev = subscription?.currentRevision;
	const [productId, setProductId] = (0, import_react.useState)(initialProduct?._id ?? "");
	const selectedProduct = selectableProducts.find((p) => p._id === productId) ?? initialProduct;
	const [quantityInput, setQuantityInput] = (0, import_react.useState)(() => {
		if (currentRev && initialProduct) return formatBaseQuantityForInput(currentRev.quantityBase, initialProduct.displayUnit);
		if (initialProduct) return formatBaseQuantityForInput(initialProduct.minimumQuantityBase, initialProduct.displayUnit);
		return "";
	});
	const [frequency, setFrequency] = (0, import_react.useState)(currentRev?.frequency ?? "DAILY");
	const [selectedWeekdays, setSelectedWeekdays] = (0, import_react.useState)(currentRev?.selectedWeekdays ?? [
		"MONDAY",
		"WEDNESDAY",
		"FRIDAY"
	]);
	const [intervalDaysInput, setIntervalDaysInput] = (0, import_react.useState)(currentRev?.intervalDays ? String(currentRev.intervalDays) : "3");
	const [deliveryShift, setDeliveryShift] = (0, import_react.useState)(currentRev?.deliveryShift ?? subscription?.deliveryShift ?? (customerPreferredShift === "EVENING" ? "EVENING" : "MORNING"));
	const defaultCreateMode = canHomeDelivery ? "HOME_DELIVERY" : canStorePickup ? "STORE_PICKUP" : "HOME_DELIVERY";
	const initialFulfilmentMode = currentRev?.fulfilmentMode ?? subscription?.fulfilmentMode ?? defaultCreateMode;
	const [fulfilmentMode, setFulfilmentMode] = (0, import_react.useState)(initialFulfilmentMode);
	const initialHybrid = currentRev?.hybridFulfilmentSchedule ?? subscription?.hybridFulfilmentSchedule;
	const [hybridDefaultMode, setHybridDefaultMode] = (0, import_react.useState)(initialHybrid?.defaultMode ?? "HOME_DELIVERY");
	const [hybridMorningDefault, setHybridMorningDefault] = (0, import_react.useState)(initialHybrid?.shiftDefaults?.MORNING ?? "");
	const [hybridEveningDefault, setHybridEveningDefault] = (0, import_react.useState)(initialHybrid?.shiftDefaults?.EVENING ?? "");
	const [hybridWeekdayModes, setHybridWeekdayModes] = (0, import_react.useState)(initialHybrid?.weekdayModes ?? {
		SATURDAY: "STORE_PICKUP",
		SUNDAY: "STORE_PICKUP"
	});
	const [showSchedulePreview, setShowSchedulePreview] = (0, import_react.useState)(false);
	const [previewLoading, setPreviewLoading] = (0, import_react.useState)(false);
	const [previewError, setPreviewError] = (0, import_react.useState)(null);
	const [schedulePreview, setSchedulePreview] = (0, import_react.useState)(null);
	const builtHybridSchedule = (0, import_react.useMemo)(() => {
		if (fulfilmentMode !== "HYBRID") return null;
		const shiftDefaults = {};
		if (hybridMorningDefault) shiftDefaults.MORNING = hybridMorningDefault;
		if (hybridEveningDefault) shiftDefaults.EVENING = hybridEveningDefault;
		const weekdayModes = {};
		for (const [day, mode] of Object.entries(hybridWeekdayModes)) if (mode === "HOME_DELIVERY" || mode === "STORE_PICKUP") weekdayModes[day] = mode;
		return {
			defaultMode: hybridDefaultMode,
			...Object.keys(shiftDefaults).length > 0 ? { shiftDefaults } : {},
			...Object.keys(weekdayModes).length > 0 ? { weekdayModes } : {}
		};
	}, [
		fulfilmentMode,
		hybridDefaultMode,
		hybridEveningDefault,
		hybridMorningDefault,
		hybridWeekdayModes
	]);
	const toggleHybridWeekdayMode = (day) => {
		setHybridWeekdayModes((prev) => {
			const next = (prev[day] ?? hybridDefaultMode) === "HOME_DELIVERY" ? "STORE_PICKUP" : "HOME_DELIVERY";
			return {
				...prev,
				[day]: next
			};
		});
	};
	const [pricingMode, setPricingMode] = (0, import_react.useState)(currentRev?.pricingMode ?? "STANDARD_RATE");
	const [fixedPriceRupees, setFixedPriceRupees] = (0, import_react.useState)(() => currentRev?.fixedPricePaise ? formatPaiseForInput(currentRev.fixedPricePaise) : initialProduct?.currentRate?.pricePaise ? formatPaiseForInput(initialProduct.currentRate.pricePaise) : "");
	const [effectiveDate, setEffectiveDate] = (0, import_react.useState)(todayIst);
	const [endDateExclusive, setEndDateExclusive] = (0, import_react.useState)(currentRev?.effectiveToDateExclusive ?? "");
	const [recurrenceAnchorDate, setRecurrenceAnchorDate] = (0, import_react.useState)(currentRev?.recurrenceAnchorDate ?? todayIst);
	const [notes, setNotes] = (0, import_react.useState)(currentRev?.notes ?? "");
	(0, import_react.useEffect)(() => {
		if (!showSchedulePreview) return;
		if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate.trim())) return;
		if (frequency === "SELECTED_WEEKDAYS" && selectedWeekdays.length === 0) return;
		let cancelled = false;
		const timer = window.setTimeout(() => {
			setPreviewLoading(true);
			setPreviewError(null);
			const parsedInterval = frequency === "EVERY_N_DAYS" ? Math.max(2, Math.min(90, Number.parseInt(intervalDaysInput, 10) || 3)) : null;
			customerSubscriptionApi.previewFulfilmentSchedule(customerId, {
				subscriptionId: subscription?._id ?? null,
				productId: selectedProduct?._id ?? null,
				frequency,
				selectedWeekdays: frequency === "SELECTED_WEEKDAYS" ? selectedWeekdays : [],
				intervalDays: parsedInterval,
				recurrenceAnchorDate: isEdit ? recurrenceAnchorDate : effectiveDate.trim(),
				deliveryShift,
				fulfilmentMode,
				hybridFulfilmentSchedule: builtHybridSchedule,
				startDate: effectiveDate.trim(),
				endDateExclusive: endDateExclusive.trim() || null,
				days: 14
			}).then((data) => {
				if (!cancelled) {
					setSchedulePreview(data);
					setPreviewError(null);
				}
			}).catch((err) => {
				if (!cancelled) {
					setSchedulePreview(null);
					setPreviewError(err instanceof ApiClientError ? err.message : t("shop:subscriptions.fulfilment.previewError"));
				}
			}).finally(() => {
				if (!cancelled) setPreviewLoading(false);
			});
		}, 220);
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [
		builtHybridSchedule,
		customerId,
		deliveryShift,
		effectiveDate,
		endDateExclusive,
		frequency,
		fulfilmentMode,
		intervalDaysInput,
		isEdit,
		recurrenceAnchorDate,
		selectedProduct?._id,
		selectedWeekdays,
		showSchedulePreview,
		subscription?._id,
		t
	]);
	const [changeReason, setChangeReason] = (0, import_react.useState)(() => isEdit ? t("shop:subscriptions.formModal.defaultReasons.edit") : t("shop:subscriptions.formModal.defaultReasons.create"));
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (isEdit) return;
		if (selectableProducts.length === 0) return;
		const currentStillValid = selectableProducts.some((p) => p._id === productId);
		if (!productId || !currentStillValid) {
			const nextProd = selectableProducts[0];
			setProductId(nextProd._id);
			setQuantityInput(formatBaseQuantityForInput(nextProd.minimumQuantityBase, nextProd.displayUnit));
			if (nextProd.currentRate?.pricePaise && !fixedPriceRupees.trim()) setFixedPriceRupees(formatPaiseForInput(nextProd.currentRate.pricePaise));
		}
	}, [
		fixedPriceRupees,
		isEdit,
		productId,
		selectableProducts
	]);
	(0, import_react.useEffect)(() => {
		if (pricingMode === "CUSTOMER_FIXED_RATE" && fixedPriceRupees.trim() === "" && selectedProduct?.currentRate?.pricePaise) setFixedPriceRupees(formatPaiseForInput(selectedProduct.currentRate.pricePaise));
	}, [
		fixedPriceRupees,
		pricingMode,
		selectedProduct
	]);
	const parsedQty = (0, import_react.useMemo)(() => {
		if (!selectedProduct) return {
			ok: false,
			error: t("shop:subscriptions.formModal.validation.selectActiveProduct")
		};
		const parsed = parseDecimalQuantityToBase(quantityInput, selectedProduct.displayUnit);
		if (!parsed.ok) return parsed;
		if (parsed.quantityBase < selectedProduct.minimumQuantityBase) return {
			ok: false,
			error: t("shop:subscriptions.formModal.validation.minQuantity", { min: formatQuantityWithUnit(selectedProduct.minimumQuantityBase, selectedProduct.baseUnit, selectedProduct.displayUnit) })
		};
		if ((parsed.quantityBase - selectedProduct.minimumQuantityBase) % selectedProduct.quantityStepBase !== 0) return {
			ok: false,
			error: t("shop:subscriptions.formModal.validation.stepQuantity", {
				step: formatQuantityWithUnit(selectedProduct.quantityStepBase, selectedProduct.baseUnit, selectedProduct.displayUnit),
				min: formatQuantityWithUnit(selectedProduct.minimumQuantityBase, selectedProduct.baseUnit, selectedProduct.displayUnit)
			})
		};
		return parsed;
	}, [
		quantityInput,
		selectedProduct,
		t
	]);
	const parsedFixedPrice = (0, import_react.useMemo)(() => {
		if (pricingMode !== "CUSTOMER_FIXED_RATE") return {
			ok: true,
			pricePaise: null
		};
		return parseRupeesInputToPaise(fixedPriceRupees);
	}, [fixedPriceRupees, pricingMode]);
	const intervalDays = (0, import_react.useMemo)(() => {
		const num = Number(intervalDaysInput);
		return Number.isInteger(num) ? num : null;
	}, [intervalDaysInput]);
	const targetPreviewMonth = /^\d{4}-\d{2}-\d{2}$/.test(effectiveDate) ? effectiveDate.slice(0, 7) : todayIst.slice(0, 7);
	const liveEstimate = (0, import_react.useMemo)(() => computeLiveSubscriptionEstimate({
		month: targetPreviewMonth,
		product: selectedProduct,
		quantityBase: parsedQty.ok ? parsedQty.quantityBase : null,
		frequency,
		selectedWeekdays,
		intervalDays,
		startDate: effectiveDate,
		endDateExclusive: endDateExclusive || null,
		recurrenceAnchorDate: isEdit ? recurrenceAnchorDate : effectiveDate,
		pricingMode,
		fixedPricePaise: parsedFixedPrice.ok ? parsedFixedPrice.pricePaise : null
	}), [
		effectiveDate,
		endDateExclusive,
		frequency,
		intervalDays,
		isEdit,
		parsedFixedPrice,
		parsedQty,
		pricingMode,
		recurrenceAnchorDate,
		selectedProduct,
		selectedWeekdays,
		targetPreviewMonth
	]);
	const mutation = useMutation({
		mutationFn: async () => {
			if (!selectedProduct) throw new Error(t("shop:subscriptions.formModal.validation.selectActiveProduct"));
			if (!parsedQty.ok) throw new Error(parsedQty.error);
			if (!parsedFixedPrice.ok) throw new Error(parsedFixedPrice.error);
			if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate.trim())) throw new Error(t("shop:subscriptions.formModal.validation.validStartDate"));
			const trimmedEnd = endDateExclusive.trim();
			if (trimmedEnd) {
				if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedEnd)) throw new Error(t("shop:subscriptions.formModal.validation.validEndDate"));
				if (trimmedEnd <= effectiveDate.trim()) throw new Error(t("shop:subscriptions.formModal.validation.endDateAfterStart"));
			}
			if (frequency === "SELECTED_WEEKDAYS" && selectedWeekdays.length === 0) throw new Error(t("shop:subscriptions.formModal.validation.selectWeekday"));
			if (frequency === "EVERY_N_DAYS" && (!intervalDays || intervalDays < 2 || intervalDays > 90)) throw new Error(t("shop:subscriptions.formModal.validation.intervalDaysRange"));
			if (isEdit && subscription) return customerSubscriptionApi.update(subscription._id, {
				effectiveFromDate: effectiveDate.trim(),
				endDateExclusive: trimmedEnd || null,
				quantityBase: parsedQty.quantityBase,
				frequency,
				selectedWeekdays: frequency === "SELECTED_WEEKDAYS" ? selectedWeekdays : [],
				intervalDays: frequency === "EVERY_N_DAYS" ? intervalDays : null,
				recurrenceAnchorDate: recurrenceAnchorDate || effectiveDate.trim(),
				deliveryShift,
				...fulfilmentMode !== initialFulfilmentMode || fulfilmentMode === "HYBRID" ? {
					fulfilmentMode,
					hybridFulfilmentSchedule: builtHybridSchedule
				} : {},
				pricingMode,
				fixedPricePaise: pricingMode === "CUSTOMER_FIXED_RATE" ? parsedFixedPrice.pricePaise : null,
				notes: notes.trim() || null,
				changeReason: changeReason.trim() || t("shop:subscriptions.formModal.defaultReasons.submitEditFallback"),
				expectedVersion: subscription.version
			});
			return customerSubscriptionApi.createForCustomer(customerId, {
				productId: selectedProduct._id,
				quantityBase: parsedQty.quantityBase,
				frequency,
				selectedWeekdays: frequency === "SELECTED_WEEKDAYS" ? selectedWeekdays : [],
				intervalDays: frequency === "EVERY_N_DAYS" ? intervalDays : null,
				recurrenceAnchorDate: effectiveDate.trim(),
				deliveryShift,
				...fulfilmentMode !== "HOME_DELIVERY" ? {
					fulfilmentMode,
					hybridFulfilmentSchedule: builtHybridSchedule
				} : {},
				pricingMode,
				fixedPricePaise: pricingMode === "CUSTOMER_FIXED_RATE" ? parsedFixedPrice.pricePaise : null,
				startDate: effectiveDate.trim(),
				endDateExclusive: trimmedEnd || null,
				notes: notes.trim() || null,
				changeReason: changeReason.trim() || t("shop:subscriptions.formModal.defaultReasons.submitCreateFallback")
			});
		},
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customer-detail", customerId] }),
				queryClient.invalidateQueries({ queryKey: ["customer-subscriptions", customerId] }),
				queryClient.invalidateQueries({ queryKey: ["customer-monthly-calendar", customerId] }),
				queryClient.invalidateQueries({ queryKey: ["shop-subscriptions-overview"] }),
				queryClient.invalidateQueries({ queryKey: ["products"] }),
				queryClient.invalidateQueries({ queryKey: ["daily-requirements"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-deliveries"] })
			]);
			onClose();
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError || err instanceof Error ? err.message : t("shop:subscriptions.formModal.saveError"));
		}
	});
	const handleProductChange = (newId) => {
		setProductId(newId);
		const nextProd = selectableProducts.find((p) => p._id === newId);
		if (nextProd) {
			setQuantityInput(formatBaseQuantityForInput(nextProd.minimumQuantityBase, nextProd.displayUnit));
			if (pricingMode === "CUSTOMER_FIXED_RATE") setFixedPriceRupees(nextProd.currentRate ? formatPaiseForInput(nextProd.currentRate.pricePaise) : "");
		}
	};
	const toggleWeekday = (day) => {
		setSelectedWeekdays((prev) => prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]);
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		setErrorMsg(null);
		mutation.mutate();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "subscription-form-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					id: "subscription-form-title",
					className: "text-base font-semibold text-slate-900",
					children: isEdit ? t("shop:subscriptions.formModal.titleEdit", { code: subscription?.subscriptionCode ?? "" }) : t("shop:subscriptions.formModal.titleCreate")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500",
					children: isEdit ? t("shop:subscriptions.formModal.subtitleEdit", { name: customerName }) : t("shop:subscriptions.formModal.subtitleCreate", { name: customerName })
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": t("common:actions.close"),
					className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmit,
				className: "p-5 space-y-4",
				children: [
					productsLoading && selectableProducts.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600",
						children: t("shop:subscriptions.formModal.loadingProductsBanner")
					}),
					productsError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2",
						role: "alert",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.formModal.productsLoadErrorPrefix", { error: productsError }) }), onRetryProducts && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onRetryProducts,
							className: "rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer",
							children: t("common:actions.retry")
						})]
					}),
					!productsLoading && !productsError && selectableProducts.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3",
						role: "alert",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold",
								children: t("shop:subscriptions.formModal.noProductsTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-amber-900",
								children: t("shop:subscriptions.formModal.noProductsBody")
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/shop/products",
							className: "inline-flex min-h-[36px] items-center rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-950 whitespace-nowrap shrink-0",
							children: t("shop:subscriptions.formModal.goToProducts")
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:subscriptions.formModal.fields.productLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: selectedProduct?._id ?? productId,
							disabled: isEdit || productsLoading || selectableProducts.length === 0,
							onChange: (e) => handleProductChange(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100",
							children: selectableProducts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: productsLoading ? t("shop:subscriptions.formModal.fields.loadingProductsOption") : t("shop:subscriptions.formModal.fields.noActiveProductsOption")
							}) : selectableProducts.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: p._id,
								children: [
									p.name,
									" (",
									p.productCode,
									") —",
									" ",
									p.currentRate ? formatRatePerUnit(p.currentRate.pricePaise, p.baseUnit) : t("shop:subscriptions.formModal.fields.noStandardRate")
								]
							}, p._id))
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:subscriptions.formModal.fields.deliveryShiftLabel")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-2",
								children: ["MORNING", "EVENING"].map((shiftOpt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setDeliveryShift(shiftOpt),
									className: `min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${deliveryShift === shiftOpt ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`,
									children: t(`shop:staff.shifts.${shiftOpt}`)
								}, shiftOpt))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-[11px] text-slate-500",
								children: t("shop:subscriptions.formModal.fields.shiftHelper")
							})
						] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:subscriptions.formModal.fields.deliveryQtyLabel", { unit: selectedProduct?.displayUnit ?? "LITRE" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								inputMode: "decimal",
								required: true,
								value: quantityInput,
								onChange: (e) => setQuantityInput(e.target.value),
								placeholder: t("shop:subscriptions.formModal.fields.qtyPlaceholder"),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
							}),
							selectedProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-[11px] text-slate-500 tabular-nums",
								children: [
									t("shop:subscriptions.formModal.fields.minLabel"),
									" ",
									formatQuantityWithUnit(selectedProduct.minimumQuantityBase, selectedProduct.baseUnit, selectedProduct.displayUnit),
									" ",
									"· ",
									t("shop:subscriptions.formModal.fields.stepLabel"),
									" ",
									formatQuantityWithUnit(selectedProduct.quantityStepBase, selectedProduct.baseUnit, selectedProduct.displayUnit),
									parsedQty.ok ? ` · ${t("shop:subscriptions.formModal.fields.exactLabel")} ${parsedQty.quantityBase} ${selectedProduct.baseUnit}` : ""
								]
							}),
							!parsedQty.ok && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-[11px] text-red-700",
								children: parsedQty.error
							})
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:subscriptions.formModal.fields.frequencyLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: frequency,
							onChange: (e) => setFrequency(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "DAILY",
									children: t("common:frequencies.DAILY")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ALTERNATE_DAYS",
									children: t("common:frequencies.ALTERNATE_DAYS")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "SELECTED_WEEKDAYS",
									children: t("common:frequencies.SELECTED_WEEKDAYS")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "WEEKDAYS",
									children: t("common:frequencies.WEEKDAYS")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "WEEKENDS",
									children: t("common:frequencies.WEEKENDS")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "EVERY_N_DAYS",
									children: t("common:frequencies.EVERY_N_DAYS_GENERIC")
								})
							]
						})] })]
					}),
					frequency === "SELECTED_WEEKDAYS" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1.5",
						children: t("shop:subscriptions.formModal.fields.selectDeliveryDaysLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-1.5",
						children: WEEKDAY_OPTIONS.map((w) => {
							const active = selectedWeekdays.includes(w.value);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => toggleWeekday(w.value),
								className: `min-h-[40px] min-w-[48px] rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${active ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`,
								children: t(`common:weekdaysShort.${w.shortKey}`)
							}, w.value);
						})
					})] }),
					frequency === "EVERY_N_DAYS" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:subscriptions.formModal.fields.intervalDaysLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 2,
							max: 90,
							required: true,
							value: intervalDaysInput,
							onChange: (e) => setIntervalDaysInput(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
						})] }), isEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:subscriptions.formModal.fields.anchorDateLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							value: recurrenceAnchorDate,
							onChange: (e) => setRecurrenceAnchorDate(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
						})] })]
					}),
					frequency === "ALTERNATE_DAYS" && isEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("shop:subscriptions.formModal.fields.altDayAnchorDateLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						value: recurrenceAnchorDate,
						onChange: (e) => setRecurrenceAnchorDate(e.target.value),
						className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-semibold text-slate-800",
									children: t("shop:subscriptions.fulfilment.sectionTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowSchedulePreview((v) => !v),
									className: "inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, {
										className: "h-3.5 w-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showSchedulePreview ? t("shop:subscriptions.fulfilment.hidePreview") : t("shop:subscriptions.fulfilment.showPreview") })]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 gap-1.5",
								children: [
									{
										value: "HOME_DELIVERY",
										label: t("shop:subscriptions.fulfilment.modeHomeDelivery"),
										entitled: canHomeDelivery
									},
									{
										value: "STORE_PICKUP",
										label: t("shop:subscriptions.fulfilment.modeStorePickup"),
										entitled: canStorePickup
									},
									{
										value: "HYBRID",
										label: t("shop:subscriptions.fulfilment.modeHybrid"),
										entitled: canHybrid
									}
								].map((opt) => {
									const isSelected = fulfilmentMode === opt.value;
									const isDisabled = !opt.entitled && !isSelected;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: isDisabled,
										onClick: () => opt.entitled && setFulfilmentMode(opt.value),
										className: `min-h-[40px] rounded-xl border px-2 py-1.5 text-xs font-semibold transition ${isDisabled ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400" : "cursor-pointer"} ${isSelected ? "border-teal-700 bg-teal-700 text-white" : opt.entitled ? "border-slate-300 bg-white text-slate-700 hover:bg-slate-100" : ""}`,
										children: opt.label
									}, opt.value);
								})
							}),
							(!canHomeDelivery || !canStorePickup || !canHybrid) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-600",
								children: t("shop:subscriptions.fulfilment.moduleEntitlementNotice")
							}),
							fulfilmentMode !== "HOME_DELIVERY" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-950",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
									className: "mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.fulfilment.activationGateNotice") })]
							}),
							fulfilmentMode === "HYBRID" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3 border-t border-slate-200 pt-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-2.5 sm:grid-cols-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "mb-1 block text-[11px] font-medium text-slate-700",
											children: t("shop:subscriptions.fulfilment.defaultModeLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: hybridDefaultMode,
											onChange: (e) => setHybridDefaultMode(e.target.value),
											className: "min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "HOME_DELIVERY",
												children: t("shop:subscriptions.fulfilment.modeHomeDelivery")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "STORE_PICKUP",
												children: t("shop:subscriptions.fulfilment.modeStorePickup")
											})]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "mb-1 block text-[11px] font-medium text-slate-700",
											children: t("shop:subscriptions.fulfilment.morningDefaultLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: hybridMorningDefault,
											onChange: (e) => setHybridMorningDefault(e.target.value),
											className: "min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "",
													children: t("shop:subscriptions.fulfilment.useDefaultOption")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "HOME_DELIVERY",
													children: t("shop:subscriptions.fulfilment.modeHomeDelivery")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "STORE_PICKUP",
													children: t("shop:subscriptions.fulfilment.modeStorePickup")
												})
											]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "mb-1 block text-[11px] font-medium text-slate-700",
											children: t("shop:subscriptions.fulfilment.eveningDefaultLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: hybridEveningDefault,
											onChange: (e) => setHybridEveningDefault(e.target.value),
											className: "min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "",
													children: t("shop:subscriptions.fulfilment.useDefaultOption")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "HOME_DELIVERY",
													children: t("shop:subscriptions.fulfilment.modeHomeDelivery")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "STORE_PICKUP",
													children: t("shop:subscriptions.fulfilment.modeStorePickup")
												})
											]
										})] })
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mb-1.5 text-[11px] font-medium text-slate-700",
									children: t("shop:subscriptions.fulfilment.weekdayGridHint")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-7 gap-1",
									children: WEEKDAY_OPTIONS.map((w) => {
										const effective = hybridWeekdayModes[w.value] ?? hybridDefaultMode;
										const isPickup = effective === "STORE_PICKUP";
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => toggleHybridWeekdayMode(w.value),
											title: `${w.value}: ${effective}`,
											className: `flex min-h-[48px] flex-col items-center justify-center rounded-lg border px-1 py-1 text-[11px] font-semibold transition cursor-pointer ${isPickup ? "border-indigo-300 bg-indigo-50 text-indigo-900" : "border-teal-300 bg-teal-50 text-teal-900"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`common:weekdaysShort.${w.shortKey}`) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mt-0.5 text-[9px] font-medium opacity-80",
												children: isPickup ? t("shop:subscriptions.fulfilment.shortPickup") : t("shop:subscriptions.fulfilment.shortDelivery")
											})]
										}, w.value);
									})
								})] })]
							}),
							showSchedulePreview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 border-t border-slate-200 pt-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-800",
											children: t("shop:subscriptions.fulfilment.previewTitle")
										}), schedulePreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "tabular-nums",
											children: t("shop:subscriptions.fulfilment.previewCounts", {
												delivery: schedulePreview.summary.homeDeliveryCount,
												pickup: schedulePreview.summary.storePickupCount,
												suppressed: schedulePreview.summary.suppressedCount
											})
										})]
									}),
									previewLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: t("shop:subscriptions.fulfilment.previewLoading")
									}),
									previewError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-red-700",
										role: "alert",
										children: previewError
									}),
									!previewLoading && !previewError && schedulePreview && schedulePreview.entries.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: t("shop:subscriptions.fulfilment.previewEmpty")
									}),
									!previewLoading && !previewError && schedulePreview && schedulePreview.entries.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100",
										children: schedulePreview.entries.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2 px-3 py-1.5 text-[11px]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-slate-700 tabular-nums",
												children: [
													entry.date,
													" · ",
													entry.weekday.slice(0, 3)
												]
											}), entry.suppressed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-500",
												children: t("shop:subscriptions.fulfilment.previewSuppressed")
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `font-semibold ${entry.fulfilmentMode === "STORE_PICKUP" ? "text-indigo-800" : "text-teal-800"}`,
												children: [entry.fulfilmentMode === "STORE_PICKUP" ? t("shop:subscriptions.fulfilment.modeStorePickup") : t("shop:subscriptions.fulfilment.modeHomeDelivery"), entry.source === "TEMPORARY_OVERRIDE" ? ` (${t("shop:subscriptions.fulfilment.overrideTag")})` : ""]
											})]
										}, `${entry.date}-${entry.shift}`))
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:subscriptions.formModal.fields.pricingModeLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: pricingMode,
							onChange: (e) => setPricingMode(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: "STANDARD_RATE",
								children: [
									t("shop:subscriptions.formModal.fields.standardRateOption"),
									" ",
									selectedProduct?.currentRate ? `(${formatRatePerUnit(selectedProduct.currentRate.pricePaise, selectedProduct.baseUnit)})` : t("shop:subscriptions.formModal.fields.notSetParens")
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "CUSTOMER_FIXED_RATE",
								children: t("shop:subscriptions.formModal.fields.customerFixedOption")
							})]
						})] }), pricingMode === "CUSTOMER_FIXED_RATE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:subscriptions.formModal.fields.customRateLabel", { unit: selectedProduct ? formatPricingUnitLabel(selectedProduct.baseUnit) : t("shop:subscriptions.formModal.fields.customRateUnitFallback") })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								inputMode: "decimal",
								required: true,
								value: fixedPriceRupees,
								onChange: (e) => setFixedPriceRupees(e.target.value),
								placeholder: t("shop:subscriptions.formModal.fields.customRatePlaceholder"),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
							}),
							!parsedFixedPrice.ok && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-[11px] text-red-700",
								children: parsedFixedPrice.error
							})
						] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: isEdit ? t("shop:subscriptions.formModal.fields.effectiveFromLabel") : t("shop:subscriptions.formModal.fields.startDateLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							required: true,
							min: isEdit ? todayIst : void 0,
							value: effectiveDate,
							onChange: (e) => setEffectiveDate(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:subscriptions.formModal.fields.endDateLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							min: effectiveDate || void 0,
							value: endDateExclusive,
							onChange: (e) => setEndDateExclusive(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:subscriptions.formModal.fields.notesLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 500,
							value: notes,
							onChange: (e) => setNotes(e.target.value),
							placeholder: t("shop:subscriptions.formModal.fields.notesPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:subscriptions.formModal.fields.auditReasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 240,
							value: changeReason,
							onChange: (e) => setChangeReason(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						})] })]
					}),
					liveEstimate && selectedProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5 text-xs font-semibold text-sky-950",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, {
										className: "h-4 w-4 text-sky-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.formModal.estimate.title", {
										month: liveEstimate.month,
										days: liveEstimate.daysInMonth
									}) })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-sm font-bold text-slate-900 tabular-nums",
									children: liveEstimate.estimatedMonthlyChargesPaise !== null ? formatPaiseToInr(liveEstimate.estimatedMonthlyChargesPaise) : t("shop:subscriptions.formModal.estimate.rateMissing")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700 tabular-nums",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.formModal.estimate.scheduledDays", { count: liveEstimate.scheduledDays }) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										t("shop:subscriptions.formModal.estimate.expectedQty"),
										" ",
										formatQuantityWithUnit(liveEstimate.totalExpectedQuantityBase, selectedProduct.baseUnit, selectedProduct.displayUnit)
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										t("shop:subscriptions.formModal.estimate.rate"),
										" ",
										liveEstimate.effectivePricePaise !== null ? formatRatePerUnit(liveEstimate.effectivePricePaise, selectedProduct.baseUnit) : t("shop:subscriptions.formModal.estimate.notConfigured")
									] })
								]
							}),
							liveEstimate.hasMissingRate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.formModal.estimate.missingRateWarning") })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/shop/products",
									className: "font-semibold text-amber-900 underline hover:text-amber-950 whitespace-nowrap",
									children: t("shop:subscriptions.formModal.estimate.manageProductRates")
								})]
							})
						]
					}),
					errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
						role: "alert",
						children: errorMsg
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2.5 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
							children: t("common:actions.cancel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: mutation.isPending || productsLoading || selectableProducts.length === 0,
							className: "min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
							children: mutation.isPending ? t("shop:subscriptions.formModal.saving") : isEdit ? t("shop:subscriptions.formModal.saveRevision") : t("shop:subscriptions.formModal.createSubscription")
						})]
					})
				]
			})]
		})
	});
}
export { SubscriptionFormModal as t };
