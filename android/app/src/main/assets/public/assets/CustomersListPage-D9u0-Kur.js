import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { At as Clock, B as Plus, H as PenLine, It as CirclePlay, Lt as CirclePause, M as RotateCcw, Nt as CircleX, Rt as CircleCheck, Tt as Download, V as Phone, Z as MessageCircle, a as UserX, c as UserCheck, cn as require_react, ct as Info, f as TriangleAlert, j as Search, k as Settings2, t as X, w as ShieldCheck, xt as Eye, yt as FileSpreadsheet, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link, u as useSearchParams } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as customerApi } from "./customerApi-DgiFjAg7.js";
import { n as routeApi, t as shopEmployeeApi } from "./shopEmployeeApi-CTuiSdWQ.js";
import { t as shopApi } from "./shopApi-C2AvVoVk.js";
import { f as formatMobileDisplay, g as formatQuantityWithUnit, i as buildWhatsAppHref, p as formatPaiseToInr, r as buildTelHref, u as formatIstDate } from "./formatters-CO7nw2SC.js";
import { t as CustomerCsvImportModal } from "./CustomerCsvImportModal-eWNfNVp4.js";
import { n as CustomerDeactivateModal, t as CustomerReactivateModal } from "./CustomerReactivateModal-CYyI06Uk.js";
import { t as CustomerFormModal } from "./CustomerFormModal-W9Tk22XQ.js";
import { t as customerPortalApi } from "./customerPortalApi-BlubOeQA.js";
// src/features/shop/CustomerRequestPolicyModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var RULE_KEYS = [
	"SKIP_DELIVERY",
	"TEMP_QTY_DECREASE",
	"TEMP_QTY_INCREASE",
	"EXTRA_MILK",
	"VACATION",
	"VACATION_RESUME",
	"SUBSCRIPTION_CHANGE",
	"FULFILMENT_CHANGE"
];
function CustomerRequestPolicyModal({ isReadOnly, onClose }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const policyQuery = useQuery({
		queryKey: ["shop-customer-request-policy"],
		queryFn: () => customerPortalApi.getShopRequestPolicy()
	});
	const [draft, setDraft] = (0, import_react.useState)(null);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (policyQuery.data && !draft) {
			const p = policyQuery.data.policy;
			setDraft({
				policyEnabled: p.policyEnabled,
				approvalModes: { ...p.approvalModes },
				morningCutoff: { ...p.morningCutoff },
				eveningCutoff: { ...p.eveningCutoff },
				applyToPickupSchedules: p.applyToPickupSchedules,
				allowOwnerLateApproval: p.allowOwnerLateApproval
			});
		}
	}, [policyQuery.data, draft]);
	const saveMutation = useMutation({
		mutationFn: (payload) => customerPortalApi.updateShopRequestPolicy(payload),
		onSuccess: () => {
			setFeedback({
				type: "success",
				text: t("shop:customerRequests.policy.savedSuccess")
			});
			queryClient.invalidateQueries({ queryKey: ["shop-customer-request-policy"] });
			queryClient.invalidateQueries({ queryKey: ["shop-customer-requests"] });
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:customerRequests.policy.saveError")
			});
		}
	});
	const handleModeChange = (ruleKey, mode) => {
		setDraft((prev) => prev ? {
			...prev,
			approvalModes: {
				...prev.approvalModes,
				[ruleKey]: mode
			}
		} : prev);
	};
	const handleResetRecommended = () => {
		const rec = policyQuery.data?.recommendedDefaults;
		if (!rec) return;
		setDraft((prev) => prev ? {
			...prev,
			approvalModes: { ...rec.approvalModes },
			morningCutoff: { ...rec.morningCutoff },
			eveningCutoff: { ...rec.eveningCutoff },
			applyToPickupSchedules: rec.applyToPickupSchedules,
			allowOwnerLateApproval: rec.allowOwnerLateApproval
		} : prev);
		setFeedback(null);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-0 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "request-policy-modal-title",
		onClick: (e) => {
			if (e.target === e.currentTarget) onClose();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-xl border border-slate-200 flex flex-col",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 rounded-t-3xl sm:rounded-t-2xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
							className: "h-5 w-5 text-teal-700",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "request-policy-modal-title",
							className: "text-base font-bold text-slate-900",
							children: t("shop:customerRequests.policy.title")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: t("shop:customerRequests.policy.subtitle")
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": t("common:actions.close", { defaultValue: "Close" }),
						className: "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "h-5 w-5",
							"aria-hidden": "true"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-5 space-y-5",
					children: [
						policyQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "py-8 text-center text-sm text-slate-500",
							children: t("common:actions.loading", { defaultValue: "Loading…" })
						}),
						policyQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "alert",
							className: "rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
								className: "h-4 w-4 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: policyQuery.error instanceof Error ? policyQuery.error.message : t("shop:customerRequests.policy.loadError") })]
						}),
						draft && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								role: feedback.type === "error" ? "alert" : "status",
								className: `rounded-xl border p-3 text-xs font-medium flex items-start gap-2 ${feedback.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`,
								children: [feedback.type === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
									className: "h-4 w-4 shrink-0 mt-0.5",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
									className: "h-4 w-4 shrink-0 mt-0.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: feedback.text })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 bg-slate-50 p-4 flex items-start justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-bold text-slate-900",
									children: t("shop:customerRequests.policy.enableAutoTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-xs text-slate-600",
									children: t("shop:customerRequests.policy.enableAutoDesc")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "inline-flex items-center cursor-pointer shrink-0 pt-0.5",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										disabled: isReadOnly,
										checked: draft.policyEnabled,
										onChange: (e) => {
											setDraft((prev) => prev ? {
												...prev,
												policyEnabled: e.target.checked
											} : prev);
											setFeedback(null);
										},
										className: "h-5 w-5 accent-teal-700 cursor-pointer"
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-2xl border border-slate-200 p-4 space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
											className: "h-4 w-4 text-teal-700",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-bold text-slate-900",
											children: t("shop:customerRequests.policy.cutoffSectionTitle")
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-600",
										children: t("shop:customerRequests.policy.cutoffTimezoneNote")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-bold text-slate-800",
												children: t("shop:customerRequests.policy.morningCutoffLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "text-xs text-slate-600 space-y-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customerRequests.policy.daysBeforeLabel") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
														disabled: isReadOnly,
														value: draft.morningCutoff.daysBefore,
														onChange: (e) => setDraft((prev) => prev ? {
															...prev,
															morningCutoff: {
																...prev.morningCutoff,
																daysBefore: Number(e.target.value)
															}
														} : prev),
														className: "w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-medium",
														children: [
															0,
															1,
															2,
															3,
															4,
															5,
															6,
															7
														].map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: d,
															children: d === 0 ? t("shop:customerRequests.policy.sameDay") : t("shop:customerRequests.policy.nDaysBefore", { count: d })
														}, d))
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "text-xs text-slate-600 space-y-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customerRequests.policy.timeLabel") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "time",
														disabled: isReadOnly,
														value: draft.morningCutoff.timeHhMm,
														onChange: (e) => setDraft((prev) => prev ? {
															...prev,
															morningCutoff: {
																...prev.morningCutoff,
																timeHhMm: e.target.value
															}
														} : prev),
														className: "w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-medium tabular-nums"
													})]
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-bold text-slate-800",
												children: t("shop:customerRequests.policy.eveningCutoffLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-2 gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "text-xs text-slate-600 space-y-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customerRequests.policy.daysBeforeLabel") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
														disabled: isReadOnly,
														value: draft.eveningCutoff.daysBefore,
														onChange: (e) => setDraft((prev) => prev ? {
															...prev,
															eveningCutoff: {
																...prev.eveningCutoff,
																daysBefore: Number(e.target.value)
															}
														} : prev),
														className: "w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-medium",
														children: [
															0,
															1,
															2,
															3,
															4,
															5,
															6,
															7
														].map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
															value: d,
															children: d === 0 ? t("shop:customerRequests.policy.sameDay") : t("shop:customerRequests.policy.nDaysBefore", { count: d })
														}, d))
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "text-xs text-slate-600 space-y-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customerRequests.policy.timeLabel") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "time",
														disabled: isReadOnly,
														value: draft.eveningCutoff.timeHhMm,
														onChange: (e) => setDraft((prev) => prev ? {
															...prev,
															eveningCutoff: {
																...prev.eveningCutoff,
																timeHhMm: e.target.value
															}
														} : prev),
														className: "w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-medium tabular-nums"
													})]
												})]
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2 pt-2 border-t border-slate-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												disabled: isReadOnly,
												checked: draft.applyToPickupSchedules,
												onChange: (e) => setDraft((prev) => prev ? {
													...prev,
													applyToPickupSchedules: e.target.checked
												} : prev),
												className: "mt-0.5 h-4 w-4 accent-teal-700"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customerRequests.policy.applyToPickupLabel") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												disabled: isReadOnly,
												checked: draft.allowOwnerLateApproval,
												onChange: (e) => setDraft((prev) => prev ? {
													...prev,
													allowOwnerLateApproval: e.target.checked
												} : prev),
												className: "mt-0.5 h-4 w-4 accent-teal-700"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customerRequests.policy.allowLateOverrideLabel") })]
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-2xl border border-slate-200 p-4 space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-bold text-slate-900",
										children: t("shop:customerRequests.policy.rulesTitle")
									}), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: handleResetRecommended,
										className: "inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
											className: "h-3.5 w-3.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customerRequests.policy.resetRecommendedBtn") })]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "divide-y divide-slate-100",
									children: RULE_KEYS.map((ruleKey) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-2.5 flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-semibold text-slate-800",
											children: t(`shop:customerRequests.policy.rules.${ruleKey}`)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											"aria-label": t(`shop:customerRequests.policy.rules.${ruleKey}`),
											disabled: isReadOnly,
											value: draft.approvalModes[ruleKey],
											onChange: (e) => handleModeChange(ruleKey, e.target.value),
											className: "min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "AUTO_BEFORE_CUTOFF",
												children: t("shop:customerRequests.policy.modes.AUTO_BEFORE_CUTOFF")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "MANUAL",
												children: t("shop:customerRequests.policy.modes.MANUAL")
											})]
										})]
									}, ruleKey))
								})]
							})
						] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 flex items-center justify-end gap-2.5 border-t border-slate-100 bg-white px-5 py-4 rounded-b-2xl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
						children: t("common:actions.close", { defaultValue: "Close" })
					}), !isReadOnly && draft && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: saveMutation.isPending,
						onClick: () => saveMutation.mutate(draft),
						className: "min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
						children: saveMutation.isPending ? t("common:actions.saving", { defaultValue: "Saving…" }) : t("shop:customerRequests.policy.saveBtn")
					})]
				})
			]
		})
	});
}
// src/features/shop/CustomerRequestsPanel.tsx
var STATUS_FILTERS = [
	"PENDING",
	"APPLIED",
	"REJECTED",
	"CANCELLED",
	"ALL"
];
var REQUEST_TYPES = [
	"ALL",
	"SKIP_DELIVERY",
	"QUANTITY_OVERRIDE",
	"EXTRA_MILK",
	"VACATION",
	"VACATION_RESUME",
	"SUBSCRIPTION_CHANGE"
];
var STATUS_STYLES = {
	PENDING: "bg-amber-100 text-amber-900",
	APPROVED: "bg-teal-100 text-teal-900",
	APPLIED: "bg-emerald-100 text-emerald-900",
	REJECTED: "bg-rose-100 text-rose-900",
	CANCELLED: "bg-slate-200 text-slate-700"
};
function CustomerRequestsPanel({ isReadOnly }) {
	const { t, i18n } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const intlLocale = i18n.language;
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("PENDING");
	const [typeFilter, setTypeFilter] = (0, import_react.useState)("ALL");
	const [shiftFilter, setShiftFilter] = (0, import_react.useState)("ALL");
	const [page, setPage] = (0, import_react.useState)(1);
	const [policyModalOpen, setPolicyModalOpen] = (0, import_react.useState)(false);
	const [rejectingId, setRejectingId] = (0, import_react.useState)(null);
	const [rejectReason, setRejectReason] = (0, import_react.useState)("");
	const [banner, setBanner] = (0, import_react.useState)(null);
	const requestsQuery = useQuery({
		queryKey: [
			"shop-customer-requests",
			statusFilter,
			typeFilter,
			shiftFilter,
			page
		],
		queryFn: () => customerPortalApi.listShopRequests({
			status: statusFilter,
			requestType: typeFilter,
			shift: shiftFilter,
			page,
			limit: 20
		})
	});
	const invalidateRelated = () => {
		queryClient.invalidateQueries({ queryKey: ["shop-customer-requests"] });
		queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] });
	};
	const approveMutation = useMutation({
		mutationFn: (requestId) => customerPortalApi.approveShopRequest(requestId),
		onSuccess: (res) => {
			setRejectingId(null);
			setRejectReason("");
			setBanner({
				type: "success",
				text: t("shop:customerRequests.messages.approvedSuccess", { code: res.request.requestCode })
			});
			invalidateRelated();
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:customerRequests.messages.approveFailed")
			});
			invalidateRelated();
		}
	});
	const rejectMutation = useMutation({
		mutationFn: ({ id, reason }) => customerPortalApi.rejectShopRequest(id, reason),
		onSuccess: (res) => {
			setRejectingId(null);
			setRejectReason("");
			setBanner({
				type: "success",
				text: t("shop:customerRequests.messages.rejectedSuccess", { code: res.request.requestCode })
			});
			invalidateRelated();
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:customerRequests.messages.rejectFailed")
			});
		}
	});
	const formatDelta = (item) => {
		if (item.estimatedDeltaAmountPaise === null || item.estimatedDeltaAmountPaise === void 0) return null;
		return `${item.estimatedDeltaAmountPaise > 0 ? "+" : item.estimatedDeltaAmountPaise < 0 ? "-" : ""}${formatPaiseToInr(Math.abs(item.estimatedDeltaAmountPaise), intlLocale)}`;
	};
	const data = requestsQuery.data;
	const items = data?.items ?? [];
	const counts = data?.counts;
	const policy = data?.policy;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-start justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-bold text-slate-900",
								children: t("shop:customerRequests.title")
							}), counts && counts.pending > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900 tabular-nums",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customerRequests.pendingBadge", { count: counts.pending }) })]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-slate-600",
							children: policy?.policyEnabled ? t("shop:customerRequests.policyActiveHint", {
								morning: `${policy.morningCutoff.daysBefore === 0 ? t("shop:customerRequests.policy.sameDay") : t("shop:customerRequests.policy.nDaysBefore", { count: policy.morningCutoff.daysBefore })} ${policy.morningCutoff.timeHhMm}`,
								evening: `${policy.eveningCutoff.daysBefore === 0 ? t("shop:customerRequests.policy.sameDay") : t("shop:customerRequests.policy.nDaysBefore", { count: policy.eveningCutoff.daysBefore })} ${policy.eveningCutoff.timeHhMm}`
							}) : t("shop:customerRequests.policyManualHint")
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setPolicyModalOpen(true),
							className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings2, {
								className: "h-4 w-4 text-teal-700",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customerRequests.policyButton") })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-1.5 border-b border-slate-200 pb-3",
						children: STATUS_FILTERS.map((st) => {
							const active = statusFilter === st;
							const countVal = st === "PENDING" ? counts?.pending : st === "APPLIED" ? counts?.applied : st === "REJECTED" ? counts?.rejected : st === "CANCELLED" ? counts?.cancelled : counts?.total;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setStatusFilter(st);
									setPage(1);
								},
								className: `min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer tabular-nums ${active ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`,
								children: [t(`shop:customerRequests.statuses.${st}`), typeof countVal === "number" ? ` (${countVal})` : ""]
							}, st);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							"aria-label": t("shop:customerRequests.filterTypeLabel"),
							value: typeFilter,
							onChange: (e) => {
								setTypeFilter(e.target.value);
								setPage(1);
							},
							className: "min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800",
							children: REQUEST_TYPES.map((rt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: rt,
								children: t(`shop:customerRequests.types.${rt}`)
							}, rt))
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							"aria-label": t("shop:customerRequests.filterShiftLabel"),
							value: shiftFilter,
							onChange: (e) => {
								setShiftFilter(e.target.value);
								setPage(1);
							},
							className: "min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ALL",
									children: t("shop:customerRequests.shifts.ALL")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "MORNING",
									children: t("shop:customerRequests.shifts.MORNING")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "EVENING",
									children: t("shop:customerRequests.shifts.EVENING")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ALL_SHIFTS",
									children: t("shop:customerRequests.shifts.ALL_SHIFTS")
								})
							]
						})]
					})
				]
			}),
			banner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: banner.type === "error" ? "alert" : "status",
				className: `rounded-2xl border p-3.5 text-xs font-medium flex items-start justify-between gap-3 ${banner.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "flex items-start gap-2",
					children: [banner.type === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: banner.text })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setBanner(null),
					className: "text-current opacity-70 hover:opacity-100 cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, {
						className: "h-4 w-4",
						"aria-hidden": "true"
					})
				})]
			}),
			requestsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, {}),
			requestsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 flex items-start gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
					className: "h-4 w-4 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: requestsQuery.error instanceof Error ? requestsQuery.error.message : t("shop:customerRequests.messages.loadFailed") })]
			}),
			!requestsQuery.isLoading && !requestsQuery.isError && items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				title: t("shop:customerRequests.emptyTitle"),
				description: t("shop:customerRequests.emptyDesc")
			}),
			items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [items.map((item) => {
					const deltaText = formatDelta(item);
					const isPending = item.status === "PENDING";
					const isRejecting = rejectingId === item._id;
					const lateBlocked = Boolean(item.isLateRequest) && policy?.allowOwnerLateApproval === false;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-xs font-semibold text-slate-500",
												children: item.requestCode
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `rounded-lg px-2 py-0.5 text-xs font-semibold ${STATUS_STYLES[item.status]}`,
												children: t(`shop:customerRequests.statuses.${item.status}`)
											}),
											item.approvalSource === "AUTO_POLICY" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "rounded-lg bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800 border border-teal-200",
												children: t("shop:customerRequests.badges.autoApproved")
											}),
											item.isLateRequest && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900 border border-amber-200",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
													className: "h-3 w-3",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customerRequests.badges.afterCutoff") })]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
										className: "mt-1.5 text-sm font-bold text-slate-900",
										children: [
											item.customerName,
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-xs font-normal text-slate-500",
												children: [
													"(",
													item.customerCode,
													")"
												]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-600",
										children: [
											formatMobileDisplay(item.customerMobile),
											" ·",
											" ",
											t(`shop:customerRequests.types.${item.requestType}`),
											item.productName ? ` · ${item.productName}` : ""
										]
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-left sm:text-right text-xs text-slate-600 tabular-nums",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-semibold text-slate-900",
										children: [formatIstDate(item.startDate), item.endDateInclusive !== item.startDate ? ` – ${formatIstDate(item.endDateInclusive)}` : ""]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t(`shop:customerRequests.shifts.${item.applicableShift}`) })]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-x-5 gap-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700 tabular-nums",
								children: [
									item.currentQuantityBase !== null && item.baseUnit && item.displayUnit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-500",
										children: [
											t("shop:customerRequests.labels.currentQty"),
											":",
											" "
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-900",
										children: formatQuantityWithUnit(item.currentQuantityBase, item.baseUnit, item.displayUnit)
									})] }),
									item.requestedQuantityBase !== null && item.baseUnit && item.displayUnit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-500",
										children: [
											t("shop:customerRequests.labels.requestedQty"),
											":",
											" "
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-teal-800",
										children: formatQuantityWithUnit(item.requestedQuantityBase, item.baseUnit, item.displayUnit)
									})] }),
									item.extraQuantityBase !== null && item.baseUnit && item.displayUnit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-500",
										children: [
											t("shop:customerRequests.labels.extraQty"),
											":",
											" "
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-bold text-teal-800",
										children: ["+", formatQuantityWithUnit(item.extraQuantityBase, item.baseUnit, item.displayUnit)]
									})] }),
									deltaText && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-500",
										children: [
											t("shop:customerRequests.labels.priceImpact"),
											":",
											" "
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-slate-900",
										children: deltaText
									})] })
								]
							}),
							item.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-600",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-semibold text-slate-700",
										children: [
											t("shop:customerRequests.labels.customerNote"),
											":",
											" "
										]
									}),
									"“",
									item.reason,
									"”"
								]
							}),
							item.rejectionReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-rose-700 font-medium",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-semibold",
									children: [
										t("shop:customerRequests.labels.rejectionReason"),
										":",
										" "
									]
								}), item.rejectionReason]
							}),
							item.applicationError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-950 flex items-start gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
									className: "h-4 w-4 shrink-0 mt-0.5 text-amber-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									t("shop:customerRequests.labels.lastApplyError"),
									":",
									" ",
									item.applicationError
								] })]
							}),
							isPending && !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "pt-2 border-t border-slate-100 space-y-2.5",
								children: isRejecting ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700",
											children: t("shop:customerRequests.labels.rejectionReason")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: rejectReason,
											maxLength: 240,
											onChange: (e) => setRejectReason(e.target.value),
											placeholder: t("shop:customerRequests.placeholders.rejectReason"),
											className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm focus:border-teal-700 focus:outline-none"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap justify-end gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													setRejectingId(null);
													setRejectReason("");
												},
												className: "min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 cursor-pointer",
												children: t("common:actions.cancel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												disabled: !rejectReason.trim() || rejectMutation.isPending,
												onClick: () => rejectMutation.mutate({
													id: item._id,
													reason: rejectReason.trim()
												}),
												className: "min-h-[42px] rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer",
												children: t("shop:customerRequests.actions.confirmReject")
											})]
										})
									]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-end gap-2",
									children: [
										lateBlocked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs text-amber-800 mr-auto",
											children: t("shop:customerRequests.messages.lateBlocked")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setRejectingId(item._id);
												setRejectReason("");
											},
											className: "min-h-[44px] rounded-xl border border-rose-200 bg-white px-4 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer",
											children: t("shop:customerRequests.actions.reject")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: approveMutation.isPending || lateBlocked,
											onClick: () => approveMutation.mutate(item._id),
											className: "min-h-[44px] rounded-xl bg-teal-700 px-5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
											children: approveMutation.isPending ? t("shop:customerRequests.actions.approving") : item.isLateRequest ? t("shop:customerRequests.actions.approveLate") : t("shop:customerRequests.actions.approve")
										})
									]
								})
							})
						]
					}, item._id);
				}), data && data.pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between pt-2 text-xs text-slate-600",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.list.pagination.pageOf", {
						page: data.pagination.page,
						totalPages: data.pagination.totalPages
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: page <= 1,
							onClick: () => setPage((p) => Math.max(1, p - 1)),
							className: "min-h-[38px] rounded-xl border border-slate-300 px-3 font-semibold text-slate-700 disabled:opacity-40 cursor-pointer",
							children: t("shop:customers.list.pagination.previous")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: page >= data.pagination.totalPages,
							onClick: () => setPage((p) => p + 1),
							className: "min-h-[38px] rounded-xl border border-slate-300 px-3 font-semibold text-slate-700 disabled:opacity-40 cursor-pointer",
							children: t("shop:customers.list.pagination.next")
						})]
					})]
				})]
			}),
			policyModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerRequestPolicyModal, {
				isReadOnly,
				onClose: () => setPolicyModalOpen(false)
			})
		]
	});
}
// src/features/shop/CustomersListPage.tsx
var STATUS_VALUES = [
	"ALL",
	"ACTIVE",
	"PAUSED",
	"INACTIVE"
];
function CustomersListPage() {
	const { t } = useTranslation(["shop", "common"]);
	const { subscriptionState } = useAuth();
	const isReadOnly = subscriptionState?.isReadOnly ?? false;
	const queryClient = useQueryClient();
	const [searchParams, setSearchParams] = useSearchParams();
	const activeTab = searchParams.get("tab") === "requests" ? "requests" : "customers";
	const setActiveTab = (tab) => {
		const next = new URLSearchParams(searchParams);
		if (tab === "requests") next.set("tab", "requests");
		else next.delete("tab");
		setSearchParams(next, { replace: true });
	};
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const [employeeFilter, setEmployeeFilter] = (0, import_react.useState)("");
	const [routeFilter, setRouteFilter] = (0, import_react.useState)("");
	const [localityFilter, setLocalityFilter] = (0, import_react.useState)("");
	const [unassignedOnly, setUnassignedOnly] = (0, import_react.useState)(searchParams.get("unassigned") === "1");
	const [page, setPage] = (0, import_react.useState)(1);
	const [formOpen, setFormOpen] = (0, import_react.useState)(searchParams.get("add") === "1");
	const [editingCustomer, setEditingCustomer] = (0, import_react.useState)(null);
	const [importOpen, setImportOpen] = (0, import_react.useState)(searchParams.get("import") === "1");
	const [deactivatingCustomer, setDeactivatingCustomer] = (0, import_react.useState)(null);
	const [reactivatingCustomer, setReactivatingCustomer] = (0, import_react.useState)(null);
	const [assigningCustomer, setAssigningCustomer] = (0, import_react.useState)(null);
	const [selectedIds, setSelectedIds] = (0, import_react.useState)([]);
	const [bulkModalOpen, setBulkModalOpen] = (0, import_react.useState)(false);
	const [assignEmpId, setAssignEmpId] = (0, import_react.useState)("");
	const [assignRouteId, setAssignRouteId] = (0, import_react.useState)("");
	const [assignReason, setAssignReason] = (0, import_react.useState)("");
	const [actionBanner, setActionBanner] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const hasAdd = searchParams.get("add") === "1";
		const hasImport = searchParams.get("import") === "1";
		if (hasAdd) setFormOpen(true);
		if (hasImport) setImportOpen(true);
		if (hasAdd || hasImport) {
			const next = new URLSearchParams(searchParams);
			next.delete("add");
			next.delete("import");
			setSearchParams(next, { replace: true });
		}
	}, [searchParams, setSearchParams]);
	(0, import_react.useEffect)(() => {
		const timer = window.setTimeout(() => {
			setDebouncedSearch(searchInput.trim());
			setPage(1);
		}, 300);
		return () => window.clearTimeout(timer);
	}, [searchInput]);
	const customersQuery = useQuery({
		queryKey: [
			"customers",
			debouncedSearch,
			statusFilter,
			employeeFilter,
			routeFilter,
			localityFilter,
			unassignedOnly,
			page
		],
		queryFn: () => customerApi.list({
			search: debouncedSearch || void 0,
			status: statusFilter,
			assignedEmployeeId: employeeFilter || void 0,
			routeId: routeFilter || void 0,
			locality: localityFilter || void 0,
			unassignedOnly,
			page,
			limit: 20
		})
	});
	const employeesQuery = useQuery({
		queryKey: ["shop-employees", "for-select"],
		queryFn: () => shopEmployeeApi.list({
			status: "ALL",
			limit: 100
		})
	});
	const routesQuery = useQuery({
		queryKey: ["shop-routes", "ALL"],
		queryFn: () => routeApi.list("ALL")
	});
	const shopProfileQuery = useQuery({
		queryKey: ["shop-profile"],
		queryFn: () => shopApi.getProfile()
	});
	const pauseResumeMutation = useMutation({
		mutationFn: ({ id, nextStatus }) => customerApi.updateStatus(id, {
			status: nextStatus,
			reason: nextStatus === "PAUSED" ? "Temporarily paused by shop owner" : "Service resumed by shop owner"
		}),
		onSuccess: async (updated) => {
			setActionBanner({
				type: "success",
				text: t("shop:customers.list.statusUpdateSuccess", {
					name: updated.fullName,
					status: t(`common:status.${updated.status}`)
				})
			});
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customers"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-subscription"] })
			]);
		},
		onError: (err) => {
			setActionBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:customers.list.statusUpdateError")
			});
		}
	});
	const singleAssignMutation = useMutation({
		mutationFn: () => {
			if (!assigningCustomer) throw new Error("No customer selected");
			return customerApi.assign(assigningCustomer._id, {
				assignedEmployeeId: assignEmpId || null,
				routeId: assignRouteId || null,
				reason: assignReason.trim() || void 0
			});
		},
		onSuccess: async () => {
			setAssigningCustomer(null);
			setActionBanner({
				type: "success",
				text: t("shop:customers.list.assignSuccess")
			});
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customers"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-employees"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-routes"] })
			]);
		},
		onError: (err) => {
			setActionBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:customers.list.assignError")
			});
		}
	});
	const bulkAssignMutation = useMutation({
		mutationFn: () => customerApi.bulkAssign({
			customerIds: selectedIds,
			assignedEmployeeId: assignEmpId || null,
			routeId: assignRouteId || null,
			reason: assignReason.trim() || "Bulk customer assignment"
		}),
		onSuccess: async (res) => {
			setBulkModalOpen(false);
			setSelectedIds([]);
			setActionBanner({
				type: "success",
				text: t("shop:customers.list.bulkAssignSuccess", { count: res.updatedCount })
			});
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customers"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-employees"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-routes"] })
			]);
		},
		onError: (err) => {
			setActionBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:customers.list.bulkAssignError")
			});
		}
	});
	const handleExportCsv = async () => {
		setActionBanner(null);
		try {
			await customerApi.exportCsv({
				search: debouncedSearch || void 0,
				status: statusFilter,
				assignedEmployeeId: employeeFilter || void 0,
				routeId: routeFilter || void 0,
				locality: localityFilter || void 0,
				unassignedOnly
			});
		} catch (err) {
			setActionBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:customers.list.exportError")
			});
		}
	};
	const handleRequestReactivateById = async (customerId) => {
		try {
			const detail = await customerApi.getDetail(customerId);
			setFormOpen(false);
			setEditingCustomer(null);
			setReactivatingCustomer(detail.customer);
		} catch {
			setActionBanner({
				type: "error",
				text: t("shop:customers.list.reactivateLoadError")
			});
		}
	};
	const toggleSelect = (id) => {
		setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
	};
	const employees = employeesQuery.data?.items ?? [];
	const activeEmployees = employees.filter((e) => e.status === "ACTIVE");
	const routes = routesQuery.data ?? [];
	const activeRoutes = routes.filter((r) => r.status === "ACTIVE");
	const items = customersQuery.data?.items ?? [];
	const usage = customersQuery.data?.usage;
	const openSingleAssign = (customer) => {
		setAssignEmpId(customer.assignedEmployeeId ?? "");
		setAssignRouteId(customer.routeId ?? "");
		setAssignReason("");
		setAssigningCustomer(customer);
	};
	const openBulkAssign = () => {
		setAssignEmpId("");
		setAssignRouteId("");
		setAssignReason("");
		setBulkModalOpen(true);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("shop:customers.list.title"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex rounded-2xl border border-slate-200 bg-white p-1 gap-1",
						role: "tablist",
						"aria-label": t("shop:customers.list.title"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							role: "tab",
							"aria-selected": activeTab === "customers",
							onClick: () => setActiveTab("customers"),
							className: `min-h-[40px] rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${activeTab === "customers" ? "bg-teal-700 text-white" : "text-slate-700 hover:bg-slate-100"}`,
							children: t("shop:customerRequests.tabCustomers")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							role: "tab",
							"aria-selected": activeTab === "requests",
							onClick: () => setActiveTab("requests"),
							className: `min-h-[40px] rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${activeTab === "requests" ? "bg-teal-700 text-white" : "text-slate-700 hover:bg-slate-100"}`,
							children: t("shop:customerRequests.tabRequests")
						})]
					}),
					isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 flex items-start gap-2.5",
						role: "alert",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5 text-amber-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: t("shop:customers.list.readOnlyTitle", { status: subscriptionState?.effectiveStatus ? t(`common:status.${subscriptionState.effectiveStatus}`) : "" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5",
							children: t("shop:customers.list.readOnlyBody")
						})] })]
					}),
					activeTab === "requests" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerRequestsPanel, { isReadOnly }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-base font-semibold text-slate-900",
										children: t("shop:customers.list.directoryTitle")
									}), usage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-0.5 text-xs text-slate-600 tabular-nums",
										children: [
											t("shop:customers.list.planCapacity"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono font-semibold text-slate-900",
												children: [
													usage.activeOrPausedCustomers,
													" / ",
													usage.customerLimit
												]
											}),
											" ",
											t("shop:customers.list.slotsSummary", { remaining: usage.remainingCustomerSlots })
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => void handleExportCsv(),
											className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4 text-slate-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.list.exportCsv") })]
										}), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setImportOpen(true),
											className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, { className: "h-4 w-4 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.list.importCsv") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => {
												setEditingCustomer(null);
												setFormOpen(true);
											},
											className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap shrink-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.list.addCustomer") })]
										})] })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-1.5 border-b border-slate-200 pb-3",
									children: STATUS_VALUES.map((tabValue) => {
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setStatusFilter(tabValue);
												setPage(1);
											},
											className: `min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${statusFilter === tabValue ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`,
											children: t(`shop:customers.list.tabs.${tabValue}`)
										}, tabValue);
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative lg:col-span-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
												className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "search",
												value: searchInput,
												onChange: (e) => setSearchInput(e.target.value),
												placeholder: t("shop:customers.list.searchPlaceholder"),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											"aria-label": t("shop:customers.list.filterEmployeeAria"),
											value: employeeFilter,
											onChange: (e) => {
												setEmployeeFilter(e.target.value);
												setUnassignedOnly(false);
												setPage(1);
											},
											className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: t("shop:customers.list.allEmployees")
											}), employees.map((emp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: emp._id,
												children: [
													emp.employeeCode,
													" · ",
													emp.fullName
												]
											}, emp._id))]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											"aria-label": t("shop:customers.list.filterRouteAria"),
											value: routeFilter,
											onChange: (e) => {
												setRouteFilter(e.target.value);
												setPage(1);
											},
											className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "",
												children: t("shop:customers.list.allRoutes")
											}), routes.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: r._id,
												children: [
													r.routeCode,
													" · ",
													r.routeName
												]
											}, r._id))]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex gap-2",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												"aria-label": t("shop:customers.list.filterLocalityAria"),
												value: localityFilter,
												onChange: (e) => {
													setLocalityFilter(e.target.value);
													setPage(1);
												},
												className: "flex-1 min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "",
													children: t("shop:customers.list.allLocalities")
												}), (customersQuery.data?.localities ?? []).map((loc) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: loc,
													children: loc
												}, loc))]
											})
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: unassignedOnly,
											onChange: (e) => {
												setUnassignedOnly(e.target.checked);
												if (e.target.checked) setEmployeeFilter("");
												setPage(1);
											},
											className: "h-4 w-4 rounded border-slate-300 text-teal-700"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.list.showUnassignedOnly") })]
									}), selectedIds.length > 0 && !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 rounded-xl bg-teal-50 border border-teal-200 px-3 py-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-semibold text-teal-900",
												children: t("shop:customers.list.selectedCount", { count: selectedIds.length })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: openBulkAssign,
												className: "rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap",
												children: t("shop:customers.list.bulkAssign")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setSelectedIds([]),
												className: "text-xs text-slate-600 hover:text-slate-900 px-1.5 cursor-pointer",
												children: t("shop:customers.list.clearSelection")
											})
										]
									})]
								})
							]
						}),
						actionBanner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-2xl border p-3.5 text-xs font-medium flex items-center justify-between ${actionBanner.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`,
							role: "status",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: actionBanner.text }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setActionBanner(null),
								className: "text-current opacity-70 hover:opacity-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
							})]
						}),
						customersQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:customers.list.loading") }),
						customersQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
							children: customersQuery.error instanceof Error ? customersQuery.error.message : t("shop:customers.list.loadError")
						}),
						customersQuery.data && items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							title: t("shop:customers.list.emptyTitle"),
							description: t("shop:customers.list.emptyDescription"),
							action: !isReadOnly ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setEditingCustomer(null);
									setFormOpen(true);
								},
								className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.list.addCustomer") })]
							}) : void 0
						}),
						customersQuery.data && items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hidden lg:block overflow-x-auto rounded-2xl border border-slate-200 bg-white",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
									className: "w-full text-left text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
										className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
											!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-3 py-3 w-10",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													"aria-label": t("shop:customers.list.table.selectAllAria"),
													checked: items.length > 0 && items.every((c) => selectedIds.includes(c._id)),
													onChange: (e) => setSelectedIds(e.target.checked ? items.map((c) => c._id) : []),
													className: "h-4 w-4 rounded border-slate-300 text-teal-700"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-4 py-3",
												children: t("shop:customers.list.table.code")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-4 py-3",
												children: t("shop:customers.list.table.customer")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-4 py-3",
												children: t("shop:customers.list.table.mobile")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-4 py-3",
												children: t("shop:customers.list.table.locality")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-4 py-3",
												children: t("shop:customers.list.table.assignedEmployee")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-4 py-3",
												children: t("shop:customers.list.table.route")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-4 py-3",
												children: t("shop:customers.list.table.status")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
												className: "px-4 py-3 text-right",
												children: t("shop:customers.list.table.actions")
											})
										] })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
										className: "divide-y divide-slate-100",
										children: items.map((c) => {
											const telHref = buildTelHref(c.mobile);
											const waHref = buildWhatsAppHref(c.whatsappNumber || c.mobile);
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
												className: "hover:bg-slate-50/70",
												children: [
													!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-3 py-3",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "checkbox",
															"aria-label": t("shop:customers.list.table.selectCustomerAria", { name: c.fullName }),
															checked: selectedIds.includes(c._id),
															onChange: () => toggleSelect(c._id),
															className: "h-4 w-4 rounded border-slate-300 text-teal-700"
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-4 py-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: `/shop/customers/${c._id}`,
															className: "hover:text-teal-700 underline-offset-2 hover:underline",
															children: c.customerCode
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "px-4 py-3",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: `/shop/customers/${c._id}`,
															className: "font-semibold text-slate-900 hover:text-teal-700",
															children: c.fullName
														}), c.openingBalanceType !== "NONE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-mono text-[11px] text-slate-500 tabular-nums",
															children: t("shop:customers.list.table.openingLabel", {
																amount: formatPaiseToInr(c.openingBalancePaise),
																type: t(`shop:customers.balanceType.${c.openingBalanceType}`)
															})
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums",
														children: formatMobileDisplay(c.mobile)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-4 py-3 text-xs text-slate-600",
														children: c.locality || c.city
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-4 py-3 text-xs text-slate-700",
														children: c.assignedEmployee ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: c.assignedEmployee.fullName }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-amber-700 font-medium",
															children: t("shop:customers.list.table.unassigned")
														})
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-4 py-3 text-xs text-slate-700",
														children: c.route ? c.route.routeName : "—"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-4 py-3",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: c.status })
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "px-4 py-3",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-end gap-1",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
																	to: `/shop/customers/${c._id}`,
																	title: t("shop:customers.list.table.viewTitle"),
																	"aria-label": t("shop:customers.list.table.viewAria", { name: c.fullName }),
																	className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-4 w-4" })
																}),
																telHref && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
																	href: telHref,
																	title: t("shop:customers.list.table.callTitle"),
																	"aria-label": t("shop:customers.list.table.callAria", { name: c.fullName }),
																	className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-4 w-4" })
																}),
																waHref && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
																	href: waHref,
																	target: "_blank",
																	rel: "noopener noreferrer",
																	title: t("shop:customers.list.table.whatsappTitle"),
																	"aria-label": t("shop:customers.list.table.whatsappAria", { name: c.fullName }),
																	className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-50",
																	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-4 w-4" })
																}),
																!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		title: t("shop:customers.list.table.editTitle"),
																		onClick: () => {
																			setEditingCustomer(c);
																			setFormOpen(true);
																		},
																		className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "h-4 w-4" })
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		title: t("shop:customers.list.table.assignTitle"),
																		onClick: () => openSingleAssign(c),
																		className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-sky-700 hover:bg-sky-50 cursor-pointer",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-4 w-4" })
																	}),
																	c.status === "ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		title: t("shop:customers.list.table.pauseTitle"),
																		onClick: () => pauseResumeMutation.mutate({
																			id: c._id,
																			nextStatus: "PAUSED"
																		}),
																		className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-amber-700 hover:bg-amber-50 cursor-pointer",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePause, { className: "h-4 w-4" })
																	}),
																	c.status === "PAUSED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		title: t("shop:customers.list.table.resumeTitle"),
																		onClick: () => pauseResumeMutation.mutate({
																			id: c._id,
																			nextStatus: "ACTIVE"
																		}),
																		className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-50 cursor-pointer",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlay, { className: "h-4 w-4" })
																	}),
																	c.status !== "INACTIVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		title: t("shop:customers.list.table.deactivateTitle"),
																		onClick: () => setDeactivatingCustomer(c),
																		className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 cursor-pointer",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserX, { className: "h-4 w-4" })
																	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																		type: "button",
																		title: t("shop:customers.list.table.reactivateTitle"),
																		onClick: () => setReactivatingCustomer(c),
																		className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-teal-700 hover:bg-teal-50 cursor-pointer",
																		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" })
																	})
																] })
															]
														})
													})
												]
											}, c._id);
										})
									})]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-3 lg:hidden",
								children: items.map((c) => {
									const telHref = buildTelHref(c.mobile);
									const waHref = buildWhatsAppHref(c.whatsappNumber || c.mobile);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
										className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-start gap-2.5 min-w-0",
													children: [!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "checkbox",
														"aria-label": t("shop:customers.list.table.selectCustomerAria", { name: c.fullName }),
														checked: selectedIds.includes(c._id),
														onChange: () => toggleSelect(c._id),
														className: "mt-1 h-4 w-4 rounded border-slate-300 text-teal-700"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "min-w-0",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: `/shop/customers/${c._id}`,
															className: "text-sm font-bold text-slate-900 hover:text-teal-700 block truncate",
															children: c.fullName
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "font-mono text-xs text-slate-500 tabular-nums",
															children: [
																c.customerCode,
																" · ",
																formatMobileDisplay(c.mobile)
															]
														})]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: c.status })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-xs text-slate-600 space-y-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "truncate",
													children: [c.locality ? `${c.locality} · ` : "", c.addressLine1]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
													t("shop:customers.list.card.staffPrefix"),
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-800",
														children: c.assignedEmployee ? c.assignedEmployee.fullName : t("shop:customers.list.table.unassigned")
													}),
													c.route ? ` · ${c.route.routeName}` : ""
												] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap gap-2 pt-1",
												children: [
													telHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
														href: telHref,
														className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.call") })]
													}),
													waHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
														href: waHref,
														target: "_blank",
														rel: "noopener noreferrer",
														className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.whatsapp") })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
														to: `/shop/customers/${c._id}`,
														className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.view") })]
													}),
													!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => openSingleAssign(c),
															className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.list.card.assign") })]
														}),
														c.status === "ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => pauseResumeMutation.mutate({
																id: c._id,
																nextStatus: "PAUSED"
															}),
															className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePause, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.list.card.pause") })]
														}),
														c.status === "PAUSED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => pauseResumeMutation.mutate({
																id: c._id,
																nextStatus: "ACTIVE"
															}),
															className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlay, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.list.card.resume") })]
														}),
														c.status === "INACTIVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => setReactivatingCustomer(c),
															className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.list.card.reactivate") })]
														}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
															type: "button",
															onClick: () => setDeactivatingCustomer(c),
															className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 cursor-pointer",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserX, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.list.card.deactivate") })]
														})
													] })
												]
											})
										]
									}, c._id);
								})
							}),
							customersQuery.data.pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-600 tabular-nums",
									children: t("shop:customers.list.pagination.summary", {
										page: customersQuery.data.pagination.page,
										totalPages: customersQuery.data.pagination.totalPages,
										total: customersQuery.data.pagination.total
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: page <= 1,
										onClick: () => setPage((p) => Math.max(1, p - 1)),
										className: "min-h-[38px] rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40 cursor-pointer",
										children: t("shop:customers.list.pagination.previous")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: page >= customersQuery.data.pagination.totalPages,
										onClick: () => setPage((p) => p + 1),
										className: "min-h-[38px] rounded-xl border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40 cursor-pointer",
										children: t("shop:customers.list.pagination.next")
									})]
								})]
							})
						] })
					] })
				]
			}),
			formOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerFormModal, {
				customer: editingCustomer,
				usage,
				employees,
				routes,
				defaultCity: shopProfileQuery.data?.shop.city,
				defaultState: shopProfileQuery.data?.shop.state,
				onClose: () => {
					setFormOpen(false);
					setEditingCustomer(null);
				},
				onRequestReactivate: (id) => void handleRequestReactivateById(id)
			}),
			importOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerCsvImportModal, { onClose: () => setImportOpen(false) }),
			deactivatingCustomer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerDeactivateModal, {
				customer: deactivatingCustomer,
				onClose: () => setDeactivatingCustomer(null)
			}),
			reactivatingCustomer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerReactivateModal, {
				customer: reactivatingCustomer,
				usage,
				employees,
				routes,
				onClose: () => setReactivatingCustomer(null)
			}),
			(assigningCustomer || bulkModalOpen) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between border-b border-slate-200 px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: bulkModalOpen ? t("shop:customers.list.assignModal.bulkTitle", { count: selectedIds.length }) : t("shop:customers.list.assignModal.singleTitle", { name: assigningCustomer?.fullName ?? "" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								setAssigningCustomer(null);
								setBulkModalOpen(false);
							},
							"aria-label": t("common:actions.close"),
							className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: (e) => {
							e.preventDefault();
							if (bulkModalOpen) bulkAssignMutation.mutate();
							else singleAssignMutation.mutate();
						},
						className: "p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:customers.list.assignModal.deliveryEmployee")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: assignEmpId,
								onChange: (e) => setAssignEmpId(e.target.value),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("shop:customers.list.assignModal.unassigned")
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
								children: t("shop:customers.list.assignModal.deliveryRoute")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: assignRouteId,
								onChange: (e) => setAssignRouteId(e.target.value),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("shop:customers.list.assignModal.noRoute")
								}), activeRoutes.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: r._id,
									children: [
										r.routeCode,
										" · ",
										r.routeName
									]
								}, r._id))]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:customers.list.assignModal.noteLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: assignReason,
								onChange: (e) => setAssignReason(e.target.value),
								placeholder: t("shop:customers.list.assignModal.notePlaceholder"),
								className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2.5 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setAssigningCustomer(null);
										setBulkModalOpen(false);
									},
									className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer",
									children: t("common:actions.cancel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									disabled: singleAssignMutation.isPending || bulkAssignMutation.isPending,
									className: "min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
									children: t("shop:customers.list.assignModal.saveAssignment")
								})]
							})
						]
					})]
				})
			})
		]
	});
}
export { CustomersListPage };
