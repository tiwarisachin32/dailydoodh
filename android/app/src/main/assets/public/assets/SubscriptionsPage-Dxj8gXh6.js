import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Nt as CircleX, Rt as CircleCheck, cn as require_react, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as adminApi } from "./adminApi-CDAJzWQZ.js";
import { p as formatPaiseToInr, u as formatIstDate } from "./formatters-CO7nw2SC.js";
// src/features/admin/SubscriptionsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function SubscriptionsPage() {
	const { t } = useTranslation(["admin", "common"]);
	const queryClient = useQueryClient();
	const [paymentFilter, setPaymentFilter] = (0, import_react.useState)("PENDING_VERIFICATION");
	const [rejectingId, setRejectingId] = (0, import_react.useState)(null);
	const [rejectionReason, setRejectionReason] = (0, import_react.useState)("");
	const [actionFeedback, setActionFeedback] = (0, import_react.useState)(null);
	const subscriptionsQuery = useQuery({
		queryKey: ["admin-subscriptions"],
		queryFn: () => adminApi.listSubscriptions()
	});
	const paymentsQuery = useQuery({
		queryKey: ["admin-subscription-payments", paymentFilter],
		queryFn: () => adminApi.listSubscriptionPayments({
			status: paymentFilter,
			limit: 100
		})
	});
	const verifyMutation = useMutation({
		mutationFn: (vars) => adminApi.verifySubscriptionPayment(vars.id, {
			action: vars.action,
			rejectionReason: vars.rejectionReason
		}),
		onSuccess: (_result, vars) => {
			setRejectingId(null);
			setRejectionReason("");
			setActionFeedback({
				type: "success",
				message: vars.action === "APPROVE" ? t("admin:subscriptions.paymentApproved") : t("admin:subscriptions.paymentRejected")
			});
			queryClient.invalidateQueries({ queryKey: ["admin-subscriptions"] });
			queryClient.invalidateQueries({ queryKey: ["admin-subscription-payments"] });
			queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
			queryClient.invalidateQueries({ queryKey: ["admin-shops"] });
		},
		onError: (err) => {
			setActionFeedback({
				type: "error",
				message: err instanceof ApiClientError || err instanceof Error ? err.message : t("admin:subscriptions.paymentVerifyError")
			});
		}
	});
	const subData = subscriptionsQuery.data;
	const paymentsData = paymentsQuery.data;
	const revenue = subData?.revenueSummary ?? paymentsData?.revenueSummary;
	const filterLabel = paymentFilter === "ALL" ? "" : paymentFilter === "PENDING_VERIFICATION" ? t("admin:subscriptions.filterPending").toLowerCase() : paymentFilter === "VERIFIED" ? t("admin:subscriptions.filterVerified").toLowerCase() : t("admin:subscriptions.filterRejected").toLowerCase();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		title: t("admin:subscriptions.pageTitle"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-6",
			children: [
				(subscriptionsQuery.isLoading || paymentsQuery.isLoading) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("admin:subscriptions.loadingLabel") }),
				(subscriptionsQuery.isError || paymentsQuery.isError) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
					children: subscriptionsQuery.error instanceof Error ? subscriptionsQuery.error.message : paymentsQuery.error instanceof Error ? paymentsQuery.error.message : t("admin:subscriptions.loadError")
				}),
				subData && revenue && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-emerald-900",
										children: t("admin:subscriptions.verifiedTotalTitle")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1.5 font-mono text-2xl font-bold text-emerald-950 tabular-nums",
										children: formatPaiseToInr(revenue.verifiedRevenueTotalPaise)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-emerald-800 tabular-nums",
										children: t("admin:subscriptions.verifiedPaymentsCount", { count: revenue.verifiedPaymentCount })
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 bg-white p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-600",
										children: t("admin:subscriptions.verifiedMonthTitle")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums",
										children: formatPaiseToInr(revenue.verifiedRevenueThisMonthPaise)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-500",
										children: t("admin:subscriptions.verifiedMonthSub")
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-amber-200 bg-amber-50/60 p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-amber-900",
										children: t("admin:subscriptions.pendingUtrTitle")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1.5 font-mono text-2xl font-bold text-amber-950 tabular-nums",
										children: revenue.pendingVerificationCount
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-xs text-amber-800 tabular-nums",
										children: t("admin:subscriptions.awaitingReview", { amount: formatPaiseToInr(revenue.pendingVerificationAmountPaise) })
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-sky-200 bg-sky-50/60 p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-sky-900",
										children: t("admin:subscriptions.projectedMrrTitle")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1.5 font-mono text-2xl font-bold text-sky-950 tabular-nums",
										children: formatPaiseToInr(revenue.projectedActiveMonthlyRevenuePaise)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-sky-800",
										children: t("admin:subscriptions.projectedMrrSub")
									})
								]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-3 sm:grid-cols-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 bg-white px-3.5 py-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("admin:subscriptions.totalShopsLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
									children: subData.statusBreakdown.total
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 bg-white px-3.5 py-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("admin:subscriptions.freeTrialLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 font-mono text-lg font-bold text-sky-700 tabular-nums",
									children: subData.statusBreakdown.trial
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 bg-white px-3.5 py-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("admin:subscriptions.activePaidLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums",
									children: subData.statusBreakdown.active
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 bg-white px-3.5 py-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("admin:subscriptions.gracePeriodLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums",
									children: subData.statusBreakdown.gracePeriod
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 bg-white px-3.5 py-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("admin:subscriptions.expiredLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 font-mono text-lg font-bold text-red-700 tabular-nums",
									children: subData.statusBreakdown.expired
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 bg-white px-3.5 py-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("admin:subscriptions.suspendedLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 font-mono text-lg font-bold text-slate-700 tabular-nums",
									children: subData.statusBreakdown.suspended
								})]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: t("admin:subscriptions.queueTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600 mt-0.5",
								children: t("admin:subscriptions.queueSubtitle")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-1.5",
								children: [
									["PENDING_VERIFICATION", t("admin:subscriptions.filterPending")],
									["VERIFIED", t("admin:subscriptions.filterVerified")],
									["REJECTED", t("admin:subscriptions.filterRejected")],
									["ALL", t("admin:subscriptions.filterAll")]
								].map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setPaymentFilter(value),
									className: `min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${paymentFilter === value ? "bg-teal-700 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`,
									children: label
								}, value))
							})]
						}),
						actionFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-xl border p-3 text-xs flex items-start gap-2 ${actionFeedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`,
							role: "status",
							children: [actionFeedback.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 shrink-0 mt-0.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: actionFeedback.message })]
						}),
						paymentsData && paymentsData.payments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-slate-500",
							children: t("admin:subscriptions.noSubmissions", { filter: filterLabel })
						}) : paymentsData && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-left text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-3",
											children: t("admin:subscriptions.colShop")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-3",
											children: t("admin:subscriptions.colPlanType")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-3",
											children: t("admin:subscriptions.colUtr")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-3 text-right",
											children: t("admin:subscriptions.colAmount")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-3",
											children: t("admin:subscriptions.colStatus")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-3 text-right",
											children: t("admin:subscriptions.colActions")
										})
									] })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-slate-100",
									children: paymentsData.payments.map((payment) => {
										const shopObj = typeof payment.shopId === "object" && payment.shopId ? payment.shopId : null;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "align-top",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3.5 py-3",
													children: [shopObj ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: `/admin/shops/${shopObj._id}`,
														className: "font-semibold text-slate-900 hover:text-teal-700",
														children: shopObj.shopName
													}) : t("admin:subscriptions.colShop"), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "font-mono text-xs text-slate-500",
														children: [
															shopObj?.shopCode,
															" ·",
															" ",
															formatIstDate(payment.submittedAt, true)
														]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3.5 py-3 text-xs",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "font-semibold text-slate-900",
															children: [
																payment.planNameSnapshot,
																" ·",
																" ",
																t("admin:subscriptions.monthsShort", { months: payment.billingMonths })
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-slate-500",
															children: payment.requestType.replaceAll("_", " ")
														}),
														payment.selectedModules && payment.selectedModules.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "mt-1 flex flex-wrap gap-1",
															children: payment.selectedModules.map((mod) => {
																const isComp = payment.pricingQuoteSnapshot?.complimentaryModules?.includes(mod);
																return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: `rounded border px-1.5 py-0.5 text-[10px] font-medium ${isComp ? "border-indigo-200 bg-indigo-50 text-indigo-800" : "border-slate-200 bg-slate-50 text-slate-700"}`,
																	children: [t(`admin:modules.shortNames.${mod}`), isComp ? ` (${t("admin:modules.complimentaryTag")})` : ""]
																}, `${payment._id}-${mod}`);
															})
														}),
														payment.pricingQuoteSnapshot && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "mt-1 space-y-0.5 text-[11px] text-slate-500",
															children: [payment.pricingQuoteSnapshot.discountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "text-emerald-700 font-medium",
																children: [
																	payment.pricingQuoteSnapshot.discountLabel || t("admin:plans.bundleDiscountApplied"),
																	": -",
																	formatPaiseToInr(payment.pricingQuoteSnapshot.discountPaise),
																	"/mo"
																]
															}), payment.pricingQuoteSnapshot.isLegacyRatePreserved && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
																className: "text-teal-800 font-medium",
																children: t("admin:subscriptions.legacyRateBadge")
															})]
														}),
														payment.notes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "mt-1 text-slate-600",
															children: [
																t("admin:subscriptions.notePrefix"),
																" ",
																payment.notes
															]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3.5 py-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-mono text-xs font-semibold text-slate-900",
														children: payment.utrReference
													}), payment.paidDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "font-mono text-xs text-slate-500",
														children: [
															t("admin:subscriptions.paidPrefix"),
															" ",
															payment.paidDate
														]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-3 text-right font-mono font-bold text-slate-900 tabular-nums",
													children: formatPaiseToInr(payment.amountPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "px-3.5 py-3",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: payment.status }), payment.rejectionReason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "mt-1 text-xs text-red-700",
														children: payment.rejectionReason
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3.5 py-3 text-right",
													children: payment.status === "PENDING_VERIFICATION" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "space-y-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex justify-end gap-2",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: verifyMutation.isPending,
																onClick: () => {
																	setActionFeedback(null);
																	verifyMutation.mutate({
																		id: payment._id,
																		action: "APPROVE"
																	});
																},
																className: "inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:subscriptions.approveBtn") })]
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																disabled: verifyMutation.isPending,
																onClick: () => {
																	setRejectingId(rejectingId === payment._id ? null : payment._id);
																	setRejectionReason("");
																},
																className: "inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:subscriptions.rejectBtn") })]
															})]
														}), rejectingId === payment._id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "flex items-center justify-end gap-2 pt-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "text",
																value: rejectionReason,
																onChange: (e) => setRejectionReason(e.target.value),
																placeholder: t("admin:subscriptions.rejectionPlaceholder"),
																className: "min-h-[36px] w-48 rounded-lg border border-slate-300 px-2.5 text-xs"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
																type: "button",
																disabled: verifyMutation.isPending || rejectionReason.trim().length < 3,
																onClick: () => {
																	setActionFeedback(null);
																	verifyMutation.mutate({
																		id: payment._id,
																		action: "REJECT",
																		rejectionReason: rejectionReason.trim()
																	});
																},
																className: "min-h-[36px] rounded-lg bg-red-700 px-3 py-1 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer",
																children: t("admin:subscriptions.confirmBtn")
															})]
														})]
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-xs text-slate-500 font-mono",
														children: payment.verifiedAt ? formatIstDate(payment.verifiedAt) : "—"
													})
												})
											]
										}, payment._id);
									})
								})]
							})
						})
					]
				}),
				subData && subData.subscriptions.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					title: t("admin:subscriptions.emptySubsTitle"),
					description: t("admin:subscriptions.emptySubsDesc"),
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/admin/shops?create=1",
						className: "inline-flex min-h-[44px] items-center rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800",
						children: t("admin:subscriptions.onboardShopBtn")
					})
				}),
				subData && subData.subscriptions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "overflow-hidden rounded-2xl border border-slate-200 bg-white",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "border-b border-slate-200 px-5 py-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("admin:subscriptions.allSubsTitle")
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3.5",
										children: t("admin:subscriptions.colShop")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3.5",
										children: t("admin:subscriptions.colPlanSnapshot")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3.5",
										children: t("admin:subscriptions.colLimits")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3.5",
										children: t("admin:subscriptions.colEffectiveStatus")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3.5 text-right",
										children: t("admin:subscriptions.colExpiryRenewal")
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: subData.subscriptions.map((sub) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-4 py-3.5",
											children: [
												sub.shopId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: `/admin/shops/${sub.shopId._id}`,
													className: "font-semibold text-slate-900 hover:text-teal-700",
													children: sub.shopId.shopName
												}) : "—",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "font-mono text-xs text-slate-500",
													children: sub.shopId?.shopCode
												}),
												sub.moduleEntitlements && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "mt-1 flex flex-wrap gap-1",
													children: [sub.moduleEntitlements.activeModules.map((mod) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700",
														children: t(`admin:modules.shortNames.${mod}`)
													}, mod)), sub.moduleEntitlements.upcomingModules.map((mod) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700",
														children: [
															t(`admin:modules.shortNames.${mod}`),
															" (",
															t("admin:modules.upcomingShort"),
															")"
														]
													}, `up-${mod}`))]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-4 py-3.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "font-medium text-slate-900",
													children: sub.planId?.name ?? "Basic"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "font-mono text-xs text-slate-500 tabular-nums",
													children: [formatPaiseToInr(sub.monthlyPriceSnapshotPaise), t("admin:createShopModal.perMo")]
												}),
												sub.pricingSnapshot?.isLegacyRatePreserved && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "mt-0.5 text-[10px] font-medium text-teal-800",
													children: t("admin:subscriptions.legacyRateBadge")
												}),
												sub.pricingSnapshot && sub.pricingSnapshot.discountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "mt-0.5 text-[10px] text-emerald-700",
													children: [
														"-",
														formatPaiseToInr(sub.pricingSnapshot.discountPaise),
														t("admin:createShopModal.perMo")
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums",
											children: t("admin:subscriptions.limitsSummary", {
												cust: sub.customerLimitSnapshot,
												emp: sub.employeeLimitSnapshot
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-4 py-3.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: sub.subscriptionState.effectiveStatus }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-xs text-slate-500 tabular-nums mt-0.5",
												children: t("admin:subscriptions.daysRemaining", { days: sub.subscriptionState.daysRemaining })
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: formatIstDate(sub.subscriptionState.activeEndDate) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-slate-500",
												children: [
													t("admin:subscriptions.graceLabel"),
													" ",
													formatIstDate(sub.gracePeriodEndsAt)
												]
											})]
										})
									]
								}, sub._id))
							})]
						})
					})]
				})
			]
		})
	});
}
export { SubscriptionsPage };
