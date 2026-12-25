import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, C as ShoppingBag, Dt as CreditCard, G as Paintbrush, M as RotateCcw, N as Repeat, Ot as Copy, Q as MapPin, Rt as CircleCheck, Wt as Check, Yt as CalendarOff, c as UserCheck, cn as require_react, f as TriangleAlert, g as Store, i as Users, nn as ArrowLeft, tn as ArrowRight, tt as Lock, v as Sparkles, x as SkipForward, yt as FileSpreadsheet, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { c as useNavigate, n as Link, u as useSearchParams } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as productApi } from "./productApi-WAOosDww.js";
import { n as routeApi, t as shopEmployeeApi } from "./shopEmployeeApi-CTuiSdWQ.js";
import { t as shopApi } from "./shopApi-C2AvVoVk.js";
import { C as getTodayIstIsoDate, f as formatMobileDisplay, h as formatPricingUnitLabel, p as formatPaiseToInr, u as formatIstDate } from "./formatters-CO7nw2SC.js";
import { s as getDefaultPermissionsForEntitledModules } from "./employeePermissions-BXblGiIa.js";
import { t as CustomerCsvImportModal } from "./CustomerCsvImportModal-eWNfNVp4.js";
import { t as CustomerFormModal } from "./CustomerFormModal-W9Tk22XQ.js";
import { t as DocumentBrandingSection } from "./DocumentBrandingSection-Tzsy3lr8.js";
import { t as ProductFormModal } from "./ProductFormModal-C72Q3QLv.js";
import { t as SubscriptionFormModal } from "./SubscriptionFormModal-CWYVJuG8.js";
// src/features/shop/ShopOnboardingWizardPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function getStepIcon(key) {
	switch (key) {
		case "SHOP_PROFILE": return Store;
		case "SUBSCRIPTION_REVIEW": return CreditCard;
		case "MILK_PRODUCTS": return ShoppingBag;
		case "TEAM_AND_ROUTES": return UserCheck;
		case "CUSTOMERS": return Users;
		case "MILK_SUBSCRIPTIONS": return Repeat;
		case "BRANDING_AND_LAUNCH": return Sparkles;
	}
}
function ShopOnboardingWizardPage() {
	const { t } = useTranslation(["shop", "common"]);
	const { subscriptionState, refreshSession } = useAuth();
	const isReadOnly = Boolean(subscriptionState?.isReadOnly);
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [searchParams, setSearchParams] = useSearchParams();
	function stepStatusLabel(status) {
		return t(`shop:onboarding.wizard.stepStatus.${status}`);
	}
	function shiftLabel(shift) {
		if (shift === "MORNING") return t("shop:onboarding.wizard.step4.shiftMorning");
		if (shift === "EVENING") return t("shop:onboarding.wizard.step4.shiftEvening");
		if (shift === "BOTH") return t("shop:onboarding.wizard.step4.shiftBoth");
		return shift;
	}
	const onboardingQuery = useQuery({
		queryKey: ["shop-onboarding"],
		queryFn: () => shopApi.getOnboarding()
	});
	const profileQuery = useQuery({
		queryKey: ["shop-profile"],
		queryFn: () => shopApi.getProfile()
	});
	const productsQuery = useQuery({
		queryKey: ["products", "onboarding-wizard"],
		queryFn: () => productApi.list({
			status: "ACTIVE",
			limit: 100
		})
	});
	const employeesQuery = useQuery({
		queryKey: ["shop-employees", "onboarding-wizard"],
		queryFn: () => shopEmployeeApi.list({
			status: "ACTIVE",
			limit: 100
		})
	});
	const routesQuery = useQuery({
		queryKey: ["shop-routes", "ACTIVE"],
		queryFn: () => routeApi.list("ACTIVE")
	});
	const onboarding = onboardingQuery.data;
	const stepParam = Number(searchParams.get("step"));
	const [activeStep, setActiveStep] = (0, import_react.useState)(1);
	const [initializedStep, setInitializedStep] = (0, import_react.useState)(false);
	const [profileDraft, setProfileDraft] = (0, import_react.useState)({
		shopName: "",
		ownerName: "",
		mobile: "",
		whatsappNumber: "",
		address: "",
		locality: "",
		city: "",
		state: "",
		postalCode: "",
		businessOpeningTime: "05:30",
		businessClosingTime: "21:00",
		morningDeliveryEnabled: true,
		eveningDeliveryEnabled: true,
		morningDeliveryStartTime: "06:00",
		eveningDeliveryStartTime: "17:00"
	});
	const [profileHydrated, setProfileHydrated] = (0, import_react.useState)(false);
	const [routeForm, setRouteForm] = (0, import_react.useState)({
		routeName: "",
		locality: ""
	});
	const [employeeForm, setEmployeeForm] = (0, import_react.useState)({
		fullName: "",
		mobile: "",
		preferredShift: "MORNING"
	});
	const [createdCredentials, setCreatedCredentials] = (0, import_react.useState)(null);
	const [copiedCreds, setCopiedCreds] = (0, import_react.useState)(false);
	const [productModalOpen, setProductModalOpen] = (0, import_react.useState)(false);
	const [customerModalOpen, setCustomerModalOpen] = (0, import_react.useState)(false);
	const [csvImportOpen, setCsvImportOpen] = (0, import_react.useState)(false);
	const [subscriptionCustomerId, setSubscriptionCustomerId] = (0, import_react.useState)("");
	const [subscriptionModalOpen, setSubscriptionModalOpen] = (0, import_react.useState)(false);
	const [showBrandingEditor, setShowBrandingEditor] = (0, import_react.useState)(false);
	const [banner, setBanner] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (Number.isInteger(stepParam) && stepParam >= 1 && stepParam <= 7) {
			setActiveStep(stepParam);
			setInitializedStep(true);
			return;
		}
		if (onboarding && !initializedStep) {
			setActiveStep(onboarding.nextIncompleteStep ?? onboarding.currentStep ?? 1);
			setInitializedStep(true);
		}
	}, [
		onboarding,
		stepParam,
		initializedStep
	]);
	(0, import_react.useEffect)(() => {
		if (profileQuery.data?.shop && !profileHydrated) {
			const s = profileQuery.data.shop;
			setProfileDraft({
				shopName: s.shopName ?? "",
				ownerName: s.ownerName ?? "",
				mobile: s.mobile ?? "",
				whatsappNumber: s.whatsappNumber ?? "",
				address: s.address ?? "",
				locality: s.locality ?? "",
				city: s.city ?? "",
				state: s.state ?? "",
				postalCode: s.postalCode ?? "",
				businessOpeningTime: s.businessOpeningTime ?? "05:30",
				businessClosingTime: s.businessClosingTime ?? "21:00",
				morningDeliveryEnabled: s.morningDeliveryEnabled ?? true,
				eveningDeliveryEnabled: s.eveningDeliveryEnabled ?? true,
				morningDeliveryStartTime: s.morningDeliveryStartTime ?? "06:00",
				eveningDeliveryStartTime: s.eveningDeliveryStartTime ?? "17:00"
			});
			setProfileHydrated(true);
		}
	}, [profileQuery.data?.shop, profileHydrated]);
	(0, import_react.useEffect)(() => {
		if (onboarding?.recentCustomers && onboarding.recentCustomers.length > 0 && !subscriptionCustomerId) setSubscriptionCustomerId(onboarding.recentCustomers[0]._id);
	}, [onboarding?.recentCustomers, subscriptionCustomerId]);
	async function invalidateAllOnboardingQueries() {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: ["shop-onboarding"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-profile"] }),
			queryClient.invalidateQueries({ queryKey: ["products"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-employees"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-routes"] }),
			queryClient.invalidateQueries({ queryKey: ["customers"] })
		]);
	}
	function goToStep(stepNumber) {
		const clamped = Math.max(1, Math.min(7, stepNumber));
		setActiveStep(clamped);
		setBanner(null);
		setSearchParams({ step: String(clamped) }, { replace: true });
	}
	const updateOnboardingMutation = useMutation({
		mutationFn: (payload) => shopApi.updateOnboarding(payload),
		onSuccess: async () => {
			await invalidateAllOnboardingQueries();
		},
		onError: (err) => {
			setBanner({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("shop:onboarding.wizard.saveProgressError")
			});
		}
	});
	const confirmProfileMutation = useMutation({
		mutationFn: async () => {
			if (!isReadOnly) await shopApi.updateProfile({
				shopName: profileDraft.shopName.trim(),
				ownerName: profileDraft.ownerName.trim(),
				mobile: profileDraft.mobile.trim(),
				whatsappNumber: profileDraft.whatsappNumber.trim() || null,
				address: profileDraft.address.trim(),
				locality: profileDraft.locality.trim() || null,
				city: profileDraft.city.trim(),
				state: profileDraft.state.trim(),
				postalCode: profileDraft.postalCode.trim(),
				businessOpeningTime: profileDraft.businessOpeningTime.trim() || null,
				businessClosingTime: profileDraft.businessClosingTime.trim() || null,
				morningDeliveryEnabled: profileDraft.morningDeliveryEnabled,
				eveningDeliveryEnabled: profileDraft.eveningDeliveryEnabled,
				morningDeliveryStartTime: profileDraft.morningDeliveryStartTime.trim() || null,
				eveningDeliveryStartTime: profileDraft.eveningDeliveryStartTime.trim() || null
			});
			return shopApi.updateOnboarding({
				confirmProfile: true,
				currentStep: 2
			});
		},
		onSuccess: async () => {
			await invalidateAllOnboardingQueries();
			refreshSession();
			goToStep(2);
		},
		onError: (err) => {
			setBanner({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("shop:onboarding.wizard.saveProfileError")
			});
		}
	});
	const quickRouteMutation = useMutation({
		mutationFn: async () => {
			const normalizedName = routeForm.routeName.trim().toLowerCase();
			if ((routesQuery.data ?? []).some((r) => r.routeName.trim().toLowerCase() === normalizedName)) throw new ApiClientError(409, "DUPLICATE_ROUTE_NAME", t("shop:onboarding.wizard.duplicateRouteError", { name: routeForm.routeName.trim() }));
			return routeApi.create({
				routeName: routeForm.routeName.trim(),
				locality: routeForm.locality.trim()
			});
		},
		onSuccess: async () => {
			setRouteForm({
				routeName: "",
				locality: ""
			});
			setBanner({
				type: "success",
				message: t("shop:onboarding.wizard.routeCreatedSuccess")
			});
			await invalidateAllOnboardingQueries();
		},
		onError: (err) => {
			setBanner({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("shop:onboarding.wizard.routeCreateError")
			});
		}
	});
	const quickEmployeeMutation = useMutation({
		mutationFn: () => shopEmployeeApi.create({
			fullName: employeeForm.fullName.trim(),
			mobile: employeeForm.mobile.trim(),
			joiningDate: getTodayIstIsoDate(),
			preferredShift: employeeForm.preferredShift,
			generateTempPassword: true,
			permissions: getDefaultPermissionsForEntitledModules(onboarding?.moduleEntitlements)
		}),
		onSuccess: async (res) => {
			setEmployeeForm({
				fullName: "",
				mobile: "",
				preferredShift: "MORNING"
			});
			setCreatedCredentials(res.temporaryPassword ? {
				name: res.employee.fullName,
				mobile: res.employee.mobile,
				employeeCode: res.employee.employeeCode,
				temporaryPassword: res.temporaryPassword
			} : null);
			setCopiedCreds(false);
			setBanner({
				type: "success",
				message: t("shop:onboarding.wizard.employeeAddedSuccess", { name: res.employee.fullName })
			});
			await invalidateAllOnboardingQueries();
		},
		onError: (err) => {
			setBanner({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("shop:onboarding.wizard.employeeAddError")
			});
		}
	});
	const launchMutation = useMutation({
		mutationFn: () => shopApi.updateOnboarding({ completeOnboarding: true }),
		onSuccess: async () => {
			await invalidateAllOnboardingQueries();
			navigate("/shop", { replace: true });
		},
		onError: (err) => {
			setBanner({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("shop:onboarding.wizard.launchError")
			});
		}
	});
	async function handleSaveAndExit() {
		setBanner(null);
		if (!isReadOnly) try {
			await updateOnboardingMutation.mutateAsync({ currentStep: activeStep });
		} catch {
			return;
		}
		navigate("/shop");
	}
	async function handleSkipStep(key, nextStepNum) {
		setBanner(null);
		try {
			await updateOnboardingMutation.mutateAsync({
				skipStep: key,
				currentStep: Math.min(7, nextStepNum)
			});
			goToStep(Math.min(7, nextStepNum));
		} catch {}
	}
	function handleProfileSubmit(e) {
		e.preventDefault();
		if (confirmProfileMutation.isPending) return;
		setBanner(null);
		if (!profileDraft.shopName.trim() || !profileDraft.ownerName.trim() || !profileDraft.mobile.trim() || !profileDraft.address.trim() || !profileDraft.city.trim() || !profileDraft.state.trim() || !profileDraft.postalCode.trim()) {
			setBanner({
				type: "error",
				message: t("shop:onboarding.wizard.missingProfileRequired")
			});
			return;
		}
		confirmProfileMutation.mutate();
	}
	function handleQuickRouteSubmit(e) {
		e.preventDefault();
		if (quickRouteMutation.isPending || isReadOnly) return;
		setBanner(null);
		if (!routeForm.routeName.trim() || !routeForm.locality.trim()) {
			setBanner({
				type: "error",
				message: t("shop:onboarding.wizard.missingRouteFields")
			});
			return;
		}
		quickRouteMutation.mutate();
	}
	function handleQuickEmployeeSubmit(e) {
		e.preventDefault();
		if (quickEmployeeMutation.isPending || isReadOnly) return;
		setBanner(null);
		if (!employeeForm.fullName.trim() || !employeeForm.mobile.trim()) {
			setBanner({
				type: "error",
				message: t("shop:onboarding.wizard.missingEmployeeFields")
			});
			return;
		}
		quickEmployeeMutation.mutate();
	}
	const canUseDeliveryModule = onboarding?.moduleEntitlements?.canUseHomeDelivery ?? true;
	const canUsePickupModule = onboarding?.moduleEntitlements?.canUseStorePickup ?? false;
	const canUseSubscriptionsModule = canUseDeliveryModule || canUsePickupModule;
	const currentStepInfo = onboarding?.steps.find((s) => s.stepNumber === activeStep);
	const selectedSubCustomer = onboarding?.recentCustomers.find((c) => c._id === subscriptionCustomerId) ?? null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("shop:onboarding.wizard.pageTitle"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-w-5xl mx-auto space-y-5",
				children: [
					(onboardingQuery.isLoading || profileQuery.isLoading) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:onboarding.wizard.loadingLabel") }),
					onboardingQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: onboardingQuery.error instanceof Error ? onboardingQuery.error.message : t("shop:onboarding.wizard.loadError") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void onboardingQuery.refetch(),
							className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 text-xs font-semibold text-red-900 hover:bg-red-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
								className: "h-3.5 w-3.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
						})]
					}),
					onboarding && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-xs text-slate-500 tabular-nums",
											children: t("shop:onboarding.wizard.progressLine", {
												code: onboarding.shopCode,
												step: activeStep,
												total: onboarding.totalStepsCount,
												percent: onboarding.progressPercent
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "mt-1 text-lg sm:text-xl font-bold text-slate-900",
											children: t("shop:onboarding.wizard.heading", { shopName: onboarding.shopName })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 text-xs text-slate-600",
											children: t("shop:onboarding.wizard.subtitle")
										})
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: handleSaveAndExit,
										disabled: updateOnboardingMutation.isPending,
										className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
											className: "h-4 w-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.saveAndResumeLater") })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-full rounded-full bg-teal-700 transition-all",
										style: { width: `${onboarding.progressPercent}%` }
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-4 flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-7 lg:overflow-visible",
									children: onboarding.steps.map((step) => {
										const Icon = getStepIcon(step.key);
										const isCurrent = step.stepNumber === activeStep;
										const isDone = step.status === "COMPLETED";
										const isSkipped = step.status === "SKIPPED";
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => goToStep(step.stepNumber),
											className: `min-h-[56px] min-w-[132px] lg:min-w-0 shrink-0 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${isCurrent ? "border-teal-700 bg-teal-50/70 ring-1 ring-teal-700" : isDone ? "border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50" : "border-slate-200 bg-white hover:bg-slate-50"}`,
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-1.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono text-[11px] font-semibold text-slate-500 tabular-nums",
														children: [step.stepNumber, "/7"]
													}), isDone ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
														className: "h-4 w-4 text-emerald-700 shrink-0",
														"aria-hidden": "true"
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
														className: `h-4 w-4 shrink-0 ${isCurrent ? "text-teal-700" : "text-slate-400"}`,
														"aria-hidden": "true"
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 truncate text-xs font-semibold text-slate-900",
													children: t(`shop:onboarding.wizard.shortTabs.${step.stepNumber}`)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: `text-[10px] font-medium ${isDone ? "text-emerald-700" : isSkipped ? "text-slate-500" : "text-slate-500"}`,
													children: stepStatusLabel(step.status)
												})
											]
										}, step.key);
									})
								})
							]
						}),
						isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
								className: "h-4 w-4 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.readOnlyBanner", { status: subscriptionState?.effectiveStatus ?? "" }) })]
						}),
						banner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "alert",
							className: `rounded-2xl border p-4 text-sm flex items-start gap-2.5 ${banner.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`,
							children: [banner.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
								className: "h-4 w-4 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
								className: "h-4 w-4 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: banner.message })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5",
							children: [
								currentStepInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "border-b border-slate-100 pb-4 flex flex-wrap items-start justify-between gap-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2 text-xs text-slate-500 font-medium",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono tabular-nums",
													children: t("shop:onboarding.wizard.stepMetaLine", { step: currentStepInfo.stepNumber })
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: currentStepInfo.required ? t("shop:onboarding.wizard.coreStep") : t("shop:onboarding.wizard.optionalStep") }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: stepStatusLabel(currentStepInfo.status) })
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "mt-1 text-lg font-bold text-slate-900",
											children: t(`shop:onboarding.wizard.stepTitles.${currentStepInfo.key}`, { defaultValue: currentStepInfo.title })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-0.5 text-sm text-slate-600",
											children: currentStepInfo.description
										})
									] })
								}),
								activeStep === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									onSubmit: handleProfileSubmit,
									className: "space-y-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-sm font-medium text-slate-700 mb-1",
													children: t("shop:onboarding.wizard.step1.shopName")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													disabled: isReadOnly,
													value: profileDraft.shopName,
													onChange: (e) => setProfileDraft((p) => ({
														...p,
														shopName: e.target.value
													})),
													className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-sm font-medium text-slate-700 mb-1",
													children: t("shop:onboarding.wizard.step1.ownerName")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													disabled: isReadOnly,
													value: profileDraft.ownerName,
													onChange: (e) => setProfileDraft((p) => ({
														...p,
														ownerName: e.target.value
													})),
													className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-sm font-medium text-slate-700 mb-1",
													children: t("shop:onboarding.wizard.step1.contactMobile")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "tel",
													disabled: isReadOnly,
													value: profileDraft.mobile,
													onChange: (e) => setProfileDraft((p) => ({
														...p,
														mobile: e.target.value
													})),
													className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-sm font-medium text-slate-700 mb-1",
													children: t("shop:onboarding.wizard.step1.whatsappNumber")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "tel",
													disabled: isReadOnly,
													value: profileDraft.whatsappNumber,
													onChange: (e) => setProfileDraft((p) => ({
														...p,
														whatsappNumber: e.target.value
													})),
													placeholder: t("shop:onboarding.wizard.step1.whatsappPlaceholder"),
													className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
												})] })
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-sm font-medium text-slate-700 mb-1",
												children: t("shop:onboarding.wizard.step1.streetAddress")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												disabled: isReadOnly,
												value: profileDraft.address,
												onChange: (e) => setProfileDraft((p) => ({
													...p,
													address: e.target.value
												})),
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-sm font-medium text-slate-700 mb-1",
												children: t("shop:onboarding.wizard.step1.locality")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												disabled: isReadOnly,
												value: profileDraft.locality,
												onChange: (e) => setProfileDraft((p) => ({
													...p,
													locality: e.target.value
												})),
												placeholder: t("shop:onboarding.wizard.step1.localityPlaceholder"),
												className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
											})] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 gap-4 sm:grid-cols-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-sm font-medium text-slate-700 mb-1",
													children: t("shop:onboarding.wizard.step1.city")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													disabled: isReadOnly,
													value: profileDraft.city,
													onChange: (e) => setProfileDraft((p) => ({
														...p,
														city: e.target.value
													})),
													className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-sm font-medium text-slate-700 mb-1",
													children: t("shop:onboarding.wizard.step1.state")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													disabled: isReadOnly,
													value: profileDraft.state,
													onChange: (e) => setProfileDraft((p) => ({
														...p,
														state: e.target.value
													})),
													className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-sm font-medium text-slate-700 mb-1",
													children: t("shop:onboarding.wizard.step1.pinCode")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													disabled: isReadOnly,
													value: profileDraft.postalCode,
													onChange: (e) => setProfileDraft((p) => ({
														...p,
														postalCode: e.target.value
													})),
													className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm disabled:bg-slate-50"
												})] })
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl border border-slate-200 p-4 space-y-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "flex items-center justify-between gap-2 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-sm font-semibold text-slate-800",
														children: t("shop:onboarding.wizard.step1.morningShift")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "checkbox",
														disabled: isReadOnly,
														checked: profileDraft.morningDeliveryEnabled,
														onChange: (e) => setProfileDraft((p) => ({
															...p,
															morningDeliveryEnabled: e.target.checked
														})),
														className: "h-5 w-5 accent-teal-700"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs text-slate-500 mb-1",
													children: t("shop:onboarding.wizard.step1.morningStartTime")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "time",
													disabled: isReadOnly || !profileDraft.morningDeliveryEnabled,
													value: profileDraft.morningDeliveryStartTime,
													onChange: (e) => setProfileDraft((p) => ({
														...p,
														morningDeliveryStartTime: e.target.value
													})),
													className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm disabled:bg-slate-50"
												})] })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl border border-slate-200 p-4 space-y-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
													className: "flex items-center justify-between gap-2 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-sm font-semibold text-slate-800",
														children: t("shop:onboarding.wizard.step1.eveningShift")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "checkbox",
														disabled: isReadOnly,
														checked: profileDraft.eveningDeliveryEnabled,
														onChange: (e) => setProfileDraft((p) => ({
															...p,
															eveningDeliveryEnabled: e.target.checked
														})),
														className: "h-5 w-5 accent-teal-700"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs text-slate-500 mb-1",
													children: t("shop:onboarding.wizard.step1.eveningStartTime")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "time",
													disabled: isReadOnly || !profileDraft.eveningDeliveryEnabled,
													value: profileDraft.eveningDeliveryStartTime,
													onChange: (e) => setProfileDraft((p) => ({
														...p,
														eveningDeliveryStartTime: e.target.value
													})),
													className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm disabled:bg-slate-50"
												})] })]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: "/shop/settings",
												className: "text-xs font-semibold text-teal-700 hover:underline",
												children: t("shop:onboarding.wizard.step1.openFullSettings")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "submit",
												disabled: confirmProfileMutation.isPending,
												className: "inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: confirmProfileMutation.isPending ? t("common:actions.saving") : t("shop:onboarding.wizard.step1.confirmAndContinue") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												})]
											})]
										})
									]
								}),
								activeStep === 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 gap-4 sm:grid-cols-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl border border-slate-200 p-4",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-xs text-slate-500",
															children: t("shop:onboarding.wizard.step2.selectedPlan")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "mt-1 text-lg font-bold text-slate-900",
															children: onboarding.subscriptionSummary.planName
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "mt-0.5 font-mono text-xs text-teal-700 font-semibold tabular-nums",
															children: [formatPaiseToInr(onboarding.subscriptionSummary.monthlyPricePaise), t("shop:onboarding.wizard.step2.perMonthAfterTrial")]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl border border-slate-200 p-4",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-xs text-slate-500",
															children: t("shop:onboarding.wizard.step2.subscriptionStatus")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															className: "mt-1",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: onboarding.subscriptionSummary.effectiveStatus })
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "mt-1 font-mono text-xs text-slate-600 tabular-nums",
															children: [t("shop:onboarding.wizard.step2.daysRemaining", { days: onboarding.subscriptionSummary.daysRemaining }), onboarding.subscriptionSummary.activeEndDate ? t("shop:onboarding.wizard.step2.endsSuffix", { date: formatIstDate(onboarding.subscriptionSummary.activeEndDate) }) : ""]
														})
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "rounded-xl border border-slate-200 p-4",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-xs text-slate-500",
															children: t("shop:onboarding.wizard.step2.planCapacity")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums",
															children: t("shop:onboarding.wizard.step2.customersCount", { count: onboarding.subscriptionSummary.customerLimit })
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "mt-0.5 font-mono text-xs text-slate-600 tabular-nums",
															children: t("shop:onboarding.wizard.step2.employeesCount", { count: onboarding.subscriptionSummary.employeeLimit })
														})
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-xs text-sky-950 space-y-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-semibold",
												children: t("shop:onboarding.wizard.step2.upiNoteTitle")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
												t("shop:onboarding.wizard.step2.upiNoteBodyPrefix"),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t("shop:onboarding.wizard.step2.upiNoteBodyStrong") }),
												t("shop:onboarding.wizard.step2.upiNoteBodySuffix")
											] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => goToStep(1),
													className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
														className: "h-4 w-4",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.back") })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: "/shop/subscription",
													className: "inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50",
													children: t("shop:onboarding.wizard.step2.viewBillingBtn")
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: updateOnboardingMutation.isPending,
													onClick: () => void handleSkipStep("SUBSCRIPTION_REVIEW", 3),
													className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, {
														className: "h-3.5 w-3.5",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step2.skipForNow") })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: updateOnboardingMutation.isPending,
													onClick: () => {
														updateOnboardingMutation.mutateAsync({
															markSubscriptionReviewed: true,
															currentStep: 3
														}).then(() => goToStep(3)).catch(() => void 0);
													},
													className: "inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step2.acknowledgeContinue") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
														className: "h-4 w-4",
														"aria-hidden": "true"
													})]
												})]
											})]
										})
									]
								}),
								activeStep === 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-semibold text-slate-900",
												children: onboarding.summary.productsWithRateCount > 0 ? t("shop:onboarding.wizard.step3.configuredCount", { count: onboarding.summary.productsWithRateCount }) : t("shop:onboarding.wizard.step3.addAtLeastOne")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-xs text-slate-600",
												children: t("shop:onboarding.wizard.step3.examplesHint")
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2.5",
												children: [!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setProductModalOpen(true),
													className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
														className: "h-4 w-4",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step3.addProductBtn") })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: "/shop/products",
													className: "inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50",
													children: t("shop:onboarding.wizard.step3.fullCatalogBtn")
												})]
											})]
										}),
										onboarding.recentProducts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "overflow-hidden rounded-xl border border-slate-200",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
												className: "w-full text-left text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
													className: "bg-slate-50 border-b border-slate-200 text-slate-600",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-4 py-2.5",
															children: t("shop:onboarding.wizard.step3.colProduct")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-4 py-2.5",
															children: t("shop:onboarding.wizard.step3.colUnit")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-4 py-2.5 text-right",
															children: t("shop:onboarding.wizard.step3.colCurrentRate")
														})
													] })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
													className: "divide-y divide-slate-100",
													children: onboarding.recentProducts.map((prod) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-4 py-3 font-semibold text-slate-900",
															children: [
																prod.name,
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono font-normal text-slate-500",
																	children: [
																		"(",
																		prod.productCode,
																		")"
																	]
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-4 py-3 text-slate-600",
															children: prod.displayUnit
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums",
															children: prod.currentRatePaise !== null ? `${formatPaiseToInr(prod.currentRatePaise)} / ${formatPricingUnitLabel(prod.baseUnit)}` : t("shop:onboarding.wizard.step3.rateMissing")
														})
													] }, prod._id))
												})]
											})
										}),
										onboarding.summary.productsWithoutRateCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-center justify-between gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step3.productsWithoutRateWarning", { count: onboarding.summary.productsWithoutRateCount }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: "/shop/products",
												className: "font-semibold underline whitespace-nowrap",
												children: t("shop:onboarding.wizard.step3.setRateCardLink")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => goToStep(2),
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.back") })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: onboarding.summary.productsWithRateCount === 0 || updateOnboardingMutation.isPending,
												onClick: () => {
													updateOnboardingMutation.mutateAsync({ currentStep: 4 }).then(() => goToStep(4)).catch(() => void 0);
												},
												className: "inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step3.continueBtn") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												})]
											})]
										})
									]
								}),
								activeStep === 4 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 gap-5 lg:grid-cols-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
												onSubmit: handleQuickEmployeeSubmit,
												className: "rounded-xl border border-slate-200 p-4 space-y-3",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
															className: "text-sm font-semibold text-slate-900",
															children: t("shop:onboarding.wizard.step4.quickAddEmployeeTitle", {
																active: onboarding.summary.activeEmployeesCount,
																limit: onboarding.subscriptionSummary.employeeLimit
															})
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: "/shop/employees",
															className: "text-xs font-semibold text-teal-700 hover:underline",
															children: t("shop:onboarding.wizard.step4.manageStaffLink")
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														disabled: isReadOnly,
														value: employeeForm.fullName,
														onChange: (e) => setEmployeeForm((f) => ({
															...f,
															fullName: e.target.value
														})),
														placeholder: t("shop:onboarding.wizard.step4.riderNamePlaceholder"),
														className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "tel",
															disabled: isReadOnly,
															value: employeeForm.mobile,
															onChange: (e) => setEmployeeForm((f) => ({
																...f,
																mobile: e.target.value
															})),
															placeholder: t("shop:onboarding.wizard.step4.riderMobilePlaceholder"),
															className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
															disabled: isReadOnly,
															value: employeeForm.preferredShift,
															onChange: (e) => setEmployeeForm((f) => ({
																...f,
																preferredShift: e.target.value
															})),
															className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm bg-white",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																	value: "MORNING",
																	children: t("shop:onboarding.wizard.step4.shiftMorning")
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																	value: "EVENING",
																	children: t("shop:onboarding.wizard.step4.shiftEvening")
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																	value: "BOTH",
																	children: t("shop:onboarding.wizard.step4.shiftBoth")
																})
															]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "submit",
														disabled: isReadOnly || quickEmployeeMutation.isPending,
														className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
															className: "h-4 w-4",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: quickEmployeeMutation.isPending ? t("shop:onboarding.wizard.step4.addingRider") : t("shop:onboarding.wizard.step4.addRiderBtn") })]
													}),
													createdCredentials && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950 space-y-1.5",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "font-semibold",
																children: t("shop:onboarding.wizard.step4.credentialsTitle", { name: createdCredentials.name })
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
																className: "font-mono tabular-nums",
																children: [
																	t("shop:onboarding.wizard.step4.credentialsMobileLabel"),
																	" ",
																	formatMobileDisplay(createdCredentials.mobile),
																	" ·",
																	" ",
																	t("shop:onboarding.wizard.step4.credentialsTempPasswordLabel"),
																	" ",
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: createdCredentials.temporaryPassword })
																]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
																type: "button",
																onClick: () => {
																	navigator.clipboard.writeText(t("shop:onboarding.wizard.step4.copyCredentialsText", {
																		mobile: createdCredentials.mobile,
																		password: createdCredentials.temporaryPassword
																	}));
																	setCopiedCreds(true);
																},
																className: "inline-flex min-h-[36px] items-center gap-1 font-semibold text-emerald-800 hover:underline cursor-pointer",
																children: [copiedCreds ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copiedCreds ? t("shop:onboarding.wizard.step4.copiedBtn") : t("shop:onboarding.wizard.step4.copyCredentialsBtn") })]
															})
														]
													})
												]
											}), canUseDeliveryModule ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
												onSubmit: handleQuickRouteSubmit,
												className: "rounded-xl border border-slate-200 p-4 space-y-3",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex items-center justify-between",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
															className: "text-sm font-semibold text-slate-900",
															children: t("shop:onboarding.wizard.step4.quickAddRouteTitle", { count: onboarding.summary.activeRoutesCount })
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: "/shop/routes",
															className: "text-xs font-semibold text-teal-700 hover:underline",
															children: t("shop:onboarding.wizard.step4.manageRoutesLink")
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														disabled: isReadOnly,
														value: routeForm.routeName,
														onChange: (e) => setRouteForm((f) => ({
															...f,
															routeName: e.target.value
														})),
														placeholder: t("shop:onboarding.wizard.step4.routeNamePlaceholder"),
														className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
														type: "text",
														disabled: isReadOnly,
														value: routeForm.locality,
														onChange: (e) => setRouteForm((f) => ({
															...f,
															locality: e.target.value
														})),
														placeholder: t("shop:onboarding.wizard.step4.routeLocalityPlaceholder"),
														className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "submit",
														disabled: isReadOnly || quickRouteMutation.isPending,
														className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, {
															className: "h-4 w-4",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: quickRouteMutation.isPending ? t("common:actions.saving") : t("shop:onboarding.wizard.step4.addRouteBtn") })]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "pt-2 border-t border-slate-100 flex items-center justify-between text-xs",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-slate-600 flex items-center gap-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarOff, { className: "h-3.5 w-3.5 text-slate-500" }), t("shop:onboarding.wizard.step4.optionalHolidaysLabel", { count: onboarding.summary.scheduledHolidaysCount })]
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
															to: "/shop/holidays",
															className: "font-semibold text-teal-700 hover:underline",
															children: t("shop:onboarding.wizard.step4.configureHolidaysLink")
														})]
													})
												]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 flex flex-col justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
													className: "text-sm font-semibold text-slate-900",
													children: t("shop:onboarding.wizard.step4.routesNotRequiredTitle")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 text-xs text-slate-600",
													children: t("shop:onboarding.wizard.step4.routesNotRequiredBody")
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "pt-2 border-t border-slate-200 flex items-center justify-between text-xs",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-slate-600 flex items-center gap-1.5",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarOff, { className: "h-3.5 w-3.5 text-slate-500" }), t("shop:onboarding.wizard.step4.optionalHolidaysLabel", { count: onboarding.summary.scheduledHolidaysCount })]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: "/shop/holidays",
														className: "font-semibold text-teal-700 hover:underline",
														children: t("shop:onboarding.wizard.step4.configureHolidaysLink")
													})]
												})]
											})]
										}),
										(onboarding.recentEmployees.length > 0 || onboarding.recentRoutes.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl border border-slate-200 bg-slate-50 p-3.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-slate-800 mb-1.5",
													children: t("shop:onboarding.wizard.step4.configuredStaffTitle", { count: onboarding.summary.activeEmployeesCount })
												}), onboarding.recentEmployees.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-500",
													children: t("shop:onboarding.wizard.step4.noStaffYet")
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
													className: "space-y-1 text-slate-700",
													children: onboarding.recentEmployees.map((emp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
														emp.fullName,
														" · ",
														emp.employeeCode,
														" (",
														shiftLabel(emp.preferredShift),
														")"
													] }, emp._id))
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl border border-slate-200 bg-slate-50 p-3.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-slate-800 mb-1.5",
													children: t("shop:onboarding.wizard.step4.configuredRoutesTitle", { count: onboarding.summary.activeRoutesCount })
												}), onboarding.recentRoutes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-500",
													children: t("shop:onboarding.wizard.step4.noRoutesYet")
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
													className: "space-y-1 text-slate-700",
													children: onboarding.recentRoutes.map((route) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
														route.routeName,
														" · ",
														route.locality
													] }, route._id))
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => goToStep(3),
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.back") })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: updateOnboardingMutation.isPending,
													onClick: () => void handleSkipStep("TEAM_AND_ROUTES", 5),
													className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, {
														className: "h-3.5 w-3.5",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step2.skipForNow") })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: updateOnboardingMutation.isPending,
													onClick: () => {
														updateOnboardingMutation.mutateAsync({ currentStep: 5 }).then(() => goToStep(5)).catch(() => void 0);
													},
													className: "inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step4.continueBtn") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
														className: "h-4 w-4",
														"aria-hidden": "true"
													})]
												})]
											})]
										})
									]
								}),
								activeStep === 5 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-4",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-semibold text-slate-900 tabular-nums",
												children: t("shop:onboarding.wizard.step5.customersRegisteredCount", {
													count: onboarding.summary.activeOrPausedCustomersCount,
													limit: onboarding.subscriptionSummary.customerLimit
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-xs text-slate-600",
												children: t("shop:onboarding.wizard.step5.subtitle")
											})] }), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setCustomerModalOpen(true),
													className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
														className: "h-4 w-4",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step5.addCustomerBtn") })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setCsvImportOpen(true),
													className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, {
														className: "h-4 w-4 text-teal-700",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step5.importCsvBtn") })]
												})]
											})]
										}),
										onboarding.recentCustomers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "overflow-hidden rounded-xl border border-slate-200",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
												className: "w-full text-left text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
													className: "bg-slate-50 border-b border-slate-200 text-slate-600",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-4 py-2.5",
															children: t("shop:onboarding.wizard.step5.colCustomer")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-4 py-2.5",
															children: t("shop:onboarding.wizard.step5.colMobile")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-4 py-2.5",
															children: t("shop:onboarding.wizard.step5.colShift")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-4 py-2.5 text-right",
															children: t("shop:onboarding.wizard.step5.colOpeningBalance")
														})
													] })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
													className: "divide-y divide-slate-100",
													children: onboarding.recentCustomers.map((cust) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
															className: "px-4 py-3 font-semibold text-slate-900",
															children: [
																cust.fullName,
																" ",
																/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono font-normal text-slate-500",
																	children: [
																		"(",
																		cust.customerCode,
																		")"
																	]
																})
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-4 py-3 font-mono text-slate-600 tabular-nums",
															children: formatMobileDisplay(cust.mobile)
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-4 py-3 text-slate-600",
															children: shiftLabel(cust.preferredShift)
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															className: "px-4 py-3 text-right font-mono tabular-nums text-slate-700",
															children: cust.openingBalancePaise > 0 ? cust.openingBalanceType === "ADVANCE" ? t("common:accountBalance.advanceAmount", { amount: formatPaiseToInr(cust.openingBalancePaise) }) : t("common:accountBalance.dueAmount", { amount: formatPaiseToInr(cust.openingBalancePaise) }) : t("shop:onboarding.wizard.step5.openingNone")
														})
													] }, cust._id))
												})]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => goToStep(4),
													className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
														className: "h-4 w-4",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.back") })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: "/shop/customers",
													className: "text-xs font-semibold text-teal-700 hover:underline",
													children: t("shop:onboarding.wizard.step5.openRegisterLink")
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: updateOnboardingMutation.isPending,
													onClick: () => void handleSkipStep("CUSTOMERS", 6),
													className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, {
														className: "h-3.5 w-3.5",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step2.skipForNow") })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: updateOnboardingMutation.isPending,
													onClick: () => {
														updateOnboardingMutation.mutateAsync({ currentStep: 6 }).then(() => goToStep(6)).catch(() => void 0);
													},
													className: "inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step5.continueBtn") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
														className: "h-4 w-4",
														"aria-hidden": "true"
													})]
												})]
											})]
										})
									]
								}),
								activeStep === 6 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-semibold text-slate-900 tabular-nums",
												children: t("shop:onboarding.wizard.step6.summaryCount", {
													lines: onboarding.summary.activeOrPausedSubscriptionsCount,
													customers: onboarding.summary.subscribedCustomersCount
												})
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-xs text-slate-600",
												children: t("shop:onboarding.wizard.step6.subtitle")
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: "/shop/subscriptions",
												className: "text-xs font-semibold text-teal-700 hover:underline",
												children: t("shop:onboarding.wizard.step6.viewAllLink")
											})]
										}), !canUseSubscriptionsModule ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-semibold",
												children: t("shop:onboarding.wizard.step6.posOnlyNotRequiredTitle")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5",
												children: t("shop:onboarding.wizard.step6.posOnlyNotRequiredBody")
											})]
										}) : onboarding.summary.productsWithRateCount === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0" }), t("shop:onboarding.wizard.step6.needProductWarning")]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => goToStep(3),
												className: "font-semibold underline cursor-pointer",
												children: t("shop:onboarding.wizard.step6.goToStep3")
											})]
										}) : onboarding.recentCustomers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step6.needCustomerWarning") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => goToStep(5),
												className: "font-semibold underline cursor-pointer",
												children: t("shop:onboarding.wizard.step6.goToStep5")
											})]
										}) : !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col sm:flex-row gap-2.5 pt-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												"aria-label": t("shop:onboarding.wizard.step6.selectCustomerAria"),
												value: subscriptionCustomerId,
												onChange: (e) => setSubscriptionCustomerId(e.target.value),
												className: "min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm",
												children: onboarding.recentCustomers.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
													value: c._id,
													children: [
														c.fullName,
														" (",
														c.customerCode,
														" · ",
														c.mobile,
														")"
													]
												}, c._id))
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: !selectedSubCustomer,
												onClick: () => setSubscriptionModalOpen(true),
												className: "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Repeat, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step6.assignSubscriptionBtn") })]
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => goToStep(5),
											className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
												className: "h-4 w-4",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.back") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: updateOnboardingMutation.isPending,
												onClick: () => void handleSkipStep("MILK_SUBSCRIPTIONS", 7),
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step2.skipForNow") })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: updateOnboardingMutation.isPending,
												onClick: () => {
													updateOnboardingMutation.mutateAsync({ currentStep: 7 }).then(() => goToStep(7)).catch(() => void 0);
												},
												className: "inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step6.reviewFinalizeBtn") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												})]
											})]
										})]
									})]
								}),
								activeStep === 7 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs",
											children: onboarding.steps.slice(0, 6).map((st) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => goToStep(st.stepNumber),
												className: "rounded-xl border border-slate-200 p-3.5 text-left hover:bg-slate-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-semibold text-slate-900",
														children: [
															st.stepNumber,
															".",
															" ",
															t(`shop:onboarding.wizard.stepTitles.${st.key}`, { defaultValue: st.title })
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `font-semibold shrink-0 ${st.status === "COMPLETED" ? "text-emerald-700" : st.status === "SKIPPED" ? "text-slate-500" : "text-amber-700"}`,
														children: stepStatusLabel(st.status)
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 text-slate-600",
													children: st.detailText
												})]
											}, st.key))
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 p-4 space-y-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
													className: "text-sm font-semibold text-slate-900 flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Paintbrush, {
														className: "h-4 w-4 text-teal-700",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step7.optionalTitle") })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-0.5 text-xs text-slate-600",
													children: [
														onboarding.summary.hasLogo ? t("shop:onboarding.wizard.step7.logoUploaded") : t("shop:onboarding.wizard.step7.noLogoYet"),
														" ",
														"·",
														" ",
														onboarding.summary.hasShopUpiQrConfigured ? t("shop:onboarding.wizard.step7.upiQrReady") : t("shop:onboarding.wizard.step7.upiOptional"),
														" ",
														"·",
														" ",
														onboarding.summary.hasCustomWhatsappTemplates ? t("shop:onboarding.wizard.step7.customWaActive") : t("shop:onboarding.wizard.step7.defaultWaActive")
													]
												})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => setShowBrandingEditor((v) => !v),
														className: "inline-flex min-h-[40px] items-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
														children: showBrandingEditor ? t("shop:onboarding.wizard.step7.hideBrandingEditor") : t("shop:onboarding.wizard.step7.customizeBrandingBtn")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
														to: "/shop/settings?tab=documents",
														className: "inline-flex min-h-[40px] items-center rounded-xl border border-slate-200 px-3 text-xs font-semibold text-teal-700 hover:bg-slate-50",
														children: t("shop:onboarding.wizard.step7.openDocSettingsLink")
													})]
												})]
											}), showBrandingEditor && profileQuery.data?.shop && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "pt-3 border-t border-slate-100",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentBrandingSection, {
													shop: profileQuery.data.shop,
													isReadOnly
												})
											})]
										}),
										onboarding.summary.productsWithRateCount === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-center justify-between gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:onboarding.wizard.step7.launchBlockedWarning") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => goToStep(3),
												className: "font-semibold underline whitespace-nowrap cursor-pointer",
												children: t("shop:onboarding.wizard.step6.goToStep3")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => goToStep(6),
												className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.back") })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: launchMutation.isPending || isReadOnly || onboarding.summary.productsWithRateCount === 0,
												onClick: () => launchMutation.mutate(),
												className: "inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-700 px-6 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
													className: "h-4 w-4",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: launchMutation.isPending ? t("shop:onboarding.wizard.step7.finishingSetup") : t("shop:onboarding.wizard.step7.completeSetupBtn") })]
											})]
										})
									]
								})
							]
						})
					] })
				]
			}),
			productModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductFormModal, { onClose: () => {
				setProductModalOpen(false);
				invalidateAllOnboardingQueries();
			} }),
			customerModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerFormModal, {
				employees: employeesQuery.data?.items ?? [],
				routes: routesQuery.data ?? [],
				defaultCity: profileQuery.data?.shop.city,
				defaultState: profileQuery.data?.shop.state,
				onClose: () => {
					setCustomerModalOpen(false);
					invalidateAllOnboardingQueries();
				},
				onSaved: (saved) => {
					setSubscriptionCustomerId(saved._id);
					invalidateAllOnboardingQueries();
				}
			}),
			csvImportOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerCsvImportModal, { onClose: () => {
				setCsvImportOpen(false);
				invalidateAllOnboardingQueries();
			} }),
			subscriptionModalOpen && selectedSubCustomer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SubscriptionFormModal, {
				customerId: selectedSubCustomer._id,
				customerName: selectedSubCustomer.fullName,
				customerPreferredShift: selectedSubCustomer.preferredShift,
				products: productsQuery.data?.items ?? [],
				productsLoading: productsQuery.isLoading,
				productsError: productsQuery.isError ? productsQuery.error instanceof Error ? productsQuery.error.message : t("shop:onboarding.wizard.loadProductsError") : null,
				onRetryProducts: () => void productsQuery.refetch(),
				onClose: () => {
					setSubscriptionModalOpen(false);
					invalidateAllOnboardingQueries();
				}
			})
		]
	});
}
export { ShopOnboardingWizardPage };
