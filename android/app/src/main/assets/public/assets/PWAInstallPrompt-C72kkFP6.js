import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { E as Share, P as RefreshCw, Rt as CircleCheck, Tt as Download, _ as SquarePlus, cn as require_react, kt as CloudLightning, n as WifiOff, t as X, y as Smartphone } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, b as subscribeColdStartStatus, j as __vitePreload } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as useIsMutating, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { s as useOnlineStatus } from "./index-DG8cb_cc.js";
// ../../@vite-plugin-pwa/virtual:pwa-register/react
var import_react = /* @__PURE__ */ __toESM(require_react());
var autoUpdateMode = "false";
var selfDestroying = "false";
var auto = autoUpdateMode === "true";
var autoDestroy = selfDestroying === "true";
function registerSW(options = {}) {
	const { immediate = false, onNeedReload, onNeedRefresh, onOfflineReady, onRegistered, onRegisteredSW, onRegisterError } = options;
	let wb;
	let registerPromise;
	let sendSkipWaitingMessage;
	const updateServiceWorker = async (_reloadPage = true) => {
		await registerPromise;
		if (!auto) sendSkipWaitingMessage?.();
	};
	async function register() {
		if ("serviceWorker" in navigator) {
			wb = await __vitePreload(async () => {
				const { Workbox } = await import("./workbox-window.prod.es5-CzJxx9q2.js");
				return { Workbox };
			}, []).then(({ Workbox }) => {
				return new Workbox("/sw.js", {
					scope: "/",
					type: "classic"
				});
			}).catch((e) => {
				onRegisterError?.(e);
			});
			if (!wb) return;
			sendSkipWaitingMessage = () => {
				wb?.messageSkipWaiting();
			};
			if (!autoDestroy) {
				if (auto) {
					wb.addEventListener("activated", (event) => {
						if (event.isUpdate || event.isExternal) {
							if (onNeedReload) onNeedReload();
							else window.location.reload();
						}
					});
					wb.addEventListener("installed", (event) => {
						if (!event.isUpdate) onOfflineReady?.();
					});
				} else {
					let onNeedRefreshCalled = false;
					const showSkipWaitingPrompt = () => {
						onNeedRefreshCalled = true;
						wb?.addEventListener("controlling", (event) => {
							if (event.isUpdate) {
								if (onNeedReload) onNeedReload();
								else window.location.reload();
							}
						});
						onNeedRefresh?.();
					};
					wb.addEventListener("installed", (event) => {
						if (typeof event.isUpdate === "undefined") {
							if (typeof event.isExternal !== "undefined") {
								if (event.isExternal) showSkipWaitingPrompt();
								else !onNeedRefreshCalled && onOfflineReady?.();
							} else !onNeedRefreshCalled && onOfflineReady?.();
						} else if (!event.isUpdate) onOfflineReady?.();
					});
					wb.addEventListener("waiting", showSkipWaitingPrompt);
				}
			}
			wb.register({ immediate }).then((r) => {
				if (onRegisteredSW) onRegisteredSW("/sw.js", r);
				else onRegistered?.(r);
			}).catch((e) => {
				onRegisterError?.(e);
			});
		}
	}
	registerPromise = register();
	return updateServiceWorker;
}
function useRegisterSW(options = {}) {
	const { immediate = true, onNeedReload, onNeedRefresh, onOfflineReady, onRegistered, onRegisteredSW, onRegisterError } = options;
	const [needRefresh, setNeedRefresh] = (0, import_react.useState)(false);
	const [offlineReady, setOfflineReady] = (0, import_react.useState)(false);
	const [updateServiceWorker] = (0, import_react.useState)(() => {
		return registerSW({
			immediate,
			onNeedReload,
			onOfflineReady() {
				setOfflineReady(true);
				onOfflineReady?.();
			},
			onNeedRefresh() {
				setNeedRefresh(true);
				onNeedRefresh?.();
			},
			onRegistered,
			onRegisteredSW,
			onRegisterError
		});
	});
	return {
		needRefresh: [needRefresh, setNeedRefresh],
		offlineReady: [offlineReady, setOfflineReady],
		updateServiceWorker
	};
}
// src/utils/pwaPolicy.ts
var PWA_INSTALL_DISMISSED_UNTIL_KEY = "dailydoodh_pwa_install_dismissed_until";
var PWA_INSTALL_COOLDOWN_MS = 6048e5;
function isStandaloneDisplayMode(env) {
	const target = env ?? (typeof window !== "undefined" ? {
		matchMedia: window.matchMedia?.bind(window),
		navigator: window.navigator,
		referrer: typeof document !== "undefined" ? document.referrer : ""
	} : void 0);
	if (!target) return false;
	try {
		if (target.matchMedia?.("(display-mode: standalone)")?.matches || target.matchMedia?.("(display-mode: fullscreen)")?.matches || target.matchMedia?.("(display-mode: minimal-ui)")?.matches) return true;
	} catch {}
	if (target.navigator?.standalone === true) return true;
	if (target.referrer?.startsWith("android-app://")) return true;
	return false;
}
function isIosSafariUserAgent(userAgent, maxTouchPoints = 0) {
	if (!userAgent) return false;
	if (!(/iPad|iPhone|iPod/i.test(userAgent) || /Macintosh/i.test(userAgent) && maxTouchPoints > 1)) return false;
	if (/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|YaBrowser|GSA/i.test(userAgent)) return false;
	return /Safari/i.test(userAgent);
}
function isInstallPromptDismissed(nowMs, dismissedUntilRaw) {
	if (!dismissedUntilRaw) return false;
	const parsed = Number(dismissedUntilRaw);
	return Number.isFinite(parsed) && parsed > nowMs;
}
function computeDismissedUntilTimestamp(nowMs, cooldownMs = PWA_INSTALL_COOLDOWN_MS) {
	return nowMs + cooldownMs;
}
function shouldShowInstallPrompt(params) {
	if (params.isStandalone || params.isDismissed) return false;
	return params.hasNativePrompt || params.isIosSafari;
}
function shouldDeferAppUpdate(activeMutationsCount, hasBlockingFlow = false) {
	return activeMutationsCount > 0 || hasBlockingFlow;
}
// src/hooks/usePwaUpdates.ts
var SW_UPDATE_CHECK_INTERVAL_MS = 18e5;
function usePwaUpdates() {
	const activeMutations = useIsMutating();
	const registrationRef = (0, import_react.useRef)(null);
	const [dismissedUpdate, setDismissedUpdate] = (0, import_react.useState)(false);
	const [applyingUpdate, setApplyingUpdate] = (0, import_react.useState)(false);
	const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
		onRegisteredSW(_swUrl, registration) {
			registrationRef.current = registration ?? null;
		},
		onRegisterError(error) {}
	});
	(0, import_react.useEffect)(() => {
		if (needRefresh) setDismissedUpdate(false);
	}, [needRefresh]);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined" || typeof document === "undefined") return;
		const checkForUpdates = () => {
			if (!navigator.onLine || document.visibilityState !== "visible") return;
			registrationRef.current?.update().catch(() => {});
		};
		const intervalId = window.setInterval(checkForUpdates, SW_UPDATE_CHECK_INTERVAL_MS);
		document.addEventListener("visibilitychange", checkForUpdates);
		return () => {
			window.clearInterval(intervalId);
			document.removeEventListener("visibilitychange", checkForUpdates);
		};
	}, []);
	const updateDeferred = shouldDeferAppUpdate(activeMutations);
	const applyUpdate = (0, import_react.useCallback)(async () => {
		if (updateDeferred || applyingUpdate) return;
		setApplyingUpdate(true);
		try {
			await updateServiceWorker(true);
		} finally {
			setApplyingUpdate(false);
		}
	}, [
		applyingUpdate,
		updateDeferred,
		updateServiceWorker
	]);
	const dismissUpdate = (0, import_react.useCallback)(() => {
		setDismissedUpdate(true);
		setNeedRefresh(false);
	}, [setNeedRefresh]);
	return {
		updateAvailable: needRefresh && !dismissedUpdate,
		updateDeferred,
		activeMutations,
		applyingUpdate,
		applyUpdate,
		dismissUpdate
	};
}
// src/components/AppStatusBanners.tsx
var import_jsx_runtime = require_jsx_runtime();
function AppStatusBanners() {
	const { t } = useTranslation("pwa");
	const { isOnline, justReconnected } = useOnlineStatus();
	const { updateAvailable, updateDeferred, applyingUpdate, applyUpdate, dismissUpdate } = usePwaUpdates();
	const [isWakingServer, setIsWakingServer] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		return subscribeColdStartStatus(setIsWakingServer);
	}, []);
	if (!updateAvailable && isOnline && !justReconnected && !isWakingServer) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2 mb-4 no-print",
		"aria-live": "polite",
		children: [
			!isOnline && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				className: "flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs sm:text-sm text-amber-950",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, {
					className: "mt-0.5 h-4 w-4 shrink-0 text-amber-700",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "min-w-0 leading-snug",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "font-semibold",
							children: t("banners.offlineLead")
						}),
						" ",
						t("banners.offlineDetail")
					]
				})]
			}),
			isOnline && justReconnected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				className: "flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-900",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
					className: "h-4 w-4 shrink-0 text-emerald-700",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-medium",
					children: t("banners.backOnline")
				})]
			}),
			isOnline && isWakingServer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				className: "flex items-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs sm:text-sm text-sky-950",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudLightning, {
					className: "h-4 w-4 shrink-0 text-sky-700 animate-pulse",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "font-semibold",
							children: t("banners.connectingLead")
						}),
						" ",
						t("banners.connectingDetail")
					]
				})]
			}),
			updateAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				className: "flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-3 text-xs sm:text-sm text-teal-950",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-2.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
						className: "mt-0.5 h-4 w-4 shrink-0 text-teal-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold",
							children: t("banners.updateReadyTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-teal-800",
							children: updateDeferred ? t("banners.updateDeferred") : t("banners.updateReadyDetail")
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => void applyUpdate(),
						disabled: updateDeferred || applyingUpdate,
						className: "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
							className: `h-3.5 w-3.5 ${applyingUpdate ? "animate-spin" : ""}`,
							"aria-hidden": "true"
						}), updateDeferred ? t("banners.savingInProgress") : applyingUpdate ? t("banners.updating") : t("banners.reloadToUpdate")]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: dismissUpdate,
						"aria-label": t("banners.dismissUpdateAria"),
						className: "flex h-11 w-11 items-center justify-center rounded-xl border border-teal-200 bg-white text-teal-800 hover:bg-teal-100 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "h-4 w-4",
							"aria-hidden": "true"
						})
					})]
				})]
			})
		]
	});
}
// src/hooks/usePWAInstall.ts
function readDismissedState() {
	if (typeof window === "undefined") return false;
	try {
		const raw = window.localStorage.getItem(PWA_INSTALL_DISMISSED_UNTIL_KEY);
		return isInstallPromptDismissed(Date.now(), raw);
	} catch {
		return false;
	}
}
function usePWAInstall() {
	const [deferredPrompt, setDeferredPrompt] = (0, import_react.useState)(null);
	const [isInstalled, setIsInstalled] = (0, import_react.useState)(() => isStandaloneDisplayMode());
	const [isIosSafari] = (0, import_react.useState)(() => {
		if (typeof navigator === "undefined") return false;
		return isIosSafariUserAgent(navigator.userAgent, navigator.maxTouchPoints ?? 0);
	});
	const [isDismissed, setIsDismissed] = (0, import_react.useState)(() => readDismissedState());
	const [iosGuideOpen, setIosGuideOpen] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		const syncInstalledState = () => {
			setIsInstalled(isStandaloneDisplayMode());
		};
		const handleBeforeInstallPrompt = (event) => {
			event.preventDefault();
			setDeferredPrompt(event);
		};
		const handleAppInstalled = () => {
			setIsInstalled(true);
			setDeferredPrompt(null);
			setIosGuideOpen(false);
		};
		window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
		window.addEventListener("appinstalled", handleAppInstalled);
		const mediaQuery = window.matchMedia?.("(display-mode: standalone)");
		mediaQuery?.addEventListener?.("change", syncInstalledState);
		return () => {
			window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
			window.removeEventListener("appinstalled", handleAppInstalled);
			mediaQuery?.removeEventListener?.("change", syncInstalledState);
		};
	}, []);
	const dismissInstallPrompt = (0, import_react.useCallback)(() => {
		setIsDismissed(true);
		setIosGuideOpen(false);
		if (typeof window !== "undefined") try {
			const until = computeDismissedUntilTimestamp(Date.now());
			window.localStorage.setItem(PWA_INSTALL_DISMISSED_UNTIL_KEY, String(until));
		} catch {}
	}, []);
	const promptInstall = (0, import_react.useCallback)(async () => {
		if (isInstalled) return;
		if (deferredPrompt) {
			await deferredPrompt.prompt();
			const choice = await deferredPrompt.userChoice;
			setDeferredPrompt(null);
			if (choice.outcome === "accepted") setIsInstalled(true);
			else dismissInstallPrompt();
			return;
		}
		if (isIosSafari) setIosGuideOpen(true);
	}, [
		deferredPrompt,
		dismissInstallPrompt,
		isInstalled,
		isIosSafari
	]);
	const canPromptBanner = shouldShowInstallPrompt({
		isStandalone: isInstalled,
		isDismissed,
		hasNativePrompt: Boolean(deferredPrompt),
		isIosSafari
	});
	return {
		isInstalled,
		isIosSafari,
		isDismissed,
		hasNativePrompt: Boolean(deferredPrompt),
		canPromptBanner,
		canInstallManually: !isInstalled && (Boolean(deferredPrompt) || isIosSafari),
		iosGuideOpen,
		openIosGuide: () => setIosGuideOpen(true),
		closeIosGuide: () => setIosGuideOpen(false),
		promptInstall,
		dismissInstallPrompt
	};
}
// src/components/PWAInstallPrompt.tsx
function PWAInstallPrompt({ variant = "banner" }) {
	const { t } = useTranslation("pwa");
	const { isInstalled, isIosSafari, canPromptBanner, canInstallManually, iosGuideOpen, openIosGuide, closeIosGuide, promptInstall, dismissInstallPrompt } = usePWAInstall();
	const handleAction = () => {
		if (isIosSafari) {
			openIosGuide();
			return;
		}
		promptInstall();
	};
	const iosModal = iosGuideOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "ios-install-guide-title",
		onClick: closeIosGuide,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-5 pb-safe shadow-xl",
			onClick: (e) => e.stopPropagation(),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: "/assets/brand/icon-192.png",
							alt: "DailyDoodh App Icon",
							className: "h-11 w-11 rounded-xl border border-slate-200 object-cover shrink-0"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "ios-install-guide-title",
							className: "text-base font-bold text-slate-900",
							children: t("install.iosModalTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: t("install.iosModalSubtitle")
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: closeIosGuide,
						"aria-label": t("install.closeInstructionsAria"),
						className: "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "h-5 w-5",
							"aria-hidden": "true"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
					className: "mt-4 space-y-3 text-sm text-slate-700",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white",
								children: "1"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900",
									children: t("install.iosStep1Title")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-0.5 text-xs text-slate-600 flex items-center gap-1.5 flex-wrap",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("install.iosStep1BeforeIcon") }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share, {
											className: "inline h-4 w-4 text-teal-700",
											"aria-hidden": "true"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("install.iosStep1AfterIcon") })
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white",
								children: "2"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900",
									children: t("install.iosStep2Title")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-0.5 text-xs text-slate-600 flex items-center gap-1.5 flex-wrap",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("install.iosStep2BeforeIcon") }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SquarePlus, {
											className: "inline h-4 w-4 text-teal-700",
											"aria-hidden": "true"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("install.iosStep2AfterIcon") })
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white",
								children: "3"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900",
									children: t("install.iosStep3Title")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-xs text-slate-600",
									children: t("install.iosStep3Body")
								})]
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pb-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: dismissInstallPrompt,
						className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer",
						children: t("install.dontShow7Days")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: closeIosGuide,
						className: "min-h-[44px] rounded-xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
						children: t("install.gotIt")
					})]
				})
			]
		})
	}) : null;
	if (variant === "menu-row") {
		if (isInstalled || !canInstallManually) return null;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: handleAction,
			className: "flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3 min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8F1E3] text-[#193E52] border border-amber-200/80",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, {
						className: "h-5 w-5",
						"aria-hidden": "true"
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold text-slate-900",
						children: t("install.menuTitle")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 truncate",
						children: isIosSafari ? t("install.iosMenuSubtitle") : t("install.androidMenuSubtitle")
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-3 text-xs font-semibold text-white",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
					className: "h-3.5 w-3.5",
					"aria-hidden": "true"
				}), t("install.installShort")]
			})]
		}), iosModal] });
	}
	if (!canPromptBanner) return iosModal;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
		"aria-label": t("install.bannerAria"),
		className: "rounded-2xl border border-teal-200 bg-white p-3.5 sm:p-4 shadow-xs",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3 min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: "/assets/brand/icon-192.png",
					alt: "DailyDoodh",
					className: "h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold text-slate-900",
						children: t("install.title")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-600",
						children: isIosSafari ? t("install.iosBannerSubtitle") : t("install.androidBannerSubtitle")
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 shrink-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: dismissInstallPrompt,
					className: "min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer",
					children: t("install.notNow")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: handleAction,
					className: "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
					children: isIosSafari ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share, {
						className: "h-4 w-4",
						"aria-hidden": "true"
					}), t("install.howToInstall")] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
						className: "h-4 w-4",
						"aria-hidden": "true"
					}), t("install.installApp")] })
				})]
			})]
		})
	}), iosModal] });
}
export { AppStatusBanners as n, PWAInstallPrompt as t };
