import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { B as Plus, M as RotateCcw, Tt as Download, _t as FolderCog, cn as require_react, j as Search, t as X } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as financeApi } from "./financeApi-CW0ol4n2.js";
import { C as getTodayIstIsoDate, D as parseRupeesInputToPaise, m as formatPaymentMethodLabel, p as formatPaiseToInr } from "./formatters-CO7nw2SC.js";
// src/features/shop/finance/ExpenseFormModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ExpenseFormModal({ categories, onClose }) {
	const { t } = useTranslation(["finance", "common"]);
	const queryClient = useQueryClient();
	const activeCategories = categories.filter((c) => c.status === "ACTIVE");
	const [operationId] = (0, import_react.useState)(() => crypto.randomUUID());
	const [expenseCategoryId, setExpenseCategoryId] = (0, import_react.useState)(activeCategories[0]?._id ?? "");
	const [expenseDate, setExpenseDate] = (0, import_react.useState)(getTodayIstIsoDate());
	const [amountRupees, setAmountRupees] = (0, import_react.useState)("");
	const [paymentMethod, setPaymentMethod] = (0, import_react.useState)("CASH");
	const [vendorName, setVendorName] = (0, import_react.useState)("");
	const [referenceNumber, setReferenceNumber] = (0, import_react.useState)("");
	const [description, setDescription] = (0, import_react.useState)("");
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const mutation = useMutation({
		mutationFn: (amountPaise) => financeApi.createExpense({
			expenseCategoryId,
			expenseDate,
			amountPaise,
			paymentMethod,
			vendorName: vendorName.trim() || null,
			referenceNumber: referenceNumber.trim() || null,
			description: description.trim() || null,
			operationId
		}),
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["shop-expenses"] }),
				queryClient.invalidateQueries({ queryKey: ["expenses"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] })
			]);
			onClose();
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("finance:expensesReports.expenses.formModal.validation.submitError"));
		}
	});
	const handleSubmit = (e) => {
		e.preventDefault();
		setErrorMsg(null);
		if (!expenseCategoryId) {
			setErrorMsg(t("finance:expensesReports.expenses.formModal.validation.selectCategory"));
			return;
		}
		const parsed = parseRupeesInputToPaise(amountRupees);
		if (!parsed.ok) {
			setErrorMsg(parsed.error);
			return;
		}
		if (paymentMethod === "CHEQUE" && !referenceNumber.trim()) {
			setErrorMsg(t("finance:expensesReports.expenses.formModal.validation.chequeRefRequired"));
			return;
		}
		mutation.mutate(parsed.pricePaise);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "expense-modal-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b border-slate-200 px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					id: "expense-modal-title",
					className: "text-base font-semibold text-slate-900",
					children: t("finance:expensesReports.expenses.formModal.title")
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
					errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
						children: errorMsg
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("finance:expensesReports.expenses.formModal.fields.category")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						required: true,
						value: expenseCategoryId,
						onChange: (e) => setExpenseCategoryId(e.target.value),
						className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm",
						children: activeCategories.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: c._id,
							children: [
								c.name,
								" (",
								c.categoryCode,
								")"
							]
						}, c._id))
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3 sm:grid-cols-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("finance:expensesReports.expenses.formModal.fields.amount")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								inputMode: "decimal",
								required: true,
								value: amountRupees,
								onChange: (e) => setAmountRupees(e.target.value),
								placeholder: t("finance:expensesReports.expenses.formModal.fields.amountPlaceholder"),
								className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm font-semibold"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("finance:expensesReports.expenses.formModal.fields.date")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								required: true,
								max: getTodayIstIsoDate(),
								value: expenseDate,
								onChange: (e) => setExpenseDate(e.target.value),
								className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-xs"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("finance:expensesReports.expenses.formModal.fields.paidVia")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: paymentMethod,
								onChange: (e) => setPaymentMethod(e.target.value),
								className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "CASH",
										children: t("common:paymentMethods.CASH")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "UPI",
										children: t("common:paymentMethods.UPI")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "BANK_TRANSFER",
										children: t("common:paymentMethods.BANK_TRANSFER")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "CHEQUE",
										children: t("common:paymentMethods.CHEQUE")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "OTHER",
										children: t("common:paymentMethods.OTHER")
									})
								]
							})] })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:expensesReports.expenses.formModal.fields.vendorLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: vendorName,
							onChange: (e) => setVendorName(e.target.value),
							placeholder: t("finance:expensesReports.expenses.formModal.fields.vendorPlaceholder"),
							className: "min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-xs"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: paymentMethod === "CHEQUE" ? t("finance:expensesReports.expenses.formModal.fields.chequeReferenceLabel") : t("finance:expensesReports.expenses.formModal.fields.referenceLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: paymentMethod === "CHEQUE",
							value: referenceNumber,
							onChange: (e) => setReferenceNumber(e.target.value),
							placeholder: paymentMethod === "CHEQUE" ? t("finance:expensesReports.expenses.formModal.fields.chequeReferencePlaceholder") : t("finance:expensesReports.expenses.formModal.fields.referencePlaceholder"),
							className: "min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-xs"
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("finance:expensesReports.expenses.formModal.fields.descriptionLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: description,
						onChange: (e) => setDescription(e.target.value),
						placeholder: t("finance:expensesReports.expenses.formModal.fields.descriptionPlaceholder"),
						className: "min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-xs"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2 border-t border-slate-100 pt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							className: "min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer",
							children: t("common:actions.cancel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: mutation.isPending,
							className: "min-h-[42px] rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
							children: mutation.isPending ? t("finance:expensesReports.expenses.formModal.saving") : t("finance:expensesReports.expenses.formModal.save")
						})]
					})
				]
			})]
		})
	});
}
// src/features/shop/finance/ExpensesPage.tsx
function ExpensesPage() {
	const { t } = useTranslation(["finance", "common"]);
	const { subscriptionState } = useAuth();
	const isReadOnly = Boolean(subscriptionState?.isReadOnly);
	const queryClient = useQueryClient();
	const [search, setSearch] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [fromDate, setFromDate] = (0, import_react.useState)("");
	const [toDate, setToDate] = (0, import_react.useState)("");
	const [categoryFilter, setCategoryFilter] = (0, import_react.useState)("ALL");
	const [paymentMethod, setPaymentMethod] = (0, import_react.useState)("ALL");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const [page, setPage] = (0, import_react.useState)(1);
	const [formOpen, setFormOpen] = (0, import_react.useState)(false);
	const [categoriesOpen, setCategoriesOpen] = (0, import_react.useState)(false);
	const [newCategoryName, setNewCategoryName] = (0, import_react.useState)("");
	const [editingCat, setEditingCat] = (0, import_react.useState)(null);
	const [reverseTarget, setReverseTarget] = (0, import_react.useState)(null);
	const [reverseReason, setReverseReason] = (0, import_react.useState)("");
	const [reverseConfirm, setReverseConfirm] = (0, import_react.useState)(false);
	const [bannerError, setBannerError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const t = window.setTimeout(() => {
			setDebouncedSearch(search.trim());
			setPage(1);
		}, 250);
		return () => window.clearTimeout(t);
	}, [search]);
	const categoriesQuery = useQuery({
		queryKey: ["expense-categories"],
		queryFn: () => financeApi.listExpenseCategories()
	});
	const expensesQuery = useQuery({
		queryKey: [
			"shop-expenses",
			debouncedSearch,
			fromDate,
			toDate,
			categoryFilter,
			paymentMethod,
			statusFilter,
			page
		],
		queryFn: () => financeApi.listExpenses({
			search: debouncedSearch || void 0,
			fromDate: fromDate || void 0,
			toDate: toDate || void 0,
			expenseCategoryId: categoryFilter === "ALL" ? void 0 : categoryFilter,
			paymentMethod: paymentMethod === "ALL" ? void 0 : paymentMethod,
			expenseStatus: statusFilter === "ALL" ? void 0 : statusFilter,
			page,
			limit: 25
		})
	});
	const invalidateExpenses = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: ["shop-expenses"] }),
			queryClient.invalidateQueries({ queryKey: ["expense-categories"] }),
			queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] })
		]);
	};
	const initializeDefaultsMutation = useMutation({
		mutationFn: () => financeApi.initializeDefaultExpenseCategories(),
		onSuccess: async () => {
			setBannerError(null);
			await invalidateExpenses();
		},
		onError: (err) => {
			setBannerError(err instanceof ApiClientError ? err.message : t("finance:expensesReports.expenses.page.errors.initDefaults"));
		}
	});
	const createCategoryMutation = useMutation({
		mutationFn: (name) => financeApi.createExpenseCategory(name),
		onSuccess: async () => {
			setNewCategoryName("");
			setBannerError(null);
			await invalidateExpenses();
		},
		onError: (err) => {
			setBannerError(err instanceof ApiClientError ? err.message : t("finance:expensesReports.expenses.page.errors.createCategory"));
		}
	});
	const updateCategoryMutation = useMutation({
		mutationFn: (payload) => financeApi.updateExpenseCategory(payload.id, {
			name: payload.name,
			status: payload.status
		}),
		onSuccess: async () => {
			setEditingCat(null);
			setBannerError(null);
			await invalidateExpenses();
		},
		onError: (err) => {
			setBannerError(err instanceof ApiClientError ? err.message : t("finance:expensesReports.expenses.page.errors.updateCategory"));
		}
	});
	const reverseMutation = useMutation({
		mutationFn: (exp) => financeApi.reverseExpense(exp._id, {
			expectedVersion: exp.version,
			reason: reverseReason.trim(),
			confirm: true
		}),
		onSuccess: async () => {
			setReverseTarget(null);
			setReverseReason("");
			setReverseConfirm(false);
			setBannerError(null);
			await invalidateExpenses();
		},
		onError: (err) => {
			setBannerError(err instanceof ApiClientError ? err.message : t("finance:expensesReports.expenses.page.errors.reverseExpense"));
			setReverseTarget(null);
		}
	});
	const categories = categoriesQuery.data ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: t("finance:expensesReports.expenses.page.pageTitle"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-6",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:expensesReports.expenses.page.heading")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600",
								children: t("finance:expensesReports.expenses.page.subtitle")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									!isReadOnly && categories.length === 0 && !categoriesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: initializeDefaultsMutation.isPending,
										onClick: () => initializeDefaultsMutation.mutate(),
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-50 whitespace-nowrap cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: initializeDefaultsMutation.isPending ? t("finance:expensesReports.expenses.page.actions.initializing") : t("finance:expensesReports.expenses.page.actions.loadDefaults") })]
									}),
									!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setCategoriesOpen(true),
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FolderCog, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.expenses.page.actions.categories") })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void financeApi.exportExpensesCsv({
											search: debouncedSearch || void 0,
											fromDate: fromDate || void 0,
											toDate: toDate || void 0,
											expenseCategoryId: categoryFilter === "ALL" ? void 0 : categoryFilter,
											paymentMethod: paymentMethod === "ALL" ? void 0 : paymentMethod,
											expenseStatus: statusFilter === "ALL" ? void 0 : statusFilter
										}),
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.expenses.page.actions.exportCsv") })]
									}),
									!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setFormOpen(true),
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.expenses.page.actions.addExpense") })]
									})
								]
							})]
						}),
						expensesQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3 sm:grid-cols-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-slate-50 p-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-medium text-slate-500",
										children: t("finance:expensesReports.expenses.page.kpi.totalPosted")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums",
										children: formatPaiseToInr(expensesQuery.data.totalPostedPaise)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-slate-50 p-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-medium text-slate-500",
										children: t("finance:expensesReports.expenses.page.kpi.matchingEntries")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums",
										children: expensesQuery.data.pagination.total
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-slate-50 p-3.5 col-span-2 sm:col-span-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-medium text-slate-500",
										children: t("finance:expensesReports.expenses.page.kpi.activeCategories")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-xl font-bold text-teal-700 tabular-nums",
										children: categories.filter((c) => c.status === "ACTIVE").length
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-2.5 sm:grid-cols-6",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "search",
										value: search,
										onChange: (e) => setSearch(e.target.value),
										placeholder: t("finance:expensesReports.expenses.page.filters.searchPlaceholder"),
										className: "min-h-[38px] w-full rounded-xl border border-slate-300 pl-9 pr-3 text-xs"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: fromDate,
									onChange: (e) => {
										setFromDate(e.target.value);
										setPage(1);
									},
									"aria-label": t("finance:expensesReports.expenses.page.filters.fromDateAria"),
									className: "min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: toDate,
									onChange: (e) => {
										setToDate(e.target.value);
										setPage(1);
									},
									"aria-label": t("finance:expensesReports.expenses.page.filters.toDateAria"),
									className: "min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: categoryFilter,
									onChange: (e) => {
										setCategoryFilter(e.target.value);
										setPage(1);
									},
									className: "min-h-[38px] rounded-xl border border-slate-300 px-2.5 text-xs bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL",
										children: t("finance:expensesReports.expenses.page.filters.allCategories")
									}), categories.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: c._id,
										children: c.name
									}, c._id))]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: paymentMethod,
										onChange: (e) => {
											setPaymentMethod(e.target.value);
											setPage(1);
										},
										className: "min-h-[38px] rounded-xl border border-slate-300 px-2 text-xs bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "ALL",
												children: t("finance:expensesReports.expenses.page.filters.mode")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "CASH",
												children: t("common:paymentMethods.CASH")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "UPI",
												children: t("common:paymentMethods.UPI")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "BANK_TRANSFER",
												children: t("finance:expensesReports.expenses.page.filters.bankShort")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "CHEQUE",
												children: t("common:paymentMethods.CHEQUE")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "OTHER",
												children: t("common:paymentMethods.OTHER")
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: statusFilter,
										onChange: (e) => {
											setStatusFilter(e.target.value);
											setPage(1);
										},
										className: "min-h-[38px] rounded-xl border border-slate-300 px-2 text-xs bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "ALL",
												children: t("finance:expensesReports.expenses.page.filters.status")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "POSTED",
												children: t("finance:expensesReports.expenses.status.POSTED")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "REVERSED",
												children: t("finance:expensesReports.expenses.status.REVERSED")
											})
										]
									})]
								})
							]
						}),
						bannerError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
							children: bannerError
						}),
						expensesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:expensesReports.expenses.page.loading") }),
						expensesQuery.data && expensesQuery.data.items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
							title: t("finance:expensesReports.expenses.page.empty.title"),
							description: t("finance:expensesReports.expenses.page.empty.description")
						}),
						expensesQuery.data && expensesQuery.data.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "min-w-full divide-y divide-slate-200 text-left text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									className: "bg-slate-50 text-slate-600",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold",
											children: t("finance:expensesReports.expenses.page.table.expenseNumber")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold",
											children: t("finance:expensesReports.expenses.page.table.date")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold",
											children: t("finance:expensesReports.expenses.page.table.category")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold",
											children: t("finance:expensesReports.expenses.page.table.vendorDetails")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold",
											children: t("finance:expensesReports.expenses.page.table.mode")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold text-right",
											children: t("finance:expensesReports.expenses.page.table.amount")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold",
											children: t("finance:expensesReports.expenses.page.table.status")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3.5 py-2.5 font-semibold text-right",
											children: t("finance:expensesReports.expenses.page.table.action")
										})
									] })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-slate-100",
									children: expensesQuery.data.items.map((exp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-slate-50/70",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5 font-mono font-semibold text-slate-900",
												children: exp.expenseNumber
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5 font-mono tabular-nums text-slate-700",
												children: exp.expenseDate
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5 font-medium text-slate-800",
												children: exp.categoryNameSnapshot
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "px-3.5 py-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-900",
													children: exp.vendorName || "—"
												}), (exp.description || exp.referenceNumber) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500",
													children: [exp.referenceNumber, exp.description].filter(Boolean).join(" · ")
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5",
												children: formatPaymentMethodLabel(exp.paymentMethod)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900",
												children: formatPaiseToInr(exp.amountPaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: exp.expenseStatus === "POSTED" ? "font-semibold text-emerald-700" : "font-semibold text-slate-500",
													children: t(`finance:expensesReports.expenses.status.${exp.expenseStatus}`, { defaultValue: exp.expenseStatus })
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3.5 py-2.5 text-right",
												children: !isReadOnly && exp.expenseStatus === "POSTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => {
														setReverseTarget(exp);
														setReverseReason("");
														setReverseConfirm(false);
													},
													className: "inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.expenses.page.table.reverse") })]
												})
											})
										]
									}, exp._id))
								})]
							})
						}), expensesQuery.data.pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between pt-2 text-xs text-slate-600",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "tabular-nums",
								children: t("finance:expensesReports.expenses.page.pagination.summary", {
									page: expensesQuery.data.pagination.page,
									totalPages: expensesQuery.data.pagination.totalPages
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: page <= 1,
									onClick: () => setPage((p) => Math.max(1, p - 1)),
									className: "min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer",
									children: t("finance:expensesReports.expenses.page.pagination.previous")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: page >= expensesQuery.data.pagination.totalPages,
									onClick: () => setPage((p) => p + 1),
									className: "min-h-[36px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer",
									children: t("finance:expensesReports.expenses.page.pagination.next")
								})]
							})]
						})] })
					]
				})
			}),
			formOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExpenseFormModal, {
				categories,
				onClose: () => setFormOpen(false)
			}),
			categoriesOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:expensesReports.expenses.page.categoriesModal.title")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCategoriesOpen(false),
								"aria-label": t("common:actions.close"),
								className: "p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: (e) => {
								e.preventDefault();
								if (newCategoryName.trim().length < 2) return;
								createCategoryMutation.mutate(newCategoryName.trim());
							},
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								minLength: 2,
								maxLength: 60,
								required: true,
								value: newCategoryName,
								onChange: (e) => setNewCategoryName(e.target.value),
								placeholder: t("finance:expensesReports.expenses.page.categoriesModal.newPlaceholder"),
								className: "flex-1 min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: createCategoryMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
								children: t("finance:expensesReports.expenses.page.categoriesModal.add")
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-slate-600",
								children: t("finance:expensesReports.expenses.page.categoriesModal.missingPrompt")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: initializeDefaultsMutation.isPending,
								onClick: () => initializeDefaultsMutation.mutate(),
								className: "font-semibold text-teal-700 hover:underline disabled:opacity-50 cursor-pointer",
								children: initializeDefaultsMutation.isPending ? t("finance:expensesReports.expenses.page.categoriesModal.loading") : t("finance:expensesReports.expenses.page.categoriesModal.loadDefaults")
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-slate-100 rounded-xl border border-slate-200",
							children: categories.map((cat) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-3 flex flex-wrap items-center justify-between gap-2 text-xs",
								children: editingCat?.id === cat._id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									onSubmit: (e) => {
										e.preventDefault();
										if (editingCat.name.trim().length < 2) return;
										updateCategoryMutation.mutate({
											id: cat._id,
											name: editingCat.name.trim()
										});
									},
									className: "flex flex-1 items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: editingCat.name,
											onChange: (e) => setEditingCat({
												id: cat._id,
												name: e.target.value
											}),
											className: "flex-1 min-h-[34px] rounded-lg border border-slate-300 px-2.5 text-xs"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "submit",
											className: "min-h-[34px] rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white cursor-pointer",
											children: t("common:actions.save")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setEditingCat(null),
											className: "min-h-[34px] rounded-lg border border-slate-300 px-2.5 text-xs cursor-pointer",
											children: t("common:actions.cancel")
										})
									]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900",
									children: cat.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-mono text-[11px] text-slate-500",
									children: [
										cat.categoryCode,
										" ·",
										" ",
										t(`common:status.${cat.status}`, { defaultValue: cat.status })
									]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setEditingCat({
											id: cat._id,
											name: cat.name
										}),
										className: "text-xs font-semibold text-slate-700 hover:text-teal-700 cursor-pointer",
										children: t("finance:expensesReports.expenses.page.categoriesModal.rename")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => updateCategoryMutation.mutate({
											id: cat._id,
											status: cat.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"
										}),
										className: "text-xs font-semibold text-teal-700 hover:underline cursor-pointer",
										children: cat.status === "ACTIVE" ? t("finance:expensesReports.expenses.page.categoriesModal.deactivate") : t("finance:expensesReports.expenses.page.categoriesModal.activate")
									})]
								})] })
							}, cat._id))
						})
					]
				})
			}),
			reverseTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						if (!reverseConfirm) return;
						reverseMutation.mutate(reverseTarget);
					},
					className: "w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:expensesReports.expenses.page.reverseModal.title", { number: reverseTarget.expenseNumber })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setReverseTarget(null),
								"aria-label": t("common:actions.close"),
								className: "p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:expensesReports.expenses.page.reverseModal.reasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							minLength: 3,
							maxLength: 300,
							value: reverseReason,
							onChange: (e) => setReverseReason(e.target.value),
							placeholder: t("finance:expensesReports.expenses.page.reverseModal.reasonPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-2 text-xs text-slate-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: reverseConfirm,
								onChange: (e) => setReverseConfirm(e.target.checked),
								className: "mt-0.5 h-4 w-4 accent-red-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:expensesReports.expenses.page.reverseModal.confirmLabel") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setReverseTarget(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: !reverseConfirm || reverseReason.trim().length < 3 || reverseMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer",
								children: reverseMutation.isPending ? t("finance:expensesReports.expenses.page.reverseModal.submitting") : t("finance:expensesReports.expenses.page.reverseModal.submit")
							})]
						})
					]
				})
			})
		]
	});
}
export { ExpensesPage };
