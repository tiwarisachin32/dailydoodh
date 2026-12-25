import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, Bt as ChevronUp, Rt as CircleCheck, Ut as ChevronDown, cn as require_react, ct as Info, f as TriangleAlert, m as Trash2, s as UserPlus, t as X, tt as Lock } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as customerApi } from "./customerApi-DgiFjAg7.js";
import { C as getTodayIstIsoDate, D as parseRupeesInputToPaise, T as parseDecimalQuantityToBase, _ as formatRatePerUnit, f as formatMobileDisplay, g as formatQuantityWithUnit, p as formatPaiseToInr, w as normalizeIndianDigits } from "./formatters-CO7nw2SC.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as productApi } from "./productApi-WAOosDww.js";
import { o as isHybridEntitled, s as isModuleEntitled } from "./moduleEntitlements-DSASNzZU.js";
// src/utils/subscriptionEstimate.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var MS_PER_DAY = 864e5;
var WEEKDAY_NAMES = [
	"SUNDAY",
	"MONDAY",
	"TUESDAY",
	"WEDNESDAY",
	"THURSDAY",
	"FRIDAY",
	"SATURDAY"
];
function isLeapYearClient(year) {
	return year % 4 === 0 && year % 100 !== 0 || year % 400 === 0;
}
function getDaysInMonthClient(year, month1to12) {
	const m = ((month1to12 - 1) % 12 + 12) % 12;
	if (m === 1) return isLeapYearClient(year) ? 29 : 28;
	if (m === 3 || m === 5 || m === 8 || m === 10) return 30;
	return 31;
}
function businessDateToEpochDay(dateStr) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
	const [yStr, mStr, dStr] = dateStr.split("-");
	const y = Number(yStr);
	const m = Number(mStr);
	const d = Number(dStr);
	if (m < 1 || m > 12 || d < 1 || d > getDaysInMonthClient(y, m)) return null;
	return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}
function calculateHalfUpLinePaiseClient(quantityBase, pricePaise, pricingQuantityBase) {
	if (quantityBase <= 0 || pricePaise <= 0 || pricingQuantityBase <= 0) return 0;
	const num = BigInt(quantityBase) * BigInt(pricePaise);
	const den = BigInt(pricingQuantityBase);
	return Number((num * 2n + den) / (2n * den));
}
function formatBaseQuantityForInput(quantityBase, displayUnit) {
	if (displayUnit === "LITRE" || displayUnit === "KG") {
		const val = quantityBase / 1e3;
		return Number.isInteger(val) ? String(val) : val.toFixed(3).replace(/\.?0+$/, "");
	}
	return String(quantityBase);
}
function formatPaiseForInput(paise) {
	const rupees = paise / 100;
	return Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2).replace(/\.?0+$/, "");
}
function computeLiveSubscriptionEstimate(params) {
	if (!params.product || !params.quantityBase || params.quantityBase <= 0) return null;
	if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(params.month)) return null;
	const startEpoch = businessDateToEpochDay(params.startDate);
	if (startEpoch === null) return null;
	const endEpoch = params.endDateExclusive && params.endDateExclusive.trim() ? businessDateToEpochDay(params.endDateExclusive.trim()) : null;
	const anchorEpoch = businessDateToEpochDay(params.recurrenceAnchorDate?.trim() || params.startDate) ?? startEpoch;
	const [yStr, mStr] = params.month.split("-");
	const year = Number(yStr);
	const monthNum = Number(mStr);
	const daysInMonth = getDaysInMonthClient(year, monthNum);
	let scheduledDays = 0;
	for (let day = 1; day <= daysInMonth; day += 1) {
		const dayEpoch = businessDateToEpochDay(`${yStr}-${mStr}-${String(day).padStart(2, "0")}`);
		if (dayEpoch === null) continue;
		if (dayEpoch < startEpoch) continue;
		if (endEpoch !== null && dayEpoch >= endEpoch) continue;
		const weekday = WEEKDAY_NAMES[new Date(Date.UTC(year, monthNum - 1, day)).getUTCDay()];
		let matches = false;
		switch (params.frequency) {
			case "DAILY":
				matches = true;
				break;
			case "ALTERNATE_DAYS": {
				const delta = dayEpoch - anchorEpoch;
				matches = delta >= 0 && delta % 2 === 0;
				break;
			}
			case "EVERY_N_DAYS": {
				const n = params.intervalDays ?? 0;
				const delta = dayEpoch - anchorEpoch;
				matches = n >= 2 && delta >= 0 && delta % n === 0;
				break;
			}
			case "WEEKDAYS":
				matches = weekday !== "SATURDAY" && weekday !== "SUNDAY";
				break;
			case "WEEKENDS":
				matches = weekday === "SATURDAY" || weekday === "SUNDAY";
				break;
			case "SELECTED_WEEKDAYS": matches = params.selectedWeekdays.includes(weekday);
		}
		if (matches) scheduledDays += 1;
	}
	const effectivePricePaise = params.pricingMode === "CUSTOMER_FIXED_RATE" ? params.fixedPricePaise : params.product.currentRate?.pricePaise ?? null;
	const perDeliveryAmount = effectivePricePaise !== null ? calculateHalfUpLinePaiseClient(params.quantityBase, effectivePricePaise, params.product.pricingQuantityBase) : null;
	return {
		month: params.month,
		daysInMonth,
		scheduledDays,
		totalExpectedQuantityBase: scheduledDays * params.quantityBase,
		effectivePricePaise,
		estimatedMonthlyChargesPaise: perDeliveryAmount !== null ? perDeliveryAmount * scheduledDays : null,
		hasMissingRate: effectivePricePaise === null
	};
}
// src/features/shop/UnifiedCustomerOnboardingForm.tsx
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
function createIdempotencyKey() {
	return `onb-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
function getDefaultQuantityInput(product) {
	if (!product) return "1";
	if (product.displayUnit === "LITRE") {
		const preferredMl = Math.max(500, product.minimumQuantityBase);
		return formatBaseQuantityForInput(preferredMl >= product.minimumQuantityBase && (preferredMl - product.minimumQuantityBase) % product.quantityStepBase === 0 ? preferredMl : product.minimumQuantityBase, product.displayUnit);
	}
	return formatBaseQuantityForInput(product.minimumQuantityBase, product.displayUnit);
}
function validateProductQuantity(rawInput, product, t) {
	if (!product) return {
		ok: false,
		error: t("shop:subscriptions.formModal.validation.selectActiveProduct")
	};
	const parsed = parseDecimalQuantityToBase(rawInput, product.displayUnit);
	if (!parsed.ok) return parsed;
	if (parsed.quantityBase < product.minimumQuantityBase) return {
		ok: false,
		error: t("shop:subscriptions.formModal.validation.minQuantity", { min: formatQuantityWithUnit(product.minimumQuantityBase, product.baseUnit, product.displayUnit) })
	};
	if ((parsed.quantityBase - product.minimumQuantityBase) % product.quantityStepBase !== 0) return {
		ok: false,
		error: t("shop:subscriptions.formModal.validation.stepQuantity", {
			step: formatQuantityWithUnit(product.quantityStepBase, product.baseUnit, product.displayUnit),
			min: formatQuantityWithUnit(product.minimumQuantityBase, product.baseUnit, product.displayUnit)
		})
	};
	return parsed;
}
function UnifiedCustomerOnboardingForm({ usage, employees, routes, defaultCity, defaultState, onClose, onSaved, onRequestReactivate }) {
	const { t } = useTranslation(["shop", "common"]);
	const { moduleEntitlements } = useAuth();
	const queryClient = useQueryClient();
	const todayIst = getTodayIstIsoDate();
	const canHomeDelivery = isModuleEntitled(moduleEntitlements, "DELIVERY");
	const canStorePickupOps = Boolean(moduleEntitlements?.modules.PICKUP.activeForOperations);
	const pickupEntitledButGated = Boolean(moduleEntitlements?.modules.PICKUP.entitled) && !canStorePickupOps;
	const canHybridOps = canHomeDelivery && canStorePickupOps && isHybridEntitled(moduleEntitlements);
	const canPos = isModuleEntitled(moduleEntitlements, "POS");
	const availableFulfilmentModes = (0, import_react.useMemo)(() => {
		const modes = [];
		if (canHomeDelivery) modes.push("HOME_DELIVERY");
		if (canStorePickupOps) modes.push("STORE_PICKUP");
		if (canHybridOps) modes.push("HYBRID");
		return modes;
	}, [
		canHomeDelivery,
		canHybridOps,
		canStorePickupOps
	]);
	const canCreateSubscriptionInShop = availableFulfilmentModes.length > 0;
	const defaultFulfilmentMode = availableFulfilmentModes[0] ?? "HOME_DELIVERY";
	const productsQuery = useQuery({
		queryKey: ["products", "onboarding-select"],
		queryFn: () => productApi.list({
			status: "ACTIVE",
			limit: 100
		})
	});
	const activeSubscriptionProducts = (0, import_react.useMemo)(() => (productsQuery.data?.items ?? []).filter((p) => p.status === "ACTIVE" && p.availableForSubscriptions !== false), [productsQuery.data?.items]);
	const activeEmployees = (0, import_react.useMemo)(() => employees.filter((e) => e.status === "ACTIVE"), [employees]);
	const activeRoutes = (0, import_react.useMemo)(() => routes.filter((r) => r.status === "ACTIVE"), [routes]);
	const [idempotencyKey, setIdempotencyKey] = (0, import_react.useState)(createIdempotencyKey);
	const [fullName, setFullName] = (0, import_react.useState)("");
	const [mobile, setMobile] = (0, import_react.useState)("");
	const [addressLine1, setAddressLine1] = (0, import_react.useState)("");
	const [assignedEmployeeId, setAssignedEmployeeId] = (0, import_react.useState)("");
	const [routeId, setRouteId] = (0, import_react.useState)("");
	const [subscriptionTouched, setSubscriptionTouched] = (0, import_react.useState)(false);
	const [includeSubscription, setIncludeSubscription] = (0, import_react.useState)(canCreateSubscriptionInShop);
	const [productId, setProductId] = (0, import_react.useState)("");
	const [quantityInput, setQuantityInput] = (0, import_react.useState)("0.5");
	const [shift, setShift] = (0, import_react.useState)("MORNING");
	const [startDate, setStartDate] = (0, import_react.useState)(todayIst);
	const [fulfilmentMode, setFulfilmentMode] = (0, import_react.useState)(defaultFulfilmentMode);
	const [showScheduleAdvanced, setShowScheduleAdvanced] = (0, import_react.useState)(false);
	const [frequency, setFrequency] = (0, import_react.useState)("DAILY");
	const [selectedWeekdays, setSelectedWeekdays] = (0, import_react.useState)([
		"MONDAY",
		"WEDNESDAY",
		"FRIDAY"
	]);
	const [intervalDaysInput, setIntervalDaysInput] = (0, import_react.useState)("3");
	const [endDateExclusive, setEndDateExclusive] = (0, import_react.useState)("");
	const [pricingMode, setPricingMode] = (0, import_react.useState)("STANDARD_RATE");
	const [fixedPriceRupees, setFixedPriceRupees] = (0, import_react.useState)("");
	const [subscriptionNotes, setSubscriptionNotes] = (0, import_react.useState)("");
	const [hybridDefaultMode, setHybridDefaultMode] = (0, import_react.useState)("HOME_DELIVERY");
	const [hybridMorningDefault, setHybridMorningDefault] = (0, import_react.useState)("");
	const [hybridEveningDefault, setHybridEveningDefault] = (0, import_react.useState)("");
	const [hybridWeekdayModes, setHybridWeekdayModes] = (0, import_react.useState)({
		SATURDAY: "STORE_PICKUP",
		SUNDAY: "STORE_PICKUP"
	});
	const [showMoreProducts, setShowMoreProducts] = (0, import_react.useState)(false);
	const [additionalSubs, setAdditionalSubs] = (0, import_react.useState)([]);
	const [showBalanceSection, setShowBalanceSection] = (0, import_react.useState)(false);
	const [openingBalanceType, setOpeningBalanceType] = (0, import_react.useState)("NONE");
	const [openingBalanceRupees, setOpeningBalanceRupees] = (0, import_react.useState)("");
	const [openingBalanceAsOfDate, setOpeningBalanceAsOfDate] = (0, import_react.useState)(todayIst);
	const [openingBalanceNotes, setOpeningBalanceNotes] = (0, import_react.useState)("");
	const [showAdditionalCustomer, setShowAdditionalCustomer] = (0, import_react.useState)(false);
	const [sameAsMobile, setSameAsMobile] = (0, import_react.useState)(true);
	const [whatsappNumber, setWhatsappNumber] = (0, import_react.useState)("");
	const [alternateMobile, setAlternateMobile] = (0, import_react.useState)("");
	const [email, setEmail] = (0, import_react.useState)("");
	const [flatNumber, setFlatNumber] = (0, import_react.useState)("");
	const [buildingName, setBuildingName] = (0, import_react.useState)("");
	const [locality, setLocality] = (0, import_react.useState)("");
	const [landmark, setLandmark] = (0, import_react.useState)("");
	const [addressLine2, setAddressLine2] = (0, import_react.useState)("");
	const [city, setCity] = (0, import_react.useState)(defaultCity ?? "");
	const [stateVal, setStateVal] = (0, import_react.useState)(defaultState ?? "");
	const [postalCode, setPostalCode] = (0, import_react.useState)("");
	const [deliverySequence, setDeliverySequence] = (0, import_react.useState)("");
	const [deliveryInstructions, setDeliveryInstructions] = (0, import_react.useState)("");
	const [customerSince, setCustomerSince] = (0, import_react.useState)(todayIst);
	const [notes, setNotes] = (0, import_react.useState)("");
	const [allowSharedMobile, setAllowSharedMobile] = (0, import_react.useState)(false);
	const [duplicateResult, setDuplicateResult] = (0, import_react.useState)({
		activeMatches: [],
		inactiveMatches: []
	});
	const [formError, setFormError] = (0, import_react.useState)(null);
	const [createdResult, setCreatedResult] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!availableFulfilmentModes.includes(fulfilmentMode)) setFulfilmentMode(availableFulfilmentModes[0] ?? "HOME_DELIVERY");
		if (!canCreateSubscriptionInShop) setIncludeSubscription(false);
	}, [
		availableFulfilmentModes,
		canCreateSubscriptionInShop,
		fulfilmentMode
	]);
	(0, import_react.useEffect)(() => {
		if (productsQuery.isLoading) return;
		if (activeSubscriptionProducts.length === 0) {
			if (!subscriptionTouched) setIncludeSubscription(false);
			return;
		}
		if (!productId || !activeSubscriptionProducts.some((p) => p._id === productId)) {
			const first = activeSubscriptionProducts[0];
			setProductId(first._id);
			setQuantityInput(getDefaultQuantityInput(first));
			if (first.currentRate?.pricePaise && !fixedPriceRupees.trim()) setFixedPriceRupees(formatPaiseForInput(first.currentRate.pricePaise));
		}
	}, [
		activeSubscriptionProducts,
		fixedPriceRupees,
		productId,
		productsQuery.isLoading,
		subscriptionTouched
	]);
	const selectedProduct = (0, import_react.useMemo)(() => activeSubscriptionProducts.find((p) => p._id === productId) ?? activeSubscriptionProducts[0] ?? null, [activeSubscriptionProducts, productId]);
	(0, import_react.useEffect)(() => {
		if (createdResult) return;
		const normMobile = normalizeIndianDigits(mobile);
		const normWa = sameAsMobile ? null : normalizeIndianDigits(whatsappNumber);
		const hasNameAndAddr = fullName.trim().length >= 2 && addressLine1.trim().length >= 3;
		if (!normMobile && !normWa && !hasNameAndAddr) {
			setDuplicateResult({
				activeMatches: [],
				inactiveMatches: []
			});
			return;
		}
		const timer = window.setTimeout(() => {
			customerApi.checkDuplicate({
				mobile: normMobile ?? void 0,
				whatsappNumber: normWa ?? void 0,
				fullName: hasNameAndAddr ? fullName.trim() : void 0,
				addressLine1: hasNameAndAddr ? addressLine1.trim() : void 0
			}).then((res) => {
				setDuplicateResult({
					activeMatches: res.activeMatches,
					inactiveMatches: res.inactiveMatches
				});
			}).catch(() => {});
		}, 350);
		return () => window.clearTimeout(timer);
	}, [
		addressLine1,
		createdResult,
		fullName,
		mobile,
		sameAsMobile,
		whatsappNumber
	]);
	const parsedQty = (0, import_react.useMemo)(() => validateProductQuantity(quantityInput, selectedProduct, t), [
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
	const effectivePrimaryPricingPaise = pricingMode === "CUSTOMER_FIXED_RATE" ? parsedFixedPrice.ok ? parsedFixedPrice.pricePaise : null : selectedProduct?.currentRate?.pricePaise ?? null;
	const primaryPerShiftChargePaise = (0, import_react.useMemo)(() => {
		if (!includeSubscription || !selectedProduct || !parsedQty.ok || effectivePrimaryPricingPaise === null) return null;
		return calculateHalfUpLinePaiseClient(parsedQty.quantityBase, effectivePrimaryPricingPaise, selectedProduct.pricingQuantityBase);
	}, [
		effectivePrimaryPricingPaise,
		includeSubscription,
		parsedQty,
		selectedProduct
	]);
	const shiftMultiplier = shift === "BOTH" ? 2 : 1;
	const primaryDailyQtyBase = parsedQty.ok && includeSubscription ? parsedQty.quantityBase * shiftMultiplier : 0;
	const primaryDailyChargePaise = primaryPerShiftChargePaise !== null ? primaryPerShiftChargePaise * shiftMultiplier : null;
	const extraLinesEstimatePaise = (0, import_react.useMemo)(() => {
		if (!includeSubscription || additionalSubs.length === 0) return {
			totalPaise: 0,
			hasMissingRate: false
		};
		let total = 0;
		let hasMissingRate = false;
		for (const extra of additionalSubs) {
			const prod = activeSubscriptionProducts.find((p) => p._id === extra.productId);
			const q = validateProductQuantity(extra.quantityInput, prod ?? null, t);
			if (!prod || !q.ok) continue;
			const ratePaise = extra.pricingMode === "CUSTOMER_FIXED_RATE" ? (() => {
				const p = parseRupeesInputToPaise(extra.fixedPriceRupees);
				return p.ok ? p.pricePaise : null;
			})() : prod.currentRate?.pricePaise ?? null;
			if (ratePaise === null) {
				hasMissingRate = true;
				continue;
			}
			const perShift = calculateHalfUpLinePaiseClient(q.quantityBase, ratePaise, prod.pricingQuantityBase);
			total += perShift * (extra.shift === "BOTH" ? 2 : 1);
		}
		return {
			totalPaise: total,
			hasMissingRate
		};
	}, [
		activeSubscriptionProducts,
		additionalSubs,
		includeSubscription,
		t
	]);
	const combinedDailyChargePaise = primaryDailyChargePaise !== null ? primaryDailyChargePaise + extraLinesEstimatePaise.totalPaise : null;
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
	const showAssignmentInPrimary = canHomeDelivery && (!includeSubscription || fulfilmentMode !== "STORE_PICKUP");
	const mutation = useMutation({
		mutationFn: async (payload) => {
			return customerApi.onboard(payload);
		},
		onSuccess: async (res) => {
			setCreatedResult(res);
			setFormError(null);
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customers"] }),
				queryClient.invalidateQueries({ queryKey: ["customer-detail", res.customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-subscriptions", res.customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["shop-subscriptions-overview"] }),
				queryClient.invalidateQueries({ queryKey: ["daily-requirements"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-subscription"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-employees"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-routes"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-deliveries"] })
			]);
			onSaved?.(res.customer);
		},
		onError: (err) => {
			if (err instanceof ApiClientError) {
				setFormError(err.message);
				const details = err.details;
				if (details?.activeMatches || details?.inactiveMatches) setDuplicateResult({
					activeMatches: details.activeMatches ?? [],
					inactiveMatches: details.inactiveMatches ?? []
				});
			} else if (err instanceof Error) setFormError(err.message);
			else setFormError(t("shop:customers.form.validation.saveError"));
		}
	});
	const handlePrimaryProductChange = (newId) => {
		setProductId(newId);
		const nextProd = activeSubscriptionProducts.find((p) => p._id === newId);
		if (nextProd) {
			setQuantityInput(getDefaultQuantityInput(nextProd));
			if (pricingMode === "CUSTOMER_FIXED_RATE") setFixedPriceRupees(nextProd.currentRate ? formatPaiseForInput(nextProd.currentRate.pricePaise) : "");
		}
	};
	const addExtraSubscriptionRow = () => {
		const alternateProd = activeSubscriptionProducts.find((p) => p._id !== selectedProduct?._id) ?? selectedProduct ?? activeSubscriptionProducts[0];
		if (!alternateProd) return;
		setAdditionalSubs((prev) => [...prev, {
			id: `extra-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			productId: alternateProd._id,
			quantityInput: getDefaultQuantityInput(alternateProd),
			shift: shift === "MORNING" ? "EVENING" : "MORNING",
			frequency: "DAILY",
			selectedWeekdays: [
				"MONDAY",
				"WEDNESDAY",
				"FRIDAY"
			],
			intervalDaysInput: "3",
			pricingMode: "STANDARD_RATE",
			fixedPriceRupees: alternateProd.currentRate ? formatPaiseForInput(alternateProd.currentRate.pricePaise) : "",
			startDate: startDate || todayIst
		}]);
	};
	const resetFormForAnother = () => {
		setCreatedResult(null);
		setIdempotencyKey(createIdempotencyKey());
		setFullName("");
		setMobile("");
		setAddressLine1("");
		setAssignedEmployeeId("");
		setRouteId("");
		setSubscriptionTouched(false);
		setIncludeSubscription(canCreateSubscriptionInShop && activeSubscriptionProducts.length > 0);
		if (activeSubscriptionProducts[0]) {
			setProductId(activeSubscriptionProducts[0]._id);
			setQuantityInput(getDefaultQuantityInput(activeSubscriptionProducts[0]));
		}
		setShift("MORNING");
		setStartDate(todayIst);
		setFulfilmentMode(defaultFulfilmentMode);
		setShowScheduleAdvanced(false);
		setFrequency("DAILY");
		setEndDateExclusive("");
		setPricingMode("STANDARD_RATE");
		setFixedPriceRupees("");
		setSubscriptionNotes("");
		setShowMoreProducts(false);
		setAdditionalSubs([]);
		setShowBalanceSection(false);
		setOpeningBalanceType("NONE");
		setOpeningBalanceRupees("");
		setOpeningBalanceAsOfDate(todayIst);
		setOpeningBalanceNotes("");
		setShowAdditionalCustomer(false);
		setSameAsMobile(true);
		setWhatsappNumber("");
		setAlternateMobile("");
		setEmail("");
		setFlatNumber("");
		setBuildingName("");
		setLocality("");
		setLandmark("");
		setAddressLine2("");
		setCity(defaultCity ?? "");
		setStateVal(defaultState ?? "");
		setPostalCode("");
		setDeliverySequence("");
		setDeliveryInstructions("");
		setCustomerSince(todayIst);
		setNotes("");
		setAllowSharedMobile(false);
		setDuplicateResult({
			activeMatches: [],
			inactiveMatches: []
		});
		setFormError(null);
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		setFormError(null);
		if (fullName.trim().length < 2) {
			setFormError(t("shop:customers.form.validation.nameTooShort"));
			return;
		}
		if (!normalizeIndianDigits(mobile)) {
			setFormError(t("shop:customers.form.validation.invalidMobile"));
			return;
		}
		if (!sameAsMobile && whatsappNumber.trim() && !normalizeIndianDigits(whatsappNumber)) {
			setFormError(t("shop:customers.form.validation.invalidWhatsapp"));
			return;
		}
		if (addressLine1.trim().length < 2) {
			setFormError(t("shop:customers.form.validation.addressRequired"));
			return;
		}
		const openingBalancePaise = openingBalanceType === "NONE" ? 0 : Math.round(Number(openingBalanceRupees || 0) * 100);
		if (openingBalanceType !== "NONE" && (!Number.isFinite(openingBalancePaise) || openingBalancePaise <= 0)) {
			setFormError(t("shop:customers.form.validation.invalidOpeningBalance"));
			return;
		}
		const seqNum = deliverySequence.trim() ? Number.parseInt(deliverySequence.trim(), 10) : null;
		if (seqNum !== null && (!Number.isInteger(seqNum) || seqNum < 1)) {
			setFormError(t("shop:customers.form.validation.invalidSequence"));
			return;
		}
		let primarySubscriptionPayload = null;
		const extraPayloads = [];
		if (includeSubscription && canCreateSubscriptionInShop) {
			if (!selectedProduct) {
				setFormError(t("shop:subscriptions.formModal.validation.selectActiveProduct"));
				return;
			}
			if (!parsedQty.ok) {
				setFormError(parsedQty.error);
				return;
			}
			if (!parsedFixedPrice.ok) {
				setFormError(parsedFixedPrice.error);
				return;
			}
			if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate.trim())) {
				setFormError(t("shop:subscriptions.formModal.validation.validStartDate"));
				return;
			}
			const trimmedEnd = endDateExclusive.trim();
			if (trimmedEnd) {
				if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedEnd)) {
					setFormError(t("shop:subscriptions.formModal.validation.validEndDate"));
					return;
				}
				if (trimmedEnd <= startDate.trim()) {
					setFormError(t("shop:subscriptions.formModal.validation.endDateAfterStart"));
					return;
				}
			}
			if (frequency === "SELECTED_WEEKDAYS" && selectedWeekdays.length === 0) {
				setFormError(t("shop:subscriptions.formModal.validation.selectWeekday"));
				return;
			}
			const intervalDaysNum = Number(intervalDaysInput);
			if (frequency === "EVERY_N_DAYS" && (!Number.isInteger(intervalDaysNum) || intervalDaysNum < 2 || intervalDaysNum > 90)) {
				setFormError(t("shop:subscriptions.formModal.validation.intervalDaysRange"));
				return;
			}
			primarySubscriptionPayload = {
				productId: selectedProduct._id,
				quantityBase: parsedQty.quantityBase,
				shift,
				frequency,
				selectedWeekdays: frequency === "SELECTED_WEEKDAYS" ? selectedWeekdays : void 0,
				intervalDays: frequency === "EVERY_N_DAYS" ? intervalDaysNum : void 0,
				fulfilmentMode,
				hybridFulfilmentSchedule: fulfilmentMode === "HYBRID" ? builtHybridSchedule : void 0,
				pricingMode,
				fixedPricePaise: pricingMode === "CUSTOMER_FIXED_RATE" ? parsedFixedPrice.pricePaise : void 0,
				startDate: startDate.trim(),
				endDateExclusive: trimmedEnd || void 0,
				notes: subscriptionNotes.trim() || void 0
			};
			for (const extra of additionalSubs) {
				const extraProd = activeSubscriptionProducts.find((p) => p._id === extra.productId);
				const qtyRes = validateProductQuantity(extra.quantityInput, extraProd ?? null, t);
				if (!extraProd || !qtyRes.ok) {
					setFormError(qtyRes.ok ? t("shop:subscriptions.formModal.validation.selectActiveProduct") : qtyRes.error);
					return;
				}
				const fixedRes = extra.pricingMode === "CUSTOMER_FIXED_RATE" ? parseRupeesInputToPaise(extra.fixedPriceRupees) : {
					ok: true,
					pricePaise: null
				};
				if (!fixedRes.ok) {
					setFormError(fixedRes.error);
					return;
				}
				if (extra.frequency === "SELECTED_WEEKDAYS" && extra.selectedWeekdays.length === 0) {
					setFormError(t("shop:subscriptions.formModal.validation.selectWeekday"));
					return;
				}
				const extraInterval = Number(extra.intervalDaysInput);
				if (extra.frequency === "EVERY_N_DAYS" && (!Number.isInteger(extraInterval) || extraInterval < 2 || extraInterval > 90)) {
					setFormError(t("shop:subscriptions.formModal.validation.intervalDaysRange"));
					return;
				}
				extraPayloads.push({
					productId: extraProd._id,
					quantityBase: qtyRes.quantityBase,
					shift: extra.shift,
					frequency: extra.frequency,
					selectedWeekdays: extra.frequency === "SELECTED_WEEKDAYS" ? extra.selectedWeekdays : void 0,
					intervalDays: extra.frequency === "EVERY_N_DAYS" ? extraInterval : void 0,
					fulfilmentMode,
					hybridFulfilmentSchedule: fulfilmentMode === "HYBRID" ? builtHybridSchedule : void 0,
					pricingMode: extra.pricingMode,
					fixedPricePaise: extra.pricingMode === "CUSTOMER_FIXED_RATE" ? fixedRes.pricePaise : void 0,
					startDate: extra.startDate || startDate.trim()
				});
			}
		}
		const derivedPreferredShift = includeSubscription && canCreateSubscriptionInShop ? shift === "BOTH" || extraPayloads.some((item) => item.shift === "BOTH") || extraPayloads.some((item) => item.shift === "MORNING") && (shift === "EVENING" || extraPayloads.some((item) => item.shift === "EVENING")) || extraPayloads.some((item) => item.shift === "EVENING") && shift === "MORNING" ? "BOTH" : shift === "EVENING" ? "EVENING" : "MORNING" : "MORNING";
		const payload = {
			idempotencyKey,
			fullName: fullName.trim(),
			mobile: mobile.trim(),
			whatsappNumber: sameAsMobile ? mobile.trim() : whatsappNumber.trim() || null,
			alternateMobile: alternateMobile.trim() || null,
			email: email.trim() || null,
			addressLine1: addressLine1.trim(),
			addressLine2: addressLine2.trim() || null,
			flatNumber: flatNumber.trim() || null,
			buildingName: buildingName.trim() || null,
			locality: locality.trim() || null,
			landmark: landmark.trim() || null,
			city: city.trim() || null,
			state: stateVal.trim() || null,
			postalCode: postalCode.trim() || null,
			assignedEmployeeId: assignedEmployeeId || null,
			routeId: routeId || null,
			deliverySequence: seqNum,
			preferredShift: derivedPreferredShift,
			deliveryInstructions: deliveryInstructions.trim() || null,
			customerSince: customerSince || void 0,
			openingBalanceType,
			openingBalancePaise,
			openingBalanceAsOfDate: openingBalanceType === "NONE" ? null : openingBalanceAsOfDate || todayIst,
			openingBalanceNotes: openingBalanceNotes.trim() || null,
			notes: notes.trim() || null,
			allowSharedMobile,
			...primarySubscriptionPayload ? {
				subscription: primarySubscriptionPayload,
				...extraPayloads.length > 0 ? { additionalSubscriptions: extraPayloads } : {}
			} : {}
		};
		mutation.mutate(payload);
	};
	const hasDuplicateWarning = !createdResult && (duplicateResult.activeMatches.length > 0 || duplicateResult.inactiveMatches.length > 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "customer-form-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5",
					children: [createdResult ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
						className: "h-5 w-5 text-emerald-700",
						"aria-hidden": "true"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, {
						className: "h-5 w-5 text-teal-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "customer-form-title",
						className: "text-base font-semibold text-slate-900",
						children: createdResult ? t("shop:customers.onboarding.successTitle") : t("shop:customers.form.addTitle")
					}), !createdResult && usage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 tabular-nums",
						children: t("shop:customers.form.slotsAvailable", {
							remaining: usage.remainingCustomerSlots,
							limit: usage.customerLimit
						})
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": t("common:actions.close"),
					className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
				})]
			}), createdResult ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-5 space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-base font-semibold text-slate-900",
								children: createdResult.customer.fullName
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-600 tabular-nums",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold text-emerald-900",
										children: createdResult.customer.customerCode
									}),
									" ",
									"· ",
									formatMobileDisplay(createdResult.customer.mobile)
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white",
								children: createdResult.summary.subscriptionsCreatedCount > 0 ? t("shop:customers.onboarding.activeWithSubBadge", { count: createdResult.summary.subscriptionsCreatedCount }) : t("shop:customers.onboarding.customerOnlyBadge")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-700",
							children: createdResult.customer.addressLine1
						})]
					}),
					createdResult.summary.lines.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-xs font-semibold uppercase tracking-wide text-slate-600",
									children: t("shop:customers.onboarding.summaryHeading")
								}), createdResult.summary.estimatedDailyChargePaise !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sm font-bold text-slate-900 tabular-nums",
									children: t("shop:customers.onboarding.estimatedDailyTotal", { amount: formatPaiseToInr(createdResult.summary.estimatedDailyChargePaise) })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "space-y-2",
								children: createdResult.summary.lines.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-semibold text-slate-900",
										children: [
											line.productName,
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-slate-500",
												children: [
													"(",
													line.subscriptionCode,
													")"
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-600",
										children: [
											t(`shop:customers.shifts.${line.deliveryShift}`),
											" ·",
											" ",
											formatQuantityWithUnit(line.quantityBasePerShift, line.baseUnit, line.displayUnit),
											" ",
											"·",
											" ",
											line.fulfilmentMode === "STORE_PICKUP" ? t("shop:subscriptions.fulfilment.modeStorePickup") : line.fulfilmentMode === "HYBRID" ? t("shop:subscriptions.fulfilment.modeHybrid") : t("shop:subscriptions.fulfilment.modeHomeDelivery")
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-right tabular-nums",
										children: line.perShiftChargePaise !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-900",
											children: t("shop:customers.onboarding.perShiftAmount", { amount: formatPaiseToInr(line.perShiftChargePaise) })
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-amber-700 font-medium",
											children: t("shop:customers.onboarding.ratePending")
										})
									})]
								}, line.subscriptionId))
							}),
							createdResult.rateWarnings.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900",
								children: createdResult.rateWarnings.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: w }, w))
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onClose,
								className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.close")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: resetFormForAnother,
								className: "min-h-[44px] rounded-xl border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer",
								children: t("shop:customers.onboarding.addAnotherBtn")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: `/shop/customers/${createdResult.customer._id}`,
								onClick: onClose,
								className: "inline-flex min-h-[44px] items-center rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800",
								children: t("shop:customers.onboarding.viewCustomerBtn")
							})
						]
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmit,
				className: "p-5 space-y-5",
				children: [
					usage && usage.remainingCustomerSlots === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900 flex items-start gap-2.5",
						role: "alert",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: t("shop:customers.form.limitReachedTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5",
							children: t("shop:customers.form.limitReachedBody", { limit: usage.customerLimit })
						})] })]
					}),
					formError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
						role: "alert",
						children: formError
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "onb-fullName",
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:customers.form.customerNameLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "onb-fullName",
								type: "text",
								required: true,
								value: fullName,
								onChange: (e) => setFullName(e.target.value),
								placeholder: t("shop:customers.form.customerNamePlaceholder"),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "onb-mobile",
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:customers.form.mobileLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "onb-mobile",
								type: "tel",
								inputMode: "tel",
								required: true,
								value: mobile,
								onChange: (e) => setMobile(e.target.value),
								placeholder: t("shop:customers.form.mobilePlaceholder"),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-teal-700 focus:outline-none"
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "onb-address",
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:customers.form.addressLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							id: "onb-address",
							rows: 2,
							required: true,
							value: addressLine1,
							onChange: (e) => setAddressLine1(e.target.value),
							placeholder: t("shop:customers.form.addressPlaceholder"),
							className: "w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
						})] })]
					}),
					hasDuplicateWarning && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3 text-xs text-amber-950",
						role: "alert",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5 flex-1",
								children: [
									duplicateResult.inactiveMatches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold",
											children: t("shop:customers.form.inactiveDuplicateTitle")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-amber-900",
											children: t("shop:customers.form.inactiveDuplicateHint")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
											className: "mt-1.5 space-y-1.5",
											children: duplicateResult.inactiveMatches.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-2 border border-amber-200",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono font-semibold",
														children: m.customerCode
													}),
													" ",
													"· ",
													m.fullName,
													" · ",
													formatMobileDisplay(m.mobile)
												] }), onRequestReactivate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => onRequestReactivate(m._id),
													className: "rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
													children: t("shop:customers.form.reactivateInstead")
												})]
											}, m._id))
										})
									] }),
									duplicateResult.activeMatches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold",
										children: t("shop:customers.form.activeDuplicateTitle")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "mt-1 space-y-1",
										children: duplicateResult.activeMatches.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-semibold",
												children: m.customerCode
											}),
											" ",
											"· ",
											m.fullName,
											" (",
											m.status,
											") ·",
											" ",
											formatMobileDisplay(m.mobile),
											" — ",
											m.addressLine1
										] }, m._id))
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-start gap-2 pt-1.5 font-medium text-amber-950 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: allowSharedMobile,
											onChange: (e) => setAllowSharedMobile(e.target.checked),
											className: "mt-0.5 h-4 w-4 rounded border-amber-400 text-teal-700"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.form.allowSharedMobile") })]
									})
								]
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-4",
						children: !canCreateSubscriptionInShop ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2.5 text-xs text-slate-700",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "h-4 w-4 shrink-0 text-slate-500 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold text-slate-900",
								children: t("shop:customers.onboarding.customerOnlyModeTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-slate-600",
								children: pickupEntitledButGated ? t("shop:customers.onboarding.pickupGatedHint") : canPos ? t("shop:customers.onboarding.posOnlyHint") : t("shop:customers.onboarding.noSubModulesHint")
							})] })]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: t("shop:customers.onboarding.subscriptionToggleTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("shop:customers.onboarding.subscriptionToggleSubtitle")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: includeSubscription,
									onChange: (e) => {
										setSubscriptionTouched(true);
										setIncludeSubscription(e.target.checked);
									},
									className: "h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: includeSubscription ? t("shop:customers.onboarding.subIncludedLabel") : t("shop:customers.onboarding.subSkippedLabel") })]
							})]
						}), includeSubscription && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							productsQuery.isLoading && activeSubscriptionProducts.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("shop:subscriptions.formModal.loadingProductsBanner")
							}),
							!productsQuery.isLoading && activeSubscriptionProducts.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold",
										children: t("shop:customers.onboarding.noProductsTitle")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-0.5 text-amber-900",
										children: t("shop:customers.onboarding.noProductsBody")
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: "/shop/products",
										onClick: onClose,
										className: "inline-flex min-h-[36px] items-center rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-950",
										children: t("shop:customers.onboarding.addProductLink")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setSubscriptionTouched(true);
											setIncludeSubscription(false);
										},
										className: "inline-flex min-h-[36px] items-center rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer",
										children: t("shop:customers.onboarding.saveCustomerOnlyBtn")
									})]
								})]
							}),
							activeSubscriptionProducts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											htmlFor: "onb-product",
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.onboarding.productLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											id: "onb-product",
											value: selectedProduct?._id ?? productId,
											onChange: (e) => handlePrimaryProductChange(e.target.value),
											className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
											children: activeSubscriptionProducts.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: p._id,
												children: [
													p.name,
													" —",
													" ",
													p.currentRate ? formatRatePerUnit(p.currentRate.pricePaise, p.baseUnit) : t("shop:subscriptions.formModal.fields.noStandardRate")
												]
											}, p._id))
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												htmlFor: "onb-qty",
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:customers.onboarding.quantityPerShiftLabel", { unit: selectedProduct?.displayUnit ?? "LITRE" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												id: "onb-qty",
												type: "text",
												inputMode: "decimal",
												value: quantityInput,
												onChange: (e) => setQuantityInput(e.target.value),
												className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm"
											}),
											!parsedQty.ok && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 text-[11px] text-red-700",
												children: parsedQty.error
											})
										] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.onboarding.shiftLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "grid grid-cols-3 gap-1.5",
											children: [
												"MORNING",
												"EVENING",
												"BOTH"
											].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setShift(opt),
												className: `min-h-[44px] rounded-xl border px-2 py-2 text-xs font-semibold cursor-pointer ${shift === opt ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`,
												children: t(`shop:customers.shifts.${opt}`)
											}, opt))
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											htmlFor: "onb-startDate",
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.onboarding.startDateLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											id: "onb-startDate",
											type: "date",
											value: startDate,
											onChange: (e) => setStartDate(e.target.value),
											className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
										})] })]
									}),
									availableFulfilmentModes.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:customers.onboarding.fulfilmentLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `grid gap-2 ${availableFulfilmentModes.length === 3 ? "grid-cols-3" : "grid-cols-2"}`,
										children: availableFulfilmentModes.map((mode) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setFulfilmentMode(mode),
											className: `min-h-[42px] rounded-xl border px-2.5 py-2 text-xs font-semibold cursor-pointer ${fulfilmentMode === mode ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`,
											children: mode === "STORE_PICKUP" ? t("shop:subscriptions.fulfilment.modeStorePickup") : mode === "HYBRID" ? t("shop:subscriptions.fulfilment.modeHybrid") : t("shop:subscriptions.fulfilment.modeHomeDelivery")
										}, mode))
									})] }),
									pickupEntitledButGated && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: t("shop:customers.onboarding.pickupGatedHint")
									}),
									selectedProduct && parsedQty.ok && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs text-slate-800 space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-teal-950",
													children: shift === "BOTH" ? t("shop:customers.onboarding.perShiftVsDailyBoth", {
														perShift: formatQuantityWithUnit(parsedQty.quantityBase, selectedProduct.baseUnit, selectedProduct.displayUnit),
														dailyTotal: formatQuantityWithUnit(primaryDailyQtyBase, selectedProduct.baseUnit, selectedProduct.displayUnit)
													}) : t("shop:customers.onboarding.perShiftSingleSummary", {
														qty: formatQuantityWithUnit(parsedQty.quantityBase, selectedProduct.baseUnit, selectedProduct.displayUnit),
														shift: t(`shop:customers.shifts.${shift}`)
													})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-bold text-teal-950 tabular-nums",
													children: combinedDailyChargePaise !== null ? t("shop:customers.onboarding.estimatedDailyTotal", { amount: formatPaiseToInr(combinedDailyChargePaise) }) : t("shop:customers.onboarding.ratePending")
												})]
											}),
											shift === "BOTH" && primaryPerShiftChargePaise !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-teal-900 tabular-nums",
												children: t("shop:customers.onboarding.perShiftChargeBreakdown", { perShiftAmount: formatPaiseToInr(primaryPerShiftChargePaise) })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] text-slate-600",
												children: [t("shop:customers.onboarding.defaultFrequencyHint"), availableFulfilmentModes.length === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [" · ", fulfilmentMode === "STORE_PICKUP" ? t("shop:subscriptions.fulfilment.modeStorePickup") : t("shop:subscriptions.fulfilment.modeHomeDelivery")] })]
											})
										]
									})
								]
							})
						] })] })
					}),
					showAssignmentInPrimary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3 rounded-2xl border border-slate-200 p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-xs font-semibold uppercase tracking-wide text-slate-600",
								children: t("shop:customers.onboarding.deliveryAssignmentHeading")
							}),
							activeEmployees.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.onboarding.noEmployeesHint") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/shop/employees",
									onClick: onClose,
									className: "font-semibold text-teal-700 hover:underline whitespace-nowrap",
									children: t("shop:customers.onboarding.addEmployeesLink")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "onb-emp",
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.assignedEmployeeLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									id: "onb-emp",
									value: assignedEmployeeId,
									onChange: (e) => setAssignedEmployeeId(e.target.value),
									className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: t("shop:customers.form.unassignedOption")
									}), activeEmployees.map((emp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: emp._id,
										children: [
											emp.employeeCode,
											" · ",
											emp.fullName
										]
									}, emp._id))]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "onb-route",
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.deliveryRouteLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									id: "onb-route",
									value: routeId,
									onChange: (e) => setRouteId(e.target.value),
									className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: t("shop:customers.form.noRouteOption")
									}), activeRoutes.map((route) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: route._id,
										children: [
											route.routeCode,
											" · ",
											route.routeName,
											" (",
											route.locality,
											")"
										]
									}, route._id))]
								})] })]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [
							includeSubscription && canCreateSubscriptionInShop && activeSubscriptionProducts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-xl border border-slate-200",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowScheduleAdvanced((v) => !v),
									className: "flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.onboarding.scheduleAdvancedToggle") }), showScheduleAdvanced ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-4 w-4 text-slate-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 text-slate-500" })]
								}), showScheduleAdvanced && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-t border-slate-200 p-4 space-y-3.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:subscriptions.formModal.fields.frequencyLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: frequency,
												onChange: (e) => setFrequency(e.target.value),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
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
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:customers.onboarding.endDateLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "date",
												value: endDateExclusive,
												onChange: (e) => setEndDateExclusive(e.target.value),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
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
													onClick: () => setSelectedWeekdays((prev) => prev.includes(w.value) ? prev.filter((d) => d !== w.value) : [...prev, w.value]),
													className: `min-h-[38px] min-w-[46px] rounded-xl border px-2.5 py-1 text-xs font-semibold cursor-pointer ${active ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`,
													children: t(`common:weekdaysShort.${w.shortKey}`)
												}, w.value);
											})
										})] }),
										frequency === "EVERY_N_DAYS" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:subscriptions.formModal.fields.intervalDaysLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 2,
											max: 90,
											value: intervalDaysInput,
											onChange: (e) => setIntervalDaysInput(e.target.value),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:subscriptions.formModal.fields.pricingModeLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: pricingMode,
												onChange: (e) => setPricingMode(e.target.value),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "STANDARD_RATE",
													children: t("shop:subscriptions.formModal.fields.standardRateOption")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "CUSTOMER_FIXED_RATE",
													children: t("shop:subscriptions.formModal.fields.customerFixedOption")
												})]
											})] }), pricingMode === "CUSTOMER_FIXED_RATE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:customers.onboarding.customRateRupeesLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												step: "0.01",
												min: "0.01",
												value: fixedPriceRupees,
												onChange: (e) => setFixedPriceRupees(e.target.value),
												placeholder: "60",
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
											})] })]
										}),
										fulfilmentMode === "HYBRID" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-semibold text-slate-800",
													children: t("shop:customers.onboarding.hybridScheduleTitle")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "grid grid-cols-1 gap-2.5 sm:grid-cols-3",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
															className: "mb-1 block text-[11px] font-medium text-slate-700",
															children: t("shop:subscriptions.fulfilment.defaultModeLabel")
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
															value: hybridDefaultMode,
															onChange: (e) => setHybridDefaultMode(e.target.value),
															className: "min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs",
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
															className: "min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs",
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
															className: "min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs",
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
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-cols-7 gap-1",
													children: WEEKDAY_OPTIONS.map((w) => {
														const isPickup = (hybridWeekdayModes[w.value] ?? hybridDefaultMode) === "STORE_PICKUP";
														return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => setHybridWeekdayModes((prev) => ({
																...prev,
																[w.value]: isPickup ? "HOME_DELIVERY" : "STORE_PICKUP"
															})),
															className: `flex min-h-[44px] flex-col items-center justify-center rounded-lg border px-1 py-1 text-[11px] font-semibold cursor-pointer ${isPickup ? "border-indigo-300 bg-indigo-50 text-indigo-900" : "border-teal-300 bg-teal-50 text-teal-900"}`,
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`common:weekdaysShort.${w.shortKey}`) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[9px] opacity-80",
																children: isPickup ? t("shop:subscriptions.fulfilment.shortPickup") : t("shop:subscriptions.fulfilment.shortDelivery")
															})]
														}, w.value);
													})
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.onboarding.subscriptionNotesLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: subscriptionNotes,
											onChange: (e) => setSubscriptionNotes(e.target.value),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
										})] })
									]
								})]
							}),
							includeSubscription && canCreateSubscriptionInShop && activeSubscriptionProducts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-xl border border-slate-200",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowMoreProducts((v) => !v),
									className: "flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [t("shop:customers.onboarding.moreProductsToggle"), additionalSubs.length > 0 ? ` (${additionalSubs.length})` : ""] }), showMoreProducts ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-4 w-4 text-slate-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 text-slate-500" })]
								}), showMoreProducts && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-t border-slate-200 p-4 space-y-3",
									children: [additionalSubs.map((extra, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-semibold text-slate-700",
												children: t("shop:customers.onboarding.additionalLineLabel", { index: idx + 1 })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setAdditionalSubs((prev) => prev.filter((item) => item.id !== extra.id)),
												className: "inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.onboarding.removeLineBtn") })]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 gap-2.5 sm:grid-cols-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
													value: extra.productId,
													onChange: (e) => {
														const nextProd = activeSubscriptionProducts.find((p) => p._id === e.target.value);
														setAdditionalSubs((prev) => prev.map((item) => item.id === extra.id ? {
															...item,
															productId: e.target.value,
															quantityInput: getDefaultQuantityInput(nextProd ?? null)
														} : item));
													},
													className: "min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs",
													children: activeSubscriptionProducts.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
														value: p._id,
														children: [
															p.name,
															" (",
															p.displayUnit,
															")"
														]
													}, p._id))
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													inputMode: "decimal",
													value: extra.quantityInput,
													onChange: (e) => setAdditionalSubs((prev) => prev.map((item) => item.id === extra.id ? {
														...item,
														quantityInput: e.target.value
													} : item)),
													className: "min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
													value: extra.shift,
													onChange: (e) => setAdditionalSubs((prev) => prev.map((item) => item.id === extra.id ? {
														...item,
														shift: e.target.value
													} : item)),
													className: "min-h-[40px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "MORNING",
															children: t("shop:customers.shifts.MORNING")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "EVENING",
															children: t("shop:customers.shifts.EVENING")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "BOTH",
															children: t("shop:customers.shifts.BOTH")
														})
													]
												})
											]
										})]
									}, extra.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: addExtraSubscriptionRow,
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.onboarding.addAnotherProductBtn") })]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-xl border border-slate-200",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowBalanceSection((v) => !v),
									className: "flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.form.openingBalanceToggle") }), showBalanceSection ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-4 w-4 text-slate-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 text-slate-500" })]
								}), showBalanceSection && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-t border-slate-200 p-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.balanceTypeLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: openingBalanceType,
											onChange: (e) => {
												const next = e.target.value;
												setOpeningBalanceType(next);
												if (next === "NONE") setOpeningBalanceRupees("");
											},
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "NONE",
													children: t("shop:customers.form.balanceNoneOption")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "DUE",
													children: t("shop:customers.form.balanceDueOption")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "ADVANCE",
													children: t("shop:customers.form.balanceAdvanceOption")
												})
											]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.amountInrLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											step: "0.01",
											min: "0",
											disabled: openingBalanceType === "NONE",
											value: openingBalanceRupees,
											onChange: (e) => setOpeningBalanceRupees(e.target.value),
											placeholder: "0.00",
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-100"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.asOfDateLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											disabled: openingBalanceType === "NONE",
											value: openingBalanceAsOfDate,
											onChange: (e) => setOpeningBalanceAsOfDate(e.target.value),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-100"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "sm:col-span-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:customers.form.balanceNotesLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												disabled: openingBalanceType === "NONE",
												value: openingBalanceNotes,
												onChange: (e) => setOpeningBalanceNotes(e.target.value),
												placeholder: t("shop:customers.form.balanceNotesPlaceholder"),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
											})]
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-xl border border-slate-200",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowAdditionalCustomer((v) => !v),
									className: "flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.form.optionalContactToggle") }), showAdditionalCustomer ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-4 w-4 text-slate-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 text-slate-500" })]
								}), showAdditionalCustomer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-t border-slate-200 p-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "sm:col-span-2 flex flex-wrap items-center justify-between gap-2",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "flex min-h-[40px] items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: sameAsMobile,
													onChange: (e) => setSameAsMobile(e.target.checked),
													className: "h-4 w-4 rounded border-slate-300 text-teal-700"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.form.sameAsMobile") })]
											})
										}),
										!sameAsMobile && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.whatsappLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "tel",
											inputMode: "tel",
											value: whatsappNumber,
											onChange: (e) => setWhatsappNumber(e.target.value),
											placeholder: t("shop:customers.form.whatsappPlaceholder"),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.alternateMobileLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "tel",
											inputMode: "tel",
											value: alternateMobile,
											onChange: (e) => setAlternateMobile(e.target.value),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.emailLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "email",
											value: email,
											onChange: (e) => setEmail(e.target.value),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.flatLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: flatNumber,
											onChange: (e) => setFlatNumber(e.target.value),
											placeholder: t("shop:customers.form.flatPlaceholder"),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.buildingLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: buildingName,
											onChange: (e) => setBuildingName(e.target.value),
											placeholder: t("shop:customers.form.buildingPlaceholder"),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.localityLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: locality,
											onChange: (e) => setLocality(e.target.value),
											placeholder: t("shop:customers.form.localityPlaceholder"),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.landmarkLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: landmark,
											onChange: (e) => setLandmark(e.target.value),
											placeholder: t("shop:customers.form.landmarkPlaceholder"),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "sm:col-span-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:customers.form.addressLine2Label")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: addressLine2,
												onChange: (e) => setAddressLine2(e.target.value),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.cityLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: city,
											onChange: (e) => setCity(e.target.value),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.stateLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: stateVal,
											onChange: (e) => setStateVal(e.target.value),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.postalCodeLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: postalCode,
											onChange: (e) => setPostalCode(e.target.value),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.stopSequenceLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 1,
											value: deliverySequence,
											onChange: (e) => setDeliverySequence(e.target.value),
											placeholder: t("shop:customers.form.stopSequencePlaceholder"),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.customerSinceLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											value: customerSince,
											onChange: (e) => setCustomerSince(e.target.value),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "sm:col-span-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:customers.form.deliveryInstructionsLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: deliveryInstructions,
												onChange: (e) => setDeliveryInstructions(e.target.value),
												placeholder: t("shop:customers.form.deliveryInstructionsPlaceholder"),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "sm:col-span-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:customers.form.internalNotesLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: notes,
												onChange: (e) => setNotes(e.target.value),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
											})]
										})
									]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
							children: t("common:actions.cancel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: mutation.isPending,
							className: "min-h-[44px] rounded-xl bg-teal-700 px-6 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer whitespace-nowrap",
							children: mutation.isPending ? t("common:actions.saving") : t("shop:customers.form.saveCustomer")
						})]
					})
				]
			})]
		})
	});
}
// src/features/shop/CustomerFormModal.tsx
function buildInitialState(customer, defaultCity, defaultState) {
	const sameAsMobile = !customer || !customer.whatsappNumber || customer.whatsappNumber === customer.mobile;
	return {
		fullName: customer?.fullName ?? "",
		mobile: customer?.mobile ?? "",
		sameAsMobile,
		whatsappNumber: customer?.whatsappNumber ?? "",
		alternateMobile: customer?.alternateMobile ?? "",
		email: customer?.email ?? "",
		addressLine1: customer?.addressLine1 ?? "",
		addressLine2: customer?.addressLine2 ?? "",
		flatNumber: customer?.flatNumber ?? "",
		buildingName: customer?.buildingName ?? "",
		locality: customer?.locality ?? "",
		landmark: customer?.landmark ?? "",
		city: customer?.city ?? defaultCity ?? "",
		state: customer?.state ?? defaultState ?? "",
		postalCode: customer?.postalCode ?? "",
		assignedEmployeeId: customer?.assignedEmployeeId ?? "",
		routeId: customer?.routeId ?? "",
		deliverySequence: customer?.deliverySequence !== null && customer?.deliverySequence !== void 0 ? String(customer.deliverySequence) : "",
		preferredShift: customer?.preferredShift ?? "MORNING",
		deliveryInstructions: customer?.deliveryInstructions ?? "",
		customerSince: customer?.customerSince ?? getTodayIstIsoDate(),
		openingBalanceType: customer?.openingBalanceType ?? "NONE",
		openingBalanceRupees: customer && customer.openingBalancePaise > 0 ? String(customer.openingBalancePaise / 100) : "",
		openingBalanceAsOfDate: customer?.openingBalanceAsOfDate ?? getTodayIstIsoDate(),
		openingBalanceNotes: customer?.openingBalanceNotes ?? "",
		notes: customer?.notes ?? ""
	};
}
function CustomerFormModal(props) {
	if (!props.customer) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UnifiedCustomerOnboardingForm, {
		usage: props.usage,
		employees: props.employees,
		routes: props.routes,
		defaultCity: props.defaultCity,
		defaultState: props.defaultState,
		onClose: props.onClose,
		onSaved: props.onSaved,
		onRequestReactivate: props.onRequestReactivate
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerEditFormModal, { ...props });
}
function CustomerEditFormModal({ customer, usage, employees, routes, defaultCity, defaultState, onClose, onSaved, onRequestReactivate }) {
	const { t } = useTranslation(["shop", "common"]);
	const isEdit = Boolean(customer);
	const queryClient = useQueryClient();
	const [form, setForm] = (0, import_react.useState)(() => buildInitialState(customer, defaultCity, defaultState));
	const [allowSharedMobile, setAllowSharedMobile] = (0, import_react.useState)(false);
	const [showOptionalContact, setShowOptionalContact] = (0, import_react.useState)(isEdit);
	const [showAssignmentSection, setShowAssignmentSection] = (0, import_react.useState)(isEdit);
	const [showBalanceSection, setShowBalanceSection] = (0, import_react.useState)(Boolean(customer && customer.openingBalanceType !== "NONE"));
	const [formError, setFormError] = (0, import_react.useState)(null);
	const [successBanner, setSuccessBanner] = (0, import_react.useState)(null);
	const [duplicateResult, setDuplicateResult] = (0, import_react.useState)({
		activeMatches: [],
		inactiveMatches: []
	});
	const activeEmployees = employees.filter((e) => e.status === "ACTIVE");
	const activeRoutes = routes.filter((r) => r.status === "ACTIVE");
	(0, import_react.useEffect)(() => {
		if (isEdit) return;
		const normMobile = normalizeIndianDigits(form.mobile);
		const normWa = form.sameAsMobile ? null : normalizeIndianDigits(form.whatsappNumber);
		const hasNameAndAddr = form.fullName.trim().length >= 2 && form.addressLine1.trim().length >= 3;
		if (!normMobile && !normWa && !hasNameAndAddr) {
			setDuplicateResult({
				activeMatches: [],
				inactiveMatches: []
			});
			return;
		}
		const timer = window.setTimeout(() => {
			customerApi.checkDuplicate({
				mobile: normMobile ?? void 0,
				whatsappNumber: normWa ?? void 0,
				fullName: hasNameAndAddr ? form.fullName.trim() : void 0,
				addressLine1: hasNameAndAddr ? form.addressLine1.trim() : void 0
			}).then((res) => {
				setDuplicateResult({
					activeMatches: res.activeMatches,
					inactiveMatches: res.inactiveMatches
				});
			}).catch(() => {});
		}, 350);
		return () => window.clearTimeout(timer);
	}, [
		isEdit,
		form.mobile,
		form.sameAsMobile,
		form.whatsappNumber,
		form.fullName,
		form.addressLine1
	]);
	const mutation = useMutation({
		mutationFn: async (vars) => {
			const openingBalancePaise = form.openingBalanceType === "NONE" ? 0 : Math.round(Number(form.openingBalanceRupees || 0) * 100);
			if (form.openingBalanceType !== "NONE" && (!Number.isFinite(openingBalancePaise) || openingBalancePaise <= 0)) throw new Error(t("shop:customers.form.validation.invalidOpeningBalance"));
			const seqNum = form.deliverySequence.trim() ? Number.parseInt(form.deliverySequence.trim(), 10) : null;
			if (seqNum !== null && (!Number.isInteger(seqNum) || seqNum < 1)) throw new Error(t("shop:customers.form.validation.invalidSequence"));
			const basePayload = {
				fullName: form.fullName.trim(),
				mobile: form.mobile.trim(),
				whatsappNumber: form.sameAsMobile ? form.mobile.trim() : form.whatsappNumber.trim() || null,
				alternateMobile: form.alternateMobile.trim() || null,
				email: form.email.trim() || null,
				addressLine1: form.addressLine1.trim(),
				addressLine2: form.addressLine2.trim() || null,
				flatNumber: form.flatNumber.trim() || null,
				buildingName: form.buildingName.trim() || null,
				locality: form.locality.trim() || null,
				landmark: form.landmark.trim() || null,
				city: form.city.trim() || null,
				state: form.state.trim() || null,
				postalCode: form.postalCode.trim() || null,
				assignedEmployeeId: form.assignedEmployeeId || null,
				routeId: form.routeId || null,
				deliverySequence: seqNum,
				preferredShift: form.preferredShift,
				deliveryInstructions: form.deliveryInstructions.trim() || null,
				customerSince: form.customerSince || void 0,
				notes: form.notes.trim() || null
			};
			const openingBalanceFields = customer?.openingBalanceConsumed ? {} : {
				openingBalanceType: form.openingBalanceType,
				openingBalancePaise,
				openingBalanceAsOfDate: form.openingBalanceType === "NONE" ? null : form.openingBalanceAsOfDate || getTodayIstIsoDate(),
				openingBalanceNotes: form.openingBalanceNotes.trim() || null
			};
			if (isEdit && customer) return {
				customer: await customerApi.update(customer._id, {
					...basePayload,
					...openingBalanceFields
				}),
				addAnother: false
			};
			return {
				customer: await customerApi.create({
					...basePayload,
					...openingBalanceFields,
					allowSharedMobile
				}),
				addAnother: vars.addAnother
			};
		},
		onSuccess: async ({ customer: saved, addAnother }) => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customers"] }),
				queryClient.invalidateQueries({ queryKey: ["customer-detail", saved._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-opening-balance-history", saved._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-assignment-history", saved._id] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-subscription"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-employees"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-routes"] })
			]);
			onSaved?.(saved);
			if (addAnother) {
				setForm(buildInitialState(null, defaultCity, defaultState));
				setAllowSharedMobile(false);
				setDuplicateResult({
					activeMatches: [],
					inactiveMatches: []
				});
				setFormError(null);
				setSuccessBanner(t("shop:customers.form.savedAddAnotherSuccess", {
					name: saved.fullName,
					code: saved.customerCode
				}));
			} else onClose();
		},
		onError: (err) => {
			setSuccessBanner(null);
			if (err instanceof ApiClientError) {
				setFormError(err.message);
				const details = err.details;
				if (details?.activeMatches || details?.inactiveMatches) setDuplicateResult({
					activeMatches: details.activeMatches ?? [],
					inactiveMatches: details.inactiveMatches ?? []
				});
			} else if (err instanceof Error) setFormError(err.message);
			else setFormError(t("shop:customers.form.validation.saveError"));
		}
	});
	const handleSubmit = (e, addAnother = false) => {
		e.preventDefault();
		setFormError(null);
		setSuccessBanner(null);
		if (form.fullName.trim().length < 2) {
			setFormError(t("shop:customers.form.validation.nameTooShort"));
			return;
		}
		if (!normalizeIndianDigits(form.mobile)) {
			setFormError(t("shop:customers.form.validation.invalidMobile"));
			return;
		}
		if (!form.sameAsMobile && form.whatsappNumber.trim() && !normalizeIndianDigits(form.whatsappNumber)) {
			setFormError(t("shop:customers.form.validation.invalidWhatsapp"));
			return;
		}
		if (form.addressLine1.trim().length < 2) {
			setFormError(t("shop:customers.form.validation.addressRequired"));
			return;
		}
		mutation.mutate({ addAnother });
	};
	const hasDuplicateWarning = !isEdit && (duplicateResult.activeMatches.length > 0 || duplicateResult.inactiveMatches.length > 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "customer-form-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, {
						className: "h-5 w-5 text-teal-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "customer-form-title",
						className: "text-base font-semibold text-slate-900",
						children: isEdit ? t("shop:customers.form.editTitle", { code: customer?.customerCode ?? "" }) : t("shop:customers.form.addTitle")
					}), !isEdit && usage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 tabular-nums",
						children: t("shop:customers.form.slotsAvailable", {
							remaining: usage.remainingCustomerSlots,
							limit: usage.customerLimit
						})
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": t("common:actions.close"),
					className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: (e) => handleSubmit(e, false),
				className: "p-5 space-y-5",
				children: [
					successBanner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900",
						children: successBanner
					}),
					!isEdit && usage && usage.remainingCustomerSlots === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900 flex items-start gap-2.5",
						role: "alert",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: t("shop:customers.form.limitReachedTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5",
							children: t("shop:customers.form.limitReachedBody", { limit: usage.customerLimit })
						})] })]
					}),
					formError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
						role: "alert",
						children: formError
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-xs font-semibold uppercase tracking-wide text-slate-500",
								children: t("shop:customers.form.essentialDetails")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "cust-fullName",
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:customers.form.customerNameLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "cust-fullName",
								type: "text",
								required: true,
								value: form.fullName,
								onChange: (e) => setForm((f) => ({
									...f,
									fullName: e.target.value
								})),
								placeholder: t("shop:customers.form.customerNamePlaceholder"),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-700 focus:outline-none"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "cust-mobile",
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.mobileLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "cust-mobile",
									type: "tel",
									inputMode: "tel",
									required: true,
									value: form.mobile,
									onChange: (e) => setForm((f) => ({
										...f,
										mobile: e.target.value
									})),
									placeholder: t("shop:customers.form.mobilePlaceholder"),
									className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-teal-700 focus:outline-none"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-col justify-end",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex min-h-[44px] items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: form.sameAsMobile,
											onChange: (e) => setForm((f) => ({
												...f,
												sameAsMobile: e.target.checked
											})),
											className: "h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.form.sameAsMobile") })]
									})
								})]
							}),
							!form.sameAsMobile && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "cust-whatsapp",
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:customers.form.whatsappLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "cust-whatsapp",
								type: "tel",
								inputMode: "tel",
								value: form.whatsappNumber,
								onChange: (e) => setForm((f) => ({
									...f,
									whatsappNumber: e.target.value
								})),
								placeholder: t("shop:customers.form.whatsappPlaceholder"),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-teal-700 focus:outline-none"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "cust-address",
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:customers.form.addressLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								id: "cust-address",
								rows: 2,
								required: true,
								value: form.addressLine1,
								onChange: (e) => setForm((f) => ({
									...f,
									addressLine1: e.target.value
								})),
								placeholder: t("shop:customers.form.addressPlaceholder"),
								className: "w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-700 focus:outline-none"
							})] })
						]
					}),
					hasDuplicateWarning && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3 text-xs text-amber-950",
						role: "alert",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5 flex-1",
								children: [
									duplicateResult.inactiveMatches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold",
											children: t("shop:customers.form.inactiveDuplicateTitle")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-amber-900",
											children: t("shop:customers.form.inactiveDuplicateHint")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
											className: "mt-1.5 space-y-1.5",
											children: duplicateResult.inactiveMatches.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
												className: "flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-2 border border-amber-200",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono font-semibold",
														children: m.customerCode
													}),
													" ",
													"· ",
													m.fullName,
													" · ",
													formatMobileDisplay(m.mobile)
												] }), onRequestReactivate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => onRequestReactivate(m._id),
													className: "rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
													children: t("shop:customers.form.reactivateInstead")
												})]
											}, m._id))
										})
									] }),
									duplicateResult.activeMatches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold",
										children: t("shop:customers.form.activeDuplicateTitle")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "mt-1 space-y-1",
										children: duplicateResult.activeMatches.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-semibold",
												children: m.customerCode
											}),
											" ",
											"· ",
											m.fullName,
											" (",
											m.status,
											") ·",
											" ",
											formatMobileDisplay(m.mobile),
											" — ",
											m.addressLine1
										] }, m._id))
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-start gap-2 pt-1.5 font-medium text-amber-950 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: allowSharedMobile,
											onChange: (e) => setAllowSharedMobile(e.target.checked),
											className: "mt-0.5 h-4 w-4 rounded border-amber-400 text-teal-700"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.form.allowSharedMobile") })]
									})
								]
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setShowOptionalContact((v) => !v),
							className: "flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.form.optionalContactToggle") }), showOptionalContact ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-4 w-4 text-slate-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 text-slate-500" })]
						}), showOptionalContact && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "border-t border-slate-200 p-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.flatLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: form.flatNumber,
									onChange: (e) => setForm((f) => ({
										...f,
										flatNumber: e.target.value
									})),
									placeholder: t("shop:customers.form.flatPlaceholder"),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.buildingLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: form.buildingName,
									onChange: (e) => setForm((f) => ({
										...f,
										buildingName: e.target.value
									})),
									placeholder: t("shop:customers.form.buildingPlaceholder"),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.localityLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: form.locality,
									onChange: (e) => setForm((f) => ({
										...f,
										locality: e.target.value
									})),
									placeholder: t("shop:customers.form.localityPlaceholder"),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.landmarkLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: form.landmark,
									onChange: (e) => setForm((f) => ({
										...f,
										landmark: e.target.value
									})),
									placeholder: t("shop:customers.form.landmarkPlaceholder"),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:customers.form.addressLine2Label")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: form.addressLine2,
										onChange: (e) => setForm((f) => ({
											...f,
											addressLine2: e.target.value
										})),
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.cityLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: form.city,
									onChange: (e) => setForm((f) => ({
										...f,
										city: e.target.value
									})),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.stateLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: form.state,
									onChange: (e) => setForm((f) => ({
										...f,
										state: e.target.value
									})),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.postalCodeLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: form.postalCode,
									onChange: (e) => setForm((f) => ({
										...f,
										postalCode: e.target.value
									})),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.alternateMobileLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "tel",
									inputMode: "tel",
									value: form.alternateMobile,
									onChange: (e) => setForm((f) => ({
										...f,
										alternateMobile: e.target.value
									})),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:customers.form.emailLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "email",
										value: form.email,
										onChange: (e) => setForm((f) => ({
											...f,
											email: e.target.value
										})),
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
									})]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setShowAssignmentSection((v) => !v),
							className: "flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.form.assignmentToggle") }), showAssignmentSection ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-4 w-4 text-slate-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 text-slate-500" })]
						}), showAssignmentSection && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "border-t border-slate-200 p-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.preferredShiftLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: form.preferredShift,
									onChange: (e) => setForm((f) => ({
										...f,
										preferredShift: e.target.value
									})),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "MORNING",
											children: t("shop:customers.shifts.MORNING")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "EVENING",
											children: t("shop:customers.shifts.EVENING")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "BOTH",
											children: t("shop:customers.shifts.BOTH")
										})
									]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.customerSinceLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: form.customerSince,
									onChange: (e) => setForm((f) => ({
										...f,
										customerSince: e.target.value
									})),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.assignedEmployeeLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: form.assignedEmployeeId,
									onChange: (e) => setForm((f) => ({
										...f,
										assignedEmployeeId: e.target.value
									})),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: t("shop:customers.form.unassignedOption")
									}), activeEmployees.map((emp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: emp._id,
										children: [
											emp.employeeCode,
											" · ",
											emp.fullName
										]
									}, emp._id))]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.deliveryRouteLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: form.routeId,
									onChange: (e) => setForm((f) => ({
										...f,
										routeId: e.target.value
									})),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: t("shop:customers.form.noRouteOption")
									}), activeRoutes.map((route) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: route._id,
										children: [
											route.routeCode,
											" · ",
											route.routeName,
											" (",
											route.locality,
											")"
										]
									}, route._id))]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:customers.form.stopSequenceLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 1,
									value: form.deliverySequence,
									onChange: (e) => setForm((f) => ({
										...f,
										deliverySequence: e.target.value
									})),
									placeholder: t("shop:customers.form.stopSequencePlaceholder"),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:customers.form.deliveryInstructionsLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: form.deliveryInstructions,
										onChange: (e) => setForm((f) => ({
											...f,
											deliveryInstructions: e.target.value
										})),
										placeholder: t("shop:customers.form.deliveryInstructionsPlaceholder"),
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:customers.form.internalNotesLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: form.notes,
										onChange: (e) => setForm((f) => ({
											...f,
											notes: e.target.value
										})),
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
									})]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl border border-slate-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setShowBalanceSection((v) => !v),
							className: "flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-800 hover:bg-slate-50 rounded-xl cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.form.openingBalanceToggle") }), showBalanceSection ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-4 w-4 text-slate-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 text-slate-500" })]
						}), showBalanceSection && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "border-t border-slate-200 p-4 space-y-3.5",
							children: customer?.openingBalanceConsumed ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-4 w-4 shrink-0 text-slate-500 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:customers.form.openingBalanceLocked") })]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-3.5 sm:grid-cols-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:customers.form.balanceTypeLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: form.openingBalanceType,
										onChange: (e) => setForm((f) => ({
											...f,
											openingBalanceType: e.target.value,
											openingBalanceRupees: e.target.value === "NONE" ? "" : f.openingBalanceRupees
										})),
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "NONE",
												children: t("shop:customers.form.balanceNoneOption")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "DUE",
												children: t("shop:customers.form.balanceDueOption")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "ADVANCE",
												children: t("shop:customers.form.balanceAdvanceOption")
											})
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:customers.form.amountInrLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										step: "0.01",
										min: "0",
										disabled: form.openingBalanceType === "NONE",
										value: form.openingBalanceRupees,
										onChange: (e) => setForm((f) => ({
											...f,
											openingBalanceRupees: e.target.value
										})),
										placeholder: "0.00",
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-100"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:customers.form.asOfDateLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										disabled: form.openingBalanceType === "NONE",
										value: form.openingBalanceAsOfDate,
										onChange: (e) => setForm((f) => ({
											...f,
											openingBalanceAsOfDate: e.target.value
										})),
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-100"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "sm:col-span-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:customers.form.balanceNotesLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											disabled: form.openingBalanceType === "NONE",
											value: form.openingBalanceNotes,
											onChange: (e) => setForm((f) => ({
												...f,
												openingBalanceNotes: e.target.value
											})),
											placeholder: t("shop:customers.form.balanceNotesPlaceholder"),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
										})]
									})
								]
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onClose,
								className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.cancel")
							}),
							!isEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: mutation.isPending,
								onClick: (e) => handleSubmit(e, true),
								className: "min-h-[44px] rounded-xl border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60 cursor-pointer whitespace-nowrap",
								children: mutation.isPending ? t("common:actions.saving") : t("shop:customers.form.saveAndAddAnother")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: mutation.isPending,
								className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer whitespace-nowrap",
								children: mutation.isPending ? t("common:actions.saving") : isEdit ? t("shop:customers.form.saveChanges") : t("shop:customers.form.saveCustomer")
							})
						]
					})
				]
			})]
		})
	});
}
export { formatPaiseForInput as i, computeLiveSubscriptionEstimate as n, formatBaseQuantityForInput as r, CustomerFormModal as t };
