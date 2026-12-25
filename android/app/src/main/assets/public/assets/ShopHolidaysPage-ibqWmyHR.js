import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, H as PenLine, Rt as CircleCheck, Yt as CalendarOff, cn as require_react, f as TriangleAlert, pt as History, t as X } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { n as operationsApi } from "./operationsApi-BxS7o_Ki.js";
import { C as getTodayIstIsoDate, b as formatUnitTotalsSummary, p as formatPaiseToInr, u as formatIstDate, v as formatShiftScopeLabel } from "./formatters-CO7nw2SC.js";
// src/features/shop/ShopHolidaysPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ShopHolidaysPage() {
	const { t } = useTranslation(["shop", "common"]);
	const { subscriptionState } = useAuth();
	const isReadOnly = subscriptionState?.isReadOnly ?? false;
	const queryClient = useQueryClient();
	const todayIst = getTodayIstIsoDate();
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const [banner, setBanner] = (0, import_react.useState)(null);
	const [modalOpen, setModalOpen] = (0, import_react.useState)(false);
	const [editingHoliday, setEditingHoliday] = (0, import_react.useState)(null);
	const [holidayName, setHolidayName] = (0, import_react.useState)("");
	const [startDate, setStartDate] = (0, import_react.useState)(todayIst);
	const [endDateInclusive, setEndDateInclusive] = (0, import_react.useState)(todayIst);
	const [applicableShift, setApplicableShift] = (0, import_react.useState)("ALL_SHIFTS");
	const [reason, setReason] = (0, import_react.useState)("");
	const [notes, setNotes] = (0, import_react.useState)("");
	const [previewData, setPreviewData] = (0, import_react.useState)(null);
	const [formError, setFormError] = (0, import_react.useState)(null);
	const [cancelTarget, setCancelTarget] = (0, import_react.useState)(null);
	const [cancelReason, setCancelReason] = (0, import_react.useState)("");
	const [auditHolidayId, setAuditHolidayId] = (0, import_react.useState)(null);
	const holidaysQuery = useQuery({
		queryKey: ["shop-holidays", statusFilter],
		queryFn: () => operationsApi.listShopHolidays({ status: statusFilter })
	});
	const auditQuery = useQuery({
		queryKey: ["shop-holiday-detail", auditHolidayId],
		queryFn: () => operationsApi.getShopHolidayDetail(auditHolidayId),
		enabled: Boolean(auditHolidayId)
	});
	const invalidateAll = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: ["shop-holidays"] }),
			queryClient.invalidateQueries({ queryKey: ["customer-monthly-calendar"] }),
			queryClient.invalidateQueries({ queryKey: ["customer-exceptions"] }),
			queryClient.invalidateQueries({ queryKey: ["daily-requirements"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-deliveries"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-deliveries-summary"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
			queryClient.invalidateQueries({ queryKey: ["operations-calendar"] }),
			queryClient.invalidateQueries({ queryKey: ["operations-summary"] })
		]);
	};
	const openCreateModal = () => {
		setEditingHoliday(null);
		setHolidayName("");
		setStartDate(todayIst);
		setEndDateInclusive(todayIst);
		setApplicableShift("ALL_SHIFTS");
		setReason("");
		setNotes("");
		setPreviewData(null);
		setFormError(null);
		setModalOpen(true);
	};
	const openEditModal = (h) => {
		setEditingHoliday(h);
		setHolidayName(h.holidayName);
		setStartDate(h.startDate);
		setEndDateInclusive(h.endDateInclusive);
		setApplicableShift(h.applicableShift);
		setReason(h.reason);
		setNotes(h.notes ?? "");
		setPreviewData(null);
		setFormError(null);
		setModalOpen(true);
	};
	const previewMutation = useMutation({
		mutationFn: () => operationsApi.previewShopHoliday({
			startDate,
			endDateInclusive,
			applicableShift,
			excludeHolidayId: editingHoliday?._id
		}),
		onSuccess: (data) => {
			setFormError(null);
			setPreviewData(data);
		},
		onError: (err) => {
			setPreviewData(null);
			setFormError(err instanceof ApiClientError ? err.message : t("shop:operations.holidays.banners.previewError"));
		}
	});
	const saveMutation = useMutation({
		mutationFn: () => {
			if (!holidayName.trim()) throw new Error(t("shop:operations.holidays.banners.nameRequired"));
			if (editingHoliday) return operationsApi.updateShopHoliday(editingHoliday._id, {
				holidayName: holidayName.trim(),
				startDate,
				endDateInclusive,
				applicableShift,
				reason: reason.trim() || holidayName.trim(),
				notes: notes.trim() || null,
				expectedVersion: editingHoliday.version
			});
			return operationsApi.createShopHoliday({
				holidayName: holidayName.trim(),
				startDate,
				endDateInclusive,
				applicableShift,
				reason: reason.trim() || holidayName.trim(),
				notes: notes.trim() || null,
				autoReconcileToday: true
			});
		},
		onSuccess: async () => {
			setModalOpen(false);
			setPreviewData(null);
			setBanner({
				type: "success",
				text: editingHoliday ? t("shop:operations.holidays.banners.updated") : t("shop:operations.holidays.banners.created")
			});
			await invalidateAll();
		},
		onError: (err) => {
			setFormError(err instanceof ApiClientError || err instanceof Error ? err.message : t("shop:operations.holidays.banners.saveError"));
		}
	});
	const cancelMutation = useMutation({
		mutationFn: () => operationsApi.cancelShopHoliday(cancelTarget._id, {
			reason: cancelReason.trim() || t("shop:operations.holidays.cancelModal.defaultReason"),
			expectedVersion: cancelTarget.version
		}),
		onSuccess: async () => {
			setCancelTarget(null);
			setBanner({
				type: "success",
				text: t("shop:operations.holidays.banners.cancelled")
			});
			await invalidateAll();
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:operations.holidays.banners.cancelError")
			});
		}
	});
	const handleSubmit = (e) => {
		e.preventDefault();
		if (!previewData) {
			previewMutation.mutate();
			return;
		}
		saveMutation.mutate();
	};
	const items = holidaysQuery.data?.items ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("shop:operations.holidays.pageTitle"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					banner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "status",
						className: `rounded-2xl border p-3.5 text-xs font-medium flex items-center justify-between gap-2 ${banner.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: banner.text }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setBanner(null),
							"aria-label": t("common:actions.close"),
							className: "cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarOff, {
								className: "h-4 w-4 text-teal-700",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: t("shop:operations.holidays.headerTitle")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-slate-600",
							children: t("shop:operations.holidays.headerSubtitle")
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								"aria-label": t("shop:operations.holidays.filterStatusAria"),
								value: statusFilter,
								onChange: (e) => setStatusFilter(e.target.value),
								className: "min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL",
										children: t("shop:operations.holidays.allStatuses")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SCHEDULED",
										children: t("shop:operations.holidays.scheduled")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "CANCELLED",
										children: t("shop:operations.holidays.cancelled")
									})
								]
							}), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: openCreateModal,
								className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.holidays.scheduleHolidayBtn") })]
							})]
						})]
					}),
					holidaysQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:operations.holidays.loading") }),
					holidaysQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
						children: holidaysQuery.error instanceof Error ? holidaysQuery.error.message : t("shop:operations.holidays.loadError")
					}),
					holidaysQuery.data && items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						title: t("shop:operations.holidays.emptyTitle"),
						description: t("shop:operations.holidays.emptyDescription")
					}),
					items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-4 md:grid-cols-2",
						children: items.map((h) => {
							const canMutate = !isReadOnly && h.status === "SCHEDULED" && (h.displayState === "UPCOMING" || h.displayState === "IN_EFFECT");
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-base font-bold text-slate-900",
											children: h.holidayName
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-0.5 font-mono text-xs text-slate-600 tabular-nums",
											children: [
												h.startDate === h.endDateInclusive ? h.startDate : `${h.startDate} → ${h.endDateInclusive}`,
												" ",
												"· ",
												formatShiftScopeLabel(h.applicableShift)
											]
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: h.displayState })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-700",
										children: [
											t("shop:operations.holidays.card.reasonPrefix"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium",
												children: h.reason
											}),
											h.notes ? t("shop:operations.holidays.card.noteSuffix", { note: h.notes }) : ""
										]
									}),
									h.status === "CANCELLED" && h.cancellationReason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: t("shop:operations.holidays.card.cancelledMeta", {
											reason: h.cancellationReason,
											date: formatIstDate(h.cancelledAt, true)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 pt-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setAuditHolidayId(h._id),
											className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.holidays.card.auditHistory") })]
										}), canMutate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => openEditModal(h),
											className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.holidays.card.edit") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setCancelTarget(h);
												setCancelReason("");
											},
											className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.holidays.card.cancelHoliday") })
										})] })]
									})
								]
							}, h._id);
						})
					})
				]
			}),
			modalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: editingHoliday ? t("shop:operations.holidays.modal.editTitle") : t("shop:operations.holidays.modal.createTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setModalOpen(false),
							"aria-label": t("common:actions.close"),
							className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleSubmit,
						className: "p-5 space-y-4",
						children: [
							formError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
								children: formError
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:operations.holidays.modal.holidayNameLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								value: holidayName,
								onChange: (e) => setHolidayName(e.target.value),
								placeholder: t("shop:operations.holidays.modal.holidayNamePlaceholder"),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:operations.holidays.modal.startDateLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									required: true,
									value: startDate,
									onChange: (e) => {
										setStartDate(e.target.value);
										if (endDateInclusive < e.target.value) setEndDateInclusive(e.target.value);
										setPreviewData(null);
									},
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:operations.holidays.modal.endDateLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									required: true,
									min: startDate,
									value: endDateInclusive,
									onChange: (e) => {
										setEndDateInclusive(e.target.value);
										setPreviewData(null);
									},
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:operations.holidays.modal.affectedShiftLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: applicableShift,
								onChange: (e) => {
									setApplicableShift(e.target.value);
									setPreviewData(null);
								},
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL_SHIFTS",
										children: t("shop:operations.holidays.modal.shiftOptions.ALL_SHIFTS")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "MORNING",
										children: t("shop:operations.holidays.modal.shiftOptions.MORNING")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "EVENING",
										children: t("shop:operations.holidays.modal.shiftOptions.EVENING")
									})
								]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:operations.holidays.modal.reasonLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: reason,
								onChange: (e) => setReason(e.target.value),
								placeholder: t("shop:operations.holidays.modal.reasonPlaceholder"),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:operations.holidays.modal.notesLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: notes,
								onChange: (e) => setNotes(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							previewData && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-teal-200 bg-teal-50/60 p-4 space-y-2 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 font-semibold text-teal-900",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
											className: "h-4 w-4 text-teal-700",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.holidays.preview.title") })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-2 font-mono tabular-nums text-slate-800",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:operations.holidays.preview.affectedDays", { count: previewData.affectedDaysCount }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:operations.holidays.preview.customerVisits", { count: previewData.affectedCustomerVisitsCount }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:operations.holidays.preview.recurringLines", { count: previewData.affectedOccurrencesCount }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:operations.holidays.preview.plannedExtras", { count: previewData.affectedPlannedExtrasCount }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:operations.holidays.preview.alreadySuppressed", { count: previewData.alreadySuppressedOccurrencesCount }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:operations.holidays.preview.estChargeImpact", { amount: formatPaiseToInr(previewData.estimatedChargeReductionPaise) }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:operations.holidays.preview.pendingToday", { count: previewData.existingPendingItemsCount }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:operations.holidays.preview.protectedDelivered", { count: previewData.existingProtectedCompletedItemsCount }) })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-mono text-slate-900",
										children: [
											t("shop:operations.holidays.preview.totalExpectedReduction"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: formatUnitTotalsSummary(previewData.quantityReductionByUnit.map((q) => ({
												baseUnit: q.baseUnit,
												totalQuantityBase: q.quantityBase
											}))) })
										]
									}),
									previewData.overlappingHolidays.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-amber-950",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-semibold flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-3.5 w-3.5 text-amber-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:operations.holidays.preview.overlappingTitle") })]
										}), previewData.overlappingHolidays.map((oh) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px]",
											children: [
												oh.holidayName,
												" (",
												oh.startDate,
												" → ",
												oh.endDateInclusive,
												")"
											]
										}, oh._id))]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap justify-end gap-2 pt-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setModalOpen(false),
										className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
										children: t("common:actions.cancel")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: previewMutation.isPending,
										onClick: () => previewMutation.mutate(),
										className: "min-h-[40px] rounded-xl border border-teal-700 bg-white px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer",
										children: previewMutation.isPending ? t("shop:operations.holidays.modal.calculating") : previewData ? t("shop:operations.holidays.modal.refreshPreview") : t("shop:operations.holidays.modal.previewImpact")
									}),
									previewData && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										disabled: saveMutation.isPending,
										className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
										children: saveMutation.isPending ? t("shop:operations.holidays.modal.saving") : t("shop:operations.holidays.modal.confirmHoliday")
									})
								]
							})
						]
					})]
				})
			}),
			cancelTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:operations.holidays.cancelModal.title", { name: cancelTarget.holidayName })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("shop:operations.holidays.cancelModal.description")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: cancelReason,
							onChange: (e) => setCancelReason(e.target.value),
							placeholder: t("shop:operations.holidays.cancelModal.placeholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCancelTarget(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("shop:operations.holidays.cancelModal.keepHoliday")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: cancelMutation.isPending,
								onClick: () => cancelMutation.mutate(),
								className: "min-h-[40px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: t("shop:operations.holidays.cancelModal.confirmCancel")
							})]
						})
					]
				})
			}),
			auditHolidayId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: t("shop:operations.holidays.auditModal.title")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAuditHolidayId(null),
								"aria-label": t("common:actions.close"),
								className: "cursor-pointer text-slate-500",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						auditQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:operations.holidays.auditModal.loading") }),
						auditQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2.5 text-xs",
							children: auditQuery.data.events.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 p-3 space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-900",
										children: ev.eventType
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-[11px] text-slate-500",
										children: formatIstDate(ev.createdAt, true)
									})]
								}), ev.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-slate-700",
									children: ev.reason
								})]
							}, ev._id))
						})
					]
				})
			})
		]
	});
}
export { ShopHolidaysPage };
