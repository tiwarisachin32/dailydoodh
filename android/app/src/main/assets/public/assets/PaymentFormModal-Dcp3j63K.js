import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Bt as ChevronUp, Ht as ChevronLeft, P as RefreshCw, R as Printer, Rt as CircleCheck, Tt as Download, Ut as ChevronDown, Vt as ChevronRight, Wt as Check, Z as MessageCircle, c as UserCheck, cn as require_react, f as TriangleAlert, j as Search, t as X, tt as Lock, xt as Eye } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, k as i18n } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as financeApi } from "./financeApi-CW0ol4n2.js";
import { C as getTodayIstIsoDate, D as parseRupeesInputToPaise, E as parseNonNegativeRupeesToPaise, m as formatPaymentMethodLabel, p as formatPaiseToInr, y as formatSignedPaiseAccountLabel } from "./formatters-CO7nw2SC.js";
import { t as customerApi } from "./customerApi-DgiFjAg7.js";
import { t as ReceiptPdfPreviewModal } from "./ReceiptPdfPreviewModal-BjW0Agcf.js";
import { t as WhatsAppShareModal } from "./WhatsAppShareModal-cJ5fEbUp.js";
// src/features/shop/finance/paymentCustomerSelectionUtils.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function buildPaymentCustomerListFilters(params) {
	const safeLimit = Math.min(100, Math.max(1, Math.trunc(params.limit ?? 25)));
	const safePage = Math.max(1, Math.trunc(params.page ?? 1));
	const trimmedSearch = params.search?.trim();
	return {
		search: trimmedSearch ? trimmedSearch : void 0,
		status: "ALL",
		sortBy: "fullName",
		sortDir: "asc",
		page: safePage,
		limit: safeLimit
	};
}
function isCustomerOpeningBalancePending(customer) {
	if (!customer) return false;
	return !customer.openingBalanceConsumed && customer.openingBalanceType !== "NONE" && Number(customer.openingBalancePaise ?? 0) > 0;
}
function getCustomerStatusBadgeStyle(status) {
	switch (status) {
		case "ACTIVE": return {
			label: i18n.t("common:status.ACTIVE", { defaultValue: "Active" }),
			className: "bg-emerald-50 text-emerald-800 border-emerald-200"
		};
		case "PAUSED": return {
			label: i18n.t("common:status.PAUSED", { defaultValue: "Paused" }),
			className: "bg-amber-50 text-amber-800 border-amber-200"
		};
		default: return {
			label: i18n.t("common:status.INACTIVE", { defaultValue: "Inactive" }),
			className: "bg-slate-100 text-slate-700 border-slate-300"
		};
	}
}
function evaluatePaymentCustomerEligibility(params) {
	if (!params.customerId) return {
		canSubmit: false,
		openingBalancePending: false,
		inactiveWithNoDues: false,
		unpaidInvoices: [],
		infoBanner: null,
		blockReason: i18n.t("finance:payments.eligibility.selectCustomer", { defaultValue: "Select a customer to load account details and record a payment." })
	};
	if (params.isAccountLoading || !params.accountData) return {
		canSubmit: false,
		openingBalancePending: false,
		inactiveWithNoDues: false,
		unpaidInvoices: [],
		infoBanner: null,
		blockReason: params.isAccountError ? i18n.t("finance:payments.eligibility.accountLoadError", { defaultValue: "Unable to load customer account summary. Retry before recording payment." }) : i18n.t("finance:payments.eligibility.accountLoading", { defaultValue: "Loading customer financial account summary..." })
	};
	const { customer, account } = params.accountData;
	const openingBalancePending = isCustomerOpeningBalancePending(customer);
	const unpaidInvoices = account.obligations.filter((ob) => ob.targetType === "INVOICE" && ob.remainingAmountPaise > 0).map((ob) => ({
		targetId: ob.targetId,
		label: ob.label,
		remainingAmountPaise: ob.remainingAmountPaise
	}));
	if (openingBalancePending) return {
		canSubmit: false,
		openingBalancePending: true,
		inactiveWithNoDues: false,
		unpaidInvoices,
		infoBanner: null,
		blockReason: i18n.t("finance:payments.eligibility.openingBalancePending", { defaultValue: "Opening balance initialization is pending for this customer. Import opening balances before recording payments." })
	};
	const inactiveWithNoDues = customer.status === "INACTIVE" && account.outstandingObligationsPaise <= 0;
	let infoBanner = null;
	if (customer.status === "INACTIVE" && account.outstandingObligationsPaise > 0) infoBanner = i18n.t("finance:payments.eligibility.inactiveWithDues", { defaultValue: "Inactive customer with outstanding dues — payment allowed to settle open balance." });
	else if (inactiveWithNoDues) infoBanner = i18n.t("finance:payments.eligibility.inactiveNoDues", { defaultValue: "Inactive customer currently has no open dues." });
	else if (account.obligations.length === 0) infoBanner = i18n.t("finance:payments.eligibility.advanceOnly", { defaultValue: "No unpaid invoices or open dues. Any payment recorded will be retained as unapplied advance credit." });
	return {
		canSubmit: true,
		openingBalancePending: false,
		inactiveWithNoDues,
		unpaidInvoices,
		infoBanner,
		blockReason: null
	};
}
// src/features/shop/finance/PaymentCustomerSelector.tsx
var import_jsx_runtime = require_jsx_runtime();
function PaymentCustomerSelector({ selectedCustomerId, selectedCustomer, fallbackCustomerName, lockedByInvoice, onSelectCustomer, onClearInvoiceLock }) {
	const { t } = useTranslation(["finance", "common"]);
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [debouncedSearch, setDebouncedSearch] = (0, import_react.useState)("");
	const [page, setPage] = (0, import_react.useState)(1);
	const [pickerOpen, setPickerOpen] = (0, import_react.useState)(() => !selectedCustomerId);
	(0, import_react.useEffect)(() => {
		setPickerOpen(!selectedCustomerId);
	}, [selectedCustomerId]);
	(0, import_react.useEffect)(() => {
		const timer = window.setTimeout(() => {
			const normalized = searchInput.trim();
			setDebouncedSearch(normalized);
			setPage(1);
		}, 250);
		return () => window.clearTimeout(timer);
	}, [searchInput]);
	const customersQuery = useQuery({
		queryKey: [
			"customers",
			"payment-modal",
			debouncedSearch,
			page
		],
		queryFn: ({ signal }) => customerApi.list(buildPaymentCustomerListFilters({
			search: debouncedSearch || void 0,
			page,
			limit: 25
		}), { signal }),
		enabled: !lockedByInvoice && (!selectedCustomerId || pickerOpen)
	});
	const items = customersQuery.data?.items ?? [];
	const pagination = customersQuery.data?.pagination;
	if (lockedByInvoice && selectedCustomerId) {
		const displayName = selectedCustomer?.fullName || fallbackCustomerName || t("finance:payments.selector.selectedCustomerFallback");
		const statusBadge = selectedCustomer ? getCustomerStatusBadgeStyle(selectedCustomer.status) : null;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-1.5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block text-xs font-medium text-slate-700",
					children: t("finance:payments.selector.customerLabel")
				}), onClearInvoiceLock && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => {
						onClearInvoiceLock();
						setPickerOpen(true);
					},
					className: "text-xs font-semibold text-teal-700 hover:underline cursor-pointer",
					children: t("finance:payments.selector.clearInvoiceLock")
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-semibold text-slate-900",
								children: displayName
							}),
							selectedCustomer?.customerCode && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-xs text-slate-600",
								children: [
									"(",
									selectedCustomer.customerCode,
									")"
								]
							}),
							statusBadge && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${statusBadge.className}`,
								children: statusBadge.label
							})
						]
					}), selectedCustomer?.mobile && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-0.5 font-mono text-[11px] text-slate-500",
						children: [selectedCustomer.mobile, selectedCustomer.locality ? ` · ${selectedCustomer.locality}` : ""]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "inline-flex items-center gap-1 rounded-lg bg-slate-200/80 px-2 py-1 text-[11px] font-medium text-slate-700",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
						className: "h-3 w-3",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.selector.tiedToInvoice") })]
				})]
			})]
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						htmlFor: "payment-customer-search",
						className: "block text-xs font-medium text-slate-700",
						children: t("finance:payments.selector.customerLabel")
					}),
					selectedCustomerId && !pickerOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setPickerOpen(true),
						className: "text-xs font-semibold text-teal-700 hover:underline cursor-pointer",
						children: t("finance:payments.selector.changeCustomer")
					}),
					selectedCustomerId && pickerOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setPickerOpen(false),
						className: "text-xs font-semibold text-slate-600 hover:underline cursor-pointer",
						children: t("finance:payments.selector.keepSelected")
					})
				]
			}),
			selectedCustomerId && !pickerOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/50 px-3.5 py-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, {
								className: "h-4 w-4 shrink-0 text-teal-700",
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-semibold text-slate-900 truncate",
								children: selectedCustomer?.fullName || fallbackCustomerName || t("finance:payments.selector.selectedCustomerFallback")
							}),
							selectedCustomer?.customerCode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-xs text-slate-600",
								children: selectedCustomer.customerCode
							}),
							selectedCustomer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${getCustomerStatusBadgeStyle(selectedCustomer.status).className}`,
								children: getCustomerStatusBadgeStyle(selectedCustomer.status).label
							})
						]
					}), selectedCustomer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-0.5 font-mono text-[11px] text-slate-600 truncate",
						children: [selectedCustomer.mobile, selectedCustomer.locality ? ` · ${selectedCustomer.locality}` : selectedCustomer.addressLine1 ? ` · ${selectedCustomer.addressLine1}` : ""]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setPickerOpen(true),
					className: "min-h-[36px] shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
					children: t("finance:payments.selector.switchCustomer")
				})]
			}),
			(!selectedCustomerId || pickerOpen) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-slate-300 bg-white overflow-hidden",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative border-b border-slate-200 bg-slate-50/70 p-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
								className: "h-4 w-4 text-slate-400 absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none",
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "payment-customer-search",
								type: "search",
								value: searchInput,
								onChange: (e) => setSearchInput(e.target.value),
								placeholder: t("finance:payments.selector.searchPlaceholder"),
								"aria-label": t("finance:payments.selector.searchAria"),
								className: "min-h-[42px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
							}),
							searchInput && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setSearchInput("");
									setDebouncedSearch("");
									setPage(1);
								},
								"aria-label": t("finance:payments.selector.clearSearchAria"),
								className: "absolute right-4 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
							})
						]
					}),
					customersQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-center gap-2 px-4 py-6 text-xs text-slate-600",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-4 w-4 animate-spin text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.selector.loading") })]
					}),
					customersQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "m-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: customersQuery.error instanceof Error ? customersQuery.error.message : t("finance:payments.selector.loadError") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => void customersQuery.refetch(),
							className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 font-semibold text-red-800 hover:bg-red-100 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
						})]
					}),
					!customersQuery.isLoading && !customersQuery.isError && customersQuery.data && items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "px-4 py-5 text-center text-xs text-slate-600 space-y-2",
						children: debouncedSearch ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("finance:payments.selector.noMatches", { query: debouncedSearch }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								setSearchInput("");
								setDebouncedSearch("");
								setPage(1);
							},
							className: "inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 bg-white px-3 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
							children: t("finance:payments.selector.clearSearch")
						})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("finance:payments.selector.noCustomersYet") })
					}),
					!customersQuery.isLoading && !customersQuery.isError && items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						role: "listbox",
						"aria-label": t("finance:payments.selector.listboxAria"),
						className: "max-h-56 overflow-y-auto divide-y divide-slate-100",
						children: items.map((c) => {
							const isSelected = c._id === selectedCustomerId;
							const statusBadge = getCustomerStatusBadgeStyle(c.status);
							const openingPending = isCustomerOpeningBalancePending(c);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "option",
								"aria-selected": isSelected,
								onClick: () => {
									onSelectCustomer(c);
									setPickerOpen(false);
								},
								className: `w-full min-h-[48px] px-3 py-2.5 text-left flex items-start justify-between gap-2 transition-colors cursor-pointer ${isSelected ? "bg-teal-50/80" : "bg-white hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1 space-y-0.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-1.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs font-semibold text-slate-900",
													children: c.fullName
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-[11px] text-slate-500",
													children: c.customerCode
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${statusBadge.className}`,
													children: statusBadge.label
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-mono text-[11px] text-slate-600 truncate",
											children: [c.mobile, c.locality ? ` · ${c.locality}` : c.addressLine1 ? ` · ${c.addressLine1}` : ""]
										}),
										openingPending && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "inline-flex items-center gap-1 text-[11px] font-medium text-amber-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-3 w-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.selector.openingPending") })]
										})
									]
								}), isSelected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
									className: "h-4 w-4 shrink-0 text-teal-700 mt-0.5",
									"aria-hidden": "true"
								})]
							}, c._id);
						})
					}), pagination && pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "tabular-nums",
							children: t("finance:payments.selector.pagination", {
								page: pagination.page,
								totalPages: pagination.totalPages,
								count: pagination.total
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: page <= 1 || customersQuery.isFetching,
								onClick: () => setPage((p) => Math.max(1, p - 1)),
								className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-700 disabled:opacity-40 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.selector.prev") })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: page >= pagination.totalPages || customersQuery.isFetching,
								onClick: () => setPage((p) => p + 1),
								className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 font-semibold text-slate-700 disabled:opacity-40 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.selector.next") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-3.5 w-3.5" })]
							})]
						})]
					})] })
				]
			})
		]
	});
}
// src/features/shop/finance/PaymentFormModal.tsx
function PaymentFormModal({ initialCustomerId, initialCustomerName, initialAmountPaise, initialTargetInvoiceId, onClose, onSuccess }) {
	const { t } = useTranslation(["finance", "common"]);
	const queryClient = useQueryClient();
	const [operationId, setOperationId] = (0, import_react.useState)(() => crypto.randomUUID());
	const [customerId, setCustomerId] = (0, import_react.useState)(initialCustomerId ?? "");
	const [selectedCustomerRecord, setSelectedCustomerRecord] = (0, import_react.useState)(null);
	const [lockedTargetInvoiceId, setLockedTargetInvoiceId] = (0, import_react.useState)(initialTargetInvoiceId ?? "");
	const [amountRupees, setAmountRupees] = (0, import_react.useState)(initialAmountPaise ? String(initialAmountPaise / 100) : "");
	const [paymentDate, setPaymentDate] = (0, import_react.useState)(getTodayIstIsoDate());
	const [paymentMethod, setPaymentMethod] = (0, import_react.useState)("CASH");
	const [referenceNumber, setReferenceNumber] = (0, import_react.useState)("");
	const [notes, setNotes] = (0, import_react.useState)("");
	const [strategy, setStrategy] = (0, import_react.useState)(initialTargetInvoiceId ? "MANUAL" : "OLDEST_DUE_FIRST");
	const [manualInputs, setManualInputs] = (0, import_react.useState)(() => initialTargetInvoiceId && initialAmountPaise ? { [`INVOICE:${initialTargetInvoiceId}`]: String(initialAmountPaise / 100) } : {});
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const [showAdvancedOptions, setShowAdvancedOptions] = (0, import_react.useState)(Boolean(initialTargetInvoiceId));
	const [recordedPayment, setRecordedPayment] = (0, import_react.useState)(null);
	const [recordedCustomerName, setRecordedCustomerName] = (0, import_react.useState)(null);
	const [receiptPreview, setReceiptPreview] = (0, import_react.useState)(null);
	const [downloadingPdf, setDownloadingPdf] = (0, import_react.useState)(false);
	const [receiptActionError, setReceiptActionError] = (0, import_react.useState)(null);
	const [whatsappTarget, setWhatsappTarget] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		setOperationId(crypto.randomUUID());
		setCustomerId(initialCustomerId ?? "");
		setSelectedCustomerRecord(null);
		setLockedTargetInvoiceId(initialTargetInvoiceId ?? "");
		setAmountRupees(initialAmountPaise ? String(initialAmountPaise / 100) : "");
		setPaymentDate(getTodayIstIsoDate());
		setPaymentMethod("CASH");
		setReferenceNumber("");
		setNotes("");
		setStrategy(initialTargetInvoiceId ? "MANUAL" : "OLDEST_DUE_FIRST");
		setManualInputs(initialTargetInvoiceId && initialAmountPaise ? { [`INVOICE:${initialTargetInvoiceId}`]: String(initialAmountPaise / 100) } : {});
		setErrorMsg(null);
		setShowAdvancedOptions(Boolean(initialTargetInvoiceId));
		setRecordedPayment(null);
		setRecordedCustomerName(null);
		setReceiptPreview(null);
		setReceiptActionError(null);
		setWhatsappTarget(null);
	}, [
		initialCustomerId,
		initialAmountPaise,
		initialTargetInvoiceId
	]);
	const accountQuery = useQuery({
		queryKey: ["customer-account", customerId],
		queryFn: () => financeApi.getCustomerAccount(customerId),
		enabled: Boolean(customerId)
	});
	const activeCustomer = accountQuery.data?.customer ?? selectedCustomerRecord;
	const eligibility = evaluatePaymentCustomerEligibility({
		customerId,
		accountData: accountQuery.data,
		isAccountLoading: accountQuery.isLoading,
		isAccountError: accountQuery.isError
	});
	const parsedAmount = parseRupeesInputToPaise(amountRupees);
	const amountPaise = parsedAmount.ok ? parsedAmount.pricePaise : 0;
	const manualAllocations = strategy === "MANUAL" ? Object.entries(manualInputs).map(([key, raw]) => {
		const parsed = parseNonNegativeRupeesToPaise(raw);
		if (!parsed.ok || parsed.paise <= 0) return null;
		const [targetType, targetId] = key.split(":");
		return {
			targetType,
			targetId,
			amountPaise: parsed.paise
		};
	}).filter((x) => Boolean(x)) : void 0;
	const previewQuery = useQuery({
		queryKey: [
			"payment-preview",
			customerId,
			amountPaise,
			strategy,
			JSON.stringify(manualAllocations ?? [])
		],
		queryFn: () => financeApi.previewPayment({
			customerId,
			amountPaise,
			allocationStrategy: strategy,
			manualAllocations: strategy === "MANUAL" && manualAllocations && manualAllocations.length > 0 ? manualAllocations : void 0
		}),
		enabled: Boolean(customerId) && eligibility.canSubmit && amountPaise > 0
	});
	const recordMutation = useMutation({
		mutationFn: () => financeApi.recordPayment({
			customerId,
			amountPaise,
			paymentDate,
			paymentMethod,
			referenceNumber: referenceNumber.trim() || null,
			notes: notes.trim() || null,
			allocationStrategy: strategy,
			manualAllocations: strategy === "MANUAL" && manualAllocations && manualAllocations.length > 0 ? manualAllocations : void 0,
			operationId
		}),
		onSuccess: async (res) => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customers"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-payments"] }),
				queryClient.invalidateQueries({ queryKey: ["payments"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-invoices"] }),
				queryClient.invalidateQueries({ queryKey: ["invoices"] }),
				queryClient.invalidateQueries({ queryKey: ["invoice-detail"] }),
				queryClient.invalidateQueries({ queryKey: ["billing-summary"] }),
				queryClient.invalidateQueries({ queryKey: ["customer-account"] }),
				queryClient.invalidateQueries({ queryKey: ["customer-ledger"] }),
				queryClient.invalidateQueries({ queryKey: ["report-billing"] }),
				queryClient.invalidateQueries({ queryKey: ["report-dues"] }),
				queryClient.invalidateQueries({ queryKey: ["report-collections"] }),
				queryClient.invalidateQueries({ queryKey: ["report-advances"] }),
				queryClient.invalidateQueries({ queryKey: ["report-cash-movement"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-reconciliation"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] })
			]);
			onSuccess?.(res.payment._id);
			setRecordedPayment(res.payment);
			setRecordedCustomerName(accountQuery.data?.customer.fullName ?? selectedCustomerRecord?.fullName ?? initialCustomerName ?? null);
			setReceiptActionError(null);
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("finance:payments.formModal.validation.submitError"));
		}
	});
	const handleDownloadReceiptPdf = async (paymentId) => {
		if (downloadingPdf) return;
		setDownloadingPdf(true);
		setReceiptActionError(null);
		try {
			await financeApi.downloadPaymentReceiptPdf(paymentId);
		} catch (err) {
			setReceiptActionError(err instanceof ApiClientError ? err.message : t("finance:payments.page.pdfError"));
		} finally {
			setDownloadingPdf(false);
		}
	};
	const handleRecordAnother = () => {
		setRecordedPayment(null);
		setRecordedCustomerName(null);
		setReceiptPreview(null);
		setReceiptActionError(null);
		setWhatsappTarget(null);
		setOperationId(crypto.randomUUID());
		setCustomerId("");
		setSelectedCustomerRecord(null);
		setLockedTargetInvoiceId("");
		setAmountRupees("");
		setPaymentDate(getTodayIstIsoDate());
		setPaymentMethod("CASH");
		setReferenceNumber("");
		setNotes("");
		setStrategy("OLDEST_DUE_FIRST");
		setManualInputs({});
		setErrorMsg(null);
		setShowAdvancedOptions(false);
	};
	const handleClearInvoiceLock = () => {
		setLockedTargetInvoiceId("");
		setStrategy("OLDEST_DUE_FIRST");
		setManualInputs({});
		setErrorMsg(null);
	};
	const handleSelectCustomer = (customer) => {
		setCustomerId(customer._id);
		setSelectedCustomerRecord(customer);
		setManualInputs({});
		setErrorMsg(null);
	};
	const handleSubmit = (e) => {
		e.preventDefault();
		setErrorMsg(null);
		if (!customerId) {
			setErrorMsg(t("finance:payments.formModal.validation.selectCustomer"));
			return;
		}
		if (!eligibility.canSubmit) {
			setErrorMsg(eligibility.blockReason ?? t("finance:payments.formModal.validation.accountNotReady"));
			return;
		}
		if (!parsedAmount.ok) {
			setErrorMsg(parsedAmount.error);
			return;
		}
		if (strategy === "MANUAL" && manualAllocations) {
			if (manualAllocations.reduce((s, a) => s + a.amountPaise, 0) > amountPaise) {
				setErrorMsg(t("finance:payments.formModal.validation.manualExceedsAmount"));
				return;
			}
		}
		if (paymentMethod === "CHEQUE" && !referenceNumber.trim()) {
			setErrorMsg(t("finance:payments.formModal.validation.chequeRefRequired"));
			return;
		}
		recordMutation.mutate();
	};
	const preview = previewQuery.data;
	const accountOverview = accountQuery.data;
	const accountSnapshot = accountOverview?.account;
	const netBalanceLabel = accountSnapshot ? formatSignedPaiseAccountLabel(accountSnapshot.netBalancePaise) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "payment-modal-title",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 pr-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "payment-modal-title",
							className: "text-base font-semibold text-slate-900 truncate",
							children: activeCustomer?.fullName || initialCustomerName ? t("finance:payments.formModal.titleWithCustomer", { name: activeCustomer?.fullName || initialCustomerName }) : t("finance:payments.formModal.title")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: t("finance:payments.formModal.subtitle")
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": t("common:actions.close"),
						className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
					})]
				}), recordedPayment ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-4 sm:p-5 space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
										className: "h-5 w-5 text-emerald-700 shrink-0 mt-0.5",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-bold text-emerald-950",
										children: t("finance:payments.formModal.receiptStep.title")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-emerald-900 mt-0.5",
										children: t("finance:payments.formModal.receiptStep.subtitle", { number: recordedPayment.paymentNumber })
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-base font-bold text-emerald-900 tabular-nums",
									children: formatPaiseToInr(recordedPayment.amountPaise)
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
								className: "grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl bg-white/90 border border-emerald-200/80 p-3 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-slate-500",
										children: t("finance:payments.formModal.receiptStep.customer")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-0.5 font-semibold text-slate-900 truncate",
										children: recordedCustomerName ?? t("finance:payments.page.table.customerFallback")
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-slate-500",
										children: t("finance:payments.formModal.receiptStep.method")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-0.5 font-semibold text-slate-900",
										children: formatPaymentMethodLabel(recordedPayment.paymentMethod)
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-slate-500",
										children: t("finance:payments.page.table.allocated")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-0.5 font-mono font-semibold text-emerald-700 tabular-nums",
										children: formatPaiseToInr(recordedPayment.allocatedAmountPaise)
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-slate-500",
										children: t("finance:payments.page.table.unapplied")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-0.5 font-mono font-semibold text-sky-800 tabular-nums",
										children: formatPaiseToInr(recordedPayment.unappliedAmountPaise)
									})] })
								]
							})]
						}),
						receiptActionError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
							children: receiptActionError
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2.5 sm:grid-cols-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setReceiptPreview({ autoPrint: false }),
									className: "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.page.actions.preview") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: downloadingPdf,
									onClick: () => void handleDownloadReceiptPdf(recordedPayment._id),
									className: "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: downloadingPdf ? t("finance:payments.page.actions.saving") : t("finance:payments.detail.actions.downloadPdf") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setWhatsappTarget({
										type: "PAYMENT_RECEIPT",
										paymentId: recordedPayment._id,
										titleHint: t("finance:payments.page.actions.shareHint", { number: recordedPayment.paymentNumber })
									}),
									className: "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.page.actions.whatsapp") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setReceiptPreview({ autoPrint: true }),
									className: "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.page.actions.print") })]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: `/shop/payments/${recordedPayment._id}`,
								onClick: onClose,
								className: "text-xs font-semibold text-teal-700 hover:underline",
								children: t("finance:payments.formModal.receiptStep.openFullReceipt")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 ml-auto",
								children: [!initialTargetInvoiceId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handleRecordAnother,
									className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: t("finance:payments.formModal.receiptStep.recordAnother")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: onClose,
									className: "min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
									children: t("common:actions.done")
								})]
							})]
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "p-4 sm:p-5 space-y-4",
					children: [
						errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
							children: errorMsg
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentCustomerSelector, {
							selectedCustomerId: customerId,
							selectedCustomer: activeCustomer ?? null,
							fallbackCustomerName: initialCustomerName,
							lockedByInvoice: Boolean(lockedTargetInvoiceId),
							onSelectCustomer: handleSelectCustomer,
							onClearInvoiceLock: lockedTargetInvoiceId ? handleClearInvoiceLock : void 0
						}),
						customerId && accountQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-4 w-4 animate-spin text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.formModal.loadingSummary") })]
						}),
						customerId && accountQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: accountQuery.error instanceof Error ? accountQuery.error.message : t("finance:payments.formModal.summaryLoadError") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => void accountQuery.refetch(),
								className: "inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-red-300 bg-white px-2.5 font-semibold text-red-800 hover:bg-red-100 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry") })]
							})]
						}),
						customerId && accountOverview && accountSnapshot && netBalanceLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-1.5 min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-900",
												children: accountOverview.customer.fullName
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono text-slate-600",
												children: [
													"(",
													accountOverview.customer.customerCode,
													")"
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${getCustomerStatusBadgeStyle(accountOverview.customer.status).className}`,
												children: getCustomerStatusBadgeStyle(accountOverview.customer.status).label
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `font-mono font-bold tabular-nums ${netBalanceLabel.tone === "due" ? "text-red-700" : netBalanceLabel.tone === "advance" ? "text-emerald-700" : "text-slate-800"}`,
										children: t("finance:payments.formModal.netLabel", { balance: netBalanceLabel.text })
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2 sm:grid-cols-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg border border-slate-200 bg-white px-3 py-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:payments.formModal.outstandingDues")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 font-mono font-bold text-slate-900 tabular-nums",
												children: formatPaiseToInr(accountSnapshot.outstandingObligationsPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg border border-slate-200 bg-white px-3 py-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-slate-500",
													children: t("finance:payments.formModal.unpaidInvoices")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 font-mono font-bold text-slate-900 tabular-nums",
													children: eligibility.unpaidInvoices.length
												}),
												eligibility.unpaidInvoices.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "mt-0.5 text-[10px] text-slate-500 truncate",
													children: [eligibility.unpaidInvoices.slice(0, 2).map((inv) => inv.label).join(", "), eligibility.unpaidInvoices.length > 2 ? "…" : ""]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "col-span-2 sm:col-span-1 rounded-lg border border-slate-200 bg-white px-3 py-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("finance:payments.formModal.availableAdvance")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 font-mono font-bold text-emerald-700 tabular-nums",
												children: formatPaiseToInr(accountSnapshot.unappliedAdvancePaise)
											})]
										})
									]
								}),
								eligibility.openingBalancePending && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-amber-950 flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.formModal.openingBalanceWarning", {
											amount: formatPaiseToInr(accountOverview.customer.openingBalancePaise),
											type: accountOverview.customer.openingBalanceType
										}) })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: "/shop/reports?tab=opening-balances",
										onClick: onClose,
										className: "font-semibold text-amber-950 underline whitespace-nowrap",
										children: t("finance:payments.formModal.reviewAndImport")
									})]
								}),
								!eligibility.openingBalancePending && eligibility.infoBanner && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-700",
									children: eligibility.infoBanner
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 mb-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700",
									children: t("finance:payments.formModal.fields.amountReceived")
								}), accountSnapshot && accountSnapshot.outstandingObligationsPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setAmountRupees(String(accountSnapshot.outstandingObligationsPaise / 100)),
									className: "text-[11px] font-semibold text-teal-700 hover:underline cursor-pointer tabular-nums",
									children: t("finance:payments.formModal.fillFullDue", { amount: formatPaiseToInr(accountSnapshot.outstandingObligationsPaise) })
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								inputMode: "decimal",
								required: true,
								value: amountRupees,
								onChange: (e) => setAmountRupees(e.target.value),
								placeholder: t("finance:payments.formModal.fields.amountPlaceholder"),
								className: "min-h-[46px] w-full rounded-xl border border-slate-300 px-3 font-mono text-base font-bold"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("finance:payments.formModal.fields.paymentMethod")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-3 gap-1.5",
								children: [["CASH", "UPI"].map((method) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setPaymentMethod(method),
									className: `min-h-[46px] rounded-xl border px-2 text-xs font-semibold transition-colors cursor-pointer ${paymentMethod === method ? "border-teal-700 bg-teal-50 text-teal-900" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`,
									children: t(`common:paymentMethods.${method}`)
								}, method)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": t("finance:payments.formModal.otherMethodAria"),
									value: paymentMethod === "CASH" || paymentMethod === "UPI" ? "" : paymentMethod,
									onChange: (e) => {
										if (e.target.value) setPaymentMethod(e.target.value);
									},
									className: `min-h-[46px] rounded-xl border px-2 text-xs font-semibold cursor-pointer ${paymentMethod !== "CASH" && paymentMethod !== "UPI" ? "border-teal-700 bg-teal-50 text-teal-900" : "border-slate-300 bg-white text-slate-700"}`,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: t("finance:payments.formModal.otherMethodOption")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "BANK_TRANSFER",
											children: t("common:paymentMethods.BANK_TRANSFER")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "CHEQUE",
											children: t("finance:payments.formModal.fields.chequeClearedOption")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "OTHER",
											children: t("common:paymentMethods.OTHER")
										})
									]
								})]
							})] })]
						}),
						paymentMethod === "CHEQUE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("finance:payments.formModal.fields.chequeReferenceLabel")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								value: referenceNumber,
								onChange: (e) => setReferenceNumber(e.target.value),
								placeholder: t("finance:payments.formModal.fields.chequeReferencePlaceholder"),
								className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-xs"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-[11px] text-amber-800",
								children: t("finance:payments.formModal.fields.chequeHint")
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 overflow-hidden",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-expanded": showAdvancedOptions,
								onClick: () => setShowAdvancedOptions((prev) => !prev),
								className: "flex w-full min-h-[44px] items-center justify-between gap-2 px-3.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.formModal.advancedOptionsToggle") }), showAdvancedOptions ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
									className: "h-4 w-4 text-slate-500",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
									className: "h-4 w-4 text-slate-500",
									"aria-hidden": "true"
								})]
							}), showAdvancedOptions && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-t border-slate-100 p-3.5 space-y-3 bg-slate-50/50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("finance:payments.formModal.fields.paymentDate")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										required: true,
										max: getTodayIstIsoDate(),
										value: paymentDate,
										onChange: (e) => setPaymentDate(e.target.value),
										className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs"
									})] }), paymentMethod !== "CHEQUE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("finance:payments.formModal.fields.referenceLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: referenceNumber,
										onChange: (e) => setReferenceNumber(e.target.value),
										placeholder: t("finance:payments.formModal.fields.referencePlaceholder"),
										className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("finance:payments.formModal.fields.allocationStrategy")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: strategy,
										onChange: (e) => setStrategy(e.target.value),
										className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "OLDEST_DUE_FIRST",
											children: t("finance:payments.formModal.fields.strategyFifo")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "MANUAL",
											children: t("finance:payments.formModal.fields.strategyManual")
										})]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("finance:payments.formModal.fields.notesLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: notes,
										onChange: (e) => setNotes(e.target.value),
										placeholder: t("finance:payments.formModal.fields.notesPlaceholder"),
										className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
									})] })]
								})]
							})]
						}),
						previewQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900",
							children: previewQuery.error instanceof Error ? previewQuery.error.message : t("finance:payments.formModal.previewWarning")
						}),
						preview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-900",
										children: t("finance:payments.formModal.preview.title")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-slate-700 tabular-nums",
										children: [
											t("finance:payments.formModal.preview.current", { balance: formatSignedPaiseAccountLabel(preview.currentNetBalancePaise).text }),
											" ",
											"→",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t("finance:payments.formModal.preview.projected", { balance: formatSignedPaiseAccountLabel(preview.projectedNetBalancePaise).text }) })
										]
									})]
								}),
								strategy === "MANUAL" && preview.openObligations.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2 border-t border-slate-200 pt-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-600",
										children: t("finance:payments.formModal.preview.manualPrompt")
									}), preview.openObligations.map((ob) => {
										const key = `${ob.targetType}:${ob.targetId}`;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 border border-slate-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-semibold text-slate-900",
												children: ob.label
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-mono text-[11px] text-slate-500",
												children: [t("finance:payments.formModal.preview.unpaidItem", { amount: formatPaiseToInr(ob.remainingAmountPaise) }), ob.dueDate ? ` · ${t("finance:payments.formModal.preview.dueDate", { date: ob.dueDate })}` : ""]
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												inputMode: "decimal",
												value: manualInputs[key] ?? "",
												onChange: (e) => setManualInputs((prev) => ({
													...prev,
													[key]: e.target.value
												})),
												placeholder: "0",
												className: "min-h-[36px] w-28 rounded-lg border border-slate-300 px-2.5 text-right font-mono text-xs"
											})]
										}, key);
									})]
								}),
								preview.plannedAllocations.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-1 border-t border-slate-200 pt-2",
									children: preview.plannedAllocations.map((pa) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-slate-700",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: pa.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-semibold tabular-nums",
											children: formatPaiseToInr(pa.allocatedAmountPaise)
										})]
									}, `${pa.targetType}:${pa.targetId}`))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between border-t border-slate-200 pt-2 font-semibold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:payments.formModal.preview.unappliedRetained") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-teal-800 tabular-nums",
										children: formatPaiseToInr(preview.unappliedAdvanceAddedPaise)
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onClose,
								className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: recordMutation.isPending || !eligibility.canSubmit,
								className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: recordMutation.isPending ? t("finance:payments.formModal.saving") : t("finance:payments.formModal.save") })]
							})]
						})
					]
				})]
			}),
			recordedPayment && receiptPreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptPdfPreviewModal, {
				kind: "payment",
				recordId: recordedPayment._id,
				receiptNumber: recordedPayment.paymentNumber,
				customerName: recordedCustomerName,
				dateLabel: recordedPayment.paymentDate,
				autoPrint: receiptPreview.autoPrint,
				onClose: () => setReceiptPreview(null)
			}),
			recordedPayment && whatsappTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppShareModal, {
				target: whatsappTarget,
				onClose: () => setWhatsappTarget(null)
			})
		]
	});
}
export { PaymentFormModal as t };
