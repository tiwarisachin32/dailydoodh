import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, Rt as CircleCheck, Zt as CalendarClock, cn as require_react, ct as Info, m as Trash2, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as adminApi } from "./adminApi-CDAJzWQZ.js";
import { p as formatPaiseToInr, u as formatIstDate } from "./formatters-CO7nw2SC.js";
import { n as PLATFORM_MODULES, r as deduplicateClientModules, t as ALL_PLATFORM_MODULES } from "./moduleEntitlements-DSASNzZU.js";
// src/features/admin/PlansPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var SEVEN_MODULE_COMBOS = [
	{
		key: "DELIVERY",
		modules: ["DELIVERY"]
	},
	{
		key: "PICKUP",
		modules: ["PICKUP"]
	},
	{
		key: "POS",
		modules: ["POS"]
	},
	{
		key: "DELIVERY+PICKUP",
		modules: ["DELIVERY", "PICKUP"]
	},
	{
		key: "DELIVERY+POS",
		modules: ["DELIVERY", "POS"]
	},
	{
		key: "PICKUP+POS",
		modules: ["PICKUP", "POS"]
	},
	{
		key: "DELIVERY+PICKUP+POS",
		modules: [
			"DELIVERY",
			"PICKUP",
			"POS"
		]
	}
];
function paiseToInputString(paise) {
	if (typeof paise !== "number" || !Number.isFinite(paise)) return "";
	return String(paise / 100);
}
function parseOptionalRupeesToPaise(raw) {
	const trimmed = raw.trim();
	if (!trimmed) return null;
	const parsed = Number(trimmed);
	if (!Number.isFinite(parsed) || parsed < 0) return NaN;
	return Math.round(parsed * 100);
}
function buildDiscountDrafts(discounts) {
	if (!Array.isArray(discounts)) return [];
	return discounts.map((d, idx) => ({
		id: `${d.combinationKey}-${idx}-${d.discountType}`,
		combinationKey: d.combinationKey || deduplicateClientModules(d.modules).join("+"),
		discountType: d.discountType,
		discountInput: d.discountType === "PERCENT" ? String(d.discountValue) : String(d.discountValue / 100),
		label: d.label ?? "",
		isActive: d.isActive !== false
	}));
}
function PlanEditorCard({ plan }) {
	const { t } = useTranslation(["admin", "common"]);
	const queryClient = useQueryClient();
	const activeSchedule = plan.pricingSchedule;
	const effectiveModulePricing = activeSchedule?.modulePricing ?? plan.modulePricing;
	const effectiveBundleDiscounts = activeSchedule?.bundleDiscounts ?? plan.bundleDiscounts;
	const [name, setName] = (0, import_react.useState)(plan.name);
	const [description, setDescription] = (0, import_react.useState)(plan.description ?? "");
	const [priceRupees, setPriceRupees] = (0, import_react.useState)(String((activeSchedule?.monthlyPricePaise ?? plan.monthlyPricePaise) / 100));
	const [modulePriceInputs, setModulePriceInputs] = (0, import_react.useState)({
		DELIVERY: paiseToInputString(effectiveModulePricing?.DELIVERY),
		PICKUP: paiseToInputString(effectiveModulePricing?.PICKUP),
		POS: paiseToInputString(effectiveModulePricing?.POS)
	});
	const [bundleDrafts, setBundleDrafts] = (0, import_react.useState)(() => buildDiscountDrafts(effectiveBundleDiscounts));
	const [pricingEffectiveFrom, setPricingEffectiveFrom] = (0, import_react.useState)("");
	const [pricingChangeNote, setPricingChangeNote] = (0, import_react.useState)("");
	const [maxCustomers, setMaxCustomers] = (0, import_react.useState)(String(plan.maxCustomers));
	const [maxEmployees, setMaxEmployees] = (0, import_react.useState)(String(plan.maxEmployees));
	const [featuresText, setFeaturesText] = (0, import_react.useState)(plan.features.join("\n"));
	const [includedModules, setIncludedModules] = (0, import_react.useState)(plan.includedModules && plan.includedModules.length > 0 ? deduplicateClientModules(plan.includedModules) : [PLATFORM_MODULES.DELIVERY]);
	const [availableModules, setAvailableModules] = (0, import_react.useState)(plan.availableModules && plan.availableModules.length > 0 ? deduplicateClientModules(plan.availableModules) : [...ALL_PLATFORM_MODULES]);
	const [isActive, setIsActive] = (0, import_react.useState)(plan.isActive);
	const [showAllCombos, setShowAllCombos] = (0, import_react.useState)(false);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	function toggleIncludedModule(mod) {
		setError(null);
		setIncludedModules((prev) => {
			const exists = prev.includes(mod);
			if (exists && prev.length <= 1) {
				setError(t("admin:modules.atLeastOneRequired"));
				return prev;
			}
			const next = exists ? prev.filter((item) => item !== mod) : deduplicateClientModules([...prev, mod]);
			if (!exists) setAvailableModules((avail) => deduplicateClientModules([...avail, mod]));
			return next;
		});
	}
	function toggleAvailableModule(mod) {
		if (includedModules.includes(mod)) return;
		setAvailableModules((prev) => prev.includes(mod) ? prev.filter((item) => item !== mod) : deduplicateClientModules([...prev, mod]));
	}
	function addBundleDiscountRule() {
		setBundleDrafts((prev) => [...prev, {
			id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			combinationKey: "DELIVERY+PICKUP",
			discountType: "FIXED_PAISE",
			discountInput: "",
			label: "",
			isActive: true
		}]);
	}
	function updateBundleRule(id, patch) {
		setBundleDrafts((prev) => prev.map((row) => row.id === id ? {
			...row,
			...patch
		} : row));
	}
	function removeBundleRule(id) {
		setBundleDrafts((prev) => prev.filter((row) => row.id !== id));
	}
	const comboPreviewRows = (0, import_react.useMemo)(() => {
		const baseNum = Number(priceRupees);
		const basePaise = Number.isFinite(baseNum) && baseNum >= 0 ? Math.round(baseNum * 100) : 0;
		const rates = {
			DELIVERY: parseOptionalRupeesToPaise(modulePriceInputs.DELIVERY),
			PICKUP: parseOptionalRupeesToPaise(modulePriceInputs.PICKUP),
			POS: parseOptionalRupeesToPaise(modulePriceInputs.POS)
		};
		return SEVEN_MODULE_COMBOS.map((combo) => {
			let gross = 0;
			let missingRate = false;
			for (const mod of combo.modules) {
				const r = rates[mod];
				if (r !== null && !Number.isNaN(r)) gross += r;
				else if (mod === "DELIVERY") gross += basePaise;
				else if (!includedModules.includes(mod)) missingRate = true;
			}
			let bestDiscount = 0;
			for (const rule of bundleDrafts) {
				if (!rule.isActive || rule.combinationKey !== combo.key) continue;
				const val = Number(rule.discountInput || 0);
				if (!Number.isFinite(val) || val < 0) continue;
				const disc = rule.discountType === "PERCENT" ? Math.min(gross, Math.round(gross * Math.min(100, val) / 100)) : Math.min(gross, Math.round(val * 100));
				if (disc > bestDiscount) bestDiscount = disc;
			}
			return {
				...combo,
				grossPaise: gross,
				discountPaise: bestDiscount,
				netPaise: Math.max(0, gross - bestDiscount),
				missingRate
			};
		});
	}, [
		priceRupees,
		modulePriceInputs,
		bundleDrafts,
		includedModules
	]);
	const mutation = useMutation({
		mutationFn: () => {
			const parsedRupees = Number(priceRupees);
			const parsedCustomers = Number.parseInt(maxCustomers, 10);
			const parsedEmployees = Number.parseInt(maxEmployees, 10);
			if (!Number.isFinite(parsedRupees) || parsedRupees < 0) throw new Error(t("admin:plans.validPriceError"));
			if (!Number.isInteger(parsedCustomers) || parsedCustomers < 1) throw new Error(t("admin:plans.validCustomerLimitError"));
			if (!Number.isInteger(parsedEmployees) || parsedEmployees < 1) throw new Error(t("admin:plans.validEmployeeLimitError"));
			if (includedModules.length === 0) throw new Error(t("admin:modules.atLeastOneRequired"));
			const parsedModulePricing = {
				DELIVERY: null,
				PICKUP: null,
				POS: null
			};
			for (const mod of ALL_PLATFORM_MODULES) {
				const paise = parseOptionalRupeesToPaise(modulePriceInputs[mod]);
				if (paise !== null && Number.isNaN(paise)) throw new Error(t("admin:plans.validModulePriceError", { module: t(`admin:modules.shortNames.${mod}`) }));
				parsedModulePricing[mod] = paise;
			}
			const parsedBundles = [];
			for (const rule of bundleDrafts) {
				const rawVal = Number(rule.discountInput || 0);
				if (!Number.isFinite(rawVal) || rawVal < 0) throw new Error(t("admin:plans.validBundleDiscountError"));
				if (rule.discountType === "PERCENT" && rawVal > 100) throw new Error(t("admin:plans.percentDiscountMaxError"));
				const combo = SEVEN_MODULE_COMBOS.find((c) => c.key === rule.combinationKey);
				if (!combo) continue;
				parsedBundles.push({
					combinationKey: combo.key,
					modules: combo.modules,
					discountType: rule.discountType,
					discountValue: rule.discountType === "PERCENT" ? Math.round(rawVal) : Math.round(rawVal * 100),
					label: rule.label.trim() || null,
					isActive: rule.isActive
				});
			}
			const features = featuresText.split("\n").map((line) => line.trim()).filter((line) => line.length > 0);
			return adminApi.updatePlan(plan._id, {
				name: name.trim(),
				description: description.trim(),
				monthlyPricePaise: Math.round(parsedRupees * 100),
				modulePricing: parsedModulePricing,
				bundleDiscounts: parsedBundles,
				pricingEffectiveFrom: pricingEffectiveFrom.trim() ? (/* @__PURE__ */ new Date(`${pricingEffectiveFrom.trim()}T00:00:00+05:30`)).toISOString() : null,
				pricingChangeNote: pricingChangeNote.trim() || null,
				maxCustomers: parsedCustomers,
				maxEmployees: parsedEmployees,
				features,
				includedModules,
				availableModules: deduplicateClientModules([...availableModules, ...includedModules]),
				isActive
			});
		},
		onSuccess: (updatedPlan) => {
			queryClient.invalidateQueries({ queryKey: ["admin-plans"] });
			queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
			setPricingEffectiveFrom("");
			setPricingChangeNote("");
			setError(null);
			const hasUpcoming = Boolean(updatedPlan.pricingSchedule?.upcomingRevision);
			setFeedback(hasUpcoming ? t("admin:plans.scheduledSuccess", { date: formatIstDate(updatedPlan.pricingSchedule.upcomingRevision.effectiveFrom) }) : t("admin:plans.updatedSuccess"));
		},
		onError: (err) => {
			setFeedback(null);
			setError(err instanceof ApiClientError || err instanceof Error ? err.message : t("admin:plans.updateError"));
		}
	});
	function handleSubmit(e) {
		e.preventDefault();
		setFeedback(null);
		setError(null);
		mutation.mutate();
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		onSubmit: handleSubmit,
		className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between gap-3 border-b border-slate-100 pb-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-mono text-xs text-slate-500",
						children: plan.planCode
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700",
						children: ["v", activeSchedule?.pricingVersion ?? plan.pricingVersion ?? 1]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-lg font-bold text-slate-900",
					children: plan.name
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-right",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-mono text-lg font-bold text-teal-700 tabular-nums",
						children: formatPaiseToInr(activeSchedule?.monthlyPricePaise ?? plan.monthlyPricePaise)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("admin:plans.perMonth")
					})]
				})]
			}),
			activeSchedule?.upcomingRevision && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900 flex items-start gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, {
					className: "h-4 w-4 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-0.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold",
						children: t("admin:plans.upcomingRevisionBanner", {
							version: activeSchedule.upcomingRevision.version,
							date: formatIstDate(activeSchedule.upcomingRevision.effectiveFrom),
							price: formatPaiseToInr(activeSchedule.upcomingRevision.monthlyPricePaise)
						})
					}), activeSchedule.upcomingRevision.notes && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "opacity-85",
						children: activeSchedule.upcomingRevision.notes
					})]
				})]
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
					className: "h-4 w-4 shrink-0",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: error })]
			}),
			feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 flex items-start gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
					className: "h-4 w-4 shrink-0",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: feedback })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				className: "block text-xs font-medium text-slate-700 mb-1",
				children: t("admin:plans.displayNameLabel")
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				type: "text",
				value: name,
				onChange: (e) => setName(e.target.value),
				className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				className: "block text-xs font-medium text-slate-700 mb-1",
				children: t("admin:plans.descriptionLabel")
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				type: "text",
				maxLength: 300,
				value: description,
				onChange: (e) => setDescription(e.target.value),
				placeholder: t("admin:plans.descriptionPlaceholder"),
				className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 gap-3 sm:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("admin:plans.monthlyPriceLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 0,
						step: "0.01",
						value: priceRupees,
						onChange: (e) => setPriceRupees(e.target.value),
						className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("admin:plans.maxCustomersLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 1,
						value: maxCustomers,
						onChange: (e) => setMaxCustomers(e.target.value),
						className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("admin:plans.maxEmployeesLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						min: 1,
						value: maxEmployees,
						onChange: (e) => setMaxEmployees(e.target.value),
						className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
					})] })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-semibold text-slate-800",
						children: t("admin:plans.modulePricingTitle")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-slate-500",
						children: t("admin:plans.modulePricingSubtitle")
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-2.5 sm:grid-cols-3",
						children: ALL_PLATFORM_MODULES.map((mod) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-[11px] font-medium text-slate-700 mb-1",
							children: [t(`admin:modules.shortNames.${mod}`), " (INR)"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							step: "0.01",
							value: modulePriceInputs[mod],
							onChange: (e) => setModulePriceInputs((prev) => ({
								...prev,
								[mod]: e.target.value
							})),
							placeholder: mod === "DELIVERY" ? `${priceRupees || 0}` : t("admin:plans.unconfiguredPlaceholder"),
							className: "min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono tabular-nums"
						})] }, `mp-${mod}`))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-t border-slate-200/80 pt-3 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-slate-800",
								children: t("admin:plans.bundleDiscountsTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-500",
								children: t("admin:plans.bundleDiscountsSubtitle")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: addBundleDiscountRule,
								className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:plans.addBundleRule") })]
							})]
						}), bundleDrafts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2",
							children: bundleDrafts.map((rule) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border border-slate-200 bg-white p-2.5 space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-2 sm:grid-cols-12",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "sm:col-span-5",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												value: rule.combinationKey,
												onChange: (e) => updateBundleRule(rule.id, { combinationKey: e.target.value }),
												className: "min-h-[34px] w-full rounded-lg border border-slate-300 bg-white px-2 text-[11px] font-medium",
												children: SEVEN_MODULE_COMBOS.map((combo) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: combo.key,
													children: combo.modules.map((m) => t(`admin:modules.shortNames.${m}`)).join(" + ")
												}, combo.key))
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "sm:col-span-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: rule.discountType,
												onChange: (e) => updateBundleRule(rule.id, { discountType: e.target.value }),
												className: "min-h-[34px] w-full rounded-lg border border-slate-300 bg-white px-2 text-[11px]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "FIXED_PAISE",
													children: t("admin:plans.discountFixedInr")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "PERCENT",
													children: t("admin:plans.discountPercent")
												})]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "sm:col-span-3 flex items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												min: 0,
												max: rule.discountType === "PERCENT" ? 100 : void 0,
												step: rule.discountType === "PERCENT" ? "1" : "0.01",
												value: rule.discountInput,
												onChange: (e) => updateBundleRule(rule.id, { discountInput: e.target.value }),
												placeholder: rule.discountType === "PERCENT" ? "%" : "INR",
												className: "min-h-[34px] w-full rounded-lg border border-slate-300 px-2 text-xs font-mono tabular-nums"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => removeBundleRule(rule.id),
												"aria-label": t("common:actions.delete"),
												className: "p-1.5 text-slate-400 hover:text-red-600 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												})
											})]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										maxLength: 120,
										value: rule.label,
										onChange: (e) => updateBundleRule(rule.id, { label: e.target.value }),
										placeholder: t("admin:plans.bundleLabelPlaceholder"),
										className: "min-h-[32px] flex-1 rounded-lg border border-slate-300 px-2 text-[11px]"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: rule.isActive,
											onChange: (e) => updateBundleRule(rule.id, { isActive: e.target.checked }),
											className: "h-3.5 w-3.5 rounded border-slate-300 text-teal-700"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:plans.ruleActive") })]
									})]
								})]
							}, rule.id))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-t border-slate-200/80 pt-3 grid grid-cols-1 gap-2 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-[11px] font-medium text-slate-600 mb-1",
							children: t("admin:plans.effectiveFromDateLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							value: pricingEffectiveFrom,
							onChange: (e) => setPricingEffectiveFrom(e.target.value),
							className: "min-h-[36px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-[11px] font-medium text-slate-600 mb-1",
							children: t("admin:plans.pricingChangeNoteLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							maxLength: 240,
							value: pricingChangeNote,
							onChange: (e) => setPricingChangeNote(e.target.value),
							placeholder: t("admin:plans.pricingChangeNotePlaceholder"),
							className: "min-h-[36px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-t border-slate-200/80 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setShowAllCombos((v) => !v),
							className: "text-[11px] font-semibold text-teal-700 hover:text-teal-800 cursor-pointer",
							children: showAllCombos ? t("admin:plans.hideComboMatrix") : t("admin:plans.showComboMatrix")
						}), showAllCombos && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 space-y-1 rounded-lg border border-slate-200 bg-white p-2.5 text-[11px]",
							children: comboPreviewRows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 py-0.5 border-b border-slate-100 last:border-b-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium text-slate-700",
									children: row.modules.map((m) => t(`admin:modules.shortNames.${m}`)).join(" + ")
								}), row.missingRate ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-amber-700 font-medium",
									children: t("admin:plans.rateNotConfigured")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono font-semibold text-slate-900 tabular-nums",
									children: [formatPaiseToInr(row.netPaise), row.discountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "ml-1 text-[10px] text-emerald-700",
										children: [
											"(-",
											formatPaiseToInr(row.discountPaise),
											")"
										]
									})]
								})]
							}, row.key))
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-semibold text-slate-800",
						children: t("admin:modules.planModulesTitle")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-slate-500",
						children: t("admin:modules.planModulesSubtitle")
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-medium text-slate-600",
							children: t("admin:modules.includedByDefaultLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-3",
							children: ALL_PLATFORM_MODULES.map((mod) => {
								const checked = includedModules.includes(mod);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked,
										disabled: checked && includedModules.length <= 1,
										onChange: () => toggleIncludedModule(mod),
										className: "h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`admin:modules.shortNames.${mod}`) })]
								}, `inc-${mod}`);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2 border-t border-slate-200/80 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-medium text-slate-600",
							children: t("admin:modules.availableOnPlanLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-3",
							children: ALL_PLATFORM_MODULES.map((mod) => {
								const isIncluded = includedModules.includes(mod);
								const checked = isIncluded || availableModules.includes(mod);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked,
										disabled: isIncluded,
										onChange: () => toggleAvailableModule(mod),
										className: "h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-700 disabled:opacity-60"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`admin:modules.shortNames.${mod}`) })]
								}, `avail-${mod}`);
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				className: "block text-xs font-medium text-slate-700 mb-1",
				children: t("admin:plans.featuresLabel")
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
				rows: 3,
				value: featuresText,
				onChange: (e) => setFeaturesText(e.target.value),
				className: "w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs leading-relaxed focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "flex min-h-[40px] items-center gap-2.5 text-sm text-slate-700 cursor-pointer",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "checkbox",
					checked: isActive,
					onChange: (e) => setIsActive(e.target.checked),
					className: "h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:plans.activeForNewLabel") })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "pt-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "submit",
					disabled: mutation.isPending,
					className: "min-h-[44px] w-full rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
					children: mutation.isPending ? t("common:actions.saving") : t("admin:plans.savePlan")
				})
			})
		]
	});
}
function PlansPage() {
	const { t } = useTranslation(["admin", "common"]);
	const { data: plans, isLoading, isError, error } = useQuery({
		queryKey: ["admin-plans"],
		queryFn: () => adminApi.listPlans()
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		title: t("admin:plans.pageTitle"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 flex items-start gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
						className: "h-4 w-4 shrink-0 mt-0.5 text-sky-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:plans.futureOnlyNotice") })]
				}),
				isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("admin:plans.loadingLabel") }),
				isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
					children: error instanceof Error ? error.message : t("admin:plans.loadError")
				}),
				plans && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 gap-6 lg:grid-cols-3",
					children: plans.map((plan) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlanEditorCard, { plan }, plan._id))
				})
			]
		})
	});
}
export { PlansPage };
