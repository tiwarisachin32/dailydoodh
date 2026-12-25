import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, Bt as ChevronUp, Ot as Copy, Tt as Download, Ut as ChevronDown, V as Phone, Wt as Check, c as UserCheck, cn as require_react, f as TriangleAlert, j as Search, st as KeyRound, t as X, xt as Eye } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { n as routeApi, t as shopEmployeeApi } from "./shopEmployeeApi-CTuiSdWQ.js";
import { a as STORE_PICKUP_PERMISSION_KEYS, c as getSelectableOperationalModes, d as toggleClientOperationalTrack, i as POS_PERMISSION_KEYS, l as hasAtLeastOneOperationalTrack, n as EMPLOYEE_FINANCIAL_PERMISSION_KEYS, o as deriveClientEmployeeResponsibility, r as HOME_DELIVERY_PERMISSION_KEYS, s as getDefaultPermissionsForEntitledModules } from "./employeePermissions-BXblGiIa.js";
import { C as getTodayIstIsoDate, f as formatMobileDisplay, r as buildTelHref } from "./formatters-CO7nw2SC.js";
// src/features/shop/EmployeesListPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function EmployeesListPage() {
	const { t } = useTranslation(["shop", "common"]);
	const { subscriptionState, moduleEntitlements: authModuleEntitlements } = useAuth();
	const isReadOnly = subscriptionState?.isReadOnly ?? false;
	const queryClient = useQueryClient();
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const [shiftFilter, setShiftFilter] = (0, import_react.useState)("ALL");
	const [responsibilityFilter, setResponsibilityFilter] = (0, import_react.useState)("ALL");
	const [addModalOpen, setAddModalOpen] = (0, import_react.useState)(false);
	const [showAdvancedEmployeeFields, setShowAdvancedEmployeeFields] = (0, import_react.useState)(false);
	const [oneTimeCredentials, setOneTimeCredentials] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(false);
	const [bannerError, setBannerError] = (0, import_react.useState)(null);
	const [form, setForm] = (0, import_react.useState)({
		fullName: "",
		mobile: "",
		email: "",
		whatsappNumber: "",
		locality: "",
		address: "",
		joiningDate: getTodayIstIsoDate(),
		preferredShift: "MORNING",
		assignedRouteIds: [],
		notes: "",
		generateTempPassword: true,
		initialPassword: "",
		permissions: getDefaultPermissionsForEntitledModules(authModuleEntitlements)
	});
	const [formError, setFormError] = (0, import_react.useState)(null);
	const selectedResponsibility = deriveClientEmployeeResponsibility(form.permissions);
	(0, import_react.useEffect)(() => {
		const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
		return () => window.clearTimeout(t);
	}, [searchInput]);
	const employeesQuery = useQuery({
		queryKey: [
			"shop-employees",
			debouncedSearch,
			statusFilter,
			shiftFilter,
			responsibilityFilter
		],
		queryFn: () => shopEmployeeApi.list({
			search: debouncedSearch || void 0,
			status: statusFilter,
			shift: shiftFilter,
			responsibility: responsibilityFilter,
			limit: 100
		})
	});
	const routesQuery = useQuery({
		queryKey: ["shop-routes", "ACTIVE"],
		queryFn: () => routeApi.list("ACTIVE")
	});
	const createMutation = useMutation({
		mutationFn: () => shopEmployeeApi.create({
			fullName: form.fullName.trim(),
			mobile: form.mobile.trim(),
			email: form.email.trim() || null,
			whatsappNumber: form.whatsappNumber.trim() || null,
			locality: form.locality.trim() || null,
			address: form.address.trim() || null,
			joiningDate: form.joiningDate,
			preferredShift: form.preferredShift,
			assignedRouteIds: !form.permissions.canHandleHomeDelivery ? [] : form.assignedRouteIds,
			notes: form.notes.trim() || null,
			operationalResponsibility: selectedResponsibility,
			permissions: form.permissions,
			generateTempPassword: form.generateTempPassword,
			initialPassword: form.generateTempPassword ? void 0 : form.initialPassword
		}),
		onSuccess: async (res) => {
			setAddModalOpen(false);
			setFormError(null);
			if (res.temporaryPassword) setOneTimeCredentials({
				name: res.employee.fullName,
				mobile: res.employee.mobile,
				employeeCode: res.employee.employeeCode,
				temporaryPassword: res.temporaryPassword
			});
			setForm({
				fullName: "",
				mobile: "",
				email: "",
				whatsappNumber: "",
				locality: "",
				address: "",
				joiningDate: getTodayIstIsoDate(),
				preferredShift: "MORNING",
				assignedRouteIds: [],
				notes: "",
				generateTempPassword: true,
				initialPassword: "",
				permissions: getDefaultPermissionsForEntitledModules(effectiveEntitlements)
			});
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["shop-employees"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-subscription"] })
			]);
		},
		onError: (err) => {
			setFormError(err instanceof ApiClientError ? err.message : t("shop:staff.list.addModal.createError"));
		}
	});
	const handleCreateSubmit = (e) => {
		e.preventDefault();
		setFormError(null);
		if (!hasAtLeastOneOperationalTrack(form.permissions)) {
			setFormError(t("shop:staff.atLeastOneTrackError"));
			return;
		}
		if (!form.generateTempPassword && form.initialPassword.length < 8) {
			setFormError(t("shop:staff.list.addModal.passwordMinLengthError"));
			return;
		}
		createMutation.mutate();
	};
	const handleExport = async () => {
		setBannerError(null);
		try {
			await shopEmployeeApi.exportCsv();
		} catch (err) {
			setBannerError(err instanceof ApiClientError ? err.message : t("shop:staff.list.exportError"));
		}
	};
	const handleCopyPassword = async () => {
		if (!oneTimeCredentials) return;
		try {
			await navigator.clipboard.writeText(oneTimeCredentials.temporaryPassword);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 2e3);
		} catch {}
	};
	const usage = employeesQuery.data?.usage;
	const items = employeesQuery.data?.items ?? [];
	const effectiveEntitlements = employeesQuery.data?.moduleEntitlements ?? authModuleEntitlements;
	const canDelivery = effectiveEntitlements ? effectiveEntitlements.canUseHomeDelivery : true;
	const canPickup = effectiveEntitlements ? effectiveEntitlements.canUseStorePickup : false;
	const canPos = effectiveEntitlements ? effectiveEntitlements.canUsePos : false;
	const entitledTrackCount = [
		canDelivery,
		canPickup,
		canPos
	].filter(Boolean).length;
	const selectableResponsibilityModes = getSelectableOperationalModes(effectiveEntitlements);
	const activeRoutes = routesQuery.data ?? [];
	const atEmployeeLimit = usage !== void 0 && usage.remainingEmployeeSlots === 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("shop:staff.list.title"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950",
						role: "alert",
						children: t("shop:staff.list.readOnlyBanner")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold text-slate-900",
									children: t("shop:staff.list.headerTitle")
								}), usage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-0.5 text-xs text-slate-600 tabular-nums",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono font-semibold text-slate-900",
										children: t("shop:staff.list.capacitySummaryPre", {
											active: usage.activeEmployees,
											limit: usage.employeeLimit
										})
									}), t("shop:staff.list.capacitySummaryPost", { remaining: usage.remainingEmployeeSlots })]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void handleExport(),
										className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4 text-slate-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.exportCsv") })]
									}), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: atEmployeeLimit,
										onClick: () => {
											setFormError(null);
											setShowAdvancedEmployeeFields(false);
											setForm((f) => ({
												...f,
												permissions: getDefaultPermissionsForEntitledModules(effectiveEntitlements)
											}));
											setAddModalOpen(true);
										},
										className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.addEmployee") })]
									})]
								})]
							}),
							atEmployeeLimit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold",
										children: t("shop:staff.list.limitReachedTitle", {
											active: usage.activeEmployees,
											limit: usage.employeeLimit
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-0.5",
										children: t("shop:staff.list.limitReachedBody")
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
									to: "/shop/subscription",
									className: "rounded-xl border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-950 hover:bg-amber-100 whitespace-nowrap",
									children: t("shop:staff.list.upgradePlan")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "search",
											value: searchInput,
											onChange: (e) => setSearchInput(e.target.value),
											placeholder: t("shop:staff.list.searchPlaceholder"),
											className: "w-full min-h-[42px] rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										"aria-label": t("shop:staff.list.filterStatusAria"),
										value: statusFilter,
										onChange: (e) => setStatusFilter(e.target.value),
										className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "ALL",
												children: t("shop:staff.list.allStatuses")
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
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										"aria-label": t("shop:staff.list.filterShiftAria"),
										value: shiftFilter,
										onChange: (e) => setShiftFilter(e.target.value),
										className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "ALL",
												children: t("shop:staff.list.allShifts")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "MORNING",
												children: t("shop:staff.shifts.MORNING")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "EVENING",
												children: t("shop:staff.shifts.EVENING")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "BOTH",
												children: t("shop:staff.shifts.BOTH_SHORT")
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										"aria-label": t("shop:staff.list.filterResponsibilityAria"),
										value: responsibilityFilter,
										onChange: (e) => setResponsibilityFilter(e.target.value),
										className: "min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium bg-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "ALL",
											children: t("shop:staff.responsibilities.ALL")
										}), selectableResponsibilityModes.map((mode) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: mode,
											children: t(`shop:staff.responsibilities.${mode}`)
										}, mode))]
									})
								]
							})
						]
					}),
					bannerError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800",
						children: bannerError
					}),
					employeesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:staff.list.loading") }),
					employeesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
						children: employeesQuery.error instanceof Error ? employeesQuery.error.message : t("shop:staff.list.loadError")
					}),
					employeesQuery.data && items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						title: t("shop:staff.list.emptyTitle"),
						description: t("shop:staff.list.emptyDescription"),
						action: !isReadOnly && !atEmployeeLimit ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setAddModalOpen(true),
							className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.addEmployee") })]
						}) : void 0
					}),
					employeesQuery.data && items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hidden lg:block overflow-x-auto rounded-2xl border border-slate-200 bg-white",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3",
										children: t("shop:staff.list.table.code")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3",
										children: t("shop:staff.list.table.employeeName")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3",
										children: t("shop:staff.list.table.mobile")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3",
										children: t("shop:staff.list.table.shift")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3",
										children: t("shop:staff.list.table.customers")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3",
										children: t("shop:staff.list.table.routes")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3",
										children: t("shop:staff.list.table.joiningDate")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3",
										children: t("shop:staff.list.table.status")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-4 py-3 text-right",
										children: t("shop:staff.list.table.actions")
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: items.map((emp) => {
									const telHref = buildTelHref(emp.mobile);
									const empResponsibility = emp.operationalResponsibility ?? deriveClientEmployeeResponsibility(emp.permissions);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-slate-50/70",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 font-mono text-xs font-semibold text-slate-700",
												children: emp.employeeCode
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-4 py-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: `/shop/employees/${emp._id}`,
													className: "font-semibold text-slate-900 hover:text-teal-700",
													children: emp.fullName
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500 mt-0.5",
													children: t(`shop:staff.responsibilities.${empResponsibility}`)
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 font-mono text-xs text-slate-700 tabular-nums",
												children: formatMobileDisplay(emp.mobile)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 text-xs text-slate-700",
												children: t(`shop:staff.shifts.${emp.preferredShift}`)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 font-mono text-xs font-semibold text-slate-900 tabular-nums",
												children: emp.assignedCustomerCounts?.total ?? 0
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 text-xs text-slate-600",
												children: (emp.assignedRoutes ?? []).length > 0 ? emp.assignedRoutes.map((r) => r.routeName).join(", ") : "—"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 font-mono text-xs text-slate-600 tabular-nums",
												children: emp.joiningDate
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: emp.status })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-4 py-3 text-right",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "inline-flex items-center gap-1.5",
													children: [telHref && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
														href: telHref,
														title: t("shop:staff.list.table.callTitle"),
														className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-4 w-4" })
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
														to: `/shop/employees/${emp._id}`,
														className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.table.manage") })]
													})]
												})
											})
										]
									}, emp._id);
								})
							})]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3 lg:hidden",
						children: items.map((emp) => {
							const telHref = buildTelHref(emp.mobile);
							const empResponsibility = emp.operationalResponsibility ?? deriveClientEmployeeResponsibility(emp.permissions);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
												to: `/shop/employees/${emp._id}`,
												className: "text-sm font-bold text-slate-900 hover:text-teal-700",
												children: emp.fullName
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-mono text-xs text-slate-500 tabular-nums",
												children: [
													emp.employeeCode,
													" · ",
													formatMobileDisplay(emp.mobile)
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-600 mt-0.5",
												children: t(`shop:staff.responsibilities.${empResponsibility}`)
											})
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: emp.status })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.card.shiftLabel", { shift: t(`shop:staff.shifts.${emp.preferredShift}`) }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												t("shop:staff.list.card.assignedCustomers"),
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
													className: "font-mono text-slate-900",
													children: emp.assignedCustomerCounts?.total ?? 0
												})
											] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.card.joinedLabel", { date: emp.joiningDate }) })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap gap-2",
										children: [telHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: telHref,
											className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.call") })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: `/shop/employees/${emp._id}`,
											className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.card.manageEmployee") })]
										})]
									})
								]
							}, emp._id);
						})
					})] })
				]
			}),
			addModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "add-employee-title",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "add-employee-title",
							className: "text-base font-semibold text-slate-900",
							children: t("shop:staff.list.addModal.title")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: t("shop:staff.list.addModal.subtitle")
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setAddModalOpen(false),
							"aria-label": t("common:actions.close"),
							className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleCreateSubmit,
						className: "p-5 space-y-4",
						children: [
							formError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
								role: "alert",
								children: formError
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:staff.list.addModal.fullNameLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										required: true,
										value: form.fullName,
										onChange: (e) => setForm((f) => ({
											...f,
											fullName: e.target.value
										})),
										className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:staff.list.addModal.loginMobileLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "tel",
										required: true,
										value: form.mobile,
										onChange: (e) => setForm((f) => ({
											...f,
											mobile: e.target.value
										})),
										placeholder: t("shop:staff.list.addModal.mobilePlaceholder"),
										className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "sm:col-span-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-medium text-slate-700 mb-1",
											children: t("shop:staff.list.addModal.preferredShiftLabel")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: form.preferredShift,
											onChange: (e) => setForm((f) => ({
												...f,
												preferredShift: e.target.value
											})),
											className: "w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "MORNING",
													children: t("shop:staff.shifts.MORNING")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "EVENING",
													children: t("shop:staff.shifts.EVENING")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "BOTH",
													children: t("shop:staff.shifts.BOTH")
												})
											]
										})]
									})
								]
							}),
							entitledTrackCount > 1 || !hasAtLeastOneOperationalTrack(form.permissions) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold text-slate-900",
											children: t("shop:staff.responsibilityHeading")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-medium text-teal-800",
											children: hasAtLeastOneOperationalTrack(form.permissions) ? t(`shop:staff.responsibilities.${selectedResponsibility}`) : t("shop:staff.noTrackSelected")
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-1 gap-2 sm:grid-cols-3",
										children: [
											{
												track: "delivery",
												checked: form.permissions.canHandleHomeDelivery,
												entitled: canDelivery,
												label: t("shop:staff.tracks.homeDelivery")
											},
											{
												track: "pickup",
												checked: form.permissions.canHandleStorePickup,
												entitled: canPickup,
												label: t("shop:staff.tracks.storePickup")
											},
											{
												track: "pos",
												checked: form.permissions.canHandlePosSales,
												entitled: canPos,
												label: t("shop:staff.tracks.posSales")
											}
										].map((item) => {
											const isDisabled = !item.entitled && !item.checked;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: `flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${isDisabled ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 opacity-75" : item.checked ? "cursor-pointer border-teal-700 bg-teal-50 text-teal-900 font-semibold" : "cursor-pointer border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													disabled: isDisabled,
													checked: item.checked,
													onChange: (e) => {
														const checked = e.target.checked;
														setForm((f) => {
															const nextPermissions = toggleClientOperationalTrack(f.permissions, item.track, checked);
															return {
																...f,
																assignedRouteIds: !nextPermissions.canHandleHomeDelivery ? [] : f.assignedRouteIds,
																permissions: nextPermissions
															};
														});
													},
													className: "h-4 w-4 rounded text-teal-700"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label }), !item.entitled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[10px] font-normal text-slate-500",
													children: t("shop:staff.modules.notEntitledHint")
												})] })]
											}, item.track);
										})
									}),
									(!canDelivery || !canPickup || !canPos) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: t("shop:staff.modules.entitlementGateHint")
									})
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-600",
									children: t("shop:staff.responsibilityHeading")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-teal-800",
									children: t(`shop:staff.responsibilities.${selectedResponsibility}`)
								})]
							}),
							!form.permissions.canHandleHomeDelivery ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("shop:staff.routeNotRequiredNonDelivery")
							}) : activeRoutes.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-slate-700 mb-1.5",
								children: t("shop:staff.list.addModal.assignedRoutesLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-2",
								children: activeRoutes.map((r) => {
									const checked = form.assignedRouteIds.includes(r._id);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked,
											onChange: (e) => setForm((f) => ({
												...f,
												assignedRouteIds: e.target.checked ? [...f.assignedRouteIds, r._id] : f.assignedRouteIds.filter((id) => id !== r._id)
											})),
											className: "h-3.5 w-3.5 rounded text-teal-700"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											r.routeCode,
											" · ",
											r.routeName
										] })]
									}, r._id);
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-2 text-xs font-semibold text-slate-900 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: form.generateTempPassword,
										onChange: (e) => setForm((f) => ({
											...f,
											generateTempPassword: e.target.checked
										})),
										className: "h-4 w-4 rounded text-teal-700"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.addModal.autoGenPasswordLabel") })]
								}), !form.generateTempPassword && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:staff.list.addModal.initialPasswordLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "password",
									required: true,
									minLength: 8,
									value: form.initialPassword,
									onChange: (e) => setForm((f) => ({
										...f,
										initialPassword: e.target.value
									})),
									placeholder: t("shop:staff.list.addModal.initialPasswordPlaceholder"),
									className: "w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-expanded": showAdvancedEmployeeFields,
									onClick: () => setShowAdvancedEmployeeFields((prev) => !prev),
									className: "flex w-full min-h-[44px] items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100/70 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.addModal.advancedToggleLabel") }), showAdvancedEmployeeFields ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-4 w-4 shrink-0 text-slate-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4 shrink-0 text-slate-500" })]
								}), showAdvancedEmployeeFields && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-t border-slate-200 bg-white p-3.5 space-y-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:staff.list.addModal.joiningDateLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "date",
												required: true,
												value: form.joiningDate,
												onChange: (e) => setForm((f) => ({
													...f,
													joiningDate: e.target.value
												})),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:staff.list.addModal.whatsappLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "tel",
												value: form.whatsappNumber,
												onChange: (e) => setForm((f) => ({
													...f,
													whatsappNumber: e.target.value
												})),
												placeholder: t("shop:staff.list.addModal.whatsappPlaceholder"),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:staff.list.addModal.emailLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "email",
												value: form.email,
												onChange: (e) => setForm((f) => ({
													...f,
													email: e.target.value
												})),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:staff.list.addModal.localityLabel")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: form.locality,
												onChange: (e) => setForm((f) => ({
													...f,
													locality: e.target.value
												})),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-medium text-slate-700 mb-1",
													children: t("shop:staff.list.addModal.addressLabel")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													value: form.address,
													onChange: (e) => setForm((f) => ({
														...f,
														address: e.target.value
													})),
													className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
												})]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 p-3.5 space-y-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs font-semibold text-slate-900",
												children: t("shop:staff.list.addModal.permissionsTitle")
											}),
											form.permissions.canHandleHomeDelivery && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-semibold uppercase tracking-wide text-slate-500",
													children: t("shop:staff.permissionGroups.homeDelivery")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs",
													children: HOME_DELIVERY_PERMISSION_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "flex items-center gap-2 text-slate-700 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "checkbox",
															checked: form.permissions[key],
															onChange: (e) => setForm((f) => ({
																...f,
																permissions: {
																	...f.permissions,
																	[key]: e.target.checked
																}
															})),
															className: "h-4 w-4 rounded text-teal-700"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`shop:staff.list.addModal.permissions.${key}`) })]
													}, key))
												})]
											}),
											form.permissions.canHandleStorePickup && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1.5 border-t border-slate-100 pt-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-semibold uppercase tracking-wide text-slate-500",
													children: t("shop:staff.permissionGroups.storePickup")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs",
													children: STORE_PICKUP_PERMISSION_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "flex items-center gap-2 text-slate-700 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "checkbox",
															checked: form.permissions[key],
															onChange: (e) => setForm((f) => ({
																...f,
																permissions: {
																	...f.permissions,
																	[key]: e.target.checked
																}
															})),
															className: "h-4 w-4 rounded text-teal-700"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`shop:staff.list.addModal.permissions.${key}`) })]
													}, key))
												})]
											}),
											form.permissions.canHandlePosSales && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1.5 border-t border-slate-100 pt-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-semibold uppercase tracking-wide text-slate-500",
													children: t("shop:staff.permissionGroups.posSales")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs",
													children: POS_PERMISSION_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "flex items-center gap-2 text-slate-700 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "checkbox",
															checked: form.permissions[key],
															onChange: (e) => setForm((f) => ({
																...f,
																permissions: {
																	...f.permissions,
																	[key]: e.target.checked
																}
															})),
															className: "h-4 w-4 rounded text-teal-700"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`shop:staff.list.addModal.permissions.${key}`) })]
													}, key))
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1.5 border-t border-slate-100 pt-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-semibold uppercase tracking-wide text-slate-500",
													children: t("shop:staff.permissionGroups.financial")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs",
													children: EMPLOYEE_FINANCIAL_PERMISSION_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: "flex items-center gap-2 text-slate-700 cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
															type: "checkbox",
															checked: form.permissions[key],
															onChange: (e) => setForm((f) => ({
																...f,
																permissions: {
																	...f.permissions,
																	[key]: e.target.checked
																}
															})),
															className: "h-4 w-4 rounded text-teal-700"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t(`shop:staff.list.addModal.permissions.${key}`) })]
													}, key))
												})]
											})
										]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2.5 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setAddModalOpen(false),
									className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer",
									children: t("common:actions.cancel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									disabled: createMutation.isPending,
									className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
									children: createMutation.isPending ? t("shop:staff.list.addModal.creating") : t("shop:staff.list.addModal.createButton")
								})]
							})
						]
					})]
				})
			}),
			oneTimeCredentials && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5 text-teal-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "h-5 w-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold",
								children: t("shop:staff.list.credentialsModal.title")
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-600",
							children: [
								t("shop:staff.list.credentialsModal.bodyBefore"),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: oneTimeCredentials.name }),
								" (",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono",
									children: oneTimeCredentials.employeeCode
								}),
								t("shop:staff.list.credentialsModal.bodyAfter")
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-slate-500",
								children: t("shop:staff.list.credentialsModal.loginMobileLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono font-semibold text-slate-900",
								children: oneTimeCredentials.mobile
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-500",
									children: t("shop:staff.list.credentialsModal.tempPasswordLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono font-bold text-slate-900",
									children: oneTimeCredentials.temporaryPassword
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => void handleCopyPassword(),
									className: "inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer",
									children: copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5 text-emerald-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.credentialsModal.copied") })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.credentialsModal.copy") })] })
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-end",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setOneTimeCredentials(null),
								className: "min-h-[42px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
								children: t("shop:staff.list.credentialsModal.savedButton")
							})
						})
					]
				})
			})
		]
	});
}
export { EmployeesListPage };
