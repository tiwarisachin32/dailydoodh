import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { r as useQuery, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { R as Printer, Tt as Download, Z as MessageCircle, cn as require_react, f as TriangleAlert, qt as Calendar, t as X, vt as FileText, xt as Eye } from "./vendor-icons-DttWO4B1.js";
import { A as normalizeLocale, P as useTranslation, _ as ApiClientError } from "./DailyDoodhLogo-YM8hB7KU.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as financeApi } from "./financeApi-CW0ol4n2.js";
import { C as getTodayIstIsoDate, p as formatPaiseToInr, y as formatSignedPaiseAccountLabel } from "./formatters-CO7nw2SC.js";
import { n as DocumentPdfPreviewModal, t as WhatsAppShareModal } from "./WhatsAppShareModal-cJ5fEbUp.js";
// src/features/shop/finance/AccountStatementModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function pad2(n) {
	return String(n).padStart(2, "0");
}
function getMonthStartOffset(year, month, offsetMonths) {
	const zeroIndexed = year * 12 + (month - 1) + offsetMonths;
	return {
		year: Math.floor(zeroIndexed / 12),
		month: (zeroIndexed % 12 + 12) % 12 + 1
	};
}
function getDaysInCalendarMonth(year, month) {
	return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
function computePresetRange(preset, todayIst) {
	const [yStr, mStr] = todayIst.split("-");
	const year = Number(yStr);
	const month = Number(mStr);
	if (preset === "current_month") return {
		fromDate: `${yStr}-${mStr}-01`,
		toDate: todayIst
	};
	if (preset === "previous_month") {
		const prev = getMonthStartOffset(year, month, -1);
		const lastDay = getDaysInCalendarMonth(prev.year, prev.month);
		return {
			fromDate: `${prev.year}-${pad2(prev.month)}-01`,
			toDate: `${prev.year}-${pad2(prev.month)}-${pad2(lastDay)}`
		};
	}
	if (preset === "last_3_months") {
		const start = getMonthStartOffset(year, month, -2);
		return {
			fromDate: `${start.year}-${pad2(start.month)}-01`,
			toDate: todayIst
		};
	}
	if (preset === "last_6_months") {
		const start = getMonthStartOffset(year, month, -5);
		return {
			fromDate: `${start.year}-${pad2(start.month)}-01`,
			toDate: todayIst
		};
	}
	return {
		fromDate: `${month >= 4 ? year : year - 1}-04-01`,
		toDate: todayIst
	};
}
function isValidIsoCalendarDate(value) {
	if (!ISO_DATE_RE.test(value)) return false;
	const [y, m, d] = value.split("-").map(Number);
	if (!y || !m || m < 1 || m > 12 || !d || d < 1 || d > 31) return false;
	const dt = new Date(Date.UTC(y, m - 1, d));
	return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
function computeMaxAllowedToDate(fromDate) {
	if (!isValidIsoCalendarDate(fromDate)) return null;
	const [y, m, d] = fromDate.split("-").map(Number);
	const targetYear = y + 1;
	const maxDay = getDaysInCalendarMonth(targetYear, m);
	const clampedDay = Math.min(d, maxDay);
	const dt = /* @__PURE__ */ new Date(Date.UTC(targetYear, m - 1, clampedDay) - 864e5);
	return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}
function formatStatementDisplayDate(isoDate, language = "en-IN") {
	if (!isValidIsoCalendarDate(isoDate)) return isoDate;
	const [y, m, d] = isoDate.split("-").map(Number);
	const dt = new Date(Date.UTC(y, m - 1, d));
	const normalized = normalizeLocale(language);
	const intlLocale = normalized === "en-IN" ? "en-IN" : `${normalized}-u-nu-latn`;
	return new Intl.DateTimeFormat(intlLocale, {
		timeZone: "UTC",
		day: "2-digit",
		month: "short",
		year: "numeric"
	}).format(dt);
}
function formatBalanceMagnitudeAndTag(netPaise, label) {
	const resolved = formatSignedPaiseAccountLabel(netPaise);
	if (label === "DUE" || resolved.tone === "due") return {
		text: resolved.text,
		toneClass: "text-red-700"
	};
	if (label === "ADVANCE" || resolved.tone === "advance") return {
		text: resolved.text,
		toneClass: "text-emerald-700"
	};
	return {
		text: resolved.text,
		toneClass: "text-slate-900"
	};
}
function AccountStatementModal({ customer, initialFromDate, initialToDate, onClose }) {
	const { t, i18n } = useTranslation(["finance", "common"]);
	const todayIst = (0, import_react.useMemo)(() => getTodayIstIsoDate(), []);
	const hasValidInitialRange = Boolean(initialFromDate && initialToDate && isValidIsoCalendarDate(initialFromDate) && isValidIsoCalendarDate(initialToDate) && initialFromDate <= initialToDate);
	const defaultRange = (0, import_react.useMemo)(() => hasValidInitialRange ? {
		fromDate: initialFromDate,
		toDate: initialToDate
	} : computePresetRange("current_month", todayIst), [
		hasValidInitialRange,
		initialFromDate,
		initialToDate,
		todayIst
	]);
	const [preset, setPreset] = (0, import_react.useState)(hasValidInitialRange ? "custom" : "current_month");
	const [fromDate, setFromDate] = (0, import_react.useState)(defaultRange.fromDate);
	const [toDate, setToDate] = (0, import_react.useState)(defaultRange.toDate);
	const [isDownloadingPdf, setIsDownloadingPdf] = (0, import_react.useState)(false);
	const [actionError, setActionError] = (0, import_react.useState)(null);
	const [pdfPreviewState, setPdfPreviewState] = (0, import_react.useState)(null);
	const [whatsappTarget, setWhatsappTarget] = (0, import_react.useState)(null);
	const rangeValidationError = (0, import_react.useMemo)(() => {
		if (!fromDate || !toDate) return t("finance:accounts.statementModal.validation.datesRequired");
		if (!isValidIsoCalendarDate(fromDate) || !isValidIsoCalendarDate(toDate)) return t("finance:accounts.statementModal.validation.invalidFormat");
		if (fromDate > toDate) return t("finance:accounts.statementModal.validation.startAfterEnd");
		const maxToDate = computeMaxAllowedToDate(fromDate);
		if (maxToDate && toDate > maxToDate) return t("finance:accounts.statementModal.validation.maxRangeExceeded", { date: formatStatementDisplayDate(maxToDate, i18n.language) });
		return null;
	}, [
		fromDate,
		toDate,
		i18n.language,
		t
	]);
	const statementQuery = useQuery({
		queryKey: [
			"customer-account-statement",
			customer._id,
			fromDate,
			toDate
		],
		queryFn: () => financeApi.getCustomerAccountStatement(customer._id, {
			fromDate,
			toDate
		}),
		enabled: rangeValidationError === null,
		retry: false
	});
	const statement = statementQuery.data;
	const handleSelectPreset = (nextPreset) => {
		const computed = computePresetRange(nextPreset, todayIst);
		setPreset(nextPreset);
		setFromDate(computed.fromDate);
		setToDate(computed.toDate);
		setActionError(null);
	};
	const handleDownloadPdf = async () => {
		if (rangeValidationError || !statement || isDownloadingPdf) return;
		setIsDownloadingPdf(true);
		setActionError(null);
		try {
			await financeApi.downloadCustomerAccountStatementPdf(customer._id, {
				fromDate,
				toDate
			});
		} catch (err) {
			setActionError(err instanceof ApiClientError ? err.message : t("finance:accounts.statementModal.pdfError"));
		} finally {
			setIsDownloadingPdf(false);
		}
	};
	const fetchStatementPdf = (0, import_react.useCallback)((signal) => financeApi.getCustomerAccountStatementPdf(customer._id, {
		fromDate,
		toDate,
		signal
	}), [
		customer._id,
		fromDate,
		toDate
	]);
	const downloadStatementFallbackPdf = (0, import_react.useCallback)(() => financeApi.downloadCustomerAccountStatementPdf(customer._id, {
		fromDate,
		toDate
	}), [
		customer._id,
		fromDate,
		toDate
	]);
	const canExportOrShare = rangeValidationError === null && !statementQuery.isLoading && !statementQuery.isError && Boolean(statement);
	const openingFormatted = statement ? formatBalanceMagnitudeAndTag(statement.summary.openingBalanceBeforeRangePaise, statement.summary.openingBalanceBeforeRangeLabel) : null;
	const closingFormatted = statement ? formatBalanceMagnitudeAndTag(statement.summary.closingBalanceAtEndDatePaise, statement.summary.closingBalanceAtEndDateLabel) : null;
	const currentFormatted = statement ? formatBalanceMagnitudeAndTag(statement.summary.currentAccountBalancePaise, statement.summary.currentAccountBalanceLabel) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4 backdrop-blur-[1px]",
			role: "dialog",
			"aria-modal": "true",
			"aria-label": t("finance:accounts.statementModal.ariaLabel", { name: customer.fullName }),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-3 border-b border-slate-200 px-4 sm:px-5 py-3.5 bg-white",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4 text-teal-700 shrink-0" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-base font-bold text-slate-900 truncate",
										children: t("finance:accounts.statementModal.title")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: customer.status })
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-xs text-slate-600",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-800",
										children: customer.fullName
									}),
									" ",
									"· ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono",
										children: customer.customerCode
									}),
									" ·",
									" ",
									t("finance:accounts.statementModal.istPeriod"),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-slate-800",
										children: [
											formatStatementDisplayDate(fromDate, i18n.language),
											" –",
											" ",
											formatStatementDisplayDate(toDate, i18n.language)
										]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							"aria-label": t("finance:accounts.statementModal.closeAria"),
							className: "flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "border-b border-slate-200 bg-slate-50/80 px-4 sm:px-5 py-3 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-1.5",
							children: [[
								"current_month",
								"previous_month",
								"last_3_months",
								"last_6_months",
								"current_fy"
							].map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => handleSelectPreset(key),
								className: `min-h-[40px] sm:min-h-[36px] rounded-xl px-3 text-xs font-semibold transition-colors cursor-pointer ${preset === key ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"}`,
								children: t(`finance:accounts.statementModal.presets.${key}`)
							}, key)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setPreset("custom"),
								className: `min-h-[40px] sm:min-h-[36px] rounded-xl px-3 text-xs font-semibold transition-colors cursor-pointer ${preset === "custom" ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"}`,
								children: t("finance:accounts.statementModal.presets.custom")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-end gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "statement-from-date",
									className: "block text-[11px] font-medium text-slate-600 mb-1",
									children: t("finance:accounts.statementModal.fromDateLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative flex items-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										id: "statement-from-date",
										type: "date",
										value: fromDate,
										onChange: (e) => {
											setPreset("custom");
											setFromDate(e.target.value);
											setActionError(null);
										},
										className: "min-h-[44px] rounded-xl border border-slate-300 bg-white pl-8 pr-2.5 font-mono text-sm sm:text-xs text-slate-900"
									})]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "statement-to-date",
									className: "block text-[11px] font-medium text-slate-600 mb-1",
									children: t("finance:accounts.statementModal.toDateLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative flex items-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										id: "statement-to-date",
										type: "date",
										value: toDate,
										onChange: (e) => {
											setPreset("custom");
											setToDate(e.target.value);
											setActionError(null);
										},
										className: "min-h-[44px] rounded-xl border border-slate-300 bg-white pl-8 pr-2.5 font-mono text-sm sm:text-xs text-slate-900"
									})]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "pb-1 text-[11px] text-slate-500",
									children: t("finance:accounts.statementModal.maxRangeHint")
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 overflow-y-auto px-5 py-4 space-y-4",
						children: [
							rangeValidationError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex items-start gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: rangeValidationError })]
							}),
							actionError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 flex items-start gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: actionError })]
							}),
							rangeValidationError === null && statementQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:accounts.statementModal.loading") }),
							rangeValidationError === null && statementQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900 flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold",
									children: t("finance:accounts.statementModal.loadErrorTitle")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1",
									children: statementQuery.error instanceof Error ? statementQuery.error.message : t("finance:accounts.statementModal.loadErrorFallback")
								})] })]
							}),
							rangeValidationError === null && statement && openingFormatted && closingFormatted && currentFormatted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								statement.unmigratedOpeningBalance.present && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold",
										children: t("finance:accounts.statementModal.unmigratedOpening.title")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-0.5",
										children: t("finance:accounts.statementModal.unmigratedOpening.body", {
											amount: formatPaiseToInr(statement.unmigratedOpeningBalance.amountPaise),
											type: statement.unmigratedOpeningBalance.type,
											asOf: statement.unmigratedOpeningBalance.asOfDate ? t("finance:accounts.statementModal.unmigratedOpening.asOfSuffix", { date: statement.unmigratedOpeningBalance.asOfDate }) : ""
										})
									})] })]
								}),
								statement.summary.hasClosingVsCurrentDifference && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold",
										children: t("finance:accounts.statementModal.laterActivity.title", { date: formatStatementDisplayDate(statement.period.toDate, i18n.language) })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-0.5",
										children: [
											t("finance:accounts.statementModal.laterActivity.bodyPrefix"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-semibold",
												children: statement.period.toDate
											}),
											" ",
											t("finance:accounts.statementModal.laterActivity.bodyWas"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-semibold",
												children: closingFormatted.text
											}),
											t("finance:accounts.statementModal.laterActivity.bodyWhereas"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-semibold",
												children: currentFormatted.text
											}),
											"."
										]
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-slate-50 p-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-medium text-slate-500",
													children: t("finance:accounts.statementModal.summary.openingBalance")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: `mt-1 font-mono text-sm font-bold tabular-nums ${openingFormatted.toneClass}`,
													children: openingFormatted.text
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-[10px] text-slate-500",
													children: t("finance:accounts.statementModal.summary.beforeDate", { date: statement.period.fromDate })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-slate-50 p-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-medium text-slate-500",
													children: t("finance:accounts.statementModal.summary.billedNet")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums",
													children: formatPaiseToInr(statement.summary.totalBilledPaise)
												}),
												statement.summary.voidedInvoiceReversalsPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-[10px] text-slate-500 tabular-nums",
													children: t("finance:accounts.statementModal.summary.gross", { amount: formatPaiseToInr(statement.summary.postedInvoicesPaise) })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-slate-50 p-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-medium text-slate-500",
													children: t("finance:accounts.statementModal.summary.paymentsNet")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-sm font-bold text-emerald-700 tabular-nums",
													children: formatPaiseToInr(statement.summary.totalPaymentsPaise)
												}),
												statement.summary.paymentReversalsPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-[10px] text-slate-500 tabular-nums",
													children: t("finance:accounts.statementModal.summary.reversals", { amount: formatPaiseToInr(statement.summary.paymentReversalsPaise) })
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-slate-50 p-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-medium text-slate-500",
													children: t("finance:accounts.statementModal.summary.adjustmentsNet")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums",
													children: statement.summary.totalAdjustmentsNetPaise >= 0 ? formatPaiseToInr(statement.summary.totalAdjustmentsNetPaise) : `−${formatPaiseToInr(Math.abs(statement.summary.totalAdjustmentsNetPaise))}`
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-[10px] text-slate-500",
													children: t("finance:accounts.statementModal.summary.debitCreditHint")
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-slate-200 bg-slate-50 p-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-medium text-slate-500",
													children: t("finance:accounts.statementModal.summary.refundsIssued")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums",
													children: formatPaiseToInr(statement.summary.totalRefundsPaise)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-[10px] text-slate-500",
													children: t("finance:accounts.statementModal.summary.periodTotal")
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-xl border border-teal-200 bg-teal-50/70 p-3",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] font-medium text-teal-900",
													children: t("finance:accounts.statementModal.summary.closingBalance")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: `mt-1 font-mono text-sm font-bold tabular-nums ${closingFormatted.toneClass}`,
													children: closingFormatted.text
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-[10px] text-teal-800",
													children: t("finance:accounts.statementModal.summary.asOfDate", { date: statement.period.toDate })
												})
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200 overflow-hidden",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-2.5 border-b border-slate-200",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-xs font-semibold text-slate-800",
												children: t("finance:accounts.statementModal.ledger.heading")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-[11px] text-slate-500 tabular-nums",
												children: t("finance:accounts.statementModal.ledger.transactionsCount", { count: statement.summary.transactionsCount })
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "hidden sm:block overflow-x-auto",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
												className: "min-w-full divide-y divide-slate-200 text-left text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
													className: "bg-slate-50 text-slate-600",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2.5 font-semibold",
															children: t("finance:accounts.statementModal.ledger.columns.date")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2.5 font-semibold",
															children: t("finance:accounts.statementModal.ledger.columns.reference")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2.5 font-semibold",
															children: t("finance:accounts.statementModal.ledger.columns.description")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2.5 font-semibold text-right",
															children: t("finance:accounts.statementModal.ledger.columns.debit")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2.5 font-semibold text-right",
															children: t("finance:accounts.statementModal.ledger.columns.credit")
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
															className: "px-3 py-2.5 font-semibold text-right",
															children: t("finance:accounts.statementModal.ledger.columns.runningBalance")
														})
													] })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", {
													className: "divide-y divide-slate-100 bg-white",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
															className: "bg-slate-50/70 font-medium text-slate-700",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																	className: "px-3 py-2.5 font-mono text-[11px]",
																	children: statement.period.fromDate
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																	className: "px-3 py-2.5 font-mono text-[11px] text-slate-500",
																	children: t("finance:accounts.statementModal.ledger.openingTag")
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																	className: "px-3 py-2.5",
																	children: t("finance:accounts.statementModal.ledger.openingDescription", { date: statement.period.fromDate })
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																	className: "px-3 py-2.5 text-right font-mono tabular-nums text-slate-400",
																	children: "—"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																	className: "px-3 py-2.5 text-right font-mono tabular-nums text-slate-400",
																	children: "—"
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																	className: `px-3 py-2.5 text-right font-mono font-semibold tabular-nums ${openingFormatted.toneClass}`,
																	children: openingFormatted.text
																})
															]
														}),
														statement.transactions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
															colSpan: 6,
															className: "px-3 py-6 text-center text-xs text-slate-500",
															children: t("finance:accounts.statementModal.ledger.emptyRange", {
																fromDate: statement.period.fromDate,
																toDate: statement.period.toDate
															})
														}) }) : statement.transactions.map((tx) => {
															const runFmt = formatBalanceMagnitudeAndTag(tx.runningBalancePaise, tx.runningBalanceLabel);
															return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
																className: "hover:bg-slate-50/60",
																children: [
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																		className: "px-3 py-2.5 font-mono text-[11px] whitespace-nowrap text-slate-700",
																		children: tx.businessDate
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
																		className: "px-3 py-2.5 font-mono text-[11px] whitespace-nowrap",
																		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "font-semibold text-slate-800",
																			children: tx.referenceNumber
																		}), tx.referenceNumber !== tx.entryNumber && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																			className: "block text-[10px] text-slate-400",
																			children: tx.entryNumber
																		})]
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																		className: "px-3 py-2.5 text-slate-700",
																		children: tx.description
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																		className: "px-3 py-2.5 text-right font-mono tabular-nums text-red-700 whitespace-nowrap",
																		children: tx.debitPaise > 0 ? formatPaiseToInr(tx.debitPaise) : "—"
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																		className: "px-3 py-2.5 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap",
																		children: tx.creditPaise > 0 ? formatPaiseToInr(tx.creditPaise) : "—"
																	}),
																	/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																		className: `px-3 py-2.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${runFmt.toneClass}`,
																		children: runFmt.text
																	})
																]
															}, tx._id);
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
															className: "bg-slate-100/90 font-semibold text-slate-900 border-t-2 border-slate-300",
															children: [
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																	className: "px-3 py-2.5 font-mono text-[11px]",
																	children: statement.period.toDate
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																	className: "px-3 py-2.5 font-mono text-[11px] text-slate-600",
																	children: t("finance:accounts.statementModal.ledger.closingTag")
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																	className: "px-3 py-2.5",
																	children: t("finance:accounts.statementModal.ledger.closingDescription", { date: statement.period.toDate })
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																	className: "px-3 py-2.5 text-right font-mono tabular-nums text-red-800 whitespace-nowrap",
																	children: formatPaiseToInr(statement.summary.periodDebitsPaise)
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																	className: "px-3 py-2.5 text-right font-mono tabular-nums text-emerald-800 whitespace-nowrap",
																	children: formatPaiseToInr(statement.summary.periodCreditsPaise)
																}),
																/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
																	className: `px-3 py-2.5 text-right font-mono font-bold tabular-nums whitespace-nowrap ${closingFormatted.toneClass}`,
																	children: closingFormatted.text
																})
															]
														})
													]
												})]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "sm:hidden divide-y divide-slate-200 bg-white",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "bg-slate-50 px-3.5 py-3 text-xs flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-semibold text-slate-800",
														children: t("finance:accounts.statementModal.summary.openingBalance")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-mono text-[11px] text-slate-500",
														children: t("finance:accounts.statementModal.summary.beforeDate", { date: statement.period.fromDate })
													})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `font-mono font-bold tabular-nums ${openingFormatted.toneClass}`,
														children: openingFormatted.text
													})]
												}),
												statement.transactions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "px-3.5 py-5 text-center text-xs text-slate-500",
													children: t("finance:accounts.statementModal.ledger.emptyMobile")
												}) : statement.transactions.map((tx) => {
													const runFmt = formatBalanceMagnitudeAndTag(tx.runningBalancePaise, tx.runningBalanceLabel);
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "px-3.5 py-3 text-xs space-y-1",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
																className: "flex items-center justify-between gap-2",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																	className: "font-mono text-[11px] text-slate-500",
																	children: [
																		tx.businessDate,
																		" · ",
																		tx.referenceNumber
																	]
																}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: `font-mono font-semibold tabular-nums ${tx.debitPaise > 0 ? "text-red-700" : "text-emerald-700"}`,
																	children: tx.debitPaise > 0 ? t("finance:accounts.statementModal.ledger.mobileDebit", { amount: formatPaiseToInr(tx.debitPaise) }) : t("finance:accounts.statementModal.ledger.mobileCredit", { amount: formatPaiseToInr(tx.creditPaise) })
																})]
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: "text-slate-800",
																children: tx.description
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
																className: `font-mono text-[11px] font-semibold tabular-nums ${runFmt.toneClass}`,
																children: t("finance:accounts.statementModal.ledger.mobileBalance", { balance: runFmt.text })
															})
														]
													}, tx._id);
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "bg-slate-100 px-3.5 py-3 text-xs flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-semibold text-slate-900",
														children: t("finance:accounts.statementModal.summary.closingBalance")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-mono text-[11px] text-slate-600",
														children: t("finance:accounts.statementModal.ledger.mobileTotals", {
															debits: formatPaiseToInr(statement.summary.periodDebitsPaise),
															credits: formatPaiseToInr(statement.summary.periodCreditsPaise)
														})
													})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `font-mono font-bold tabular-nums ${closingFormatted.toneClass}`,
														children: closingFormatted.text
													})]
												})
											]
										})
									]
								})
							] })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-slate-50 px-4 sm:px-5 py-3.5 pb-safe",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-500",
							children: t("finance:accounts.statementModal.footer.readOnlyNote")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !canExportOrShare,
									onClick: () => setPdfPreviewState({ autoPrint: false }),
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.statementModal.footer.previewPdf") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !canExportOrShare,
									onClick: () => setPdfPreviewState({ autoPrint: true }),
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.statementModal.footer.printA4") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !canExportOrShare || isDownloadingPdf,
									onClick: () => void handleDownloadPdf(),
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isDownloadingPdf ? t("finance:accounts.statementModal.footer.downloading") : t("finance:accounts.statementModal.footer.downloadPdf") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !canExportOrShare,
									onClick: () => setWhatsappTarget({
										type: "ACCOUNT_STATEMENT",
										customerId: customer._id,
										fromDate,
										toDate,
										titleHint: t("finance:accounts.statementModal.footer.shareHint", { name: customer.fullName })
									}),
									className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.statementModal.footer.shareWhatsapp") })]
								})
							]
						})]
					})
				]
			})
		}),
		pdfPreviewState && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentPdfPreviewModal, {
			title: t("finance:accounts.statementModal.pdfPreview.title", { name: customer.fullName }),
			subtitle: t("finance:accounts.statementModal.pdfPreview.subtitle", {
				code: customer.customerCode,
				fromDate,
				toDate
			}),
			ariaLabel: t("finance:accounts.statementModal.pdfPreview.ariaLabel", { name: customer.fullName }),
			defaultFilename: `DailyDoodh-Statement-${customer.customerCode}-${fromDate}-to-${toDate}.pdf`,
			loadingText: t("finance:accounts.statementModal.pdfPreview.loadingText"),
			errorTitle: t("finance:accounts.statementModal.pdfPreview.errorTitle"),
			fallbackErrorText: t("finance:accounts.statementModal.pdfPreview.fallbackError"),
			fetchPdf: fetchStatementPdf,
			downloadFallbackPdf: downloadStatementFallbackPdf,
			autoPrint: pdfPreviewState.autoPrint,
			onClose: () => setPdfPreviewState(null)
		}),
		whatsappTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppShareModal, {
			target: whatsappTarget,
			onClose: () => setWhatsappTarget(null)
		})
	] });
}
export { AccountStatementModal as t };
