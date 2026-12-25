import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { H as PenLine, Jt as CalendarPlus, M as RotateCcw, Ot as Copy, Rt as CircleCheck, V as Phone, Wt as Check, a as UserX, c as UserCheck, cn as require_react, f as TriangleAlert, nn as ArrowLeft, pt as History, st as KeyRound, t as X, w as ShieldCheck } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { l as useParams, n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { n as routeApi, t as shopEmployeeApi } from "./shopEmployeeApi-CTuiSdWQ.js";
import { a as STORE_PICKUP_PERMISSION_KEYS, d as toggleClientOperationalTrack, i as POS_PERMISSION_KEYS, l as hasAtLeastOneOperationalTrack, n as EMPLOYEE_FINANCIAL_PERMISSION_KEYS, o as deriveClientEmployeeResponsibility, r as HOME_DELIVERY_PERMISSION_KEYS, t as DEFAULT_EMPLOYEE_PERMISSIONS, u as normalizeClientEmployeePermissions } from "./employeePermissions-BXblGiIa.js";
import { C as getTodayIstIsoDate, d as formatLeaveTypeLabel, f as formatMobileDisplay, r as buildTelHref, t as addDaysToIsoDate, u as formatIstDate, v as formatShiftScopeLabel } from "./formatters-CO7nw2SC.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { n as operationsApi } from "./operationsApi-BxS7o_Ki.js";
// src/features/shop/EmployeeLeaveTab.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function EmployeeLeaveTab({ employee, otherActiveEmployees, isReadOnly }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const todayIst = getTodayIstIsoDate();
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const [banner, setBanner] = (0, import_react.useState)(null);
	const [modalOpen, setModalOpen] = (0, import_react.useState)(false);
	const [editingLeave, setEditingLeave] = (0, import_react.useState)(null);
	const [leaveType, setLeaveType] = (0, import_react.useState)("PLANNED");
	const [startDate, setStartDate] = (0, import_react.useState)(todayIst);
	const [endDateInclusive, setEndDateInclusive] = (0, import_react.useState)(todayIst);
	const [applicableShift, setApplicableShift] = (0, import_react.useState)("ALL_SHIFTS");
	const [reason, setReason] = (0, import_react.useState)("");
	const [notes, setNotes] = (0, import_react.useState)("");
	const [previewData, setPreviewData] = (0, import_react.useState)(null);
	const [replacementStrategy, setReplacementStrategy] = (0, import_react.useState)("SINGLE_EMPLOYEE");
	const [singleReplacementId, setSingleReplacementId] = (0, import_react.useState)("");
	const [routeAssignmentsMap, setRouteAssignmentsMap] = (0, import_react.useState)({});
	const [customerAssignmentsMap, setCustomerAssignmentsMap] = (0, import_react.useState)({});
	const [splitRows, setSplitRows] = (0, import_react.useState)([]);
	const [formError, setFormError] = (0, import_react.useState)(null);
	const [coverageLeave, setCoverageLeave] = (0, import_react.useState)(null);
	const [coveragePreview, setCoveragePreview] = (0, import_react.useState)(null);
	const [editAssignment, setEditAssignment] = (0, import_react.useState)(null);
	const [editAssignmentEmpId, setEditAssignmentEmpId] = (0, import_react.useState)("");
	const [editAssignmentReason, setEditAssignmentReason] = (0, import_react.useState)("");
	const [endEarlyTarget, setEndEarlyTarget] = (0, import_react.useState)(null);
	const [endEarlyDate, setEndEarlyDate] = (0, import_react.useState)(todayIst);
	const [endEarlyReason, setEndEarlyReason] = (0, import_react.useState)(() => t("shop:staff.leaves.endEarlyModal.defaultReason"));
	const [cancelTarget, setCancelTarget] = (0, import_react.useState)(null);
	const [cancelReason, setCancelReason] = (0, import_react.useState)("");
	const [auditLeaveId, setAuditLeaveId] = (0, import_react.useState)(null);
	const leavesQuery = useQuery({
		queryKey: [
			"employee-leaves",
			employee._id,
			statusFilter
		],
		queryFn: () => operationsApi.listEmployeeLeaves(employee._id, { status: statusFilter })
	});
	const auditQuery = useQuery({
		queryKey: ["employee-leave-detail", auditLeaveId],
		queryFn: () => operationsApi.getEmployeeLeaveDetail(auditLeaveId),
		enabled: Boolean(auditLeaveId)
	});
	const invalidateAll = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: ["employee-leaves", employee._id] }),
			queryClient.invalidateQueries({ queryKey: ["shop-employee-detail", employee._id] }),
			queryClient.invalidateQueries({ queryKey: ["daily-requirements"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-deliveries"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-deliveries-summary"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
			queryClient.invalidateQueries({ queryKey: ["operations-calendar"] }),
			queryClient.invalidateQueries({ queryKey: ["operations-summary"] })
		]);
	};
	const resetCoverageInputs = () => {
		setReplacementStrategy("SINGLE_EMPLOYEE");
		setSingleReplacementId("");
		setRouteAssignmentsMap({});
		setCustomerAssignmentsMap({});
		setSplitRows([]);
	};
	const openCreateModal = () => {
		setEditingLeave(null);
		setLeaveType("PLANNED");
		setStartDate(todayIst);
		setEndDateInclusive(addDaysToIsoDate(todayIst, 1));
		setApplicableShift("ALL_SHIFTS");
		setReason("");
		setNotes("");
		setPreviewData(null);
		setFormError(null);
		resetCoverageInputs();
		setModalOpen(true);
	};
	const openEditModal = (leave) => {
		setEditingLeave(leave);
		setLeaveType(leave.leaveType);
		setStartDate(leave.startDate);
		setEndDateInclusive(leave.endDateInclusive);
		setApplicableShift(leave.applicableShift);
		setReason(leave.reason);
		setNotes(leave.notes ?? "");
		setPreviewData(null);
		setFormError(null);
		setModalOpen(true);
	};
	const openCoverageModal = async (leave) => {
		setCoverageLeave(leave);
		setCoveragePreview(null);
		setFormError(null);
		resetCoverageInputs();
		try {
			const prev = await operationsApi.previewEmployeeLeave({
				employeeId: employee._id,
				startDate: leave.startDate,
				endDateInclusive: leave.endDateInclusive,
				applicableShift: leave.applicableShift,
				excludeLeaveId: leave._id
			});
			setCoveragePreview(prev);
			const avail = prev.candidateReplacements.find((c) => c.isAvailable);
			if (avail) setSingleReplacementId(avail._id);
		} catch (err) {
			setFormError(err instanceof ApiClientError ? err.message : t("shop:staff.leaves.messages.previewLoadError"));
		}
	};
	const buildCoveragePayload = (prev) => {
		if (replacementStrategy === "UNASSIGNED") return { replacementStrategy: "UNASSIGNED" };
		if (replacementStrategy === "SINGLE_EMPLOYEE") {
			if (!singleReplacementId) throw new Error(t("shop:staff.leaves.messages.selectReplacementError"));
			return {
				replacementStrategy: "SINGLE_EMPLOYEE",
				replacementEmployeeId: singleReplacementId
			};
		}
		if (replacementStrategy === "PER_ROUTE") return {
			replacementStrategy: "PER_ROUTE",
			routeAssignments: prev.affectedRoutes.map((r) => ({
				routeId: r.routeId,
				replacementEmployeeId: routeAssignmentsMap[r.routeId] || null
			}))
		};
		if (replacementStrategy === "PER_CUSTOMER") return {
			replacementStrategy: "PER_CUSTOMER",
			customerAssignments: prev.affectedCustomers.map((c) => ({
				customerId: c._id,
				replacementEmployeeId: customerAssignmentsMap[c._id] || null
			}))
		};
		return {
			replacementStrategy: "SPLIT_EMPLOYEES",
			splitAssignments: splitRows.map((row) => ({
				assignmentScope: row.assignmentScope,
				customerId: row.assignmentScope === "SPECIFIC_CUSTOMER" ? row.customerId || null : null,
				routeId: row.assignmentScope === "SPECIFIC_ROUTE" ? row.routeId || null : null,
				replacementEmployeeId: row.replacementEmployeeId || null
			}))
		};
	};
	const previewMutation = useMutation({
		mutationFn: () => operationsApi.previewEmployeeLeave({
			employeeId: employee._id,
			startDate,
			endDateInclusive,
			applicableShift,
			excludeLeaveId: editingLeave?._id
		}),
		onSuccess: (data) => {
			setFormError(null);
			setPreviewData(data);
			const firstAvail = data.candidateReplacements.find((c) => c.isAvailable);
			if (!singleReplacementId && firstAvail) setSingleReplacementId(firstAvail._id);
			if (splitRows.length === 0) setSplitRows([{
				assignmentScope: "ALL_ASSIGNED_CUSTOMERS",
				customerId: "",
				routeId: "",
				replacementEmployeeId: firstAvail?._id ?? ""
			}]);
		},
		onError: (err) => {
			setPreviewData(null);
			setFormError(err instanceof ApiClientError ? err.message : t("shop:staff.leaves.messages.previewError"));
		}
	});
	const saveMutation = useMutation({
		mutationFn: async () => {
			if (!reason.trim()) throw new Error(t("shop:staff.leaves.messages.reasonRequired"));
			if (editingLeave) return operationsApi.updateEmployeeLeave(editingLeave._id, {
				startDate,
				endDateInclusive,
				applicableShift,
				leaveType,
				reason: reason.trim(),
				notes: notes.trim() || null,
				expectedVersion: editingLeave.version
			});
			if (!previewData) throw new Error(t("shop:staff.leaves.messages.previewRequired"));
			const coverage = buildCoveragePayload(previewData);
			return operationsApi.createEmployeeLeave(employee._id, {
				startDate,
				endDateInclusive,
				applicableShift,
				leaveType,
				reason: reason.trim(),
				notes: notes.trim() || null,
				...coverage,
				autoReconcileToday: true
			});
		},
		onSuccess: async () => {
			setModalOpen(false);
			setPreviewData(null);
			setBanner({
				type: "success",
				text: editingLeave ? t("shop:staff.leaves.messages.updated") : t("shop:staff.leaves.messages.scheduled")
			});
			await invalidateAll();
		},
		onError: (err) => {
			setFormError(err instanceof ApiClientError || err instanceof Error ? err.message : t("shop:staff.leaves.messages.saveError"));
		}
	});
	const assignCoverageMutation = useMutation({
		mutationFn: async () => {
			if (!coverageLeave || !coveragePreview) throw new Error(t("shop:staff.leaves.messages.coveragePreviewNotReady"));
			const coverage = buildCoveragePayload(coveragePreview);
			return operationsApi.assignLeaveCoverage(coverageLeave._id, {
				...coverage,
				replaceExisting: true
			});
		},
		onSuccess: async () => {
			setCoverageLeave(null);
			setCoveragePreview(null);
			setBanner({
				type: "success",
				text: t("shop:staff.leaves.messages.coverageUpdated")
			});
			await invalidateAll();
		},
		onError: (err) => {
			setFormError(err instanceof ApiClientError || err instanceof Error ? err.message : t("shop:staff.leaves.messages.coverageError"));
		}
	});
	const updateAssignmentMutation = useMutation({
		mutationFn: () => operationsApi.updateTemporaryAssignment(editAssignment._id, {
			replacementEmployeeId: editAssignmentEmpId || null,
			reason: editAssignmentReason.trim() || "Updated replacement employee",
			expectedVersion: editAssignment.version
		}),
		onSuccess: async () => {
			setEditAssignment(null);
			setBanner({
				type: "success",
				text: t("shop:staff.leaves.messages.assignmentUpdated")
			});
			await invalidateAll();
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:staff.leaves.messages.assignmentUpdateError")
			});
		}
	});
	const cancelAssignmentMutation = useMutation({
		mutationFn: (assignmentId) => operationsApi.cancelTemporaryAssignment(assignmentId, { reason: "Coverage cancelled by shop owner" }),
		onSuccess: async () => {
			setBanner({
				type: "success",
				text: t("shop:staff.leaves.messages.assignmentCancelled")
			});
			await invalidateAll();
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:staff.leaves.messages.assignmentCancelError")
			});
		}
	});
	const endEarlyMutation = useMutation({
		mutationFn: () => operationsApi.endEmployeeLeaveEarly(endEarlyTarget._id, {
			endDateInclusive: endEarlyDate,
			reason: endEarlyReason.trim() || "Ended early",
			expectedVersion: endEarlyTarget.version
		}),
		onSuccess: async () => {
			setEndEarlyTarget(null);
			setBanner({
				type: "success",
				text: t("shop:staff.leaves.messages.endedEarly")
			});
			await invalidateAll();
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:staff.leaves.messages.endEarlyError")
			});
		}
	});
	const cancelLeaveMutation = useMutation({
		mutationFn: () => operationsApi.cancelEmployeeLeave(cancelTarget._id, {
			reason: cancelReason.trim() || "Leave cancelled by shop owner",
			expectedVersion: cancelTarget.version
		}),
		onSuccess: async () => {
			setCancelTarget(null);
			setBanner({
				type: "success",
				text: t("shop:staff.leaves.messages.leaveCancelled")
			});
			await invalidateAll();
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:staff.leaves.messages.cancelError")
			});
		}
	});
	const handleLeaveSubmit = (e) => {
		e.preventDefault();
		if (!previewData) {
			previewMutation.mutate();
			return;
		}
		saveMutation.mutate();
	};
	const renderCoverageControls = (prev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-semibold text-slate-900",
				children: t("shop:staff.leaves.strategies.heading")
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 gap-1.5 sm:grid-cols-2",
				children: [
					"SINGLE_EMPLOYEE",
					"PER_ROUTE",
					"PER_CUSTOMER",
					"SPLIT_EMPLOYEES",
					"UNASSIGNED"
				].map((val) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "radio",
						name: "replacementStrategy",
						checked: replacementStrategy === val,
						onChange: () => setReplacementStrategy(val),
						className: "text-teal-700"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium text-slate-800",
						children: t(`shop:staff.leaves.strategies.${val}`)
					})]
				}, val))
			}),
			replacementStrategy === "SINGLE_EMPLOYEE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				className: "block text-xs font-medium text-slate-700 mb-1",
				children: t("shop:staff.leaves.strategies.selectReplacementLabel")
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
				value: singleReplacementId,
				onChange: (e) => setSingleReplacementId(e.target.value),
				className: "w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: "",
					children: t("shop:staff.leaves.strategies.selectActivePlaceholder")
				}), prev.candidateReplacements.map((cand) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
					value: cand._id,
					disabled: !cand.isAvailable,
					children: [
						cand.employeeCode,
						" · ",
						cand.fullName,
						" ",
						t("shop:staff.leaves.strategies.custCountShort", { count: cand.currentAssignedCustomersCount }),
						!cand.isAvailable && cand.conflictReason ? ` — ${cand.conflictReason}` : ""
					]
				}, cand._id))]
			})] }),
			replacementStrategy === "PER_ROUTE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-2",
				children: prev.affectedRoutes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-slate-500",
					children: t("shop:staff.leaves.strategies.noRoutesMessage")
				}) : prev.affectedRoutes.map((rt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-medium text-slate-800",
						children: [
							rt.routeCode,
							" · ",
							rt.routeName,
							" ",
							t("shop:staff.leaves.strategies.custCountShort", { count: rt.assignedCustomersCount })
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: routeAssignmentsMap[rt.routeId] ?? "",
						onChange: (e) => setRouteAssignmentsMap((m) => ({
							...m,
							[rt.routeId]: e.target.value
						})),
						className: "min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: t("shop:staff.leaves.strategies.leaveUnassigned")
						}), prev.candidateReplacements.map((cand) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: cand._id,
							disabled: !cand.isAvailable,
							children: [
								cand.employeeCode,
								" · ",
								cand.fullName,
								!cand.isAvailable ? t("shop:staff.leaves.strategies.unavailableSuffix") : ""
							]
						}, cand._id))]
					})]
				}, rt.routeId))
			}),
			replacementStrategy === "PER_CUSTOMER" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "max-h-56 overflow-y-auto space-y-2",
				children: prev.affectedCustomers.map((cust) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-medium text-slate-900",
						children: [
							cust.customerCode,
							" · ",
							cust.fullName
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[11px] text-slate-500",
						children: [
							cust.routeName ?? t("shop:staff.leaves.strategies.noRoute"),
							" ",
							"· ",
							t(`shop:staff.shifts.${cust.preferredShift}`)
						]
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: customerAssignmentsMap[cust._id] ?? "",
						onChange: (e) => setCustomerAssignmentsMap((m) => ({
							...m,
							[cust._id]: e.target.value
						})),
						className: "min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: t("shop:staff.leaves.strategies.leaveUnassigned")
						}), prev.candidateReplacements.map((cand) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: cand._id,
							disabled: !cand.isAvailable,
							children: [
								cand.employeeCode,
								" · ",
								cand.fullName
							]
						}, cand._id))]
					})]
				}, cust._id))
			}),
			replacementStrategy === "SPLIT_EMPLOYEES" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [splitRows.map((row, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 gap-2 sm:grid-cols-3 rounded-lg border border-slate-200 bg-white p-2.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: row.assignmentScope,
							onChange: (e) => {
								const scope = e.target.value;
								setSplitRows((rows) => rows.map((r, i) => i === idx ? {
									...r,
									assignmentScope: scope
								} : r));
							},
							className: "min-h-[36px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ALL_ASSIGNED_CUSTOMERS",
									children: t("shop:staff.leaves.strategies.scopeAllOption")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "SPECIFIC_ROUTE",
									children: t("shop:staff.leaves.strategies.scopeRouteOption")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "SPECIFIC_CUSTOMER",
									children: t("shop:staff.leaves.strategies.scopeCustomerOption")
								})
							]
						}),
						row.assignmentScope === "SPECIFIC_ROUTE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: row.routeId,
							onChange: (e) => setSplitRows((rows) => rows.map((r, i) => i === idx ? {
								...r,
								routeId: e.target.value
							} : r)),
							className: "min-h-[36px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: t("shop:staff.leaves.strategies.selectRoutePlaceholder")
							}), prev.affectedRoutes.map((rt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: rt.routeId,
								children: rt.routeName
							}, rt.routeId))]
						}),
						row.assignmentScope === "SPECIFIC_CUSTOMER" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: row.customerId,
							onChange: (e) => setSplitRows((rows) => rows.map((r, i) => i === idx ? {
								...r,
								customerId: e.target.value
							} : r)),
							className: "min-h-[36px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: t("shop:staff.leaves.strategies.selectCustomerPlaceholder")
							}), prev.affectedCustomers.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: c._id,
								children: [
									c.customerCode,
									" · ",
									c.fullName
								]
							}, c._id))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: row.replacementEmployeeId,
								onChange: (e) => setSplitRows((rows) => rows.map((r, i) => i === idx ? {
									...r,
									replacementEmployeeId: e.target.value
								} : r)),
								className: "flex-1 min-h-[36px] rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: t("shop:staff.leaves.unassigned")
								}), prev.candidateReplacements.map((cand) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: cand._id,
									disabled: !cand.isAvailable,
									children: [
										cand.employeeCode,
										" · ",
										cand.fullName
									]
								}, cand._id))]
							}), splitRows.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSplitRows((rows) => rows.filter((_, i) => i !== idx)),
								className: "text-red-700 px-1.5 py-1 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
							})]
						})
					]
				}, idx)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setSplitRows((rows) => [...rows, {
						assignmentScope: "SPECIFIC_ROUTE",
						customerId: "",
						routeId: prev.affectedRoutes[0]?.routeId ?? "",
						replacementEmployeeId: ""
					}]),
					className: "text-xs font-semibold text-teal-700 hover:underline cursor-pointer",
					children: t("shop:staff.leaves.strategies.addSplitRule")
				})]
			})
		]
	});
	const leaves = leavesQuery.data?.items ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			banner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				className: `rounded-2xl border p-3.5 text-xs font-medium flex items-center justify-between gap-2 ${banner.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: banner.text }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setBanner(null),
					className: "cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-start justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm font-semibold text-slate-900",
							children: t("shop:staff.leaves.heading")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-slate-600",
							children: t("shop:staff.leaves.subtitle")
						})] }), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: openCreateModal,
							className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarPlus, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.leaves.scheduleLeave") })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-slate-500",
							children: t("shop:staff.leaves.showingCount", { count: leaves.length })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							"aria-label": t("shop:staff.leaves.filterAria"),
							value: statusFilter,
							onChange: (e) => setStatusFilter(e.target.value),
							className: "min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ALL",
									children: t("shop:staff.leaves.filterAll")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "SCHEDULED",
									children: t("shop:staff.leaves.filterScheduled")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "CANCELLED",
									children: t("shop:staff.leaves.filterCancelled")
								})
							]
						})]
					}),
					leavesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:staff.leaves.loading") }),
					leavesQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
						children: leavesQuery.error instanceof Error ? leavesQuery.error.message : t("shop:staff.leaves.loadError")
					}),
					leavesQuery.data && leaves.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						title: t("shop:staff.leaves.emptyTitle"),
						description: t("shop:staff.leaves.emptyDescription")
					}),
					leaves.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3",
						children: leaves.map((lv) => {
							const canMutate = !isReadOnly && lv.status === "SCHEDULED" && (lv.displayState === "UPCOMING" || lv.displayState === "IN_EFFECT");
							const assignments = lv.temporaryAssignments ?? [];
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: "rounded-xl border border-slate-200 p-4 space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-start justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-sm font-semibold text-slate-900",
														children: formatLeaveTypeLabel(lv.leaveType)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono text-xs text-slate-600 tabular-nums",
														children: lv.startDate === lv.endDateInclusive ? lv.startDate : `${lv.startDate} → ${lv.endDateInclusive}`
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-xs text-slate-600",
														children: ["· ", formatShiftScopeLabel(lv.applicableShift)]
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-700",
												children: [
													t("shop:staff.leaves.reasonPrefix"),
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium",
														children: lv.reason
													}),
													lv.notes ? t("shop:staff.leaves.notePrefix", { notes: lv.notes }) : ""
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: lv.displayState })]
									}),
									lv.hasUncoveredVisits && lv.status === "SCHEDULED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-950 flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "flex items-center gap-1.5 font-medium",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 text-amber-700 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.leaves.uncoveredWarning") })]
										}), canMutate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => void openCoverageModal(lv),
											className: "font-semibold text-teal-800 hover:underline cursor-pointer whitespace-nowrap",
											children: t("shop:staff.leaves.assignCoverage")
										})]
									}),
									assignments.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1.5 rounded-lg bg-slate-50 border border-slate-200/80 p-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] font-semibold text-slate-600",
											children: t("shop:staff.leaves.assignmentsTitle")
										}), assignments.map((asg) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2 text-xs border-t border-slate-200/60 first:border-t-0 pt-1.5 first:pt-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-medium text-slate-900",
													children: asg.assignmentScope === "ALL_ASSIGNED_CUSTOMERS" ? t("shop:staff.leaves.scopeAllAssigned") : asg.assignmentScope === "SPECIFIC_ROUTE" ? t("shop:staff.leaves.scopeRoute", { name: asg.route?.routeName ?? t("shop:staff.leaves.scopeRouteFallback") }) : t("shop:staff.leaves.scopeCustomer", { name: asg.customer?.fullName ?? t("shop:staff.leaves.scopeCustomerFallback") })
												}),
												" ",
												"→",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-teal-800",
													children: asg.replacementEmployee ? `${asg.replacementEmployee.employeeCode} · ${asg.replacementEmployee.fullName}` : t("shop:staff.leaves.unassigned")
												}),
												" ",
												asg.status === "CANCELLED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-slate-500",
													children: t("shop:staff.leaves.cancelledTag")
												})
											] }), canMutate && asg.status === "ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => {
														setEditAssignment(asg);
														setEditAssignmentEmpId(asg.replacementEmployeeId ?? "");
														setEditAssignmentReason("");
													},
													className: "text-teal-700 font-semibold hover:underline cursor-pointer",
													children: t("shop:staff.leaves.updateReplacement")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => cancelAssignmentMutation.mutate(asg._id),
													className: "text-red-700 font-semibold hover:underline cursor-pointer",
													children: t("shop:staff.leaves.cancelCoverage")
												})]
											})]
										}, asg._id))]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 pt-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setAuditLeaveId(lv._id),
											className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.leaves.auditHistory") })]
										}), canMutate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => void openCoverageModal(lv),
												className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900 hover:bg-teal-100 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.leaves.assignOrUpdateCoverage") })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => openEditModal(lv),
												className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.leaves.editLeave") })]
											}),
											lv.displayState === "IN_EFFECT" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													setEndEarlyTarget(lv);
													setEndEarlyDate(todayIst);
													setEndEarlyReason(t("shop:staff.leaves.endEarlyModal.defaultReason"));
												},
												className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.leaves.endEarly") })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													setCancelTarget(lv);
													setCancelReason("");
												},
												className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.leaves.cancelLeave") })
											})
										] })]
									})
								]
							}, lv._id);
						})
					})
				]
			}),
			modalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: editingLeave ? t("shop:staff.leaves.formModal.editTitle") : t("shop:staff.leaves.formModal.scheduleTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-500",
							children: [
								employee.employeeCode,
								" · ",
								employee.fullName
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setModalOpen(false),
							"aria-label": t("common:actions.close"),
							className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleLeaveSubmit,
						className: "p-5 space-y-4",
						children: [
							formError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
								children: formError
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:staff.leaves.formModal.leaveTypeLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: leaveType,
									onChange: (e) => setLeaveType(e.target.value),
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
									children: [
										"PLANNED",
										"SICK",
										"EMERGENCY",
										"WEEKLY_OFF",
										"OTHER"
									].map((lt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: lt,
										children: formatLeaveTypeLabel(lt)
									}, lt))
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:staff.leaves.formModal.applicableShiftLabel")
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
											children: t("shop:staff.leaves.formModal.shiftAll")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "MORNING",
											children: t("shop:staff.leaves.formModal.shiftMorningOnly")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "EVENING",
											children: t("shop:staff.leaves.formModal.shiftEveningOnly")
										})
									]
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:staff.leaves.formModal.startDateLabel")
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
									children: t("shop:staff.leaves.formModal.endDateLabel")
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
								children: t("shop:staff.leaves.formModal.reasonLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								value: reason,
								onChange: (e) => setReason(e.target.value),
								placeholder: t("shop:staff.leaves.formModal.reasonPlaceholder"),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:staff.leaves.formModal.notesLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: notes,
								onChange: (e) => setNotes(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							previewData && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-teal-200 bg-teal-50/60 p-4 space-y-2 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-1.5 font-semibold text-teal-900",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
												className: "h-4 w-4 text-teal-700",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.leaves.formModal.previewTitle") })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-2 font-mono tabular-nums text-slate-800",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:staff.leaves.formModal.leaveDays", { count: previewData.affectedDaysCount }) }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:staff.leaves.formModal.assignedCustomers", { count: previewData.assignedCustomersCount }) }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:staff.leaves.formModal.scheduledVisitsAffected", { count: previewData.affectedExpectedVisitsCount }) }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:staff.leaves.formModal.pendingStopsToday", { count: previewData.existingPendingStopsCount }) }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:staff.leaves.formModal.completedStopsToday", { count: previewData.existingCompletedStopsCount }) }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:staff.leaves.formModal.affectedRoutes", { count: previewData.affectedRoutes.length }) })
											]
										}),
										previewData.overlappingOwnLeaves.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "rounded-lg border border-red-200 bg-red-50 p-2.5 text-red-900",
											children: t("shop:staff.leaves.formModal.overlapWarning", {
												start: previewData.overlappingOwnLeaves[0].startDate,
												end: previewData.overlappingOwnLeaves[0].endDateInclusive
											})
										})
									]
								}), !editingLeave && renderCoverageControls(previewData)]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap justify-end gap-2 pt-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setModalOpen(false),
										className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer",
										children: t("common:actions.cancel")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: previewMutation.isPending,
										onClick: () => previewMutation.mutate(),
										className: "min-h-[40px] rounded-xl border border-teal-700 bg-white px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer",
										children: previewMutation.isPending ? t("shop:staff.leaves.formModal.calculating") : previewData ? t("shop:staff.leaves.formModal.refreshPreview") : t("shop:staff.leaves.formModal.previewImpact")
									}),
									previewData && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										disabled: saveMutation.isPending,
										className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
										children: saveMutation.isPending ? t("common:actions.saving") : editingLeave ? t("shop:staff.leaves.formModal.confirmAndUpdate") : t("shop:staff.leaves.formModal.confirmLeaveCoverage")
									})
								]
							})
						]
					})]
				})
			}),
			coverageLeave && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900",
								children: t("shop:staff.leaves.coverageModal.title", {
									start: coverageLeave.startDate,
									end: coverageLeave.endDateInclusive
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCoverageLeave(null),
								"aria-label": t("common:actions.close"),
								className: "cursor-pointer text-slate-500",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						formError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
							children: formError
						}),
						!coveragePreview ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:staff.leaves.coverageModal.loading") }) : renderCoverageControls(coveragePreview),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCoverageLeave(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("common:actions.close")
							}), coveragePreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: assignCoverageMutation.isPending,
								onClick: () => assignCoverageMutation.mutate(),
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: assignCoverageMutation.isPending ? t("common:actions.saving") : t("shop:staff.leaves.coverageModal.saveCoverage")
							})]
						})
					]
				})
			}),
			editAssignment && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:staff.leaves.editAssignmentModal.title")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:staff.leaves.editAssignmentModal.replacementLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: editAssignmentEmpId,
							onChange: (e) => setEditAssignmentEmpId(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: t("shop:staff.leaves.unassigned")
							}), otherActiveEmployees.map((emp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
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
							children: t("shop:staff.leaves.editAssignmentModal.reasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: editAssignmentReason,
							onChange: (e) => setEditAssignmentReason(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setEditAssignment(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("common:actions.close")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: updateAssignmentMutation.isPending,
								onClick: () => updateAssignmentMutation.mutate(),
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: t("shop:staff.leaves.editAssignmentModal.saveReplacement")
							})]
						})
					]
				})
			}),
			endEarlyTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:staff.leaves.endEarlyModal.title")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:staff.leaves.endEarlyModal.newFinalDateLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							min: endEarlyTarget.startDate,
							max: endEarlyTarget.endDateInclusive,
							value: endEarlyDate,
							onChange: (e) => setEndEarlyDate(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:staff.leaves.endEarlyModal.reasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: endEarlyReason,
							onChange: (e) => setEndEarlyReason(e.target.value),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setEndEarlyTarget(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("common:actions.close")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: endEarlyMutation.isPending,
								onClick: () => endEarlyMutation.mutate(),
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: t("shop:staff.leaves.endEarlyModal.confirmButton")
							})]
						})
					]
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
							children: t("shop:staff.leaves.cancelModal.title")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("shop:staff.leaves.cancelModal.body", { name: employee.fullName })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: cancelReason,
							onChange: (e) => setCancelReason(e.target.value),
							placeholder: t("shop:staff.leaves.cancelModal.reasonPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCancelTarget(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("shop:staff.leaves.cancelModal.keepLeave")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: cancelLeaveMutation.isPending,
								onClick: () => cancelLeaveMutation.mutate(),
								className: "min-h-[40px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: t("shop:staff.leaves.cancelModal.confirmCancel")
							})]
						})
					]
				})
			}),
			auditLeaveId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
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
								children: t("shop:staff.leaves.auditModal.title")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAuditLeaveId(null),
								"aria-label": t("common:actions.close"),
								className: "cursor-pointer text-slate-500",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						auditQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:staff.leaves.auditModal.loading") }),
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
// src/features/shop/EmployeeDetailPage.tsx
function EmployeeDetailPage() {
	const { t } = useTranslation(["shop", "common"]);
	const { id } = useParams();
	const { subscriptionState, moduleEntitlements: authModuleEntitlements } = useAuth();
	const isReadOnly = subscriptionState?.isReadOnly ?? false;
	const queryClient = useQueryClient();
	const [tab, setTab] = (0, import_react.useState)("profile");
	const [banner, setBanner] = (0, import_react.useState)(null);
	const [profileForm, setProfileForm] = (0, import_react.useState)({
		fullName: "",
		mobile: "",
		email: "",
		whatsappNumber: "",
		locality: "",
		address: "",
		preferredShift: "MORNING",
		joiningDate: "",
		notes: "",
		assignedRouteIds: []
	});
	const [perms, setPerms] = (0, import_react.useState)({ ...DEFAULT_EMPLOYEE_PERMISSIONS });
	const currentResponsibility = deriveClientEmployeeResponsibility(perms);
	const [resetModalOpen, setResetModalOpen] = (0, import_react.useState)(false);
	const [resetGenerate, setResetGenerate] = (0, import_react.useState)(true);
	const [resetCustomPassword, setResetCustomPassword] = (0, import_react.useState)("");
	const [generatedResetPw, setGeneratedResetPw] = (0, import_react.useState)(null);
	const [copiedPw, setCopiedPw] = (0, import_react.useState)(false);
	const [deactivateOpen, setDeactivateOpen] = (0, import_react.useState)(false);
	const [deactivateReason, setDeactivateReason] = (0, import_react.useState)("");
	const [reassignmentAction, setReassignmentAction] = (0, import_react.useState)("UNASSIGN");
	const [targetEmployeeId, setTargetEmployeeId] = (0, import_react.useState)("");
	const detailQuery = useQuery({
		queryKey: ["shop-employee-detail", id],
		queryFn: () => shopEmployeeApi.getDetail(id),
		enabled: Boolean(id)
	});
	const allEmployeesQuery = useQuery({
		queryKey: [
			"shop-employees",
			"ACTIVE",
			"for-reassign"
		],
		queryFn: () => shopEmployeeApi.list({
			status: "ACTIVE",
			limit: 100
		})
	});
	const routesQuery = useQuery({
		queryKey: ["shop-routes", "ACTIVE"],
		queryFn: () => routeApi.list("ACTIVE")
	});
	const customersQuery = useQuery({
		queryKey: ["shop-employee-customers", id],
		queryFn: () => shopEmployeeApi.getCustomers(id),
		enabled: Boolean(id) && tab === "customers"
	});
	const historyQuery = useQuery({
		queryKey: ["shop-employee-history", id],
		queryFn: () => shopEmployeeApi.getHistory(id),
		enabled: Boolean(id) && tab === "history"
	});
	(0, import_react.useEffect)(() => {
		const emp = detailQuery.data?.employee;
		if (!emp) return;
		setProfileForm({
			fullName: emp.fullName,
			mobile: emp.mobile,
			email: emp.email ?? "",
			whatsappNumber: emp.whatsappNumber ?? "",
			locality: emp.locality ?? "",
			address: emp.address ?? "",
			preferredShift: emp.preferredShift,
			joiningDate: emp.joiningDate,
			notes: emp.notes ?? "",
			assignedRouteIds: emp.assignedRouteIds ?? []
		});
		setPerms(normalizeClientEmployeePermissions(emp.permissions));
	}, [detailQuery.data]);
	const updateProfileMutation = useMutation({
		mutationFn: () => shopEmployeeApi.update(id, {
			fullName: profileForm.fullName.trim(),
			mobile: profileForm.mobile.trim(),
			email: profileForm.email.trim() || null,
			whatsappNumber: profileForm.whatsappNumber.trim() || null,
			locality: profileForm.locality.trim() || null,
			address: profileForm.address.trim() || null,
			preferredShift: profileForm.preferredShift,
			joiningDate: profileForm.joiningDate,
			notes: profileForm.notes.trim() || null,
			assignedRouteIds: profileForm.assignedRouteIds
		}),
		onSuccess: async () => {
			setBanner({
				type: "success",
				text: t("shop:staff.detail.profile.updateSuccess")
			});
			await Promise.all([queryClient.invalidateQueries({ queryKey: ["shop-employee-detail", id] }), queryClient.invalidateQueries({ queryKey: ["shop-employees"] })]);
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:staff.detail.profile.updateError")
			});
		}
	});
	const updatePermsMutation = useMutation({
		mutationFn: () => shopEmployeeApi.updatePermissions(id, {
			...perms,
			operationalResponsibility: currentResponsibility
		}),
		onSuccess: async () => {
			setBanner({
				type: "success",
				text: t("shop:staff.detail.permissions.updateSuccess")
			});
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["shop-employee-detail", id] }),
				queryClient.invalidateQueries({ queryKey: ["shop-employees"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-employee-history", id] })
			]);
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:staff.detail.permissions.updateError")
			});
		}
	});
	const resetPwMutation = useMutation({
		mutationFn: () => shopEmployeeApi.resetPassword(id, {
			generateTempPassword: resetGenerate,
			temporaryPassword: resetGenerate ? void 0 : resetCustomPassword
		}),
		onSuccess: (res) => {
			setResetModalOpen(false);
			setResetCustomPassword("");
			if (res.temporaryPassword) setGeneratedResetPw(res.temporaryPassword);
			else setBanner({
				type: "success",
				text: res.message
			});
			queryClient.invalidateQueries({ queryKey: ["shop-employee-detail", id] });
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:staff.detail.resetModal.resetError")
			});
		}
	});
	const statusMutation = useMutation({
		mutationFn: (payload) => shopEmployeeApi.updateStatus(id, payload),
		onSuccess: async (res) => {
			setDeactivateOpen(false);
			setBanner({
				type: "success",
				text: res.employee.status === "INACTIVE" ? `${t("shop:staff.detail.deactivateModal.deactivatedSuccess")}${res.reassignedCustomersCount > 0 ? t("shop:staff.detail.deactivateModal.reassignedCountSuffix", { count: res.reassignedCustomersCount }) : ""}` : t("shop:staff.detail.deactivateModal.reactivatedSuccess")
			});
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["shop-employee-detail", id] }),
				queryClient.invalidateQueries({ queryKey: ["shop-employees"] }),
				queryClient.invalidateQueries({ queryKey: ["customers"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-subscription"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-employee-history", id] })
			]);
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:staff.detail.deactivateModal.statusError")
			});
		}
	});
	const emp = detailQuery.data?.employee;
	const account = detailQuery.data?.account;
	const assignedCustomersCount = detailQuery.data?.assignedCustomersCount ?? 0;
	const effectiveEntitlements = detailQuery.data?.moduleEntitlements ?? authModuleEntitlements;
	const canDelivery = effectiveEntitlements ? effectiveEntitlements.canUseHomeDelivery : true;
	const canPickup = effectiveEntitlements ? effectiveEntitlements.canUseStorePickup : false;
	const canPos = effectiveEntitlements ? effectiveEntitlements.canUsePos : false;
	const otherActiveEmployees = (allEmployeesQuery.data?.items ?? []).filter((e) => e._id !== id && e.status === "ACTIVE");
	const telHref = buildTelHref(emp?.mobile);
	const handleDeactivateSubmit = (e) => {
		e.preventDefault();
		if (assignedCustomersCount > 0 && reassignmentAction === "REASSIGN" && !targetEmployeeId) {
			setBanner({
				type: "error",
				text: t("shop:staff.detail.deactivateModal.selectReplacementError")
			});
			return;
		}
		statusMutation.mutate({
			status: "INACTIVE",
			reason: deactivateReason.trim() || void 0,
			reassignmentAction: assignedCustomersCount > 0 ? reassignmentAction : void 0,
			targetEmployeeId: assignedCustomersCount > 0 && reassignmentAction === "REASSIGN" ? targetEmployeeId : void 0
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: emp?.fullName ?? t("shop:staff.detail.defaultTitle"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/shop/employees",
						className: "inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-700",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.detail.backToEmployees") })]
					}),
					detailQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:staff.detail.loading") }),
					detailQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
						children: detailQuery.error instanceof Error ? detailQuery.error.message : t("shop:staff.detail.loadError")
					}),
					banner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `rounded-2xl border p-3.5 text-xs font-medium flex items-center justify-between ${banner.type === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`,
						role: "status",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: banner.text }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setBanner(null),
							className: "cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
						})]
					}),
					emp && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-start justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-mono text-xs font-semibold text-slate-500",
										children: [
											emp.employeeCode,
											" ·",
											" ",
											t("shop:staff.detail.joinedLabel", { date: emp.joiningDate })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "mt-1 text-xl font-bold text-slate-900",
										children: emp.fullName
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-slate-600",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono",
												children: formatMobileDisplay(emp.mobile)
											}),
											" ",
											"· ",
											t("shop:staff.detail.assignedCustomersLabel"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "font-mono text-slate-900",
												children: assignedCustomersCount
											}),
											account?.lastLoginAt ? t("shop:staff.detail.lastLoginLabel", { date: formatIstDate(account.lastLoginAt, true) }) : t("shop:staff.detail.neverLoggedIn")
										]
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: emp.status }),
										telHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: telHref,
											className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.call") })]
										}),
										!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setResetModalOpen(true),
											className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.detail.resetPassword") })]
										}), emp.status === "ACTIVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setDeactivateOpen(true),
											className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserX, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.detail.deactivate") })]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: statusMutation.isPending,
											onClick: () => statusMutation.mutate({ status: "ACTIVE" }),
											className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.detail.reactivateEmployee") })]
										})] })
									]
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-2 border-b border-slate-200 pb-2",
							children: [
								["profile", t("shop:staff.detail.tabs.profile")],
								["customers", t("shop:staff.detail.tabs.customers", { count: assignedCustomersCount })],
								["leaves", t("shop:staff.detail.tabs.leaves")],
								["history", t("shop:staff.detail.tabs.history")]
							].map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setTab(key),
								className: `min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${tab === key ? "bg-teal-700 text-white" : "bg-white border border-slate-200 text-slate-700"}`,
								children: label
							}, key))
						}),
						tab === "profile" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-5 lg:grid-cols-12",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								onSubmit: (e) => {
									e.preventDefault();
									updateProfileMutation.mutate();
								},
								className: "lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-semibold text-slate-900",
										children: t("shop:staff.detail.profile.heading")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 gap-3.5 sm:grid-cols-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:staff.detail.profile.fullName")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												required: true,
												disabled: isReadOnly,
												value: profileForm.fullName,
												onChange: (e) => setProfileForm((f) => ({
													...f,
													fullName: e.target.value
												})),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:staff.detail.profile.loginMobile")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "tel",
												required: true,
												disabled: isReadOnly,
												value: profileForm.mobile,
												onChange: (e) => setProfileForm((f) => ({
													...f,
													mobile: e.target.value
												})),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-50"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:staff.detail.profile.preferredShift")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												disabled: isReadOnly,
												value: profileForm.preferredShift,
												onChange: (e) => setProfileForm((f) => ({
													...f,
													preferredShift: e.target.value
												})),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-50",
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
														children: t("shop:staff.shifts.BOTH_SHORT")
													})
												]
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:staff.detail.profile.joiningDate")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "date",
												disabled: isReadOnly,
												value: profileForm.joiningDate,
												onChange: (e) => setProfileForm((f) => ({
													...f,
													joiningDate: e.target.value
												})),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-50"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:staff.detail.profile.whatsapp")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "tel",
												disabled: isReadOnly,
												value: profileForm.whatsappNumber,
												onChange: (e) => setProfileForm((f) => ({
													...f,
													whatsappNumber: e.target.value
												})),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm disabled:bg-slate-50"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-medium text-slate-700 mb-1",
												children: t("shop:staff.detail.profile.email")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "email",
												disabled: isReadOnly,
												value: profileForm.email,
												onChange: (e) => setProfileForm((f) => ({
													...f,
													email: e.target.value
												})),
												className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs font-medium text-slate-700 mb-1",
													children: t("shop:staff.detail.profile.address")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													disabled: isReadOnly,
													value: profileForm.address,
													onChange: (e) => setProfileForm((f) => ({
														...f,
														address: e.target.value
													})),
													className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs font-medium text-slate-700 mb-1.5",
														children: t("shop:staff.detail.profile.assignedRoutes")
													}),
													(!perms.canHandleHomeDelivery || !canDelivery) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-slate-500 mb-2",
														children: t("shop:staff.routeNotRequiredNonDelivery")
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: "flex flex-wrap gap-2",
														children: (routesQuery.data ?? []).map((r) => {
															const checked = profileForm.assignedRouteIds.includes(r._id);
															return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
																className: "inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs cursor-pointer",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																	type: "checkbox",
																	disabled: isReadOnly,
																	checked,
																	onChange: (e) => setProfileForm((f) => ({
																		...f,
																		assignedRouteIds: e.target.checked ? [...f.assignedRouteIds, r._id] : f.assignedRouteIds.filter((x) => x !== r._id)
																	})),
																	className: "h-3.5 w-3.5 rounded text-teal-700"
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
																	r.routeCode,
																	" · ",
																	r.routeName
																] })]
															}, r._id);
														})
													})
												]
											})
										]
									}),
									!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "pt-2",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "submit",
											disabled: updateProfileMutation.isPending,
											className: "min-h-[42px] rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
											children: updateProfileMutation.isPending ? t("common:actions.saving") : t("shop:staff.detail.profile.saveProfile")
										})
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								onSubmit: (e) => {
									e.preventDefault();
									if (!hasAtLeastOneOperationalTrack(perms)) {
										setBanner({
											type: "error",
											text: t("shop:staff.atLeastOneTrackError")
										});
										return;
									}
									updatePermsMutation.mutate();
								},
								className: "lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-4 h-fit",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-4 w-4 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-semibold text-slate-900",
											children: t("shop:staff.detail.permissions.heading")
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500",
										children: t("shop:staff.detail.permissions.description")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs font-semibold text-slate-900",
													children: t("shop:staff.responsibilityHeading")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-medium text-teal-800",
													children: hasAtLeastOneOperationalTrack(perms) ? t(`shop:staff.responsibilities.${currentResponsibility}`) : t("shop:staff.noTrackSelected")
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "grid grid-cols-1 gap-2",
												children: [
													{
														track: "delivery",
														checked: perms.canHandleHomeDelivery,
														entitled: canDelivery,
														status: effectiveEntitlements?.modules.DELIVERY.entitlementStatus ?? "ACTIVE",
														label: t("shop:staff.tracks.homeDelivery")
													},
													{
														track: "pickup",
														checked: perms.canHandleStorePickup,
														entitled: canPickup,
														status: effectiveEntitlements?.modules.PICKUP.entitlementStatus ?? "NOT_ENTITLED",
														label: t("shop:staff.tracks.storePickup")
													},
													{
														track: "pos",
														checked: perms.canHandlePosSales,
														entitled: canPos,
														status: effectiveEntitlements?.modules.POS.entitlementStatus ?? "NOT_ENTITLED",
														label: t("shop:staff.tracks.posSales")
													}
												].map((item) => {
													const preservedWhileBlocked = item.checked && !item.entitled;
													const inputDisabled = isReadOnly || !item.entitled && !item.checked;
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
														className: `flex min-h-[42px] items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-xs transition-colors ${inputDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${preservedWhileBlocked ? "border-amber-300 bg-amber-50/70 text-amber-950 font-semibold" : item.checked ? "border-teal-700 bg-teal-50 text-teal-900 font-semibold" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`,
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "flex items-center gap-2.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "checkbox",
																disabled: inputDisabled,
																checked: item.checked,
																onChange: (e) => {
																	const checked = e.target.checked;
																	setPerms((p) => toggleClientOperationalTrack(p, item.track, checked));
																},
																className: "h-4 w-4 rounded text-teal-700"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.label })]
														}), preservedWhileBlocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-[10px] font-medium text-amber-800",
															children: t("shop:staff.modules.preservedBlockedTag", { status: t(`shop:modules.statuses.${item.status}`) })
														}) : !item.entitled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-[10px] font-normal text-slate-500",
															children: t("shop:staff.modules.notEntitledHint")
														}) : null]
													}, item.track);
												})
											}),
											(perms.canHandleHomeDelivery && !canDelivery || perms.canHandleStorePickup && !canPickup || perms.canHandlePosSales && !canPos) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950",
												children: t("shop:staff.modules.preservedNotice")
											})
										]
									}),
									perms.canHandleHomeDelivery && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] font-semibold uppercase tracking-wide text-slate-500",
											children: t("shop:staff.permissionGroups.homeDelivery")
										}), HOME_DELIVERY_PERMISSION_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												disabled: isReadOnly,
												checked: perms[key],
												onChange: (e) => setPerms((p) => ({
													...p,
													[key]: e.target.checked
												})),
												className: "mt-0.5 h-4 w-4 rounded text-teal-700"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium text-slate-800",
												children: t(`shop:staff.detail.permissions.items.${key}`)
											})]
										}, key))]
									}),
									perms.canHandleStorePickup && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] font-semibold uppercase tracking-wide text-slate-500",
											children: t("shop:staff.permissionGroups.storePickup")
										}), STORE_PICKUP_PERMISSION_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												disabled: isReadOnly,
												checked: perms[key],
												onChange: (e) => setPerms((p) => ({
													...p,
													[key]: e.target.checked
												})),
												className: "mt-0.5 h-4 w-4 rounded text-teal-700"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium text-slate-800",
												children: t(`shop:staff.detail.permissions.items.${key}`)
											})]
										}, key))]
									}),
									perms.canHandlePosSales && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] font-semibold uppercase tracking-wide text-slate-500",
											children: t("shop:staff.permissionGroups.posSales")
										}), POS_PERMISSION_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												disabled: isReadOnly,
												checked: perms[key],
												onChange: (e) => setPerms((p) => ({
													...p,
													[key]: e.target.checked
												})),
												className: "mt-0.5 h-4 w-4 rounded text-teal-700"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium text-slate-800",
												children: t(`shop:staff.detail.permissions.items.${key}`)
											})]
										}, key))]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-2 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] font-semibold uppercase tracking-wide text-slate-500",
											children: t("shop:staff.permissionGroups.financial")
										}), EMPLOYEE_FINANCIAL_PERMISSION_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												disabled: isReadOnly,
												checked: perms[key],
												onChange: (e) => setPerms((p) => ({
													...p,
													[key]: e.target.checked
												})),
												className: "mt-0.5 h-4 w-4 rounded text-teal-700"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium text-slate-800",
												children: t(`shop:staff.detail.permissions.items.${key}`)
											})]
										}, key))]
									}),
									!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										disabled: updatePermsMutation.isPending,
										className: "min-h-[42px] w-full rounded-xl border border-teal-700 px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer",
										children: updatePermsMutation.isPending ? t("shop:staff.detail.permissions.updating") : t("shop:staff.detail.permissions.savePermissions")
									})
								]
							})]
						}),
						tab === "customers" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900 mb-3",
								children: t("shop:staff.detail.customersTab.heading", { name: emp.fullName })
							}), customersQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:staff.detail.customersTab.loading") }) : (customersQuery.data?.customers.length ?? 0) === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("shop:staff.detail.customersTab.empty")
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: customersQuery.data.customers.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: `/shop/customers/${c._id}`,
									className: "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs hover:bg-slate-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-semibold text-slate-900",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-slate-500",
												children: c.customerCode
											}),
											" ",
											"· ",
											c.fullName
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-600 mt-0.5",
										children: [c.addressLine1, c.locality ? `, ${c.locality}` : ""]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: c.status })]
								}, c._id))
							})]
						}),
						tab === "history" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900",
								children: t("shop:staff.detail.historyTab.heading")
							}), historyQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:staff.detail.historyTab.loading") }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2.5 text-xs",
								children: [(historyQuery.data?.auditLogs ?? []).map((log) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-900",
										children: log.action
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-slate-500",
										children: formatIstDate(log.createdAt, true)
									})]
								}, log._id)), (historyQuery.data?.assignmentEvents ?? []).map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.detail.historyTab.reassignmentLabel", { reason: ev.reason || t("shop:staff.detail.historyTab.transferFallback") }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-slate-500",
										children: ev.effectiveDate
									})]
								}, ev._id))]
							})]
						}),
						tab === "leaves" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmployeeLeaveTab, {
							employee: emp,
							otherActiveEmployees,
							routes: routesQuery.data ?? [],
							isReadOnly
						})
					] })
				]
			}),
			deactivateOpen && emp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between border-b border-slate-200 px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:staff.detail.deactivateModal.title", { name: emp.fullName })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setDeactivateOpen(false),
							"aria-label": t("common:actions.close"),
							className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleDeactivateSubmit,
						className: "p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold",
										children: t("shop:staff.detail.deactivateModal.warningTitle")
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:staff.detail.deactivateModal.warningBody") })]
							}),
							assignedCustomersCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-slate-900",
										children: t("shop:staff.detail.deactivateModal.hasCustomersPrompt", { count: assignedCustomersCount })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-2 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "radio",
											name: "reassignChoice",
											checked: reassignmentAction === "REASSIGN",
											onChange: () => setReassignmentAction("REASSIGN"),
											className: "text-teal-700"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.detail.deactivateModal.reassignOption") })]
									}),
									reassignmentAction === "REASSIGN" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										required: true,
										value: targetEmployeeId,
										onChange: (e) => setTargetEmployeeId(e.target.value),
										className: "w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: t("shop:staff.detail.deactivateModal.selectReplacementPlaceholder")
										}), otherActiveEmployees.map((other) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: other._id,
											children: [
												other.employeeCode,
												" · ",
												other.fullName
											]
										}, other._id))]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex items-center gap-2 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "radio",
											name: "reassignChoice",
											checked: reassignmentAction === "UNASSIGN",
											onChange: () => setReassignmentAction("UNASSIGN"),
											className: "text-teal-700"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.detail.deactivateModal.unassignOption") })]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:staff.detail.deactivateModal.reasonLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: deactivateReason,
								onChange: (e) => setDeactivateReason(e.target.value),
								placeholder: t("shop:staff.detail.deactivateModal.reasonPlaceholder"),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2.5 pt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setDeactivateOpen(false),
									className: "min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer",
									children: t("common:actions.cancel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									disabled: statusMutation.isPending,
									className: "min-h-[42px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer",
									children: statusMutation.isPending ? t("shop:staff.detail.deactivateModal.deactivating") : t("shop:staff.detail.deactivateModal.confirmDeactivate")
								})]
							})
						]
					})]
				})
			}),
			resetModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:staff.detail.resetModal.title")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("shop:staff.detail.resetModal.subtitle")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: resetGenerate,
								onChange: (e) => setResetGenerate(e.target.checked),
								className: "h-4 w-4 rounded text-teal-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.detail.resetModal.autoGenerateLabel") })]
						}),
						!resetGenerate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "password",
							minLength: 8,
							value: resetCustomPassword,
							onChange: (e) => setResetCustomPassword(e.target.value),
							placeholder: t("shop:staff.detail.resetModal.customPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setResetModalOpen(false),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: resetPwMutation.isPending,
								onClick: () => resetPwMutation.mutate(),
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
								children: t("shop:staff.detail.resetModal.resetButton")
							})]
						})
					]
				})
			}),
			generatedResetPw && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900",
							children: t("shop:staff.detail.resetModal.generatedTitle")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("shop:staff.detail.resetModal.generatedSubtitle")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-sm font-bold text-slate-900",
								children: generatedResetPw
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									navigator.clipboard?.writeText(generatedResetPw);
									setCopiedPw(true);
									window.setTimeout(() => setCopiedPw(false), 2e3);
								},
								className: "inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 cursor-pointer",
								children: copiedPw ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5 text-emerald-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.credentialsModal.copied") })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:staff.list.credentialsModal.copy") })] })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-end",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setGeneratedResetPw(null),
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: t("common:actions.done")
							})
						})
					]
				})
			})
		]
	});
}
export { EmployeeDetailPage };
