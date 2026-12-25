import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { At as Clock, Bt as ChevronUp, Nt as CircleX, P as RefreshCw, Ut as ChevronDown, X as Milk, Xt as CalendarDays, Yt as CalendarOff, cn as require_react, ct as Info, h as Sun, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as CustomerShell } from "./CustomerShell-DeH5jYDp.js";
import { t as customerPortalApi } from "./customerPortalApi-BlubOeQA.js";
import { g as formatQuantityWithUnit, l as formatFrequencyLabel, p as formatPaiseToInr } from "./formatters-CO7nw2SC.js";
import { i as formatEffectiveRate, n as formatBusinessDateShort } from "./customerPortalDisplay-D7q_uQBe.js";
import { t as CustomerMilkRequestModal } from "./CustomerMilkRequestModal-CyARVUux.js";
// src/features/customer/CustomerMyRequestsSection.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var STATUS_FILTERS = [
	"ALL",
	"PENDING",
	"APPROVED",
	"APPLIED",
	"REJECTED",
	"CANCELLED"
];
var REQUEST_STATUS_STYLES = {
	PENDING: {
		card: "border-dashed border-amber-300 bg-amber-50/40",
		badge: "bg-amber-100 text-amber-900"
	},
	APPROVED: {
		card: "border-teal-200 bg-teal-50/30",
		badge: "bg-teal-100 text-teal-900"
	},
	APPLIED: {
		card: "border-emerald-200 bg-emerald-50/30",
		badge: "bg-emerald-100 text-emerald-900"
	},
	REJECTED: {
		card: "border-rose-200 bg-rose-50/30",
		badge: "bg-rose-100 text-rose-900"
	},
	CANCELLED: {
		card: "border-slate-200 bg-slate-50",
		badge: "bg-slate-200 text-slate-700"
	}
};
function CustomerMyRequestsSection() {
	const { t, i18n } = useTranslation(["auth", "common"]);
	const queryClient = useQueryClient();
	const intlLocale = i18n.language;
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const [confirmCancelId, setConfirmCancelId] = (0, import_react.useState)(null);
	const [actionError, setActionError] = (0, import_react.useState)(null);
	const requestsQuery = useQuery({
		queryKey: ["customer-portal-requests", statusFilter],
		queryFn: () => customerPortalApi.listRequests(statusFilter)
	});
	const cancelMutation = useMutation({
		mutationFn: (requestId) => customerPortalApi.cancelRequest(requestId),
		onSuccess: () => {
			setConfirmCancelId(null);
			setActionError(null);
			queryClient.invalidateQueries({ queryKey: ["customer-portal-requests"] });
		},
		onError: (err) => {
			setActionError(err instanceof Error ? err.message : t("auth:customerPortal.requests.errors.cancelFailed"));
		}
	});
	const data = requestsQuery.data;
	const requests = data?.requests ?? [];
	const formatDelta = (req) => {
		if (req.estimatedDeltaAmountPaise === null) return null;
		return `${req.estimatedDeltaAmountPaise > 0 ? "+" : req.estimatedDeltaAmountPaise < 0 ? "-" : ""}${formatPaiseToInr(Math.abs(req.estimatedDeltaAmountPaise), intlLocale)}`;
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		id: "my-requests",
		className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4 scroll-mt-20",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
					className: "text-base font-bold text-slate-900",
					children: [t("auth:customerPortal.requests.myRequestsTitle"), data ? ` (${data.counts.total})` : ""]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-xs text-slate-600",
					children: t("auth:customerPortal.requests.myRequestsSubtitle")
				})] }), data && data.counts.pending > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
						className: "h-3.5 w-3.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.pendingCountBadge", { count: data.counts.pending }) })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap gap-2",
				role: "group",
				"aria-label": t("auth:customerPortal.requests.filterLabel"),
				children: STATUS_FILTERS.map((st) => {
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setStatusFilter(st),
						className: `min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${statusFilter === st ? "border-teal-700 bg-teal-700 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`,
						children: t(`auth:customerPortal.requests.statusLabels.${st}`)
					}, st);
				})
			}),
			actionError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
					className: "h-4 w-4 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: actionError })]
			}),
			requestsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "py-4 text-sm text-slate-500",
				children: t("auth:customerPortal.requests.loadingList")
			}),
			requestsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
					className: "h-4 w-4 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: requestsQuery.error instanceof Error ? requestsQuery.error.message : t("auth:customerPortal.loadError") })]
			}),
			!requestsQuery.isLoading && !requestsQuery.isError && requests.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs text-slate-600 flex items-start gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
					className: "h-4 w-4 shrink-0 mt-0.5 text-slate-400",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.noRequestsFound") })]
			}),
			requests.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-3",
				children: requests.map((req) => {
					const style = REQUEST_STATUS_STYLES[req.status];
					const deltaText = formatDelta(req);
					const canCancel = req.status === "PENDING" && (data?.canSubmitRequests ?? false);
					const isConfirming = confirmCancelId === req._id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: `rounded-xl border p-4 space-y-2.5 ${style.card}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-mono font-semibold text-slate-500",
										children: req.requestCode
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
										className: "text-sm font-bold text-slate-900",
										children: [t(`auth:customerPortal.requests.types.${req.requestType}`), req.productName ? ` · ${req.productName}` : ""]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-0.5 text-xs text-slate-600",
										children: [
											formatBusinessDateShort(req.startDate, i18n.language),
											req.endDateInclusive !== req.startDate ? ` – ${formatBusinessDateShort(req.endDateInclusive, i18n.language)}` : "",
											" · ",
											req.applicableShift === "ALL_SHIFTS" ? t("auth:customerPortal.shifts.BOTH") : t(`auth:customerPortal.shifts.${req.applicableShift}`)
										]
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-1.5 justify-end",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-semibold ${style.badge}`,
											children: t(`auth:customerPortal.requests.statusLabels.${req.status}`)
										}),
										req.approvalSource === "AUTO_POLICY" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "inline-flex items-center rounded-lg bg-teal-50 border border-teal-200 px-2 py-0.5 text-xs font-semibold text-teal-800",
											children: t("auth:customerPortal.requests.badges.autoApproved")
										}),
										req.approvalSource === "MANUAL" && req.status === "APPLIED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "inline-flex items-center rounded-lg bg-slate-100 border border-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700",
											children: t("auth:customerPortal.requests.badges.ownerApproved")
										}),
										req.isLateRequest && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "inline-flex items-center rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-900",
											children: t("auth:customerPortal.requests.badges.afterCutoff")
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-700 tabular-nums",
								children: [
									req.currentQuantityBase !== null && req.baseUnit && req.displayUnit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-500",
										children: [
											t("auth:customerPortal.requests.reviewCurrentQtyLabel"),
											":",
											" "
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold",
										children: formatQuantityWithUnit(req.currentQuantityBase, req.baseUnit, req.displayUnit)
									})] }),
									req.requestedQuantityBase !== null && req.baseUnit && req.displayUnit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-500",
										children: [
											t("auth:customerPortal.requests.reviewRequestedQtyLabel"),
											":",
											" "
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-teal-800",
										children: formatQuantityWithUnit(req.requestedQuantityBase, req.baseUnit, req.displayUnit)
									})] }),
									req.extraQuantityBase !== null && req.baseUnit && req.displayUnit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-500",
										children: [
											t("auth:customerPortal.requests.reviewExtraQtyLabel"),
											":",
											" "
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-bold text-teal-800",
										children: ["+", formatQuantityWithUnit(req.extraQuantityBase, req.baseUnit, req.displayUnit)]
									})] }),
									deltaText && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-500",
										children: [
											t("auth:customerPortal.requests.estimatedPriceImpactLabel"),
											":",
											" "
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-900",
										children: deltaText
									})] })
								]
							}),
							req.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-600",
								children: [
									"“",
									req.reason,
									"”"
								]
							}),
							req.rejectionReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-rose-700 font-medium",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-semibold",
									children: [
										t("auth:customerPortal.requests.rejectionReasonLabel"),
										":",
										" "
									]
								}), req.rejectionReason]
							}),
							req.status === "PENDING" && req.applicationError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-amber-900 bg-amber-50/80 border border-amber-200 rounded-lg px-2.5 py-1.5",
								children: t("auth:customerPortal.requests.pendingReviewHint")
							}),
							canCancel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-end gap-2",
								children: isConfirming ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs text-slate-700 mr-auto",
										children: t("auth:customerPortal.requests.cancelConfirmText")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setConfirmCancelId(null),
										className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 cursor-pointer",
										children: t("common:actions.back", { defaultValue: "Keep" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: cancelMutation.isPending,
										onClick: () => cancelMutation.mutate(req._id),
										className: "min-h-[40px] rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer",
										children: t("auth:customerPortal.requests.confirmCancelBtn")
									})
								] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setConfirmCancelId(req._id),
									className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, {
										className: "h-3.5 w-3.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.cancelRequestBtn") })]
								})
							})
						]
					}, req._id);
				})
			})
		]
	});
}
// src/features/customer/CustomerMyMilkPage.tsx
function SubscriptionDetailCard({ sub, canSubmitRequests, onOpenRequest }) {
	const { t, i18n } = useTranslation(["auth", "common"]);
	const rateLabel = formatEffectiveRate(sub.effectivePricePaise, sub.effectivePricingQuantityBase, sub.baseUnit, sub.displayUnit);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Milk, {
							className: "h-5 w-5",
							"aria-hidden": "true"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-mono font-semibold text-teal-700",
						children: sub.subscriptionCode
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-base font-bold text-slate-900",
						children: sub.productName
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: sub.status })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
				className: "grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 pt-3 border-t border-slate-100 text-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
						className: "text-xs text-slate-500",
						children: t("auth:customerPortal.myMilk.quantityLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
						className: "mt-0.5 font-bold text-slate-900 tabular-nums",
						children: formatQuantityWithUnit(sub.quantityBase, sub.baseUnit, sub.displayUnit)
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
						className: "text-xs text-slate-500",
						children: t("auth:customerPortal.myMilk.priceLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
						className: "mt-0.5 font-semibold text-slate-900 tabular-nums",
						children: rateLabel ?? t("auth:customerPortal.ratePending")
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
						className: "text-xs text-slate-500",
						children: t("auth:customerPortal.myMilk.shiftLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
						className: "mt-0.5 font-medium text-slate-900",
						children: t(`auth:customerPortal.shifts.${sub.deliveryShift}`)
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
						className: "text-xs text-slate-500",
						children: t("auth:customerPortal.myMilk.fulfilmentLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
						className: "mt-0.5 font-medium text-slate-900",
						children: t(`auth:customerPortal.fulfilment.${sub.fulfilmentMode}`)
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "col-span-2 sm:col-span-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs text-slate-500",
							children: t("auth:customerPortal.myMilk.frequencyLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "mt-0.5 font-medium text-slate-900",
							children: formatFrequencyLabel(sub.frequency, sub.selectedWeekdays, sub.intervalDays)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "col-span-2 sm:col-span-3 pt-2 border-t border-slate-100 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-medium text-slate-700",
								children: [t("auth:customerPortal.myMilk.effectiveFromLabel"), ":"]
							}),
							" ",
							sub.effectiveFromDate ? formatBusinessDateShort(sub.effectiveFromDate, i18n.language) : "—"
						] }), sub.effectiveToDateExclusive && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-medium text-slate-700",
								children: [t("auth:customerPortal.myMilk.effectiveUntilLabel"), ":"]
							}),
							" ",
							formatBusinessDateShort(sub.effectiveToDateExclusive, i18n.language)
						] })]
					})
				]
			}),
			canSubmitRequests && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-3 border-t border-slate-100 flex flex-wrap gap-2",
				children: [sub.status === "ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onOpenRequest("SKIP_DELIVERY", sub._id),
					className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarOff, {
						className: "h-4 w-4 text-teal-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.actions.skip") })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onOpenRequest("SUBSCRIPTION_CHANGE", sub._id),
					className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 text-xs font-semibold text-teal-900 hover:bg-teal-100 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
						className: "h-4 w-4 text-teal-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.actions.requestChange") })]
				})]
			})
		]
	});
}
function CustomerMyMilkPage() {
	const { t } = useTranslation(["nav", "auth"]);
	const [showInactive, setShowInactive] = (0, import_react.useState)(false);
	const [requestModalOpen, setRequestModalOpen] = (0, import_react.useState)(false);
	const [requestPrefill, setRequestPrefill] = (0, import_react.useState)(null);
	const subsQuery = useQuery({
		queryKey: ["customer-portal-subscriptions"],
		queryFn: () => customerPortalApi.getSubscriptions()
	});
	const optionsQuery = useQuery({
		queryKey: ["customer-portal-request-options"],
		queryFn: () => customerPortalApi.getRequestOptions()
	});
	const data = subsQuery.data;
	const activeSubs = data?.subscriptions.filter((s) => s.status === "ACTIVE") ?? [];
	const otherSubs = data?.subscriptions.filter((s) => s.status !== "ACTIVE") ?? [];
	const canSubmitRequests = Boolean(data && !data.subscriptionState.isReadOnly && data.customer.status === "ACTIVE" && (optionsQuery.data?.canSubmitRequests ?? true));
	const hasActiveVacations = (optionsQuery.data?.activeVacations.length ?? 0) > 0;
	const openRequest = (requestType, subscriptionId) => {
		setRequestPrefill({
			requestType,
			subscriptionId,
			startDate: data?.asOfDate
		});
		setRequestModalOpen(true);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CustomerShell, {
		title: t("nav:customer.myMilk", { defaultValue: "My Milk" }),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				subsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("auth:customerPortal.myMilk.loading", { defaultValue: "Loading your milk subscriptions..." }) }),
				subsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2.5",
					role: "alert",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: subsQuery.error instanceof Error ? subsQuery.error.message : t("auth:customerPortal.loadError") })]
				}),
				data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-bold text-slate-900",
								children: t("auth:customerPortal.myMilk.title")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs text-slate-600",
								children: t("auth:customerPortal.myMilk.subtitle", { shopName: data.shop.shopName })
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/customer/calendar",
								className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, {
									className: "h-4 w-4 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.openCalendarAction") })]
							})]
						}), canSubmitRequests && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2 pt-2 border-t border-slate-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => openRequest("VACATION"),
								className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-800 hover:border-teal-300 hover:bg-teal-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
									className: "h-4 w-4 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.actions.vacation") })]
							}), hasActiveVacations && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => openRequest("VACATION_RESUME"),
								className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
									className: "h-4 w-4 text-amber-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.requests.actions.resumeVacation") })]
							})]
						})]
					}),
					data.subscriptionState.isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
							className: "h-4 w-4 shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.readOnlyShopNotice") })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-600 flex items-start gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
							className: "h-4 w-4 shrink-0 text-slate-500 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.myMilk.readOnlyNote") })]
					}),
					activeSubs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600",
						children: t("auth:customerPortal.noActiveSubscriptions")
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm font-semibold text-slate-700",
							children: t("auth:customerPortal.myMilk.activeHeading", { count: activeSubs.length })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-3",
							children: activeSubs.map((sub) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SubscriptionDetailCard, {
								sub,
								canSubmitRequests,
								onOpenRequest: openRequest
							}, sub._id))
						})]
					}),
					otherSubs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setShowInactive((prev) => !prev),
							className: "w-full flex min-h-[44px] items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerPortal.myMilk.otherHeading", { count: otherSubs.length }) }), showInactive ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							})]
						}), showInactive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-3",
							children: otherSubs.map((sub) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SubscriptionDetailCard, {
								sub,
								canSubmitRequests,
								onOpenRequest: openRequest
							}, sub._id))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerMyRequestsSection, {})
				] })
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerMilkRequestModal, {
			open: requestModalOpen,
			onClose: () => setRequestModalOpen(false),
			prefill: requestPrefill
		})]
	});
}
export { CustomerMyMilkPage };
