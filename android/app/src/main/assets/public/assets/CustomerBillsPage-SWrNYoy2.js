import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { Ct as ExternalLink, D as Share2, Ht as ChevronLeft, I as ReceiptText, L as QrCode, Ot as Copy, P as RefreshCw, Tt as Download, Vt as ChevronRight, Wt as Check, cn as require_react, ct as Info, t as X, vt as FileText, xt as Eye, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, T as isNativeCapacitorPlatform } from "./DailyDoodhLogo-YM8hB7KU.js";
import { n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as CustomerShell } from "./CustomerShell-DeH5jYDp.js";
import { n as triggerCustomerPdfDownload, t as customerPortalApi } from "./customerPortalApi-BlubOeQA.js";
import { i as shareAuthenticatedDocument, r as saveAuthenticatedDocument } from "./index-DG8cb_cc.js";
import { i as validateUpiPayUri, n as openUpiAppSafely } from "./nativeExternalHandoff-CDP4GoHs.js";
import { g as formatQuantityWithUnit, p as formatPaiseToInr } from "./formatters-CO7nw2SC.js";
import { a as formatMonthHeading, n as formatBusinessDateShort } from "./customerPortalDisplay-D7q_uQBe.js";
// src/features/customer/CustomerBillsPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function defaultStatementRange() {
	const ist = new Date((/* @__PURE__ */ new Date()).getTime() + 198e5);
	const y = ist.getUTCFullYear();
	const m = String(ist.getUTCMonth() + 1).padStart(2, "0");
	const d = String(ist.getUTCDate()).padStart(2, "0");
	return {
		fromDate: `${y}-${m}-01`,
		toDate: `${y}-${m}-${d}`
	};
}
function getPaymentStatusVariant(status) {
	switch (status) {
		case "PAID": return "success";
		case "PARTIALLY_PAID": return "warning";
		case "UNPAID": return "danger";
		case "VOIDED": return "neutral";
	}
}
var STATUS_BADGE_CLASSES = {
	success: {
		text: "text-emerald-700",
		dot: "bg-emerald-600"
	},
	warning: {
		text: "text-amber-700",
		dot: "bg-amber-600"
	},
	danger: {
		text: "text-red-700",
		dot: "bg-red-600"
	},
	neutral: {
		text: "text-slate-600",
		dot: "bg-slate-400"
	}
};
function BillStatusLabel({ variant, label }) {
	const styles = STATUS_BADGE_CLASSES[variant];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: `inline-flex items-center gap-1.5 text-xs font-semibold ${styles.text}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: `h-1.5 w-1.5 rounded-full ${styles.dot}`,
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label })]
	});
}
function isSafeUpiHref(uri) {
	const res = validateUpiPayUri(uri);
	return res.valid && res.normalizedUri ? res.normalizedUri : void 0;
}
function CustomerBillsPage() {
	const { t, i18n } = useTranslation([
		"nav",
		"auth",
		"common"
	]);
	const [activeTab, setActiveTab] = (0, import_react.useState)("invoices");
	const [invoicesPage, setInvoicesPage] = (0, import_react.useState)(1);
	const [paymentsPage, setPaymentsPage] = (0, import_react.useState)(1);
	const [refundsPage, setRefundsPage] = (0, import_react.useState)(1);
	const [selectedInvoiceId, setSelectedInvoiceId] = (0, import_react.useState)(null);
	const [upiCopied, setUpiCopied] = (0, import_react.useState)(false);
	const [upiNotice, setUpiNotice] = (0, import_react.useState)(null);
	const [pdfBusyKey, setPdfBusyKey] = (0, import_react.useState)(null);
	const [pdfError, setPdfError] = (0, import_react.useState)(null);
	const [pdfNotice, setPdfNotice] = (0, import_react.useState)(null);
	const [previewPdf, setPreviewPdf] = (0, import_react.useState)(null);
	const initialRange = (0, import_react.useMemo)(() => defaultStatementRange(), []);
	const [statementFrom, setStatementFrom] = (0, import_react.useState)(initialRange.fromDate);
	const [statementTo, setStatementTo] = (0, import_react.useState)(initialRange.toDate);
	const [appliedRange, setAppliedRange] = (0, import_react.useState)(initialRange);
	const summaryQuery = useQuery({
		queryKey: ["customer-bills-summary"],
		queryFn: () => customerPortalApi.getBillsSummary()
	});
	const dashboardQuery = useQuery({
		queryKey: ["customer-portal-dashboard"],
		queryFn: () => customerPortalApi.getDashboard()
	});
	const invoicesQuery = useQuery({
		queryKey: ["customer-bills-invoices", invoicesPage],
		queryFn: () => customerPortalApi.listBillsInvoices(invoicesPage, 10),
		enabled: activeTab === "invoices"
	});
	const paymentsQuery = useQuery({
		queryKey: ["customer-bills-payments", paymentsPage],
		queryFn: () => customerPortalApi.listBillsPayments(paymentsPage, 10),
		enabled: activeTab === "payments"
	});
	const refundsQuery = useQuery({
		queryKey: ["customer-bills-refunds", refundsPage],
		queryFn: () => customerPortalApi.listBillsRefunds(refundsPage, 10),
		enabled: activeTab === "refunds"
	});
	const statementQuery = useQuery({
		queryKey: [
			"customer-bills-statement",
			appliedRange.fromDate,
			appliedRange.toDate
		],
		queryFn: () => customerPortalApi.getBillsStatement({
			fromDate: appliedRange.fromDate,
			toDate: appliedRange.toDate
		}),
		enabled: activeTab === "statement"
	});
	const invoiceDetailQuery = useQuery({
		queryKey: ["customer-bills-invoice-detail", selectedInvoiceId],
		queryFn: () => customerPortalApi.getBillsInvoiceDetail(selectedInvoiceId),
		enabled: Boolean(selectedInvoiceId)
	});
	const summary = summaryQuery.data;
	const safeUpiHref = isSafeUpiHref(summary?.upi.upiPaymentUri);
	const provisionalChargesPaise = dashboardQuery.data?.currentMonth?.summary?.actualChargesPaise ?? null;
	const isNative = isNativeCapacitorPlatform();
	const canShareFiles = isNative || typeof navigator !== "undefined" && typeof navigator.share === "function";
	const closePreview = () => {
		if (previewPdf) {
			URL.revokeObjectURL(previewPdf.url);
			setPreviewPdf(null);
		}
	};
	(0, import_react.useEffect)(() => {
		return () => {
			if (previewPdf?.url) URL.revokeObjectURL(previewPdf.url);
		};
	}, [previewPdf]);
	(0, import_react.useEffect)(() => {
		if (!previewPdf && !selectedInvoiceId) return;
		const handleKeyDown = (event) => {
			if (event.key !== "Escape") return;
			if (previewPdf) {
				URL.revokeObjectURL(previewPdf.url);
				setPreviewPdf(null);
			} else if (selectedInvoiceId) setSelectedInvoiceId(null);
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [previewPdf, selectedInvoiceId]);
	const handleCopyUpiId = async () => {
		if (!summary?.upi.upiId) return;
		try {
			await navigator.clipboard.writeText(summary.upi.upiId);
			setUpiCopied(true);
			window.setTimeout(() => setUpiCopied(false), 2e3);
		} catch {
			setUpiCopied(false);
		}
	};
	const handleOpenUpiApp = async () => {
		if (!safeUpiHref) return;
		setUpiNotice(null);
		const outcome = await openUpiAppSafely(safeUpiHref);
		if (outcome.status === "unavailable") setUpiNotice(t("pwa:nativeUpi.unavailable", { defaultValue: "No compatible UPI app was found on this device. Copy the UPI ID above to pay manually." }));
		else if (outcome.status === "invalid") setUpiNotice(t("pwa:nativeUpi.invalidConfig", { defaultValue: "This shop UPI link is invalid and cannot be opened safely." }));
		else setUpiNotice(t("pwa:nativeUpi.returnedUnverified", { defaultValue: "Payment is not verified automatically. Your shop confirms receipt before updating your balance." }));
	};
	const runPdfAction = async (busyKey, mode, title, fetcher) => {
		setPdfError(null);
		setPdfNotice(null);
		setPdfBusyKey(`${busyKey}-${mode}`);
		try {
			const { blob, filename } = await fetcher();
			if (mode === "download") {
				const res = await saveAuthenticatedDocument({
					blob,
					filename,
					kind: "pdf",
					title
				});
				if (res.status === "saved" && isNative) setPdfNotice(t("pwa:nativeDocs.savedTo", {
					location: res.locationLabel,
					defaultValue: "Saved to {{location}}"
				}));
				else if (res.status === "fallback_shared") setPdfNotice(t("pwa:nativeDocs.sharedFallback", { defaultValue: "Opened device options to save or view this document." }));
				else if (res.status === "failed" && res.reason !== "CANCELLED") setPdfError(res.reason);
				return;
			}
			if (mode === "share") {
				const res = await shareAuthenticatedDocument({
					blob,
					filename,
					kind: "pdf",
					title
				});
				if (res.status === "unsupported") triggerCustomerPdfDownload(blob, filename);
				else if (res.status === "failed") setPdfError(res.reason);
				return;
			}
			if (previewPdf) URL.revokeObjectURL(previewPdf.url);
			const url = URL.createObjectURL(blob);
			setPreviewPdf({
				url,
				title,
				filename,
				blob
			});
		} catch (err) {
			setPdfError(err instanceof Error ? err.message : t("auth:customerBills.errors.pdfFailed", { defaultValue: "Unable to open this PDF document right now." }));
		} finally {
			setPdfBusyKey(null);
		}
	};
	const renderInvoiceStatusLabel = (status) => t(`auth:customerBills.invoiceStatus.${status}`, { defaultValue: status.replace(/_/g, " ") });
	const renderLatestInvoiceCard = (inv) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-semibold uppercase tracking-wide text-slate-500",
					children: t("auth:customerBills.latestInvoiceTitle", { defaultValue: "Latest Issued Invoice" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-base font-bold text-slate-900 mt-0.5",
					children: [formatMonthHeading(inv.billingMonth, i18n.language), inv.invoiceNumber ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "ml-2 text-xs font-medium text-slate-500",
						children: ["#", inv.invoiceNumber]
					}) : null]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BillStatusLabel, {
					variant: getPaymentStatusVariant(inv.paymentStatus),
					label: renderInvoiceStatusLabel(inv.paymentStatus)
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm pt-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("auth:customerBills.invoiceTotalLabel", { defaultValue: "Invoice Total" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold text-slate-900 tabular-nums",
						children: formatPaiseToInr(inv.invoiceTotalPaise)
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("auth:customerBills.paidAdjustedLabel", { defaultValue: "Paid / Adjusted" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold text-emerald-700 tabular-nums",
						children: formatPaiseToInr(inv.allocatedAmountPaise)
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("auth:customerBills.remainingPayableLabel", { defaultValue: "Remaining Payable" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-bold text-slate-900 tabular-nums",
						children: formatPaiseToInr(inv.remainingPayablePaise)
					})] })
				]
			}),
			inv.invoiceStatus === "VOIDED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700",
				children: [t("auth:customerBills.voidedNotice", { defaultValue: "This invoice was voided and does not contribute to your outstanding balance." }), inv.voidReason ? ` (${inv.voidReason})` : ""]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap gap-2 pt-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setSelectedInvoiceId(inv._id),
					className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, {
						className: "h-3.5 w-3.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.viewDetails", { defaultValue: "View Details" }) })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					disabled: pdfBusyKey !== null,
					onClick: () => void runPdfAction(`inv-${inv._id}`, "download", inv.invoiceNumber ?? inv.billingMonth, () => customerPortalApi.fetchInvoicePdf(inv._id, true)),
					className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
						className: "h-3.5 w-3.5",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.downloadPdf", { defaultValue: "Download PDF" }) })]
				})]
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CustomerShell, {
		title: t("nav:customer.bills", { defaultValue: "Bills" }),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					summaryQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("auth:customerBills.loading", { defaultValue: "Loading your bills and payments..." }) }),
					summaryQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "alert",
						className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
							className: "h-4 w-4 shrink-0 mt-0.5",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-medium",
								children: t("auth:customerBills.errors.loadFailed", { defaultValue: "Unable to load your billing details right now." })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => void summaryQuery.refetch(),
								className: "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.retry", { defaultValue: "Retry" }) })]
							})]
						})]
					}),
					pdfError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "alert",
						className: "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: pdfError }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setPdfError(null),
							"aria-label": t("common:actions.close", { defaultValue: "Close" }),
							className: "text-red-700 hover:text-red-900 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							})
						})]
					}),
					summary && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						summary.subscriptionState.isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
								className: "h-4 w-4 shrink-0 mt-0.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("auth:customerBills.readOnlyShopNotice", { defaultValue: "Your milk shop subscription is currently expired. You can still view and download your past bills, receipts, and statements." }) })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200 bg-white p-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold uppercase tracking-wide text-slate-500",
											children: t("auth:customerBills.outstandingDueTitle", { defaultValue: "Total Outstanding Due" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `mt-1.5 text-2xl font-bold tabular-nums ${summary.account.outstandingObligationsPaise > 0 ? "text-red-700" : "text-slate-900"}`,
											children: formatPaiseToInr(summary.account.outstandingObligationsPaise)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1.5 text-xs text-slate-500",
											children: summary.account.outstandingObligationsPaise === 0 ? t("auth:customerBills.allSettledHint", { defaultValue: "All issued invoices are settled." }) : t("auth:customerBills.outstandingDueHint", { defaultValue: "Unpaid balance across issued invoices and account dues." })
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200 bg-white p-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold uppercase tracking-wide text-slate-500",
											children: t("auth:customerBills.advanceBalanceTitle", { defaultValue: "Available Advance Balance" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `mt-1.5 text-2xl font-bold tabular-nums ${summary.account.unappliedAdvancePaise > 0 ? "text-emerald-700" : "text-slate-900"}`,
											children: formatPaiseToInr(summary.account.unappliedAdvancePaise)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1.5 text-xs text-slate-500",
											children: t("auth:customerBills.advanceBalanceHint", { defaultValue: "Unapplied credit available to adjust against future bills." })
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:col-span-2 lg:col-span-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold uppercase tracking-wide text-slate-500",
											children: t("auth:customerBills.provisionalMonthTitle", { defaultValue: "Current Month Milk Charges" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1.5 text-2xl font-bold text-slate-800 tabular-nums",
											children: provisionalChargesPaise !== null ? formatPaiseToInr(provisionalChargesPaise) : "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1.5 text-xs text-slate-600",
											children: [
												t("auth:customerBills.provisionalMonthHint", { defaultValue: "Provisional delivered charges — not a final invoice or due until billed." }),
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
													to: "/customer",
													className: "font-semibold text-teal-700 hover:underline",
													children: t("auth:customerBills.viewHome", { defaultValue: "View Home" })
												})
											]
										})
									]
								})
							]
						}),
						summary.latestInvoice && renderLatestInvoiceCard(summary.latestInvoice),
						summary.upi.available && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-teal-200 bg-teal-50/50 p-5 space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-start justify-between gap-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "text-base font-bold text-slate-900 flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, {
										className: "h-4 w-4 text-teal-700",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.upiTitle", { defaultValue: "Pay via UPI" }) })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-600 mt-0.5",
									children: t("auth:customerBills.upiSubtitle", { defaultValue: "Scan the QR or open your UPI app. Enter the amount you wish to pay." })
								})] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row gap-5 items-start",
								children: [summary.upi.qrDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "rounded-xl border border-slate-200 bg-white p-2.5 shrink-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: summary.upi.qrDataUrl,
										alt: t("auth:customerBills.upiQrAlt", { defaultValue: "Milk shop UPI QR code" }),
										className: "h-40 w-40 object-contain"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-3 min-w-0 flex-1 text-sm",
									children: [
										summary.upi.payeeName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500",
											children: t("auth:customerBills.payeeNameLabel", { defaultValue: "Shop Payment Name" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-semibold text-slate-900 break-words",
											children: summary.upi.payeeName
										})] }),
										summary.upi.upiId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500",
											children: t("auth:customerBills.upiIdLabel", { defaultValue: "UPI ID" })
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 flex flex-wrap items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
												className: "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-900 break-all",
												children: summary.upi.upiId
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => void handleCopyUpiId(),
												className: "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
												children: upiCopied ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
													className: "h-3.5 w-3.5 text-emerald-700",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.copied", { defaultValue: "Copied" }) })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.copyUpiId", { defaultValue: "Copy UPI ID" }) })] })
											})]
										})] }),
										safeUpiHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2",
											children: [isNative ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => void handleOpenUpiApp(),
												className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.openUpiApp", { defaultValue: "Open UPI App" }) })]
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
												href: safeUpiHref,
												className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-700",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.openUpiApp", { defaultValue: "Open UPI App" }) })]
											}), upiNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												role: "status",
												className: "rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900",
												children: upiNotice
											})]
										}),
										summary.upi.bankPaymentInstructions && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700 whitespace-pre-line",
											children: summary.upi.bankPaymentInstructions
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-slate-600 flex items-start gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
												className: "h-3.5 w-3.5 shrink-0 mt-0.5 text-teal-700",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.upiConfirmNotice", { defaultValue: "Payment is confirmed only after your milk shop verifies receipt and records it in your account." }) })]
										})
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "border-b border-slate-200 overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								role: "tablist",
								"aria-label": t("auth:customerBills.sectionsAria", { defaultValue: "Billing sections" }),
								className: "flex gap-1 min-w-max",
								children: [
									{
										id: "invoices",
										label: t("auth:customerBills.tabs.invoices", { defaultValue: "Invoices" }),
										count: summary.counts.issuedInvoicesCount
									},
									{
										id: "payments",
										label: t("auth:customerBills.tabs.payments", { defaultValue: "Payments" }),
										count: summary.counts.paymentsCount
									},
									{
										id: "refunds",
										label: t("auth:customerBills.tabs.refunds", { defaultValue: "Refunds" }),
										count: summary.counts.refundsCount
									},
									{
										id: "statement",
										label: t("auth:customerBills.tabs.statement", { defaultValue: "Statement" }),
										count: null
									}
								].map((tab) => {
									const selected = activeTab === tab.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										role: "tab",
										"aria-selected": selected,
										onClick: () => setActiveTab(tab.id),
										className: `min-h-[44px] px-4 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${selected ? "border-teal-600 text-teal-800" : "border-transparent text-slate-600 hover:text-slate-900"}`,
										children: [tab.label, tab.count !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "ml-1.5 text-xs font-medium text-slate-500",
											children: [
												"(",
												tab.count,
												")"
											]
										}) : null]
									}, tab.id);
								})
							})
						}),
						activeTab === "invoices" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "space-y-3",
							children: [
								invoicesQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("auth:customerBills.loadingInvoices", { defaultValue: "Loading invoices..." }) }),
								invoicesQuery.isSuccess && invoicesQuery.data.items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptText, {
										className: "h-8 w-8 mx-auto text-slate-400 mb-2",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("auth:customerBills.noInvoices", { defaultValue: "No monthly invoices have been issued yet." }) })]
								}),
								invoicesQuery.isSuccess && invoicesQuery.data.items.map((inv) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-start justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-sm font-bold text-slate-900",
												children: [formatMonthHeading(inv.billingMonth, i18n.language), inv.invoiceNumber ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "ml-2 text-xs font-medium text-slate-500",
													children: ["#", inv.invoiceNumber]
												}) : null]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-500 mt-0.5",
												children: [
													t("auth:customerBills.issuedOn", { defaultValue: "Issued" }),
													" ",
													formatBusinessDateShort(inv.issueDate, i18n.language),
													" ",
													"·",
													" ",
													t("auth:customerBills.dueOn", { defaultValue: "Due" }),
													" ",
													formatBusinessDateShort(inv.dueDate, i18n.language)
												]
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BillStatusLabel, {
												variant: getPaymentStatusVariant(inv.paymentStatus),
												label: renderInvoiceStatusLabel(inv.paymentStatus)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-3 gap-2 text-xs",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-500",
													children: t("auth:customerBills.invoiceTotalLabel", { defaultValue: "Invoice Total" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-slate-900 tabular-nums",
													children: formatPaiseToInr(inv.invoiceTotalPaise)
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-500",
													children: t("auth:customerBills.paidAdjustedLabel", { defaultValue: "Paid / Adjusted" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-emerald-700 tabular-nums",
													children: formatPaiseToInr(inv.allocatedAmountPaise)
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-500",
													children: t("auth:customerBills.remainingPayableLabel", { defaultValue: "Remaining Payable" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-bold text-slate-900 tabular-nums",
													children: formatPaiseToInr(inv.remainingPayablePaise)
												})] })
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setSelectedInvoiceId(inv._id),
													className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 text-xs font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, {
														className: "h-3.5 w-3.5",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.viewDetails", { defaultValue: "View Details" }) })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: pdfBusyKey !== null,
													onClick: () => void runPdfAction(`inv-${inv._id}`, "view", inv.invoiceNumber ?? inv.billingMonth, () => customerPortalApi.fetchInvoicePdf(inv._id, false)),
													className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
														className: "h-3.5 w-3.5",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.viewPdf", { defaultValue: "View PDF" }) })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: pdfBusyKey !== null,
													onClick: () => void runPdfAction(`inv-${inv._id}`, "download", inv.invoiceNumber ?? inv.billingMonth, () => customerPortalApi.fetchInvoicePdf(inv._id, true)),
													className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
														className: "h-3.5 w-3.5",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.downloadPdf", { defaultValue: "Download PDF" }) })]
												}),
												canShareFiles && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													disabled: pdfBusyKey !== null,
													onClick: () => void runPdfAction(`inv-${inv._id}`, "share", inv.invoiceNumber ?? inv.billingMonth, () => customerPortalApi.fetchInvoicePdf(inv._id, true)),
													className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, {
														className: "h-3.5 w-3.5",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.sharePdf", { defaultValue: "Share" }) })]
												})
											]
										})
									]
								}, inv._id)),
								invoicesQuery.isSuccess && invoicesQuery.data.pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaginationControls, {
									page: invoicesQuery.data.pagination.page,
									totalPages: invoicesQuery.data.pagination.totalPages,
									onPageChange: setInvoicesPage,
									prevLabel: t("common:actions.previous", { defaultValue: "Previous" }),
									nextLabel: t("common:actions.next", { defaultValue: "Next" })
								})
							]
						}),
						activeTab === "payments" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, {
										className: "h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-500",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.paymentsPendingNote", { defaultValue: "Only payments verified and posted by your milk shop appear here. Reversed payments are marked clearly. Unverified transfers or uncleared cheques are not included until posted." }) })]
								}),
								paymentsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("auth:customerBills.loadingPayments", { defaultValue: "Loading payments..." }) }),
								paymentsQuery.isSuccess && paymentsQuery.data.items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600",
									children: t("auth:customerBills.noPayments", { defaultValue: "No payment records found yet." })
								}),
								paymentsQuery.isSuccess && paymentsQuery.data.items.map((payment) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-start justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-sm font-bold text-slate-900",
												children: [formatPaiseToInr(payment.amountPaise), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "ml-2 text-xs font-medium text-slate-500",
													children: ["#", payment.paymentNumber]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-500 mt-0.5",
												children: [
													formatBusinessDateShort(payment.paymentDate, i18n.language),
													" ",
													"·",
													" ",
													t(`auth:customerBills.methods.${payment.paymentMethod}`, { defaultValue: payment.paymentMethod.replace(/_/g, " ") }),
													payment.referenceNumber ? ` · ${payment.referenceNumber}` : ""
												]
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BillStatusLabel, {
												variant: payment.paymentStatus === "POSTED" ? "success" : "danger",
												label: t(`auth:customerBills.paymentStatus.${payment.paymentStatus}`, { defaultValue: payment.paymentStatus })
											})]
										}),
										payment.paymentStatus === "REVERSED" && payment.reversalReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5",
											children: [
												t("auth:customerBills.reversalReasonLabel", { defaultValue: "Reversal reason:" }),
												" ",
												payment.reversalReason
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: pdfBusyKey !== null,
												onClick: () => void runPdfAction(`pay-${payment._id}`, "view", payment.paymentNumber, () => customerPortalApi.fetchPaymentReceiptPdf(payment._id, false)),
												className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.viewReceipt", { defaultValue: "View Receipt" }) })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: pdfBusyKey !== null,
												onClick: () => void runPdfAction(`pay-${payment._id}`, "download", payment.paymentNumber, () => customerPortalApi.fetchPaymentReceiptPdf(payment._id, true)),
												className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.downloadPdf", { defaultValue: "Download PDF" }) })]
											})]
										})
									]
								}, payment._id)),
								paymentsQuery.isSuccess && paymentsQuery.data.pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaginationControls, {
									page: paymentsQuery.data.pagination.page,
									totalPages: paymentsQuery.data.pagination.totalPages,
									onPageChange: setPaymentsPage,
									prevLabel: t("common:actions.previous", { defaultValue: "Previous" }),
									nextLabel: t("common:actions.next", { defaultValue: "Next" })
								})
							]
						}),
						activeTab === "refunds" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "space-y-3",
							children: [
								refundsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("auth:customerBills.loadingRefunds", { defaultValue: "Loading refunds..." }) }),
								refundsQuery.isSuccess && refundsQuery.data.items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600",
									children: t("auth:customerBills.noRefunds", { defaultValue: "No refund records found." })
								}),
								refundsQuery.isSuccess && refundsQuery.data.items.map((refund) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-start justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-sm font-bold text-slate-900",
												children: [formatPaiseToInr(refund.amountPaise), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "ml-2 text-xs font-medium text-slate-500",
													children: ["#", refund.refundNumber]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-500 mt-0.5",
												children: [
													formatBusinessDateShort(refund.refundDate, i18n.language),
													" ",
													"·",
													" ",
													t(`auth:customerBills.methods.${refund.refundMethod}`, { defaultValue: refund.refundMethod.replace(/_/g, " ") }),
													refund.referenceNumber ? ` · ${refund.referenceNumber}` : ""
												]
											}),
											refund.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-600 mt-1",
												children: refund.reason
											})
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BillStatusLabel, {
											variant: "success",
											label: t("auth:customerBills.paymentStatus.POSTED", { defaultValue: "Posted" })
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: pdfBusyKey !== null,
											onClick: () => void runPdfAction(`ref-${refund._id}`, "view", refund.refundNumber, () => customerPortalApi.fetchRefundReceiptPdf(refund._id, false)),
											className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.viewReceipt", { defaultValue: "View Receipt" }) })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: pdfBusyKey !== null,
											onClick: () => void runPdfAction(`ref-${refund._id}`, "download", refund.refundNumber, () => customerPortalApi.fetchRefundReceiptPdf(refund._id, true)),
											className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.downloadPdf", { defaultValue: "Download PDF" }) })]
										})]
									})]
								}, refund._id)),
								refundsQuery.isSuccess && refundsQuery.data.pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaginationControls, {
									page: refundsQuery.data.pagination.page,
									totalPages: refundsQuery.data.pagination.totalPages,
									onPageChange: setRefundsPage,
									prevLabel: t("common:actions.previous", { defaultValue: "Previous" }),
									nextLabel: t("common:actions.next", { defaultValue: "Next" })
								})
							]
						}),
						activeTab === "statement" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200 bg-white p-4 space-y-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-3 gap-3 items-end",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "block text-xs font-semibold text-slate-700",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.fromDateLabel", { defaultValue: "From Date" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "date",
													value: statementFrom,
													max: statementTo,
													onChange: (e) => setStatementFrom(e.target.value),
													className: "mt-1 w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "block text-xs font-semibold text-slate-700",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.toDateLabel", { defaultValue: "To Date" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "date",
													value: statementTo,
													min: statementFrom,
													onChange: (e) => setStatementTo(e.target.value),
													className: "mt-1 w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setAppliedRange({
													fromDate: statementFrom,
													toDate: statementTo
												}),
												className: "min-h-[42px] rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700 cursor-pointer",
												children: t("auth:customerBills.applyRange", { defaultValue: "Show Statement" })
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap gap-2 pt-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: pdfBusyKey !== null,
											onClick: () => void runPdfAction("stmt", "view", `Statement ${appliedRange.fromDate} - ${appliedRange.toDate}`, () => customerPortalApi.fetchStatementPdf({
												fromDate: appliedRange.fromDate,
												toDate: appliedRange.toDate,
												download: false
											})),
											className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.viewStatementPdf", { defaultValue: "View Statement PDF" }) })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: pdfBusyKey !== null,
											onClick: () => void runPdfAction("stmt", "download", `Statement ${appliedRange.fromDate} - ${appliedRange.toDate}`, () => customerPortalApi.fetchStatementPdf({
												fromDate: appliedRange.fromDate,
												toDate: appliedRange.toDate,
												download: true
											})),
											className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.downloadPdf", { defaultValue: "Download PDF" }) })]
										})]
									})]
								}),
								statementQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("auth:customerBills.loadingStatement", { defaultValue: "Loading account statement..." }) }),
								statementQuery.isSuccess && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-500",
												children: t("auth:customerBills.openingBalanceLabel", { defaultValue: "Opening Balance" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-bold text-slate-900 tabular-nums mt-0.5",
												children: [
													formatPaiseToInr(Math.abs(statementQuery.data.summary.openingBalanceBeforeRangePaise)),
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-500",
														children: statementQuery.data.summary.openingBalanceBeforeRangeLabel
													})
												]
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-500",
												children: t("auth:customerBills.periodBilledLabel", { defaultValue: "Billed" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-bold text-slate-900 tabular-nums mt-0.5",
												children: formatPaiseToInr(statementQuery.data.summary.totalBilledPaise)
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-500",
												children: t("auth:customerBills.periodPaymentsLabel", { defaultValue: "Payments" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-bold text-emerald-700 tabular-nums mt-0.5",
												children: formatPaiseToInr(statementQuery.data.summary.totalPaymentsPaise)
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-500",
												children: t("auth:customerBills.closingBalanceLabel", { defaultValue: "Closing Balance" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-bold text-slate-900 tabular-nums mt-0.5",
												children: [
													formatPaiseToInr(Math.abs(statementQuery.data.summary.closingBalanceAtEndDatePaise)),
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-slate-500",
														children: statementQuery.data.summary.closingBalanceAtEndDateLabel
													})
												]
											})] })
										]
									}), statementQuery.data.transactions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600",
										children: t("auth:customerBills.noStatementTransactions", { defaultValue: "No account entries in the selected date range." })
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "rounded-2xl border border-slate-200 bg-white overflow-x-auto",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
											className: "w-full text-left text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
												className: "bg-slate-50 border-b border-slate-200 text-slate-600",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-2.5 px-3 font-semibold",
														children: t("auth:customerBills.colDate", { defaultValue: "Date" })
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-2.5 px-3 font-semibold",
														children: t("auth:customerBills.colDescription", { defaultValue: "Description" })
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-2.5 px-3 font-semibold text-right",
														children: t("auth:customerBills.colDebit", { defaultValue: "Debit" })
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-2.5 px-3 font-semibold text-right",
														children: t("auth:customerBills.colCredit", { defaultValue: "Credit" })
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
														className: "py-2.5 px-3 font-semibold text-right",
														children: t("auth:customerBills.colBalance", { defaultValue: "Balance" })
													})
												] })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
												className: "divide-y divide-slate-100",
												children: statementQuery.data.transactions.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-2.5 px-3 whitespace-nowrap text-slate-700",
														children: formatBusinessDateShort(row.businessDate, i18n.language)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "py-2.5 px-3 text-slate-800",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-medium",
															children: row.description
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-[11px] text-slate-500",
															children: row.referenceNumber
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-2.5 px-3 text-right tabular-nums text-slate-900",
														children: row.debitPaise > 0 ? formatPaiseToInr(row.debitPaise) : "—"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
														className: "py-2.5 px-3 text-right tabular-nums text-emerald-700",
														children: row.creditPaise > 0 ? formatPaiseToInr(row.creditPaise) : "—"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
														className: "py-2.5 px-3 text-right tabular-nums font-semibold text-slate-900 whitespace-nowrap",
														children: [
															formatPaiseToInr(Math.abs(row.runningBalancePaise)),
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[10px] font-medium text-slate-500",
																children: row.runningBalanceLabel
															})
														]
													})
												] }, row._id))
											})]
										})
									})]
								})
							]
						})
					] })
				]
			}),
			selectedInvoiceId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": t("auth:customerBills.invoiceDetailTitle", { defaultValue: "Invoice Details" }),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between gap-3 border-b border-slate-100 pb-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-bold text-slate-900",
								children: t("auth:customerBills.invoiceDetailTitle", { defaultValue: "Invoice Details" })
							}), invoiceDetailQuery.data?.invoice.invoiceNumber && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-500",
								children: ["#", invoiceDetailQuery.data.invoice.invoiceNumber]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSelectedInvoiceId(null),
								"aria-label": t("common:actions.close", { defaultValue: "Close" }),
								className: "rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "h-5 w-5",
									"aria-hidden": "true"
								})
							})]
						}),
						invoiceDetailQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("auth:customerBills.loadingInvoices", { defaultValue: "Loading invoice..." }) }),
						invoiceDetailQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-red-700",
							children: t("auth:customerBills.errors.loadFailed", { defaultValue: "Unable to load this invoice right now." })
						}),
						invoiceDetailQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-bold text-slate-900",
										children: formatMonthHeading(invoiceDetailQuery.data.invoice.billingMonth, i18n.language)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-500",
										children: [
											formatBusinessDateShort(invoiceDetailQuery.data.invoice.issueDate, i18n.language),
											" ",
											"·",
											" ",
											t("auth:customerBills.dueOn", { defaultValue: "Due" }),
											" ",
											formatBusinessDateShort(invoiceDetailQuery.data.invoice.dueDate, i18n.language)
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BillStatusLabel, {
										variant: getPaymentStatusVariant(invoiceDetailQuery.data.invoice.paymentStatus),
										label: renderInvoiceStatusLabel(invoiceDetailQuery.data.invoice.paymentStatus)
									})]
								}),
								invoiceDetailQuery.data.invoice.invoiceStatus === "VOIDED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700",
									children: [t("auth:customerBills.voidedNotice", { defaultValue: "This invoice was voided and does not contribute to your outstanding balance." }), invoiceDetailQuery.data.invoice.voidReason ? ` (${invoiceDetailQuery.data.invoice.voidReason})` : ""]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-xs font-semibold uppercase tracking-wide text-slate-500",
										children: t("auth:customerBills.lineItemsHeading", { defaultValue: "Items & Charges" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "rounded-xl border border-slate-200 divide-y divide-slate-100",
										children: invoiceDetailQuery.data.lines.map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-3 flex items-start justify-between gap-3 text-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-semibold text-slate-900",
													children: line.productName || line.description
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-slate-500 mt-0.5",
													children: [line.quantityBase && line.baseUnit ? formatQuantityWithUnit(line.quantityBase, line.baseUnit, line.displayUnit ?? void 0) : line.description, line.ratePaise ? ` · ${formatPaiseToInr(line.ratePaise)}` : ""]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-semibold text-slate-900 tabular-nums whitespace-nowrap",
												children: [line.lineType === "DISCOUNT" ? "-" : "", formatPaiseToInr(line.lineAmountPaise)]
											})]
										}, line._id))
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-600",
												children: t("auth:customerBills.invoiceTotalLabel", { defaultValue: "Invoice Total" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-900 tabular-nums",
												children: formatPaiseToInr(invoiceDetailQuery.data.invoice.invoiceTotalPaise)
											})]
										}),
										invoiceDetailQuery.data.invoice.previousOutstandingSnapshotPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-600",
												children: t("auth:customerBills.previousDuesSnapshotLabel", { defaultValue: "Previous Dues (at issue)" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "tabular-nums text-slate-700",
												children: formatPaiseToInr(invoiceDetailQuery.data.invoice.previousOutstandingSnapshotPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-600",
												children: t("auth:customerBills.paidAdjustedLabel", { defaultValue: "Paid / Adjusted" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-emerald-700 tabular-nums",
												children: formatPaiseToInr(invoiceDetailQuery.data.invoice.allocatedAmountPaise)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex justify-between border-t border-slate-200 pt-1.5 text-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-bold text-slate-900",
												children: t("auth:customerBills.remainingPayableLabel", { defaultValue: "Remaining Payable" })
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-bold text-slate-900 tabular-nums",
												children: formatPaiseToInr(invoiceDetailQuery.data.invoice.remainingPayablePaise)
											})]
										})
									]
								}),
								invoiceDetailQuery.data.allocations.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-xs font-semibold uppercase tracking-wide text-slate-500",
										children: t("auth:customerBills.paymentsAppliedHeading", { defaultValue: "Payments & Credits Applied" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs",
										children: invoiceDetailQuery.data.allocations.map((alloc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "p-2.5 flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-medium text-slate-800",
												children: alloc.sourceLabel
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-500",
												children: formatBusinessDateShort(alloc.allocationDate, i18n.language)
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-semibold text-emerald-700 tabular-nums",
												children: formatPaiseToInr(alloc.allocatedAmountPaise)
											})]
										}, alloc._id))
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-2 pt-2 border-t border-slate-100",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: pdfBusyKey !== null,
											onClick: () => void runPdfAction(`modal-${invoiceDetailQuery.data.invoice._id}`, "view", invoiceDetailQuery.data.invoice.invoiceNumber ?? invoiceDetailQuery.data.invoice.billingMonth, () => customerPortalApi.fetchInvoicePdf(invoiceDetailQuery.data.invoice._id, false)),
											className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.viewPdf", { defaultValue: "View PDF" }) })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: pdfBusyKey !== null,
											onClick: () => void runPdfAction(`modal-${invoiceDetailQuery.data.invoice._id}`, "download", invoiceDetailQuery.data.invoice.invoiceNumber ?? invoiceDetailQuery.data.invoice.billingMonth, () => customerPortalApi.fetchInvoicePdf(invoiceDetailQuery.data.invoice._id, true)),
											className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.downloadPdf", { defaultValue: "Download PDF" }) })]
										}),
										canShareFiles && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: pdfBusyKey !== null,
											onClick: () => void runPdfAction(`modal-${invoiceDetailQuery.data.invoice._id}`, "share", invoiceDetailQuery.data.invoice.invoiceNumber ?? invoiceDetailQuery.data.invoice.billingMonth, () => customerPortalApi.fetchInvoicePdf(invoiceDetailQuery.data.invoice._id, true)),
											className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.sharePdf", { defaultValue: "Share" }) })]
										})
									]
								})
							]
						})
					]
				})
			}),
			previewPdf && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed inset-0 z-50 flex flex-col bg-slate-900/75 p-3 sm:p-6",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": previewPdf.title,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3 rounded-t-2xl bg-white px-4 py-3 border-b border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-bold text-slate-900 truncate",
						children: previewPdf.title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => triggerCustomerPdfDownload(previewPdf.blob, previewPdf.filename),
							className: "inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
								className: "h-3.5 w-3.5",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("auth:customerBills.downloadPdf", { defaultValue: "Download PDF" }) })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: closePreview,
							"aria-label": t("common:actions.close", { defaultValue: "Close" }),
							className: "rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "h-5 w-5",
								"aria-hidden": "true"
							})
						})]
					})]
				}), isNative ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 rounded-b-2xl bg-slate-100 p-4 flex items-center justify-center",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-4 shadow-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, {
									className: "h-7 w-7",
									"aria-hidden": "true"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-base font-bold text-slate-900",
										children: t("pwa:nativeDocs.pdfReadyTitle", { defaultValue: "PDF ready on your phone" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-mono text-slate-500 break-all",
										children: previewPdf.filename
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "pt-1 text-xs text-slate-600",
										children: t("pwa:nativeDocs.pdfReadyBody", { defaultValue: "Choose View / Share to open this PDF in a viewer app or send it via WhatsApp, or tap Save to keep a copy on your device." })
									})
								]
							}),
							pdfNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								role: "status",
								className: "rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900",
								children: pdfNotice
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void shareAuthenticatedDocument({
										blob: previewPdf.blob,
										filename: previewPdf.filename,
										kind: "pdf",
										title: previewPdf.title
									}).then((res) => {
										if (res.status === "unsupported") setPdfNotice(t("pwa:nativeDocs.noViewerOrShare", { defaultValue: "No compatible PDF viewer or share option was found on this device. Try Save to keep a copy." }));
										else if (res.status === "failed") setPdfNotice(res.reason);
									}),
									className: "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("pwa:nativeDocs.shareOrOpen", { defaultValue: "View / Share" }) })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void saveAuthenticatedDocument({
										blob: previewPdf.blob,
										filename: previewPdf.filename,
										kind: "pdf",
										title: previewPdf.title
									}).then((res) => {
										if (res.status === "saved") setPdfNotice(t("pwa:nativeDocs.savedTo", {
											location: res.locationLabel,
											defaultValue: "Saved to {{location}}"
										}));
										else if (res.status === "fallback_shared") setPdfNotice(t("pwa:nativeDocs.sharedFallback", { defaultValue: "Opened device options to save or view this document." }));
										else if (res.status === "failed" && res.reason !== "CANCELLED") setPdfNotice(res.reason);
									}),
									className: "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
										className: "h-4 w-4",
										"aria-hidden": "true"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("pwa:nativeDocs.saveToDevice", { defaultValue: "Save to Device" }) })]
								})]
							})
						]
					})
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
					src: previewPdf.url,
					title: previewPdf.title,
					className: "flex-1 w-full rounded-b-2xl bg-slate-100"
				})]
			})
		]
	});
}
function PaginationControls({ page, totalPages, onPageChange, prevLabel, nextLabel }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center justify-between gap-2 pt-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				disabled: page <= 1,
				onClick: () => onPageChange(page - 1),
				className: "inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, {
					className: "h-3.5 w-3.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: prevLabel })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-xs font-medium text-slate-600 tabular-nums",
				children: [
					page,
					" / ",
					totalPages
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				disabled: page >= totalPages,
				onClick: () => onPageChange(page + 1),
				className: "inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: nextLabel }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
					className: "h-3.5 w-3.5",
					"aria-hidden": "true"
				})]
			})
		]
	});
}
export { CustomerBillsPage };
