import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { Gt as CheckCheck, Qt as Bell, Vt as ChevronRight, Wt as Check, cn as require_react, rt as LoaderCircle, t as X, ut as Inbox, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { c as useNavigate } from "./vendor-react-BQlmtC6X.js";
import { P as useTranslation, h as notificationsApi, m as isSafeRoleDeepLink, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { s as useOnlineStatus } from "./index-DG8cb_cc.js";
// src/hooks/useNotifications.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var UNREAD_POLL_INTERVAL_MS = 6e4;
function useDocumentVisible() {
	const [isVisible, setIsVisible] = (0, import_react.useState)(() => {
		if (typeof document === "undefined") return true;
		return document.visibilityState !== "hidden";
	});
	(0, import_react.useEffect)(() => {
		if (typeof document === "undefined") return;
		const handleVisibility = () => {
			setIsVisible(document.visibilityState !== "hidden");
		};
		document.addEventListener("visibilitychange", handleVisibility);
		return () => {
			document.removeEventListener("visibilitychange", handleVisibility);
		};
	}, []);
	return isVisible;
}
function getNotificationsScopeKey(userId, role, shopId) {
	return [
		"notifications",
		userId ?? "anon",
		role ?? "none",
		shopId ?? "platform"
	];
}
function useNotificationUnreadCount() {
	const { user, shop, inAppNotificationsEnabled } = useAuth();
	const { isOnline } = useOnlineStatus();
	const isVisible = useDocumentVisible();
	const enabled = Boolean(user && inAppNotificationsEnabled);
	const scopeKey = getNotificationsScopeKey(user?._id, user?.role, shop?._id);
	return useQuery({
		queryKey: [...scopeKey, "unread-count"],
		queryFn: () => notificationsApi.getUnreadCount(user.role),
		enabled: enabled && isOnline,
		staleTime: 3e4,
		refetchOnWindowFocus: true,
		refetchIntervalInBackground: false,
		refetchInterval: enabled && isOnline && isVisible ? UNREAD_POLL_INTERVAL_MS : false,
		retry: 1
	});
}
function useNotificationsList(options) {
	const { user, shop, inAppNotificationsEnabled } = useAuth();
	const { isOnline } = useOnlineStatus();
	const enabled = Boolean(user && inAppNotificationsEnabled && options.open);
	const scopeKey = getNotificationsScopeKey(user?._id, user?.role, shop?._id);
	return useQuery({
		queryKey: [
			...scopeKey,
			"list",
			options.unreadOnly ? "unread" : "all",
			options.category ?? "ALL",
			options.limit ?? 20,
			options.cursor ?? "start"
		],
		queryFn: () => notificationsApi.list(user.role, {
			unreadOnly: options.unreadOnly,
			category: options.category,
			limit: options.limit ?? 20,
			cursor: options.cursor
		}),
		enabled: enabled && isOnline,
		staleTime: 15e3,
		retry: 1
	});
}
function useMarkNotificationRead() {
	const { user, shop } = useAuth();
	const queryClient = useQueryClient();
	const scopeKey = getNotificationsScopeKey(user?._id, user?.role, shop?._id);
	return useMutation({
		mutationFn: (notificationId) => notificationsApi.markRead(user.role, notificationId),
		onSuccess: (data) => {
			queryClient.setQueryData([...scopeKey, "unread-count"], { unreadCount: data.unreadCount });
			queryClient.invalidateQueries({ queryKey: [...scopeKey, "list"] });
		}
	});
}
function useMarkAllNotificationsRead() {
	const { user, shop } = useAuth();
	const queryClient = useQueryClient();
	const scopeKey = getNotificationsScopeKey(user?._id, user?.role, shop?._id);
	return useMutation({
		mutationFn: (category) => notificationsApi.markAllRead(user.role, category),
		onSuccess: (data) => {
			queryClient.setQueryData([...scopeKey, "unread-count"], { unreadCount: data.unreadCount });
			queryClient.invalidateQueries({ queryKey: [...scopeKey, "list"] });
		}
	});
}
function useNotificationPreferences() {
	const { user, shop, inAppNotificationsEnabled } = useAuth();
	const { isOnline } = useOnlineStatus();
	const enabled = Boolean(user && inAppNotificationsEnabled);
	const scopeKey = getNotificationsScopeKey(user?._id, user?.role, shop?._id);
	return useQuery({
		queryKey: [...scopeKey, "preferences"],
		queryFn: () => notificationsApi.getPreferences(user.role),
		enabled: enabled && isOnline,
		staleTime: 6e4,
		retry: 1
	});
}
function useUpdateNotificationPreferences() {
	const { user, shop } = useAuth();
	const queryClient = useQueryClient();
	const scopeKey = getNotificationsScopeKey(user?._id, user?.role, shop?._id);
	return useMutation({
		mutationFn: (payload) => notificationsApi.updatePreferences(user.role, payload),
		onSuccess: (updated) => {
			queryClient.setQueryData([...scopeKey, "preferences"], updated);
		}
	});
}
// src/components/notifications/NotificationCenter.tsx
var import_jsx_runtime = require_jsx_runtime();
function resolveTemplateKey(rawKey) {
	const trimmed = rawKey.trim();
	if (trimmed.startsWith("notifications.")) return `notifications:${trimmed.slice(14)}`;
	if (trimmed.startsWith("notifications:")) return trimmed;
	return `notifications:${trimmed}`;
}
function formatRelativeTime(isoDate) {
	const date = new Date(isoDate);
	if (Number.isNaN(date.getTime())) return {
		key: "",
		fallback: ""
	};
	const diffMs = Date.now() - date.getTime();
	const diffMin = Math.floor(diffMs / 6e4);
	if (diffMin < 1) return { key: "notifications:timeJustNow" };
	if (diffMin < 60) return {
		key: "notifications:timeMinutesAgo",
		count: diffMin
	};
	const diffHr = Math.floor(diffMin / 60);
	if (diffHr < 24) return {
		key: "notifications:timeHoursAgo",
		count: diffHr
	};
	const diffDays = Math.floor(diffHr / 24);
	if (diffDays <= 30) return {
		key: "notifications:timeDaysAgo",
		count: diffDays
	};
	return {
		key: "",
		fallback: date.toLocaleDateString("en-IN", {
			day: "numeric",
			month: "short"
		})
	};
}
function priorityAccentClass(priority) {
	switch (priority) {
		case "CRITICAL": return "bg-red-500";
		case "HIGH": return "bg-amber-500";
		case "LOW": return "bg-slate-300";
		default: return "bg-teal-600";
	}
}
function NotificationBellButton() {
	const { user, inAppNotificationsEnabled } = useAuth();
	const { t } = useTranslation(["notifications", "common"]);
	const navigate = useNavigate();
	const [open, setOpen] = (0, import_react.useState)(false);
	const [filterTab, setFilterTab] = (0, import_react.useState)("all");
	const [cursor, setCursor] = (0, import_react.useState)(void 0);
	const [loadedPages, setLoadedPages] = (0, import_react.useState)([]);
	const [actionError, setActionError] = (0, import_react.useState)(null);
	const unreadQuery = useNotificationUnreadCount();
	const listQuery = useNotificationsList({
		unreadOnly: filterTab === "unread",
		limit: 20,
		cursor,
		open
	});
	const markReadMutation = useMarkNotificationRead();
	const markAllMutation = useMarkAllNotificationsRead();
	(0, import_react.useEffect)(() => {
		setCursor(void 0);
		setLoadedPages([]);
		setActionError(null);
	}, [
		filterTab,
		user?._id,
		user?.role
	]);
	(0, import_react.useEffect)(() => {
		if (!open || !listQuery.data) return;
		if (!cursor) {
			setLoadedPages(listQuery.data.items);
			return;
		}
		setLoadedPages((prev) => {
			const seen = new Set(prev.map((item) => item._id));
			const next = [...prev];
			for (const item of listQuery.data.items) if (!seen.has(item._id)) next.push(item);
			return next;
		});
	}, [
		cursor,
		listQuery.data,
		open
	]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const onKeyDown = (event) => {
			if (event.key === "Escape") setOpen(false);
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [open]);
	const unreadCount = listQuery.data?.unreadCount ?? unreadQuery.data?.unreadCount ?? 0;
	const displayedItems = (0, import_react.useMemo)(() => {
		if (cursor) return loadedPages;
		return listQuery.data?.items ?? loadedPages;
	}, [
		cursor,
		listQuery.data?.items,
		loadedPages
	]);
	if (!user || !inAppNotificationsEnabled) return null;
	const badgeLabel = unreadCount > 99 ? "99+" : String(unreadCount);
	const handleOpenItem = async (item) => {
		setActionError(null);
		if (!item.readAt) try {
			await markReadMutation.mutateAsync(item._id);
			setLoadedPages((prev) => filterTab === "unread" ? prev.filter((row) => row._id !== item._id) : prev.map((row) => row._id === item._id ? {
				...row,
				readAt: (/* @__PURE__ */ new Date()).toISOString()
			} : row));
		} catch {
			setActionError(t("notifications:actionError"));
			return;
		}
		if (item.deepLink && isSafeRoleDeepLink(item.deepLink, user.role)) {
			setOpen(false);
			navigate(item.deepLink);
		}
	};
	const handleMarkSingleRead = async (item) => {
		if (item.readAt) return;
		setActionError(null);
		try {
			await markReadMutation.mutateAsync(item._id);
			setLoadedPages((prev) => filterTab === "unread" ? prev.filter((row) => row._id !== item._id) : prev.map((row) => row._id === item._id ? {
				...row,
				readAt: (/* @__PURE__ */ new Date()).toISOString()
			} : row));
		} catch {
			setActionError(t("notifications:actionError"));
		}
	};
	const handleMarkAllRead = async () => {
		if (unreadCount <= 0 || markAllMutation.isPending) return;
		setActionError(null);
		try {
			await markAllMutation.mutateAsync(void 0);
			const nowIso = (/* @__PURE__ */ new Date()).toISOString();
			setLoadedPages((prev) => filterTab === "unread" ? [] : prev.map((row) => row.readAt ? row : {
				...row,
				readAt: nowIso
			}));
		} catch {
			setActionError(t("notifications:actionError"));
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick: () => setOpen(true),
		"aria-label": unreadCount > 0 ? t("notifications:openAriaWithCount", { count: unreadCount }) : t("notifications:openAria"),
		"aria-expanded": open,
		"aria-haspopup": "dialog",
		className: "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, {
			className: "h-5 w-5",
			"aria-hidden": "true"
		}), unreadCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			"aria-hidden": "true",
			className: "absolute right-1.5 top-1.5 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white tabular-nums ring-2 ring-white",
			children: badgeLabel
		})]
	}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]",
		role: "dialog",
		"aria-modal": "true",
		"aria-label": t("notifications:title"),
		onClick: (event) => {
			if (event.target === event.currentTarget) setOpen(false);
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex h-full w-full max-w-md flex-col bg-white shadow-2xl pt-safe pb-safe",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, {
								className: "h-5 w-5 text-teal-700 shrink-0",
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-bold text-slate-900 truncate",
								children: t("notifications:title")
							}),
							unreadCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "shrink-0 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 tabular-nums",
								children: t("notifications:unreadCountBadge", { count: unreadCount })
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setOpen(false),
						"aria-label": t("notifications:closeAria"),
						className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "h-5 w-5",
							"aria-hidden": "true"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 sm:px-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex rounded-xl bg-slate-100 p-1",
						role: "tablist",
						"aria-label": t("notifications:title"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							role: "tab",
							"aria-selected": filterTab === "all",
							onClick: () => setFilterTab("all"),
							className: `min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${filterTab === "all" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
							children: t("notifications:allTab")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							role: "tab",
							"aria-selected": filterTab === "unread",
							onClick: () => setFilterTab("unread"),
							className: `min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer ${filterTab === "unread" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"}`,
							children: t("notifications:unreadTab")
						})]
					}), unreadCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => void handleMarkAllRead(),
						disabled: markAllMutation.isPending,
						className: "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-50 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckCheck, {
							className: "h-4 w-4 shrink-0",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: markAllMutation.isPending ? t("notifications:markingAllRead") : t("notifications:markAllRead") })]
					})]
				}),
				actionError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-4 mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 sm:mx-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
						className: "h-4 w-4 shrink-0 mt-0.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: actionError })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-y-auto px-4 py-3 sm:px-5 space-y-2.5",
					children: [
						listQuery.isLoading && displayedItems.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col items-center justify-center py-16 text-center text-slate-500 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
								className: "h-6 w-6 animate-spin text-teal-700",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm",
								children: t("notifications:loading")
							})]
						}),
						listQuery.isError && displayedItems.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col items-center justify-center py-14 text-center gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
										className: "h-6 w-6",
										"aria-hidden": "true"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium text-slate-800",
									children: t("notifications:loadError")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => void listQuery.refetch(),
									className: "inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: t("notifications:retry")
								})
							]
						}),
						!listQuery.isLoading && !listQuery.isError && displayedItems.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col items-center justify-center py-16 text-center px-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 mb-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Inbox, {
										className: "h-6 w-6",
										"aria-hidden": "true"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold text-slate-900",
									children: filterTab === "unread" ? t("notifications:emptyUnreadTitle") : t("notifications:emptyAllTitle")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs text-slate-500 max-w-xs",
									children: filterTab === "unread" ? t("notifications:emptyUnreadBody") : t("notifications:emptyAllBody")
								})
							]
						}),
						displayedItems.map((item) => {
							const isUnread = !item.readAt;
							const title = t(resolveTemplateKey(item.titleKey), {
								...item.params,
								defaultValue: t("notifications:fallbackTitle")
							});
							const body = t(resolveTemplateKey(item.bodyKey), {
								...item.params,
								defaultValue: t("notifications:fallbackBody")
							});
							const hasSafeLink = Boolean(item.deepLink) && isSafeRoleDeepLink(item.deepLink, user.role);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("article", {
								className: `rounded-2xl border p-3.5 transition-colors ${isUnread ? "border-teal-200 bg-teal-50/45" : "border-slate-200 bg-white"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										className: `mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${isUnread ? priorityAccentClass(item.priority) : "bg-slate-200"}`
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1 space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-semibold uppercase tracking-wide text-slate-500",
													children: t(`notifications:categories.${item.category}`, { defaultValue: item.category })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("time", {
													dateTime: item.createdAt,
													className: "text-[11px] text-slate-500 shrink-0 tabular-nums",
													children: (() => {
														const rel = formatRelativeTime(item.createdAt);
														if (!rel.key) return rel.fallback ?? "";
														return rel.count !== void 0 ? t(rel.key, { count: rel.count }) : t(rel.key);
													})()
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-sm font-semibold text-slate-900 leading-snug",
												children: title
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-600 leading-relaxed",
												children: body
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2 pt-1.5",
												children: [hasSafeLink && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => void handleOpenItem(item),
													className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("notifications:viewDetails") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
														className: "h-3.5 w-3.5",
														"aria-hidden": "true"
													})]
												}), isUnread && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => void handleMarkSingleRead(item),
													disabled: markReadMutation.isPending,
													className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
														className: "h-3.5 w-3.5",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("notifications:markAsRead") })]
												})]
											})
										]
									})]
								})
							}, item._id);
						}),
						listQuery.data?.hasMore && listQuery.data.nextCursor && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "pt-1 pb-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: listQuery.isFetching,
								onClick: () => setCursor(listQuery.data?.nextCursor ?? void 0),
								className: "inline-flex min-h-[42px] w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
								children: listQuery.isFetching ? t("notifications:loadingMore") : t("notifications:loadMore")
							})
						})
					]
				})
			]
		})
	})] });
}
export { useNotificationPreferences as n, useUpdateNotificationPreferences as r, NotificationBellButton as t };
