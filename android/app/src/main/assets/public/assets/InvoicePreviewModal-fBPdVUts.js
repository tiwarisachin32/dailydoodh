import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Rt as CircleCheck, cn as require_react, ct as Info, f as TriangleAlert, t as X } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as financeApi } from "./financeApi-CW0ol4n2.js";
import { C as getTodayIstIsoDate, E as parseNonNegativeRupeesToPaise, g as formatQuantityWithUnit, p as formatPaiseToInr } from "./formatters-CO7nw2SC.js";
// src/features/shop/finance/InvoicePreviewModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function formatFulfilmentBuckets(buckets) {
	return buckets.map((b) => formatQuantityWithUnit(b.quantityBase, b.baseUnit, b.displayUnit)).join(" + ");
}
function InvoicePreviewModal({ customerId, customerName, billingMonth, invoiceType = "REGULAR_MONTHLY", supplementsInvoiceId = null, onClose, onGenerated }) {
	const { t } = useTranslation(["finance", "common"]);
	const queryClient = useQueryClient();
	const [operationId] = (0, import_react.useState)(() => crypto.randomUUID());
	const [month, setMonth] = (0, import_react.useState)(billingMonth);
	const [includePreCutover, setIncludePreCutover] = (0, import_react.useState)(false);
	const [confirmPreCutoverInclusion, setConfirmPreCutoverInclusion] = (0, import_react.useState)(false);
	const [preCutoverReason, setPreCutoverReason] = (0, import_react.useState)("");
	const [additionalChargeRupees, setAdditionalChargeRupees] = (0, import_react.useState)("");
	const [additionalChargeDescription, setAdditionalChargeDescription] = (0, import_react.useState)("");
	const [discountRupees, setDiscountRupees] = (0, import_react.useState)("");
	const [discountDescription, setDiscountDescription] = (0, import_react.useState)("");
	const [dueDate, setDueDate] = (0, import_react.useState)("");
	const [notes, setNotes] = (0, import_react.useState)("");
	const [formError, setFormError] = (0, import_react.useState)(null);
	const chargeParsed = parseNonNegativeRupeesToPaise(additionalChargeRupees);
	const discountParsed = parseNonNegativeRupeesToPaise(discountRupees);
	const additionalChargePaise = chargeParsed.ok ? chargeParsed.paise : 0;
	const discountPaise = discountParsed.ok ? discountParsed.paise : 0;
	const previewQuery = useQuery({
		queryKey: [
			"invoice-preview",
			customerId,
			month,
			invoiceType,
			supplementsInvoiceId,
			includePreCutover,
			additionalChargePaise,
			discountPaise
		],
		queryFn: () => financeApi.previewInvoice({
			customerId,
			billingMonth: month,
			invoiceType,
			supplementsInvoiceId,
			includePreCutoverDeliveries: includePreCutover,
			additionalChargePaise,
			discountPaise
		}),
		enabled: /^\d{4}-\d{2}$/.test(month) && chargeParsed.ok && discountParsed.ok
	});
	const generateMutation = useMutation({
		mutationFn: () => financeApi.generateInvoice({
			customerId,
			billingMonth: month,
			invoiceType,
			supplementsInvoiceId,
			includePreCutoverDeliveries: includePreCutover,
			confirmPreCutoverInclusion: includePreCutover && (preview?.preCutoverExcludedCount ?? 0) > 0 ? confirmPreCutoverInclusion : void 0,
			preCutoverReason: includePreCutover && (preview?.preCutoverExcludedCount ?? 0) > 0 ? preCutoverReason.trim() : null,
			issueDate: getTodayIstIsoDate(),
			dueDate: dueDate.trim() || void 0,
			additionalChargePaise,
			additionalChargeDescription: additionalChargeDescription.trim() || null,
			discountPaise,
			discountDescription: discountDescription.trim() || null,
			notes: notes.trim() || null,
			operationId
		}),
		onSuccess: async (res) => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["billing-summary"] }),
				queryClient.invalidateQueries({ queryKey: ["billing-completeness"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-invoices"] }),
				queryClient.invalidateQueries({ queryKey: ["invoices"] }),
				queryClient.invalidateQueries({ queryKey: ["invoice-detail"] }),
				queryClient.invalidateQueries({ queryKey: ["customer-account", customerId] }),
				queryClient.invalidateQueries({ queryKey: ["customer-ledger", customerId] }),
				queryClient.invalidateQueries({ queryKey: ["finance-reconciliation"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] })
			]);
			onGenerated?.(res.invoice._id);
			onClose();
		},
		onError: (err) => {
			setFormError(err instanceof ApiClientError ? err.message : t("finance:invoices.previewModal.generateError"));
		}
	});
	const handleSubmit = (e) => {
		e.preventDefault();
		setFormError(null);
		if (!chargeParsed.ok) {
			setFormError(chargeParsed.error);
			return;
		}
		if (!discountParsed.ok) {
			setFormError(discountParsed.error);
			return;
		}
		if (includePreCutover && (preview?.preCutoverExcludedCount ?? 0) > 0 && (!confirmPreCutoverInclusion || preCutoverReason.trim().length < 3)) {
			setFormError(t("finance:invoices.previewModal.preCutoverError"));
			return;
		}
		if (!previewQuery.data?.canPostInvoice) {
			setFormError(t("finance:invoices.previewModal.blockersError"));
			return;
		}
		generateMutation.mutate();
	};
	const preview = previewQuery.data;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "invoice-preview-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					id: "invoice-preview-title",
					className: "text-base font-semibold text-slate-900",
					children: invoiceType === "SUPPLEMENTAL" ? t("finance:invoices.previewModal.supplementalTitle", { name: customerName }) : t("finance:invoices.previewModal.regularTitle", { name: customerName })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-mono text-xs text-slate-500",
					children: t("finance:invoices.previewModal.subtitle", { month })
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": t("common:actions.close"),
					className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmit,
				className: "p-5 space-y-5",
				children: [
					formError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
						children: formError
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3 sm:grid-cols-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("finance:invoices.previewModal.billingMonthLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "month",
								value: month,
								disabled: invoiceType === "SUPPLEMENTAL",
								onChange: (e) => setMonth(e.target.value),
								className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white disabled:bg-slate-50"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("finance:invoices.previewModal.dueDateLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								value: dueDate,
								min: getTodayIstIsoDate(),
								onChange: (e) => setDueDate(e.target.value),
								placeholder: preview?.dueDateEstimate,
								className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-xs bg-white"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-end",
								children: preview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "w-full rounded-xl bg-slate-50 px-3 py-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500 block",
										children: t("finance:invoices.previewModal.periodCoverage")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold text-slate-900 tabular-nums",
										children: t("finance:invoices.previewModal.coverageSummary", {
											days: preview.daysInMonth,
											deliveredDays: preview.deliveredCalendarDaysCount,
											visits: preview.deliveredVisitsCount
										})
									})]
								})
							})
						]
					}),
					previewQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:invoices.previewModal.loading") }),
					previewQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
						children: previewQuery.error instanceof Error ? previewQuery.error.message : t("finance:invoices.previewModal.loadError")
					}),
					preview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						preview.blockers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-red-200 bg-red-50 p-3.5 space-y-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-semibold text-red-900 flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.previewModal.cannotFinalizeTitle") })]
								}),
								preview.blockers.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-xs text-red-800",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["• ", b.message] }),
										b.code === "OPENING_BALANCE_NOT_INITIALIZED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [" ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											to: "/shop/reports?tab=opening-balances",
											onClick: onClose,
											className: "font-semibold underline text-red-950",
											children: t("finance:invoices.previewModal.initOpeningBalancesLink")
										})] }),
										b.code === "MISSING_EXPECTED_DELIVERIES" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: "/shop/deliveries",
												onClick: onClose,
												className: "font-semibold underline text-red-950",
												children: t("finance:invoices.previewModal.openDailyDeliveriesLink")
											}),
											(preview.completenessSummary?.missingPickupOccurrencesCount ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [" · ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: "/shop/pickups",
												onClick: onClose,
												className: "font-semibold underline text-red-950",
												children: t("finance:invoices.fulfilment.openDailyPickupsLink")
											})] })
										] }),
										b.code === "PENDING_DELIVERIES_EXIST" && (preview.completenessSummary?.pendingPickupOccurrencesCount ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [" ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
											to: "/shop/pickups",
											onClick: onClose,
											className: "font-semibold underline text-red-950",
											children: t("finance:invoices.fulfilment.openDailyPickupsLink")
										})] })
									]
								}, b.code)),
								preview.completenessSummary && preview.completenessSummary.missingOccurrencesCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] font-mono text-red-800 pt-1",
									children: [
										t("finance:invoices.previewModal.missingDatesSample"),
										" ",
										preview.completenessSummary.missingOccurrences.slice(0, 6).map((m) => `${m.deliveryDate} (${m.deliveryShift})`).join(", ")
									]
								})
							]
						}),
						preview.warnings.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs font-semibold text-amber-950 flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.previewModal.billingNoticesTitle") })]
							}), preview.warnings.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-amber-900",
								children: ["• ", w.message]
							}, w.code))]
						}),
						(preview.preCutoverExcludedCount > 0 || includePreCutover) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-start gap-2.5 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: includePreCutover,
									onChange: (e) => {
										setIncludePreCutover(e.target.checked);
										if (!e.target.checked) {
											setConfirmPreCutoverInclusion(false);
											setPreCutoverReason("");
										}
									},
									className: "mt-0.5 h-4 w-4 rounded accent-teal-700"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-slate-900",
										children: t("finance:invoices.previewModal.includePreCutoverStrong")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "block text-slate-600 mt-0.5",
										children: [t("finance:invoices.previewModal.includePreCutoverHelp"), preview.preCutoverExcludedAmountPaise ? t("finance:invoices.previewModal.includePreCutoverItemsAmount", {
											count: preview.preCutoverExcludedCount,
											amount: formatPaiseToInr(preview.preCutoverExcludedAmountPaise)
										}) : ""]
									}),
									preview.preCutoverDates && preview.preCutoverDates.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block font-mono text-[11px] text-slate-500 mt-0.5",
										children: t("finance:invoices.previewModal.preCutoverDatesPrefix", { dates: preview.preCutoverDates.join(", ") })
									})
								] })]
							}), includePreCutover && preview.preCutoverExcludedCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border border-amber-300 bg-amber-50 p-3 space-y-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-start gap-2 text-amber-950 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: confirmPreCutoverInclusion,
										onChange: (e) => setConfirmPreCutoverInclusion(e.target.checked),
										className: "mt-0.5 h-4 w-4 rounded accent-amber-700"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: t("finance:invoices.previewModal.confirmPreCutoverLabel")
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-medium text-amber-950 mb-1",
									children: t("finance:invoices.previewModal.preCutoverReasonLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									minLength: 3,
									maxLength: 300,
									value: preCutoverReason,
									onChange: (e) => setPreCutoverReason(e.target.value),
									placeholder: t("finance:invoices.previewModal.preCutoverReasonPlaceholder"),
									className: "min-h-[38px] w-full rounded-lg border border-amber-300 bg-white px-3 text-xs text-slate-900"
								})] })]
							})]
						}),
						preview.fulfilmentSummary?.hasStorePickup && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold text-slate-700",
								children: preview.fulfilmentSummary.isMixedFulfilment ? t("finance:invoices.fulfilment.mixedLabel") : t("finance:invoices.fulfilment.summaryTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
								children: [preview.fulfilmentSummary.hasHomeDelivery && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-800 block",
										children: t("finance:invoices.fulfilment.homeDelivery")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-[11px] text-slate-500 tabular-nums",
										children: [
											formatFulfilmentBuckets(preview.fulfilmentSummary.homeDeliveryQuantityByUnit),
											" ",
											"·",
											" ",
											t("finance:invoices.detail.linesTable.deliveryItemsSub", { count: preview.fulfilmentSummary.homeDeliveryItemCount })
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold text-slate-900 tabular-nums",
										children: formatPaiseToInr(preview.fulfilmentSummary.homeDeliverySubtotalPaise)
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-slate-800 block",
											children: t("finance:invoices.fulfilment.storePickup")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-[11px] text-slate-500 tabular-nums",
											children: [
												formatFulfilmentBuckets(preview.fulfilmentSummary.storePickupQuantityByUnit),
												" ",
												"·",
												" ",
												t("finance:invoices.fulfilment.pickupItemsSub", { count: preview.fulfilmentSummary.storePickupItemCount })
											]
										}),
										preview.fulfilmentSummary.storePickupIncludedExtraQuantityByUnit.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block font-mono text-[11px] text-teal-800 tabular-nums",
											children: t("finance:invoices.fulfilment.includesExtra", { qty: formatFulfilmentBuckets(preview.fulfilmentSummary.storePickupIncludedExtraQuantityByUnit) })
										})
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold text-slate-900 tabular-nums",
										children: formatPaiseToInr(preview.fulfilmentSummary.storePickupSubtotalPaise)
									})]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto rounded-xl border border-slate-200",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "min-w-full divide-y divide-slate-200 text-left text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									className: "bg-slate-50 text-slate-600",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold",
											children: t("finance:invoices.previewModal.table.itemRateGroup")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold",
											children: t("finance:invoices.previewModal.table.visits")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold",
											children: t("finance:invoices.previewModal.table.totalQty")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold",
											children: t("finance:invoices.previewModal.table.rate")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold text-right",
											children: t("finance:invoices.previewModal.table.amount")
										})
									] })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-slate-100",
									children: preview.groupedLines.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										colSpan: 5,
										className: "px-3.5 py-4 text-center text-slate-500",
										children: t("finance:invoices.previewModal.table.empty")
									}) }) : preview.groupedLines.map((ln, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-3.5 py-2.5 font-medium text-slate-900",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: ln.description }), preview.fulfilmentSummary?.hasStorePickup && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "block text-[11px] font-normal text-slate-500",
												children: [ln.fulfilmentMode === "STORE_PICKUP" ? t("finance:invoices.fulfilment.storePickup") : t("finance:invoices.fulfilment.homeDelivery"), (ln.includedExtraQuantityBase ?? 0) > 0 && ` · ${t("finance:invoices.fulfilment.includesExtra", { qty: formatQuantityWithUnit(ln.includedExtraQuantityBase, ln.baseUnit, ln.displayUnit) })}`]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3.5 py-2.5 font-mono tabular-nums text-slate-700",
											children: ln.deliveredOccurrenceCount
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3.5 py-2.5 font-mono tabular-nums text-slate-800",
											children: formatQuantityWithUnit(ln.quantityBase, ln.baseUnit, ln.displayUnit)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3.5 py-2.5 font-mono tabular-nums text-slate-700",
											children: formatPaiseToInr(ln.ratePaise)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3.5 py-2.5 font-mono font-semibold tabular-nums text-right text-slate-900",
											children: formatPaiseToInr(ln.lineAmountPaise)
										})
									] }, `${ln.productId}-${ln.fulfilmentMode ?? "HOME_DELIVERY"}-${ln.ratePaise}-${idx}`))
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-slate-50 p-3.5 space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-800",
										children: t("finance:invoices.previewModal.additionalChargeLabel")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										inputMode: "decimal",
										value: additionalChargeRupees,
										onChange: (e) => setAdditionalChargeRupees(e.target.value),
										placeholder: "0",
										className: "min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: additionalChargeDescription,
										onChange: (e) => setAdditionalChargeDescription(e.target.value),
										placeholder: t("finance:invoices.previewModal.additionalChargePlaceholder"),
										className: "min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-slate-50 p-3.5 space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-800",
										children: t("finance:invoices.previewModal.discountLabel")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										inputMode: "decimal",
										value: discountRupees,
										onChange: (e) => setDiscountRupees(e.target.value),
										placeholder: "0",
										className: "min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: discountDescription,
										onChange: (e) => setDiscountDescription(e.target.value),
										placeholder: t("finance:invoices.previewModal.discountPlaceholder"),
										className: "min-h-[38px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:invoices.previewModal.billNotesLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: notes,
							onChange: (e) => setNotes(e.target.value),
							placeholder: t("finance:invoices.previewModal.billNotesPlaceholder"),
							className: "min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-xs"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs",
							children: [
								preview.fulfilmentSummary?.isMixedFulfilment && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.fulfilment.homeDeliverySubtotal") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono tabular-nums",
										children: formatPaiseToInr(preview.fulfilmentSummary.homeDeliverySubtotalPaise)
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.fulfilment.storePickupSubtotal") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono tabular-nums",
										children: formatPaiseToInr(preview.fulfilmentSummary.storePickupSubtotalPaise)
									})]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-600",
										children: preview.fulfilmentSummary?.isMixedFulfilment ? t("finance:invoices.fulfilment.combinedSubtotal") : preview.fulfilmentSummary?.hasStorePickup ? t("finance:invoices.fulfilment.storePickupSubtotal") : t("finance:invoices.previewModal.totals.deliveriesSubtotal", { count: preview.sourceDeliveryItemCount })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold tabular-nums",
										children: formatPaiseToInr(preview.deliverySubtotalPaise)
									})]
								}),
								preview.additionalChargePaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-600",
										children: t("finance:invoices.previewModal.totals.additionalCharge")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-semibold tabular-nums",
										children: ["+ ", formatPaiseToInr(preview.additionalChargePaise)]
									})]
								}),
								preview.discountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-600",
										children: t("finance:invoices.previewModal.totals.discount")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-semibold tabular-nums text-emerald-700",
										children: ["- ", formatPaiseToInr(preview.discountPaise)]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.previewModal.totals.currentBillTotal") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono tabular-nums",
										children: formatPaiseToInr(preview.invoiceTotalPaise)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.previewModal.totals.previousUnpaidDues") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono tabular-nums",
										children: formatPaiseToInr(preview.previousOutstandingSnapshotPaise)
									})]
								}),
								preview.projectedAdvanceAppliedPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-emerald-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.previewModal.totals.advanceAutoApplied") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-semibold tabular-nums",
										children: ["- ", formatPaiseToInr(preview.projectedAdvanceAppliedPaise)]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between font-semibold text-teal-900",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:invoices.previewModal.totals.projectedNetPayable") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono tabular-nums",
										children: formatPaiseToInr(preview.projectedPayableAfterAdvancePaise)
									})]
								})
							]
						})
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2 border-t border-slate-100 pt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							className: "min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
							children: t("common:actions.close")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							disabled: !preview?.canPostInvoice || generateMutation.isPending,
							className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: generateMutation.isPending ? t("finance:invoices.previewModal.posting") : invoiceType === "SUPPLEMENTAL" ? t("finance:invoices.previewModal.postSupplemental") : t("finance:invoices.previewModal.postRegular") })]
						})]
					})
				]
			})]
		})
	});
}
export { InvoicePreviewModal as t };
