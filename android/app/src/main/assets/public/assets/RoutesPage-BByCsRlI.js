import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, H as PenLine, Q as MapPin, cn as require_react, en as ArrowUp, in as ArrowDown, it as ListOrdered, t as X, z as Power } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { n as routeApi, t as shopEmployeeApi } from "./shopEmployeeApi-CTuiSdWQ.js";
// src/features/shop/RoutesPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function RoutesPage() {
	const { t } = useTranslation(["shop", "common"]);
	const { subscriptionState } = useAuth();
	const isReadOnly = subscriptionState?.isReadOnly ?? false;
	const queryClient = useQueryClient();
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const [formOpen, setFormOpen] = (0, import_react.useState)(false);
	const [editingRoute, setEditingRoute] = (0, import_react.useState)(null);
	const [form, setForm] = (0, import_react.useState)({
		routeName: "",
		locality: "",
		description: "",
		assignedEmployeeId: ""
	});
	const [banner, setBanner] = (0, import_react.useState)(null);
	const [confirmDeactivate, setConfirmDeactivate] = (0, import_react.useState)(null);
	const [sequenceModal, setSequenceModal] = (0, import_react.useState)(null);
	const routesQuery = useQuery({
		queryKey: ["shop-routes", statusFilter],
		queryFn: () => routeApi.list(statusFilter)
	});
	const employeesQuery = useQuery({
		queryKey: [
			"shop-employees",
			"ACTIVE",
			"for-routes"
		],
		queryFn: () => shopEmployeeApi.list({
			status: "ACTIVE",
			limit: 100
		})
	});
	const saveRouteMutation = useMutation({
		mutationFn: () => {
			const payload = {
				routeName: form.routeName.trim(),
				locality: form.locality.trim(),
				description: form.description.trim() || null,
				assignedEmployeeId: form.assignedEmployeeId || null
			};
			if (editingRoute) return routeApi.update(editingRoute._id, payload);
			return routeApi.create(payload);
		},
		onSuccess: async () => {
			setFormOpen(false);
			setEditingRoute(null);
			setBanner({
				type: "success",
				text: t("shop:catalog.routes.savedSuccess")
			});
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["shop-routes"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-employees"] })
			]);
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:catalog.routes.saveError")
			});
		}
	});
	const statusMutation = useMutation({
		mutationFn: ({ route, nextStatus, unassignCustomers }) => routeApi.updateStatus(route._id, {
			status: nextStatus,
			unassignCustomers
		}),
		onSuccess: async (updated) => {
			setConfirmDeactivate(null);
			setBanner({
				type: "success",
				text: t("shop:catalog.routes.statusUpdateSuccess", {
					name: updated.routeName,
					status: t(`common:status.${updated.status}`)
				})
			});
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["shop-routes"] }),
				queryClient.invalidateQueries({ queryKey: ["customers"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] })
			]);
		},
		onError: (err, vars) => {
			if (err instanceof ApiClientError && err.code === "ROUTE_HAS_CUSTOMERS") {
				const details = err.details;
				setConfirmDeactivate({
					route: vars.route,
					affectedCount: details?.affectedCustomersCount ?? 1
				});
				return;
			}
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:catalog.routes.statusUpdateError")
			});
		}
	});
	const reorderMutation = useMutation({
		mutationFn: () => {
			if (!sequenceModal) throw new Error("No route selected");
			return routeApi.reorderCustomers(sequenceModal.route._id, sequenceModal.customers.map((c) => c._id));
		},
		onSuccess: async (res) => {
			setSequenceModal(null);
			setBanner({
				type: "success",
				text: t("shop:catalog.routes.reorderSuccess", { count: res.updatedCount })
			});
			await queryClient.invalidateQueries({ queryKey: ["customers"] });
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:catalog.routes.reorderError")
			});
		}
	});
	const openCreateModal = () => {
		setEditingRoute(null);
		setForm({
			routeName: "",
			locality: "",
			description: "",
			assignedEmployeeId: ""
		});
		setFormOpen(true);
	};
	const openEditModal = (route) => {
		setEditingRoute(route);
		setForm({
			routeName: route.routeName,
			locality: route.locality,
			description: route.description ?? "",
			assignedEmployeeId: route.assignedEmployeeId ?? ""
		});
		setFormOpen(true);
	};
	const openSequenceModal = async (route) => {
		try {
			const data = await routeApi.getCustomers(route._id);
			setSequenceModal({
				route: data.route,
				customers: data.customers
			});
		} catch (err) {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:catalog.routes.loadCustomersError")
			});
		}
	};
	const moveCustomer = (idx, delta) => {
		setSequenceModal((prev) => {
			if (!prev) return null;
			const target = idx + delta;
			if (target < 0 || target >= prev.customers.length) return prev;
			const copy = [...prev.customers];
			const [item] = copy.splice(idx, 1);
			copy.splice(target, 0, item);
			return {
				...prev,
				customers: copy
			};
		});
	};
	const routes = routesQuery.data ?? [];
	const activeEmployees = employeesQuery.data?.items ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("shop:catalog.routes.title"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:catalog.routes.headerTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-slate-600",
							children: t("shop:catalog.routes.headerSubtitle")
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								"aria-label": t("shop:catalog.routes.filterAria"),
								value: statusFilter,
								onChange: (e) => setStatusFilter(e.target.value),
								className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL",
										children: t("shop:catalog.routes.allRoutes")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ACTIVE",
										children: t("common:status.ACTIVE")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "INACTIVE",
										children: t("common:status.INACTIVE")
									})
								]
							}), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: openCreateModal,
								className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:catalog.routes.addRoute") })]
							})]
						})]
					}),
					banner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-2xl border p-3.5 text-xs font-medium flex items-center justify-between ${banner.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: banner.text }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setBanner(null),
							className: "cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
						})]
					}),
					routesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:catalog.routes.loading") }),
					routesQuery.data && routes.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						title: t("shop:catalog.routes.emptyTitle"),
						description: t("shop:catalog.routes.emptyDescription"),
						action: !isReadOnly ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: openCreateModal,
							className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:catalog.routes.createRoute") })]
						}) : void 0
					}),
					routes.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3",
						children: routes.map((route) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-xs font-semibold text-slate-500",
											children: route.routeCode
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-base font-bold text-slate-900",
											children: route.routeName
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: route.status })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-600 flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3.5 w-3.5 text-teal-700 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: route.locality })]
									}),
									route.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500",
										children: route.description
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "pt-1 text-xs text-slate-700 space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
											t("shop:catalog.routes.assignedStaff"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold",
												children: route.assignedEmployee ? route.assignedEmployee.fullName : t("shop:catalog.routes.unassigned")
											})
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
											t("shop:catalog.routes.customersOnRoute"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-semibold",
												children: route.assignedCustomersCount ?? 0
											})
										] })]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-2 border-t border-slate-100 pt-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void openSequenceModal(route),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListOrdered, { className: "h-3.5 w-3.5 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:catalog.routes.customersAndOrder") })]
								}), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => openEditModal(route),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.edit") })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => statusMutation.mutate({
										route,
										nextStatus: route.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"
									}),
									className: `inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${route.status === "ACTIVE" ? "border-red-200 text-red-700 hover:bg-red-50" : "border-emerald-300 text-emerald-800 hover:bg-emerald-50"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Power, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: route.status === "ACTIVE" ? t("shop:catalog.routes.deactivate") : t("shop:catalog.routes.activate") })]
								})] })]
							})]
						}, route._id))
					})
				]
			}),
			formOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between border-b border-slate-200 px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: editingRoute ? t("shop:catalog.routes.formModal.editTitle") : t("shop:catalog.routes.formModal.createTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setFormOpen(false),
							"aria-label": t("common:actions.close"),
							className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: (e) => {
							e.preventDefault();
							saveRouteMutation.mutate();
						},
						className: "p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:catalog.routes.formModal.routeNameLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								value: form.routeName,
								onChange: (e) => setForm((f) => ({
									...f,
									routeName: e.target.value
								})),
								placeholder: t("shop:catalog.routes.formModal.routeNamePlaceholder"),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:catalog.routes.formModal.localityLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								value: form.locality,
								onChange: (e) => setForm((f) => ({
									...f,
									locality: e.target.value
								})),
								placeholder: t("shop:catalog.routes.formModal.localityPlaceholder"),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:catalog.routes.formModal.assignedEmployeeLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: form.assignedEmployeeId,
								onChange: (e) => setForm((f) => ({
									...f,
									assignedEmployeeId: e.target.value
								})),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("shop:catalog.routes.unassigned")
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
								children: t("shop:catalog.routes.formModal.descriptionLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: form.description,
								onChange: (e) => setForm((f) => ({
									...f,
									description: e.target.value
								})),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setFormOpen(false),
									className: "min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer",
									children: t("common:actions.cancel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									disabled: saveRouteMutation.isPending,
									className: "min-h-[42px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
									children: saveRouteMutation.isPending ? t("common:actions.saving") : t("shop:catalog.routes.formModal.saveRoute")
								})]
							})
						]
					})]
				})
			}),
			confirmDeactivate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:catalog.routes.confirmDeactivateModal.title")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-600",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: confirmDeactivate.route.routeName }),
								t("shop:catalog.routes.confirmDeactivateModal.bodyBefore"),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: confirmDeactivate.affectedCount }),
								t("shop:catalog.routes.confirmDeactivateModal.bodyMid")
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setConfirmDeactivate(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: statusMutation.isPending,
								onClick: () => statusMutation.mutate({
									route: confirmDeactivate.route,
									nextStatus: "INACTIVE",
									unassignCustomers: true
								}),
								className: "min-h-[40px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer",
								children: t("shop:catalog.routes.confirmDeactivateModal.unassignAndDeactivate")
							})]
						})
					]
				})
			}),
			sequenceModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:catalog.routes.sequenceModal.title", { name: sequenceModal.route.routeName })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: t("shop:catalog.routes.sequenceModal.subtitle", { count: sequenceModal.customers.length })
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setSequenceModal(null),
							"aria-label": t("common:actions.close"),
							className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-5 space-y-3",
						children: [sequenceModal.customers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 py-4 text-center",
							children: t("shop:catalog.routes.sequenceModal.empty")
						}) : sequenceModal.customers.map((c, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono font-bold text-slate-800",
									children: idx + 1
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-semibold text-slate-900 truncate",
										children: [
											c.fullName,
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-slate-500",
												children: [
													"(",
													c.customerCode,
													")"
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-600 truncate",
										children: c.addressLine1
									})]
								})]
							}), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1 shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: idx === 0,
									onClick: () => moveCustomer(idx, -1),
									"aria-label": t("shop:catalog.routes.sequenceModal.moveUpAria", { name: c.fullName }),
									className: "flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 disabled:opacity-30 cursor-pointer",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "h-3.5 w-3.5" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: idx === sequenceModal.customers.length - 1,
									onClick: () => moveCustomer(idx, 1),
									"aria-label": t("shop:catalog.routes.sequenceModal.moveDownAria", { name: c.fullName }),
									className: "flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 disabled:opacity-30 cursor-pointer",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "h-3.5 w-3.5" })
								})]
							})]
						}, c._id)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-3 border-t border-slate-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSequenceModal(null),
								className: "min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.close")
							}), !isReadOnly && sequenceModal.customers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: reorderMutation.isPending,
								onClick: () => reorderMutation.mutate(),
								className: "min-h-[42px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
								children: reorderMutation.isPending ? t("common:actions.saving") : t("shop:catalog.routes.sequenceModal.saveSequence")
							})]
						})]
					})]
				})
			})
		]
	});
}
export { RoutesPage };
