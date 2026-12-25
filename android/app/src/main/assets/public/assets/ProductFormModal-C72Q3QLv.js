import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Bt as ChevronUp, C as ShoppingBag, Ut as ChevronDown, cn as require_react, t as X } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as productApi } from "./productApi-WAOosDww.js";
import { C as getTodayIstIsoDate, D as parseRupeesInputToPaise, T as parseDecimalQuantityToBase, h as formatPricingUnitLabel } from "./formatters-CO7nw2SC.js";
// src/features/shop/ProductFormModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var CATEGORY_VALUES = [
	"MILK",
	"CURD",
	"PANEER",
	"GHEE",
	"BUTTERMILK",
	"OTHER"
];
var DISPLAY_UNITS_BY_BASE = {
	ML: ["LITRE", "ML"],
	GRAM: ["KG", "GRAM"],
	PIECE: ["PIECE"],
	PACKET: ["PACKET"]
};
function deriveInitialSalesChannel(product) {
	if (!product) return "SHARED";
	if (product.salesChannel) return product.salesChannel;
	const forSub = product.availableForSubscriptions !== false;
	const forPos = product.availableForPos !== false;
	if (forSub && !forPos) return "SUBSCRIPTION_ONLY";
	if (!forSub && forPos) return "POS_ONLY";
	return "SHARED";
}
function salesChannelToFlags(channel) {
	if (channel === "SUBSCRIPTION_ONLY") return {
		availableForSubscriptions: true,
		availableForPos: false
	};
	if (channel === "POS_ONLY") return {
		availableForSubscriptions: false,
		availableForPos: true
	};
	return {
		availableForSubscriptions: true,
		availableForPos: true
	};
}
function baseToInputDisplay(quantityBase, displayUnit) {
	if (displayUnit === "LITRE" || displayUnit === "KG") {
		const scaled = quantityBase / 1e3;
		return Number.isInteger(scaled) ? String(scaled) : scaled.toFixed(3).replace(/\.?0+$/, "");
	}
	return String(quantityBase);
}
function ProductFormModal({ product, hasHistory = false, onClose }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const isEdit = Boolean(product);
	const baseUnitLocked = isEdit && hasHistory;
	const todayIst = getTodayIstIsoDate();
	const [name, setName] = (0, import_react.useState)(product?.name ?? "");
	const [category, setCategory] = (0, import_react.useState)(product?.category ?? "MILK");
	const [description, setDescription] = (0, import_react.useState)(product?.description ?? "");
	const [baseUnit, setBaseUnit] = (0, import_react.useState)(product?.baseUnit ?? "ML");
	const [displayUnit, setDisplayUnit] = (0, import_react.useState)(product?.displayUnit ?? "LITRE");
	const [minQtyInput, setMinQtyInput] = (0, import_react.useState)(product ? baseToInputDisplay(product.minimumQuantityBase, product.displayUnit) : "0.5");
	const [stepQtyInput, setStepQtyInput] = (0, import_react.useState)(product ? baseToInputDisplay(product.quantityStepBase, product.displayUnit) : "0.25");
	const [salesChannel, setSalesChannel] = (0, import_react.useState)(() => deriveInitialSalesChannel(product));
	const [initialPriceInput, setInitialPriceInput] = (0, import_react.useState)("");
	const [initialPriceDate, setInitialPriceDate] = (0, import_react.useState)(todayIst);
	const [changeReason, setChangeReason] = (0, import_react.useState)("");
	const [showAdvancedFields, setShowAdvancedFields] = (0, import_react.useState)(Boolean(isEdit));
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const handleBaseUnitChange = (nextBase) => {
		setBaseUnit(nextBase);
		const nextDisplay = DISPLAY_UNITS_BY_BASE[nextBase][0];
		setDisplayUnit(nextDisplay);
		if (nextBase === "ML") {
			setMinQtyInput(nextDisplay === "LITRE" ? "0.5" : "250");
			setStepQtyInput(nextDisplay === "LITRE" ? "0.25" : "250");
		} else if (nextBase === "GRAM") {
			setMinQtyInput(nextDisplay === "KG" ? "0.25" : "250");
			setStepQtyInput(nextDisplay === "KG" ? "0.25" : "250");
		} else {
			setMinQtyInput("1");
			setStepQtyInput("1");
		}
	};
	const handleDisplayUnitChange = (nextDisplay) => {
		const minParsed = parseDecimalQuantityToBase(minQtyInput, displayUnit);
		const stepParsed = parseDecimalQuantityToBase(stepQtyInput, displayUnit);
		setDisplayUnit(nextDisplay);
		if (minParsed.ok) setMinQtyInput(baseToInputDisplay(minParsed.quantityBase, nextDisplay));
		if (stepParsed.ok) setStepQtyInput(baseToInputDisplay(stepParsed.quantityBase, nextDisplay));
	};
	const mutation = useMutation({
		mutationFn: async () => {
			const minParsed = parseDecimalQuantityToBase(minQtyInput, displayUnit);
			if (!minParsed.ok) throw new Error(t("shop:catalog.products.form.minQtyErrorPrefix", { error: minParsed.error }));
			const stepParsed = parseDecimalQuantityToBase(stepQtyInput, displayUnit);
			if (!stepParsed.ok) throw new Error(t("shop:catalog.products.form.stepQtyErrorPrefix", { error: stepParsed.error }));
			const availabilityFlags = salesChannelToFlags(salesChannel);
			if (isEdit && product) return productApi.update(product._id, {
				name: name.trim(),
				category,
				description: description.trim() || null,
				...baseUnitLocked ? {} : { baseUnit },
				displayUnit,
				minimumQuantityBase: minParsed.quantityBase,
				quantityStepBase: stepParsed.quantityBase,
				...availabilityFlags,
				expectedVersion: product.version,
				changeReason: changeReason.trim() || void 0
			});
			let initialPricePaise;
			if (initialPriceInput.trim()) {
				const parsedRate = parseRupeesInputToPaise(initialPriceInput);
				if (!parsedRate.ok) throw new Error(t("shop:catalog.products.form.initialRateErrorPrefix", { error: parsedRate.error }));
				initialPricePaise = parsedRate.pricePaise;
			}
			return productApi.create({
				name: name.trim(),
				category,
				description: description.trim() || null,
				baseUnit,
				displayUnit,
				minimumQuantityBase: minParsed.quantityBase,
				quantityStepBase: stepParsed.quantityBase,
				...availabilityFlags,
				initialPricePaise,
				initialPriceEffectiveFromDate: initialPricePaise ? initialPriceDate : void 0,
				initialPriceReason: changeReason.trim() || void 0
			});
		},
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["products"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-pos-catalog"] }),
				queryClient.invalidateQueries({ queryKey: ["employee-pos-catalog"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-pos-foundation"] }),
				...product ? [queryClient.invalidateQueries({ queryKey: ["product-detail", product._id] })] : []
			]);
			onClose();
		},
		onError: (err) => {
			if (err instanceof ApiClientError) setErrorMsg(err.message);
			else if (err instanceof Error) setErrorMsg(err.message);
			else setErrorMsg(t("shop:catalog.products.form.saveError"));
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
		"aria-labelledby": "product-form-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b border-slate-200 px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingBag, {
						className: "h-5 w-5 text-teal-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "product-form-title",
						className: "text-base font-semibold text-slate-900",
						children: isEdit ? t("shop:catalog.products.form.editTitle", { code: product?.productCode ?? "" }) : t("shop:catalog.products.form.addTitle")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("shop:catalog.products.form.subtitle")
					})] })]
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
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:catalog.products.form.nameLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									minLength: 2,
									maxLength: 120,
									value: name,
									onChange: (e) => setName(e.target.value),
									placeholder: t("shop:catalog.products.form.namePlaceholder"),
									className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:catalog.products.form.categoryLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: category,
								onChange: (e) => setCategory(e.target.value),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
								children: CATEGORY_VALUES.map((val) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: val,
									children: t(`shop:catalog.products.formCategories.${val}`)
								}, val))
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:catalog.products.form.baseUnitLabel")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: baseUnit,
									disabled: baseUnitLocked,
									onChange: (e) => handleBaseUnitChange(e.target.value),
									className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-500",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "ML",
											children: t("shop:catalog.products.baseUnits.ML")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "GRAM",
											children: t("shop:catalog.products.baseUnits.GRAM")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "PACKET",
											children: t("shop:catalog.products.baseUnits.PACKET")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "PIECE",
											children: t("shop:catalog.products.baseUnits.PIECE")
										})
									]
								}),
								baseUnitLocked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-[11px] text-amber-700",
									children: t("shop:catalog.products.form.baseUnitLocked")
								})
							] })
						]
					}),
					!isEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-slate-900",
							children: t("shop:catalog.products.form.initialRateTitle", { unit: formatPricingUnitLabel(baseUnit) })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-medium text-slate-700 mb-1",
								children: t("shop:catalog.products.form.rateInrLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								inputMode: "decimal",
								value: initialPriceInput,
								onChange: (e) => setInitialPriceInput(e.target.value),
								placeholder: t("shop:catalog.products.form.rateInrPlaceholder"),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-medium text-slate-700 mb-1",
								children: t("shop:catalog.products.form.effectiveFromLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								min: todayIst,
								value: initialPriceDate,
								onChange: (e) => setInitialPriceDate(e.target.value),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
							})] })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-expanded": showAdvancedFields,
							onClick: () => setShowAdvancedFields((prev) => !prev),
							className: "flex w-full min-h-[44px] items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100/70 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:catalog.products.form.advancedOptionsToggle", {
								unit: t(`shop:catalog.products.displayUnits.${displayUnit}`),
								min: minQtyInput,
								step: stepQtyInput
							}) }), showAdvancedFields ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-4 w-4 shrink-0 text-slate-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 shrink-0 text-slate-500" })]
						}), showAdvancedFields && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "border-t border-slate-200 bg-white p-3.5 space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:catalog.products.form.displayUnitLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
											value: displayUnit,
											onChange: (e) => handleDisplayUnitChange(e.target.value),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
											children: DISPLAY_UNITS_BY_BASE[baseUnit].map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: u,
												children: t(`shop:catalog.products.displayUnits.${u}`)
											}, u))
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:catalog.products.form.pricingUnitLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "min-h-[42px] flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700",
											children: t("shop:catalog.products.form.perUnit", { unit: formatPricingUnitLabel(baseUnit) })
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:catalog.products.form.minQuantityLabel", { unit: t(`shop:catalog.products.displayUnits.${displayUnit}`) })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											inputMode: "decimal",
											required: true,
											value: minQtyInput,
											onChange: (e) => setMinQtyInput(e.target.value),
											placeholder: displayUnit === "LITRE" ? t("shop:catalog.products.form.placeholderLitre") : t("shop:catalog.products.form.placeholderOther"),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:catalog.products.form.stepQuantityLabel", { unit: t(`shop:catalog.products.displayUnits.${displayUnit}`) })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											inputMode: "decimal",
											required: true,
											value: stepQtyInput,
											onChange: (e) => setStepQtyInput(e.target.value),
											placeholder: displayUnit === "LITRE" ? t("shop:catalog.products.form.placeholderStepLitre") : t("shop:catalog.products.form.placeholderOther"),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
										})] })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-800",
											children: t("shop:catalog.products.form.salesChannelLabel")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "grid grid-cols-1 gap-2 sm:grid-cols-3",
											children: [
												"SHARED",
												"SUBSCRIPTION_ONLY",
												"POS_ONLY"
											].map((channelOption) => {
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setSalesChannel(channelOption),
													className: `min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-semibold transition cursor-pointer ${salesChannel === channelOption ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"}`,
													children: t(`shop:catalog.products.salesChannels.${channelOption}`)
												}, channelOption);
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-600",
											children: t(`shop:catalog.products.salesChannelHints.${salesChannel}`)
										}),
										isEdit && product?.availableForSubscriptions !== false && salesChannel === "POS_ONLY" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-amber-800",
											children: t("shop:catalog.products.form.existingSubscriptionsSafeNote")
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:catalog.products.form.descriptionLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: 2,
									maxLength: 300,
									value: description,
									onChange: (e) => setDescription(e.target.value),
									placeholder: t("shop:catalog.products.form.descriptionPlaceholder"),
									className: "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: isEdit ? t("shop:catalog.products.form.updateReasonLabel") : t("shop:catalog.products.form.rateNoteLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									maxLength: 240,
									value: changeReason,
									onChange: (e) => setChangeReason(e.target.value),
									placeholder: isEdit ? t("shop:catalog.products.form.updateReasonPlaceholder") : t("shop:catalog.products.form.rateNotePlaceholder"),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
								})] })
							]
						})]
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
							disabled: mutation.isPending,
							className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
							children: mutation.isPending ? t("common:actions.saving") : isEdit ? t("shop:catalog.products.form.saveChanges") : t("shop:catalog.products.form.createProduct")
						})]
					})
				]
			})]
		})
	});
}
export { ProductFormModal as t };
