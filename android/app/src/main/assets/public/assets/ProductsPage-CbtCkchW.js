import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, C as ShoppingBag, H as PenLine, cn as require_react, f as TriangleAlert, j as Search, lt as IndianRupee, m as Trash2, qt as Calendar, t as X, z as Power } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as productApi } from "./productApi-WAOosDww.js";
import { C as getTodayIstIsoDate, D as parseRupeesInputToPaise, _ as formatRatePerUnit, g as formatQuantityWithUnit, h as formatPricingUnitLabel } from "./formatters-CO7nw2SC.js";
import { t as ProductFormModal } from "./ProductFormModal-C72Q3QLv.js";
// src/features/shop/ProductPriceModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ProductPriceModal({ product, isReadOnly = false, onClose }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const todayIst = getTodayIstIsoDate();
	const [priceInput, setPriceInput] = (0, import_react.useState)("");
	const [effectiveFromDate, setEffectiveFromDate] = (0, import_react.useState)(todayIst);
	const [changeReason, setChangeReason] = (0, import_react.useState)("");
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const [cancelTargetId, setCancelTargetId] = (0, import_react.useState)(null);
	const [cancelReason, setCancelReason] = (0, import_react.useState)("");
	const pricesQuery = useQuery({
		queryKey: ["product-prices", product._id],
		queryFn: () => productApi.listPrices(product._id)
	});
	const createPriceMutation = useMutation({
		mutationFn: async () => {
			const parsed = parseRupeesInputToPaise(priceInput);
			if (!parsed.ok) throw new Error(parsed.error);
			return productApi.createPrice(product._id, {
				pricePaise: parsed.pricePaise,
				effectiveFromDate,
				changeReason: changeReason.trim() || void 0,
				expectedProductVersion: pricesQuery.data?.product.version ?? product.version
			});
		},
		onSuccess: async () => {
			setPriceInput("");
			setChangeReason("");
			setErrorMsg(null);
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["product-prices", product._id] }),
				queryClient.invalidateQueries({ queryKey: ["products"] }),
				queryClient.invalidateQueries({ queryKey: ["customer-subscriptions"] }),
				queryClient.invalidateQueries({ queryKey: ["customer-calendar"] })
			]);
		},
		onError: (err) => {
			if (err instanceof ApiClientError) setErrorMsg(err.message);
			else if (err instanceof Error) setErrorMsg(err.message);
			else setErrorMsg(t("shop:catalog.products.priceModal.saveError"));
		}
	});
	const cancelPriceMutation = useMutation({
		mutationFn: ({ priceId, reason }) => productApi.cancelFuturePrice(product._id, priceId, reason),
		onSuccess: async () => {
			setCancelTargetId(null);
			setCancelReason("");
			setErrorMsg(null);
			await Promise.all([queryClient.invalidateQueries({ queryKey: ["product-prices", product._id] }), queryClient.invalidateQueries({ queryKey: ["products"] })]);
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("shop:catalog.products.priceModal.cancelError"));
		}
	});
	const handleSubmit = (e) => {
		e.preventDefault();
		setErrorMsg(null);
		createPriceMutation.mutate();
	};
	const priceList = pricesQuery.data?.items ?? [];
	const currentRate = pricesQuery.data?.currentRate;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "product-price-modal-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b border-slate-200 px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, {
						className: "h-5 w-5 text-teal-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "product-price-modal-title",
						className: "text-base font-semibold text-slate-900",
						children: t("shop:catalog.products.priceModal.title", { name: product.name })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("shop:catalog.products.priceModal.subtitle", {
							code: product.productCode,
							unit: formatPricingUnitLabel(product.baseUnit)
						})
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": t("common:actions.close"),
					className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-5 space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: t("shop:catalog.products.priceModal.currentRateHeading")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums",
							children: currentRate ? formatRatePerUnit(currentRate.pricePaise, product.baseUnit) : t("shop:catalog.products.priceModal.notConfigured")
						})] }), currentRate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right font-mono text-xs text-slate-600",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:catalog.products.priceModal.effectiveFrom", { date: currentRate.effectiveFromDate }) }), currentRate.effectiveToDateExclusive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:catalog.products.priceModal.untilExclusive", { date: currentRate.effectiveToDateExclusive }) })]
						})]
					}),
					!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSubmit,
						className: "rounded-xl border border-slate-200 p-4 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-xs font-semibold uppercase tracking-wide text-slate-600",
								children: t("shop:catalog.products.priceModal.formHeading")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-3 sm:grid-cols-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:catalog.products.priceModal.ratePerLabel", { unit: formatPricingUnitLabel(product.baseUnit) })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										inputMode: "decimal",
										required: true,
										value: priceInput,
										onChange: (e) => setPriceInput(e.target.value),
										placeholder: t("shop:catalog.products.priceModal.ratePlaceholder"),
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:catalog.products.priceModal.effectiveDateLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										required: true,
										min: todayIst,
										value: effectiveFromDate,
										onChange: (e) => setEffectiveFromDate(e.target.value),
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:catalog.products.priceModal.changeReasonLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										maxLength: 240,
										value: changeReason,
										onChange: (e) => setChangeReason(e.target.value),
										placeholder: t("shop:catalog.products.priceModal.changeReasonPlaceholder"),
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
									})] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-500",
								children: t("shop:catalog.products.priceModal.historyNotice")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-end",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									disabled: createPriceMutation.isPending,
									className: "min-h-[42px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
									children: createPriceMutation.isPending ? t("shop:catalog.products.priceModal.savingRate") : effectiveFromDate > todayIst ? t("shop:catalog.products.priceModal.scheduleFutureRate") : t("shop:catalog.products.priceModal.saveEffectiveRate")
								})
							})
						]
					}),
					errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
						role: "alert",
						children: errorMsg
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-xs font-semibold uppercase tracking-wide text-slate-600",
							children: t("shop:catalog.products.priceModal.historyHeading")
						}), pricesQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:catalog.products.priceModal.loadingHistory") }) : priceList.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500",
							children: t("shop:catalog.products.priceModal.emptyHistory")
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2",
							children: priceList.map((pr) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `rounded-xl border p-3.5 text-xs ${pr.periodCategory === "CANCELLED" ? "border-slate-200 bg-slate-50/70 opacity-75" : pr.periodCategory === "CURRENT" ? "border-teal-300 bg-teal-50/30" : "border-slate-200 bg-white"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-start justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-sm font-bold text-slate-900 tabular-nums",
												children: formatRatePerUnit(pr.pricePaise, product.baseUnit)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-[11px] font-semibold uppercase tracking-wide ${pr.periodCategory === "CURRENT" ? "text-teal-700" : pr.periodCategory === "SCHEDULED" ? "text-sky-700" : pr.periodCategory === "CANCELLED" ? "text-red-700" : "text-slate-500"}`,
												children: t(`shop:catalog.products.priceModal.periodCategories.${pr.periodCategory}`)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 text-slate-600 flex items-center gap-1.5 font-mono",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-3.5 w-3.5 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: pr.effectiveToDateExclusive ? t("shop:catalog.products.priceModal.fromUntil", {
												date: pr.effectiveFromDate,
												endDate: pr.effectiveToDateExclusive
											}) : t("shop:catalog.products.priceModal.fromOnwards", { date: pr.effectiveFromDate }) })]
										}),
										pr.changeReason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-slate-600",
											children: t("shop:catalog.products.priceModal.notePrefix", { reason: pr.changeReason })
										}),
										pr.cancellationReason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-red-700",
											children: t("shop:catalog.products.priceModal.cancelledPrefix", { reason: pr.cancellationReason })
										})
									] }), !isReadOnly && pr.canCancel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: cancelTargetId === pr._id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col gap-1.5 sm:items-end",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											placeholder: t("shop:catalog.products.priceModal.cancellationReasonPlaceholder"),
											value: cancelReason,
											onChange: (e) => setCancelReason(e.target.value),
											className: "min-h-[36px] rounded-lg border border-slate-300 px-2.5 text-xs"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													setCancelTargetId(null);
													setCancelReason("");
												},
												className: "min-h-[34px] rounded-lg border border-slate-300 px-2.5 text-[11px] font-semibold text-slate-700 cursor-pointer",
												children: t("shop:catalog.products.priceModal.keep")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: cancelPriceMutation.isPending,
												onClick: () => cancelPriceMutation.mutate({
													priceId: pr._id,
													reason: cancelReason.trim() || void 0
												}),
												className: "min-h-[34px] rounded-lg bg-red-600 px-2.5 text-[11px] font-semibold text-white hover:bg-red-700 cursor-pointer",
												children: t("shop:catalog.products.priceModal.confirmCancel")
											})]
										})]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setCancelTargetId(pr._id),
										className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:catalog.products.priceModal.cancelScheduled") })]
									}) })]
								})
							}, pr._id))
						})]
					})
				]
			})]
		})
	});
}
// src/features/shop/ProductStatusModal.tsx
function ProductStatusModal({ product, onClose }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const isDeactivating = product.status === "ACTIVE";
	const affectedCount = product.subscriptionCounts?.affected ?? 0;
	const activeSubCount = product.subscriptionCounts?.active ?? 0;
	const pausedSubCount = product.subscriptionCounts?.paused ?? 0;
	const todayIst = getTodayIstIsoDate();
	const [effectiveDate, setEffectiveDate] = (0, import_react.useState)(todayIst);
	const [stopAffected, setStopAffected] = (0, import_react.useState)(false);
	const [reason, setReason] = (0, import_react.useState)(() => isDeactivating ? t("shop:catalog.products.statusModal.defaultDeactivateReason") : t("shop:catalog.products.statusModal.defaultReactivateReason"));
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const mutation = useMutation({
		mutationFn: () => productApi.updateStatus(product._id, {
			status: isDeactivating ? "INACTIVE" : "ACTIVE",
			reason: reason.trim() || void 0,
			...isDeactivating ? {
				stopAffectedSubscriptions: affectedCount > 0 ? stopAffected : false,
				effectiveDate
			} : {}
		}),
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["products"] }),
				queryClient.invalidateQueries({ queryKey: ["product-detail", product._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-subscriptions"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] })
			]);
			onClose();
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("shop:catalog.products.statusModal.error"));
		}
	});
	const handleSubmit = (e) => {
		e.preventDefault();
		setErrorMsg(null);
		mutation.mutate();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "product-status-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b border-slate-200 px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Power, {
						className: `h-5 w-5 ${isDeactivating ? "text-red-700" : "text-teal-700"}`,
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "product-status-title",
						className: "text-base font-semibold text-slate-900",
						children: isDeactivating ? t("shop:catalog.products.statusModal.deactivateTitle", { name: product.name }) : t("shop:catalog.products.statusModal.reactivateTitle", { name: product.name })
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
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
					isDeactivating ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [affectedCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold",
								children: t("shop:catalog.products.statusModal.affectedSubs", { count: affectedCount })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5",
								children: t("shop:catalog.products.statusModal.affectedSummary", {
									active: activeSubCount,
									paused: pausedSubCount
								})
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-2 pt-1 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: stopAffected,
								onChange: (e) => setStopAffected(e.target.checked),
								className: "mt-0.5 h-4 w-4 accent-teal-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-slate-900",
								children: t("shop:catalog.products.statusModal.confirmStopAffected", { count: affectedCount })
							})]
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-600",
						children: t("shop:catalog.products.statusModal.noAffectedInfo")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("shop:catalog.products.statusModal.effectiveDateLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						required: true,
						min: todayIst,
						value: effectiveDate,
						onChange: (e) => setEffectiveDate(e.target.value),
						className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
					})] })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs text-sky-950",
						children: [
							t("shop:catalog.products.statusModal.reactivateInfoPrefix", { name: product.name }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold",
								children: t("shop:catalog.products.statusModal.reactivateInfoStatus")
							}),
							t("shop:catalog.products.statusModal.reactivateInfoSuffix")
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("shop:catalog.products.statusModal.reasonLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						maxLength: 240,
						value: reason,
						onChange: (e) => setReason(e.target.value),
						className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
					})] }),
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
							disabled: mutation.isPending || isDeactivating && affectedCount > 0 && !stopAffected,
							className: `min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer ${isDeactivating ? "bg-red-700 hover:bg-red-800" : "bg-teal-700 hover:bg-teal-800"}`,
							children: mutation.isPending ? t("shop:catalog.products.statusModal.updating") : isDeactivating ? affectedCount > 0 ? t("shop:catalog.products.statusModal.stopAndDeactivate") : t("shop:catalog.products.statusModal.deactivateProduct") : t("shop:catalog.products.statusModal.reactivateProduct")
						})]
					})
				]
			})]
		})
	});
}
// src/features/shop/ProductsPage.tsx
function ProductsPage() {
	const { t } = useTranslation(["shop", "common"]);
	const { subscriptionState } = useAuth();
	const isReadOnly = subscriptionState?.isReadOnly ?? false;
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [categoryFilter, setCategoryFilter] = (0, import_react.useState)("ALL");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const [salesChannelFilter, setSalesChannelFilter] = (0, import_react.useState)("ALL");
	const [addOpen, setAddOpen] = (0, import_react.useState)(false);
	const [editProduct, setEditProduct] = (0, import_react.useState)(null);
	const [priceModalProduct, setPriceModalProduct] = (0, import_react.useState)(null);
	const [statusModalProduct, setStatusModalProduct] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
		return () => window.clearTimeout(t);
	}, [searchInput]);
	const productsQuery = useQuery({
		queryKey: [
			"products",
			debouncedSearch,
			categoryFilter,
			statusFilter,
			salesChannelFilter
		],
		queryFn: () => productApi.list({
			search: debouncedSearch || void 0,
			category: categoryFilter,
			status: statusFilter,
			salesChannel: salesChannelFilter,
			limit: 100
		})
	});
	const items = productsQuery.data?.items ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("shop:catalog.products.title"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:catalog.products.headerTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-slate-600",
							children: t("shop:catalog.products.headerSubtitle")
						})] }), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setAddOpen(true),
							className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:catalog.products.addProduct") })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "search",
										value: searchInput,
										onChange: (e) => setSearchInput(e.target.value),
										placeholder: t("shop:catalog.products.searchPlaceholder"),
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": t("shop:catalog.products.filterCategoryAria"),
									value: categoryFilter,
									onChange: (e) => setCategoryFilter(e.target.value),
									className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "ALL",
											children: t("shop:catalog.products.allCategories")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "MILK",
											children: t("shop:catalog.products.categories.MILK")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "CURD",
											children: t("shop:catalog.products.categories.CURD")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "PANEER",
											children: t("shop:catalog.products.categories.PANEER")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "GHEE",
											children: t("shop:catalog.products.categories.GHEE")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "BUTTERMILK",
											children: t("shop:catalog.products.categories.BUTTERMILK")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "OTHER",
											children: t("shop:catalog.products.categories.OTHER")
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": t("shop:catalog.products.filterSalesChannelAria"),
									value: salesChannelFilter,
									onChange: (e) => setSalesChannelFilter(e.target.value),
									className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "ALL",
											children: t("shop:catalog.products.allSalesChannels")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "SHARED",
											children: t("shop:catalog.products.salesChannels.SHARED")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "SUBSCRIPTION_ONLY",
											children: t("shop:catalog.products.salesChannels.SUBSCRIPTION_ONLY")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "POS_ONLY",
											children: t("shop:catalog.products.salesChannels.POS_ONLY")
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": t("shop:catalog.products.filterStatusAria"),
									value: statusFilter,
									onChange: (e) => setStatusFilter(e.target.value),
									className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "ALL",
											children: t("shop:catalog.products.allStatuses")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "ACTIVE",
											children: t("common:status.ACTIVE")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "INACTIVE",
											children: t("common:status.INACTIVE")
										})
									]
								})
							]
						})
					}),
					productsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:catalog.products.loading") }),
					productsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
						children: productsQuery.error instanceof Error ? productsQuery.error.message : t("shop:catalog.products.loadError")
					}),
					productsQuery.data && items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						title: t("shop:catalog.products.emptyTitle"),
						description: t("shop:catalog.products.emptyDescription"),
						action: !isReadOnly ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setAddOpen(true),
							className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:catalog.products.addFirstProduct") })]
						}) : void 0
					}),
					items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hidden lg:block overflow-hidden rounded-2xl border border-slate-200 bg-white",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "min-w-full divide-y divide-slate-200 text-left text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-slate-50 text-slate-600",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:catalog.products.table.product")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:catalog.products.table.category")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:catalog.products.table.salesChannel")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:catalog.products.table.currentRate")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:catalog.products.table.pricingUnit")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:catalog.products.table.minStep")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:catalog.products.table.subscriptions")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold",
										children: t("shop:catalog.products.table.status")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 font-semibold text-right",
										children: t("shop:catalog.products.table.actions")
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: items.map((p) => {
									const resolvedChannel = p.salesChannel ?? (p.availableForSubscriptions === false ? "POS_ONLY" : p.availableForPos === false ? "SUBSCRIPTION_ONLY" : "SHARED");
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-slate-50/70",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-4 py-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-slate-900",
													children: p.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-mono text-[11px] text-slate-500",
													children: p.productCode
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 text-slate-700",
												children: t(`shop:catalog.products.categories.${p.category}`)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 text-slate-700 font-medium",
												children: t(`shop:catalog.products.salesChannels.${resolvedChannel}`)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-4 py-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-mono font-bold text-slate-900 tabular-nums",
													children: p.currentRate ? formatRatePerUnit(p.currentRate.pricePaise, p.baseUnit) : t("shop:catalog.products.table.noRate")
												}), p.nextScheduledRate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-mono text-[11px] text-sky-700",
													children: t("shop:catalog.products.table.nextRate", {
														rate: formatRatePerUnit(p.nextScheduledRate.pricePaise, p.baseUnit),
														date: p.nextScheduledRate.effectiveFromDate
													})
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 text-slate-700",
												children: t("shop:catalog.products.table.perUnit", { unit: formatPricingUnitLabel(p.baseUnit) })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-4 py-3 font-mono text-slate-700 tabular-nums",
												children: [
													formatQuantityWithUnit(p.minimumQuantityBase, p.baseUnit, p.displayUnit),
													" ",
													"/ +",
													formatQuantityWithUnit(p.quantityStepBase, p.baseUnit, p.displayUnit)
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-4 py-3 font-mono text-slate-700 tabular-nums",
												children: [t("shop:catalog.products.table.activeSubs", { count: p.subscriptionCounts?.active ?? 0 }), (p.subscriptionCounts?.paused ?? 0) > 0 ? t("shop:catalog.products.table.pausedSubsSuffix", { count: p.subscriptionCounts?.paused ?? 0 }) : ""]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: p.status })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-end gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setPriceModalProduct(p),
														className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:catalog.products.table.ratesButton") })]
													}), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setEditProduct(p),
														className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.edit") })]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setStatusModalProduct(p),
														className: `inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${p.status === "ACTIVE" ? "border-red-200 text-red-700 hover:bg-red-50" : "border-emerald-300 text-emerald-800 hover:bg-emerald-50"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Power, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: p.status === "ACTIVE" ? t("shop:catalog.products.table.deactivate") : t("shop:catalog.products.table.reactivate") })]
													})] })]
												})
											})
										]
									}, p._id);
								})
							})]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-3.5 lg:hidden",
						children: items.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingBag, { className: "h-4 w-4" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-bold text-slate-900",
											children: p.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-mono text-xs text-slate-500",
											children: [
												p.productCode,
												" ·",
												" ",
												t(`shop:catalog.products.categories.${p.category}`)
											]
										})] })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: p.status })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
									className: "grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: t("shop:catalog.products.table.currentRate")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "mt-0.5 font-mono font-bold text-slate-900 tabular-nums",
												children: p.currentRate ? formatRatePerUnit(p.currentRate.pricePaise, p.baseUnit) : t("shop:catalog.products.table.notSet")
											}),
											p.nextScheduledRate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "mt-0.5 font-mono text-[11px] text-sky-700",
												children: t("shop:catalog.products.table.nextRate", {
													rate: formatRatePerUnit(p.nextScheduledRate.pricePaise, p.baseUnit),
													date: p.nextScheduledRate.effectiveFromDate
												})
											})
										] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-500",
											children: t("shop:catalog.products.table.pricingUnit")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "mt-0.5 font-medium text-slate-800",
											children: t("shop:catalog.products.table.perUnit", { unit: formatPricingUnitLabel(p.baseUnit) })
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-500",
											children: t("shop:catalog.products.table.minStep")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
											className: "mt-0.5 font-mono text-slate-800 tabular-nums",
											children: [
												formatQuantityWithUnit(p.minimumQuantityBase, p.baseUnit, p.displayUnit),
												" ",
												"/ +",
												formatQuantityWithUnit(p.quantityStepBase, p.baseUnit, p.displayUnit)
											]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-500",
											children: t("shop:catalog.products.table.subscriptions")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
											className: "mt-0.5 font-mono text-slate-800 tabular-nums",
											children: [t("shop:catalog.products.table.activeSubs", { count: p.subscriptionCounts?.active ?? 0 }), (p.subscriptionCounts?.paused ?? 0) > 0 ? t("shop:catalog.products.table.pausedSubsSuffix", { count: p.subscriptionCounts?.paused ?? 0 }) : ""]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "col-span-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-slate-500",
												children: t("shop:catalog.products.table.salesChannel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "mt-0.5 font-medium text-slate-800",
												children: t(`shop:catalog.products.salesChannels.${p.salesChannel ?? (p.availableForSubscriptions === false ? "POS_ONLY" : p.availableForPos === false ? "SUBSCRIPTION_ONLY" : "SHARED")}`)
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setPriceModalProduct(p),
										className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:catalog.products.table.ratesHistoryButton") })]
									}), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setEditProduct(p),
										className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.edit") })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setStatusModalProduct(p),
										className: `inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${p.status === "ACTIVE" ? "border-red-200 text-red-700 hover:bg-red-50" : "border-emerald-300 text-emerald-800 hover:bg-emerald-50"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Power, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: p.status === "ACTIVE" ? t("shop:catalog.products.table.deactivate") : t("shop:catalog.products.table.reactivate") })]
									})] })]
								})
							]
						}, p._id))
					})] })
				]
			}),
			addOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductFormModal, { onClose: () => setAddOpen(false) }),
			editProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductFormModal, {
				product: editProduct,
				hasHistory: Boolean(editProduct.currentRate) || (editProduct.scheduledRatesCount ?? 0) > 0 || (editProduct.subscriptionCounts?.active ?? 0) + (editProduct.subscriptionCounts?.paused ?? 0) + (editProduct.subscriptionCounts?.stopped ?? 0) > 0,
				onClose: () => setEditProduct(null)
			}),
			priceModalProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductPriceModal, {
				product: priceModalProduct,
				isReadOnly,
				onClose: () => setPriceModalProduct(null)
			}),
			statusModalProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductStatusModal, {
				product: statusModalProduct,
				onClose: () => setStatusModalProduct(null)
			})
		]
	});
}
export { ProductsPage };
