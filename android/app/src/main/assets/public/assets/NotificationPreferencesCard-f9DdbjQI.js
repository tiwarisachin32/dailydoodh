import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { J as Moon, Qt as Bell, Rt as CircleCheck, cn as require_react, m as Trash2, rt as LoaderCircle, tt as Lock, y as Smartphone, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { M as LOCALE_DISPLAY_META, O as getCurrentLocale, P as useTranslation, T as isNativeCapacitorPlatform, c as checkPushNotificationPermission, f as requestAndRegisterPushNotifications, h as notificationsApi, n as useAuth, u as getOrCreatePushInstallationId } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as useNotificationPreferences, r as useUpdateNotificationPreferences } from "./NotificationCenter-CNZljlvj.js";
import { x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
// src/components/notifications/NotificationPreferencesCard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var NOTIFICATION_CATEGORY_ORDER = [
	"DELIVERY",
	"BILLING",
	"PAYMENT",
	"REQUEST",
	"SCHEDULE",
	"ACCOUNT",
	"SUBSCRIPTION",
	"SYSTEM",
	"SECURITY"
];
function NotificationPreferencesCard() {
	const { user, inAppNotificationsEnabled, pushNotificationsEnabled, pushConfigured } = useAuth();
	const { t } = useTranslation(["notifications", "common"]);
	const prefsQuery = useNotificationPreferences();
	const updateMutation = useUpdateNotificationPreferences();
	const isNative = isNativeCapacitorPlatform();
	const canShowPush = Boolean(user) && user?.role !== "SUPER_ADMIN" && pushNotificationsEnabled;
	const [inAppEnabled, setInAppEnabled] = (0, import_react.useState)(true);
	const [pushEnabled, setPushEnabled] = (0, import_react.useState)(true);
	const [categories, setCategories] = (0, import_react.useState)({
		DELIVERY: true,
		BILLING: true,
		PAYMENT: true,
		REQUEST: true,
		SCHEDULE: true,
		ACCOUNT: true,
		SECURITY: true,
		SUBSCRIPTION: true,
		SYSTEM: true
	});
	const [quietEnabled, setQuietEnabled] = (0, import_react.useState)(false);
	const [quietStart, setQuietStart] = (0, import_react.useState)("22:00");
	const [quietEnd, setQuietEnd] = (0, import_react.useState)("06:00");
	const [permissionState, setPermissionState] = (0, import_react.useState)("unsupported");
	const [devices, setDevices] = (0, import_react.useState)([]);
	const [devicesLoading, setDevicesLoading] = (0, import_react.useState)(false);
	const [enablingPush, setEnablingPush] = (0, import_react.useState)(false);
	const [removingDeviceId, setRemovingDeviceId] = (0, import_react.useState)(null);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const loadDevices = async () => {
		if (!user || !canShowPush) return;
		setDevicesLoading(true);
		try {
			const res = await notificationsApi.listDevices(user.role);
			setDevices(res.devices);
		} catch {} finally {
			setDevicesLoading(false);
		}
	};
	(0, import_react.useEffect)(() => {
		if (!prefsQuery.data) return;
		setInAppEnabled(prefsQuery.data.inAppEnabled);
		setPushEnabled(prefsQuery.data.pushEnabled !== false);
		setCategories(prefsQuery.data.categories);
		setQuietEnabled(prefsQuery.data.quietHours.enabled);
		setQuietStart(prefsQuery.data.quietHours.startHhMm);
		setQuietEnd(prefsQuery.data.quietHours.endHhMm);
	}, [prefsQuery.data]);
	(0, import_react.useEffect)(() => {
		if (!canShowPush || !user) return;
		loadDevices();
		if (isNative) checkPushNotificationPermission().then(setPermissionState);
	}, [
		canShowPush,
		user?.role,
		isNative
	]);
	if (!user || !inAppNotificationsEnabled) return null;
	const currentLocale = getCurrentLocale();
	const languageLabel = LOCALE_DISPLAY_META[currentLocale].nativeLabel;
	const handleToggleCategory = (category) => {
		if (category === "SECURITY") return;
		setFeedback(null);
		setCategories((prev) => ({
			...prev,
			[category]: !prev[category]
		}));
	};
	const handleSave = async () => {
		setFeedback(null);
		try {
			await updateMutation.mutateAsync({
				inAppEnabled,
				...canShowPush ? { pushEnabled } : {},
				categories: {
					...categories,
					SECURITY: true
				},
				language: currentLocale,
				quietHours: {
					enabled: quietEnabled,
					startHhMm: quietStart,
					endHhMm: quietEnd
				}
			});
			setFeedback({
				type: "success",
				message: t("notifications:preferences.savedSuccess")
			});
		} catch {
			setFeedback({
				type: "error",
				message: t("notifications:preferences.saveError")
			});
		}
	};
	const handleEnablePushOnDevice = async () => {
		if (!user || !isNative || !canShowPush) return;
		setFeedback(null);
		setEnablingPush(true);
		try {
			const result = await requestAndRegisterPushNotifications(user.role);
			setPermissionState(result);
			if (result === "granted") {
				setFeedback({
					type: "success",
					message: t("notifications:push.deviceEnabledSuccess")
				});
				setTimeout(() => void loadDevices(), 800);
			} else setFeedback({
				type: "error",
				message: t("notifications:push.permissionDeniedError")
			});
		} catch {
			setFeedback({
				type: "error",
				message: t("notifications:push.registerError")
			});
		} finally {
			setEnablingPush(false);
		}
	};
	const handleRemoveDevice = async (deviceId) => {
		if (!user || !canShowPush) return;
		setFeedback(null);
		setRemovingDeviceId(deviceId);
		try {
			await notificationsApi.revokeDevice(user.role, deviceId);
			setDevices((prev) => prev.filter((d) => d._id !== deviceId));
			setFeedback({
				type: "success",
				message: t("notifications:push.deviceRemoved")
			});
		} catch {
			setFeedback({
				type: "error",
				message: t("notifications:preferences.saveError")
			});
		} finally {
			setRemovingDeviceId(null);
		}
	};
	const currentInstallationId = isNative ? getOrCreatePushInstallationId() : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, {
						className: "h-5 w-5",
						"aria-hidden": "true"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold text-slate-900",
						children: t("notifications:preferences.title")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-slate-500",
						children: t("notifications:preferences.subtitle")
					})]
				})]
			}),
			prefsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 text-xs text-slate-500",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
					className: "h-4 w-4 animate-spin text-teal-700",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("notifications:loading") })]
			}),
			prefsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
					className: "h-4 w-4 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("notifications:preferences.loadError") })]
			}),
			!prefsQuery.isLoading && !prefsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex items-start gap-2 rounded-xl border p-3 text-xs ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`,
						children: [feedback.type === "success" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
							className: "h-4 w-4 shrink-0 mt-0.5",
							"aria-hidden": "true"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
							className: "h-4 w-4 shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: feedback.message })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block text-sm font-semibold text-slate-900",
								children: t("notifications:preferences.inAppLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-0.5 block text-xs text-slate-500",
								children: t("notifications:preferences.inAppHelp")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: inAppEnabled,
							onChange: (event) => {
								setFeedback(null);
								setInAppEnabled(event.target.checked);
							},
							className: "mt-1 h-5 w-5 shrink-0 accent-teal-700 cursor-pointer"
						})]
					}),
					canShowPush && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-start justify-between gap-4 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "flex items-center gap-1.5 text-sm font-semibold text-slate-900",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, {
											className: "h-4 w-4 text-teal-700",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("notifications:preferences.pushLabel") })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-0.5 block text-xs text-slate-500",
										children: t("notifications:preferences.pushHelp")
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: pushEnabled,
									onChange: (event) => {
										setFeedback(null);
										setPushEnabled(event.target.checked);
									},
									className: "mt-1 h-5 w-5 shrink-0 accent-teal-700 cursor-pointer"
								})]
							}),
							!pushConfigured && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900",
								children: t("notifications:push.statusNotConfigured")
							}),
							isNative && pushConfigured && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-600 min-w-0 flex-1",
									children: permissionState === "granted" ? t("notifications:push.statusGranted") : permissionState === "denied" ? t("notifications:push.statusDenied") : t("notifications:push.statusPrompt")
								}), permissionState !== "denied" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: enablingPush,
									onClick: () => void handleEnablePushOnDevice(),
									className: "inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
									children: [enablingPush && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
										className: "h-3.5 w-3.5 animate-spin",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: enablingPush ? t("notifications:push.enablingButton") : permissionState === "granted" ? t("notifications:push.retrySyncButton") : t("notifications:push.enableButton") })]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 pt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-semibold uppercase tracking-wide text-slate-500",
									children: t("notifications:push.registeredDevicesHeading", { count: devices.length })
								}), devicesLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("notifications:loading")
								}) : devices.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("notifications:push.noRegisteredDevices")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "space-y-2",
									children: devices.map((device) => {
										const isThisDevice = Boolean(currentInstallationId) && device.installationId === currentInstallationId;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-xs font-semibold text-slate-800 truncate",
													children: [
														device.deviceLabel || "Android",
														" ",
														isThisDevice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "text-[11px] font-medium text-teal-700",
															children: [
																"(",
																t("notifications:push.thisDeviceTag"),
																")"
															]
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500",
													children: t("notifications:push.lastActive", { date: new Date(device.lastActiveAt).toLocaleDateString("en-IN") })
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: removingDeviceId === device._id,
												onClick: () => void handleRemoveDevice(device._id),
												className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: removingDeviceId === device._id ? t("notifications:push.removingDevice") : t("notifications:push.removeDevice") })]
											})]
										}, device._id);
									})
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
							className: "text-xs font-semibold uppercase tracking-wide text-slate-500",
							children: t("notifications:preferences.categoriesHeading")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
							children: NOTIFICATION_CATEGORY_ORDER.map((category) => {
								const isSecurity = category === "SECURITY";
								const checked = isSecurity ? true : categories[category] !== false;
								const disabled = isSecurity || !inAppEnabled;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: `flex items-start justify-between gap-3 rounded-xl border p-3 transition-colors ${disabled ? "border-slate-100 bg-slate-50/60 opacity-80" : "border-slate-200 bg-white hover:bg-slate-50/50 cursor-pointer"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "flex items-center gap-1.5 text-xs font-semibold text-slate-900",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`notifications:categories.${category}`) }), isSecurity && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
												className: "h-3 w-3 text-slate-400",
												"aria-hidden": "true"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "mt-0.5 block text-[11px] text-slate-500",
											children: isSecurity ? t("notifications:preferences.securityAlwaysOn") : t(`notifications:categoryDescriptions.${category}`)
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked,
										disabled,
										onChange: () => handleToggleCategory(category),
										className: "mt-0.5 h-4 w-4 shrink-0 accent-teal-700 disabled:cursor-not-allowed"
									})]
								}, category);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 p-4 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
										className: "h-4 w-4 text-slate-500",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
										className: "text-xs font-semibold text-slate-900",
										children: t("notifications:preferences.quietHoursHeading")
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-medium text-slate-500",
									children: canShowPush && pushConfigured ? t("notifications:preferences.quietHoursActiveBadge") : t("notifications:preferences.quietHoursBadge")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("notifications:preferences.quietHoursHelp")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2.5 text-xs font-medium text-slate-800 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: quietEnabled,
									onChange: (event) => {
										setFeedback(null);
										setQuietEnabled(event.target.checked);
									},
									className: "h-4 w-4 accent-teal-700 cursor-pointer"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("notifications:preferences.quietHoursEnabled") })]
							}),
							quietEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3 pt-1 max-w-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-medium text-slate-600 mb-1",
									children: t("notifications:preferences.quietHoursStart")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "time",
									value: quietStart,
									onChange: (event) => {
										setFeedback(null);
										setQuietStart(event.target.value);
									},
									className: "w-full min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-xs text-slate-900"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-medium text-slate-600 mb-1",
									children: t("notifications:preferences.quietHoursEnd")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "time",
									value: quietEnd,
									onChange: (event) => {
										setFeedback(null);
										setQuietEnd(event.target.value);
									},
									className: "w-full min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-xs text-slate-900"
								})] })]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("notifications:preferences.languageNote", { language: languageLabel })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex justify-end",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: updateMutation.isPending,
							onClick: () => void handleSave(),
							className: "inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
							children: [updateMutation.isPending && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
								className: "h-3.5 w-3.5 animate-spin",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: updateMutation.isPending ? t("notifications:preferences.saving") : t("notifications:preferences.save") })]
						})
					})
				]
			})
		]
	});
}
export { NotificationPreferencesCard as t };
