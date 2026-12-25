import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { M as RotateCcw, Rt as CircleCheck, cn as require_react, f as TriangleAlert, t as X } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { C as getTodayIstIsoDate, g as formatQuantityWithUnit, l as formatFrequencyLabel, p as formatPaiseToInr } from "./formatters-CO7nw2SC.js";
import { t as customerApi } from "./customerApi-DgiFjAg7.js";
import { t as customerSubscriptionApi } from "./customerSubscriptionApi-BCqvUk2F.js";
// src/features/shop/CustomerDeactivateModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var DEACTIVATION_REASONS = [
	{
		key: "relocated",
		apiValue: "Relocated"
	},
	{
		key: "stoppedMilk",
		apiValue: "Stopped purchasing milk"
	},
	{
		key: "changedSupplier",
		apiValue: "Changed milk supplier"
	},
	{
		key: "discontinued",
		apiValue: "Service discontinued"
	},
	{
		key: "other",
		apiValue: "Other"
	}
];
function CustomerDeactivateModal({ customer, onClose, onSuccess }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const [selectedReasonKey, setSelectedReasonKey] = (0, import_react.useState)(DEACTIVATION_REASONS[0].key);
	const [customReason, setCustomReason] = (0, import_react.useState)("");
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const effectiveDate = getTodayIstIsoDate();
	const mutation = useMutation({
		mutationFn: async () => {
			const matched = DEACTIVATION_REASONS.find((r) => r.key === selectedReasonKey);
			const reason = selectedReasonKey === "other" ? customReason.trim() || "Other" : matched?.apiValue ?? "Other";
			return customerApi.updateStatus(customer._id, {
				status: "INACTIVE",
				reason
			});
		},
		onSuccess: async (updated) => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customers"] }),
				queryClient.invalidateQueries({ queryKey: ["customer-detail", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-status-history", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-subscription"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-employees"] })
			]);
			onSuccess?.(updated);
			onClose();
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("shop:customers.deactivate.error"));
		}
	});
	const handleSubmit = (e) => {
		e.preventDefault();
		setErrorMsg(null);
		mutation.mutate();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "deactivate-customer-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b border-slate-200 px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					id: "deactivate-customer-title",
					className: "text-base font-semibold text-slate-900",
					children: t("shop:customers.deactivate.title")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": t("common:actions.close"),
					className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmit,
				className: "p-5 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-sm space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-semibold text-slate-900",
							children: [
								customer.fullName,
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-xs text-slate-500",
									children: [
										"(",
										customer.customerCode,
										")"
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-600",
							children: [
								t("shop:customers.deactivate.currentStatus"),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-slate-900",
									children: t(`common:status.${customer.status}`)
								}),
								t("shop:customers.deactivate.effectiveDate"),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono font-semibold text-slate-900",
									children: effectiveDate
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold",
								children: t("shop:customers.deactivate.warningTitle")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2 text-emerald-900",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 shrink-0 text-emerald-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:customers.deactivate.preserveInfo") })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						htmlFor: "deactivate-reason",
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("shop:customers.deactivate.reasonLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						id: "deactivate-reason",
						value: selectedReasonKey,
						onChange: (e) => setSelectedReasonKey(e.target.value),
						className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
						children: DEACTIVATION_REASONS.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: r.key,
							children: t(`shop:customers.deactivate.reasons.${r.key}`)
						}, r.key))
					})] }),
					selectedReasonKey === "other" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						htmlFor: "deactivate-custom-reason",
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("shop:customers.deactivate.optionalDetailsLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "deactivate-custom-reason",
						type: "text",
						value: customReason,
						onChange: (e) => setCustomReason(e.target.value),
						placeholder: t("shop:customers.deactivate.optionalDetailsPlaceholder"),
						className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
					})] }),
					errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
						role: "alert",
						children: errorMsg
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2.5 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
							children: t("common:actions.cancel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: mutation.isPending,
							className: "min-h-[44px] rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60 cursor-pointer",
							children: mutation.isPending ? t("shop:customers.deactivate.deactivating") : t("shop:customers.deactivate.confirmDeactivate")
						})]
					})
				]
			})]
		})
	});
}
// src/features/shop/CustomerReactivateModal.tsx
function CustomerReactivateModal({ customer, usage, employees, routes, onClose, onSuccess }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const [mobile, setMobile] = (0, import_react.useState)(customer.mobile);
	const [whatsappNumber, setWhatsappNumber] = (0, import_react.useState)(customer.whatsappNumber ?? customer.mobile);
	const [addressLine1, setAddressLine1] = (0, import_react.useState)(customer.addressLine1);
	const [locality, setLocality] = (0, import_react.useState)(customer.locality ?? "");
	const [assignedEmployeeId, setAssignedEmployeeId] = (0, import_react.useState)(customer.assignedEmployeeId ?? "");
	const [routeId, setRouteId] = (0, import_react.useState)(customer.routeId ?? "");
	const [reason, setReason] = (0, import_react.useState)(() => t("shop:customers.reactivate.defaultReason"));
	const [subscriptionRestartDecision, setSubscriptionRestartDecision] = (0, import_react.useState)("");
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const subscriptionsQuery = useQuery({
		queryKey: [
			"customer-subscriptions",
			customer._id,
			"reactivate-check"
		],
		queryFn: () => customerSubscriptionApi.listForCustomer(customer._id)
	});
	const existingSubs = subscriptionsQuery.data?.items ?? [];
	const activeSubs = existingSubs.filter((s) => s.status === "ACTIVE");
	const pausedSubs = existingSubs.filter((s) => s.status === "PAUSED");
	const stoppedSubs = existingSubs.filter((s) => s.status === "STOPPED");
	const requiresDecision = activeSubs.length > 0;
	const activeEmployees = employees.filter((e) => e.status === "ACTIVE");
	const activeRoutes = routes.filter((r) => r.status === "ACTIVE");
	const mutation = useMutation({
		mutationFn: () => {
			if (requiresDecision && !subscriptionRestartDecision) throw new Error(t("shop:customers.reactivate.validationDecisionRequired"));
			return customerApi.updateStatus(customer._id, {
				status: "ACTIVE",
				reason: reason.trim() || "Customer reactivated",
				mobile: mobile.trim(),
				whatsappNumber: whatsappNumber.trim() || null,
				addressLine1: addressLine1.trim(),
				locality: locality.trim() || null,
				assignedEmployeeId: assignedEmployeeId || null,
				routeId: routeId || null,
				...subscriptionRestartDecision ? { subscriptionRestartDecision } : {}
			});
		},
		onSuccess: async (updated) => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customers"] }),
				queryClient.invalidateQueries({ queryKey: ["customer-detail", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-status-history", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-assignment-history", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-subscriptions", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-monthly-calendar", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["shop-subscriptions-overview"] }),
				queryClient.invalidateQueries({ queryKey: ["daily-requirements"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-subscription"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-employees"] })
			]);
			onSuccess?.(updated);
			onClose();
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError || err instanceof Error ? err.message : t("shop:customers.reactivate.error"));
		}
	});
	const handleSubmit = (e) => {
		e.preventDefault();
		setErrorMsg(null);
		mutation.mutate();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "reactivate-customer-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b border-slate-200 px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
						className: "h-5 w-5 text-teal-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "reactivate-customer-title",
						className: "text-base font-semibold text-slate-900",
						children: t("shop:customers.reactivate.title", { code: customer.customerCode })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("shop:customers.reactivate.subtitle")
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": t("common:actions.close"),
					className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmit,
				className: "p-5 space-y-4",
				children: [
					usage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: `rounded-xl border p-3 text-xs ${usage.remainingCustomerSlots === 0 ? "border-red-200 bg-red-50 text-red-900" : "border-sky-200 bg-sky-50 text-sky-900"}`,
						children: usage.remainingCustomerSlots === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:customers.reactivate.noSlotsAvailable", {
								used: usage.activeOrPausedCustomers,
								limit: usage.customerLimit
							}) })]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:customers.reactivate.slotUsageNotice", {
							remaining: usage.remainingCustomerSlots,
							limit: usage.customerLimit
						}) })
					}),
					customer.openingBalanceType !== "NONE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700",
						children: [
							t("shop:customers.reactivate.preservedOpeningBalance"),
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono font-semibold text-slate-900",
								children: [
									formatPaiseToInr(customer.openingBalancePaise),
									" (",
									t(`shop:customers.balanceType.${customer.openingBalanceType}`),
									")"
								]
							})
						]
					}),
					existingSubs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5 text-xs",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-semibold text-slate-900",
								children: t("shop:customers.reactivate.existingSubscriptionsTitle", {
									active: activeSubs.length,
									paused: pausedSubs.length,
									stopped: stoppedSubs.length
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "space-y-1 text-slate-700",
								children: existingSubs.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "flex justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										s.product?.name ?? s.subscriptionCode,
										" (",
										t(`shop:customers.shifts.${s.deliveryShift}`),
										") ·",
										" ",
										s.currentRevision && s.product ? formatQuantityWithUnit(s.currentRevision.quantityBase, s.product.baseUnit, s.product.displayUnit) : "",
										" ",
										"·",
										" ",
										s.currentRevision ? formatFrequencyLabel(s.currentRevision.frequency, s.currentRevision.selectedWeekdays, s.currentRevision.intervalDays) : ""
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold",
										children: t(`common:status.${s.status}`)
									})]
								}, s._id))
							}),
							stoppedSubs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-500",
								children: t("shop:customers.reactivate.stoppedNotice")
							}),
							requiresDecision && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 border-t border-slate-200 pt-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-amber-900",
										children: t("shop:customers.reactivate.decisionPrompt", { count: activeSubs.length })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-start gap-2 rounded-lg border border-slate-300 bg-white p-2.5 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "radio",
											name: "restartDecision",
											value: "CONFIRM_RESTART",
											checked: subscriptionRestartDecision === "CONFIRM_RESTART",
											onChange: () => setSubscriptionRestartDecision("CONFIRM_RESTART"),
											className: "mt-0.5"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "block text-slate-900",
											children: t("shop:customers.reactivate.confirmRestartTitle")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] text-slate-600",
											children: t("shop:customers.reactivate.confirmRestartHint")
										})] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-start gap-2 rounded-lg border border-slate-300 bg-white p-2.5 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "radio",
											name: "restartDecision",
											value: "PAUSE_ON_REACTIVATE",
											checked: subscriptionRestartDecision === "PAUSE_ON_REACTIVATE",
											onChange: () => setSubscriptionRestartDecision("PAUSE_ON_REACTIVATE"),
											className: "mt-0.5"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "block text-slate-900",
											children: t("shop:customers.reactivate.pauseOnReactivateTitle")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] text-slate-600",
											children: t("shop:customers.reactivate.pauseOnReactivateHint")
										})] })]
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:customers.reactivate.mobileLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "tel",
							required: true,
							value: mobile,
							onChange: (e) => setMobile(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:customers.reactivate.whatsappLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "tel",
							value: whatsappNumber,
							onChange: (e) => setWhatsappNumber(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("shop:customers.reactivate.addressLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 2,
						required: true,
						value: addressLine1,
						onChange: (e) => setAddressLine1(e.target.value),
						className: "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:customers.reactivate.localityLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: locality,
								onChange: (e) => setLocality(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:customers.reactivate.assignEmployeeLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: assignedEmployeeId,
								onChange: (e) => setAssignedEmployeeId(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("shop:customers.reactivate.unassigned")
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
								children: t("shop:customers.reactivate.deliveryRouteLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: routeId,
								onChange: (e) => setRouteId(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("shop:customers.reactivate.noRoute")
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
								children: t("shop:customers.reactivate.noteLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: reason,
								onChange: (e) => setReason(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] })
						]
					}),
					errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
						role: "alert",
						children: errorMsg
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2.5 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
							children: t("common:actions.cancel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: mutation.isPending || subscriptionsQuery.isLoading || requiresDecision && !subscriptionRestartDecision || usage !== void 0 && usage.remainingCustomerSlots === 0,
							className: "min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
							children: mutation.isPending ? t("shop:customers.reactivate.reactivating") : t("shop:customers.reactivate.reactivateButton")
						})]
					})
				]
			})]
		})
	});
}
export { CustomerDeactivateModal as n, CustomerReactivateModal as t };
