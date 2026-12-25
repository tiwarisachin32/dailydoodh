import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { $ as Mail, Bt as ChevronUp, Dt as CreditCard, L as QrCode, Ot as Copy, P as RefreshCw, Rt as CircleCheck, Ut as ChevronDown, V as Phone, Wt as Check, an as ArrowDownUp, cn as require_react, f as TriangleAlert, ot as Layers, pt as History, v as Sparkles, w as ShieldCheck, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as shopApi } from "./shopApi-C2AvVoVk.js";
import { p as formatPaiseToInr, u as formatIstDate } from "./formatters-CO7nw2SC.js";
import { i as getModuleStatusBadgeTone, r as deduplicateClientModules, t as ALL_PLATFORM_MODULES } from "./moduleEntitlements-DSASNzZU.js";
// src/features/shop/ShopSubscriptionPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function getTodayIstString() {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Kolkata",
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).formatToParts(/* @__PURE__ */ new Date());
	return `${parts.find((p) => p.type === "year")?.value ?? "2026"}-${parts.find((p) => p.type === "month")?.value ?? "01"}-${parts.find((p) => p.type === "day")?.value ?? "01"}`;
}
function ShopSubscriptionPage() {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const configuratorRef = (0, import_react.useRef)(null);
	const { data, isLoading, isError, error, refetch } = useQuery({
		queryKey: ["shop-subscription"],
		queryFn: () => shopApi.getSubscription()
	});
	const [selectedPlanId, setSelectedPlanId] = (0, import_react.useState)("");
	const [selectedModules, setSelectedModules] = (0, import_react.useState)(["DELIVERY"]);
	const [modulesInitialized, setModulesInitialized] = (0, import_react.useState)(false);
	const [billingMonths, setBillingMonths] = (0, import_react.useState)(1);
	const [utrReference, setUtrReference] = (0, import_react.useState)("");
	const [paidDate, setPaidDate] = (0, import_react.useState)(getTodayIstString);
	const [notes, setNotes] = (0, import_react.useState)("");
	const [copiedUpi, setCopiedUpi] = (0, import_react.useState)(false);
	const [isStaleQuote, setIsStaleQuote] = (0, import_react.useState)(false);
	const [submitFeedback, setSubmitFeedback] = (0, import_react.useState)(null);
	const [showBreakdownAndUsage, setShowBreakdownAndUsage] = (0, import_react.useState)(false);
	const [showUpgradeConfigurator, setShowUpgradeConfigurator] = (0, import_react.useState)(false);
	const [showHistorySection, setShowHistorySection] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!data) return;
		if (!selectedPlanId || !data.availablePlans.some((p) => p._id === selectedPlanId)) {
			const fallbackId = (typeof data.subscription?.planId === "object" && data.subscription?.planId ? data.subscription.planId._id : typeof data.subscription?.planId === "string" ? data.subscription.planId : "") || data.availablePlans[0]?._id || "";
			if (fallbackId) setSelectedPlanId(fallbackId);
		}
		if (!modulesInitialized) {
			const activeMods = data.moduleEntitlements?.activeModules;
			if (activeMods && activeMods.length > 0) setSelectedModules(deduplicateClientModules(activeMods));
			setModulesInitialized(true);
		}
	}, [
		data,
		selectedPlanId,
		modulesInitialized
	]);
	const selectedPlan = data?.availablePlans.find((p) => p._id === selectedPlanId) ?? data?.availablePlans[0] ?? null;
	const selectableModulesForPlan = (0, import_react.useMemo)(() => {
		if (!selectedPlan) return ALL_PLATFORM_MODULES;
		const planAvail = selectedPlan.availableModules && selectedPlan.availableModules.length > 0 ? selectedPlan.availableModules : selectedPlan.includedModules ?? ALL_PLATFORM_MODULES;
		const currentComp = data?.moduleEntitlements ? ALL_PLATFORM_MODULES.filter((m) => data.moduleEntitlements.modules[m]?.entitled && (data.moduleEntitlements.modules[m]?.isComplimentary || data.moduleEntitlements.activeModules.includes(m))) : [];
		return deduplicateClientModules([...planAvail, ...currentComp]);
	}, [selectedPlan, data?.moduleEntitlements]);
	(0, import_react.useEffect)(() => {
		if (!selectedPlan || selectableModulesForPlan.length === 0) return;
		setSelectedModules((prev) => {
			const filtered = prev.filter((m) => selectableModulesForPlan.includes(m));
			if (filtered.length > 0) return filtered;
			const fallback = selectedPlan.includedModules?.filter((m) => selectableModulesForPlan.includes(m)) ?? [];
			return fallback.length > 0 ? fallback : [selectableModulesForPlan[0]];
		});
	}, [selectedPlan, selectableModulesForPlan]);
	const quoteQuery = useQuery({
		queryKey: [
			"shop-subscription-quote",
			selectedPlan?._id ?? "",
			selectedModules.join(","),
			billingMonths
		],
		enabled: Boolean(data) && Boolean(selectedPlan?._id) && selectedModules.length > 0 && showUpgradeConfigurator,
		queryFn: () => shopApi.quoteSubscription({
			planId: selectedPlan._id,
			selectedModules,
			billingMonths
		}),
		staleTime: 6e4
	});
	const activeQuote = quoteQuery.data ?? null;
	const totalPayablePaise = activeQuote?.totalPayablePaise ?? (selectedPlan ? selectedPlan.effectiveMonthlyPricePaise * billingMonths : 0);
	function handleSelectPlanCard(plan) {
		setSelectedPlanId(plan._id);
		setIsStaleQuote(false);
		setSubmitFeedback(null);
	}
	function handleToggleModule(mod) {
		setIsStaleQuote(false);
		setSubmitFeedback(null);
		setSelectedModules((prev) => {
			const exists = prev.includes(mod);
			if (exists && prev.length <= 1) return prev;
			return exists ? prev.filter((m) => m !== mod) : deduplicateClientModules([...prev, mod]);
		});
	}
	function getPlanChangeLabel(plan) {
		if (plan.isCurrentPlan) return t("shop:subscription.plans.currentPlanBadge");
		if (plan.requestType === "UPGRADE") return t("shop:subscription.plans.upgradeBadge");
		if (plan.requestType === "DOWNGRADE") return t("shop:subscription.plans.downgradeBadge");
		return t("shop:subscription.plans.switchBadge");
	}
	const submitPaymentMutation = useMutation({
		mutationFn: () => {
			if (!selectedPlan) throw new Error(t("shop:subscription.upiPayment.selectPlanError"));
			const key = `saas-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
			return shopApi.submitSubscriptionPayment({
				planId: selectedPlan._id,
				selectedModules,
				billingMonths,
				utrReference: utrReference.trim(),
				paidDate: paidDate.trim() || void 0,
				notes: notes.trim() || void 0,
				idempotencyKey: key,
				quotationToken: activeQuote?.quotationToken,
				expectedPricingVersion: activeQuote?.pricingVersion,
				expectedTotalPaise: activeQuote?.totalPayablePaise
			});
		},
		onSuccess: (result) => {
			setUtrReference("");
			setNotes("");
			setIsStaleQuote(false);
			setSubmitFeedback({
				type: "success",
				message: result.idempotentReplay ? t("shop:subscription.upiPayment.replaySuccess") : t("shop:subscription.upiPayment.submitSuccess")
			});
			queryClient.invalidateQueries({ queryKey: ["shop-subscription"] });
			queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] });
			queryClient.invalidateQueries({ queryKey: ["shop-subscription-quote"] });
		},
		onError: (err) => {
			if (err instanceof ApiClientError && err.code === "STALE_SUBSCRIPTION_QUOTATION") setIsStaleQuote(true);
			setSubmitFeedback({
				type: "error",
				message: err instanceof ApiClientError || err instanceof Error ? err.message : t("shop:subscription.upiPayment.submitError")
			});
		}
	});
	async function handleCopyUpiId(upiId) {
		try {
			await navigator.clipboard.writeText(upiId);
			setCopiedUpi(true);
			setTimeout(() => setCopiedUpi(false), 2e3);
		} catch {}
	}
	function handlePaymentSubmit(e) {
		e.preventDefault();
		setSubmitFeedback(null);
		submitPaymentMutation.mutate();
	}
	function handleOpenUpgradeConfigurator() {
		setShowUpgradeConfigurator(true);
		setTimeout(() => {
			configuratorRef.current?.scrollIntoView({
				behavior: "smooth",
				block: "start"
			});
		}, 60);
	}
	const customerPercent = data ? Math.min(100, Math.round(data.usage.activeOrPausedCustomers / Math.max(1, data.usage.customerLimit) * 100)) : 0;
	const employeePercent = data ? Math.min(100, Math.round(data.usage.activeEmployees / Math.max(1, data.usage.employeeLimit) * 100)) : 0;
	const isSuspended = data?.subscriptionState.effectiveStatus === "SUSPENDED";
	const pendingPaymentsCount = data?.paymentHistory.filter((p) => p.status === "PENDING_VERIFICATION").length ?? 0;
	const latestPayment = data?.paymentHistory?.[0] ?? null;
	const activeModules = data?.moduleEntitlements?.activeModules ?? ["DELIVERY"];
	const upcomingModules = data?.moduleEntitlements?.upcomingModules ?? [];
	const expiringModules = (0, import_react.useMemo)(() => {
		if (!data?.moduleEntitlements) return [];
		return activeModules.map((mod) => ({
			module: mod,
			expiresAt: data.moduleEntitlements.modules[mod]?.expiresAt ?? null
		})).filter((item) => Boolean(item.expiresAt));
	}, [activeModules, data?.moduleEntitlements]);
	const currentMonthlyAmountPaise = data?.currentPricingBreakdown?.netMonthlyPaise ?? data?.subscription?.monthlyPriceSnapshotPaise ?? 0;
	function getModuleBadgeClass(status) {
		switch (getModuleStatusBadgeTone(status)) {
			case "emerald": return "border-emerald-200 bg-emerald-50 text-emerald-800";
			case "sky": return "border-sky-200 bg-sky-50 text-sky-800";
			case "amber": return "border-amber-200 bg-amber-50 text-amber-800";
			case "red": return "border-red-200 bg-red-50 text-red-800";
			default: return "border-slate-200 bg-slate-100 text-slate-600";
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("shop:subscription.pageTitle"),
		children: [
			isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:subscription.loadingLabel") }),
			isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: error instanceof Error ? error.message : t("shop:subscription.loadError") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => void refetch(),
					className: "min-h-[36px] rounded-xl border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer",
					children: t("common:actions.retry")
				})]
			}),
			data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-5xl space-y-5",
				children: [
					(data.subscriptionState.renewalRequired || data.subscriptionState.isReadOnly) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-2xl border p-4 text-sm flex items-start gap-3 ${data.subscriptionState.isReadOnly ? "border-red-200 bg-red-50 text-red-900" : "border-amber-200 bg-amber-50 text-amber-950"}`,
						role: "alert",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
							className: "h-5 w-5 shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: data.subscriptionState.effectiveStatus === "SUSPENDED" ? t("shop:subscription.banners.suspendedTitle") : data.subscriptionState.effectiveStatus === "EXPIRED" ? t("shop:subscription.banners.expiredTitle") : data.subscriptionState.effectiveStatus === "GRACE_PERIOD" ? t("shop:subscription.banners.graceTitle", { days: data.subscriptionState.graceDaysRemaining }) : t("shop:subscription.banners.renewalTitle", { days: data.subscriptionState.daysRemaining })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs opacity-90",
							children: data.subscriptionState.effectiveStatus === "EXPIRED" ? t("shop:subscription.banners.expiredHint") : data.subscriptionState.reason
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-500",
								children: t("shop:subscription.overview.currentPlanLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1 flex flex-wrap items-center gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-xl font-bold text-slate-900",
									children: t("shop:subscription.overview.planHeading", { name: data.subscription?.planId?.name ?? "Basic" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: data.subscriptionState.effectiveStatus })]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleOpenUpgradeConfigurator,
								disabled: isSuspended,
								className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownUp, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscription.overview.upgradeOrRenewBtn") })]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-100 bg-slate-50/70 p-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-xs font-medium text-slate-500",
										children: t("shop:subscription.overview.includedModulesLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
										className: "mt-1.5 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex flex-wrap gap-1.5",
												children: activeModules.map((mod) => {
													const isComp = data.moduleEntitlements?.modules[mod]?.isComplimentary;
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: `inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${isComp ? "border-indigo-200 bg-indigo-50 text-indigo-800" : "border-teal-700/25 bg-white text-slate-800"}`,
														children: [isComp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
															className: "h-3 w-3",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`shop:modules.names.${mod}`) })]
													}, mod);
												})
											}),
											upcomingModules.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-medium text-sky-800",
												children: t("shop:subscription.overview.scheduledModulesNote", {
													modules: upcomingModules.map((m) => t(`shop:modules.names.${m}`)).join(", "),
													date: formatIstDate(data.moduleEntitlements?.modules[upcomingModules[0]]?.upcomingEntitlement?.effectiveFrom ?? data.subscriptionState.activeEndDate)
												})
											}),
											expiringModules.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-medium text-amber-800",
												children: t("shop:subscription.overview.endingModulesNote", {
													modules: expiringModules.map((item) => t(`shop:modules.names.${item.module}`)).join(", "),
													date: formatIstDate(expiringModules[0].expiresAt)
												})
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-100 bg-slate-50/70 p-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-xs font-medium text-slate-500",
										children: t("shop:subscription.overview.monthlyAmountLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
										className: "mt-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums",
										children: [formatPaiseToInr(currentMonthlyAmountPaise), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-xs font-normal text-slate-500",
											children: [" ", t("shop:subscription.overview.perMonth")]
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-100 bg-slate-50/70 p-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-xs font-medium text-slate-500",
										children: t("shop:subscription.overview.renewalDateLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-1.5 font-mono text-base font-semibold text-slate-900 tabular-nums",
										children: formatIstDate(data.subscriptionState.activeEndDate)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-100 bg-slate-50/70 p-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-xs font-medium text-slate-500",
										children: t("shop:subscription.overview.paymentStatusLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-1.5 text-xs font-semibold text-slate-900",
										children: pendingPaymentsCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-900",
											children: t("shop:subscription.overview.pendingPaymentsCount", { count: pendingPaymentsCount })
										}) : latestPayment ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: latestPayment.status }) : data.subscriptionState.effectiveStatus === "TRIAL" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-sky-700",
											children: t("shop:subscription.overview.freeTrialStatus")
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-600",
											children: t("shop:subscription.overview.noPendingPayments")
										})
									})]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-expanded": showBreakdownAndUsage,
							onClick: () => setShowBreakdownAndUsage((v) => !v),
							className: "flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: t("shop:subscription.sections.breakdownUsageTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: t("shop:subscription.sections.breakdownUsageSubtitle")
							})] }), showBreakdownAndUsage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-4 w-4 text-slate-500 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 text-slate-500 shrink-0" })]
						}), showBreakdownAndUsage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "border-t border-slate-100 p-5 sm:p-6 space-y-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-6 lg:grid-cols-12",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "lg:col-span-6 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
											className: "text-xs font-semibold uppercase tracking-wide text-slate-500",
											children: t("shop:subscription.sections.currentPricingDetails")
										}),
										data.currentPricingBreakdown && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs",
											children: [
												data.currentPricingBreakdown.moduleCharges.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-slate-700",
														children: [t(`shop:modules.names.${line.module}`), line.isComplimentary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-800",
															children: t("shop:subscription.modules.complimentaryBadge")
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono font-semibold text-slate-900 tabular-nums",
														children: formatPaiseToInr(line.chargedPaise)
													})]
												}, `curr-${line.module}`)),
												data.currentPricingBreakdown.discountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2 text-emerald-700 font-medium",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: data.currentPricingBreakdown.discountLabel || t("shop:subscription.quote.bundleDiscount") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono tabular-nums",
														children: ["-", formatPaiseToInr(data.currentPricingBreakdown.discountPaise)]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2 border-t border-slate-200 pt-2 font-semibold text-slate-900",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscription.quote.netMonthlyLabel") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono tabular-nums",
														children: formatPaiseToInr(currentMonthlyAmountPaise)
													})]
												}),
												data.currentPricingBreakdown.isLegacyRatePreserved && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-medium text-teal-800",
													children: t("shop:subscription.plans.preservedRateNote", { rate: formatPaiseToInr(data.currentPricingBreakdown.listMonthlyPaise) })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
											className: "grid grid-cols-3 gap-3 rounded-xl border border-slate-200 p-3.5 text-xs",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-slate-500",
													children: t("shop:subscription.overview.trialStarted")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
													className: "mt-1 font-mono font-semibold text-slate-900 tabular-nums",
													children: formatIstDate(data.subscription?.trialStartedAt)
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-slate-500",
													children: data.subscriptionState.effectiveStatus === "ACTIVE" || data.subscription?.currentPeriodEnd ? t("shop:subscription.overview.currentPeriodEnds") : t("shop:subscription.overview.trialEnds")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
													className: "mt-1 font-mono font-semibold text-slate-900 tabular-nums",
													children: formatIstDate(data.subscriptionState.activeEndDate)
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-slate-500",
													children: t("shop:subscription.overview.gracePeriodEnds")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
													className: "mt-1 font-mono font-semibold text-slate-900 tabular-nums",
													children: formatIstDate(data.subscriptionState.gracePeriodEndsAt)
												})] })
											]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "lg:col-span-6 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
											className: "text-xs font-semibold uppercase tracking-wide text-slate-500",
											children: t("shop:subscription.capacity.heading")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-4 space-y-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-600",
														children: t("shop:subscription.capacity.customersLabel")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono font-bold text-slate-900 tabular-nums",
														children: [
															data.usage.activeOrPausedCustomers,
															" /",
															" ",
															data.usage.customerLimit
														]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "h-2 w-full overflow-hidden rounded-full bg-slate-200",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: `h-full transition-all ${data.usage.isOverCustomerLimit ? "bg-red-600" : customerPercent >= 90 ? "bg-amber-600" : "bg-teal-700"}`,
														style: { width: `${customerPercent}%` }
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-slate-500",
													children: data.usage.isOverCustomerLimit ? t("shop:subscription.capacity.overCustomerLimit") : t("shop:subscription.capacity.remainingCustomers", { count: data.usage.remainingCustomerSlots })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl bg-slate-50 p-4 space-y-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-600",
														children: t("shop:subscription.capacity.employeesLabel")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono font-bold text-slate-900 tabular-nums",
														children: [
															data.usage.activeEmployees,
															" / ",
															data.usage.employeeLimit
														]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "h-2 w-full overflow-hidden rounded-full bg-slate-200",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: `h-full transition-all ${data.usage.isOverEmployeeLimit ? "bg-red-600" : employeePercent >= 90 ? "bg-amber-600" : "bg-teal-700"}`,
														style: { width: `${employeePercent}%` }
													})
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-slate-500",
													children: data.usage.isOverEmployeeLimit ? t("shop:subscription.capacity.overEmployeeLimit") : t("shop:subscription.capacity.remainingEmployees", { count: data.usage.remainingEmployeeSlots })
												})
											]
										})
									]
								})]
							}), data.moduleEntitlements && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3 border-t border-slate-100 pt-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, {
												className: "h-4 w-4 text-teal-700",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
												className: "text-sm font-semibold text-slate-900",
												children: t("shop:subscription.modules.heading")
											})]
										}), data.moduleEntitlements.isLegacyDefault && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600",
											children: t("shop:subscription.modules.legacyDefaultBadge")
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-1 gap-3.5 md:grid-cols-3",
										children: ALL_PLATFORM_MODULES.map((mod) => {
											const modState = data.moduleEntitlements.modules[mod];
											const runtimeStatus = modState.entitlementStatus;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: `rounded-xl border p-4 space-y-2 ${modState.entitled ? "border-teal-700/25 bg-teal-50/20" : "border-slate-200 bg-slate-50/70"}`,
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-sm font-semibold text-slate-900",
															children: t(`shop:modules.names.${mod}`)
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `rounded-md border px-2 py-0.5 text-[11px] font-semibold ${getModuleBadgeClass(runtimeStatus)}`,
															children: t(`shop:modules.statuses.${runtimeStatus}`)
														})]
													}),
													modState.isComplimentary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
															className: "h-3 w-3",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscription.modules.complimentaryBadge") })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
														className: "space-y-1 text-xs text-slate-600",
														children: [
															modState.source && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between gap-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: t("shop:subscription.modules.sourceLabel") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
																	className: "font-medium text-slate-800",
																	children: t(`shop:modules.sources.${modState.source}`, { defaultValue: modState.source })
																})]
															}),
															modState.effectiveFrom && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between gap-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: t("shop:subscription.modules.effectiveFromLabel") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
																	className: "font-mono text-slate-800 tabular-nums",
																	children: formatIstDate(modState.effectiveFrom)
																})]
															}),
															modState.expiresAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between gap-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: t("shop:subscription.modules.expiresAtLabel") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
																	className: "font-mono text-slate-800 tabular-nums",
																	children: formatIstDate(modState.expiresAt)
																})]
															})
														]
													}),
													modState.upcomingEntitlement && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] text-sky-900",
														children: t("shop:subscription.modules.upcomingNotice", { date: formatIstDate(modState.upcomingEntitlement.effectiveFrom) })
													}),
													modState.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-[11px] text-slate-600",
														children: modState.reason
													}),
													!modState.entitled && modState.blockingReason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900",
														children: modState.blockingReason
													})
												]
											}, mod);
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600",
										children: t("shop:subscription.modules.continuityNote")
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						ref: configuratorRef,
						className: "rounded-2xl border border-slate-200 bg-white overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-expanded": showUpgradeConfigurator,
							onClick: () => setShowUpgradeConfigurator((v) => !v),
							className: "flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: t("shop:subscription.plans.heading")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: t("shop:subscription.plans.subtitle")
							})] }), showUpgradeConfigurator ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-4 w-4 text-slate-500 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 text-slate-500 shrink-0" })]
						}), showUpgradeConfigurator && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "border-t border-slate-100 p-5 sm:p-6 space-y-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-semibold text-slate-700",
										children: t("shop:subscription.quote.stepSelectPlanAndModules")
									}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											htmlFor: "billing-months",
											className: "text-xs font-medium text-slate-600",
											children: t("shop:subscription.plans.durationLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											id: "billing-months",
											value: billingMonths,
											onChange: (e) => {
												setBillingMonths(Number(e.target.value));
												setIsStaleQuote(false);
											},
											className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: 1,
													children: t("shop:subscription.plans.monthsOption", { count: 1 })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: 3,
													children: t("shop:subscription.plans.monthsOption", { count: 3 })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: 6,
													children: t("shop:subscription.plans.monthsOption", { count: 6 })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: 12,
													children: t("shop:subscription.plans.monthsOption", { count: 12 })
												})
											]
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-1 gap-4 md:grid-cols-3",
									children: data.availablePlans.map((plan) => {
										const isSelected = selectedPlan?._id === plan._id;
										const hasDowngradeUsageWarning = !plan.isCurrentPlan && (plan.wouldExceedCustomers || plan.wouldExceedEmployees);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => handleSelectPlanCard(plan),
											className: `text-left rounded-2xl border p-4 transition-colors cursor-pointer flex flex-col justify-between ${isSelected ? "border-teal-700 bg-teal-50/40 ring-2 ring-teal-700/20" : "border-slate-200 bg-white hover:border-slate-300"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
														className: "font-bold text-slate-900",
														children: plan.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `text-xs font-semibold ${plan.isCurrentPlan ? "text-teal-700" : plan.requestType === "UPGRADE" ? "text-sky-700" : "text-slate-600"}`,
														children: getPlanChangeLabel(plan)
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-2 font-mono text-xl font-bold text-slate-900 tabular-nums",
													children: [formatPaiseToInr(plan.effectiveMonthlyPricePaise), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-xs font-normal text-slate-500",
														children: [" ", t("shop:subscription.plans.perMoShort")]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-700 tabular-nums",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
														t("shop:subscription.plans.customersQuotaLabel"),
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-semibold",
															children: plan.maxCustomers.toLocaleString("en-IN")
														})
													] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
														t("shop:subscription.plans.employeesQuotaLabel"),
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-semibold",
															children: plan.maxEmployees
														})
													] })]
												}),
												hasDowngradeUsageWarning && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-2.5 rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900",
													children: t("shop:subscription.plans.downgradeWarning")
												})
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "mt-4 pt-2 text-xs font-semibold text-teal-800",
												children: isSelected ? t("shop:subscription.plans.selectedForPayment") : t("shop:subscription.plans.selectPlan")
											})]
										}, plan._id);
									})
								}),
								selectedPlan && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
										className: "text-xs font-semibold text-slate-800",
										children: t("shop:subscription.quote.selectModulesHeading")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500 mt-0.5",
										children: t("shop:subscription.quote.selectModulesHint")
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-1 gap-2.5 sm:grid-cols-3",
										children: ALL_PLATFORM_MODULES.map((mod) => {
											const allowedOnPlan = selectableModulesForPlan.includes(mod);
											const checked = selectedModules.includes(mod);
											const isLast = checked && selectedModules.length <= 1;
											const isComp = data.moduleEntitlements?.modules[mod]?.entitled && data.moduleEntitlements?.modules[mod]?.isComplimentary;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: `flex items-start gap-2.5 rounded-xl border p-3 text-xs transition-colors ${!allowedOnPlan ? "border-slate-200 bg-slate-100/70 opacity-60 cursor-not-allowed" : checked ? "border-teal-700 bg-white cursor-pointer" : "border-slate-200 bg-white hover:border-slate-300 cursor-pointer"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked,
													disabled: !allowedOnPlan || isLast,
													onChange: () => handleToggleModule(mod),
													className: "mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "font-semibold text-slate-900",
														children: t(`shop:modules.names.${mod}`)
													}), isComp && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "mt-1 inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-800",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-2.5 w-2.5" }), t("shop:subscription.modules.complimentaryBadge")]
													})]
												})]
											}, `sel-${mod}`);
										})
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-teal-700/25 bg-teal-50/30 p-4 space-y-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
											className: "text-sm font-semibold text-slate-900",
											children: t("shop:subscription.quote.previewTitle")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => {
												setIsStaleQuote(false);
												quoteQuery.refetch();
											},
											disabled: quoteQuery.isFetching,
											className: "inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `h-3.5 w-3.5 ${quoteQuery.isFetching ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscription.quote.refreshBtn") })]
										})]
									}), quoteQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-600",
										children: t("shop:subscription.quote.calculating")
									}) : quoteQuery.isError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
										children: quoteQuery.error instanceof Error ? quoteQuery.error.message : t("shop:subscription.quote.loadError")
									}) : activeQuote ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2.5 text-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5",
												children: [
													activeQuote.moduleCharges.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-slate-700",
															children: [t(`shop:modules.names.${line.module}`), line.isComplimentary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "ml-1.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800",
																children: t("shop:subscription.modules.complimentaryBadge")
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono font-semibold text-slate-900 tabular-nums",
															children: line.configured === false ? t("shop:subscription.quote.unconfiguredShort") : formatPaiseToInr(line.chargedPaise)
														})]
													}, `line-${line.module}`)),
													activeQuote.discountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-2 text-emerald-700 font-medium",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeQuote.discountLabel || t("shop:subscription.quote.bundleDiscount") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-mono tabular-nums",
															children: ["-", formatPaiseToInr(activeQuote.discountPaise)]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-2 border-t border-slate-100 pt-2 font-semibold text-slate-900",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscription.quote.netMonthlyLabel") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono tabular-nums",
															children: formatPaiseToInr(activeQuote.netMonthlyPaise)
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-2 font-bold text-teal-900 text-sm",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscription.quote.totalPayableLabel", { months: activeQuote.billingMonths }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono tabular-nums",
															children: formatPaiseToInr(activeQuote.totalPayablePaise)
														})]
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-1 gap-2 sm:grid-cols-2 text-[11px] text-slate-600",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
													t("shop:subscription.quote.effectiveDateLabel"),
													":",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono font-semibold text-slate-800",
														children: formatIstDate(activeQuote.effectiveDate)
													})
												] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "sm:text-right",
													children: [
														t("shop:subscription.quote.nextRenewalLabel"),
														":",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono font-semibold text-slate-800",
															children: formatIstDate(activeQuote.nextRenewalDate)
														})
													]
												})]
											}),
											activeQuote.isLegacyRatePreserved && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-[11px] font-medium text-teal-900",
												children: t("shop:subscription.plans.preservedRateNote", { rate: formatPaiseToInr(activeQuote.listMonthlyPaise) })
											}),
											activeQuote.midCycleUpgrade.isMidCycle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] text-sky-900",
												children: t("shop:subscription.quote.midCycleNotice")
											}),
											!activeQuote.isSelfServePurchasable && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950",
												children: t("shop:subscription.quote.unconfiguredModuleNotice", { modules: activeQuote.unconfiguredModules.map((m) => t(`shop:modules.names.${m}`)).join(", ") })
											})
										]
									}) : null]
								}),
								!isSuspended && data.platformUpi.isConfigured && selectedPlan && activeQuote?.isSelfServePurchasable ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-6 border-t border-slate-200 pt-5 lg:grid-cols-12",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "lg:col-span-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, {
													className: "h-4 w-4 text-teal-700",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "text-sm font-semibold text-slate-900",
													children: t("shop:subscription.upiPayment.payViaPlatformUpi")
												})]
											}),
											data.platformUpi.qrDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex justify-center rounded-xl border border-slate-200 bg-white p-3",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
													src: data.platformUpi.qrDataUrl,
													alt: t("shop:subscription.upiPayment.qrAlt"),
													className: "h-44 w-44 object-contain"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2 text-xs",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between gap-2 rounded-xl bg-white p-3 border border-slate-200",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "min-w-0",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-slate-500",
																children: t("shop:subscription.upiPayment.platformUpiIdLabel")
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "font-mono font-semibold text-slate-900 truncate",
																children: data.platformUpi.upiId
															})]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => data.platformUpi.upiId && handleCopyUpiId(data.platformUpi.upiId),
															className: "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0",
															children: copiedUpi ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5 text-emerald-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscription.upiPayment.copiedBtn") })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscription.upiPayment.copyBtn") })] })
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between rounded-xl bg-white p-3 border border-slate-200",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-slate-500",
															children: t("shop:subscription.upiPayment.payeeNameLabel")
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-semibold text-slate-900",
															children: data.platformUpi.payeeName
														})]
													}),
													data.platformUpi.upiPaymentUri && data.platformUpi.upiPaymentUri.startsWith("upi://pay?") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
														href: data.platformUpi.upiPaymentUri,
														className: "flex min-h-[40px] w-full items-center justify-center rounded-xl border border-teal-700 bg-white px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50",
														children: t("shop:subscription.upiPayment.openUpiAppBtn")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between rounded-xl bg-teal-50 p-3 border border-teal-200",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-medium text-teal-900",
															children: t("shop:subscription.upiPayment.exactAmountLabel", {
																months: billingMonths,
																plan: selectedPlan.name
															})
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono text-base font-bold text-teal-900 tabular-nums",
															children: formatPaiseToInr(totalPayablePaise)
														})]
													}),
													data.platformUpi.instructions && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-slate-600 leading-relaxed",
														children: data.platformUpi.instructions
													})
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
										onSubmit: handlePaymentSubmit,
										className: "lg:col-span-7 space-y-4",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreditCard, {
													className: "h-4 w-4 text-teal-700",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "text-sm font-semibold text-slate-900",
													children: t("shop:subscription.upiPayment.submitUtrHeading")
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-600",
												children: [
													t("shop:subscription.upiPayment.submitUtrIntroPrefix"),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-semibold text-slate-900",
														children: formatPaiseToInr(totalPayablePaise)
													}),
													t("shop:subscription.upiPayment.submitUtrIntroSuffix")
												]
											}),
											submitFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: `rounded-xl border p-3 text-xs flex flex-wrap items-start justify-between gap-2 ${submitFeedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`,
												role: "status",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-start gap-2",
													children: [submitFeedback.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 shrink-0 mt-0.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: submitFeedback.message })]
												}), isStaleQuote && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => {
														setIsStaleQuote(false);
														setSubmitFeedback(null);
														quoteQuery.refetch();
													},
													className: "inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-800 hover:bg-red-50 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3 w-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscription.quote.refreshBtn") })]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													htmlFor: "saas-utr-input",
													className: "block text-xs font-medium text-slate-700 mb-1",
													children: t("shop:subscription.upiPayment.utrInputLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													id: "saas-utr-input",
													type: "text",
													required: true,
													minLength: 8,
													maxLength: 64,
													value: utrReference,
													onChange: (e) => setUtrReference(e.target.value),
													placeholder: t("shop:subscription.upiPayment.utrPlaceholder"),
													className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono uppercase focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													htmlFor: "saas-paid-date",
													className: "block text-xs font-medium text-slate-700 mb-1",
													children: t("shop:subscription.upiPayment.paidDateLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													id: "saas-paid-date",
													type: "date",
													value: paidDate,
													onChange: (e) => setPaidDate(e.target.value),
													className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
												})] })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												htmlFor: "saas-payment-notes",
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:subscription.upiPayment.notesLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												id: "saas-payment-notes",
												type: "text",
												maxLength: 300,
												value: notes,
												onChange: (e) => setNotes(e.target.value),
												placeholder: t("shop:subscription.upiPayment.notesPlaceholder"),
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-3 pt-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1.5 text-xs text-slate-500",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-4 w-4 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscription.upiPayment.verificationNote") })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "submit",
													disabled: submitPaymentMutation.isPending || quoteQuery.isLoading || utrReference.trim().length < 8,
													className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
													children: submitPaymentMutation.isPending ? t("common:actions.submitting") : t("shop:subscription.upiPayment.submitBtn")
												})]
											})
										]
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-950",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold",
											children: isSuspended ? t("shop:subscription.upiPayment.suspendedContactTitle") : t("shop:subscription.upiPayment.supportRenewalTitle")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 opacity-90",
											children: isSuspended ? t("shop:subscription.upiPayment.suspendedContactBody") : t("shop:subscription.upiPayment.supportRenewalBody")
										}),
										(data.supportContact.email || data.supportContact.mobile) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-2.5 flex flex-wrap gap-4 font-medium",
											children: [data.supportContact.mobile && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: data.supportContact.mobile })]
											}), data.supportContact.email && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: data.supportContact.email })]
											})]
										})
									]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-expanded": showHistorySection,
							onClick: () => setShowHistorySection((v) => !v),
							className: "flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: t("shop:subscription.sections.historyTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: t("shop:subscription.sections.historySubtitle", {
									payments: data.paymentHistory.length,
									events: data.subscriptionHistory.length
								})
							})] }), showHistorySection ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-4 w-4 text-slate-500 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 text-slate-500 shrink-0" })]
						}), showHistorySection && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "border-t border-slate-100 p-5 sm:p-6 grid grid-cols-1 gap-6 lg:grid-cols-12",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "lg:col-span-7",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
									className: "text-sm font-semibold text-slate-900 mb-3",
									children: t("shop:subscription.history.paymentHistoryHeading")
								}), data.paymentHistory.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-slate-500",
									children: t("shop:subscription.history.noPayments")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "overflow-x-auto",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
										className: "w-full text-left text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
											className: "border-b border-slate-200 text-slate-500",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 pr-3 font-semibold",
													children: t("shop:subscription.history.colDateUtr")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 pr-3 font-semibold",
													children: t("shop:subscription.history.colPlan")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 pr-3 font-semibold text-right",
													children: t("shop:subscription.history.colAmount")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
													className: "py-2 font-semibold text-right",
													children: t("shop:subscription.history.colStatus")
												})
											] })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
											className: "divide-y divide-slate-100",
											children: data.paymentHistory.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "py-2.5 pr-3",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "font-mono font-semibold text-slate-900",
															children: p.utrReference
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-slate-500 font-mono",
															children: formatIstDate(p.submittedAt)
														}),
														p.rejectionReason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "mt-1 text-red-700",
															children: t("shop:subscription.history.rejectionReason", { reason: p.rejectionReason })
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "py-2.5 pr-3",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
															className: "font-medium text-slate-900",
															children: [
																p.planNameSnapshot,
																" (",
																t("shop:subscription.history.monthsShort", { count: p.billingMonths }),
																")"
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "text-slate-500",
															children: p.requestType.replaceAll("_", " ")
														}),
														p.selectedModules && p.selectedModules.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "mt-1 flex flex-wrap gap-1",
															children: p.selectedModules.map((mod) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-700",
																children: t(`shop:modules.names.${mod}`)
															}, `${p._id}-${mod}`))
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2.5 pr-3 text-right font-mono font-semibold text-slate-900 tabular-nums",
													children: formatPaiseToInr(p.amountPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2.5 text-right",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: p.status })
												})
											] }, p._id))
										})]
									})
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "lg:col-span-5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 mb-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, {
										className: "h-4 w-4 text-teal-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
										className: "text-sm font-semibold text-slate-900",
										children: t("shop:subscription.history.lifecycleHeading")
									})]
								}), data.subscriptionHistory.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-slate-500",
									children: t("shop:subscription.history.noEvents")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "divide-y divide-slate-100 text-xs",
									children: data.subscriptionHistory.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "py-2.5 space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-slate-900",
													children: item.eventType.replaceAll("_", " ")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-slate-500 tabular-nums",
													children: formatIstDate(item.createdAt)
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-600",
												children: t("shop:subscription.history.snapshotSummary", {
													plan: item.planNameSnapshot,
													price: formatPaiseToInr(item.monthlyPriceSnapshotPaise),
													cust: item.customerLimitSnapshot,
													emp: item.employeeLimitSnapshot
												})
											}),
											item.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-500",
												children: item.reason
											})
										]
									}, item._id))
								})]
							})]
						})]
					})
				]
			})
		]
	});
}
export { ShopSubscriptionPage };
