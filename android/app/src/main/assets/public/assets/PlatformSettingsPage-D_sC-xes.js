import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { L as QrCode, Rt as CircleCheck, cn as require_react, w as ShieldCheck, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as LanguageSelector } from "./LanguageSelector-nDh-PXXU.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as NotificationPreferencesCard } from "./NotificationPreferencesCard-f9DdbjQI.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as adminApi } from "./adminApi-CDAJzWQZ.js";
import { f as formatMobileDisplay } from "./formatters-CO7nw2SC.js";
// src/features/admin/PlatformSettingsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function PlatformSettingsPage() {
	const { t } = useTranslation(["admin", "common"]);
	const { user } = useAuth();
	const queryClient = useQueryClient();
	const { data, isLoading, isError, error } = useQuery({
		queryKey: ["admin-settings"],
		queryFn: () => adminApi.getSettings()
	});
	const [form, setForm] = (0, import_react.useState)({
		applicationName: "DailyDoodh",
		trialDurationMonths: "2",
		gracePeriodDays: "7",
		supportEmail: "",
		supportMobile: "",
		platformUpiEnabled: false,
		platformUpiId: "",
		platformUpiPayeeName: "DailyDoodh",
		platformPaymentInstructions: "",
		maintenanceMode: false,
		storageQuotaMb: "512"
	});
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (data) setForm({
			applicationName: data.applicationName,
			trialDurationMonths: String(data.trialDurationMonths),
			gracePeriodDays: String(data.gracePeriodDays),
			supportEmail: data.supportEmail ?? "",
			supportMobile: data.supportMobile ?? "",
			platformUpiEnabled: Boolean(data.platformUpiEnabled),
			platformUpiId: data.platformUpiId ?? "",
			platformUpiPayeeName: data.platformUpiPayeeName ?? "DailyDoodh",
			platformPaymentInstructions: data.platformPaymentInstructions ?? "",
			maintenanceMode: data.maintenanceMode,
			storageQuotaMb: String(data.storageQuotaMb ?? 512)
		});
	}, [data]);
	const mutation = useMutation({
		mutationFn: () => adminApi.updateSettings({
			applicationName: form.applicationName.trim(),
			trialDurationMonths: Number.parseInt(form.trialDurationMonths, 10),
			gracePeriodDays: Number.parseInt(form.gracePeriodDays, 10),
			supportEmail: form.supportEmail.trim(),
			supportMobile: form.supportMobile.trim(),
			platformUpiEnabled: form.platformUpiEnabled,
			platformUpiId: form.platformUpiId.trim() || null,
			platformUpiPayeeName: form.platformUpiPayeeName.trim() || "DailyDoodh",
			platformPaymentInstructions: form.platformPaymentInstructions.trim(),
			maintenanceMode: form.maintenanceMode,
			storageQuotaMb: Number.parseInt(form.storageQuotaMb, 10) || 512
		}),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
			queryClient.invalidateQueries({ queryKey: ["admin-analytics"] });
			setFeedback({
				type: "success",
				message: t("admin:settings.savedSuccess")
			});
		},
		onError: (err) => {
			setFeedback({
				type: "error",
				message: err instanceof ApiClientError ? err.message : t("admin:settings.saveError")
			});
		}
	});
	function handleSubmit(e) {
		e.preventDefault();
		setFeedback(null);
		mutation.mutate();
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		title: t("admin:settings.pageTitle"),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-2xl space-y-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-6 space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2.5 border-b border-slate-100 pb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
								className: "h-5 w-5 text-teal-700 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: t("admin:settings.profileCardTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600 mt-0.5",
								children: t("admin:settings.profileCardSubtitle")
							})] })]
						}),
						user && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-slate-500",
									children: t("admin:settings.profileNameLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 font-semibold text-slate-900",
									children: user.name
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-slate-500",
									children: t("admin:settings.profileRoleLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 font-semibold text-teal-800",
									children: t("common:roles.SUPER_ADMIN")
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-slate-500",
									children: t("admin:settings.profileMobileLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 font-mono text-slate-900 tabular-nums",
									children: formatMobileDisplay(user.mobile)
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-slate-500",
									children: t("admin:settings.profileEmailLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 text-slate-900",
									children: user.email || "—"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "border-t border-slate-100 pt-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LanguageSelector, { idPrefix: "admin-profile-lang" })
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotificationPreferencesCard, {}),
				isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("admin:settings.loadingLabel") }),
				isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
					children: error instanceof Error ? error.message : t("admin:settings.loadError")
				}),
				data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "rounded-2xl border border-slate-200 bg-white p-6 space-y-5",
					children: [
						feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-xl border p-3.5 text-sm flex items-start gap-2 ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`,
							children: [feedback.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
								className: "h-4 w-4 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
								className: "h-4 w-4 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: feedback.message })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: t("admin:settings.appNameLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: form.applicationName,
							onChange: (e) => setForm((f) => ({
								...f,
								applicationName: e.target.value
							})),
							className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: t("admin:settings.trialMonthsLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 1,
								max: 12,
								value: form.trialDurationMonths,
								onChange: (e) => setForm((f) => ({
									...f,
									trialDurationMonths: e.target.value
								})),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: t("admin:settings.graceDaysLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 0,
								max: 60,
								value: form.gracePeriodDays,
								onChange: (e) => setForm((f) => ({
									...f,
									gracePeriodDays: e.target.value
								})),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: t("admin:settings.storageQuotaLabel")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 64,
								max: 1e6,
								value: form.storageQuotaMb,
								onChange: (e) => setForm((f) => ({
									...f,
									storageQuotaMb: e.target.value
								})),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs text-slate-500",
								children: t("admin:settings.storageQuotaHint")
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: t("admin:settings.supportEmailLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "email",
								value: form.supportEmail,
								onChange: (e) => setForm((f) => ({
									...f,
									supportEmail: e.target.value
								})),
								placeholder: "support@dailydoodh.in",
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: t("admin:settings.supportMobileLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "tel",
								value: form.supportMobile,
								onChange: (e) => setForm((f) => ({
									...f,
									supportMobile: e.target.value
								})),
								placeholder: "+91 98765 43210",
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, {
										className: "h-4 w-4 text-teal-700 shrink-0 mt-0.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-semibold text-slate-900",
										children: t("admin:settings.upiSectionTitle")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-600 mt-0.5",
										children: t("admin:settings.upiSectionDesc")
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex min-h-[40px] items-center gap-2.5 text-sm text-slate-800 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: form.platformUpiEnabled,
										onChange: (e) => setForm((f) => ({
											...f,
											platformUpiEnabled: e.target.checked
										})),
										className: "h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:settings.enableManualUpiLabel") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("admin:settings.platformUpiIdLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: form.platformUpiId,
										onChange: (e) => setForm((f) => ({
											...f,
											platformUpiId: e.target.value
										})),
										placeholder: "dailydoodh@okicici",
										className: "min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-mono focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("admin:settings.platformPayeeLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: form.platformUpiPayeeName,
										onChange: (e) => setForm((f) => ({
											...f,
											platformUpiPayeeName: e.target.value
										})),
										placeholder: "DailyDoodh",
										className: "min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("admin:settings.paymentInstructionsLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: 2,
									maxLength: 500,
									value: form.platformPaymentInstructions,
									onChange: (e) => setForm((f) => ({
										...f,
										platformPaymentInstructions: e.target.value
									})),
									placeholder: t("admin:settings.paymentInstructionsPlaceholder"),
									className: "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-xs text-slate-600",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-slate-500",
								children: t("admin:settings.defaultCurrencyLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono font-semibold text-slate-900",
								children: data.defaultCurrency
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-slate-500",
								children: t("admin:settings.defaultTimezoneLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono font-semibold text-slate-900",
								children: data.defaultTimezone
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex min-h-[40px] items-center gap-2.5 text-sm text-slate-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: form.maintenanceMode,
								onChange: (e) => setForm((f) => ({
									...f,
									maintenanceMode: e.target.checked
								})),
								className: "h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("admin:settings.maintenanceModeLabel") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-end pt-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: mutation.isPending,
								className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
								children: mutation.isPending ? t("common:actions.saving") : t("admin:settings.saveSettingsBtn")
							})
						})
					]
				})
			]
		})
	});
}
export { PlatformSettingsPage };
