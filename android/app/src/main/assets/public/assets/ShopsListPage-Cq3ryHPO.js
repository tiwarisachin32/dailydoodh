import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, Vt as ChevronRight, Wt as Check, cn as require_react, j as Search, t as X, v as Sparkles, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { c as useNavigate, n as Link, u as useSearchParams } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as adminApi } from "./adminApi-CDAJzWQZ.js";
import { f as formatMobileDisplay, p as formatPaiseToInr, u as formatIstDate } from "./formatters-CO7nw2SC.js";
import { n as PLATFORM_MODULES, t as ALL_PLATFORM_MODULES } from "./moduleEntitlements-DSASNzZU.js";
// src/features/admin/CreateShopModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function buildDefaultModuleDrafts(includedModules) {
	const included = new Set(includedModules && includedModules.length > 0 ? includedModules : [PLATFORM_MODULES.DELIVERY]);
	return {
		DELIVERY: {
			selected: included.has(PLATFORM_MODULES.DELIVERY),
			effectiveFrom: "",
			expiresAt: "",
			isComplimentary: false,
			reason: ""
		},
		PICKUP: {
			selected: included.has(PLATFORM_MODULES.PICKUP),
			effectiveFrom: "",
			expiresAt: "",
			isComplimentary: false,
			reason: ""
		},
		POS: {
			selected: included.has(PLATFORM_MODULES.POS),
			effectiveFrom: "",
			expiresAt: "",
			isComplimentary: false,
			reason: ""
		}
	};
}
function CreateShopModal({ onClose, onCreated }) {
	const { t } = useTranslation(["admin", "common"]);
	const queryClient = useQueryClient();
	const [form, setForm] = (0, import_react.useState)({
		shopName: "",
		ownerName: "",
		mobile: "",
		email: "",
		address: "",
		city: "",
		state: "",
		postalCode: "",
		upiId: "",
		planId: "",
		initialPassword: ""
	});
	const [moduleDrafts, setModuleDrafts] = (0, import_react.useState)(() => buildDefaultModuleDrafts([PLATFORM_MODULES.DELIVERY]));
	const [hasCustomizedModules, setHasCustomizedModules] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const plansQuery = useQuery({
		queryKey: ["admin-plans"],
		queryFn: () => adminApi.listPlans()
	});
	const activePlans = (plansQuery.data ?? []).filter((p) => p.isActive);
	(0, import_react.useEffect)(() => {
		if (activePlans.length > 0 && !form.planId) {
			const basicPlan = activePlans.find((p) => p.planCode === "BASIC") ?? activePlans[0];
			setForm((prev) => ({
				...prev,
				planId: basicPlan._id
			}));
			if (!hasCustomizedModules) setModuleDrafts(buildDefaultModuleDrafts(basicPlan.includedModules));
		}
	}, [
		activePlans,
		form.planId,
		hasCustomizedModules
	]);
	const mutation = useMutation({
		mutationFn: (payload) => adminApi.createShop({
			...payload,
			planId: payload.planId || void 0
		}),
		onSuccess: (result) => {
			queryClient.invalidateQueries({ queryKey: ["admin-shops"] });
			queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
			queryClient.invalidateQueries({ queryKey: ["admin-subscriptions"] });
			onCreated(result.shop._id);
		},
		onError: (err) => {
			setError(err instanceof ApiClientError ? err.message : t("admin:createShopModal.submitError"));
		}
	});
	const selectedPlan = activePlans.find((p) => p._id === form.planId) ?? activePlans[0] ?? null;
	const selectedModules = ALL_PLATFORM_MODULES.filter((mod) => moduleDrafts[mod].selected);
	const complimentarySignature = selectedModules.map((mod) => moduleDrafts[mod].isComplimentary ? `${mod}:${moduleDrafts[mod].reason.trim()}` : mod).join("|");
	const quoteQuery = useQuery({
		queryKey: [
			"admin-create-shop-quote",
			selectedPlan?._id ?? "",
			selectedModules.join(","),
			complimentarySignature
		],
		enabled: Boolean(selectedPlan?._id) && selectedModules.length > 0,
		queryFn: () => adminApi.quoteSubscription({
			planId: selectedPlan._id,
			selectedModules,
			billingMonths: 1,
			complimentaryModules: selectedModules.filter((mod) => moduleDrafts[mod].isComplimentary).map((mod) => ({
				module: mod,
				isComplimentary: true,
				reason: moduleDrafts[mod].reason.trim() || null,
				status: "ACTIVE"
			}))
		})
	});
	function handleSelectPlan(planId) {
		updateField("planId", planId);
		const chosen = activePlans.find((p) => p._id === planId);
		if (chosen && !hasCustomizedModules) setModuleDrafts(buildDefaultModuleDrafts(chosen.includedModules));
	}
	function toggleModule(mod) {
		setHasCustomizedModules(true);
		setModuleDrafts((prev) => {
			const currentlySelectedCount = ALL_PLATFORM_MODULES.filter((m) => prev[m].selected).length;
			if (prev[mod].selected && currentlySelectedCount <= 1) {
				setError(t("admin:modules.atLeastOneRequired"));
				return prev;
			}
			setError(null);
			return {
				...prev,
				[mod]: {
					...prev[mod],
					selected: !prev[mod].selected
				}
			};
		});
	}
	function updateModuleDraft(mod, patch) {
		setHasCustomizedModules(true);
		setModuleDrafts((prev) => ({
			...prev,
			[mod]: {
				...prev[mod],
				...patch
			}
		}));
	}
	function handleSubmit(e) {
		e.preventDefault();
		if (mutation.isPending) return;
		setError(null);
		if (!form.shopName.trim() || !form.ownerName.trim() || !form.mobile.trim() || !form.email.trim() || !form.address.trim() || !form.city.trim() || !form.state.trim() || !form.postalCode.trim() || !form.initialPassword) {
			setError(t("admin:createShopModal.requiredFieldsError"));
			return;
		}
		if (selectedModules.length === 0) {
			setError(t("admin:modules.atLeastOneRequired"));
			return;
		}
		const planIncluded = new Set(selectedPlan?.includedModules && selectedPlan.includedModules.length > 0 ? selectedPlan.includedModules : [PLATFORM_MODULES.DELIVERY]);
		const moduleEntitlements = [];
		for (const mod of selectedModules) {
			const draft = moduleDrafts[mod];
			if (draft.isComplimentary && !draft.reason.trim()) {
				setError(t("admin:modules.complimentaryReasonRequired", { module: t(`admin:modules.names.${mod}`) }));
				return;
			}
			if (draft.effectiveFrom && draft.expiresAt && draft.expiresAt <= draft.effectiveFrom) {
				setError(t("admin:modules.invalidDateRange", { module: t(`admin:modules.names.${mod}`) }));
				return;
			}
			moduleEntitlements.push({
				module: mod,
				status: "ACTIVE",
				source: draft.isComplimentary ? "COMPLIMENTARY" : planIncluded.has(mod) ? "PLAN_INCLUDED" : "PLATFORM_GRANTED",
				...draft.effectiveFrom ? { effectiveFrom: draft.effectiveFrom } : {},
				...draft.expiresAt ? { expiresAt: draft.expiresAt } : { expiresAt: null },
				isComplimentary: draft.isComplimentary,
				reason: draft.reason.trim() || null
			});
		}
		mutation.mutate({
			...form,
			modules: selectedModules,
			moduleEntitlements
		});
	}
	function updateField(key, value) {
		setForm((prev) => ({
			...prev,
			[key]: value
		}));
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "create-shop-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-h-[92vh] w-full sm:max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 shadow-xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between border-b border-slate-100 pb-4 mb-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "create-shop-title",
						className: "text-lg font-bold text-slate-900",
						children: t("admin:createShopModal.title")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-600 mt-0.5",
						children: t("admin:createShopModal.subtitle")
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": t("common:actions.close"),
						className: "flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "h-5 w-5",
							"aria-hidden": "true"
						})
					})]
				}),
				error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					role: "alert",
					className: "mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 flex items-start gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: error })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("admin:createShopModal.shopNameLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: form.shopName,
									onChange: (e) => updateField("shopName", e.target.value),
									placeholder: t("admin:createShopModal.shopNamePlaceholder"),
									className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("admin:createShopModal.ownerNameLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: form.ownerName,
									onChange: (e) => updateField("ownerName", e.target.value),
									placeholder: t("admin:createShopModal.ownerNamePlaceholder"),
									className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("admin:createShopModal.ownerMobileLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "tel",
									value: form.mobile,
									onChange: (e) => updateField("mobile", e.target.value),
									placeholder: t("admin:createShopModal.ownerMobilePlaceholder"),
									className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("admin:createShopModal.ownerEmailLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "email",
									value: form.email,
									onChange: (e) => updateField("email", e.target.value),
									placeholder: t("admin:createShopModal.ownerEmailPlaceholder"),
									className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: t("admin:createShopModal.addressLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: form.address,
							onChange: (e) => updateField("address", e.target.value),
							placeholder: t("admin:createShopModal.addressPlaceholder"),
							className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-4 sm:grid-cols-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("admin:createShopModal.cityLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: form.city,
									onChange: (e) => updateField("city", e.target.value),
									placeholder: t("admin:createShopModal.cityPlaceholder"),
									className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("admin:createShopModal.stateLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: form.state,
									onChange: (e) => updateField("state", e.target.value),
									placeholder: t("admin:createShopModal.statePlaceholder"),
									className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("admin:createShopModal.postalCodeLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: form.postalCode,
									onChange: (e) => updateField("postalCode", e.target.value),
									placeholder: t("admin:createShopModal.postalCodePlaceholder"),
									className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700",
									children: t("admin:createShopModal.planLabel")
								}), selectedPlan && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-xs text-slate-600 tabular-nums",
									children: t("admin:createShopModal.planLimitsLine", {
										customers: selectedPlan.maxCustomers,
										employees: selectedPlan.maxEmployees
									})
								})]
							}), plansQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600",
								children: t("admin:createShopModal.loadingPlans")
							}) : activePlans.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-800",
								children: t("admin:createShopModal.defaultBasicNotice")
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 gap-2.5 sm:grid-cols-3",
								children: activePlans.map((plan) => {
									const isSelected = plan._id === form.planId;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => handleSelectPlan(plan._id),
										className: `min-h-[76px] text-left rounded-xl border p-3 transition-colors cursor-pointer ${isSelected ? "border-teal-700 bg-teal-50/70 ring-1 ring-teal-700" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-sm font-semibold text-slate-900",
													children: plan.name
												}), isSelected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
													className: "h-4 w-4 text-teal-700 shrink-0",
													"aria-hidden": "true"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "mt-0.5 font-mono text-xs font-semibold text-teal-800 tabular-nums",
												children: [formatPaiseToInr(plan.monthlyPricePaise), t("admin:createShopModal.perMo")]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 text-[11px] text-slate-600 tabular-nums",
												children: t("admin:createShopModal.planCardLimits", {
													customers: plan.maxCustomers,
													employees: plan.maxEmployees
												})
											})
										]
									}, plan._id);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-semibold text-slate-900",
										children: t("admin:modules.createShopTitle")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-600",
										children: t("admin:modules.createShopSubtitle")
									})] }), hasCustomizedModules && selectedPlan && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setHasCustomizedModules(false);
											setModuleDrafts(buildDefaultModuleDrafts(selectedPlan.includedModules));
										},
										className: "text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer",
										children: t("admin:modules.resetToPlanDefaults")
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-2.5",
									children: ALL_PLATFORM_MODULES.map((mod) => {
										const draft = moduleDrafts[mod];
										const isLastSelected = draft.selected && selectedModules.length <= 1;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `rounded-xl border bg-white p-3 transition-colors ${draft.selected ? "border-teal-300" : "border-slate-200"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "flex items-start justify-between gap-3 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-start gap-2.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "checkbox",
														checked: draft.selected,
														disabled: isLastSelected,
														onChange: () => toggleModule(mod),
														className: "mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700 disabled:opacity-60"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-sm font-semibold text-slate-900",
														children: t(`admin:modules.names.${mod}`)
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-slate-500",
														children: t(`admin:modules.descriptions.${mod}`)
													})] })]
												}), draft.isComplimentary && draft.selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-medium text-amber-800",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
														className: "h-3 w-3",
														"aria-hidden": "true"
													}), t("admin:modules.complimentaryTag")]
												})]
											}), draft.selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-3 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-2.5 sm:grid-cols-3",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-[11px] font-medium text-slate-600 mb-1",
														children: t("admin:modules.effectiveFromLabel")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "date",
														value: draft.effectiveFrom,
														onChange: (e) => updateModuleDraft(mod, { effectiveFrom: e.target.value }),
														className: "min-h-[36px] w-full rounded-lg border border-slate-300 px-2.5 text-xs"
													})] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
														className: "block text-[11px] font-medium text-slate-600 mb-1",
														children: t("admin:modules.expiresAtLabel")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "date",
														value: draft.expiresAt,
														onChange: (e) => updateModuleDraft(mod, { expiresAt: e.target.value }),
														className: "min-h-[36px] w-full rounded-lg border border-slate-300 px-2.5 text-xs"
													})] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "flex items-end pb-1",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "checkbox",
																checked: draft.isComplimentary,
																onChange: (e) => updateModuleDraft(mod, { isComplimentary: e.target.checked }),
																className: "h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:modules.complimentaryAccessLabel") })]
														})
													}),
													(draft.isComplimentary || draft.expiresAt) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "sm:col-span-3",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "text",
															value: draft.reason,
															maxLength: 240,
															onChange: (e) => updateModuleDraft(mod, { reason: e.target.value }),
															placeholder: draft.isComplimentary ? t("admin:modules.complimentaryReasonPlaceholder") : t("admin:modules.optionalGrantNotePlaceholder"),
															className: "min-h-[36px] w-full rounded-lg border border-slate-300 px-2.5 text-xs"
														})
													})
												]
											})]
										}, mod);
									})
								}),
								selectedPlan && selectedModules.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-teal-200 bg-white p-3.5 space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-semibold text-slate-800",
											children: t("admin:createShopModal.postTrialQuoteHeading")
										}), quoteQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs text-slate-500",
											children: t("common:actions.loading", { defaultValue: "Calculating..." })
										}) : quoteQuery.data ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-sm font-bold text-teal-800 tabular-nums",
											children: [formatPaiseToInr(quoteQuery.data.netMonthlyPaise), t("admin:createShopModal.perMo")]
										}) : null]
									}), quoteQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1 text-[11px] text-slate-600",
										children: [
											quoteQuery.data.moduleCharges.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [t(`admin:modules.shortNames.${line.module}`), line.isComplimentary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-800",
													children: t("admin:modules.complimentaryTag")
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono tabular-nums text-slate-800",
													children: line.isComplimentary ? formatPaiseToInr(0) : line.configured === false ? t("admin:plans.rateNotConfigured") : formatPaiseToInr(line.chargedPaise)
												})]
											}, `q-${line.module}`)),
											quoteQuery.data.discountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2 text-emerald-700 font-medium",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: quoteQuery.data.discountLabel || t("admin:plans.bundleDiscountApplied") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono tabular-nums",
													children: ["-", formatPaiseToInr(quoteQuery.data.discountPaise)]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "border-t border-slate-100 pt-1 text-[10px] text-slate-500",
												children: t("admin:createShopModal.freeTrialQuoteNote")
											})
										]
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: t("admin:createShopModal.upiIdLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: form.upiId ?? "",
								onChange: (e) => updateField("upiId", e.target.value),
								placeholder: t("admin:createShopModal.upiIdPlaceholder"),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: t("admin:createShopModal.tempPasswordLabel")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "password",
									value: form.initialPassword,
									onChange: (e) => updateField("initialPassword", e.target.value),
									placeholder: t("admin:createShopModal.tempPasswordPlaceholder"),
									className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs text-slate-500",
									children: t("admin:createShopModal.tempPasswordHint")
								})
							] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-3 border-t border-slate-100 pt-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onClose,
								className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: mutation.isPending,
								className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
								children: mutation.isPending ? t("admin:createShopModal.creatingShop") : t("admin:createShopModal.createButton", { planName: selectedPlan?.name ?? t("admin:createShopModal.freePlanWord") })
							})]
						})
					]
				})
			]
		})
	});
}
// src/features/admin/ShopsListPage.tsx
var STATUS_FILTERS = [
	"ALL",
	"ACTIVE",
	"INACTIVE",
	"SUSPENDED"
];
function ShopsListPage() {
	const { t } = useTranslation(["admin", "common"]);
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const [search, setSearch] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const [page, setPage] = (0, import_react.useState)(1);
	const [modalOpen, setModalOpen] = (0, import_react.useState)(searchParams.get("create") === "1");
	(0, import_react.useEffect)(() => {
		if (searchParams.get("create") === "1") setModalOpen(true);
	}, [searchParams]);
	const { data, isLoading, isError, error } = useQuery({
		queryKey: [
			"admin-shops",
			search,
			statusFilter,
			page
		],
		queryFn: () => adminApi.listShops({
			search: search.trim() || void 0,
			status: statusFilter,
			page,
			limit: 20
		})
	});
	function closeCreateModal() {
		setModalOpen(false);
		if (searchParams.has("create")) {
			const next = new URLSearchParams(searchParams);
			next.delete("create");
			setSearchParams(next, { replace: true });
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("admin:shops.pageTitle"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative flex-1 max-w-md",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
							className: "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "search",
							value: search,
							onChange: (e) => {
								setSearch(e.target.value);
								setPage(1);
							},
							placeholder: t("admin:shops.searchPlaceholder"),
							"aria-label": t("admin:shops.searchAria"),
							className: "min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1",
							children: STATUS_FILTERS.map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setStatusFilter(st);
									setPage(1);
								},
								className: `min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${statusFilter === st ? "bg-teal-700 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`,
								children: st === "ALL" ? t("admin:shops.filterAll") : t(`common:status.${st}`, { defaultValue: st })
							}, st))
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setModalOpen(true),
							className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:shops.addShop") })]
						})]
					})]
				}),
				isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("admin:shops.loadingLabel") }),
				isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
					children: error instanceof Error ? error.message : t("admin:shops.loadError")
				}),
				data && data.shops.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					title: t("admin:shops.emptyTitle"),
					description: search || statusFilter !== "ALL" ? t("admin:shops.emptyFilteredDesc") : t("admin:shops.emptyDefaultDesc"),
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setModalOpen(true),
						className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
							className: "h-4 w-4",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:shops.onboardFirstShop") })]
					})
				}),
				data && data.shops.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3 md:hidden",
						children: data.shops.map((shop) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: `/admin/shops/${shop._id}`,
							className: "block rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-700/40 transition-colors",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold text-slate-900 truncate",
											children: shop.shopName
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-0.5 text-xs text-slate-500 font-mono tabular-nums",
											children: [
												shop.shopCode,
												" · ",
												shop.city,
												", ",
												shop.state
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
										className: "h-5 w-5 text-slate-400 shrink-0",
										"aria-hidden": "true"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: shop.status }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-600 tabular-nums",
										children: [
											shop.subscription?.planId?.name ?? "Basic",
											" ·",
											" ",
											t(`common:status.${shop.subscriptionState.effectiveStatus}`, { defaultValue: shop.subscriptionState.effectiveStatus })
										]
									})]
								}),
								shop.moduleEntitlements && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-2 flex flex-wrap gap-1.5",
									children: shop.moduleEntitlements.activeModules.map((mod) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700",
										children: t(`admin:modules.shortNames.${mod}`)
									}, mod))
								})
							]
						}, shop._id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hidden md:block overflow-hidden rounded-2xl border border-slate-200 bg-white",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-left text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-4 py-3.5",
											children: t("admin:shops.colShop")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-4 py-3.5",
											children: t("admin:shops.colOwner")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-4 py-3.5",
											children: t("admin:shops.colLocation")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-4 py-3.5",
											children: t("admin:shops.colShopStatus")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-4 py-3.5",
											children: t("admin:shops.colSubscription")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-4 py-3.5 text-right",
											children: t("admin:shops.colPeriodEnd")
										})
									] })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-slate-100",
									children: data.shops.map((shop) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										onClick: () => navigate(`/admin/shops/${shop._id}`),
										className: "hover:bg-slate-50 cursor-pointer transition-colors",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-4 py-3.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-semibold text-slate-900",
														children: shop.shopName
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-mono text-xs text-slate-500 tabular-nums",
														children: shop.shopCode
													}),
													shop.moduleEntitlements && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "mt-1 flex flex-wrap gap-1",
														children: shop.moduleEntitlements.activeModules.map((mod) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700",
															children: t(`admin:modules.shortNames.${mod}`)
														}, mod))
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-4 py-3.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-slate-900",
													children: shop.ownerName
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "font-mono text-xs text-slate-500 tabular-nums",
													children: formatMobileDisplay(shop.mobile)
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-4 py-3.5 text-slate-700",
												children: [
													shop.city,
													", ",
													shop.state
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3.5",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: shop.status })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-4 py-3.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-slate-900 font-medium",
													children: shop.subscription?.planId?.name ?? "Basic"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "text-xs text-slate-500",
													children: [
														t(`common:status.${shop.subscriptionState.effectiveStatus}`, { defaultValue: shop.subscriptionState.effectiveStatus }),
														" ",
														"(",
														t("admin:shops.daysLeft", { days: shop.subscriptionState.daysRemaining }),
														")"
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums",
												children: formatIstDate(shop.subscriptionState.activeEndDate)
											})
										]
									}, shop._id))
								})]
							})
						})
					}),
					data.meta.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between pt-2 text-sm text-slate-600",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "tabular-nums",
							children: t("admin:shops.pageSummary", {
								page: data.meta.page,
								totalPages: data.meta.totalPages,
								total: data.meta.total
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: page <= 1,
								onClick: () => setPage((p) => Math.max(1, p - 1)),
								className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
								children: t("admin:shops.previous")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: page >= data.meta.totalPages,
								onClick: () => setPage((p) => p + 1),
								className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
								children: t("admin:shops.next")
							})]
						})]
					})
				] })
			]
		}), modalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreateShopModal, {
			onClose: closeCreateModal,
			onCreated: (shopId) => {
				closeCreateModal();
				navigate(`/admin/shops/${shopId}`);
			}
		})]
	});
}
export { ShopsListPage };
