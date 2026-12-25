import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, Bt as ChevronUp, C as ShoppingBag, F as Receipt, I as ReceiptText, Mt as Circle, Rt as CircleCheck, S as ShoppingCart, Ut as ChevronDown, c as UserCheck, cn as require_react, d as Truck, f as TriangleAlert, g as Store, i as Users, jt as ClipboardList, r as Wallet, t as X, tn as ArrowRight, v as Sparkles, x as SkipForward } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { n as resolveShopOperationalModules, t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as shopApi } from "./shopApi-C2AvVoVk.js";
import { b as formatUnitTotalsSummary, g as formatQuantityWithUnit, p as formatPaiseToInr, u as formatIstDate } from "./formatters-CO7nw2SC.js";
// src/features/shop/OnboardingChecklistCard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function OnboardingChecklistCard({ onboarding }) {
	const { t } = useTranslation("shop");
	const queryClient = useQueryClient();
	const [actionError, setActionError] = (0, import_react.useState)(null);
	const dismissMutation = useMutation({
		mutationFn: () => shopApi.updateOnboarding({ dismissChecklist: true }),
		onSuccess: async () => {
			setActionError(null);
			await queryClient.invalidateQueries({ queryKey: ["shop-onboarding"] });
		},
		onError: (err) => {
			setActionError(err instanceof ApiClientError ? err.message : t("onboarding.checklist.dismissError"));
		}
	});
	const resumeMutation = useMutation({
		mutationFn: () => shopApi.updateOnboarding({ resumeChecklist: true }),
		onSuccess: async () => {
			setActionError(null);
			await queryClient.invalidateQueries({ queryKey: ["shop-onboarding"] });
		},
		onError: (err) => {
			setActionError(err instanceof ApiClientError ? err.message : t("onboarding.checklist.resumeError"));
		}
	});
	if (onboarding.isCompleted) return null;
	if (onboarding.isLegacyShopWithoutOnboarding && onboarding.isOperationalShop) return null;
	if (onboarding.isDismissed) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-2xl border border-slate-200 bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2.5 text-xs text-slate-700",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
				className: "h-4 w-4 text-teal-700 shrink-0",
				"aria-hidden": "true"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("onboarding.checklist.pausedBanner", { percent: onboarding.progressPercent }) })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				disabled: resumeMutation.isPending,
				onClick: () => resumeMutation.mutate(),
				className: "min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
				children: resumeMutation.isPending ? t("onboarding.checklist.restoring") : t("onboarding.checklist.showChecklist")
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: `/shop/setup?step=${onboarding.nextIncompleteStep ?? onboarding.currentStep}`,
				className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("onboarding.checklist.openWizard") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
					className: "h-3.5 w-3.5",
					"aria-hidden": "true"
				})]
			})]
		})]
	});
	if (!onboarding.checklistVisible) return null;
	const nextStep = onboarding.nextIncompleteStep ?? onboarding.currentStep ?? 1;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": t("onboarding.checklist.sectionAria"),
		className: "rounded-2xl border border-teal-700/25 bg-white p-5 sm:p-6 space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-mono text-xs font-semibold text-teal-700 tabular-nums",
						children: t("onboarding.checklist.progressLine", {
							completed: onboarding.completedStepsCount,
							total: onboarding.totalStepsCount,
							percent: onboarding.progressPercent
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "mt-1 text-base sm:text-lg font-bold text-slate-900",
						children: t("onboarding.checklist.finishHeading", { shopName: onboarding.shopName })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-slate-600",
						children: t("onboarding.checklist.finishSubtitle")
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: `/shop/setup?step=${nextStep}`,
						className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
							className: "h-3.5 w-3.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("onboarding.checklist.continueStepBtn", { step: nextStep }) })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: dismissMutation.isPending,
						onClick: () => dismissMutation.mutate(),
						"aria-label": t("onboarding.checklist.dismissAria"),
						title: t("onboarding.checklist.dismissTitle"),
						className: "inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "h-4 w-4",
							"aria-hidden": "true"
						})
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "h-2 w-full overflow-hidden rounded-full bg-slate-100",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-full rounded-full bg-teal-700 transition-all",
					style: { width: `${onboarding.progressPercent}%` }
				})
			}),
			actionError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-medium text-red-700",
				role: "alert",
				children: actionError
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "divide-y divide-slate-100 rounded-xl border border-slate-200",
				children: onboarding.steps.map((step) => {
					const isDone = step.status === "COMPLETED";
					const isSkipped = step.status === "SKIPPED";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: step.actionPath,
						className: "flex min-h-[56px] items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50 transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3 min-w-0",
							children: [isDone ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
								className: "h-4 w-4 text-emerald-700 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}) : isSkipped ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, {
								className: "h-4 w-4 text-slate-400 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Circle, {
								className: "h-4 w-4 text-amber-600 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: `text-sm font-semibold ${isDone ? "text-slate-600" : "text-slate-900"}`,
									children: [
										step.stepNumber,
										".",
										" ",
										t(`onboarding.wizard.stepTitles.${step.key}`, { defaultValue: step.title })
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 truncate",
									children: step.detailText
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1 text-xs font-semibold text-teal-700 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isDone ? t("onboarding.checklist.actionReview") : isSkipped ? t("onboarding.checklist.actionRevisit") : t("onboarding.checklist.actionSetup") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
								className: "h-3.5 w-3.5",
								"aria-hidden": "true"
							})]
						})]
					}, step.key);
				})
			})
		]
	});
}
// src/features/shop/ShopDashboardPage.tsx
function ShopDashboardPage() {
	const { t } = useTranslation("shop");
	const { moduleEntitlements: authModuleEntitlements } = useAuth();
	const [showMoreDetails, setShowMoreDetails] = (0, import_react.useState)(false);
	const { data, isLoading, isError, error } = useQuery({
		queryKey: ["shop-dashboard"],
		queryFn: () => shopApi.getDashboard()
	});
	const onboardingQuery = useQuery({
		queryKey: ["shop-onboarding"],
		queryFn: () => shopApi.getOnboarding(),
		enabled: Boolean(data)
	});
	const resolvedEntitlements = data?.moduleEntitlements ?? authModuleEntitlements;
	const availableModules = resolveShopOperationalModules({
		moduleEntitlements: resolvedEntitlements,
		subscriptionState: data?.subscriptionState
	});
	const canDelivery = resolvedEntitlements ? resolvedEntitlements.canUseHomeDelivery : true;
	const canPickup = resolvedEntitlements ? resolvedEntitlements.canUseStorePickup : false;
	const canPos = resolvedEntitlements ? resolvedEntitlements.canUsePos : false;
	const canSubscriptions = canDelivery || canPickup;
	const isReadOnly = Boolean(data?.subscriptionState.isReadOnly);
	const dailyOpsTarget = (() => {
		if (availableModules.length === 1) {
			const only = availableModules[0];
			if (only === "DELIVERY") return {
				to: "/shop/deliveries",
				label: t("dashboard.simplified.openDeliveryAction"),
				Icon: Truck
			};
			if (only === "PICKUP") return {
				to: "/shop/pickups",
				label: t("dashboard.simplified.openPickupAction"),
				Icon: Store
			};
			return {
				to: "/shop/pos",
				label: t("dashboard.simplified.openPosAction"),
				Icon: ShoppingCart
			};
		}
		if (availableModules.length > 1) return {
			to: "/shop/operations",
			label: t("dashboard.simplified.openOperationsAction"),
			Icon: ClipboardList
		};
		return null;
	})();
	const p4 = data?.phase4Summary;
	const p5 = data?.phase5Summary;
	const p6 = data?.phase6FinanceSummary;
	const productTotals = p4?.productTotals ?? [];
	const pickupStats = p4?.pickup;
	const showPickupProgress = Boolean(canPickup && p4 && (p4.pickupEnabled || p4.hasPickupActivity));
	const todayProgressCard = (() => {
		if (canDelivery && p4) {
			const deliveryHandled = p4.stops.delivered + p4.stops.completedWithExceptions;
			const pickupHandled = pickupStats ? pickupStats.items.collected + pickupStats.items.partiallyCollected : 0;
			return {
				to: availableModules.length > 1 ? "/shop/operations" : "/shop/deliveries",
				value: `${deliveryHandled} / ${p4.stops.total}`,
				sub: showPickupProgress && pickupStats ? t("dashboard.simplified.todayDeliveryAndPickupSub", {
					delivered: deliveryHandled,
					total: p4.stops.total,
					pickupCollected: pickupHandled,
					pickupTotal: pickupStats.items.total
				}) : t("dashboard.deliveries.todayStopsSub", {
					pending: p4.stops.pending,
					partial: p4.stops.partiallyCompleted
				})
			};
		}
		if (canPickup && pickupStats) {
			const collected = pickupStats.items.collected + pickupStats.items.partiallyCollected;
			return {
				to: "/shop/pickups",
				value: `${collected} / ${pickupStats.items.total}`,
				sub: t("dashboard.simplified.todayPickupOnlySub", {
					collected,
					pending: pickupStats.items.pending
				})
			};
		}
		if (canPos && data?.posSummary) return {
			to: "/shop/pos",
			value: data.posSummary.posEnabled ? t("dashboard.simplified.posActiveCard") : t("dashboard.simplified.posPausedCard"),
			sub: t("dashboard.simplified.posStaffSub", { staff: data.posSummary.posStaffCount })
		};
		return {
			to: "/shop/subscription",
			value: `${data?.stats.activeEmployees ?? 0}`,
			sub: t("dashboard.stats.deliveryEmployees")
		};
	})();
	const pendingWorkItems = [];
	if (data) {
		if (canDelivery && p4 && p4.stops.pending > 0) pendingWorkItems.push({
			key: "pending-stops",
			to: "/shop/deliveries",
			title: t("dashboard.simplified.pendingStopsTitle", { count: p4.stops.pending }),
			subtitle: t("dashboard.simplified.pendingStopsSub"),
			tone: "teal"
		});
		if (canPickup && pickupStats && pickupStats.items.pending > 0) pendingWorkItems.push({
			key: "pending-pickups",
			to: "/shop/pickups",
			title: t("dashboard.simplified.pendingPickupsTitle", { count: pickupStats.items.pending }),
			subtitle: t("dashboard.simplified.pendingPickupsSub"),
			tone: "teal"
		});
		if ((data.pendingCustomerRequestsCount ?? 0) > 0) pendingWorkItems.push({
			key: "pending-customer-requests",
			to: "/shop/customers?tab=requests",
			title: t("customerRequests.dashboardTitle", { count: data.pendingCustomerRequestsCount ?? 0 }),
			subtitle: t("customerRequests.dashboardSubtitle"),
			tone: "amber"
		});
		if (canDelivery && data.stats.unassignedActiveCustomers > 0) pendingWorkItems.push({
			key: "unassigned-customers",
			to: "/shop/customers?unassigned=1",
			title: t("dashboard.simplified.pendingUnassignedTitle", { count: data.stats.unassignedActiveCustomers }),
			subtitle: t("dashboard.simplified.pendingUnassignedSub"),
			tone: "amber"
		});
		if (canSubscriptions && p4 && p4.items.unresolvedRates > 0) pendingWorkItems.push({
			key: "missing-rates",
			to: "/shop/products",
			title: t("dashboard.simplified.pendingMissingRatesTitle", { count: p4.items.unresolvedRates }),
			subtitle: t("dashboard.simplified.pendingMissingRatesSub"),
			tone: "red"
		});
		if (canDelivery && p5 && p5.unassignedCoverageStopsCount > 0) pendingWorkItems.push({
			key: "uncovered-leaves",
			to: "/shop/operations/calendar",
			title: t("dashboard.simplified.pendingLeaveCoverageTitle", { count: p5.unassignedCoverageStopsCount }),
			subtitle: t("dashboard.simplified.pendingLeaveCoverageSub"),
			tone: "red"
		});
		if (p6 && p6.metrics.currentMonthUnbilledDeliveredCount > 0) pendingWorkItems.push({
			key: "unbilled-delivered",
			to: "/shop/billing",
			title: t("dashboard.simplified.pendingUnbilledTitle", { count: p6.metrics.currentMonthUnbilledDeliveredCount }),
			subtitle: t("dashboard.simplified.pendingUnbilledSub", { amount: formatPaiseToInr(p6.metrics.currentMonthUnbilledDeliveredPaise) }),
			tone: "teal"
		});
		if (p6 && p6.metrics.unmigratedOpeningBalancesCount > 0) pendingWorkItems.push({
			key: "opening-balances",
			to: "/shop/reports?tab=opening-balances",
			title: t("dashboard.simplified.pendingOpeningBalancesTitle", { count: p6.metrics.unmigratedOpeningBalancesCount }),
			subtitle: t("dashboard.simplified.pendingOpeningBalancesSub"),
			tone: "amber"
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: data?.shop.shopName ?? t("dashboard.pageTitleFallback"),
		children: [
			isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("dashboard.loadingLabel") }),
			isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
				children: error instanceof Error ? error.message : t("dashboard.loadError")
			}),
			data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					(data.subscriptionState.renewalRequired || data.subscriptionState.isReadOnly) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-2xl border p-4 text-sm flex flex-wrap items-center justify-between gap-4 ${data.subscriptionState.isReadOnly ? "border-red-200 bg-red-50 text-red-900" : "border-amber-200 bg-amber-50 text-amber-900"}`,
						role: "alert",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
								className: "h-5 w-5 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold",
								children: data.subscriptionState.effectiveStatus === "SUSPENDED" ? t("dashboard.alerts.shopSuspended") : data.subscriptionState.isReadOnly ? t("dashboard.alerts.expiredReadOnly") : data.subscriptionState.effectiveStatus === "GRACE_PERIOD" ? t("dashboard.alerts.gracePeriodActive", { days: data.subscriptionState.graceDaysRemaining }) : t("dashboard.alerts.renewalApproaching", { days: data.subscriptionState.daysRemaining })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-xs opacity-90",
								children: data.subscriptionState.reason
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/shop/subscription",
							className: "inline-flex min-h-[44px] items-center rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-900 border border-slate-200 hover:bg-slate-50 whitespace-nowrap",
							children: t("dashboard.alerts.viewSubscription")
						})]
					}),
					data.operationalAlerts && data.operationalAlerts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "space-y-2.5",
						"aria-label": t("dashboard.alerts.operationalAlertsAria"),
						children: data.operationalAlerts.map((alert, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "alert",
							className: `rounded-2xl border p-4 text-xs flex flex-wrap items-center justify-between gap-3 ${alert.severity === "danger" ? "border-red-200 bg-red-50 text-red-950" : alert.severity === "warning" ? "border-amber-200 bg-amber-50 text-amber-950" : "border-sky-200 bg-sky-50 text-sky-950"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
									className: "h-4 w-4 shrink-0 mt-0.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-sm",
									children: alert.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 opacity-90",
									children: alert.message
								})] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: alert.actionPath,
								className: "inline-flex min-h-[40px] items-center rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap",
								children: t("dashboard.alerts.resolveOrView")
							})]
						}, `${alert.code}-${idx}`))
					}),
					onboardingQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OnboardingChecklistCard, { onboarding: onboardingQuery.data }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-start justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-mono text-xs text-slate-500 tabular-nums",
									children: [
										data.shop.shopCode,
										" · ",
										data.shop.city,
										", ",
										data.shop.state
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "mt-1 text-xl font-bold text-slate-900",
									children: data.shop.shopName
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-0.5 text-xs text-slate-600 tabular-nums",
									children: [
										t("dashboard.header.ownerPlanSummary", { owner: data.shop.ownerName }),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-medium text-slate-800",
											children: [
												data.subscription?.planId?.name ?? "Basic",
												" (",
												formatPaiseToInr(data.subscription?.monthlyPriceSnapshotPaise ?? 9900),
												t("dashboard.header.perMonthSuffix"),
												")"
											]
										})
									]
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: data.subscriptionState.effectiveStatus })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap",
							"aria-label": t("dashboard.simplified.quickActionsLabel"),
							children: [
								!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/shop/customers?add=1",
									className: "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
										className: "h-4 w-4 shrink-0",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("dashboard.simplified.addCustomerAction") })]
								}),
								dailyOpsTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: dailyOpsTarget.to,
									className: "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-teal-700 bg-teal-50/70 px-4 py-2.5 text-xs font-semibold text-teal-800 hover:bg-teal-100/70 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(dailyOpsTarget.Icon, {
										className: "h-4 w-4 shrink-0",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: dailyOpsTarget.label })]
								}),
								!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/shop/payments?add=1",
									className: "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, {
										className: "h-4 w-4 shrink-0 text-teal-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("dashboard.simplified.receivePaymentAction") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/shop/billing",
									className: "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptText, {
										className: "h-4 w-4 shrink-0 text-slate-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("dashboard.simplified.monthlyBillingAction") })]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/shop/customers",
								className: "rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: t("dashboard.simplified.totalCustomersCard")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums",
										children: data.stats.activeCustomers
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-600 tabular-nums",
										children: t("dashboard.stats.activeCustomersSub", {
											paused: data.stats.pausedCustomers,
											inactive: data.stats.inactiveCustomers,
											total: data.stats.totalRegisteredCustomers
										})
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: todayProgressCard.to,
								className: "rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: t("dashboard.simplified.todayProgressCard")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-mono text-2xl font-bold text-teal-700 tabular-nums",
										children: todayProgressCard.value
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-600 tabular-nums",
										children: todayProgressCard.sub
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/shop/payments",
								className: "rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: t("dashboard.simplified.todayCollectionCard")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums",
										children: formatPaiseToInr(p6?.metrics.todayCollectedAmountPaise ?? 0)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-600 tabular-nums",
										children: t("dashboard.simplified.todayCollectionSub", {
											count: p6?.metrics.todayPaymentsCount ?? 0,
											monthTotal: formatPaiseToInr(p6?.metrics.monthCollectedAmountPaise ?? 0)
										})
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/shop/reports?tab=outstanding-dues",
								className: "rounded-2xl border border-slate-200 bg-white p-5 hover:border-teal-700/40 transition-colors",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500",
										children: t("dashboard.simplified.outstandingPaymentsCard")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `mt-2 font-mono text-2xl font-bold tabular-nums ${(p6?.metrics.totalCustomerOutstandingDuesPaise ?? 0) > 0 ? "text-red-700" : "text-slate-900"}`,
										children: formatPaiseToInr(p6?.metrics.totalCustomerOutstandingDuesPaise ?? 0)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-600 tabular-nums",
										children: t("dashboard.finance.customerDuesSub", {
											count: p6?.metrics.customersWithPendingDuesCount ?? 0,
											overdue: formatPaiseToInr(p6?.metrics.totalOverdueReceivablesPaise ?? 0)
										})
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "border-b border-slate-100 px-5 py-4 flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("dashboard.simplified.pendingWorkHeading")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600",
								children: t("dashboard.simplified.pendingWorkSubtitle")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/shop/more",
								className: "text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap",
								children: t("dashboard.simplified.allToolsLink")
							})]
						}), pendingWorkItems.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-5 py-5 flex items-center gap-3 text-sm text-slate-700",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
								className: "h-5 w-5 text-emerald-700 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold text-slate-900",
								children: t("dashboard.simplified.allCaughtUpTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("dashboard.simplified.allCaughtUpSub")
							})] })]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-slate-100",
							children: pendingWorkItems.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: item.to,
								className: "flex min-h-[60px] items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-sm font-semibold ${item.tone === "red" ? "text-red-800" : item.tone === "amber" ? "text-amber-900" : "text-slate-900"}`,
										children: item.title
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 truncate",
										children: item.subtitle
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
									className: "h-4 w-4 text-slate-400 shrink-0",
									"aria-hidden": "true"
								})]
							}, item.key))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"aria-expanded": showMoreDetails,
						onClick: () => setShowMoreDetails((prev) => !prev),
						className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
						children: [showMoreDetails ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
							className: "h-4 w-4",
							"aria-hidden": "true"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
							className: "h-4 w-4",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showMoreDetails ? t("dashboard.simplified.moreDetailsHide") : t("dashboard.simplified.moreDetailsShow") })]
					}) }),
					showMoreDetails && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/shop/employees",
										className: "flex min-h-[52px] items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-700/40",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "flex items-center gap-2 text-xs font-semibold text-slate-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, {
												className: "h-4 w-4 text-teal-700 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("dashboard.simplified.staffLink") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-xs font-bold text-slate-700 tabular-nums",
											children: data.stats.activeEmployees
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/shop/products",
										className: "flex min-h-[52px] items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-700/40",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "flex items-center gap-2 text-xs font-semibold text-slate-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingBag, {
												className: "h-4 w-4 text-teal-700 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("dashboard.simplified.productsLink") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-xs font-bold text-slate-700 tabular-nums",
											children: data.phase3Summary?.activeProductsCount ?? 0
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/shop/expenses",
										className: "flex min-h-[52px] items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-700/40",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "flex items-center gap-2 text-xs font-semibold text-slate-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, {
												className: "h-4 w-4 text-amber-700 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("dashboard.simplified.expensesLink") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
											className: "h-3.5 w-3.5 text-slate-400 shrink-0",
											"aria-hidden": "true"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/shop/more",
										className: "flex min-h-[52px] items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-700/40",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "flex items-center gap-2 text-xs font-semibold text-slate-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, {
												className: "h-4 w-4 text-slate-600 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("dashboard.simplified.allToolsLink") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
											className: "h-3.5 w-3.5 text-slate-400 shrink-0",
											"aria-hidden": "true"
										})]
									})
								]
							}),
							p6 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-base font-semibold text-slate-900",
									children: t("dashboard.finance.heading", { month: p6.month })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-xs text-slate-600",
									children: t("dashboard.finance.subtitle")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3.5 sm:grid-cols-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-medium text-slate-500",
													children: t("dashboard.finance.advanceCredits")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums",
													children: formatPaiseToInr(p6.metrics.totalCustomerAdvanceCreditsPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
													children: t("dashboard.finance.advanceCreditsSub", { count: p6.metrics.customersWithAdvanceBalanceCount })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-medium text-slate-500",
													children: t("dashboard.finance.monthBilled")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
													children: formatPaiseToInr(p6.metrics.monthBilledAmountPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
													children: t("dashboard.finance.monthBilledSub", { count: p6.metrics.monthPostedInvoicesCount })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-medium text-slate-500",
													children: t("dashboard.finance.monthCollected")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums",
													children: formatPaiseToInr(p6.metrics.monthCollectedAmountPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
													children: [
														t("dashboard.finance.cashLabel"),
														" ",
														formatPaiseToInr(p6.metrics.cashCollectedPaise),
														" ·",
														" ",
														t("dashboard.finance.upiLabel"),
														" ",
														formatPaiseToInr(p6.metrics.upiCollectedPaise)
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-3.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-medium text-slate-500",
													children: t("dashboard.finance.monthExpenses")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
													children: formatPaiseToInr(p6.metrics.monthExpensesTotalPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
													children: t("dashboard.finance.netCashLabel", { amount: formatPaiseToInr(p6.metrics.netRecordedCashMovementPaise ?? p6.metrics.simplifiedOperatingSurplusPaise) })
												})
											]
										})
									]
								})]
							}),
							canSubscriptions && p4 && (productTotals.length > 0 || data.phase3Summary) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-base font-semibold text-slate-900",
										children: t("dashboard.deliveries.quantitiesSummaryHeading")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-0.5 text-xs text-slate-600",
										children: [
											p4.todayDate,
											" ·",
											" ",
											data.phase3Summary ? `${t("dashboard.requirements.todayMorningExpected")}: ${formatUnitTotalsSummary(data.phase3Summary.todayExpectedMorningByUnit)} · ${t("dashboard.requirements.todayEveningExpected")}: ${formatUnitTotalsSummary(data.phase3Summary.todayExpectedEveningByUnit)}` : t("dashboard.deliveries.quantitiesSummarySub")
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: "/shop/requirements",
										className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, { className: "h-3.5 w-3.5 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("dashboard.requirements.dailyForecastBtn") })]
									})]
								}), productTotals.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-x-auto rounded-xl border border-slate-200",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
										className: "min-w-full divide-y divide-slate-200 text-left text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
											className: "bg-slate-50 text-slate-600",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold",
													children: t("dashboard.deliveries.colProduct")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold",
													children: t("dashboard.deliveries.colScheduled")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold",
													children: t("dashboard.deliveries.colActual")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "px-3 py-2 font-semibold text-right",
													children: t("dashboard.deliveries.colSupplyValue")
												})
											] })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-slate-100",
											children: productTotals.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 font-medium text-slate-900",
													children: row.productName
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 font-mono tabular-nums text-slate-800",
													children: formatQuantityWithUnit(showPickupProgress ? row.combinedScheduledQuantityBase : row.scheduledQuantityBase, row.baseUnit, row.displayUnit)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 font-mono font-semibold tabular-nums text-emerald-800",
													children: formatQuantityWithUnit(showPickupProgress ? row.combinedActualQuantityBase : row.deliveredQuantityBase, row.baseUnit, row.displayUnit)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 text-right font-mono font-semibold tabular-nums text-slate-900",
													children: formatPaiseToInr(row.combinedSupplyValuePaise)
												})
											] }, row.productId))
										})]
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200 bg-white p-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-900",
												children: t("dashboard.capacity.customerCapacity")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono font-semibold text-slate-900 tabular-nums",
												children: [
													data.usage.activeOrPausedCustomers,
													" /",
													" ",
													data.usage.customerLimit
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: `h-full rounded-full transition-all ${data.usage.remainingCustomerSlots === 0 ? "bg-red-600" : "bg-teal-700"}`,
												style: { width: `${Math.min(100, Math.round(data.usage.activeOrPausedCustomers / Math.max(1, data.usage.customerLimit) * 100))}%` }
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-2 text-xs text-slate-600 tabular-nums",
											children: [
												t("dashboard.capacity.slotsAvailable", { count: data.usage.remainingCustomerSlots }),
												" ",
												"·",
												" ",
												formatIstDate(data.subscriptionState.activeEndDate)
											]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200 bg-white p-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-900",
												children: t("dashboard.capacity.employeeCapacity")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono font-semibold text-slate-900 tabular-nums",
												children: [
													data.usage.activeEmployees,
													" / ",
													data.usage.employeeLimit
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: `h-full rounded-full transition-all ${data.usage.remainingEmployeeSlots === 0 ? "bg-amber-600" : "bg-sky-700"}`,
												style: { width: `${Math.min(100, Math.round(data.usage.activeEmployees / Math.max(1, data.usage.employeeLimit) * 100))}%` }
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 text-xs text-slate-600 tabular-nums",
											children: t("dashboard.capacity.slotsAvailable", { count: data.usage.remainingEmployeeSlots })
										})
									]
								})]
							})
						]
					})
				]
			})
		]
	});
}
export { ShopDashboardPage };
