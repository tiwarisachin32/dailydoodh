import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { b as useQueryClient, r as useQuery, t as useMutation, x as require_jsx_runtime } from "./vendor-query-D4PbiyQs.js";
import { $t as Banknote, At as Clock, B as Plus, Ft as CircleStop, H as PenLine, It as CirclePlay, Lt as CirclePause, M as RotateCcw, Nt as CircleX, Ot as Copy, R as Printer, Rt as CircleCheck, Tt as Download, V as Phone, Wt as Check, Xt as CalendarDays, Yt as CalendarOff, Z as MessageCircle, a as UserX, b as SlidersHorizontal, cn as require_react, f as TriangleAlert, m as Trash2, nn as ArrowLeft, p as TreePalm, pt as History, qt as Calendar, rn as ArrowLeftRight, st as KeyRound, t as X, u as Undo2, vt as FileText, w as ShieldCheck, xt as Eye, y as Smartphone, zt as CircleAlert } from "./vendor-icons-DttWO4B1.js";
import { P as useTranslation, _ as ApiClientError, n as useAuth } from "./DailyDoodhLogo-YM8hB7KU.js";
import { l as useParams, n as Link } from "./vendor-react-BQlmtC6X.js";
import { t as LoadingState } from "./LoadingState-vsbtMPzO.js";
import { t as StatusText } from "./StatusText-DzwlpAUq.js";
import { t as AppShell } from "./AppShell-V2hFjyYb.js";
import { t as customerApi } from "./customerApi-DgiFjAg7.js";
import { n as routeApi, t as shopEmployeeApi } from "./shopEmployeeApi-CTuiSdWQ.js";
import { t as shopApi } from "./shopApi-C2AvVoVk.js";
import { C as getTodayIstIsoDate, D as parseRupeesInputToPaise, S as getPreviousIstMonth, T as parseDecimalQuantityToBase, _ as formatRatePerUnit, c as formatExceptionTypeLabel, f as formatMobileDisplay, g as formatQuantityWithUnit, i as buildWhatsAppHref, l as formatFrequencyLabel, m as formatPaymentMethodLabel, p as formatPaiseToInr, r as buildTelHref, t as addDaysToIsoDate, u as formatIstDate, v as formatShiftScopeLabel, x as getCurrentIstMonth, y as formatSignedPaiseAccountLabel } from "./formatters-CO7nw2SC.js";
import { n as CustomerDeactivateModal, t as CustomerReactivateModal } from "./CustomerReactivateModal-CYyI06Uk.js";
import { t as EmptyState } from "./EmptyState-_NZ8OLhr.js";
import { t as deliveryApi } from "./deliveryApi-DzFawalN.js";
import { t as customerSubscriptionApi } from "./customerSubscriptionApi-BCqvUk2F.js";
import { n as operationsApi, t as createOperationId } from "./operationsApi-BxS7o_Ki.js";
import { t as productApi } from "./productApi-WAOosDww.js";
import { r as formatBaseQuantityForInput, t as CustomerFormModal } from "./CustomerFormModal-W9Tk22XQ.js";
import { t as customerPortalApi } from "./customerPortalApi-BlubOeQA.js";
import { t as SubscriptionFormModal } from "./SubscriptionFormModal-CWYVJuG8.js";
import { t as AccountStatementModal } from "./AccountStatementModal-zyutWDmh.js";
import { t as financeApi } from "./financeApi-CW0ol4n2.js";
import { t as InvoicePreviewModal } from "./InvoicePreviewModal-fBPdVUts.js";
import { t as PaymentFormModal } from "./PaymentFormModal-Dcp3j63K.js";
import { t as ReceiptPdfPreviewModal } from "./ReceiptPdfPreviewModal-BjW0Agcf.js";
import { t as WhatsAppShareModal } from "./WhatsAppShareModal-cJ5fEbUp.js";
// src/features/shop/CustomerDeliveryHistoryTab.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function CustomerDeliveryHistoryTab({ customer }) {
	const { t } = useTranslation(["shop", "common"]);
	const [month, setMonth] = (0, import_react.useState)(getCurrentIstMonth());
	const [shift, setShift] = (0, import_react.useState)("ALL");
	const [status, setStatus] = (0, import_react.useState)("ALL");
	const historyQuery = useQuery({
		queryKey: [
			"customer-delivery-history",
			customer._id,
			month,
			shift,
			status
		],
		queryFn: () => deliveryApi.getCustomerDeliveryHistory(customer._id, {
			month,
			shift,
			status
		}),
		enabled: /^\d{4}-\d{2}$/.test(month)
	});
	const data = historyQuery.data;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-sm font-semibold text-slate-900",
					children: t("shop:subscriptions.deliveryHistory.title")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-600 mt-0.5",
					children: t("shop:subscriptions.deliveryHistory.subtitle", {
						name: customer.fullName,
						suffix: customer.status === "INACTIVE" ? t("shop:subscriptions.deliveryHistory.inactiveSuffix") : ""
					})
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, {
								className: "h-4 w-4 text-slate-500",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "month",
								"aria-label": t("shop:subscriptions.deliveryHistory.monthAria"),
								value: month,
								onChange: (e) => setMonth(e.target.value),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 font-mono text-xs bg-white"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							"aria-label": t("shop:subscriptions.deliveryHistory.shiftAria"),
							value: shift,
							onChange: (e) => setShift(e.target.value),
							className: "min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ALL",
									children: t("shop:subscriptions.deliveryHistory.allShifts")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "MORNING",
									children: t("shop:staff.shifts.MORNING")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "EVENING",
									children: t("shop:staff.shifts.EVENING")
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							"aria-label": t("shop:subscriptions.deliveryHistory.statusAria"),
							value: status,
							onChange: (e) => setStatus(e.target.value),
							className: "min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ALL",
									children: t("shop:subscriptions.deliveryHistory.allStatuses")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "DELIVERED",
									children: t("common:status.DELIVERED")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "PENDING",
									children: t("common:status.PENDING")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "NOT_DELIVERED",
									children: t("common:status.NOT_DELIVERED")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "CANCELLED",
									children: t("common:status.CANCELLED")
								})
							]
						})
					]
				})]
			}),
			historyQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:subscriptions.deliveryHistory.loading") }),
			historyQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
				children: historyQuery.error instanceof Error ? historyQuery.error.message : t("shop:subscriptions.deliveryHistory.loadError")
			}),
			data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-slate-200 bg-white p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("shop:subscriptions.deliveryHistory.kpi.deliveredCalendarDays")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums",
									children: [data.summary.deliveredCalendarDaysCount, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-normal text-slate-500",
										children: t("shop:subscriptions.deliveryHistory.kpi.daysUnit", { count: data.daysInMonth })
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
									children: t("shop:subscriptions.deliveryHistory.kpi.scheduledDaysInMonth", {
										count: data.summary.scheduledCalendarDaysCount,
										month: data.month
									})
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-slate-200 bg-white p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("shop:subscriptions.deliveryHistory.kpi.deliveredShiftVisits")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums",
									children: data.summary.deliveredVisitsCount
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
									children: t("shop:subscriptions.deliveryHistory.kpi.itemsDelivered", { count: data.summary.deliveredItemsCount })
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-slate-200 bg-white p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("shop:subscriptions.deliveryHistory.kpi.exceptionsPending")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1.5 font-mono text-2xl font-bold text-amber-700 tabular-nums",
									children: data.summary.notDeliveredItemsCount + data.summary.cancelledItemsCount
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
									children: t("shop:subscriptions.deliveryHistory.kpi.exceptionsSummary", {
										missed: data.summary.notDeliveredItemsCount,
										cancelled: data.summary.cancelledItemsCount,
										pending: data.summary.pendingItemsCount
									})
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-slate-200 bg-white p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: t("shop:subscriptions.deliveryHistory.kpi.actualDeliveredCharges")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1.5 font-mono text-2xl font-bold text-teal-700 tabular-nums",
									children: formatPaiseToInr(data.summary.totalActualAmountPaise)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-[11px] text-slate-500",
									children: t("shop:subscriptions.deliveryHistory.kpi.recordedOnly")
								})
							]
						})
					]
				}),
				data.summary.productTotals.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
						className: "text-sm font-semibold text-slate-900",
						children: t("shop:subscriptions.deliveryHistory.productTotalsTitle", { month: data.month })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto rounded-xl border border-slate-200",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "min-w-full divide-y divide-slate-200 text-left text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-slate-50 text-slate-600",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2 font-semibold",
										children: t("shop:subscriptions.deliveryHistory.productTable.product")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2 font-semibold",
										children: t("shop:subscriptions.deliveryHistory.productTable.deliveredQty")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2 font-semibold",
										children: t("shop:subscriptions.deliveryHistory.productTable.lines")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2 font-semibold text-right",
										children: t("shop:subscriptions.deliveryHistory.productTable.actualCharge")
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: data.summary.productTotals.map((pt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3.5 py-2 font-medium text-slate-900",
										children: pt.productName
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3.5 py-2 font-mono font-semibold text-slate-800 tabular-nums",
										children: formatQuantityWithUnit(pt.deliveredQuantityBase, pt.baseUnit, pt.displayUnit)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3.5 py-2 font-mono text-slate-600 tabular-nums",
										children: pt.deliveredItemsCount
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3.5 py-2 font-mono font-semibold text-right text-slate-900 tabular-nums",
										children: formatPaiseToInr(pt.actualAmountPaise)
									})
								] }, pt.productId))
							})]
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
						className: "text-sm font-semibold text-slate-900",
						children: t("shop:subscriptions.deliveryHistory.logTitle", { count: data.items.length })
					}), data.items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						title: t("shop:subscriptions.deliveryHistory.emptyTitle"),
						description: t("shop:subscriptions.deliveryHistory.emptyDescription")
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto rounded-xl border border-slate-200",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "min-w-full divide-y divide-slate-200 text-left text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-slate-50 text-slate-600",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2.5 font-semibold",
										children: t("shop:subscriptions.deliveryHistory.logTable.dateShift")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2.5 font-semibold",
										children: t("shop:subscriptions.deliveryHistory.logTable.product")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2.5 font-semibold",
										children: t("shop:subscriptions.deliveryHistory.logTable.scheduled")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2.5 font-semibold",
										children: t("shop:subscriptions.deliveryHistory.logTable.delivered")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2.5 font-semibold",
										children: t("shop:subscriptions.deliveryHistory.logTable.status")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3.5 py-2.5 font-semibold text-right",
										children: t("shop:subscriptions.deliveryHistory.logTable.actualCharge")
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-slate-100",
								children: data.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "align-top",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-3.5 py-2.5 font-mono text-slate-800 whitespace-nowrap",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: item.deliveryDate }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[11px] text-slate-500",
												children: t(`shop:staff.shifts.${item.deliveryShift}`, { defaultValue: item.deliveryShift })
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-3.5 py-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "font-medium text-slate-900",
												children: item.productNameSnapshot
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-[11px] text-slate-500",
												children: [item.sourceType === "EXTRA_ORDER" ? t("shop:subscriptions.deliveryHistory.logTable.extraOrder") : t("shop:subscriptions.deliveryHistory.logTable.subscription"), item.completionReason ? ` · ${item.completionReason}` : ""]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3.5 py-2.5 font-mono text-slate-700 tabular-nums whitespace-nowrap",
											children: formatQuantityWithUnit(item.scheduledQuantityBase, item.baseUnitSnapshot, item.displayUnitSnapshot)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3.5 py-2.5 font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap",
											children: item.status === "DELIVERED" ? formatQuantityWithUnit(item.deliveredQuantityBase, item.baseUnitSnapshot, item.displayUnitSnapshot) : "0"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-3.5 py-2.5 whitespace-nowrap",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: item.status }), item.rateStatus === "RATE_UNAVAILABLE" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-red-700 mt-0.5",
												children: t("shop:subscriptions.deliveryHistory.logTable.rateUnavailable")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3.5 py-2.5 font-mono font-semibold text-right text-slate-900 tabular-nums whitespace-nowrap",
											children: item.status === "DELIVERED" ? formatPaiseToInr(item.actualAmountPaise) : "₹0"
										})
									]
								}, item._id))
							})]
						})
					})]
				}),
				data.events.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, {
							className: "h-4 w-4 text-teal-700",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
							className: "text-sm font-semibold text-slate-900",
							children: t("shop:subscriptions.deliveryHistory.auditTitle", { count: data.events.length })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: data.events.slice(0, 25).map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-slate-200 p-3 text-xs flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-semibold text-slate-900",
								children: [
									ev.eventType.replace(/_/g, " "),
									" ·",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-normal text-slate-600",
										children: t("shop:subscriptions.deliveryHistory.byActor", {
											name: ev.actorName,
											role: t(`common:roles.${ev.actorRole}`, { defaultValue: ev.actorRole.replace(/_/g, " ") })
										})
									})
								]
							}), ev.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-slate-600 mt-0.5",
								children: ev.reason
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-right font-mono text-[11px] text-slate-500",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: ev.businessDate }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: formatIstDate(ev.createdAt, true) })]
							})]
						}, ev._id))
					})]
				})
			] })
		]
	});
}
// src/features/shop/CustomerExceptionsTab.tsx
var WEEKDAY_OPTIONS = [
	{
		value: "MONDAY",
		shortKey: "MON"
	},
	{
		value: "TUESDAY",
		shortKey: "TUE"
	},
	{
		value: "WEDNESDAY",
		shortKey: "WED"
	},
	{
		value: "THURSDAY",
		shortKey: "THU"
	},
	{
		value: "FRIDAY",
		shortKey: "FRI"
	},
	{
		value: "SATURDAY",
		shortKey: "SAT"
	},
	{
		value: "SUNDAY",
		shortKey: "SUN"
	}
];
function getUnitInputOptions(baseUnit, t) {
	if (baseUnit === "ML") return [{
		value: "LITRE",
		label: t("shop:subscriptions.exceptions.units.litre")
	}, {
		value: "ML",
		label: t("shop:subscriptions.exceptions.units.ml")
	}];
	if (baseUnit === "GRAM") return [{
		value: "KG",
		label: t("shop:subscriptions.exceptions.units.kg")
	}, {
		value: "GRAM",
		label: t("shop:subscriptions.exceptions.units.gram")
	}];
	if (baseUnit === "PIECE") return [{
		value: "PIECE",
		label: t("shop:subscriptions.exceptions.units.piece")
	}];
	return [{
		value: "PACKET",
		label: t("shop:subscriptions.exceptions.units.packet")
	}];
}
function getQuickQuantityPresets(baseUnit) {
	if (baseUnit === "ML" || baseUnit === "GRAM") return [
		{
			label: baseUnit === "ML" ? "250 ml" : "250 g",
			quantityBase: 250
		},
		{
			label: baseUnit === "ML" ? "500 ml" : "500 g",
			quantityBase: 500
		},
		{
			label: baseUnit === "ML" ? "1 L" : "1 kg",
			quantityBase: 1e3
		},
		{
			label: baseUnit === "ML" ? "1.5 L" : "1.5 kg",
			quantityBase: 1500
		},
		{
			label: baseUnit === "ML" ? "2 L" : "2 kg",
			quantityBase: 2e3
		}
	];
	return [
		{
			label: "1",
			quantityBase: 1
		},
		{
			label: "2",
			quantityBase: 2
		},
		{
			label: "3",
			quantityBase: 3
		},
		{
			label: "5",
			quantityBase: 5
		}
	];
}
function CustomerExceptionsTab({ customer, isReadOnly }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const todayIst = getTodayIstIsoDate();
	const [typeFilter, setTypeFilter] = (0, import_react.useState)("ALL");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("ALL");
	const [banner, setBanner] = (0, import_react.useState)(null);
	const [modalOpen, setModalOpen] = (0, import_react.useState)(false);
	const [editingException, setEditingException] = (0, import_react.useState)(null);
	const [exceptionType, setExceptionType] = (0, import_react.useState)("VACATION");
	const [customerSubscriptionId, setCustomerSubscriptionId] = (0, import_react.useState)("");
	const [productId, setProductId] = (0, import_react.useState)("");
	const [startDate, setStartDate] = (0, import_react.useState)(todayIst);
	const [endDateInclusive, setEndDateInclusive] = (0, import_react.useState)(todayIst);
	const [applicableShift, setApplicableShift] = (0, import_react.useState)("ALL_SHIFTS");
	const [recurrenceMode, setRecurrenceMode] = (0, import_react.useState)("SINGLE_DATE");
	const [selectedWeekdays, setSelectedWeekdays] = (0, import_react.useState)(["SATURDAY", "SUNDAY"]);
	const [qtyInput, setQtyInput] = (0, import_react.useState)("1");
	const [qtyUnit, setQtyUnit] = (0, import_react.useState)("LITRE");
	const [reason, setReason] = (0, import_react.useState)("");
	const [notes, setNotes] = (0, import_react.useState)("");
	const [formError, setFormError] = (0, import_react.useState)(null);
	const [previewData, setPreviewData] = (0, import_react.useState)(null);
	const [endEarlyTarget, setEndEarlyTarget] = (0, import_react.useState)(null);
	const [endEarlyDate, setEndEarlyDate] = (0, import_react.useState)(todayIst);
	const [endEarlyReason, setEndEarlyReason] = (0, import_react.useState)(() => t("shop:subscriptions.exceptions.endEarlyModal.defaultReasonTrigger"));
	const [cancelTarget, setCancelTarget] = (0, import_react.useState)(null);
	const [cancelReason, setCancelReason] = (0, import_react.useState)("");
	const [restorePendingToday, setRestorePendingToday] = (0, import_react.useState)(true);
	const [auditTargetId, setAuditTargetId] = (0, import_react.useState)(null);
	const exceptionsQuery = useQuery({
		queryKey: [
			"customer-exceptions",
			customer._id,
			typeFilter,
			statusFilter
		],
		queryFn: () => operationsApi.listCustomerExceptions(customer._id, {
			exceptionType: typeFilter,
			status: statusFilter
		})
	});
	const subsQuery = useQuery({
		queryKey: ["customer-subscriptions", customer._id],
		queryFn: () => customerSubscriptionApi.listForCustomer(customer._id)
	});
	const productsQuery = useQuery({
		queryKey: [
			"products",
			"ACTIVE",
			"for-exception"
		],
		queryFn: () => productApi.list({
			status: "ACTIVE",
			limit: 100
		})
	});
	const auditDetailQuery = useQuery({
		queryKey: ["delivery-exception-detail", auditTargetId],
		queryFn: () => operationsApi.getDeliveryExceptionDetail(auditTargetId),
		enabled: Boolean(auditTargetId)
	});
	const activeSubs = (0, import_react.useMemo)(() => (subsQuery.data?.items ?? []).filter((s) => s.status === "ACTIVE"), [subsQuery.data]);
	const activeProducts = (0, import_react.useMemo)(() => productsQuery.data?.items ?? [], [productsQuery.data]);
	const selectedSub = activeSubs.find((s) => s._id === customerSubscriptionId) ?? null;
	const selectedProduct = (0, import_react.useMemo)(() => {
		if (exceptionType === "QUANTITY_OVERRIDE") return selectedSub?.product ?? null;
		if (exceptionType === "EXTRA_REQUIREMENT") return activeProducts.find((p) => p._id === productId) ?? null;
		return null;
	}, [
		activeProducts,
		exceptionType,
		productId,
		selectedSub
	]);
	const invalidateRelated = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: ["customer-exceptions", customer._id] }),
			queryClient.invalidateQueries({ queryKey: ["customer-detail", customer._id] }),
			queryClient.invalidateQueries({ queryKey: ["customer-monthly-calendar", customer._id] }),
			queryClient.invalidateQueries({ queryKey: ["daily-requirements"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-deliveries"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-deliveries-summary"] }),
			queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
			queryClient.invalidateQueries({ queryKey: ["operations-calendar"] }),
			queryClient.invalidateQueries({ queryKey: ["operations-summary"] })
		]);
	};
	const openCreateModal = (type) => {
		setEditingException(null);
		setExceptionType(type);
		setFormError(null);
		setPreviewData(null);
		const defaultSub = activeSubs[0] ?? null;
		const defaultProd = activeProducts[0] ?? null;
		setCustomerSubscriptionId(defaultSub?._id ?? "");
		setProductId(defaultProd?._id ?? "");
		setStartDate(todayIst);
		setEndDateInclusive(type === "VACATION" ? addDaysToIsoDate(todayIst, 2) : todayIst);
		setApplicableShift(type === "EXTRA_REQUIREMENT" ? customer.preferredShift === "EVENING" ? "EVENING" : "MORNING" : "ALL_SHIFTS");
		setRecurrenceMode("SINGLE_DATE");
		setSelectedWeekdays(["SATURDAY", "SUNDAY"]);
		setReason(type === "VACATION" ? t("shop:subscriptions.exceptions.defaultReasons.VACATION") : type === "SKIP_DELIVERY" ? t("shop:subscriptions.exceptions.defaultReasons.SKIP_DELIVERY") : type === "QUANTITY_OVERRIDE" ? t("shop:subscriptions.exceptions.defaultReasons.QUANTITY_OVERRIDE") : t("shop:subscriptions.exceptions.defaultReasons.EXTRA_REQUIREMENT"));
		setNotes("");
		if (type === "QUANTITY_OVERRIDE" && defaultSub?.product && defaultSub.currentRevision) {
			setQtyUnit(defaultSub.product.displayUnit);
			setQtyInput(formatBaseQuantityForInput(defaultSub.currentRevision.quantityBase, defaultSub.product.displayUnit));
		} else if (type === "EXTRA_REQUIREMENT" && defaultProd) {
			setQtyUnit(defaultProd.displayUnit);
			setQtyInput(formatBaseQuantityForInput(defaultProd.minimumQuantityBase, defaultProd.displayUnit));
		}
		setModalOpen(true);
	};
	const openEditModal = (exc) => {
		setEditingException(exc);
		setExceptionType(exc.exceptionType);
		setCustomerSubscriptionId(exc.customerSubscriptionId ?? "");
		setProductId(exc.productId ?? "");
		setStartDate(exc.startDate);
		setEndDateInclusive(exc.endDateInclusive);
		setApplicableShift(exc.applicableShift);
		setRecurrenceMode(exc.recurrenceMode ?? "SINGLE_DATE");
		setSelectedWeekdays(exc.selectedWeekdays && exc.selectedWeekdays.length > 0 ? exc.selectedWeekdays : ["SATURDAY", "SUNDAY"]);
		setReason(exc.reason);
		setNotes(exc.notes ?? "");
		setFormError(null);
		setPreviewData(null);
		const prod = exc.product;
		if (exc.exceptionType === "QUANTITY_OVERRIDE" && exc.overrideQuantityBase && prod) {
			setQtyUnit(prod.displayUnit);
			setQtyInput(formatBaseQuantityForInput(exc.overrideQuantityBase, prod.displayUnit));
		} else if (exc.exceptionType === "EXTRA_REQUIREMENT" && exc.extraQuantityBase && prod) {
			setQtyUnit(prod.displayUnit);
			setQtyInput(formatBaseQuantityForInput(exc.extraQuantityBase, prod.displayUnit));
		}
		setModalOpen(true);
	};
	const buildValidatedQuantityBase = () => {
		if (exceptionType !== "QUANTITY_OVERRIDE" && exceptionType !== "EXTRA_REQUIREMENT") return null;
		const parsed = parseDecimalQuantityToBase(qtyInput, qtyUnit);
		if (!parsed.ok) {
			setFormError(parsed.error);
			return null;
		}
		return parsed.quantityBase;
	};
	const previewMutation = useMutation({
		mutationFn: async () => {
			const effectiveEnd = exceptionType === "EXTRA_REQUIREMENT" && recurrenceMode === "SINGLE_DATE" ? startDate : endDateInclusive;
			const qtyBase = buildValidatedQuantityBase();
			if ((exceptionType === "QUANTITY_OVERRIDE" || exceptionType === "EXTRA_REQUIREMENT") && qtyBase === null) throw new Error(t("shop:subscriptions.exceptions.errors.validQuantity"));
			if (exceptionType === "QUANTITY_OVERRIDE" && !customerSubscriptionId) throw new Error(t("shop:subscriptions.exceptions.errors.selectSubscription"));
			if (exceptionType === "EXTRA_REQUIREMENT" && !productId) throw new Error(t("shop:subscriptions.exceptions.errors.selectProduct"));
			if (exceptionType === "EXTRA_REQUIREMENT" && recurrenceMode === "SELECTED_WEEKDAYS" && selectedWeekdays.length === 0) throw new Error(t("shop:subscriptions.exceptions.errors.selectWeekday"));
			return operationsApi.previewCustomerDeliveryException({
				customerId: customer._id,
				exceptionType,
				scopeType: exceptionType === "QUANTITY_OVERRIDE" ? "SPECIFIC_SUBSCRIPTION" : exceptionType === "EXTRA_REQUIREMENT" ? "SPECIFIC_PRODUCT" : "ALL_CUSTOMER_SUBSCRIPTIONS",
				customerSubscriptionId: exceptionType === "QUANTITY_OVERRIDE" ? customerSubscriptionId : null,
				productId: exceptionType === "EXTRA_REQUIREMENT" ? productId : null,
				startDate,
				endDateInclusive: effectiveEnd,
				applicableShift,
				overrideQuantityBase: exceptionType === "QUANTITY_OVERRIDE" ? qtyBase : null,
				extraQuantityBase: exceptionType === "EXTRA_REQUIREMENT" ? qtyBase : null,
				recurrenceMode: exceptionType === "EXTRA_REQUIREMENT" ? recurrenceMode : null,
				selectedWeekdays: exceptionType === "EXTRA_REQUIREMENT" && recurrenceMode === "SELECTED_WEEKDAYS" ? selectedWeekdays : void 0,
				reason: reason.trim() || void 0,
				excludeExceptionId: editingException?._id
			});
		},
		onSuccess: (data) => {
			setFormError(null);
			setPreviewData(data);
		},
		onError: (err) => {
			setPreviewData(null);
			setFormError(err instanceof ApiClientError || err instanceof Error ? err.message : t("shop:subscriptions.exceptions.errors.previewError"));
		}
	});
	const saveMutation = useMutation({
		mutationFn: async () => {
			const effectiveEnd = exceptionType === "EXTRA_REQUIREMENT" && recurrenceMode === "SINGLE_DATE" ? startDate : endDateInclusive;
			const qtyBase = buildValidatedQuantityBase();
			if ((exceptionType === "QUANTITY_OVERRIDE" || exceptionType === "EXTRA_REQUIREMENT") && qtyBase === null) throw new Error(t("shop:subscriptions.exceptions.errors.validQuantity"));
			if (!reason.trim()) throw new Error(t("shop:subscriptions.exceptions.errors.provideReason"));
			if (editingException) return operationsApi.updateCustomerDeliveryException(editingException._id, {
				startDate,
				endDateInclusive: effectiveEnd,
				applicableShift,
				overrideQuantityBase: exceptionType === "QUANTITY_OVERRIDE" ? qtyBase ?? void 0 : void 0,
				extraQuantityBase: exceptionType === "EXTRA_REQUIREMENT" ? qtyBase ?? void 0 : void 0,
				reason: reason.trim(),
				notes: notes.trim() || null,
				expectedVersion: editingException.version,
				autoReconcileToday: true
			});
			return operationsApi.createCustomerDeliveryException(customer._id, {
				exceptionType,
				scopeType: exceptionType === "QUANTITY_OVERRIDE" ? "SPECIFIC_SUBSCRIPTION" : exceptionType === "EXTRA_REQUIREMENT" ? "SPECIFIC_PRODUCT" : "ALL_CUSTOMER_SUBSCRIPTIONS",
				customerSubscriptionId: exceptionType === "QUANTITY_OVERRIDE" ? customerSubscriptionId : null,
				productId: exceptionType === "EXTRA_REQUIREMENT" ? productId : null,
				startDate,
				endDateInclusive: effectiveEnd,
				applicableShift,
				overrideQuantityBase: exceptionType === "QUANTITY_OVERRIDE" ? qtyBase : null,
				extraQuantityBase: exceptionType === "EXTRA_REQUIREMENT" ? qtyBase : null,
				recurrenceMode: exceptionType === "EXTRA_REQUIREMENT" ? recurrenceMode : null,
				selectedWeekdays: exceptionType === "EXTRA_REQUIREMENT" && recurrenceMode === "SELECTED_WEEKDAYS" ? selectedWeekdays : void 0,
				reason: reason.trim(),
				notes: notes.trim() || null,
				autoReconcileToday: true
			});
		},
		onSuccess: async () => {
			setModalOpen(false);
			setPreviewData(null);
			setBanner({
				type: "success",
				text: editingException ? t("shop:subscriptions.exceptions.banners.updated") : t("shop:subscriptions.exceptions.banners.saved", { type: formatExceptionTypeLabel(exceptionType) })
			});
			await invalidateRelated();
		},
		onError: (err) => {
			setFormError(err instanceof ApiClientError || err instanceof Error ? err.message : t("shop:subscriptions.exceptions.errors.saveError"));
		}
	});
	const endEarlyMutation = useMutation({
		mutationFn: () => operationsApi.endCustomerExceptionEarly(endEarlyTarget._id, {
			endDateInclusive: endEarlyDate,
			reason: endEarlyReason.trim() || "Ended early",
			expectedVersion: endEarlyTarget.version
		}),
		onSuccess: async () => {
			setEndEarlyTarget(null);
			setBanner({
				type: "success",
				text: t("shop:subscriptions.exceptions.banners.endedEarly")
			});
			await invalidateRelated();
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:subscriptions.exceptions.endEarlyModal.error")
			});
		}
	});
	const cancelMutation = useMutation({
		mutationFn: () => operationsApi.cancelCustomerDeliveryException(cancelTarget._id, {
			reason: cancelReason.trim() || "Cancelled by shop owner",
			expectedVersion: cancelTarget.version,
			restorePendingToday
		}),
		onSuccess: async () => {
			setCancelTarget(null);
			setBanner({
				type: "success",
				text: t("shop:subscriptions.exceptions.banners.cancelled")
			});
			await invalidateRelated();
		},
		onError: (err) => {
			setBanner({
				type: "error",
				text: err instanceof ApiClientError ? err.message : t("shop:subscriptions.exceptions.cancelModal.error")
			});
		}
	});
	const handleModalSubmit = (e) => {
		e.preventDefault();
		if (!previewData) {
			previewMutation.mutate();
			return;
		}
		saveMutation.mutate();
	};
	const resetPreview = () => {
		if (previewData) setPreviewData(null);
	};
	const vacationStatus = exceptionsQuery.data?.vacationStatus;
	const items = exceptionsQuery.data?.items ?? [];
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
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold text-slate-900",
						children: t("shop:subscriptions.exceptions.headerTitle")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-slate-600",
						children: t("shop:subscriptions.exceptions.headerSubtitle")
					})] }), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => openCreateModal("VACATION"),
								className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TreePalm, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.exceptions.buttons.vacation") })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => openCreateModal("SKIP_DELIVERY"),
								className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarOff, {
									className: "h-3.5 w-3.5 text-amber-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.exceptions.buttons.skipDelivery") })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => openCreateModal("QUANTITY_OVERRIDE"),
								disabled: activeSubs.length === 0,
								className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, {
									className: "h-3.5 w-3.5 text-sky-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.exceptions.buttons.tempQtyChange") })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => openCreateModal("EXTRA_REQUIREMENT"),
								disabled: activeProducts.length === 0,
								className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
									className: "h-3.5 w-3.5 text-teal-700",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.exceptions.buttons.extraMilk") })]
							})
						]
					})]
				}), vacationStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl bg-slate-50 border border-slate-200/70 p-4 text-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-medium text-slate-500",
								children: t("shop:subscriptions.exceptions.statusStrip.todayVacationStatus")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 font-semibold text-slate-900",
								children: vacationStatus.isOnVacationToday && vacationStatus.activeVacation ? t("shop:subscriptions.exceptions.statusStrip.onVacation", {
									start: vacationStatus.activeVacation.startDate,
									end: vacationStatus.activeVacation.endDateInclusive
								}) : t("shop:subscriptions.exceptions.statusStrip.deliveringNormally")
							}),
							vacationStatus.activeVacation && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-0.5 text-[11px] text-amber-800",
								children: [
									formatShiftScopeLabel(vacationStatus.activeVacation.applicableShift),
									" ·",
									" ",
									vacationStatus.activeVacation.reason
								]
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-medium text-slate-500",
								children: t("shop:subscriptions.exceptions.statusStrip.nextEligibleDelivery")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 font-mono font-semibold text-teal-800 tabular-nums",
								children: vacationStatus.nextEligibleDeliveryDate ?? t("shop:subscriptions.exceptions.statusStrip.noUpcomingScheduled")
							}),
							vacationStatus.nextEligibleDeliveryShifts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-[11px] text-slate-600",
								children: t("shop:subscriptions.exceptions.statusStrip.shiftsPrefix", { shifts: vacationStatus.nextEligibleDeliveryShifts.map((s) => t(`shop:staff.shifts.${s}`, { defaultValue: s })).join(", ") })
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-medium text-slate-500",
							children: t("shop:subscriptions.exceptions.statusStrip.activeUpcomingTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 font-mono font-semibold text-slate-900 tabular-nums",
							children: t("shop:subscriptions.exceptions.statusStrip.activeSummary", {
								total: vacationStatus.activeExceptionsCount,
								vacations: vacationStatus.upcomingVacations.length
							})
						})] })
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
							className: "text-sm font-semibold text-slate-900",
							children: t("shop:subscriptions.exceptions.recordsTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								"aria-label": t("shop:subscriptions.exceptions.filterTypeAria"),
								value: typeFilter,
								onChange: (e) => setTypeFilter(e.target.value),
								className: "min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL",
										children: t("shop:subscriptions.exceptions.allTypes")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "VACATION",
										children: t("shop:subscriptions.exceptions.typeOptions.VACATION")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SKIP_DELIVERY",
										children: t("shop:subscriptions.exceptions.typeOptions.SKIP_DELIVERY")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "QUANTITY_OVERRIDE",
										children: t("shop:subscriptions.exceptions.typeOptions.QUANTITY_OVERRIDE")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "EXTRA_REQUIREMENT",
										children: t("shop:subscriptions.exceptions.typeOptions.EXTRA_REQUIREMENT")
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								"aria-label": t("shop:subscriptions.exceptions.filterStatusAria"),
								value: statusFilter,
								onChange: (e) => setStatusFilter(e.target.value),
								className: "min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL",
										children: t("shop:subscriptions.exceptions.allStatuses")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SCHEDULED",
										children: t("shop:subscriptions.exceptions.scheduledActive")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "CANCELLED",
										children: t("shop:subscriptions.exceptions.cancelled")
									})
								]
							})]
						})]
					}),
					exceptionsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:subscriptions.exceptions.loading") }),
					exceptionsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
						children: exceptionsQuery.error instanceof Error ? exceptionsQuery.error.message : t("shop:subscriptions.exceptions.loadError")
					}),
					exceptionsQuery.data && items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
						title: t("shop:subscriptions.exceptions.emptyTitle"),
						description: t("shop:subscriptions.exceptions.emptyDescription")
					}),
					items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3",
						children: items.map((item) => {
							const canMutate = !isReadOnly && item.status === "SCHEDULED" && (item.displayState === "UPCOMING" || item.displayState === "IN_EFFECT");
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: "rounded-xl border border-slate-200 p-4 space-y-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-start justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-0.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-sm font-semibold text-slate-900",
														children: formatExceptionTypeLabel(item.exceptionType)
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono text-xs text-slate-600 tabular-nums",
														children: item.startDate === item.endDateInclusive ? item.startDate : `${item.startDate} → ${item.endDateInclusive}`
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-xs font-medium text-slate-600",
														children: ["· ", formatShiftScopeLabel(item.applicableShift)]
													})
												]
											}),
											item.subscription && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-700",
												children: [t("shop:subscriptions.exceptions.card.subscriptionLine", {
													code: item.subscription.subscriptionCode,
													shift: t(`shop:staff.shifts.${item.subscription.deliveryShift}`, { defaultValue: item.subscription.deliveryShift })
												}), item.product ? ` · ${item.product.name}` : ""]
											}),
											!item.subscription && item.product && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-700",
												children: t("shop:subscriptions.exceptions.card.productLine", {
													name: item.product.name,
													code: item.product.productCode
												})
											}),
											item.exceptionType === "QUANTITY_OVERRIDE" && item.overrideQuantityBase && item.product && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-mono text-xs font-semibold text-sky-800 tabular-nums",
												children: [
													t("shop:subscriptions.exceptions.card.tempQuantity"),
													" ",
													formatQuantityWithUnit(item.overrideQuantityBase, item.product.baseUnit, item.product.displayUnit)
												]
											}),
											item.exceptionType === "EXTRA_REQUIREMENT" && item.extraQuantityBase && item.product && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "font-mono text-xs font-semibold text-teal-800 tabular-nums",
												children: [
													t("shop:subscriptions.exceptions.card.extraQuantity"),
													" ",
													formatQuantityWithUnit(item.extraQuantityBase, item.product.baseUnit, item.product.displayUnit),
													item.recurrenceMode === "SELECTED_WEEKDAYS" && item.selectedWeekdays?.length ? t("shop:subscriptions.exceptions.card.weekdaysPrefix", { days: item.selectedWeekdays.map((w) => t(`common:weekdaysShort.${w.slice(0, 3)}`)).join(", ") }) : ""
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-700",
												children: [
													t("shop:subscriptions.exceptions.card.reasonPrefix"),
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium",
														children: item.reason
													}),
													item.notes ? t("shop:subscriptions.exceptions.card.noteSuffix", { note: item.notes }) : ""
												]
											}),
											item.nextResumptionDate && item.status === "SCHEDULED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono text-[11px] text-teal-700",
												children: t("shop:subscriptions.exceptions.card.nextResumption", { date: item.nextResumptionDate })
											}),
											item.status === "CANCELLED" && item.cancellationReason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] text-slate-500",
												children: t("shop:subscriptions.exceptions.card.cancelledMeta", {
													reason: item.cancellationReason,
													date: formatIstDate(item.cancelledAt, true)
												})
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: item.displayState })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2 pt-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setAuditTargetId(item._id),
											className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.exceptions.actions.auditHistory") })]
										}),
										canMutate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => openEditModal(item),
											className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, {
												className: "h-3.5 w-3.5",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.exceptions.actions.edit") })]
										}),
										canMutate && item.displayState === "IN_EFFECT" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setEndEarlyTarget(item);
												setEndEarlyDate(todayIst);
												setEndEarlyReason(t("shop:subscriptions.exceptions.endEarlyModal.defaultReasonStart"));
											},
											className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.exceptions.actions.endEarly") })
										}),
										canMutate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setCancelTarget(item);
												setCancelReason("");
												setRestorePendingToday(true);
											},
											className: "inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.exceptions.actions.cancel") })
										})
									]
								})]
							}, item._id);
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
							children: editingException ? t("shop:subscriptions.exceptions.modal.editTitle", { type: formatExceptionTypeLabel(exceptionType) }) : t("shop:subscriptions.exceptions.modal.scheduleTitle", { type: formatExceptionTypeLabel(exceptionType) })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-500",
							children: [
								customer.customerCode,
								" · ",
								customer.fullName
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setModalOpen(false),
							"aria-label": t("common:actions.close"),
							className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleModalSubmit,
						className: "p-5 space-y-4",
						children: [
							formError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
								children: formError
							}),
							!editingException && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:subscriptions.exceptions.modal.exceptionTypeLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: exceptionType,
								onChange: (e) => {
									const next = e.target.value;
									setExceptionType(next);
									resetPreview();
								},
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "VACATION",
										children: t("shop:subscriptions.exceptions.modal.typeSelectOptions.VACATION")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "SKIP_DELIVERY",
										children: t("shop:subscriptions.exceptions.modal.typeSelectOptions.SKIP_DELIVERY")
									}),
									activeSubs.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "QUANTITY_OVERRIDE",
										children: t("shop:subscriptions.exceptions.modal.typeSelectOptions.QUANTITY_OVERRIDE")
									}),
									activeProducts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "EXTRA_REQUIREMENT",
										children: t("shop:subscriptions.exceptions.modal.typeSelectOptions.EXTRA_REQUIREMENT")
									})
								]
							})] }),
							exceptionType === "QUANTITY_OVERRIDE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:subscriptions.exceptions.modal.targetSubLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								required: true,
								disabled: Boolean(editingException),
								value: customerSubscriptionId,
								onChange: (e) => {
									setCustomerSubscriptionId(e.target.value);
									const sub = activeSubs.find((s) => s._id === e.target.value);
									if (sub?.product && sub.currentRevision) {
										setQtyUnit(sub.product.displayUnit);
										setQtyInput(formatBaseQuantityForInput(sub.currentRevision.quantityBase, sub.product.displayUnit));
									}
									resetPreview();
								},
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100",
								children: activeSubs.map((sub) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: sub._id,
									children: [
										sub.product?.name ?? t("shop:subscriptions.overview.fallbacks.product"),
										" ",
										"·",
										" ",
										t(`shop:staff.shifts.${sub.deliveryShift}`, { defaultValue: sub.deliveryShift }),
										" ",
										"(",
										sub.currentRevision && sub.product ? formatQuantityWithUnit(sub.currentRevision.quantityBase, sub.product.baseUnit, sub.product.displayUnit) : "",
										")"
									]
								}, sub._id))
							})] }),
							exceptionType === "EXTRA_REQUIREMENT" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:subscriptions.exceptions.modal.productLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									required: true,
									disabled: Boolean(editingException),
									value: productId,
									onChange: (e) => {
										setProductId(e.target.value);
										const prod = activeProducts.find((p) => p._id === e.target.value);
										if (prod) {
											setQtyUnit(prod.displayUnit);
											setQtyInput(formatBaseQuantityForInput(prod.minimumQuantityBase, prod.displayUnit));
										}
										resetPreview();
									},
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100",
									children: activeProducts.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: p._id,
										children: [
											p.name,
											" (",
											p.productCode,
											")"
										]
									}, p._id))
								})] }),
								!editingException && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:subscriptions.exceptions.modal.schedulePatternLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: recurrenceMode,
									onChange: (e) => {
										setRecurrenceMode(e.target.value);
										resetPreview();
									},
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "SINGLE_DATE",
											children: t("shop:subscriptions.exceptions.modal.patternOptions.SINGLE_DATE")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "DATE_RANGE",
											children: t("shop:subscriptions.exceptions.modal.patternOptions.DATE_RANGE")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "SELECTED_WEEKDAYS",
											children: t("shop:subscriptions.exceptions.modal.patternOptions.SELECTED_WEEKDAYS")
										})
									]
								})] }),
								recurrenceMode === "SELECTED_WEEKDAYS" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "block text-xs font-medium text-slate-700 mb-1.5",
									children: t("shop:subscriptions.exceptions.modal.selectWeekdaysLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-1.5",
									children: WEEKDAY_OPTIONS.map((w) => {
										const active = selectedWeekdays.includes(w.value);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setSelectedWeekdays((prev) => prev.includes(w.value) ? prev.filter((x) => x !== w.value) : [...prev, w.value]);
												resetPreview();
											},
											className: `min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${active ? "border-teal-700 bg-teal-50 text-teal-900" : "border-slate-300 text-slate-700"}`,
											children: t(`common:weekdaysShort.${w.shortKey}`)
										}, w.value);
									})
								})] })
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: exceptionType === "EXTRA_REQUIREMENT" && recurrenceMode === "SINGLE_DATE" ? t("shop:subscriptions.exceptions.modal.deliveryDateLabel") : t("shop:subscriptions.exceptions.modal.startDateLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									required: true,
									value: startDate,
									onChange: (e) => {
										setStartDate(e.target.value);
										if (endDateInclusive < e.target.value) setEndDateInclusive(e.target.value);
										resetPreview();
									},
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
								})] }), !(exceptionType === "EXTRA_REQUIREMENT" && recurrenceMode === "SINGLE_DATE") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-medium text-slate-700 mb-1",
									children: t("shop:subscriptions.exceptions.modal.endDateLabel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									required: true,
									min: startDate,
									value: endDateInclusive,
									onChange: (e) => {
										setEndDateInclusive(e.target.value);
										resetPreview();
									},
									className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:subscriptions.exceptions.modal.applicableShiftLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: applicableShift,
								onChange: (e) => {
									setApplicableShift(e.target.value);
									resetPreview();
								},
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
								children: [
									exceptionType !== "EXTRA_REQUIREMENT" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL_SHIFTS",
										children: t("shop:subscriptions.exceptions.modal.shiftOptions.ALL_SHIFTS")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "MORNING",
										children: t("shop:subscriptions.exceptions.modal.shiftOptions.MORNING")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "EVENING",
										children: t("shop:subscriptions.exceptions.modal.shiftOptions.EVENING")
									})
								]
							})] }),
							(exceptionType === "QUANTITY_OVERRIDE" || exceptionType === "EXTRA_REQUIREMENT") && selectedProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: exceptionType === "QUANTITY_OVERRIDE" ? t("shop:subscriptions.exceptions.modal.tempQtyLabel") : t("shop:subscriptions.exceptions.modal.extraQtyLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										required: true,
										value: qtyInput,
										onChange: (e) => {
											setQtyInput(e.target.value);
											resetPreview();
										},
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-700 mb-1",
										children: t("shop:subscriptions.exceptions.modal.unitLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: qtyUnit,
										onChange: (e) => {
											setQtyUnit(e.target.value);
											resetPreview();
										},
										className: "w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm",
										children: getUnitInputOptions(selectedProduct.baseUnit, t).map((u) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: u.value,
											children: u.label
										}, u.value))
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-1.5",
									children: getQuickQuantityPresets(selectedProduct.baseUnit).map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											const targetUnit = selectedProduct.baseUnit === "ML" ? "LITRE" : selectedProduct.baseUnit === "GRAM" ? "KG" : selectedProduct.displayUnit;
											setQtyUnit(targetUnit);
											setQtyInput(formatBaseQuantityForInput(preset.quantityBase, targetUnit));
											resetPreview();
										},
										className: "rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer",
										children: preset.label
									}, preset.label))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:subscriptions.exceptions.modal.reasonLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								value: reason,
								onChange: (e) => setReason(e.target.value),
								placeholder: t("shop:subscriptions.exceptions.modal.reasonPlaceholder"),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:subscriptions.exceptions.modal.notesLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: notes,
								onChange: (e) => setNotes(e.target.value),
								placeholder: t("shop:subscriptions.exceptions.modal.notesPlaceholder"),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							previewData && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-teal-200 bg-teal-50/60 p-4 space-y-2.5 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 font-semibold text-teal-900",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
											className: "h-4 w-4 text-teal-700",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.exceptions.preview.confirmedTitle") })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-2 gap-2 font-mono tabular-nums text-slate-800",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:subscriptions.exceptions.preview.affectedDays", { count: previewData.affectedDaysCount }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:subscriptions.exceptions.preview.scheduledOccurrences", { count: previewData.affectedOccurrencesCount }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:subscriptions.exceptions.preview.alreadySuppressed", { count: previewData.alreadySuppressedOccurrencesCount }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:subscriptions.exceptions.preview.estChargeDelta", { amount: formatPaiseToInr(previewData.estimatedChargeDeltaPaise) }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:subscriptions.exceptions.preview.pendingToday", { count: previewData.existingPendingItemsCount }) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:subscriptions.exceptions.preview.protectedCompleted", { count: previewData.existingProtectedCompletedItemsCount }) })
										]
									}),
									previewData.nextEligibleDeliveryDate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-mono text-[11px] text-teal-800",
										children: t("shop:subscriptions.exceptions.preview.nextEligible", {
											date: previewData.nextEligibleDeliveryDate,
											shifts: previewData.nextEligibleDeliveryShifts.map((s) => t(`shop:staff.shifts.${s}`, { defaultValue: s })).join(", ")
										})
									}),
									previewData.overlappingExceptions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-amber-950 space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-semibold flex items-center gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-3.5 w-3.5 text-amber-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.exceptions.preview.overlappingTitle") })]
										}), previewData.overlappingExceptions.map((ov) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px]",
											children: [
												formatExceptionTypeLabel(ov.exceptionType),
												" (",
												ov.startDate,
												" →",
												" ",
												ov.endDateInclusive,
												") · ",
												ov.reason
											]
										}, ov._id))]
									})
								]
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
										className: "min-h-[40px] rounded-xl border border-teal-700 bg-white px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50 cursor-pointer",
										children: previewMutation.isPending ? t("shop:subscriptions.exceptions.modal.calculating") : previewData ? t("shop:subscriptions.exceptions.modal.refreshPreview") : t("shop:subscriptions.exceptions.modal.previewImpact")
									}),
									previewData && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										disabled: saveMutation.isPending,
										className: "min-h-[40px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
										children: saveMutation.isPending ? t("shop:subscriptions.exceptions.modal.saving") : editingException ? t("shop:subscriptions.exceptions.modal.confirmUpdate") : t("shop:subscriptions.exceptions.modal.confirmSave")
									})
								]
							})
						]
					})]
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
							children: t("shop:subscriptions.exceptions.endEarlyModal.title", { type: formatExceptionTypeLabel(endEarlyTarget.exceptionType) })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("shop:subscriptions.exceptions.endEarlyModal.description")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:subscriptions.exceptions.endEarlyModal.newFinalDateLabel")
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
							children: t("shop:subscriptions.exceptions.endEarlyModal.reasonLabel")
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
								children: endEarlyMutation.isPending ? t("shop:subscriptions.exceptions.modal.saving") : t("shop:subscriptions.exceptions.endEarlyModal.confirm")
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
							children: t("shop:subscriptions.exceptions.cancelModal.title", { type: formatExceptionTypeLabel(cancelTarget.exceptionType) })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("shop:subscriptions.exceptions.cancelModal.description")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:subscriptions.exceptions.cancelModal.reasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: cancelReason,
							onChange: (e) => setCancelReason(e.target.value),
							placeholder: t("shop:subscriptions.exceptions.cancelModal.reasonPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: restorePendingToday,
								onChange: (e) => setRestorePendingToday(e.target.checked),
								className: "h-4 w-4 rounded text-teal-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.exceptions.cancelModal.restorePendingLabel") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setCancelTarget(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold cursor-pointer",
								children: t("shop:subscriptions.exceptions.cancelModal.keepException")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: cancelMutation.isPending,
								onClick: () => cancelMutation.mutate(),
								className: "min-h-[40px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer",
								children: cancelMutation.isPending ? t("shop:subscriptions.exceptions.cancelModal.cancelling") : t("shop:subscriptions.exceptions.cancelModal.confirmCancel")
							})]
						})
					]
				})
			}),
			auditTargetId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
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
								children: t("shop:subscriptions.exceptions.auditModal.title")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAuditTargetId(null),
								"aria-label": t("common:actions.close"),
								className: "cursor-pointer text-slate-500",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						auditDetailQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:subscriptions.exceptions.auditModal.loading") }),
						auditDetailQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2.5 text-xs",
							children: auditDetailQuery.data.events.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-slate-500",
								children: t("shop:subscriptions.exceptions.auditModal.empty")
							}) : auditDetailQuery.data.events.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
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
// src/features/shop/CustomerPortalAccessCard.tsx
function PortalStatusLabel({ status }) {
	const { t } = useTranslation("shop");
	if (status === "ACTIVE") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
			className: "h-4 w-4 shrink-0",
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("customers.portalAccess.status.ACTIVE") })]
	});
	if (status === "ACTIVATION_PENDING") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, {
			className: "h-4 w-4 shrink-0",
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("customers.portalAccess.status.ACTIVATION_PENDING") })]
	});
	if (status === "SUSPENDED") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "inline-flex items-center gap-1.5 text-sm font-semibold text-red-700",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, {
			className: "h-4 w-4 shrink-0",
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("customers.portalAccess.status.SUSPENDED") })]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePause, {
			className: "h-4 w-4 shrink-0",
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("customers.portalAccess.status.NOT_ENABLED") })]
	});
}
function CustomerPortalAccessCard({ customer, isReadOnly }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const [errorMessage, setErrorMessage] = (0, import_react.useState)(null);
	const [suspendModalOpen, setSuspendModalOpen] = (0, import_react.useState)(false);
	const [suspendReason, setSuspendReason] = (0, import_react.useState)("");
	const [tempCredentials, setTempCredentials] = (0, import_react.useState)(null);
	const [copied, setCopied] = (0, import_react.useState)(false);
	const accessQuery = useQuery({
		queryKey: ["customer-portal-access", customer._id],
		queryFn: () => customerPortalApi.getAccess(customer._id)
	});
	const invalidateAccess = async () => {
		await queryClient.invalidateQueries({ queryKey: ["customer-portal-access", customer._id] });
	};
	const enableMutation = useMutation({
		mutationFn: () => customerPortalApi.enableAccess(customer._id),
		onSuccess: async (result) => {
			setErrorMessage(null);
			setCopied(false);
			setTempCredentials({
				access: result.access,
				temporaryPassword: result.temporaryPassword,
				isReset: false
			});
			await invalidateAccess();
		},
		onError: (err) => {
			setErrorMessage(err instanceof ApiClientError ? err.message : t("shop:customers.portalAccess.errors.enableFailed"));
		}
	});
	const resetMutation = useMutation({
		mutationFn: () => customerPortalApi.resetPassword(customer._id),
		onSuccess: async (result) => {
			setErrorMessage(null);
			setCopied(false);
			setTempCredentials({
				access: result.access,
				temporaryPassword: result.temporaryPassword,
				isReset: true
			});
			await invalidateAccess();
		},
		onError: (err) => {
			setErrorMessage(err instanceof ApiClientError ? err.message : t("shop:customers.portalAccess.errors.resetFailed"));
		}
	});
	const suspendMutation = useMutation({
		mutationFn: () => customerPortalApi.suspendAccess(customer._id, suspendReason),
		onSuccess: async () => {
			setErrorMessage(null);
			setSuspendModalOpen(false);
			setSuspendReason("");
			await invalidateAccess();
		},
		onError: (err) => {
			setErrorMessage(err instanceof ApiClientError ? err.message : t("shop:customers.portalAccess.errors.suspendFailed"));
		}
	});
	const reactivateMutation = useMutation({
		mutationFn: () => customerPortalApi.reactivateAccess(customer._id),
		onSuccess: async () => {
			setErrorMessage(null);
			await invalidateAccess();
		},
		onError: (err) => {
			setErrorMessage(err instanceof ApiClientError ? err.message : t("shop:customers.portalAccess.errors.reactivateFailed"));
		}
	});
	const access = accessQuery.data;
	const status = access?.portalAccessStatus ?? "NOT_ENABLED";
	const featureEnabled = access?.portalFeatureEnabled ?? false;
	const moduleEligible = access?.portalEligibleByModule ?? true;
	const loginUrl = typeof window !== "undefined" ? `${window.location.origin}/login` : "";
	const shareText = tempCredentials ? t("shop:customers.portalAccess.shareTemplate", {
		shopName: tempCredentials.access.shopName,
		shopCode: tempCredentials.access.shopCode,
		mobile: tempCredentials.access.mobile,
		password: tempCredentials.temporaryPassword,
		loginUrl
	}) : "";
	async function handleCopyInstructions() {
		if (!shareText) return;
		try {
			await navigator.clipboard.writeText(shareText);
			setCopied(true);
			setTimeout(() => setCopied(false), 2500);
		} catch {
			setCopied(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4 lg:col-span-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, {
							className: "h-4 w-4",
							"aria-hidden": "true"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold text-slate-900",
						children: t("shop:customers.portalAccess.title")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-slate-600",
						children: t("shop:customers.portalAccess.subtitle")
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PortalStatusLabel, { status })]
			}),
			access && !featureEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
					className: "h-4 w-4 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.portalAccess.rolloutDisabledNotice") })]
			}),
			access && featureEnabled && !moduleEligible && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
					className: "h-4 w-4 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.portalAccess.moduleIneligibleNotice") })]
			}),
			errorMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2",
				role: "alert",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, {
					className: "h-4 w-4 shrink-0 mt-0.5",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: errorMessage })]
			}),
			accessQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-slate-500",
				children: t("shop:customers.portalAccess.loading")
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
					className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-sm border-t border-slate-100 pt-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs text-slate-500",
							children: t("shop:customers.portalAccess.fields.shopCode")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "mt-0.5 font-mono font-semibold text-slate-900",
							children: access?.shopCode ?? "—"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs text-slate-500",
							children: t("shop:customers.portalAccess.fields.loginMobile")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "mt-0.5 font-mono font-semibold text-slate-900 tabular-nums",
							children: formatMobileDisplay(customer.mobile)
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs text-slate-500",
							children: t("shop:customers.portalAccess.fields.activatedAt")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "mt-0.5 text-slate-800 tabular-nums",
							children: access?.activatedAt ? formatIstDate(access.activatedAt, true) : "—"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs text-slate-500",
							children: t("shop:customers.portalAccess.fields.lastLogin")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
							className: "mt-0.5 text-slate-800 tabular-nums",
							children: access?.lastLoginAt ? formatIstDate(access.lastLoginAt, true) : "—"
						})] })
					]
				}),
				status === "SUSPENDED" && access?.suspendedReason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-red-700",
					children: t("shop:customers.portalAccess.suspendedReasonLabel", { reason: access.suspendedReason })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 pt-1",
					children: [
						status === "NOT_ENABLED" && !isReadOnly && featureEnabled && moduleEligible && customer.status !== "INACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => enableMutation.mutate(),
							disabled: enableMutation.isPending,
							className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: enableMutation.isPending ? t("shop:customers.portalAccess.actions.enabling") : t("shop:customers.portalAccess.actions.enable") })]
						}),
						status !== "NOT_ENABLED" && !isReadOnly && featureEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => resetMutation.mutate(),
							disabled: resetMutation.isPending,
							className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, {
								className: "h-4 w-4 text-teal-700",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: resetMutation.isPending ? t("shop:customers.portalAccess.actions.resetting") : t("shop:customers.portalAccess.actions.resetPassword") })]
						}),
						(status === "ACTIVE" || status === "ACTIVATION_PENDING") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setSuspendModalOpen(true),
							className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePause, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.portalAccess.actions.suspend") })]
						}),
						status === "SUSPENDED" && !isReadOnly && featureEnabled && moduleEligible && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => reactivateMutation.mutate(),
							disabled: reactivateMutation.isPending,
							className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlay, {
								className: "h-4 w-4",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reactivateMutation.isPending ? t("shop:customers.portalAccess.actions.reactivating") : t("shop:customers.portalAccess.actions.reactivate") })]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] text-slate-500",
					children: t("shop:customers.portalAccess.dataPreservedNote")
				})
			] }),
			suspendModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
								className: "text-base font-semibold text-slate-900",
								children: t("shop:customers.portalAccess.suspendModal.title")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSuspendModalOpen(false),
								"aria-label": t("common:actions.close"),
								className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "h-5 w-5",
									"aria-hidden": "true"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: t("shop:customers.portalAccess.suspendModal.description", { name: customer.fullName })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "portal-suspend-reason",
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("shop:customers.portalAccess.suspendModal.reasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "portal-suspend-reason",
							type: "text",
							maxLength: 240,
							value: suspendReason,
							onChange: (e) => setSuspendReason(e.target.value),
							placeholder: t("shop:customers.portalAccess.suspendModal.reasonPlaceholder"),
							className: "min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSuspendModalOpen(false),
								className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => suspendMutation.mutate(),
								disabled: suspendMutation.isPending,
								className: "min-h-[44px] rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60 cursor-pointer",
								children: suspendMutation.isPending ? t("shop:customers.portalAccess.actions.suspending") : t("shop:customers.portalAccess.suspendModal.confirm")
							})]
						})
					]
				})
			}),
			tempCredentials && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
								className: "text-base font-semibold text-slate-900",
								children: tempCredentials.isReset ? t("shop:customers.portalAccess.credentialsModal.resetTitle") : t("shop:customers.portalAccess.credentialsModal.title")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setTempCredentials(null);
									setCopied(false);
								},
								"aria-label": t("common:actions.close"),
								className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "h-5 w-5",
									"aria-hidden": "true"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900",
							children: t("shop:customers.portalAccess.credentialsModal.oneTimeWarning")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: t("shop:customers.portalAccess.fields.shopCode")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 font-mono font-bold text-slate-900",
									children: tempCredentials.access.shopCode
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
									className: "text-xs text-slate-500",
									children: t("shop:customers.portalAccess.fields.loginMobile")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
									className: "mt-0.5 font-mono font-bold text-slate-900 tabular-nums",
									children: tempCredentials.access.mobile
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-xs text-slate-500",
										children: t("shop:customers.portalAccess.credentialsModal.tempPasswordLabel")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-1 font-mono text-base font-bold text-teal-800 bg-white border border-teal-200 rounded-lg px-3 py-2 select-all",
										children: tempCredentials.temporaryPassword
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => void handleCopyInstructions(),
								className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-teal-700 bg-white px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 cursor-pointer",
								children: [copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, {
									className: "h-4 w-4",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copied ? t("shop:customers.portalAccess.credentialsModal.copied") : t("shop:customers.portalAccess.credentialsModal.copyInstructions") })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setTempCredentials(null);
									setCopied(false);
								},
								className: "min-h-[44px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
								children: t("common:actions.done")
							})]
						})
					]
				})
			})
		]
	});
}
// src/features/shop/CustomerMonthlyCalendarPanel.tsx
function getEligibilityStyle(status, t, isQuantityOverride) {
	if (status === "SCHEDULED" && isQuantityOverride) return {
		label: t("shop:subscriptions.calendarPanel.eligibility.QTY_OVERRIDE"),
		textClass: "text-sky-700",
		Icon: SlidersHorizontal
	};
	switch (status) {
		case "SCHEDULED": return {
			label: t("shop:subscriptions.calendarPanel.eligibility.SCHEDULED"),
			textClass: "text-emerald-700",
			Icon: CircleCheck
		};
		case "VACATION_SKIPPED": return {
			label: t("shop:subscriptions.calendarPanel.eligibility.VACATION_SKIPPED"),
			textClass: "text-amber-700",
			Icon: TreePalm
		};
		case "DELIVERY_SKIPPED": return {
			label: t("shop:subscriptions.calendarPanel.eligibility.DELIVERY_SKIPPED"),
			textClass: "text-slate-600",
			Icon: CalendarOff
		};
		case "SHOP_HOLIDAY": return {
			label: t("shop:subscriptions.calendarPanel.eligibility.SHOP_HOLIDAY"),
			textClass: "text-amber-800",
			Icon: CalendarOff
		};
		case "PLANNED_EXTRA": return {
			label: t("shop:subscriptions.calendarPanel.eligibility.PLANNED_EXTRA"),
			textClass: "text-teal-700",
			Icon: Plus
		};
		case "SUBSCRIPTION_PAUSED": return {
			label: t("shop:subscriptions.calendarPanel.eligibility.SUBSCRIPTION_PAUSED"),
			textClass: "text-amber-700",
			Icon: TriangleAlert
		};
		case "SUBSCRIPTION_STOPPED": return {
			label: t("shop:subscriptions.calendarPanel.eligibility.SUBSCRIPTION_STOPPED"),
			textClass: "text-slate-500",
			Icon: CalendarOff
		};
		case "CUSTOMER_INACTIVE": return {
			label: t("shop:subscriptions.calendarPanel.eligibility.CUSTOMER_INACTIVE"),
			textClass: "text-amber-800",
			Icon: TriangleAlert
		};
		case "PRODUCT_UNAVAILABLE": return {
			label: t("shop:subscriptions.calendarPanel.eligibility.PRODUCT_UNAVAILABLE"),
			textClass: "text-red-700",
			Icon: TriangleAlert
		};
		case "RATE_UNAVAILABLE": return {
			label: t("shop:subscriptions.calendarPanel.eligibility.RATE_UNAVAILABLE"),
			textClass: "text-red-700",
			Icon: TriangleAlert
		};
		default: return {
			label: t("shop:subscriptions.calendarPanel.eligibility.NOT_SCHEDULED"),
			textClass: "text-slate-500",
			Icon: CalendarOff
		};
	}
}
function CustomerMonthlyCalendarPanel({ customerId, products }) {
	const { t } = useTranslation(["shop", "common"]);
	const [month, setMonth] = (0, import_react.useState)(getCurrentIstMonth());
	const [productFilter, setProductFilter] = (0, import_react.useState)("");
	const [shiftFilter, setShiftFilter] = (0, import_react.useState)("ALL");
	const [showAllDays, setShowAllDays] = (0, import_react.useState)(false);
	const calendarQuery = useQuery({
		queryKey: [
			"customer-monthly-calendar",
			customerId,
			month,
			productFilter,
			shiftFilter
		],
		queryFn: () => customerSubscriptionApi.getMonthlyCalendar(customerId, {
			month,
			productId: productFilter || void 0,
			shift: shiftFilter
		}),
		enabled: Boolean(customerId) && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
	});
	const data = calendarQuery.data;
	const visibleDays = data ? showAllDays ? data.days : data.days.filter((d) => d.lines.length > 0) : [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarDays, {
						className: "h-4 w-4 text-teal-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold text-slate-900",
						children: t("shop:subscriptions.calendarPanel.title")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-xs text-slate-600",
					children: t("shop:subscriptions.calendarPanel.subtitle")
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "month",
							"aria-label": t("shop:subscriptions.calendarPanel.monthAria"),
							value: month,
							onChange: (e) => setMonth(e.target.value),
							className: "min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 font-mono text-xs bg-white"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							"aria-label": t("shop:subscriptions.calendarPanel.productAria"),
							value: productFilter,
							onChange: (e) => setProductFilter(e.target.value),
							className: "min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: t("shop:subscriptions.calendarPanel.allProducts")
							}), products.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: p._id,
								children: p.name
							}, p._id))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							"aria-label": t("shop:subscriptions.calendarPanel.shiftAria"),
							value: shiftFilter,
							onChange: (e) => setShiftFilter(e.target.value),
							className: "min-h-[40px] rounded-xl border border-slate-300 px-3 py-1.5 text-xs bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ALL",
									children: t("shop:subscriptions.calendarPanel.allShifts")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "MORNING",
									children: t("shop:staff.shifts.MORNING")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "EVENING",
									children: t("shop:staff.shifts.EVENING")
								})
							]
						})
					]
				})]
			}),
			calendarQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:subscriptions.calendarPanel.loading") }),
			calendarQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
				children: calendarQuery.error instanceof Error ? calendarQuery.error.message : t("shop:subscriptions.calendarPanel.loadError")
			}),
			data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl bg-slate-50 p-4 border border-slate-200/70",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] font-medium text-slate-500",
								children: [
									data.label,
									" (",
									data.month,
									")"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums",
								children: formatPaiseToInr(data.estimatedMonthlyChargesPaise)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-[11px] text-slate-500",
								children: t("shop:subscriptions.calendarPanel.recurringEstimateNote")
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-medium text-slate-500",
								children: t("shop:subscriptions.calendarPanel.scheduledDeliveries")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 font-mono text-xl font-bold text-teal-700 tabular-nums",
								children: data.scheduledOccurrencesCount
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-[11px] text-slate-500",
								children: t("shop:subscriptions.calendarPanel.calendarDays", { count: data.daysInMonth })
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-medium text-slate-500",
								children: t("shop:subscriptions.calendarPanel.missingRateOccurrences")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `mt-1 font-mono text-xl font-bold tabular-nums ${data.missingRateOccurrencesCount > 0 ? "text-red-700" : "text-slate-700"}`,
								children: data.missingRateOccurrencesCount
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-[11px] text-slate-500",
								children: data.hasMissingRates ? t("shop:subscriptions.calendarPanel.excludeUnpriced") : t("shop:subscriptions.calendarPanel.allPriced")
							})
						] })
					]
				}),
				data.warnings.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-1 text-xs text-amber-950",
					children: data.warnings.map((w, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: w })]
					}, idx))
				}),
				data.breakdownByUnit && data.breakdownByUnit.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2 text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold text-slate-800",
						children: t("shop:subscriptions.calendarPanel.adjustmentsTitle")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-1.5",
						children: data.breakdownByUnit.map((bu) => {
							const du = bu.baseUnit === "ML" ? "LITRE" : bu.baseUnit === "GRAM" ? "KG" : bu.baseUnit;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-slate-700",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										t("shop:subscriptions.calendarPanel.breakdown.recurring"),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: formatQuantityWithUnit(bu.originalRecurringQuantityBase, bu.baseUnit, du) })
									] }),
									bu.vacationReductionBase > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-amber-800",
										children: [
											t("shop:subscriptions.calendarPanel.breakdown.vacation"),
											" ",
											formatQuantityWithUnit(bu.vacationReductionBase, bu.baseUnit, du)
										]
									}),
									bu.skipReductionBase > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-slate-600",
										children: [
											t("shop:subscriptions.calendarPanel.breakdown.skips"),
											" ",
											formatQuantityWithUnit(bu.skipReductionBase, bu.baseUnit, du)
										]
									}),
									bu.holidayReductionBase > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-amber-900",
										children: [
											t("shop:subscriptions.calendarPanel.breakdown.holidays"),
											" ",
											formatQuantityWithUnit(bu.holidayReductionBase, bu.baseUnit, du)
										]
									}),
									bu.overrideDeltaBase !== 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-sky-800",
										children: [
											bu.overrideDeltaBase > 0 ? t("shop:subscriptions.calendarPanel.breakdown.plusOverride") : t("shop:subscriptions.calendarPanel.breakdown.minusOverride"),
											" ",
											formatQuantityWithUnit(Math.abs(bu.overrideDeltaBase), bu.baseUnit, du)
										]
									}),
									bu.plannedExtraQuantityBase > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-teal-800",
										children: [
											t("shop:subscriptions.calendarPanel.breakdown.plannedExtra"),
											" ",
											formatQuantityWithUnit(bu.plannedExtraQuantityBase, bu.baseUnit, du)
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-bold text-slate-900",
										children: [
											t("shop:subscriptions.calendarPanel.breakdown.finalExpected"),
											" ",
											formatQuantityWithUnit(bu.finalExpectedQuantityBase, bu.baseUnit, du)
										]
									})
								]
							}, bu.baseUnit);
						})
					})]
				}),
				data.totalsByProduct.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto rounded-xl border border-slate-200",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "min-w-full divide-y divide-slate-200 text-left text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "bg-slate-50 text-slate-600",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3.5 py-2.5 font-semibold",
									children: t("shop:subscriptions.calendarPanel.totalsTable.product")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3.5 py-2.5 font-semibold",
									children: t("shop:subscriptions.calendarPanel.totalsTable.deliveries")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3.5 py-2.5 font-semibold",
									children: t("shop:subscriptions.calendarPanel.totalsTable.expectedQty")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3.5 py-2.5 font-semibold text-right",
									children: t("shop:subscriptions.calendarPanel.totalsTable.estimatedCharges")
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-100",
							children: data.totalsByProduct.map((pt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "px-3.5 py-2.5 font-medium text-slate-900",
									children: [
										pt.productName,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-[11px] text-slate-500",
											children: [
												"(",
												pt.productCode,
												")"
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "px-3.5 py-2.5 font-mono tabular-nums text-slate-700",
									children: [pt.scheduledDeliveries, pt.missingRateDeliveries > 0 ? t("shop:subscriptions.calendarPanel.totalsTable.unpricedCount", { count: pt.missingRateDeliveries }) : ""]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3.5 py-2.5 font-mono tabular-nums text-slate-800",
									children: formatQuantityWithUnit(pt.totalExpectedQuantityBase, pt.baseUnit, pt.displayUnit)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3.5 py-2.5 font-mono font-semibold tabular-nums text-right text-slate-900",
									children: formatPaiseToInr(pt.estimatedAmountPaise)
								})
							] }, pt.productId))
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-slate-600",
						children: t("shop:subscriptions.calendarPanel.showingDays", {
							visible: visibleDays.length,
							total: data.days.length
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setShowAllDays((prev) => !prev),
						className: "font-semibold text-teal-700 hover:underline cursor-pointer",
						children: showAllDays ? t("shop:subscriptions.calendarPanel.showActiveOnly") : t("shop:subscriptions.calendarPanel.showAllDays")
					})]
				}),
				visibleDays.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "rounded-xl border border-slate-200 p-4 text-center text-xs text-slate-500",
					children: t("shop:subscriptions.calendarPanel.emptyMonth", { month: data.month })
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden md:block overflow-x-auto rounded-xl border border-slate-200",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "min-w-full divide-y divide-slate-200 text-left text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "bg-slate-50 text-slate-600",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3.5 py-2.5 font-semibold",
									children: t("shop:subscriptions.calendarPanel.table.date")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3.5 py-2.5 font-semibold",
									children: t("shop:subscriptions.calendarPanel.table.product")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3.5 py-2.5 font-semibold",
									children: t("shop:subscriptions.calendarPanel.table.shift")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3.5 py-2.5 font-semibold",
									children: t("shop:subscriptions.calendarPanel.table.expectedQty")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3.5 py-2.5 font-semibold",
									children: t("shop:subscriptions.calendarPanel.table.rate")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3.5 py-2.5 font-semibold",
									children: t("shop:subscriptions.calendarPanel.table.status")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3.5 py-2.5 font-semibold text-right",
									children: t("shop:subscriptions.calendarPanel.table.estimatedAmount")
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-100",
							children: visibleDays.flatMap((day) => day.lines.length === 0 ? [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "text-slate-400",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "px-3.5 py-2 font-mono tabular-nums",
									children: [
										day.date,
										" ·",
										" ",
										t(`common:weekdaysShort.${day.weekday.slice(0, 3)}`)
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									colSpan: 6,
									className: "px-3.5 py-2",
									children: t("shop:subscriptions.calendarPanel.table.noLines")
								})]
							}, day.date)] : day.lines.map((line, idx) => {
								const statusMeta = getEligibilityStyle(line.eligibilityStatus, t, line.isQuantityOverride);
								const StatusIcon = statusMeta.Icon;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-slate-50/70",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-3.5 py-2 font-mono tabular-nums text-slate-800 whitespace-nowrap",
											children: [
												day.date,
												" ·",
												" ",
												t(`common:weekdaysShort.${day.weekday.slice(0, 3)}`)
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-3.5 py-2 font-medium text-slate-900",
											children: [line.productName, line.isPlannedExtra && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "ml-1.5 text-[10px] font-semibold text-teal-700",
												children: t("shop:subscriptions.calendarPanel.table.plannedExtraTag")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3.5 py-2 text-slate-700",
											children: t(`shop:staff.shifts.${line.deliveryShift}`, { defaultValue: line.deliveryShift })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3.5 py-2 font-mono tabular-nums text-slate-800",
											children: line.isQuantityOverride && line.regularQuantityBase !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-400 line-through mr-1",
												children: formatQuantityWithUnit(line.regularQuantityBase, line.baseUnit, line.displayUnit)
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-sky-800",
												children: formatQuantityWithUnit(line.expectedQuantityBase, line.baseUnit, line.displayUnit)
											})] }) : line.expectedQuantityBase > 0 ? formatQuantityWithUnit(line.expectedQuantityBase, line.baseUnit, line.displayUnit) : "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3.5 py-2 font-mono tabular-nums text-slate-700",
											children: line.pricePaise !== null ? formatRatePerUnit(line.pricePaise, line.baseUnit) : "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: `px-3.5 py-2 font-semibold ${statusMeta.textClass}`,
											title: line.eligibilityDetail,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 whitespace-nowrap",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusIcon, {
													className: "h-3.5 w-3.5 shrink-0",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: statusMeta.label })]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3.5 py-2 font-mono font-semibold tabular-nums text-right text-slate-900",
											children: line.estimatedAmountPaise !== null ? formatPaiseToInr(line.estimatedAmountPaise) : "—"
										})
									]
								}, `${day.date}-${line.subscriptionId}-${idx}`);
							}))
						})]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2.5 md:hidden",
					children: visibleDays.map((day) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-slate-200 p-3 text-xs space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-mono font-semibold text-slate-900",
							children: [
								day.date,
								" ·",
								" ",
								t(`common:weekdaysShort.${day.weekday.slice(0, 3)}`)
							]
						}), day.lines.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-slate-400",
							children: t("shop:subscriptions.calendarPanel.table.noLinesMobile")
						}) : day.lines.map((line, idx) => {
							const statusMeta = getEligibilityStyle(line.eligibilityStatus, t, line.isQuantityOverride);
							const StatusIcon = statusMeta.Icon;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2 border-t border-slate-100 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-semibold text-slate-900",
									children: [
										line.productName,
										" ·",
										" ",
										t(`shop:staff.shifts.${line.deliveryShift}`, { defaultValue: line.deliveryShift }),
										line.isPlannedExtra ? t("shop:subscriptions.calendarPanel.table.plannedExtraMobile") : ""
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-slate-600 tabular-nums flex flex-wrap items-center gap-1.5",
									children: [
										line.isQuantityOverride && line.regularQuantityBase !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-sky-800",
											children: [
												t("shop:subscriptions.calendarPanel.table.regularPrefix"),
												" ",
												formatQuantityWithUnit(line.regularQuantityBase, line.baseUnit, line.displayUnit),
												" ",
												"→",
												" ",
												formatQuantityWithUnit(line.expectedQuantityBase, line.baseUnit, line.displayUnit)
											]
										}) : line.expectedQuantityBase > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatQuantityWithUnit(line.expectedQuantityBase, line.baseUnit, line.displayUnit) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "0" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `inline-flex items-center gap-1 font-semibold ${statusMeta.textClass}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusIcon, {
												className: "h-3 w-3 shrink-0",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: statusMeta.label })]
										})
									]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-mono font-semibold text-slate-900 tabular-nums",
									children: line.estimatedAmountPaise !== null ? formatPaiseToInr(line.estimatedAmountPaise) : "—"
								})]
							}, `${line.subscriptionId}-${idx}`);
						})]
					}, day.date))
				})] })
			] })
		]
	});
}
// src/features/shop/SubscriptionHistoryModal.tsx
function SubscriptionHistoryModal({ subscription, onClose }) {
	const { t } = useTranslation(["shop", "common"]);
	const historyQuery = useQuery({
		queryKey: ["subscription-history", subscription._id],
		queryFn: () => customerSubscriptionApi.getHistory(subscription._id)
	});
	const product = subscription.product;
	const revisions = historyQuery.data?.revisions ?? [];
	const auditLogs = historyQuery.data?.auditLogs ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "sub-history-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, {
						className: "h-5 w-5 text-teal-700",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "sub-history-title",
						className: "text-base font-semibold text-slate-900",
						children: t("shop:subscriptions.historyModal.title", { code: subscription.subscriptionCode })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("shop:subscriptions.historyModal.subtitle", { product: product?.name ?? t("shop:subscriptions.overview.fallbacks.product") })
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": t("common:actions.close"),
					className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-5 space-y-5",
				children: [
					historyQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:subscriptions.historyModal.loading") }),
					historyQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
						children: historyQuery.error instanceof Error ? historyQuery.error.message : t("shop:subscriptions.historyModal.loadError")
					}),
					historyQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-xs font-semibold uppercase tracking-wide text-slate-500",
							children: t("shop:subscriptions.historyModal.revisionsTitle", { count: revisions.length })
						}), revisions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: t("shop:subscriptions.historyModal.noRevisions")
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2.5",
							children: revisions.map((rev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-slate-200 p-3.5 text-xs space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-bold text-slate-900",
											children: t("shop:subscriptions.historyModal.revisionNum", {
												num: rev.revisionNumber,
												status: t(`common:status.${rev.lifecycleStatus}`, { defaultValue: rev.lifecycleStatus })
											})
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono text-[11px] text-slate-600 tabular-nums",
											children: [
												rev.effectiveFromDate,
												" →",
												" ",
												rev.effectiveToDateExclusive ? t("shop:subscriptions.historyModal.beforeDate", { date: rev.effectiveToDateExclusive }) : t("shop:subscriptions.historyModal.ongoing")
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-800",
										children: [
											product ? formatQuantityWithUnit(rev.quantityBase, product.baseUnit, product.displayUnit) : t("shop:subscriptions.historyModal.baseQuantityFallback", { qty: rev.quantityBase }),
											" ",
											"·",
											" ",
											formatFrequencyLabel(rev.frequency, rev.selectedWeekdays, rev.intervalDays),
											" ",
											"·",
											" ",
											t(`shop:staff.shifts.${rev.deliveryShift}`, { defaultValue: rev.deliveryShift })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-600",
										children: [
											t("shop:subscriptions.historyModal.pricingPrefix"),
											" ",
											rev.pricingMode === "CUSTOMER_FIXED_RATE" && rev.fixedPricePaise && product ? t("shop:subscriptions.historyModal.customerFixed", { rate: formatRatePerUnit(rev.fixedPricePaise, product.baseUnit) }) : t("shop:subscriptions.historyModal.standardRate")
										]
									}),
									rev.changeReason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-500",
										children: t("shop:subscriptions.historyModal.reasonPrefix", { reason: rev.changeReason })
									})
								]
							}, rev._id))
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-xs font-semibold uppercase tracking-wide text-slate-500",
							children: t("shop:subscriptions.historyModal.auditTitle", { count: auditLogs.length })
						}), auditLogs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: t("shop:subscriptions.historyModal.noAudit")
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-slate-100 rounded-xl border border-slate-200",
							children: auditLogs.map((log) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-900",
									children: log.action
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-slate-500",
									children: typeof log.safeMetadata?.reason === "string" ? log.safeMetadata.reason : typeof log.safeMetadata?.changeReason === "string" ? log.safeMetadata.changeReason : log.entityType
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-[11px] text-slate-500 tabular-nums",
									children: formatIstDate(log.createdAt, true)
								})]
							}, log._id))
						})]
					})] })
				]
			})]
		})
	});
}
// src/features/shop/TemporaryFulfilmentModal.tsx
function TemporaryFulfilmentModal({ customer, subscriptions, initialSubscription, onClose }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const todayIst = getTodayIstIsoDate();
	const [scopeType, setScopeType] = (0, import_react.useState)(initialSubscription ? "SPECIFIC_SUBSCRIPTION" : "ALL_CUSTOMER_SUBSCRIPTIONS");
	const [subscriptionId, setSubscriptionId] = (0, import_react.useState)(initialSubscription?._id ?? subscriptions[0]?._id ?? "");
	const [targetMode, setTargetMode] = (0, import_react.useState)(initialSubscription?.fulfilmentMode === "STORE_PICKUP" ? "HOME_DELIVERY" : "STORE_PICKUP");
	const [applicableShift, setApplicableShift] = (0, import_react.useState)(initialSubscription?.deliveryShift ?? "ALL_SHIFTS");
	const [startDate, setStartDate] = (0, import_react.useState)(todayIst);
	const [endDateInclusive, setEndDateInclusive] = (0, import_react.useState)(todayIst);
	const [reason, setReason] = (0, import_react.useState)("");
	const [notes, setNotes] = (0, import_react.useState)("");
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const overridesQuery = useQuery({
		queryKey: ["customer-fulfilment-overrides", customer._id],
		queryFn: () => operationsApi.listCustomerExceptions(customer._id, {
			exceptionType: "FULFILMENT_OVERRIDE",
			status: "SCHEDULED"
		})
	});
	const createMutation = useMutation({
		mutationFn: () => operationsApi.createCustomerDeliveryException(customer._id, {
			exceptionType: "FULFILMENT_OVERRIDE",
			scopeType,
			customerSubscriptionId: scopeType === "SPECIFIC_SUBSCRIPTION" ? subscriptionId || null : null,
			startDate,
			endDateInclusive: endDateInclusive || startDate,
			applicableShift,
			overrideFulfilmentMode: targetMode,
			reason: reason.trim(),
			notes: notes.trim() || null,
			operationId: createOperationId()
		}),
		onSuccess: async () => {
			setErrorMsg(null);
			setReason("");
			setNotes("");
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customer-fulfilment-overrides", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-subscriptions", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-exceptions", customer._id] })
			]);
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("shop:subscriptions.fulfilment.tempErrorFallback"));
		}
	});
	const cancelMutation = useMutation({
		mutationFn: (params) => operationsApi.cancelCustomerDeliveryException(params.id, {
			reason: t("shop:subscriptions.fulfilment.tempCancelReason"),
			expectedVersion: params.version
		}),
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: ["customer-fulfilment-overrides", customer._id] });
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("shop:subscriptions.fulfilment.tempCancelError"));
		}
	});
	const handleSubmit = (e) => {
		e.preventDefault();
		setErrorMsg(null);
		if (reason.trim().length < 2) {
			setErrorMsg(t("shop:subscriptions.fulfilment.tempReasonRequired"));
			return;
		}
		if (endDateInclusive && endDateInclusive < startDate) {
			setErrorMsg(t("shop:subscriptions.fulfilment.tempDateRangeError"));
			return;
		}
		if (scopeType === "SPECIFIC_SUBSCRIPTION" && !subscriptionId) {
			setErrorMsg(t("shop:subscriptions.fulfilment.tempSubscriptionRequired"));
			return;
		}
		createMutation.mutate();
	};
	const activeOverrides = overridesQuery.data?.items ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "temp-fulfilment-modal-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, {
							className: "mt-0.5 h-5 w-5 shrink-0 text-teal-700",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							id: "temp-fulfilment-modal-title",
							className: "text-base font-semibold text-slate-900",
							children: t("shop:subscriptions.fulfilment.tempModalTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-0.5 text-xs text-slate-600",
							children: [
								customer.fullName,
								" —",
								" ",
								t("shop:subscriptions.fulfilment.tempModalSubtitle")
							]
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": t("common:actions.close"),
						className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "h-4 w-4",
							"aria-hidden": "true"
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "space-y-4 px-5 py-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "mb-1.5 block text-xs font-semibold text-slate-700",
								children: t("shop:subscriptions.fulfilment.tempSwitchToLabel")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 gap-2",
								children: ["STORE_PICKUP", "HOME_DELIVERY"].map((mode) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setTargetMode(mode),
									className: `min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${targetMode === mode ? "border-teal-700 bg-teal-50 text-teal-900" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`,
									children: mode === "STORE_PICKUP" ? t("shop:subscriptions.fulfilment.modeStorePickup") : t("shop:subscriptions.fulfilment.modeHomeDelivery")
								}, mode))
							}),
							targetMode === "HOME_DELIVERY" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 text-[11px] text-slate-600",
								children: t("shop:subscriptions.fulfilment.tempHomeReadinessHint")
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "temp-fulfilment-scope",
								className: "mb-1 block text-xs font-semibold text-slate-700",
								children: t("shop:subscriptions.fulfilment.tempScopeLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								id: "temp-fulfilment-scope",
								value: scopeType,
								onChange: (e) => setScopeType(e.target.value),
								className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ALL_CUSTOMER_SUBSCRIPTIONS",
									children: t("shop:subscriptions.fulfilment.tempScopeAll")
								}), subscriptions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "SPECIFIC_SUBSCRIPTION",
									children: t("shop:subscriptions.fulfilment.tempScopeOne")
								})]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "temp-fulfilment-shift",
								className: "mb-1 block text-xs font-semibold text-slate-700",
								children: t("shop:subscriptions.fulfilment.tempShiftLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								id: "temp-fulfilment-shift",
								value: applicableShift,
								onChange: (e) => setApplicableShift(e.target.value),
								className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL_SHIFTS",
										children: t("shop:subscriptions.fulfilment.shiftAll")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "MORNING",
										children: t("shop:subscriptions.fulfilment.shiftMorning")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "EVENING",
										children: t("shop:subscriptions.fulfilment.shiftEvening")
									})
								]
							})] })]
						}),
						scopeType === "SPECIFIC_SUBSCRIPTION" && subscriptions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "temp-fulfilment-sub",
							className: "mb-1 block text-xs font-semibold text-slate-700",
							children: t("shop:subscriptions.fulfilment.tempSubscriptionLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							id: "temp-fulfilment-sub",
							value: subscriptionId,
							onChange: (e) => setSubscriptionId(e.target.value),
							className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900",
							children: subscriptions.map((sub) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: sub._id,
								children: [
									sub.product?.name ?? sub.subscriptionCode,
									" (",
									sub.deliveryShift,
									")"
								]
							}, sub._id))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "temp-fulfilment-start",
								className: "mb-1 block text-xs font-semibold text-slate-700",
								children: t("shop:subscriptions.fulfilment.tempStartDate")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "temp-fulfilment-start",
								type: "date",
								min: todayIst,
								value: startDate,
								onChange: (e) => {
									setStartDate(e.target.value);
									if (endDateInclusive < e.target.value) setEndDateInclusive(e.target.value);
								},
								required: true,
								className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "temp-fulfilment-end",
								className: "mb-1 block text-xs font-semibold text-slate-700",
								children: t("shop:subscriptions.fulfilment.tempEndDate")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "temp-fulfilment-end",
								type: "date",
								min: startDate || todayIst,
								value: endDateInclusive,
								onChange: (e) => setEndDateInclusive(e.target.value),
								required: true,
								className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "temp-fulfilment-reason",
							className: "mb-1 block text-xs font-semibold text-slate-700",
							children: t("shop:subscriptions.fulfilment.tempReasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "temp-fulfilment-reason",
							type: "text",
							maxLength: 240,
							required: true,
							value: reason,
							onChange: (e) => setReason(e.target.value),
							placeholder: t("shop:subscriptions.fulfilment.tempReasonPlaceholder"),
							className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "temp-fulfilment-notes",
							className: "mb-1 block text-xs font-semibold text-slate-700",
							children: t("shop:subscriptions.fulfilment.tempNotesLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "temp-fulfilment-notes",
							type: "text",
							maxLength: 500,
							value: notes,
							onChange: (e) => setNotes(e.target.value),
							className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
						})] }),
						errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							role: "alert",
							className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
							children: errorMsg
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-500",
							children: t("shop:subscriptions.fulfilment.tempAutoResumeNote")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 border-t border-slate-100 pt-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: onClose,
								className: "min-h-[42px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
								children: t("common:actions.close")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: createMutation.isPending,
								className: "min-h-[42px] rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer",
								children: createMutation.isPending ? t("shop:subscriptions.fulfilment.tempSaving") : t("shop:subscriptions.fulfilment.tempSaveButton")
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-t border-slate-200 bg-slate-50/70 px-5 py-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-800",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, {
							className: "h-3.5 w-3.5 text-slate-500",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.fulfilment.tempActiveListTitle") })]
					}), overridesQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("common:loading")
					}) : activeOverrides.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("shop:subscriptions.fulfilment.tempActiveListEmpty")
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white",
						children: activeOverrides.map((ov) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-start justify-between gap-3 px-3 py-2.5 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-semibold text-slate-900",
									children: [
										ov.overrideFulfilmentMode === "STORE_PICKUP" ? t("shop:subscriptions.fulfilment.modeStorePickup") : t("shop:subscriptions.fulfilment.modeHomeDelivery"),
										" · ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-normal text-slate-600 tabular-nums",
											children: ov.startDate === ov.endDateInclusive ? ov.startDate : `${ov.startDate} → ${ov.endDateInclusive}`
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-0.5 text-[11px] text-slate-600",
									children: [
										ov.applicableShift,
										" · ",
										ov.reason
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: cancelMutation.isPending,
								onClick: () => cancelMutation.mutate({
									id: ov._id,
									version: ov.version ?? 1
								}),
								className: "inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
									className: "h-3.5 w-3.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.cancel") })]
							})]
						}, ov._id))
					})]
				})
			]
		})
	});
}
// src/features/shop/CustomerSubscriptionsTab.tsx
function CustomerSubscriptionsTab({ customer, isReadOnly }) {
	const { t } = useTranslation(["shop", "common"]);
	const queryClient = useQueryClient();
	const currentMonth = getCurrentIstMonth();
	const todayIst = getTodayIstIsoDate();
	const [addOpen, setAddOpen] = (0, import_react.useState)(false);
	const [editSub, setEditSub] = (0, import_react.useState)(null);
	const [historySub, setHistorySub] = (0, import_react.useState)(null);
	const [tempSwitchState, setTempSwitchState] = (0, import_react.useState)({
		open: false,
		subscription: null
	});
	const [statusAction, setStatusAction] = (0, import_react.useState)(null);
	const [actionEffectiveDate, setActionEffectiveDate] = (0, import_react.useState)(todayIst);
	const [actionReason, setActionReason] = (0, import_react.useState)("");
	const [actionError, setActionError] = (0, import_react.useState)(null);
	const subsQuery = useQuery({
		queryKey: [
			"customer-subscriptions",
			customer._id,
			currentMonth
		],
		queryFn: () => customerSubscriptionApi.listForCustomer(customer._id, currentMonth)
	});
	const productsQuery = useQuery({
		queryKey: ["products", "all-for-subscriptions"],
		queryFn: async () => {
			const firstPage = await productApi.list({
				status: "ALL",
				page: 1,
				limit: 100
			});
			const allItems = [...firstPage.items];
			const totalPages = Math.min(firstPage.pagination.totalPages ?? 1, 5);
			for (let page = 2; page <= totalPages; page += 1) {
				const nextPage = await productApi.list({
					status: "ALL",
					page,
					limit: 100
				});
				allItems.push(...nextPage.items);
			}
			return {
				items: Array.from(new Map(allItems.map((item) => [item._id, item])).values()),
				pagination: firstPage.pagination
			};
		}
	});
	const statusMutation = useMutation({
		mutationFn: () => {
			if (!statusAction) throw new Error(t("shop:subscriptions.tab.statusModal.noActionSelected"));
			return customerSubscriptionApi.updateStatus(statusAction.subscription._id, {
				status: statusAction.nextStatus,
				effectiveDate: actionEffectiveDate,
				reason: actionReason.trim() || void 0,
				expectedVersion: statusAction.subscription.version
			});
		},
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customer-detail", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-subscriptions", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-monthly-calendar", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["shop-subscriptions-overview"] }),
				queryClient.invalidateQueries({ queryKey: ["products"] }),
				queryClient.invalidateQueries({ queryKey: ["daily-requirements"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-deliveries"] })
			]);
			setStatusAction(null);
			setActionError(null);
		},
		onError: (err) => {
			setActionError(err instanceof ApiClientError ? err.message : t("shop:subscriptions.tab.statusModal.updateError"));
		}
	});
	const openStatusAction = (subscription, nextStatus) => {
		setStatusAction({
			subscription,
			nextStatus
		});
		setActionEffectiveDate(todayIst);
		setActionReason(nextStatus === "PAUSED" ? t("shop:subscriptions.tab.statusModal.defaultReasonPaused") : nextStatus === "STOPPED" ? t("shop:subscriptions.tab.statusModal.defaultReasonStopped") : t("shop:subscriptions.tab.statusModal.defaultReasonResumed"));
		setActionError(null);
	};
	const handleStatusSubmit = (e) => {
		e.preventDefault();
		setActionError(null);
		statusMutation.mutate();
	};
	const items = subsQuery.data?.items ?? [];
	const products = productsQuery.data?.items ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-base font-semibold text-slate-900",
					children: t("shop:subscriptions.tab.headerTitle")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-xs text-slate-600",
					children: t("shop:subscriptions.tab.headerSubtitle")
				})] }), !isReadOnly && customer.status !== "INACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setTempSwitchState({
							open: true,
							subscription: null
						}),
						className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, {
							className: "h-4 w-4",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.fulfilment.tempSwitchButton") })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setAddOpen(true),
						className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
							className: "h-4 w-4",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.tab.addSubscription") })]
					})]
				})]
			}),
			customer.status !== "ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-2.5 text-xs text-amber-950",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 text-amber-700 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					t("shop:subscriptions.tab.customerStatusPrefix"),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t(`common:status.${customer.status}`, { defaultValue: customer.status }) }),
					".",
					customer.status === "PAUSED" ? t("shop:subscriptions.tab.pausedNotice") : t("shop:subscriptions.tab.inactiveNotice")
				] })]
			}),
			subsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:subscriptions.tab.loading") }),
			subsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800",
				children: subsQuery.error instanceof Error ? subsQuery.error.message : t("shop:subscriptions.tab.loadError")
			}),
			subsQuery.data && items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				title: t("shop:subscriptions.tab.emptyTitle"),
				description: t("shop:subscriptions.tab.emptyDescription"),
				action: !isReadOnly && customer.status !== "INACTIVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setAddOpen(true),
					className: "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.tab.addFirstSubscription") })]
				}) : void 0
			}),
			items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 gap-4 md:grid-cols-2",
				children: items.map((sub) => {
					const rev = sub.currentRevision;
					const prod = sub.product;
					const isStopped = sub.status === "STOPPED";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-mono text-xs text-slate-500",
									children: [
										sub.subscriptionCode,
										" ·",
										" ",
										t(`shop:staff.shifts.${sub.deliveryShift}`, { defaultValue: sub.deliveryShift })
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
									className: "mt-0.5 text-base font-bold text-slate-900",
									children: prod?.name ?? t("shop:subscriptions.overview.fallbacks.product")
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: sub.status })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
								className: "grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-slate-500",
										children: t("shop:subscriptions.tab.card.quantity")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-0.5 font-mono font-semibold text-slate-900 tabular-nums",
										children: rev && prod ? formatQuantityWithUnit(rev.quantityBase, prod.baseUnit, prod.displayUnit) : "—"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
										className: "text-slate-500",
										children: t("shop:subscriptions.tab.card.frequency")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
										className: "mt-0.5 font-medium text-slate-900",
										children: rev ? formatFrequencyLabel(rev.frequency, rev.selectedWeekdays, rev.intervalDays) : "—"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-500",
											children: t("shop:subscriptions.tab.card.applicableRate")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "mt-0.5 font-mono font-semibold text-slate-900 tabular-nums",
											children: sub.effectiveRate && prod ? formatRatePerUnit(sub.effectiveRate.pricePaise, prod.baseUnit) : t("shop:subscriptions.tab.card.rateNotSet")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "text-[11px] text-slate-500",
											children: rev?.pricingMode === "CUSTOMER_FIXED_RATE" ? t("shop:subscriptions.tab.card.customerFixed") : t("shop:subscriptions.tab.card.standardRate")
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
											className: "text-slate-500",
											children: t("shop:subscriptions.tab.card.estLabel", { month: sub.monthEstimate?.month ?? currentMonth })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
											className: "mt-0.5 font-mono font-bold text-teal-700 tabular-nums",
											children: sub.monthEstimate?.estimatedMonthlyChargesPaise !== null && sub.monthEstimate?.estimatedMonthlyChargesPaise !== void 0 ? formatPaiseToInr(sub.monthEstimate.estimatedMonthlyChargesPaise) : "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
											className: "text-[11px] text-slate-500 tabular-nums",
											children: [t("shop:subscriptions.tab.card.daysCount", { count: sub.monthEstimate?.scheduledDeliveries ?? 0 }), prod && sub.monthEstimate ? ` · ${formatQuantityWithUnit(sub.monthEstimate.totalExpectedQuantityBase, prod.baseUnit, prod.displayUnit)}` : ""]
										})
									] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-slate-500 font-mono",
								children: [t("shop:subscriptions.tab.card.startedLabel", { date: sub.initialStartDate ?? rev?.effectiveFromDate ?? "—" }), rev ? t("shop:subscriptions.tab.card.revFrom", {
									num: rev.revisionNumber,
									date: rev.effectiveFromDate
								}) : ""]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setHistorySub(sub),
									className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.tab.actions.history") })]
								}), !isReadOnly && !isStopped && customer.status !== "INACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setEditSub(sub),
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.tab.actions.edit") })]
									}),
									sub.status === "ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setTempSwitchState({
											open: true,
											subscription: sub
										}),
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.fulfilment.tempSwitchShort") })]
									}),
									sub.status === "ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openStatusAction(sub, "PAUSED"),
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePause, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.tab.actions.pause") })]
									}),
									sub.status === "PAUSED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openStatusAction(sub, "ACTIVE"),
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlay, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.tab.actions.resume") })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openStatusAction(sub, "STOPPED"),
										className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleStop, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:subscriptions.tab.actions.stop") })]
									})
								] })]
							})
						]
					}, sub._id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerMonthlyCalendarPanel, {
				customerId: customer._id,
				products
			}),
			tempSwitchState.open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TemporaryFulfilmentModal, {
				customer,
				subscriptions: subsQuery.data?.items ?? [],
				initialSubscription: tempSwitchState.subscription,
				onClose: () => setTempSwitchState({
					open: false,
					subscription: null
				})
			}),
			addOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SubscriptionFormModal, {
				customerId: customer._id,
				customerName: customer.fullName,
				customerPreferredShift: customer.preferredShift,
				products,
				productsLoading: productsQuery.isLoading,
				productsError: productsQuery.isError ? productsQuery.error instanceof Error ? productsQuery.error.message : t("shop:subscriptions.tab.productsLoadError") : null,
				onRetryProducts: () => {
					productsQuery.refetch();
				},
				onClose: () => setAddOpen(false)
			}),
			editSub && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SubscriptionFormModal, {
				customerId: customer._id,
				customerName: customer.fullName,
				customerPreferredShift: customer.preferredShift,
				products,
				productsLoading: productsQuery.isLoading,
				productsError: productsQuery.isError ? productsQuery.error instanceof Error ? productsQuery.error.message : t("shop:subscriptions.tab.productsLoadError") : null,
				onRetryProducts: () => {
					productsQuery.refetch();
				},
				subscription: editSub,
				onClose: () => setEditSub(null)
			}),
			historySub && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SubscriptionHistoryModal, {
				subscription: historySub,
				onClose: () => setHistorySub(null)
			}),
			statusAction && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "sub-status-title",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between border-b border-slate-200 px-5 py-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "sub-status-title",
							className: "text-base font-semibold text-slate-900",
							children: statusAction.nextStatus === "PAUSED" ? t("shop:subscriptions.tab.statusModal.pauseTitle") : statusAction.nextStatus === "STOPPED" ? t("shop:subscriptions.tab.statusModal.stopTitle") : t("shop:subscriptions.tab.statusModal.resumeTitle")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setStatusAction(null),
							"aria-label": t("common:actions.close"),
							className: "flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleStatusSubmit,
						className: "p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-700",
								children: [
									statusAction.subscription.subscriptionCode,
									" ·",
									" ",
									statusAction.subscription.product?.name ?? t("shop:subscriptions.overview.fallbacks.product"),
									" ",
									"(",
									t(`shop:staff.shifts.${statusAction.subscription.deliveryShift}`, { defaultValue: statusAction.subscription.deliveryShift }),
									")"
								]
							}),
							statusAction.nextStatus === "STOPPED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900",
								children: t("shop:subscriptions.tab.statusModal.stoppedWarning")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:subscriptions.tab.statusModal.effectiveDateLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								required: true,
								min: todayIst,
								value: actionEffectiveDate,
								onChange: (e) => setActionEffectiveDate(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("shop:subscriptions.tab.statusModal.reasonNotesLabel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								maxLength: 240,
								value: actionReason,
								onChange: (e) => setActionReason(e.target.value),
								className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
							})] }),
							actionError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
								role: "alert",
								children: actionError
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-end gap-2.5 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setStatusAction(null),
									className: "min-h-[44px] rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
									children: t("common:actions.cancel")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									disabled: statusMutation.isPending,
									className: `min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer ${statusAction.nextStatus === "STOPPED" ? "bg-red-700 hover:bg-red-800" : "bg-teal-700 hover:bg-teal-800"}`,
									children: statusMutation.isPending ? t("shop:subscriptions.tab.statusModal.updating") : statusAction.nextStatus === "PAUSED" ? t("shop:subscriptions.tab.statusModal.confirmPause") : statusAction.nextStatus === "STOPPED" ? t("shop:subscriptions.tab.statusModal.stopSubscription") : t("shop:subscriptions.tab.statusModal.resumeSubscription")
								})]
							})
						]
					})]
				})
			})
		]
	});
}
// src/features/shop/finance/CustomerRefundModal.tsx
function CustomerRefundModal({ customerId, customerName, unappliedAdvancePaise, refundableAdvancePaise, creditSources, onClose }) {
	const { t } = useTranslation(["finance", "common"]);
	const queryClient = useQueryClient();
	const [operationId] = (0, import_react.useState)(() => crypto.randomUUID());
	const availableSources = creditSources.filter((s) => s.availableAmountPaise > 0 && s.isRefundable !== false);
	const nonRefundableSources = creditSources.filter((s) => s.availableAmountPaise > 0 && s.isRefundable === false);
	const maxRefundablePaise = typeof refundableAdvancePaise === "number" ? refundableAdvancePaise : availableSources.length > 0 || nonRefundableSources.length > 0 ? availableSources.reduce((s, c) => s + c.availableAmountPaise, 0) : unappliedAdvancePaise;
	const [selectedSourceKey, setSelectedSourceKey] = (0, import_react.useState)("");
	const [amountRupees, setAmountRupees] = (0, import_react.useState)("");
	const [refundDate, setRefundDate] = (0, import_react.useState)(getTodayIstIsoDate());
	const [refundMethod, setRefundMethod] = (0, import_react.useState)("CASH");
	const [referenceNumber, setReferenceNumber] = (0, import_react.useState)("");
	const [reason, setReason] = (0, import_react.useState)("");
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const mutation = useMutation({
		mutationFn: (amountPaise) => {
			const [sourceCreditType, sourceCreditId] = selectedSourceKey ? selectedSourceKey.split(":") : [void 0, void 0];
			return financeApi.createCustomerRefund({
				customerId,
				amountPaise,
				refundDate,
				refundMethod,
				referenceNumber: referenceNumber.trim() || null,
				reason: reason.trim(),
				sourceCreditType,
				sourceCreditId,
				operationId
			});
		},
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customer-account", customerId] }),
				queryClient.invalidateQueries({ queryKey: ["customer-ledger", customerId] }),
				queryClient.invalidateQueries({ queryKey: ["customer-refunds"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-payments"] }),
				queryClient.invalidateQueries({ queryKey: ["payments"] }),
				queryClient.invalidateQueries({ queryKey: ["payment-detail"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-reconciliation"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] })
			]);
			onClose();
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("finance:accounts.refundModal.validation.submitError"));
		}
	});
	const handleSubmit = (e) => {
		e.preventDefault();
		setErrorMsg(null);
		const parsed = parseRupeesInputToPaise(amountRupees);
		if (!parsed.ok) {
			setErrorMsg(parsed.error);
			return;
		}
		if (parsed.pricePaise > maxRefundablePaise) {
			setErrorMsg(t("finance:accounts.refundModal.validation.exceedsRefundable", { amount: formatPaiseToInr(maxRefundablePaise) }));
			return;
		}
		if (refundMethod === "CHEQUE" && !referenceNumber.trim()) {
			setErrorMsg(t("finance:accounts.refundModal.validation.chequeRefRequired"));
			return;
		}
		if (reason.trim().length < 3) {
			setErrorMsg(t("finance:accounts.refundModal.validation.reasonMinLength"));
			return;
		}
		mutation.mutate(parsed.pricePaise);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "refund-modal-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b border-slate-200 px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "refund-modal-title",
						className: "text-base font-semibold text-slate-900",
						children: t("finance:accounts.refundModal.title", { name: customerName })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-mono text-xs text-emerald-700",
						children: t("finance:accounts.refundModal.refundableAdvance", { amount: formatPaiseToInr(maxRefundablePaise) })
					}),
					nonRefundableSources.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-amber-700 mt-0.5",
						children: t("finance:accounts.refundModal.nonRefundableNote", { amount: formatPaiseToInr(nonRefundableSources.reduce((s, c) => s + c.availableAmountPaise, 0)) })
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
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
					availableSources.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("finance:accounts.refundModal.fields.creditSource")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: selectedSourceKey,
						onChange: (e) => setSelectedSourceKey(e.target.value),
						className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: t("finance:accounts.refundModal.fields.autoSelectSource")
						}), availableSources.map((src) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: `${src.creditSourceType}:${src.creditSourceId}`,
							children: t("finance:accounts.refundModal.fields.sourceOption", {
								label: src.label,
								date: src.businessDate,
								amount: formatPaiseToInr(src.availableAmountPaise)
							})
						}, `${src.creditSourceType}:${src.creditSourceId}`))]
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3 sm:grid-cols-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("finance:accounts.refundModal.fields.refundAmount")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								inputMode: "decimal",
								required: true,
								value: amountRupees,
								onChange: (e) => setAmountRupees(e.target.value),
								placeholder: t("finance:accounts.refundModal.fields.amountPlaceholder"),
								className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm font-semibold"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("finance:accounts.refundModal.fields.refundDate")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								max: getTodayIstIsoDate(),
								value: refundDate,
								onChange: (e) => setRefundDate(e.target.value),
								className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-xs"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-700 mb-1",
								children: t("finance:accounts.refundModal.fields.method")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: refundMethod,
								onChange: (e) => setRefundMethod(e.target.value),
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
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: refundMethod === "CHEQUE" ? t("finance:accounts.refundModal.fields.chequeReferenceLabel") : t("finance:accounts.refundModal.fields.referenceLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						required: refundMethod === "CHEQUE",
						value: referenceNumber,
						onChange: (e) => setReferenceNumber(e.target.value),
						placeholder: refundMethod === "CHEQUE" ? t("finance:accounts.refundModal.fields.chequeReferencePlaceholder") : t("finance:accounts.refundModal.fields.referencePlaceholder"),
						className: "min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-xs"
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("finance:accounts.refundModal.fields.reasonLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 2,
						required: true,
						value: reason,
						onChange: (e) => setReason(e.target.value),
						placeholder: t("finance:accounts.refundModal.fields.reasonPlaceholder"),
						className: "w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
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
							disabled: mutation.isPending || maxRefundablePaise <= 0,
							className: "min-h-[42px] rounded-xl bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50 cursor-pointer",
							children: mutation.isPending ? t("finance:accounts.refundModal.submitting") : t("finance:accounts.refundModal.submit")
						})]
					})
				]
			})]
		})
	});
}
// src/features/shop/finance/FinancialAdjustmentModal.tsx
function FinancialAdjustmentModal({ customerId, customerName, onClose }) {
	const { t } = useTranslation(["finance", "common"]);
	const queryClient = useQueryClient();
	const [operationId] = (0, import_react.useState)(() => crypto.randomUUID());
	const [adjustmentKind, setAdjustmentKind] = (0, import_react.useState)("DISCOUNT");
	const [direction, setDirection] = (0, import_react.useState)("CREDIT");
	const [amountRupees, setAmountRupees] = (0, import_react.useState)("");
	const [effectiveDate, setEffectiveDate] = (0, import_react.useState)(getTodayIstIsoDate());
	const [reason, setReason] = (0, import_react.useState)("");
	const [autoAllocate, setAutoAllocate] = (0, import_react.useState)(true);
	const [isRefundableCredit, setIsRefundableCredit] = (0, import_react.useState)(false);
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const mutation = useMutation({
		mutationFn: (amountPaise) => financeApi.createFinancialAdjustment({
			customerId,
			adjustmentKind,
			direction,
			amountPaise,
			effectiveDate,
			reason: reason.trim(),
			isRefundableCredit: direction === "CREDIT" ? isRefundableCredit : void 0,
			autoAllocate: direction === "CREDIT" ? autoAllocate : false,
			operationId
		}),
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customer-account", customerId] }),
				queryClient.invalidateQueries({ queryKey: ["customer-ledger", customerId] }),
				queryClient.invalidateQueries({ queryKey: ["customer-adjustments", customerId] }),
				queryClient.invalidateQueries({ queryKey: ["financial-adjustments"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-invoices"] }),
				queryClient.invalidateQueries({ queryKey: ["invoices"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-reconciliation"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] })
			]);
			onClose();
		},
		onError: (err) => {
			setErrorMsg(err instanceof ApiClientError ? err.message : t("finance:accounts.adjustmentModal.validation.submitError"));
		}
	});
	const handleSubmit = (e) => {
		e.preventDefault();
		setErrorMsg(null);
		const parsed = parseRupeesInputToPaise(amountRupees);
		if (!parsed.ok) {
			setErrorMsg(parsed.error);
			return;
		}
		if (reason.trim().length < 3) {
			setErrorMsg(t("finance:accounts.adjustmentModal.validation.reasonMinLength"));
			return;
		}
		mutation.mutate(parsed.pricePaise);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "adjustment-modal-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b border-slate-200 px-5 py-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					id: "adjustment-modal-title",
					className: "text-base font-semibold text-slate-900",
					children: t("finance:accounts.adjustmentModal.title", { name: customerName })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500",
					children: t("finance:accounts.adjustmentModal.subtitle")
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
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
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:accounts.adjustmentModal.fields.adjustmentKind")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: adjustmentKind,
							onChange: (e) => {
								const nextKind = e.target.value;
								setAdjustmentKind(nextKind);
								setIsRefundableCredit(nextKind !== "DISCOUNT" && nextKind !== "PROMOTIONAL_CREDIT");
							},
							className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "DISCOUNT",
									children: t("finance:accounts.adjustmentKind.DISCOUNT")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ADDITIONAL_CHARGE",
									children: t("finance:accounts.adjustmentKind.ADDITIONAL_CHARGE")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "BILLING_CORRECTION",
									children: t("finance:accounts.adjustmentKind.BILLING_CORRECTION")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "OUTSTANDING_CORRECTION",
									children: t("finance:accounts.adjustmentKind.OUTSTANDING_CORRECTION")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "PROMOTIONAL_CREDIT",
									children: t("finance:accounts.adjustmentKind.PROMOTIONAL_CREDIT")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "OTHER",
									children: t("finance:accounts.adjustmentKind.OTHER")
								})
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:accounts.adjustmentModal.fields.ledgerDirection")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: direction,
							onChange: (e) => setDirection(e.target.value),
							className: "min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "CREDIT",
								children: t("finance:accounts.adjustmentModal.fields.creditOption")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "DEBIT",
								children: t("finance:accounts.adjustmentModal.fields.debitOption")
							})]
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:accounts.adjustmentModal.fields.amount")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							inputMode: "decimal",
							required: true,
							value: amountRupees,
							onChange: (e) => setAmountRupees(e.target.value),
							placeholder: t("finance:accounts.adjustmentModal.fields.amountPlaceholder"),
							className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm font-semibold"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:accounts.adjustmentModal.fields.effectiveDate")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							value: effectiveDate,
							onChange: (e) => setEffectiveDate(e.target.value),
							className: "min-h-[42px] w-full rounded-xl border border-slate-300 px-3 font-mono text-xs"
						})] })]
					}),
					direction === "CREDIT" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-xs text-slate-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: autoAllocate,
								onChange: (e) => setAutoAllocate(e.target.checked),
								className: "h-4 w-4 rounded accent-teal-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.adjustmentModal.fields.autoAllocate") })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-xs text-slate-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: isRefundableCredit,
								onChange: (e) => setIsRefundableCredit(e.target.checked),
								className: "h-4 w-4 rounded accent-teal-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.adjustmentModal.fields.isRefundableCredit") })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-medium text-slate-700 mb-1",
						children: t("finance:accounts.adjustmentModal.fields.reasonLabel")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 2,
						required: true,
						value: reason,
						onChange: (e) => setReason(e.target.value),
						placeholder: t("finance:accounts.adjustmentModal.fields.reasonPlaceholder"),
						className: "w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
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
							children: mutation.isPending ? t("finance:accounts.adjustmentModal.submitting") : t("finance:accounts.adjustmentModal.submit")
						})]
					})
				]
			})]
		})
	});
}
// src/features/shop/finance/CustomerAccountsTab.tsx
function CustomerAccountsTab({ customer, isReadOnly }) {
	const { t } = useTranslation(["finance", "common"]);
	const queryClient = useQueryClient();
	const [subView, setSubView] = (0, import_react.useState)("ledger");
	const [fromDate, setFromDate] = (0, import_react.useState)("");
	const [toDate, setToDate] = (0, import_react.useState)("");
	const [ledgerPage, setLedgerPage] = (0, import_react.useState)(1);
	const [billModalOpen, setBillModalOpen] = (0, import_react.useState)(false);
	const [statementModalOpen, setStatementModalOpen] = (0, import_react.useState)(false);
	const [billMonth, setBillMonth] = (0, import_react.useState)(getPreviousIstMonth());
	const [payModal, setPayModal] = (0, import_react.useState)(null);
	const [adjModalOpen, setAdjModalOpen] = (0, import_react.useState)(false);
	const [refundModalOpen, setRefundModalOpen] = (0, import_react.useState)(false);
	const [reverseAdjTarget, setReverseAdjTarget] = (0, import_react.useState)(null);
	const [reverseAdjReason, setReverseAdjReason] = (0, import_react.useState)("");
	const [reverseAdjConfirm, setReverseAdjConfirm] = (0, import_react.useState)(false);
	const [feedbackError, setFeedbackError] = (0, import_react.useState)(null);
	const [downloadingPdfId, setDownloadingPdfId] = (0, import_react.useState)(null);
	const [receiptPreview, setReceiptPreview] = (0, import_react.useState)(null);
	const [whatsappTarget, setWhatsappTarget] = (0, import_react.useState)(null);
	const handleDownloadReceiptPdf = async (kind, recordId) => {
		if (downloadingPdfId) return;
		setDownloadingPdfId(recordId);
		setFeedbackError(null);
		try {
			if (kind === "refund") await financeApi.downloadRefundReceiptPdf(recordId);
			else await financeApi.downloadPaymentReceiptPdf(recordId);
		} catch (err) {
			setFeedbackError(err instanceof ApiClientError ? err.message : t("finance:accounts.tab.receiptPdfError"));
		} finally {
			setDownloadingPdfId(null);
		}
	};
	const accountQuery = useQuery({
		queryKey: ["customer-account", customer._id],
		queryFn: () => financeApi.getCustomerAccount(customer._id)
	});
	const ledgerQuery = useQuery({
		queryKey: [
			"customer-ledger",
			customer._id,
			fromDate,
			toDate,
			ledgerPage
		],
		queryFn: () => financeApi.getCustomerLedger(customer._id, {
			fromDate: fromDate || void 0,
			toDate: toDate || void 0,
			page: ledgerPage,
			limit: 50
		}),
		enabled: subView === "ledger"
	});
	const invoicesQuery = useQuery({
		queryKey: [
			"shop-invoices",
			"customer",
			customer._id
		],
		queryFn: () => financeApi.listInvoices({
			customerId: customer._id,
			limit: 100
		}),
		enabled: subView === "invoices"
	});
	const paymentsQuery = useQuery({
		queryKey: [
			"shop-payments",
			"customer",
			customer._id
		],
		queryFn: () => financeApi.listPayments({
			customerId: customer._id,
			limit: 100
		}),
		enabled: subView === "payments"
	});
	const adjustmentsQuery = useQuery({
		queryKey: ["financial-adjustments", customer._id],
		queryFn: () => financeApi.listFinancialAdjustments({ customerId: customer._id }),
		enabled: subView === "adjustments"
	});
	const refundsQuery = useQuery({
		queryKey: ["customer-refunds", customer._id],
		queryFn: () => financeApi.listCustomerRefunds(customer._id),
		enabled: subView === "adjustments"
	});
	const reverseAdjMutation = useMutation({
		mutationFn: (adj) => financeApi.reverseFinancialAdjustment(adj._id, {
			expectedVersion: adj.version,
			reason: reverseAdjReason.trim(),
			confirm: true
		}),
		onSuccess: async () => {
			setReverseAdjTarget(null);
			setReverseAdjReason("");
			setReverseAdjConfirm(false);
			setFeedbackError(null);
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["financial-adjustments", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-account", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-ledger", customer._id] }),
				queryClient.invalidateQueries({ queryKey: ["shop-invoices"] }),
				queryClient.invalidateQueries({ queryKey: ["invoices"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-reconciliation"] }),
				queryClient.invalidateQueries({ queryKey: ["finance-dashboard"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] })
			]);
		},
		onError: (err) => {
			setFeedbackError(err instanceof ApiClientError ? err.message : t("finance:accounts.tab.reverseAdjustmentError"));
			setReverseAdjTarget(null);
		}
	});
	const overview = accountQuery.data;
	const account = overview?.account;
	const netLabel = account ? formatSignedPaiseAccountLabel(account.netBalancePaise) : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			accountQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:accounts.tab.loading") }),
			accountQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800",
				children: accountQuery.error instanceof Error ? accountQuery.error.message : t("finance:accounts.tab.loadError")
			}),
			overview && account && netLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
				children: [
					!customer.openingBalanceConsumed && customer.openingBalanceType !== "NONE" && customer.openingBalancePaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.unmigratedWarning", {
								amount: formatPaiseToInr(customer.openingBalancePaise),
								type: customer.openingBalanceType
							}) })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/shop/reports?tab=opening-balances",
							className: "font-semibold text-amber-950 underline",
							children: t("finance:accounts.tab.reviewAndImport")
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-slate-50 p-3.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] font-medium text-slate-500",
									children: t("finance:accounts.tab.kpi.netBalance")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `mt-1 font-mono text-lg font-bold tabular-nums ${netLabel.tone === "due" ? "text-red-700" : netLabel.tone === "advance" ? "text-emerald-700" : "text-slate-900"}`,
									children: netLabel.text
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-slate-50 p-3.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-medium text-slate-500",
										children: t("finance:accounts.tab.kpi.openDues")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums",
										children: formatPaiseToInr(account.outstandingObligationsPaise)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
										children: t("finance:accounts.tab.kpi.openItemsCount", { count: account.obligations.length })
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-slate-50 p-3.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-medium text-slate-500",
										children: t("finance:accounts.tab.kpi.unappliedAdvance")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums",
										children: formatPaiseToInr(account.unappliedAdvancePaise)
									}),
									(account.nonRefundableCreditPaise ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-0.5 text-[11px] text-amber-800 tabular-nums",
										children: t("finance:accounts.tab.kpi.advanceBreakdown", {
											refundable: formatPaiseToInr(account.refundableAdvancePaise ?? 0),
											nonRefundable: formatPaiseToInr(account.nonRefundableCreditPaise ?? 0)
										})
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-slate-50 p-3.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-medium text-slate-500",
										children: t("finance:accounts.tab.kpi.currentMonthUnbilled")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-lg font-bold text-teal-700 tabular-nums",
										children: formatPaiseToInr(overview.currentMonthUnbilledDeliveredPaise)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-0.5 text-[11px] text-slate-500 tabular-nums",
										children: t("finance:accounts.tab.kpi.deliveredItemsCount", { count: overview.currentMonthUnbilledDeliveredCount })
									})
								]
							})
						]
					}),
					!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2 pt-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "inline-flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "month",
									value: billMonth,
									onChange: (e) => {
										if (e.target.value) setBillMonth(e.target.value);
									},
									"aria-label": t("finance:accounts.tab.actions.billingMonthAria"),
									className: "min-h-[38px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setBillModalOpen(true),
									className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-3.5 w-3.5 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.actions.previewBillMonth") })]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setPayModal({}),
								className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Banknote, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.actions.recordPayment") })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setAdjModalOpen(true),
								className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.actions.addAdjustment") })]
							}),
							(account.refundableAdvancePaise ?? account.unappliedAdvancePaise) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setRefundModalOpen(true),
								className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.actions.issueRefund") })]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2 pt-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setStatementModalOpen(true),
								className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-3.5 w-3.5 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.actions.accountStatement") })]
							}),
							account.netBalancePaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setWhatsappTarget({
									type: "OUTSTANDING_REMINDER",
									customerId: customer._id,
									titleHint: t("finance:accounts.tab.actions.reminderHint", { name: customer.fullName })
								}),
								className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.actions.sendReminderWhatsapp") })]
							}),
							account.netBalancePaise < 0 && account.unappliedAdvancePaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setWhatsappTarget({
									type: "ADVANCE_BALANCE",
									customerId: customer._id,
									titleHint: t("finance:accounts.tab.actions.advanceHint", { name: customer.fullName })
								}),
								className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.actions.shareAdvanceWhatsapp") })]
							})
						]
					})
				]
			}),
			feedbackError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
				children: feedbackError
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center gap-1.5",
				children: [
					"ledger",
					"invoices",
					"payments",
					"adjustments"
				].map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setSubView(key),
					className: `min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${subView === key ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"}`,
					children: t(`finance:accounts.tab.subViews.${key}`)
				}, key))
			}),
			subView === "ledger" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm font-semibold text-slate-900",
							children: t("finance:accounts.tab.ledger.heading")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: fromDate,
									onChange: (e) => {
										setFromDate(e.target.value);
										setLedgerPage(1);
									},
									"aria-label": t("finance:accounts.tab.ledger.fromDateAria"),
									className: "min-h-[36px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: toDate,
									onChange: (e) => {
										setToDate(e.target.value);
										setLedgerPage(1);
									},
									"aria-label": t("finance:accounts.tab.ledger.toDateAria"),
									className: "min-h-[36px] rounded-xl border border-slate-300 px-2.5 font-mono text-xs bg-white"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setStatementModalOpen(true),
									className: "inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3 text-xs font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.ledger.statementPdfShare") })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void financeApi.exportCustomerLedgerCsv(customer._id, customer.customerCode, {
										fromDate: fromDate || void 0,
										toDate: toDate || void 0
									}),
									className: "inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.ledger.exportCsv") })]
								})
							]
						})]
					}),
					ledgerQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:accounts.tab.ledger.loading") }),
					ledgerQuery.data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "min-w-full divide-y divide-slate-200 text-left text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-slate-50 text-slate-600",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2 font-semibold",
										children: t("finance:accounts.tab.ledger.columns.date")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2 font-semibold",
										children: t("finance:accounts.tab.ledger.columns.entryNumber")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2 font-semibold",
										children: t("finance:accounts.tab.ledger.columns.description")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2 font-semibold text-right",
										children: t("finance:accounts.tab.ledger.columns.debit")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2 font-semibold text-right",
										children: t("finance:accounts.tab.ledger.columns.credit")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2 font-semibold text-right",
										children: t("finance:accounts.tab.ledger.columns.runningBalance")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2 font-semibold text-right",
										children: t("finance:accounts.tab.ledger.columns.receipt")
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", {
								className: "divide-y divide-slate-100",
								children: [
									fromDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "bg-slate-50/80 font-semibold",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 font-mono",
												children: fromDate
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 font-mono text-slate-500",
												children: t("finance:accounts.tab.ledger.carryForwardTag")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-slate-800",
												children: t("finance:accounts.tab.ledger.openingBeforeRange")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-right font-mono",
												children: "—"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-right font-mono",
												children: "—"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-right font-mono tabular-nums",
												children: formatSignedPaiseAccountLabel(ledgerQuery.data.openingBalanceBeforeRangePaise).text
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2 text-right font-mono",
												children: "—"
											})
										]
									}),
									ledgerQuery.data.items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										colSpan: 7,
										className: "px-3 py-6 text-center text-slate-500",
										children: t("finance:accounts.tab.ledger.empty")
									}) }) : ledgerQuery.data.items.map((row) => {
										const bal = formatSignedPaiseAccountLabel(row.runningBalancePaise);
										const canViewReceipt = (row.sourceType === "PAYMENT" || row.sourceType === "REFUND") && Boolean(row.sourceId);
										const receiptKind = row.sourceType === "REFUND" ? "refund" : "payment";
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "hover:bg-slate-50/70",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 font-mono tabular-nums text-slate-700",
													children: row.businessDate
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 font-mono text-slate-700",
													children: row.entryNumber
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 text-slate-900",
													children: row.description
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 text-right font-mono tabular-nums text-red-700",
													children: row.debitPaise > 0 ? formatPaiseToInr(row.debitPaise) : "—"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 text-right font-mono tabular-nums text-emerald-700",
													children: row.creditPaise > 0 ? formatPaiseToInr(row.creditPaise) : "—"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
													children: bal.text
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "px-3 py-2 text-right",
													children: canViewReceipt ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setReceiptPreview({
															kind: receiptKind,
															recordId: row.sourceId,
															receiptNumber: row.entryNumber,
															dateLabel: row.businessDate,
															autoPrint: false
														}),
														className: "inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap cursor-pointer",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
															className: "h-3 w-3",
															"aria-hidden": "true"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.ledger.pdfButton") })]
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-slate-400",
														children: "—"
													})
												})
											]
										}, row._id);
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "bg-slate-50 font-bold border-t border-slate-200",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												colSpan: 3,
												className: "px-3 py-2.5 text-slate-800",
												children: t("finance:accounts.tab.ledger.periodTotals")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right font-mono tabular-nums text-red-700",
												children: formatPaiseToInr(ledgerQuery.data.periodDebitsPaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right font-mono tabular-nums text-emerald-700",
												children: formatPaiseToInr(ledgerQuery.data.periodCreditsPaise)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "px-3 py-2.5 text-right font-mono tabular-nums text-slate-900",
												children: formatSignedPaiseAccountLabel(ledgerQuery.data.closingBalancePaise).text
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "px-3 py-2.5" })
										]
									})
								]
							})]
						})
					}), ledgerQuery.data.pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between text-xs text-slate-600",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "tabular-nums",
							children: t("finance:accounts.tab.ledger.pagination", {
								page: ledgerQuery.data.pagination.page,
								totalPages: ledgerQuery.data.pagination.totalPages
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: ledgerPage <= 1,
								onClick: () => setLedgerPage((p) => Math.max(1, p - 1)),
								className: "min-h-[34px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer",
								children: t("finance:accounts.tab.ledger.previous")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: ledgerPage >= ledgerQuery.data.pagination.totalPages,
								onClick: () => setLedgerPage((p) => p + 1),
								className: "min-h-[34px] rounded-lg border border-slate-300 px-3 font-semibold disabled:opacity-40 cursor-pointer",
								children: t("finance:accounts.tab.ledger.next")
							})]
						})]
					})] })
				]
			}),
			subView === "invoices" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-sm font-semibold text-slate-900",
					children: t("finance:accounts.tab.invoices.heading")
				}), invoicesQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:accounts.tab.invoices.loading") }) : (invoicesQuery.data?.items.length ?? 0) === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500",
					children: t("finance:accounts.tab.invoices.empty")
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "min-w-full divide-y divide-slate-200 text-left text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "bg-slate-50 text-slate-600",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold",
									children: t("finance:accounts.tab.invoices.columns.billNumber")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold",
									children: t("finance:accounts.tab.invoices.columns.month")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold",
									children: t("finance:accounts.tab.invoices.columns.dueDate")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold text-right",
									children: t("finance:accounts.tab.invoices.columns.total")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold text-right",
									children: t("finance:accounts.tab.invoices.columns.remaining")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold",
									children: t("finance:accounts.tab.invoices.columns.status")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold text-right",
									children: t("finance:accounts.tab.invoices.columns.action")
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-100",
							children: invoicesQuery.data.items.map((inv) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 font-mono",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: `/shop/invoices/${inv._id}`,
										className: "font-semibold text-teal-700 hover:underline",
										children: inv.invoiceNumber ?? inv._id.slice(-6)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 font-mono",
									children: inv.billingMonth
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 font-mono",
									children: inv.dueDate
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
									children: formatPaiseToInr(inv.invoiceTotalPaise)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
									children: inv.invoiceStatus === "VOIDED" ? "—" : formatPaiseToInr(inv.remainingAmountPaise)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2",
									children: inv.invoiceStatus === "VOIDED" ? t("finance:invoices.invoiceStatus.VOIDED") : t(`finance:invoices.paymentStatus.${inv.paymentStatus ?? "UNPAID"}`, { defaultValue: (inv.paymentStatus ?? "UNPAID").replace(/_/g, " ") })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 text-right",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "inline-flex items-center justify-end gap-2",
										children: [inv.invoiceStatus === "POSTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setWhatsappTarget({
												type: "MONTHLY_INVOICE",
												invoiceId: inv._id,
												titleHint: t("finance:accounts.tab.invoices.shareHint", { label: inv.invoiceNumber ?? t("finance:accounts.tab.invoices.monthlyBillFallback") })
											}),
											className: "inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
												className: "h-3 w-3",
												"aria-hidden": "true"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.invoices.whatsapp") })]
										}), !isReadOnly && inv.invoiceStatus === "POSTED" && inv.remainingAmountPaise > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setPayModal({
												amountPaise: inv.remainingAmountPaise,
												targetInvoiceId: inv._id
											}),
											className: "text-teal-700 font-semibold hover:underline cursor-pointer",
											children: t("finance:accounts.tab.invoices.payBill")
										})]
									})
								})
							] }, inv._id))
						})]
					})
				})]
			}),
			subView === "payments" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "text-sm font-semibold text-slate-900",
					children: t("finance:accounts.tab.payments.heading")
				}), paymentsQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:accounts.tab.payments.loading") }) : (paymentsQuery.data?.items.length ?? 0) === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500",
					children: t("finance:accounts.tab.payments.empty")
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "min-w-full divide-y divide-slate-200 text-left text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "bg-slate-50 text-slate-600",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold",
									children: t("finance:accounts.tab.payments.columns.receiptNumber")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold",
									children: t("finance:accounts.tab.payments.columns.date")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold",
									children: t("finance:accounts.tab.payments.columns.mode")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold text-right",
									children: t("finance:accounts.tab.payments.columns.amount")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold text-right",
									children: t("finance:accounts.tab.payments.columns.unapplied")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold",
									children: t("finance:accounts.tab.payments.columns.status")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-3 py-2 font-semibold text-right",
									children: t("finance:accounts.tab.payments.columns.receiptPdf")
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
							className: "divide-y divide-slate-100",
							children: paymentsQuery.data.items.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 font-mono",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: `/shop/payments/${p._id}`,
										className: "font-semibold text-teal-700 hover:underline",
										children: p.paymentNumber
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 font-mono",
									children: p.paymentDate
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2",
									children: formatPaymentMethodLabel(p.paymentMethod)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 text-right font-mono font-semibold tabular-nums",
									children: formatPaiseToInr(p.amountPaise)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 text-right font-mono tabular-nums",
									children: formatPaiseToInr(p.unappliedAmountPaise)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2",
									children: t(`finance:payments.paymentStatus.${p.paymentStatus}`, { defaultValue: p.paymentStatus })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-3 py-2 text-right",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "inline-flex items-center justify-end gap-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setReceiptPreview({
													kind: "payment",
													recordId: p._id,
													receiptNumber: p.paymentNumber,
													dateLabel: p.paymentDate,
													autoPrint: false
												}),
												className: "inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.payments.preview") })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: downloadingPdfId === p._id,
												onClick: () => void handleDownloadReceiptPdf("payment", p._id),
												className: "inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: downloadingPdfId === p._id ? t("finance:accounts.tab.payments.saving") : t("finance:accounts.tab.payments.pdf") })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setReceiptPreview({
													kind: "payment",
													recordId: p._id,
													receiptNumber: p.paymentNumber,
													dateLabel: p.paymentDate,
													autoPrint: true
												}),
												className: "inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.payments.print") })]
											}),
											p.paymentStatus === "POSTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setWhatsappTarget({
													type: "PAYMENT_RECEIPT",
													paymentId: p._id,
													titleHint: t("finance:accounts.tab.payments.shareHint", { number: p.paymentNumber })
												}),
												className: "inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
													className: "h-3.5 w-3.5",
													"aria-hidden": "true"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.payments.whatsapp") })]
											})
										]
									})
								})
							] }, p._id))
						})]
					})
				})]
			}),
			subView === "adjustments" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold text-slate-900",
						children: t("finance:accounts.tab.adjustmentsSection.heading")
					}), adjustmentsQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:accounts.tab.adjustmentsSection.loading") }) : (adjustmentsQuery.data?.length ?? 0) === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("finance:accounts.tab.adjustmentsSection.empty")
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2 text-xs",
						children: adjustmentsQuery.data.map((adj) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-semibold text-slate-900",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono mr-1.5",
										children: adj.adjustmentNumber
									}),
									t(`finance:accounts.ledgerDirection.${adj.direction}`, { defaultValue: adj.direction }),
									" ",
									"(",
									t(`finance:accounts.adjustmentKind.${adj.adjustmentKind}`, { defaultValue: adj.adjustmentKind.replace(/_/g, " ") }),
									")",
									" — ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono",
										children: formatPaiseToInr(adj.amountPaise)
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-slate-600 mt-0.5",
								children: [
									adj.effectiveDate,
									" · ",
									adj.reason
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: adj.status === "POSTED" ? "font-semibold text-emerald-700" : "font-semibold text-slate-500",
									children: t(`finance:accounts.recordStatus.${adj.status}`, { defaultValue: adj.status })
								}), !isReadOnly && adj.status === "POSTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										setReverseAdjTarget(adj);
										setReverseAdjReason("");
										setReverseAdjConfirm(false);
									},
									className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-200 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.adjustmentsSection.reverse") })]
								})]
							})]
						}, adj._id))
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-sm font-semibold text-slate-900",
						children: t("finance:accounts.tab.refundsSection.heading")
					}), refundsQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("finance:accounts.tab.refundsSection.loading") }) : (refundsQuery.data?.length ?? 0) === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: t("finance:accounts.tab.refundsSection.empty")
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2 text-xs",
						children: refundsQuery.data.map((rf) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-semibold text-slate-900",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono mr-1.5",
										children: rf.refundNumber
									}),
									formatPaiseToInr(rf.amountPaise),
									" (",
									formatPaymentMethodLabel(rf.refundMethod),
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-slate-600 mt-0.5",
								children: [
									rf.refundDate,
									" · ",
									rf.reason
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-700 mr-1",
										children: t(`finance:accounts.recordStatus.${rf.refundStatus}`, { defaultValue: rf.refundStatus })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setReceiptPreview({
											kind: "refund",
											recordId: rf._id,
											receiptNumber: rf.refundNumber,
											dateLabel: rf.refundDate,
											autoPrint: false
										}),
										className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 whitespace-nowrap shrink-0 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
											className: "h-3.5 w-3.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.refundsSection.viewReceipt") })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: downloadingPdfId === rf._id,
										onClick: () => void handleDownloadReceiptPdf("refund", rf._id),
										className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
											className: "h-3.5 w-3.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: downloadingPdfId === rf._id ? t("finance:accounts.tab.refundsSection.saving") : t("finance:accounts.tab.refundsSection.downloadPdf") })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setReceiptPreview({
											kind: "refund",
											recordId: rf._id,
											receiptNumber: rf.refundNumber,
											dateLabel: rf.refundDate,
											autoPrint: true
										}),
										className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, {
											className: "h-3.5 w-3.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.refundsSection.printA4") })]
									}),
									rf.refundStatus === "POSTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setWhatsappTarget({
											type: "REFUND_RECEIPT",
											refundId: rf._id,
											titleHint: t("finance:accounts.tab.refundsSection.shareHint", { number: rf.refundNumber })
										}),
										className: "inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, {
											className: "h-3.5 w-3.5",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.refundsSection.whatsapp") })]
									})
								]
							})]
						}, rf._id))
					})]
				})]
			}),
			billModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoicePreviewModal, {
				customerId: customer._id,
				customerName: customer.fullName,
				billingMonth: billMonth,
				onClose: () => setBillModalOpen(false)
			}),
			payModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentFormModal, {
				initialCustomerId: customer._id,
				initialCustomerName: customer.fullName,
				initialAmountPaise: payModal.amountPaise,
				initialTargetInvoiceId: payModal.targetInvoiceId,
				onClose: () => setPayModal(null)
			}),
			adjModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FinancialAdjustmentModal, {
				customerId: customer._id,
				customerName: customer.fullName,
				onClose: () => setAdjModalOpen(false)
			}),
			refundModalOpen && account && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerRefundModal, {
				customerId: customer._id,
				customerName: customer.fullName,
				unappliedAdvancePaise: account.unappliedAdvancePaise,
				refundableAdvancePaise: account.refundableAdvancePaise,
				creditSources: account.creditSources,
				onClose: () => setRefundModalOpen(false)
			}),
			reverseAdjTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 sm:p-4",
				role: "dialog",
				"aria-modal": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (e) => {
						e.preventDefault();
						if (!reverseAdjConfirm) return;
						reverseAdjMutation.mutate(reverseAdjTarget);
					},
					className: "w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-slate-200 p-5 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-base font-semibold text-slate-900",
								children: t("finance:accounts.tab.reverseAdjustmentModal.title", { number: reverseAdjTarget.adjustmentNumber })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setReverseAdjTarget(null),
								"aria-label": t("common:actions.close"),
								className: "p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-700 mb-1",
							children: t("finance:accounts.tab.reverseAdjustmentModal.reasonLabel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							minLength: 3,
							maxLength: 300,
							value: reverseAdjReason,
							onChange: (e) => setReverseAdjReason(e.target.value),
							placeholder: t("finance:accounts.tab.reverseAdjustmentModal.reasonPlaceholder"),
							className: "w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-start gap-2 text-xs text-slate-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: reverseAdjConfirm,
								onChange: (e) => setReverseAdjConfirm(e.target.checked),
								className: "mt-0.5 h-4 w-4 accent-red-700"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("finance:accounts.tab.reverseAdjustmentModal.confirmLabel") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setReverseAdjTarget(null),
								className: "min-h-[40px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 cursor-pointer",
								children: t("common:actions.cancel")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: !reverseAdjConfirm || reverseAdjReason.trim().length < 3 || reverseAdjMutation.isPending,
								className: "min-h-[40px] rounded-xl bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer",
								children: reverseAdjMutation.isPending ? t("finance:accounts.tab.reverseAdjustmentModal.submitting") : t("finance:accounts.tab.reverseAdjustmentModal.submit")
							})]
						})
					]
				})
			}),
			receiptPreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptPdfPreviewModal, {
				kind: receiptPreview.kind,
				recordId: receiptPreview.recordId,
				receiptNumber: receiptPreview.receiptNumber,
				customerName: customer.fullName,
				dateLabel: receiptPreview.dateLabel,
				autoPrint: receiptPreview.autoPrint,
				onClose: () => setReceiptPreview(null)
			}),
			whatsappTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppShareModal, {
				target: whatsappTarget,
				onClose: () => setWhatsappTarget(null)
			}),
			statementModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccountStatementModal, {
				customer,
				initialFromDate: fromDate || void 0,
				initialToDate: toDate || void 0,
				onClose: () => setStatementModalOpen(false)
			})
		]
	});
}
// src/features/shop/CustomerDetailPage.tsx
var DETAIL_TABS = [
	"overview",
	"status-history",
	"assignment-history",
	"opening-balance-history",
	"subscriptions",
	"exceptions",
	"deliveries",
	"billing"
];
function CustomerDetailPage() {
	const { t } = useTranslation(["shop", "common"]);
	const { id } = useParams();
	const { subscriptionState } = useAuth();
	const isReadOnly = subscriptionState?.isReadOnly ?? false;
	const queryClient = useQueryClient();
	const [tab, setTab] = (0, import_react.useState)("overview");
	const [editOpen, setEditOpen] = (0, import_react.useState)(false);
	const [deactivateOpen, setDeactivateOpen] = (0, import_react.useState)(false);
	const [reactivateOpen, setReactivateOpen] = (0, import_react.useState)(false);
	const [statementOpen, setStatementOpen] = (0, import_react.useState)(false);
	const [bannerError, setBannerError] = (0, import_react.useState)(null);
	const detailQuery = useQuery({
		queryKey: ["customer-detail", id],
		queryFn: () => customerApi.getDetail(id),
		enabled: Boolean(id)
	});
	const statusHistoryQuery = useQuery({
		queryKey: ["customer-status-history", id],
		queryFn: () => customerApi.getStatusHistory(id),
		enabled: Boolean(id) && tab === "status-history"
	});
	const assignmentHistoryQuery = useQuery({
		queryKey: ["customer-assignment-history", id],
		queryFn: () => customerApi.getAssignmentHistory(id),
		enabled: Boolean(id) && tab === "assignment-history"
	});
	const balanceHistoryQuery = useQuery({
		queryKey: ["customer-opening-balance-history", id],
		queryFn: () => customerApi.getOpeningBalanceHistory(id),
		enabled: Boolean(id) && tab === "opening-balance-history"
	});
	const employeesQuery = useQuery({
		queryKey: ["shop-employees", "for-select"],
		queryFn: () => shopEmployeeApi.list({
			status: "ALL",
			limit: 100
		})
	});
	const routesQuery = useQuery({
		queryKey: ["shop-routes", "ALL"],
		queryFn: () => routeApi.list("ALL")
	});
	const subscriptionQuery = useQuery({
		queryKey: ["shop-subscription"],
		queryFn: () => shopApi.getSubscription()
	});
	const pauseResumeMutation = useMutation({
		mutationFn: (nextStatus) => customerApi.updateStatus(id, {
			status: nextStatus,
			reason: nextStatus === "PAUSED" ? "Temporarily paused from customer profile" : "Service resumed from customer profile"
		}),
		onSuccess: async () => {
			setBannerError(null);
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["customer-detail", id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-status-history", id] }),
				queryClient.invalidateQueries({ queryKey: ["customers"] }),
				queryClient.invalidateQueries({ queryKey: ["customer-subscriptions", id] }),
				queryClient.invalidateQueries({ queryKey: ["customer-monthly-calendar", id] }),
				queryClient.invalidateQueries({ queryKey: ["daily-requirements"] }),
				queryClient.invalidateQueries({ queryKey: ["shop-dashboard"] })
			]);
		},
		onError: (err) => {
			setBannerError(err instanceof ApiClientError ? err.message : t("shop:customers.detail.statusUpdateError"));
		}
	});
	const customer = detailQuery.data?.customer;
	const assignedEmployee = detailQuery.data?.assignedEmployee;
	const route = detailQuery.data?.route;
	const vacationStatus = detailQuery.data?.vacationStatus;
	const telHref = buildTelHref(customer?.mobile);
	const waHref = buildWhatsAppHref(customer?.whatsappNumber || customer?.mobile);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: customer?.fullName ?? t("shop:customers.detail.defaultTitle"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/shop/customers",
						className: "inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-700",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.detail.backToCustomers") })]
					}),
					detailQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:customers.detail.loading") }),
					detailQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800",
						children: detailQuery.error instanceof Error ? detailQuery.error.message : t("shop:customers.detail.loadError")
					}),
					customer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						customer.status === "INACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-slate-300 bg-slate-100 p-4 flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-slate-900",
								children: t("shop:customers.detail.inactiveBannerTitle")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-0.5 text-xs text-slate-600",
								children: [t("shop:customers.detail.deactivatedOn", { date: formatIstDate(customer.deactivatedAt, true) }), customer.deactivationReason ? t("shop:customers.detail.deactivationReason", { reason: customer.deactivationReason }) : ""]
							})] }), !isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setReactivateOpen(true),
								className: "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.detail.reactivateCustomer") })]
							})]
						}),
						vacationStatus && (vacationStatus.isOnVacationToday || vacationStatus.upcomingVacations.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TreePalm, {
									className: "h-5 w-5 shrink-0 text-amber-700 mt-0.5",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold text-amber-950",
									children: vacationStatus.isOnVacationToday && vacationStatus.activeVacation ? t("shop:customers.detail.vacationTodayTitle", {
										start: vacationStatus.activeVacation.startDate,
										end: vacationStatus.activeVacation.endDateInclusive,
										status: t(`common:status.${customer.status}`)
									}) : t("shop:customers.detail.upcomingVacationTitle", {
										start: vacationStatus.upcomingVacations[0].startDate,
										end: vacationStatus.upcomingVacations[0].endDateInclusive
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-0.5 text-xs text-amber-900",
									children: [vacationStatus.isOnVacationToday && vacationStatus.activeVacation ? vacationStatus.activeVacation.reason : vacationStatus.upcomingVacations[0].reason, vacationStatus.nextEligibleDeliveryDate ? t("shop:customers.detail.expectedResumption", { date: vacationStatus.nextEligibleDeliveryDate }) : ""]
								})] })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setTab("exceptions"),
								className: "inline-flex min-h-[38px] items-center rounded-xl border border-amber-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap",
								children: t("shop:customers.detail.manageVacations")
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5 sm:p-6",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-start justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-mono text-xs font-semibold text-slate-500",
										children: [
											customer.customerCode,
											" ·",
											" ",
											t("shop:customers.detail.sinceLabel", { date: customer.customerSince })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "mt-1 text-xl font-bold text-slate-900",
										children: customer.fullName
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 font-mono text-sm text-slate-700 tabular-nums",
										children: formatMobileDisplay(customer.mobile)
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusText, { status: customer.status }),
										telHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: telHref,
											className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.call") })]
										}),
										waHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: waHref,
											target: "_blank",
											rel: "noopener noreferrer",
											className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.whatsapp") })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setStatementOpen(true),
											className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-3.5 w-3.5 text-teal-700" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.detail.statement") })]
										}),
										!isReadOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setEditOpen(true),
												className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("common:actions.edit") })]
											}),
											customer.status === "ACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => pauseResumeMutation.mutate("PAUSED"),
												className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePause, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.detail.pause") })]
											}),
											customer.status === "PAUSED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => pauseResumeMutation.mutate("ACTIVE"),
												className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlay, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.detail.resume") })]
											}),
											customer.status !== "INACTIVE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setDeactivateOpen(true),
												className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserX, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("shop:customers.detail.deactivate") })]
											})
										] })
									]
								})]
							}), bannerError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800",
								children: bannerError
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-1.5 border-b border-slate-200 pb-2",
							children: DETAIL_TABS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setTab(key),
								className: `min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${tab === key ? "bg-teal-700 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"}`,
								children: t(`shop:customers.detail.tabs.${key}`)
							}, key))
						}),
						tab === "overview" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-5 lg:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-semibold text-slate-900",
										children: t("shop:customers.detail.overview.contactTitle")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
										className: "grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-xs text-slate-500",
												children: t("shop:customers.detail.overview.primaryMobile")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "mt-0.5 font-mono font-semibold text-slate-900",
												children: formatMobileDisplay(customer.mobile)
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-xs text-slate-500",
												children: t("shop:customers.detail.overview.whatsapp")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "mt-0.5 font-mono text-slate-800",
												children: formatMobileDisplay(customer.whatsappNumber)
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-xs text-slate-500",
												children: t("shop:customers.detail.overview.alternateMobile")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "mt-0.5 font-mono text-slate-800",
												children: formatMobileDisplay(customer.alternateMobile)
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-xs text-slate-500",
												children: t("shop:customers.detail.overview.email")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "mt-0.5 text-slate-800",
												children: customer.email || "—"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-xs text-slate-500",
													children: t("shop:customers.detail.overview.deliveryAddress")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
													className: "mt-0.5 text-slate-900",
													children: [
														customer.flatNumber,
														customer.buildingName,
														customer.addressLine1,
														customer.addressLine2,
														customer.landmark ? t("shop:customers.detail.overview.nearLandmark", { landmark: customer.landmark }) : null,
														customer.locality,
														`${customer.city}, ${customer.state}`,
														customer.postalCode
													].filter(Boolean).join(", ")
												})]
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
									className: "rounded-2xl border border-slate-200 bg-white p-5 space-y-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-semibold text-slate-900",
										children: t("shop:customers.detail.overview.routeTitle")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
										className: "grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-xs text-slate-500",
												children: t("shop:customers.detail.overview.assignedEmployee")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "mt-0.5 font-medium text-slate-900",
												children: assignedEmployee ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
													to: `/shop/employees/${assignedEmployee._id}`,
													className: "text-teal-700 hover:underline",
													children: [
														assignedEmployee.employeeCode,
														" ·",
														" ",
														assignedEmployee.fullName
													]
												}) : t("shop:customers.detail.overview.unassigned")
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-xs text-slate-500",
												children: t("shop:customers.detail.overview.deliveryRoute")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
												className: "mt-0.5 text-slate-900",
												children: route ? `${route.routeCode} · ${route.routeName}` : t("shop:customers.detail.overview.noRoute")
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
												className: "text-xs text-slate-500",
												children: t("shop:customers.detail.overview.preferredShiftSequence")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
												className: "mt-0.5 text-slate-900",
												children: [t(`shop:customers.shifts.${customer.preferredShift}`), customer.deliverySequence ? t("shop:customers.detail.overview.stopNumber", { seq: customer.deliverySequence }) : ""]
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-xs text-slate-500",
													children: t("shop:customers.detail.overview.openingBalance")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
													className: "mt-0.5 font-mono font-semibold text-slate-900 tabular-nums",
													children: customer.openingBalanceType === "NONE" ? t("shop:customers.detail.overview.noneBalance") : `${formatPaiseToInr(customer.openingBalancePaise)} (${t(`shop:customers.balanceType.${customer.openingBalanceType}`)})`
												}),
												customer.openingBalanceAsOfDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", {
													className: "text-[11px] text-slate-500",
													children: [t("shop:customers.detail.overview.asOfDate", { date: customer.openingBalanceAsOfDate }), customer.openingBalanceConsumed ? t("shop:customers.detail.overview.lockedSuffix") : ""]
												})
											] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-xs text-slate-500",
													children: t("shop:customers.detail.overview.deliveryInstructions")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
													className: "mt-0.5 text-slate-800",
													children: customer.deliveryInstructions || "—"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
													className: "text-xs text-slate-500",
													children: t("shop:customers.detail.overview.shopNotes")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
													className: "mt-0.5 text-slate-800",
													children: customer.notes || "—"
												})]
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerPortalAccessCard, {
									customer,
									isReadOnly
								})
							]
						}),
						tab === "status-history" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900 mb-3",
								children: t("shop:customers.detail.statusHistory.title")
							}), statusHistoryQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:customers.detail.statusHistory.loading") }) : (statusHistoryQuery.data?.length ?? 0) === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("shop:customers.detail.statusHistory.empty")
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2.5",
								children: statusHistoryQuery.data.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 p-3 text-xs flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-slate-900",
										children: ev.previousStatus ? `${t(`common:status.${ev.previousStatus}`)} → ${t(`common:status.${ev.newStatus}`)}` : t("shop:customers.detail.statusHistory.createdAs", { status: t(`common:status.${ev.newStatus}`) })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-600 mt-0.5",
										children: ev.reason || t("shop:customers.detail.statusHistory.defaultReason")
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right font-mono text-[11px] text-slate-500",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:customers.detail.statusHistory.effective", { date: ev.effectiveDate }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: formatIstDate(ev.changedAt, true) })]
									})]
								}, ev._id))
							})]
						}),
						tab === "assignment-history" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900 mb-3",
								children: t("shop:customers.detail.assignmentHistory.title")
							}), assignmentHistoryQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:customers.detail.assignmentHistory.loading") }) : (assignmentHistoryQuery.data?.length ?? 0) === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("shop:customers.detail.assignmentHistory.empty")
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2.5",
								children: assignmentHistoryQuery.data.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 p-3 text-xs flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-semibold text-slate-900",
										children: [
											t("shop:customers.detail.assignmentHistory.employeePrefix"),
											" ",
											ev.previousEmployee?.fullName ?? t("shop:customers.detail.assignmentHistory.unassigned"),
											" ",
											"→",
											" ",
											ev.newEmployee?.fullName ?? t("shop:customers.detail.assignmentHistory.unassigned")
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-600 mt-0.5",
										children: [
											t("shop:customers.detail.assignmentHistory.routePrefix"),
											" ",
											ev.previousRoute?.routeName ?? t("shop:customers.detail.assignmentHistory.none"),
											" ",
											"→",
											" ",
											ev.newRoute?.routeName ?? t("shop:customers.detail.assignmentHistory.none"),
											ev.reason ? ` · ${ev.reason}` : ""
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right font-mono text-[11px] text-slate-500",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:customers.detail.assignmentHistory.effective", { date: ev.effectiveDate }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: formatIstDate(ev.createdAt, true) })]
									})]
								}, ev._id))
							})]
						}),
						tab === "opening-balance-history" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200 bg-white p-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900 mb-3",
								children: t("shop:customers.detail.balanceHistory.title")
							}), balanceHistoryQuery.isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoadingState, { label: t("shop:customers.detail.balanceHistory.loading") }) : (balanceHistoryQuery.data?.length ?? 0) === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: t("shop:customers.detail.balanceHistory.empty")
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2.5",
								children: balanceHistoryQuery.data.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl border border-slate-200 p-3 text-xs flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "font-semibold text-slate-900",
										children: [
											ev.previousType ? `${formatPaiseToInr(ev.previousAmountPaise)} (${t(`shop:customers.balanceType.${ev.previousType}`)}) → ` : "",
											formatPaiseToInr(ev.newAmountPaise),
											" (",
											t(`shop:customers.balanceType.${ev.newType}`),
											")"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-600 mt-0.5",
										children: ev.notes || t("shop:customers.detail.balanceHistory.defaultNotes")
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right font-mono text-[11px] text-slate-500",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("shop:customers.detail.balanceHistory.asOf", { date: ev.effectiveDate }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: formatIstDate(ev.changedAt, true) })]
									})]
								}, ev._id))
							})]
						}),
						tab === "subscriptions" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerSubscriptionsTab, {
							customer,
							isReadOnly
						}),
						tab === "exceptions" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerExceptionsTab, {
							customer,
							isReadOnly
						}),
						tab === "deliveries" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerDeliveryHistoryTab, { customer }),
						tab === "billing" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerAccountsTab, {
							customer,
							isReadOnly
						})
					] })
				]
			}),
			editOpen && customer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerFormModal, {
				customer,
				employees: employeesQuery.data?.items ?? [],
				routes: routesQuery.data ?? [],
				onClose: () => setEditOpen(false)
			}),
			deactivateOpen && customer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerDeactivateModal, {
				customer,
				onClose: () => setDeactivateOpen(false)
			}),
			reactivateOpen && customer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerReactivateModal, {
				customer,
				usage: subscriptionQuery.data?.usage,
				employees: employeesQuery.data?.items ?? [],
				routes: routesQuery.data ?? [],
				onClose: () => setReactivateOpen(false)
			}),
			statementOpen && customer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccountStatementModal, {
				customer,
				onClose: () => setStatementOpen(false)
			})
		]
	});
}
export { CustomerDetailPage };
