import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Rt as CircleCheck, T as ShieldAlert, cn as require_react, nn as ArrowLeft, ot as Layers, st as KeyRound, t as X, v as Sparkles, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { l as useParams, n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as adminApi } from "./adminApi-CDAJzWQZ.js";
import { f as formatMobileDisplay, p as formatPaiseToInr, u as formatIstDate } from "./formatters-CO7nw2SC.js";
import { c as toIstDateInputValue, i as getModuleStatusBadgeTone, t as ALL_PLATFORM_MODULES } from "./moduleEntitlements-DSASNzZU.js";
// src/features/admin/ShopDetailPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function buildModuleEditState(entitlements) {
	const buildRow = (mod) => {
		const state = entitlements?.modules?.[mod];
		const upcoming = state?.upcomingEntitlement;
		const rawEntries = (entitlements?.rawEntitlements ?? []).filter((e) => e.module === mod);
		const hasActiveOrUpcoming = Boolean(state && (state.entitlementStatus === "ACTIVE" || state.entitlementStatus === "UPCOMING"));
		const wasPreviouslyGranted = hasActiveOrUpcoming || rawEntries.length > 0;
		const effectiveIso = upcoming?.effectiveFrom ?? state?.effectiveFrom ?? null;
		const expiresIso = upcoming ? upcoming.expiresAt : state?.expiresAt ?? null;
		return {
			enabled: hasActiveOrUpcoming,
			wasPreviouslyGranted,
			effectiveFrom: toIstDateInputValue(effectiveIso),
			expiresAt: toIstDateInputValue(expiresIso),
			isComplimentary: upcoming ? upcoming.isComplimentary : Boolean(state?.isComplimentary),
			reason: upcoming?.reason ?? state?.reason ?? ""
		};
	};
	return {
		DELIVERY: buildRow("DELIVERY"),
		PICKUP: buildRow("PICKUP"),
		POS: buildRow("POS")
	};
}
function getBadgeClass(tone) {
	switch (tone) {
		case "emerald": return "border-emerald-200 bg-emerald-50 text-emerald-800";
		case "sky": return "border-sky-200 bg-sky-50 text-sky-800";
		case "amber": return "border-amber-200 bg-amber-50 text-amber-800";
		case "red": return "border-red-200 bg-red-50 text-red-800";
		default: return "border-slate-200 bg-slate-100 text-slate-600";
	}
}
function ShopDetailPage() {
	const { t } = useTranslation(["admin", "common"]);
	const { id } = useParams();
	const queryClient = useQueryClient();
	const { data, isLoading, isError, error } = useQuery({
		queryKey: ["admin-shop", id],
		queryFn: () => adminApi.getShopDetail(id),
		enabled: Boolean(id)
	});
	const [editForm, setEditForm] = (0, import_react.useState)({
		shopName: "",
		ownerName: "",
		mobile: "",
		email: "",
		address: "",
		city: "",
		state: "",
		postalCode: "",
		upiId: ""
	});
	const [tempPassword, setTempPassword] = (0, import_react.useState)("");
	const [selectedPlanId, setSelectedPlanId] = (0, import_react.useState)("");
	const [subscriptionReason, setSubscriptionReason] = (0, import_react.useState)("");
	const [moduleEditState, setModuleEditState] = (0, import_react.useState)(() => buildModuleEditState(void 0));
	const [moduleAuditReason, setModuleAuditReason] = (0, import_react.useState)("");
	const [pendingObligationsModal, setPendingObligationsModal] = (0, import_react.useState)(null);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (data?.shop) setEditForm({
			shopName: data.shop.shopName,
			ownerName: data.shop.ownerName,
			mobile: data.shop.mobile,
			email: data.shop.email,
			address: data.shop.address,
			city: data.shop.city,
			state: data.shop.state,
			postalCode: data.shop.postalCode,
			upiId: data.shop.upiId ?? ""
		});
		if (data?.subscription?.planId) {
			const pid = typeof data.subscription.planId === "object" ? data.subscription.planId._id : data.subscription.planId;
			setSelectedPlanId(pid);
		}
		if (data?.moduleEntitlements) setModuleEditState(buildModuleEditState(data.moduleEntitlements));
	}, [
		data?.shop,
		data?.subscription?.planId,
		data?.moduleEntitlements
	]);
	function invalidateShopQueries() {
		queryClient.invalidateQueries({ queryKey: ["admin-shop", id] });
		queryClient.invalidateQueries({ queryKey: ["admin-shops"] });
		queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
		queryClient.invalidateQueries({ queryKey: ["admin-subscriptions"] });
	}
	const updateDetailsMutation = useMutation({
		mutationFn: () => adminApi.updateShop(id, {
			...editForm,
			upiId: editForm.upiId.trim() || null
		}),
		onSuccess: () => {
			invalidateShopQueries();
			setFeedback({
				type: "success",
				message: t("admin:shopDetail.detailsUpdated")
			});
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("admin:shopDetail.detailsUpdateError")
			});
		}
	});
	const statusMutation = useMutation({
		mutationFn: (status) => adminApi.updateShopStatus(id, status),
		onSuccess: (_shop, status) => {
			invalidateShopQueries();
			setFeedback({
				type: "success",
				message: t("admin:shopDetail.statusUpdated", { status: t(`common:status.${status}`, { defaultValue: status }) })
			});
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("admin:shopDetail.statusUpdateError")
			});
		}
	});
	const resetAccessMutation = useMutation({
		mutationFn: () => adminApi.resetOwnerAccess(id, tempPassword),
		onSuccess: () => {
			invalidateShopQueries();
			setTempPassword("");
			setFeedback({
				type: "success",
				message: t("admin:shopDetail.ownerResetSuccess")
			});
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("admin:shopDetail.ownerResetError")
			});
		}
	});
	const subscriptionMutation = useMutation({
		mutationFn: (payload) => adminApi.updateShopSubscription(id, payload),
		onSuccess: () => {
			setSubscriptionReason("");
			invalidateShopQueries();
			setFeedback({
				type: "success",
				message: t("admin:shopDetail.subUpdated")
			});
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("admin:shopDetail.subUpdateError")
			});
		}
	});
	const verifyPaymentMutation = useMutation({
		mutationFn: (vars) => adminApi.verifySubscriptionPayment(vars.paymentId, {
			action: vars.action,
			rejectionReason: vars.rejectionReason
		}),
		onSuccess: (_res, vars) => {
			invalidateShopQueries();
			queryClient.invalidateQueries({ queryKey: ["admin-subscription-payments"] });
			setFeedback({
				type: "success",
				message: vars.action === "APPROVE" ? t("admin:shopDetail.paymentApproved") : t("admin:shopDetail.paymentRejected")
			});
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("admin:shopDetail.paymentVerifyError")
			});
		}
	});
	const saveModulesMutation = useMutation({
		mutationFn: (vars) => adminApi.updateShopModuleEntitlements(id, vars),
		onSuccess: () => {
			setPendingObligationsModal(null);
			setModuleAuditReason("");
			invalidateShopQueries();
			setFeedback({
				type: "success",
				message: t("admin:modules.savedSuccess")
			});
		},
		onError: (err) => {
			if (err instanceof ApiClientError && err.code === "UNRESOLVED_MODULE_OBLIGATIONS") {
				const details = err.details;
				if (details?.obligations) {
					const built = buildModulePayloads();
					if (built) {
						setPendingObligationsModal({
							entries: built.entries,
							reason: moduleAuditReason.trim(),
							modulesBeingRestricted: details.modulesBeingRestricted ?? details.obligations.checkedModules,
							obligations: details.obligations
						});
						return;
					}
				}
			}
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("admin:modules.saveError")
			});
		}
	});
	const checkObligationsMutation = useMutation({ mutationFn: (vars) => adminApi.checkShopModuleObligations(id, vars) });
	function buildModulePayloads() {
		const planObj = typeof data?.subscription?.planId === "object" ? data.subscription.planId : null;
		const planIncluded = new Set(planObj?.includedModules ?? ["DELIVERY"]);
		const enabledMods = ALL_PLATFORM_MODULES.filter((mod) => moduleEditState[mod].enabled);
		if (enabledMods.length === 0) {
			setFeedback({
				type: "error",
				message: t("admin:modules.atLeastOneRequired")
			});
			return null;
		}
		const entries = [];
		for (const mod of ALL_PLATFORM_MODULES) {
			const row = moduleEditState[mod];
			const existingState = data?.moduleEntitlements?.modules?.[mod];
			if (row.enabled) {
				if (row.isComplimentary && !row.reason.trim()) {
					setFeedback({
						type: "error",
						message: t("admin:modules.complimentaryReasonRequired", { module: t(`admin:modules.names.${mod}`) })
					});
					return null;
				}
				if (row.effectiveFrom && row.expiresAt && row.expiresAt <= row.effectiveFrom) {
					setFeedback({
						type: "error",
						message: t("admin:modules.invalidDateRange", { module: t(`admin:modules.names.${mod}`) })
					});
					return null;
				}
				const preservedSource = existingState?.source && existingState.source !== "LEGACY_DEFAULT" && !row.isComplimentary ? existingState.source === "COMPLIMENTARY" ? planIncluded.has(mod) ? "PLAN_INCLUDED" : "PLATFORM_GRANTED" : existingState.source : void 0;
				entries.push({
					module: mod,
					status: "ACTIVE",
					source: row.isComplimentary ? "COMPLIMENTARY" : preservedSource ?? (planIncluded.has(mod) ? "PLAN_INCLUDED" : "PLATFORM_GRANTED"),
					...row.effectiveFrom ? { effectiveFrom: row.effectiveFrom } : {},
					expiresAt: row.expiresAt || null,
					isComplimentary: row.isComplimentary,
					reason: row.reason.trim() || null
				});
			} else if (row.wasPreviouslyGranted || existingState?.entitled) entries.push({
				module: mod,
				status: "REVOKED",
				source: existingState?.source && existingState.source !== "LEGACY_DEFAULT" ? existingState.source : "PLATFORM_GRANTED",
				...row.effectiveFrom ? { effectiveFrom: row.effectiveFrom } : {},
				expiresAt: row.expiresAt || null,
				isComplimentary: row.isComplimentary,
				reason: moduleAuditReason.trim() || row.reason.trim() || null
			});
		}
		return {
			entries,
			targetModules: enabledMods
		};
	}
	async function handleSaveModules() {
		setFeedback(null);
		const built = buildModulePayloads();
		if (!built) return;
		const restricting = (data?.moduleEntitlements?.activeModules ?? []).filter((mod) => !built.targetModules.includes(mod));
		if (restricting.length > 0 && !moduleAuditReason.trim()) {
			if (!built.entries.some((e) => restricting.includes(e.module) && e.status === "REVOKED" && Boolean(e.reason?.trim()))) {
				setFeedback({
					type: "error",
					message: t("admin:modules.revocationReasonRequired")
				});
				return;
			}
		}
		try {
			const check = await checkObligationsMutation.mutateAsync({
				targetModules: built.targetModules,
				moduleEntitlements: built.entries
			});
			if (check.obligations.requiresConfirmation) {
				setPendingObligationsModal({
					entries: built.entries,
					reason: moduleAuditReason.trim(),
					modulesBeingRestricted: check.modulesBeingRestricted,
					obligations: check.obligations
				});
				return;
			}
			saveModulesMutation.mutate({
				moduleEntitlements: built.entries,
				reason: moduleAuditReason.trim() || void 0
			});
		} catch (err) {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("admin:modules.saveError")
			});
		}
	}
	function handleEditSubmit(e) {
		e.preventDefault();
		setFeedback(null);
		updateDetailsMutation.mutate();
	}
	function handleResetSubmit(e) {
		e.preventDefault();
		setFeedback(null);
		resetAccessMutation.mutate();
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: data?.shop.shopName ?? t("admin:shopDetail.fallbackTitle"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap items-center justify-between gap-3",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/admin/shops",
						className: "inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
							className: "h-4 w-4",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:shopDetail.backToShops") })]
					})
				}),
				isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("admin:shopDetail.loadingLabel") }),
				isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
					children: error instanceof Error ? error.message : t("admin:shopDetail.loadError")
				}),
				feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `rounded-2xl border p-4 text-sm flex items-start gap-2.5 ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`,
					role: "status",
					children: [feedback.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: feedback.message })]
				}),
				data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 gap-6 lg:grid-cols-12",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-6 lg:col-span-7",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-mono text-xs text-slate-500 tabular-nums",
										children: data.shop.shopCode
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-lg font-bold text-slate-900",
										children: data.shop.shopName
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-slate-600 mt-0.5",
										children: t("admin:shopDetail.activatedOn", { date: formatIstDate(data.shop.activatedAt, true) })
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: data.shop.status })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-4 flex flex-wrap gap-2.5",
								children: [
									data.shop.status !== "ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: statusMutation.isPending,
										onClick: () => statusMutation.mutate("ACTIVE"),
										className: "min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
										children: t("admin:shopDetail.activateShop")
									}),
									data.shop.status === "ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: statusMutation.isPending,
										onClick: () => statusMutation.mutate("INACTIVE"),
										className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer",
										children: t("admin:shopDetail.deactivateShop")
									}),
									data.shop.status !== "SUSPENDED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: statusMutation.isPending,
										onClick: () => statusMutation.mutate("SUSPENDED"),
										className: "min-h-[44px] rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer",
										children: t("admin:shopDetail.suspendShop")
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900 mb-4",
								children: t("admin:shopDetail.editSectionTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								onSubmit: handleEditSubmit,
								className: "space-y-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-sm font-medium text-slate-700 mb-1",
												children: t("admin:shopDetail.shopNameLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: editForm.shopName,
												onChange: (e) => setEditForm((f) => ({
													...f,
													shopName: e.target.value
												})),
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-sm font-medium text-slate-700 mb-1",
												children: t("admin:shopDetail.ownerNameLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: editForm.ownerName,
												onChange: (e) => setEditForm((f) => ({
													...f,
													ownerName: e.target.value
												})),
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-sm font-medium text-slate-700 mb-1",
												children: t("admin:shopDetail.shopMobileLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "tel",
												value: editForm.mobile,
												onChange: (e) => setEditForm((f) => ({
													...f,
													mobile: e.target.value
												})),
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-sm font-medium text-slate-700 mb-1",
												children: t("admin:shopDetail.shopEmailLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "email",
												value: editForm.email,
												onChange: (e) => setEditForm((f) => ({
													...f,
													email: e.target.value
												})),
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
											})] })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-sm font-medium text-slate-700 mb-1",
										children: t("admin:shopDetail.addressLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: editForm.address,
										onChange: (e) => setEditForm((f) => ({
											...f,
											address: e.target.value
										})),
										className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 gap-4 sm:grid-cols-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-sm font-medium text-slate-700 mb-1",
												children: t("admin:shopDetail.cityLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: editForm.city,
												onChange: (e) => setEditForm((f) => ({
													...f,
													city: e.target.value
												})),
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-sm font-medium text-slate-700 mb-1",
												children: t("admin:shopDetail.stateLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: editForm.state,
												onChange: (e) => setEditForm((f) => ({
													...f,
													state: e.target.value
												})),
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-sm font-medium text-slate-700 mb-1",
												children: t("admin:shopDetail.pinCodeLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: editForm.postalCode,
												onChange: (e) => setEditForm((f) => ({
													...f,
													postalCode: e.target.value
												})),
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
											})] })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-sm font-medium text-slate-700 mb-1",
										children: t("admin:shopDetail.upiIdLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: editForm.upiId,
										onChange: (e) => setEditForm((f) => ({
											...f,
											upiId: e.target.value
										})),
										className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex justify-end",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "submit",
											disabled: updateDetailsMutation.isPending,
											className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
											children: updateDetailsMutation.isPending ? t("common:actions.saving") : t("admin:shopDetail.saveChanges")
										})
									})
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-6 lg:col-span-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, {
												className: "h-4 w-4 text-teal-700",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-base font-semibold text-slate-900",
												children: t("admin:modules.sectionTitle")
											})]
										}), data.moduleEntitlements?.isLegacyDefault && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600",
											children: t("admin:modules.legacyDefaultTag")
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-600",
										children: t("admin:modules.sectionHint")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "space-y-3",
										children: ALL_PLATFORM_MODULES.map((mod) => {
											const row = moduleEditState[mod];
											const resolved = data.moduleEntitlements?.modules?.[mod];
											const runtimeStatus = resolved?.entitlementStatus ?? "NOT_ENTITLED";
											const badgeClass = getBadgeClass(getModuleStatusBadgeTone(runtimeStatus));
											const enabledCount = ALL_PLATFORM_MODULES.filter((m) => moduleEditState[m].enabled).length;
											const isLastEnabled = row.enabled && enabledCount <= 1;
											const willRevoke = Boolean(resolved?.entitled) && !row.enabled;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: `rounded-xl border p-3.5 space-y-2.5 ${row.enabled ? "border-teal-700/30 bg-teal-50/20" : "border-slate-200 bg-slate-50/60"}`,
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-wrap items-center justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
															className: "inline-flex items-center gap-2.5 text-sm font-semibold text-slate-900 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "checkbox",
																checked: row.enabled,
																disabled: isLastEnabled,
																onChange: (e) => setModuleEditState((prev) => ({
																	...prev,
																	[mod]: {
																		...prev[mod],
																		enabled: e.target.checked
																	}
																})),
																className: "h-4 w-4 accent-teal-700 disabled:opacity-50"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`admin:modules.names.${mod}`) })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex flex-wrap items-center gap-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: `rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badgeClass}`,
																children: t(`admin:modules.statuses.${runtimeStatus}`)
															}), (resolved?.isComplimentary || row.isComplimentary) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
																	className: "h-3 w-3",
																	"aria-hidden": "true"
																}), t("admin:modules.complimentaryTag")]
															})]
														})]
													}),
													resolved?.source && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] text-slate-500",
														children: [t("admin:modules.sourceLabel", { source: t(`admin:modules.sources.${resolved.source}`, { defaultValue: resolved.source }) }), resolved.expiresAt ? ` · ${t("admin:modules.expiresLabel", { date: formatIstDate(resolved.expiresAt) })}` : ""]
													}),
													resolved?.upcomingEntitlement && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] text-sky-900",
														children: t("admin:modules.upcomingScheduledNotice", { date: formatIstDate(resolved.upcomingEntitlement.effectiveFrom) })
													}),
													willRevoke && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900",
														children: t("admin:modules.willRevokeNotice")
													}),
													row.enabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-2 border-t border-slate-200/70 pt-2.5",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																	className: "block text-[11px] font-medium text-slate-600 mb-1",
																	children: t("admin:modules.effectiveFromLabel")
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "date",
																	value: row.effectiveFrom,
																	onChange: (e) => setModuleEditState((prev) => ({
																		...prev,
																		[mod]: {
																			...prev[mod],
																			effectiveFrom: e.target.value
																		}
																	})),
																	className: "min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs"
																})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																	className: "block text-[11px] font-medium text-slate-600 mb-1",
																	children: t("admin:modules.expiresAtLabel")
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "date",
																	value: row.expiresAt,
																	onChange: (e) => setModuleEditState((prev) => ({
																		...prev,
																		[mod]: {
																			...prev[mod],
																			expiresAt: e.target.value
																		}
																	})),
																	className: "min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs"
																})] })]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
																className: "flex items-center gap-2 text-xs text-slate-700 cursor-pointer",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "checkbox",
																	checked: row.isComplimentary,
																	onChange: (e) => setModuleEditState((prev) => ({
																		...prev,
																		[mod]: {
																			...prev[mod],
																			isComplimentary: e.target.checked
																		}
																	})),
																	className: "h-3.5 w-3.5 accent-teal-700"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:modules.grantComplimentaryLabel") })]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																maxLength: 240,
																value: row.reason,
																onChange: (e) => setModuleEditState((prev) => ({
																	...prev,
																	[mod]: {
																		...prev[mod],
																		reason: e.target.value
																	}
																})),
																placeholder: row.isComplimentary ? t("admin:modules.complimentaryReasonPlaceholder") : t("admin:modules.moduleReasonPlaceholder"),
																className: "min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
															}) })
														]
													})
												]
											}, mod);
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("admin:modules.auditReasonLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										maxLength: 240,
										value: moduleAuditReason,
										onChange: (e) => setModuleAuditReason(e.target.value),
										placeholder: t("admin:modules.auditReasonPlaceholder"),
										className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-xs focus:border-teal-700 focus:outline-none"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: saveModulesMutation.isPending || checkObligationsMutation.isPending,
										onClick: () => void handleSaveModules(),
										className: "min-h-[44px] w-full rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
										children: checkObligationsMutation.isPending ? t("admin:modules.checkingObligations") : saveModulesMutation.isPending ? t("common:actions.saving") : t("admin:modules.saveModulesBtn")
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between mb-4",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-base font-semibold text-slate-900",
											children: t("admin:shopDetail.subSectionTitle")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: data.subscriptionState.effectiveStatus })]
									}),
									data.subscription && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
										className: "space-y-2.5 text-sm",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-slate-500",
													children: t("admin:shopDetail.assignedPlanLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
													className: "font-semibold text-slate-900",
													children: [
														data.subscription.planId?.name ?? "Basic",
														" (",
														formatPaiseToInr(data.subscription.monthlyPriceSnapshotPaise),
														t("admin:createShopModal.perMo"),
														")"
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-slate-500",
													children: t("admin:shopDetail.customerUsageLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
													className: "font-mono tabular-nums text-slate-900",
													children: [
														data.usage?.activeOrPausedCustomers ?? 0,
														" /",
														" ",
														data.subscription.customerLimitSnapshot
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-slate-500",
													children: t("admin:shopDetail.employeeUsageLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
													className: "font-mono tabular-nums text-slate-900",
													children: [
														data.usage?.activeEmployees ?? data.employeeCount,
														" /",
														" ",
														data.subscription.employeeLimitSnapshot
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-slate-500",
													children: t("admin:shopDetail.trialStartedLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
													className: "font-mono text-xs tabular-nums text-slate-800",
													children: formatIstDate(data.subscription.trialStartedAt)
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-slate-500",
													children: data.subscription.currentPeriodEnd ? t("admin:shopDetail.paidPeriodEndsLabel") : t("admin:shopDetail.trialExpiryLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
													className: "font-mono text-xs tabular-nums text-slate-800",
													children: formatIstDate(data.subscription.currentPeriodEnd ?? data.subscription.trialEndsAt)
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-slate-500",
													children: t("admin:shopDetail.gracePeriodEndsLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
													className: "font-mono text-xs tabular-nums text-slate-800",
													children: formatIstDate(data.subscription.gracePeriodEndsAt)
												})]
											})
										]
									}),
									data.subscription?.pricingSnapshot && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5 text-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-slate-800",
													children: t("admin:shopDetail.contractedPricingTitle", { version: data.subscription.pricingSnapshot.pricingVersion })
												}), data.subscription.pricingSnapshot.isLegacyRatePreserved && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "rounded border border-teal-200 bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800",
													children: t("admin:subscriptions.legacyRateBadge")
												})]
											}),
											data.subscription.pricingSnapshot.moduleCharges.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2 text-slate-600",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [t(`admin:modules.shortNames.${line.module}`), line.isComplimentary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "ml-1 text-[10px] font-medium text-indigo-700",
													children: [
														"(",
														t("admin:modules.complimentaryTag"),
														")"
													]
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-slate-800 tabular-nums",
													children: formatPaiseToInr(line.chargedPaise)
												})]
											}, `snap-${line.module}`)),
											data.subscription.pricingSnapshot.discountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2 text-emerald-700 font-medium",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: data.subscription.pricingSnapshot.discountLabel || t("admin:plans.bundleDiscountApplied") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono tabular-nums",
													children: ["-", formatPaiseToInr(data.subscription.pricingSnapshot.discountPaise)]
												})]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-5 space-y-3 border-t border-slate-100 pt-4",
										children: [
											data.plans && data.plans.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
													"aria-label": t("admin:shopDetail.selectPlanAria"),
													value: selectedPlanId,
													onChange: (e) => setSelectedPlanId(e.target.value),
													className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900",
													children: data.plans.map((plan) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: plan._id,
														children: t("admin:shopDetail.planOptionLabel", {
															name: plan.name,
															price: formatPaiseToInr(plan.monthlyPricePaise),
															customers: plan.maxCustomers
														})
													}, plan._id))
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: subscriptionMutation.isPending || !selectedPlanId,
													onClick: () => subscriptionMutation.mutate({
														planId: selectedPlanId,
														reason: subscriptionReason.trim() || void 0
													}),
													className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer",
													children: t("admin:shopDetail.applyPlanBtn")
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: subscriptionReason,
												onChange: (e) => setSubscriptionReason(e.target.value),
												placeholder: t("admin:shopDetail.auditNotePlaceholder"),
												maxLength: 300,
												className: "min-h-[38px] w-full rounded-xl border border-slate-300 px-3 text-xs"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap gap-2",
												children: [!data.subscription?.currentPeriodStart && data.subscription?.status !== "ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: subscriptionMutation.isPending,
													onClick: () => subscriptionMutation.mutate({
														extendTrialMonths: 1,
														reason: subscriptionReason.trim() || void 0
													}),
													className: "min-h-[40px] rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
													children: t("admin:shopDetail.plusOneMonthTrial")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: subscriptionMutation.isPending,
													onClick: () => subscriptionMutation.mutate({
														activateMonths: 1,
														reason: subscriptionReason.trim() || void 0
													}),
													className: "min-h-[40px] rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer",
													children: t("admin:shopDetail.activateOneMonthPaid")
												})]
											})
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 mb-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, {
											className: "h-4 w-4 text-teal-700",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-base font-semibold text-slate-900",
											children: t("admin:shopDetail.ownerAccessTitle")
										})]
									}),
									data.owner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-600 mb-3",
										children: [
											data.owner.name,
											" · ",
											formatMobileDisplay(data.owner.mobile),
											" ",
											"· ",
											data.owner.email
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
										onSubmit: handleResetSubmit,
										className: "space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											htmlFor: "reset-owner-pw",
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("admin:shopDetail.setTempPasswordLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											id: "reset-owner-pw",
											type: "password",
											value: tempPassword,
											onChange: (e) => setTempPassword(e.target.value),
											placeholder: t("admin:shopDetail.tempPasswordPlaceholder"),
											className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "submit",
											disabled: resetAccessMutation.isPending || !tempPassword.trim(),
											className: "min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
											children: resetAccessMutation.isPending ? t("admin:shopDetail.resettingPassword") : t("admin:shopDetail.resetOwnerPasswordBtn")
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-base font-semibold text-slate-900 mb-3",
									children: t("admin:shopDetail.subPaymentsTitle")
								}), !data.subscriptionPayments || data.subscriptionPayments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-slate-500",
									children: t("admin:shopDetail.noSubPayments")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "divide-y divide-slate-100 text-xs",
									children: data.subscriptionPayments.map((payment) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "py-2.5 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono font-semibold text-slate-900",
													children: payment.utrReference
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: payment.status })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between text-slate-600",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													payment.planNameSnapshot,
													" ",
													t("admin:shopDetail.billingMonthsShort", { months: payment.billingMonths })
												] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono font-semibold text-slate-900",
													children: formatPaiseToInr(payment.amountPaise)
												})]
											}),
											payment.selectedModules && payment.selectedModules.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex flex-wrap gap-1",
												children: payment.selectedModules.map((mod) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-700",
													children: [t(`admin:modules.shortNames.${mod}`), payment.pricingQuoteSnapshot?.complimentaryModules?.includes(mod) ? ` (${t("admin:modules.complimentaryTag")})` : ""]
												}, `${payment._id}-${mod}`))
											}),
											payment.status === "PENDING_VERIFICATION" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex gap-2 pt-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: verifyPaymentMutation.isPending,
													onClick: () => verifyPaymentMutation.mutate({
														paymentId: payment._id,
														action: "APPROVE"
													}),
													className: "min-h-[32px] rounded-lg bg-teal-700 px-3 py-1 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
													children: t("admin:shopDetail.approveUtr")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: verifyPaymentMutation.isPending,
													onClick: () => verifyPaymentMutation.mutate({
														paymentId: payment._id,
														action: "REJECT",
														rejectionReason: t("admin:shopDetail.defaultRejectionReason")
													}),
													className: "min-h-[32px] rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer",
													children: t("admin:shopDetail.rejectBtn")
												})]
											})
										]
									}, payment._id))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-base font-semibold text-slate-900 mb-3",
									children: t("admin:shopDetail.subHistoryTitle")
								}), !data.subscriptionHistory || data.subscriptionHistory.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-slate-500",
									children: t("admin:shopDetail.noSubHistory")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "divide-y divide-slate-100 text-xs",
									children: data.subscriptionHistory.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "py-2.5 space-y-0.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-slate-800",
													children: item.eventType.replaceAll("_", " ")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-slate-500 tabular-nums",
													children: formatIstDate(item.createdAt, true)
												})]
											}),
											item.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-600",
												children: item.reason
											}),
											item.affectedModules && item.affectedModules.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("admin:modules.historyModulesLine", { modules: item.affectedModules.map((m) => t(`admin:modules.shortNames.${m}`)).join(", ") })
											})
										]
									}, item._id))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-base font-semibold text-slate-900 mb-3",
									children: t("admin:shopDetail.auditActivityTitle")
								}), data.auditLogs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-slate-500",
									children: t("admin:shopDetail.noAuditLogs")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "divide-y divide-slate-100 text-xs",
									children: data.auditLogs.map((log) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
										className: "py-2.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-800",
												children: log.action.replaceAll("_", " ")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-slate-500 tabular-nums",
												children: formatIstDate(log.createdAt, true)
											})]
										})
									}, log._id))
								})]
							})
						]
					})]
				})
			]
		}), pendingObligationsModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": "module-obligations-title",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-3 border-b border-slate-100 pb-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-amber-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, {
								className: "h-5 w-5 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								id: "module-obligations-title",
								className: "text-base font-bold text-slate-900",
								children: t("admin:modules.obligationsModalTitle")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setPendingObligationsModal(null),
							className: "rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer",
							"aria-label": t("common:actions.close"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-700",
						children: t("admin:modules.obligationsModalBody", { modules: pendingObligationsModal.modulesBeingRestricted.map((m) => t(`admin:modules.names.${m}`)).join(", ") })
					}),
					pendingObligationsModal.obligations.warnings.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950",
						children: pendingObligationsModal.obligations.warnings.map((w, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: ["• ", w] }, idx))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900",
						children: pendingObligationsModal.obligations.financeContinuityNotice
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setPendingObligationsModal(null),
							className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
							children: t("common:actions.cancel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saveModulesMutation.isPending,
							onClick: () => saveModulesMutation.mutate({
								moduleEntitlements: pendingObligationsModal.entries,
								reason: pendingObligationsModal.reason || void 0,
								confirmUnresolvedObligations: true
							}),
							className: "min-h-[40px] rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60 cursor-pointer",
							children: saveModulesMutation.isPending ? t("common:actions.saving") : t("admin:modules.confirmRestrictionBtn")
						})]
					})
				]
			})
		})]
	});
}
export { ShopDetailPage };
