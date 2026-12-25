import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { At as Clock, B as Plus, P as RefreshCw, Rt as CircleCheck, Y as Minus, Yt as CalendarOff, b as SlidersHorizontal, cn as require_react, ct as Info, h as Sun, nn as ArrowLeft, t as X, tn as ArrowRight, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as customerPortalApi } from "./customerPortalApi-BlubOeQA.js";
import { C as getTodayIstIsoDate, g as formatQuantityWithUnit, l as formatFrequencyLabel, p as formatPaiseToInr } from "./formatters-CO7nw2SC.js";
import { n as formatBusinessDateShort } from "./customerPortalDisplay-D7q_uQBe.js";
// src/features/customer/CustomerMilkRequestModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var ALL_WEEKDAYS = [
	"MONDAY",
	"TUESDAY",
	"WEDNESDAY",
	"THURSDAY",
	"FRIDAY",
	"SATURDAY",
	"SUNDAY"
];
var REQUEST_TYPE_OPTIONS = [
	{
		type: "SKIP_DELIVERY",
		Icon: CalendarOff
	},
	{
		type: "QUANTITY_OVERRIDE",
		Icon: SlidersHorizontal
	},
	{
		type: "EXTRA_MILK",
		Icon: Plus
	},
	{
		type: "VACATION",
		Icon: Sun
	},
	{
		type: "VACATION_RESUME",
		Icon: RefreshCw
	},
	{
		type: "SUBSCRIPTION_CHANGE",
		Icon: RefreshCw
	}
];
function createIdempotencyKey() {
	try {
		if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return `creq_${crypto.randomUUID()}`;
	} catch {}
	return `creq_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}
function CustomerMilkRequestModal({ open, onClose, prefill, onSubmitted }) {
	const { t, i18n } = useTranslation(["auth", "common"]);
	const queryClient = useQueryClient();
	const intlLocale = i18n.language;
	const optionsQuery = useQuery({
		queryKey: ["customer-portal-request-options"],
		queryFn: () => customerPortalApi.getRequestOptions(),
		enabled: open
	});
	const options = optionsQuery.data;
	const todayIst = options?.todayIst ?? getTodayIstIsoDate();
	const maxDateIst = options?.maxDateIst;
	const activeSubscriptions = (0, import_react.useMemo)(() => (options?.subscriptions ?? []).filter((s) => s.status === "ACTIVE"), [options?.subscriptions]);
	const allSubscriptions = options?.subscriptions ?? [];
	const extraProducts = options?.extraProducts ?? [];
	const activeVacations = options?.activeVacations ?? [];
	const [step, setStep] = (0, import_react.useState)(1);
	const [requestType, setRequestType] = (0, import_react.useState)("SKIP_DELIVERY");
	const [startDate, setStartDate] = (0, import_react.useState)(todayIst);
	const [endDateInclusive, setEndDateInclusive] = (0, import_react.useState)(todayIst);
	const [applicableShift, setApplicableShift] = (0, import_react.useState)("ALL_SHIFTS");
	const [subscriptionId, setSubscriptionId] = (0, import_react.useState)("");
	const [extraSourceMode, setExtraSourceMode] = (0, import_react.useState)("SUBSCRIPTION");
	const [productId, setProductId] = (0, import_react.useState)("");
	const [targetExceptionId, setTargetExceptionId] = (0, import_react.useState)("");
	const [quantityBase, setQuantityBase] = (0, import_react.useState)(1e3);
	const [subNewQuantityBase, setSubNewQuantityBase] = (0, import_react.useState)(1e3);
	const [subNewShift, setSubNewShift] = (0, import_react.useState)("MORNING");
	const [subNewFrequency, setSubNewFrequency] = (0, import_react.useState)("DAILY");
	const [subNewWeekdays, setSubNewWeekdays] = (0, import_react.useState)([]);
	const [subNewIntervalDays, setSubNewIntervalDays] = (0, import_react.useState)(2);
	const [subNewStatus, setSubNewStatus] = (0, import_react.useState)("ACTIVE");
	const [reason, setReason] = (0, import_react.useState)("");
	const [previewData, setPreviewData] = (0, import_react.useState)(null);
	const [errorMessage, setErrorMessage] = (0, import_react.useState)(null);
	const [idempotencyKey, setIdempotencyKey] = (0, import_react.useState)("");
	const [submittedCode, setSubmittedCode] = (0, import_react.useState)(null);
	const [submittedAutoApplied, setSubmittedAutoApplied] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const defaultType = prefill?.requestType ?? "SKIP_DELIVERY";
		const initialDate = prefill?.startDate && prefill.startDate >= todayIst ? prefill.startDate : todayIst;
		setStep(1);
		setRequestType(defaultType);
		setStartDate(initialDate);
		setEndDateInclusive(prefill?.endDateInclusive && prefill.endDateInclusive >= initialDate ? prefill.endDateInclusive : initialDate);
		setApplicableShift("ALL_SHIFTS");
		setSubscriptionId(prefill?.subscriptionId ?? "");
		setTargetExceptionId(prefill?.targetExceptionId ?? "");
		setProductId("");
		setReason("");
		setPreviewData(null);
		setErrorMessage(null);
		setSubmittedCode(null);
		setSubmittedAutoApplied(false);
		setIdempotencyKey(createIdempotencyKey());
	}, [
		open,
		prefill,
		todayIst
	]);
	(0, import_react.useEffect)(() => {
		if (!open || !options) return;
		const targetList = requestType === "SUBSCRIPTION_CHANGE" ? allSubscriptions : activeSubscriptions;
		if (!subscriptionId && targetList.length > 0) {
			const first = targetList[0];
			setSubscriptionId(first._id);
			setQuantityBase(first.quantityBase);
			setSubNewQuantityBase(first.quantityBase);
			setSubNewShift(first.deliveryShift);
			setSubNewFrequency(first.frequency);
			setSubNewWeekdays(first.selectedWeekdays);
			setSubNewIntervalDays(first.intervalDays ?? 2);
			setSubNewStatus(first.status);
		} else if (subscriptionId) {
			const match = allSubscriptions.find((s) => s._id === subscriptionId);
			if (match) {
				setQuantityBase((prev) => prev > 0 ? prev : match.quantityBase);
				setSubNewQuantityBase(match.quantityBase);
				setSubNewShift(match.deliveryShift);
				setSubNewFrequency(match.frequency);
				setSubNewWeekdays(match.selectedWeekdays);
				setSubNewIntervalDays(match.intervalDays ?? 2);
				setSubNewStatus(match.status);
			}
		}
		if (!productId && extraProducts.length > 0) setProductId(extraProducts[0]._id);
		if (!targetExceptionId && activeVacations.length > 0) setTargetExceptionId(activeVacations[0]._id);
	}, [
		open,
		options,
		requestType,
		activeSubscriptions,
		allSubscriptions,
		extraProducts,
		activeVacations,
		subscriptionId,
		productId,
		targetExceptionId
	]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const onKeyDown = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [open, onClose]);
	const selectedSub = (0, import_react.useMemo)(() => allSubscriptions.find((s) => s._id === subscriptionId) ?? null, [allSubscriptions, subscriptionId]);
	const selectedExtraProduct = (0, import_react.useMemo)(() => extraProducts.find((p) => p._id === productId) ?? null, [extraProducts, productId]);
	const selectedVacation = (0, import_react.useMemo)(() => activeVacations.find((v) => v._id === targetExceptionId) ?? null, [activeVacations, targetExceptionId]);
	const activeQuantityProduct = requestType === "EXTRA_MILK" && extraSourceMode === "PRODUCT" ? selectedExtraProduct : selectedSub;
	const minQty = activeQuantityProduct?.minimumQuantityBase ?? 250;
	const stepQty = activeQuantityProduct?.quantityStepBase ?? 250;
	const handleSelectSubscription = (subId) => {
		setSubscriptionId(subId);
		const sub = allSubscriptions.find((s) => s._id === subId);
		if (!sub) return;
		setQuantityBase(requestType === "EXTRA_MILK" ? sub.minimumQuantityBase : sub.quantityBase);
		setSubNewQuantityBase(sub.quantityBase);
		setSubNewShift(sub.deliveryShift);
		setSubNewFrequency(sub.frequency);
		setSubNewWeekdays(sub.selectedWeekdays);
		setSubNewIntervalDays(sub.intervalDays ?? 2);
		setSubNewStatus(sub.status);
	};
	const handleSelectType = (nextType) => {
		setRequestType(nextType);
		setErrorMessage(null);
		setPreviewData(null);
		if (nextType === "EXTRA_MILK") {
			if (activeSubscriptions.length > 0) {
				setExtraSourceMode("SUBSCRIPTION");
				const sub = selectedSub ?? activeSubscriptions[0];
				setSubscriptionId(sub._id);
				setQuantityBase(sub.minimumQuantityBase);
				setApplicableShift(sub.deliveryShift);
			} else {
				setExtraSourceMode("PRODUCT");
				setApplicableShift("MORNING");
				if (extraProducts[0]) {
					setProductId(extraProducts[0]._id);
					setQuantityBase(extraProducts[0].minimumQuantityBase);
				}
			}
		} else if (nextType === "QUANTITY_OVERRIDE" && selectedSub) setQuantityBase(selectedSub.quantityBase + selectedSub.quantityStepBase);
		else if (nextType === "VACATION") {
			setApplicableShift("ALL_SHIFTS");
			if (endDateInclusive < startDate) setEndDateInclusive(startDate);
		} else if (nextType === "VACATION_RESUME" && activeVacations[0]) {
			const vac = activeVacations.find((v) => v._id === targetExceptionId) ?? activeVacations[0];
			setTargetExceptionId(vac._id);
			const safeStart = vac.startDate > todayIst ? vac.startDate : todayIst;
			setStartDate(safeStart);
		}
	};
	const buildPayload = (includeKey) => {
		const trimmedReason = reason.trim() || null;
		const base = {
			requestType,
			startDate,
			...trimmedReason ? { reason: trimmedReason } : {},
			...includeKey && idempotencyKey ? { idempotencyKey } : {}
		};
		if (requestType === "SKIP_DELIVERY") return {
			...base,
			customerSubscriptionId: subscriptionId || null,
			applicableShift: selectedSub?.deliveryShift ?? applicableShift
		};
		if (requestType === "QUANTITY_OVERRIDE") return {
			...base,
			customerSubscriptionId: subscriptionId || null,
			applicableShift: selectedSub?.deliveryShift ?? applicableShift,
			requestedQuantityBase: quantityBase
		};
		if (requestType === "EXTRA_MILK") {
			if (extraSourceMode === "SUBSCRIPTION" && selectedSub) return {
				...base,
				customerSubscriptionId: selectedSub._id,
				applicableShift: selectedSub.deliveryShift,
				extraQuantityBase: quantityBase
			};
			return {
				...base,
				productId: productId || null,
				applicableShift: applicableShift === "EVENING" ? "EVENING" : "MORNING",
				extraQuantityBase: quantityBase
			};
		}
		if (requestType === "VACATION") return {
			...base,
			endDateInclusive: endDateInclusive || startDate,
			applicableShift
		};
		if (requestType === "VACATION_RESUME") return {
			...base,
			targetExceptionId: targetExceptionId || null
		};
		return {
			...base,
			customerSubscriptionId: subscriptionId || null,
			requestedSubscriptionChanges: {
				quantityBase: subNewQuantityBase,
				deliveryShift: subNewShift,
				frequency: subNewFrequency,
				selectedWeekdays: subNewFrequency === "SELECTED_WEEKDAYS" ? subNewWeekdays : [],
				intervalDays: subNewFrequency === "EVERY_N_DAYS" ? subNewIntervalDays : null,
				status: subNewStatus
			}
		};
	};
	const previewMutation = useMutation({
		mutationFn: () => customerPortalApi.previewRequest(buildPayload(false)),
		onSuccess: (res) => {
			setPreviewData(res.preview);
			setErrorMessage(null);
			setIdempotencyKey(createIdempotencyKey());
			setStep(3);
		},
		onError: (err) => {
			setErrorMessage(err instanceof Error ? err.message : t("auth:customerPortal.requests.errors.previewFailed"));
		}
	});
	const submitMutation = useMutation({
		mutationFn: () => customerPortalApi.submitRequest(buildPayload(true)),
		onSuccess: (res) => {
			setSubmittedCode(res.request.requestCode);
			setSubmittedAutoApplied(Boolean(res.autoApplied));
			setErrorMessage(null);
			queryClient.invalidateQueries({ queryKey: ["customer-portal-requests"] });
			if (res.autoApplied) {
				queryClient.invalidateQueries({ queryKey: ["customer-portal-dashboard"] });
				queryClient.invalidateQueries({ queryKey: ["customer-portal-calendar"] });
				queryClient.invalidateQueries({ queryKey: ["customer-portal-subscriptions"] });
			}
			onSubmitted?.();
		},
		onError: (err) => {
			setErrorMessage(err instanceof Error ? err.message : t("auth:customerPortal.requests.errors.submitFailed"));
		}
	});
	if (!open) return null;
	const formatDeltaAmount = (delta) => {
		if (delta === null) return t("auth:customerPortal.ratePending");
		if (delta === 0) return formatPaiseToInr(0, intlLocale);
		return `${delta > 0 ? "+" : "-"}${formatPaiseToInr(Math.abs(delta), intlLocale)}`;
	};
	const canProceedFromStep1 = Boolean(startDate && startDate >= todayIst && (requestType !== "VACATION" || endDateInclusive >= startDate) && (requestType !== "VACATION_RESUME" || activeVacations.length > 0));
	const toggleWeekday = (wd) => {
		setSubNewWeekdays((prev) => prev.includes(wd) ? prev.filter((item) => item !== wd) : [...prev, wd]);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-0 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "customer-request-modal-title",
		onClick: (e) => {
			if (e.target === e.currentTarget) onClose();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-xl border border-slate-200 flex flex-col",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 rounded-t-3xl sm:rounded-t-2xl",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					id: "customer-request-modal-title",
					className: "text-base font-bold text-slate-900",
					children: submittedCode ? t("auth:customerPortal.requests.submittedTitle") : t("auth:customerPortal.requests.modalTitle")
				}), !submittedCode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500",
					children: t("auth:customerPortal.requests.stepIndicator", {
						step,
						total: 3
					})
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": t("common:actions.close", { defaultValue: "Close" }),
					className: "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
						className: "h-5 w-5",
						"aria-hidden": "true"
					})
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-5 space-y-4",
				children: [
					optionsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "py-8 text-center text-sm text-slate-600",
						children: t("auth:customerPortal.loading")
					}),
					optionsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "alert",
						className: "rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 flex items-start gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
							className: "h-4 w-4 shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: optionsQuery.error instanceof Error ? optionsQuery.error.message : t("auth:customerPortal.loadError") })]
					}),
					options && !options.canSubmitRequests && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
							className: "h-4 w-4 shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.requestsDisabledNotice") })]
					}),
					submittedCode ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-4 text-center space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
									className: "h-6 w-6",
									"aria-hidden": "true"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-mono font-semibold text-teal-700",
									children: submittedCode
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-slate-700",
									children: submittedAutoApplied ? t("auth:customerPortal.requests.autoAppliedBody") : t("auth:customerPortal.requests.submittedBody")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `rounded-xl border p-3 text-xs ${submittedAutoApplied ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-dashed border-amber-300 bg-amber-50/70 text-amber-900"}`,
								children: submittedAutoApplied ? t("auth:customerPortal.requests.autoAppliedNotice") : t("auth:customerPortal.requests.pendingApprovalNotice")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onClose,
								className: "w-full min-h-[44px] rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
								children: t("common:actions.done", { defaultValue: "Done" })
							})
						]
					}) : options && options.canSubmitRequests && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						errorMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "alert",
							className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
								className: "h-4 w-4 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: errorMessage })]
						}),
						step === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold text-slate-700 mb-2",
									children: t("auth:customerPortal.requests.chooseActionLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-2 gap-2.5",
									children: REQUEST_TYPE_OPTIONS.map(({ type, Icon }) => {
										const active = requestType === type;
										const disabled = type === "VACATION_RESUME" && activeVacations.length === 0;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled,
											onClick: () => handleSelectType(type),
											className: `min-h-[56px] rounded-xl border p-3 text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex flex-col justify-between ${active ? "border-teal-600 bg-teal-50 text-teal-900" : "border-slate-200 bg-white text-slate-800 hover:border-teal-300"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
												className: `h-4 w-4 ${active ? "text-teal-700" : "text-slate-500"}`,
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mt-1.5 text-xs font-semibold leading-tight",
												children: t(`auth:customerPortal.requests.types.${type}`)
											})]
										}, type);
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-semibold text-slate-700",
											children: requestType === "VACATION" ? t("auth:customerPortal.requests.startDateLabel") : requestType === "VACATION_RESUME" ? t("auth:customerPortal.requests.resumeDateLabel") : t("auth:customerPortal.requests.dateLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											value: startDate,
											min: todayIst,
											max: maxDateIst,
											onChange: (e) => {
												const val = e.target.value;
												setStartDate(val);
												if (endDateInclusive < val) setEndDateInclusive(val);
											},
											className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
										})]
									}), requestType === "VACATION" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-semibold text-slate-700",
											children: t("auth:customerPortal.requests.endDateLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											value: endDateInclusive,
											min: startDate || todayIst,
											max: maxDateIst,
											onChange: (e) => setEndDateInclusive(e.target.value),
											className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !canProceedFromStep1,
									onClick: () => {
										setErrorMessage(null);
										setStep(2);
									},
									className: "w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.nextStep") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									})]
								})
							]
						}),
						step === 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [
								(requestType === "SKIP_DELIVERY" || requestType === "QUANTITY_OVERRIDE" || requestType === "SUBSCRIPTION_CHANGE") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-semibold text-slate-700",
										children: t("auth:customerPortal.requests.selectSubscriptionLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "space-y-2",
										children: (requestType === "SUBSCRIPTION_CHANGE" ? allSubscriptions : activeSubscriptions).map((sub) => {
											const selected = sub._id === subscriptionId;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => handleSelectSubscription(sub._id),
												className: `w-full min-h-[52px] rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${selected ? "border-teal-600 bg-teal-50 text-teal-950" : "border-slate-200 bg-white text-slate-800 hover:border-teal-300"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-semibold",
													children: sub.productName
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-xs text-slate-600",
													children: [
														t(`auth:customerPortal.shifts.${sub.deliveryShift}`),
														" ",
														"·",
														" ",
														formatFrequencyLabel(sub.frequency, sub.selectedWeekdays, sub.intervalDays)
													]
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-sm font-bold tabular-nums text-teal-800",
													children: formatQuantityWithUnit(sub.quantityBase, sub.baseUnit, sub.displayUnit)
												})]
											}, sub._id);
										})
									})]
								}),
								requestType === "EXTRA_MILK" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-3",
									children: [activeSubscriptions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setExtraSourceMode("SUBSCRIPTION");
												if (selectedSub) {
													setQuantityBase(selectedSub.minimumQuantityBase);
													setApplicableShift(selectedSub.deliveryShift);
												}
											},
											className: `min-h-[44px] rounded-xl border text-xs font-semibold cursor-pointer ${extraSourceMode === "SUBSCRIPTION" ? "border-teal-600 bg-teal-50 text-teal-900" : "border-slate-200 text-slate-700"}`,
											children: t("auth:customerPortal.requests.extraFromSub")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setExtraSourceMode("PRODUCT");
												if (selectedExtraProduct) setQuantityBase(selectedExtraProduct.minimumQuantityBase);
												if (applicableShift === "ALL_SHIFTS") setApplicableShift("MORNING");
											},
											className: `min-h-[44px] rounded-xl border text-xs font-semibold cursor-pointer ${extraSourceMode === "PRODUCT" ? "border-teal-600 bg-teal-50 text-teal-900" : "border-slate-200 text-slate-700"}`,
											children: t("auth:customerPortal.requests.extraAnyProduct")
										})]
									}), extraSourceMode === "SUBSCRIPTION" && activeSubscriptions.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: subscriptionId,
										onChange: (e) => handleSelectSubscription(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900",
										children: activeSubscriptions.map((sub) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: sub._id,
											children: [
												sub.productName,
												" (",
												t(`auth:customerPortal.shifts.${sub.deliveryShift}`),
												")"
											]
										}, sub._id))
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-semibold text-slate-700",
											children: t("auth:customerPortal.requests.selectProductLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											value: productId,
											onChange: (e) => {
												const nextId = e.target.value;
												setProductId(nextId);
												const prod = extraProducts.find((p) => p._id === nextId);
												if (prod) setQuantityBase(prod.minimumQuantityBase);
											},
											className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900",
											children: extraProducts.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: p._id,
												children: p.name
											}, p._id))
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-semibold text-slate-700 mb-1.5",
										children: t("auth:customerPortal.requests.shiftLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-2 gap-2",
										children: ["MORNING", "EVENING"].map((sh) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setApplicableShift(sh),
											className: `min-h-[44px] rounded-xl border text-xs font-semibold cursor-pointer ${applicableShift === sh ? "border-teal-600 bg-teal-50 text-teal-900" : "border-slate-200 text-slate-700"}`,
											children: t(`auth:customerPortal.shifts.${sh}`)
										}, sh))
									})] })] })]
								}),
								(requestType === "QUANTITY_OVERRIDE" || requestType === "EXTRA_MILK") && activeQuantityProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-xs text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: requestType === "EXTRA_MILK" ? t("auth:customerPortal.requests.extraQtyLabel") : t("auth:customerPortal.requests.newQtyLabel") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "tabular-nums",
											children: t("auth:customerPortal.requests.stepHint", {
												min: formatQuantityWithUnit(minQty, activeQuantityProduct.baseUnit, activeQuantityProduct.displayUnit),
												step: formatQuantityWithUnit(stepQty, activeQuantityProduct.baseUnit, activeQuantityProduct.displayUnit)
											})
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setQuantityBase((q) => Math.max(minQty, q - stepQty)),
												"aria-label": t("auth:customerPortal.requests.decreaseQty"),
												className: "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-center",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-lg font-bold text-slate-900 tabular-nums",
													children: formatQuantityWithUnit(quantityBase, activeQuantityProduct.baseUnit, activeQuantityProduct.displayUnit)
												}), requestType === "QUANTITY_OVERRIDE" && selectedSub && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-slate-500 tabular-nums",
													children: t("auth:customerPortal.requests.currentQtyHint", { qty: formatQuantityWithUnit(selectedSub.quantityBase, selectedSub.baseUnit, selectedSub.displayUnit) })
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setQuantityBase((q) => q + stepQty),
												"aria-label": t("auth:customerPortal.requests.increaseQty"),
												className: "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												})
											})
										]
									})]
								}),
								requestType === "VACATION" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold text-slate-700 mb-1.5",
									children: t("auth:customerPortal.requests.shiftLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-3 gap-2",
									children: [
										"ALL_SHIFTS",
										"MORNING",
										"EVENING"
									].map((sh) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setApplicableShift(sh),
										className: `min-h-[44px] rounded-xl border px-2 text-xs font-semibold cursor-pointer ${applicableShift === sh ? "border-teal-600 bg-teal-50 text-teal-900" : "border-slate-200 text-slate-700"}`,
										children: sh === "ALL_SHIFTS" ? t("auth:customerPortal.shifts.BOTH") : t(`auth:customerPortal.shifts.${sh}`)
									}, sh))
								})] }),
								requestType === "VACATION_RESUME" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold text-slate-700",
											children: t("auth:customerPortal.requests.selectVacationLabel")
										}),
										activeVacations.map((vac) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => {
												setTargetExceptionId(vac._id);
												const safeStart = vac.startDate > todayIst ? vac.startDate : todayIst;
												setStartDate(safeStart);
											},
											className: `w-full min-h-[48px] rounded-xl border px-3.5 py-2.5 text-left text-xs cursor-pointer ${vac._id === targetExceptionId ? "border-teal-600 bg-teal-50 text-teal-950 font-semibold" : "border-slate-200 text-slate-700"}`,
											children: [
												formatBusinessDateShort(vac.startDate, i18n.language),
												" ",
												"–",
												" ",
												formatBusinessDateShort(vac.endDateInclusive, i18n.language)
											]
										}, vac._id)),
										selectedVacation && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500",
											children: t("auth:customerPortal.requests.resumeRangeHint", {
												start: formatBusinessDateShort(selectedVacation.startDate, i18n.language),
												end: formatBusinessDateShort(selectedVacation.endDateInclusive, i18n.language)
											})
										})
									]
								}),
								requestType === "SUBSCRIPTION_CHANGE" && selectedSub && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-semibold text-slate-700",
												children: t("auth:customerPortal.requests.newQtyLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => setSubNewQuantityBase((q) => Math.max(selectedSub.minimumQuantityBase, q - selectedSub.quantityStepBase)),
														"aria-label": t("auth:customerPortal.requests.decreaseQty"),
														className: "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white cursor-pointer",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, {
															className: "h-4 w-4",
															"aria-hidden": "true"
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "min-w-[68px] text-center text-sm font-bold tabular-nums text-slate-900",
														children: formatQuantityWithUnit(subNewQuantityBase, selectedSub.baseUnit, selectedSub.displayUnit)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => setSubNewQuantityBase((q) => q + selectedSub.quantityStepBase),
														"aria-label": t("auth:customerPortal.requests.increaseQty"),
														className: "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white cursor-pointer",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
															className: "h-4 w-4",
															"aria-hidden": "true"
														})
													})
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "block space-y-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs font-semibold text-slate-700",
													children: t("auth:customerPortal.myMilk.shiftLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
													value: subNewShift,
													onChange: (e) => setSubNewShift(e.target.value),
													className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "MORNING",
														children: t("auth:customerPortal.shifts.MORNING")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "EVENING",
														children: t("auth:customerPortal.shifts.EVENING")
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "block space-y-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs font-semibold text-slate-700",
													children: t("auth:customerPortal.requests.statusLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
													value: subNewStatus,
													onChange: (e) => setSubNewStatus(e.target.value),
													className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "ACTIVE",
															children: "ACTIVE"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "PAUSED",
															children: "PAUSED"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: "STOPPED",
															children: "STOPPED"
														})
													]
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "block space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-semibold text-slate-700",
												children: t("auth:customerPortal.myMilk.frequencyLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: subNewFrequency,
												onChange: (e) => setSubNewFrequency(e.target.value),
												className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs text-slate-900",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "DAILY",
														children: "Daily"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "ALTERNATE_DAYS",
														children: "Alternate Days"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "WEEKDAYS",
														children: "Weekdays (Mon–Fri)"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "WEEKENDS",
														children: "Weekends (Sat–Sun)"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "SELECTED_WEEKDAYS",
														children: "Selected Weekdays"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "EVERY_N_DAYS",
														children: "Every N Days"
													})
												]
											})]
										}),
										subNewFrequency === "SELECTED_WEEKDAYS" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap gap-1.5",
											children: ALL_WEEKDAYS.map((wd) => {
												const picked = subNewWeekdays.includes(wd);
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => toggleWeekday(wd),
													className: `min-h-[38px] rounded-lg border px-2.5 text-xs font-semibold cursor-pointer ${picked ? "border-teal-600 bg-teal-600 text-white" : "border-slate-300 bg-white text-slate-700"}`,
													children: t(`common:weekdaysShort.${wd.slice(0, 3)}`, { defaultValue: wd.slice(0, 3) })
												}, wd);
											})
										}),
										subNewFrequency === "EVERY_N_DAYS" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "block space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-semibold text-slate-700",
												children: t("auth:customerPortal.requests.intervalDaysLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 1,
												max: 365,
												value: subNewIntervalDays,
												onChange: (e) => setSubNewIntervalDays(Math.max(1, Number(e.target.value) || 2)),
												className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-semibold text-slate-700",
										children: t("auth:customerPortal.requests.reasonLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 2,
										maxLength: 240,
										value: reason,
										onChange: (e) => setReason(e.target.value),
										placeholder: t("auth:customerPortal.requests.reasonPlaceholder"),
										className: "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setErrorMessage(null);
											setStep(1);
										},
										className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.backStep") })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: previewMutation.isPending,
										onClick: () => previewMutation.mutate(),
										className: "flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: previewMutation.isPending ? t("auth:customerPortal.requests.calculatingPreview") : t("auth:customerPortal.requests.reviewRequest") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										})]
									})]
								})
							]
						}),
						step === 3 && previewData && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-dashed border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-900 flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
										className: "h-4 w-4 shrink-0 mt-0.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.pendingApprovalNotice") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
									className: "divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between gap-3 px-4 py-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: t("auth:customerPortal.requests.reviewTypeLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-900 text-right",
												children: t(`auth:customerPortal.requests.types.${previewData.requestType}`)
											})]
										}),
										previewData.productName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between gap-3 px-4 py-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: t("auth:customerPortal.requests.reviewProductLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-900 text-right",
												children: previewData.productName
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between gap-3 px-4 py-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: t("auth:customerPortal.requests.reviewDatesLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
												className: "font-semibold text-slate-900 text-right",
												children: [formatBusinessDateShort(previewData.startDate, i18n.language), previewData.endDateInclusive !== previewData.startDate ? ` – ${formatBusinessDateShort(previewData.endDateInclusive, i18n.language)}` : ""]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between gap-3 px-4 py-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: t("auth:customerPortal.requests.shiftLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-900 text-right",
												children: previewData.applicableShift === "ALL_SHIFTS" ? t("auth:customerPortal.shifts.BOTH") : t(`auth:customerPortal.shifts.${previewData.applicableShift}`)
											})]
										}),
										previewData.currentQuantityBase !== null && previewData.baseUnit && previewData.displayUnit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between gap-3 px-4 py-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: t("auth:customerPortal.requests.reviewCurrentQtyLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-semibold text-slate-900 tabular-nums",
												children: formatQuantityWithUnit(previewData.currentQuantityBase, previewData.baseUnit, previewData.displayUnit)
											})]
										}),
										previewData.requestedQuantityBase !== null && previewData.baseUnit && previewData.displayUnit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between gap-3 px-4 py-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: t("auth:customerPortal.requests.reviewRequestedQtyLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-bold text-teal-800 tabular-nums",
												children: formatQuantityWithUnit(previewData.requestedQuantityBase, previewData.baseUnit, previewData.displayUnit)
											})]
										}),
										previewData.extraQuantityBase !== null && previewData.baseUnit && previewData.displayUnit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between gap-3 px-4 py-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: t("auth:customerPortal.requests.reviewExtraQtyLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
												className: "font-bold text-teal-800 tabular-nums",
												children: ["+", formatQuantityWithUnit(previewData.extraQuantityBase, previewData.baseUnit, previewData.displayUnit)]
											})]
										}),
										previewData.estimatedDeltaAmountPaise !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between gap-3 px-4 py-3 bg-slate-50/70",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-600 font-medium",
												children: t("auth:customerPortal.requests.estimatedPriceImpactLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "font-bold text-slate-900 tabular-nums",
												children: formatDeltaAmount(previewData.estimatedDeltaAmountPaise)
											})]
										})
									]
								}),
								previewData.willAutoApprove ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 font-medium",
									children: t("auth:customerPortal.requests.previewAutoApproveNote")
								}) : previewData.isLateRequest ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 font-medium",
									children: t("auth:customerPortal.requests.previewAfterCutoffNote")
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("auth:customerPortal.requests.estimateDisclaimer")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: submitMutation.isPending,
										onClick: () => {
											setErrorMessage(null);
											setStep(2);
										},
										className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.backStep") })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: submitMutation.isPending,
										onClick: () => submitMutation.mutate(),
										className: "flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: submitMutation.isPending ? t("auth:customerPortal.requests.submitting") : t("auth:customerPortal.requests.confirmSubmit") })
									})]
								})
							]
						})
					] })
				]
			})]
		})
	});
}
export { CustomerMilkRequestModal as t };
